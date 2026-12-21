import {Duel} from './duel.js';
import {heroes} from '../orbs.js';
import {DurableObject} from 'cloudflare:workers';
import {Trial} from './trial.js';
import {challenge} from './challenges.js';
import {Arena} from './arena.js';

export default {
 async fetch(req,env){
   const u=new URL(req.url);
   const code=u.pathname.match(/^\/party\/([A-Z2-9]{8})$/)?.[1];
   if(!code||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Party unavailable',{status:404});
   if(req.headers.get('Origin')!==u.origin)return new Response('Forbidden',{status:403});
   return env.PARTIES.get(env.PARTIES.idFromName(code)).fetch(req);
 }
};
const send=(ws,data)=>{if(ws?.readyState===1)ws.send(JSON.stringify(data))};
const close=(ws,why)=>{if(ws?.readyState===1)ws.close(4000,why)};
export class Party extends DurableObject {
 seats=[null,null];
 arena=null;
 created=Date.now();
 fetch(){
   const [client,ws]=Object.values(new WebSocketPair());
   ws.accept();
   let seat=null,budget=42,last=Date.now();
   const deadline=setTimeout(()=>{if(!seat)close(ws,'Join timed out')},8000);
   ws.addEventListener('message',e=>{
     const now=Date.now();
     budget=Math.min(42,budget+(now-last)*.026)-1;last=now;
     if(budget<0||typeof e.data!=='string'||e.data.length>1200)return close(ws,'Invalid input');
     let m;try{m=JSON.parse(e.data)}catch{return close(ws,'Invalid message')}
     if(!m||typeof m.type!=='string')return;
     if(!seat){
       clearTimeout(deadline);
       if(m.type!=='hello'||typeof m.token!=='string'||!/^[-a-f0-9]{36}$/.test(m.token))return close(ws,'Invalid invite');
       if(this.ended)return close(ws,'This room has closed');
       seat=this.seats.find(s=>s?.token===m.token);
       if(!seat){
         if(m.create&&!m.resume&&!this.seats[0]){
           this.duel=m.duel===true;
           this.challenge=this.duel?null:challenge(m.challenge);
           this.revision=0;
           seat={i:0,hero:heroes.includes(m.hero)?m.hero:'lucien',token:m.token};
           this.timer=setInterval(()=>this.tick(),50);
         }else if(!m.create&&!m.resume&&this.seats[0]?.ws&&!this.seats[1]){
           seat={i:1,hero:this.duel&&heroes.includes(m.hero)?m.hero:heroes.find(h=>h!==this.seats[0].hero&&h===m.hero)||heroes.find(h=>h!==this.seats[0].hero),token:m.token};
         }else return close(ws,this.seats[1]?'Room full. Only two heroes can enter.':'Room unavailable. Check the code or create another.');
         this.seats[seat.i]=seat;
       }
       close(seat.ws,'Reconnected elsewhere');
       seat.ws=ws;seat.seen=now;if(!this.draft)seat.paused=false;
       send(ws,{type:'seat',challenge:this.challenge,duel:this.duel,i:seat.i,hero:seat.hero});
       if(this.seats[1]&&!this.arena)this.start();
       this.status();return;
     }
     if(seat.ws!==ws||this.ended)return;
     seat.seen=now;
     if(m.type==='leave')return this.finish(this.duel?'Your opponent left the duel':'Your partner left the room');
     if(m.type==='ping')return send(ws,{type:'pong'});
     if(!this.arena)return;
     if(this.challenge&&this.seats.every(s=>s.ws)){
       if(m.type==='editTrial'&&!this.draft&&m.round===this.round&&(this.arena.end||this.seats.some(s=>s.paused))){
         this.draft={id:++this.revision,config:this.challenge,heroes:this.seats.map(s=>s.hero)};
         for(const s of this.seats)s.ready=false;
         this.status();return;
       }
       if(this.draft&&m.draft===this.draft.id){
         this.editTrial(seat,m);return;
       }
     }
     if(this.draft)return;
     if(m.type==='pause'){
       if(!m.on)this.restartBy=null;seat.paused=!!m.on;this.status();return;
     }
     if(m.type==='restartAdventure'&&!this.duel&&!this.challenge&&!this.arena.end&&this.seats.every(s=>s.ws)&&this.seats.some(s=>s.paused)){
       if(m.action==='ask'&&seat.paused&&this.restartBy==null)this.restartBy=seat.i;
       else if(m.action==='cancel')this.restartBy=null;
       else if(m.action==='agree'&&this.restartBy===1-seat.i&&m.round===this.round)this.start();
       this.status();return;
     }
     if(m.type==='retry'&&this.arena.end){
       if(this.challenge&&m.revision!==this.revision)return;
       seat.ready=true;
       if(this.seats.every(s=>s.ready))this.start();
       this.status();return;
     }
     if(m.type==='input'&&this.running)this.arena.input(seat.i,m);
   });
   const offline=()=>{
     clearTimeout(deadline);
     if(seat?.ws===ws&&!this.ended){seat.ws=null;if(this.draft)seat.ready=false;seat.seen=Date.now();this.status()}
   };
   ws.addEventListener('close',offline);ws.addEventListener('error',offline);
   return new Response(null,{status:101,webSocket:client});
 }
 broadcast(data){for(const s of this.seats)send(s?.ws,data)}
 // Draft changes never mutate the paused fight. Only matching votes commit them.
 editTrial(seat,m){
   const d=this.draft;
   if(m.type==='trialReady'){
     if(m.revision!==this.revision)return this.status();
     seat.ready=!!m.ready;
     if(this.seats.every(s=>s.ready)){
       this.challenge=d.config;
       for(const s of this.seats)s.hero=d.heroes[s.i];
       this.draft=null;this.start();
     }
   }else{
     if(m.type==='cancelTrial')this.draft=null;
     else if(m.type==='trialPick'){
       if(m.field==='hero'&&heroes.includes(m.value)){
         const other=1-seat.i;
         if(d.heroes[other]===m.value)d.heroes[other]=d.heroes[seat.i];
         d.heroes[seat.i]=m.value;
       }else{
         if(!['mode','tier','boss'].includes(m.field))return;
         const next=challenge({...d.config,[m.field]:m.value});
         if(!next)return;
         d.config=next;
       }
     }else return;
     this.revision++;
     for(const s of this.seats)s.ready=false;
   }
   this.status();
 }
 start(){
   const Simulation=this.challenge?Trial:this.duel?Duel:Arena;
   this.arena=new Simulation(this.seats.map(s=>s.hero),this.challenge||true);
   if(this.challenge){
     this.revision++;
     this.arena.epoch+=this.revision*10;
   }
   for(const s of this.seats)s.ready=s.paused=false;
   this.round=(this.round||0)+1;
 }
 status(){
   const state=!this.arena?'waiting':this.seats.some(s=>!s.ws)?'offline':this.draft?'choosing':this.arena.end|| (this.seats.some(s=>s.paused)?'paused':'playing');
   if(state!=='paused')this.restartBy=null;
   this.running=state==='playing';
   this.broadcast({type:'status',state,draft:this.draft,heroes:this.seats.map(s=>s?.hero),restartBy:this.restartBy,challenge:this.challenge,revision:this.revision,
     summary:this.challenge&&this.arena?.end?{...this.arena.summary(),config:this.arena.config}:undefined,score:this.arena?.score,round:this.round,paused:this.seats.map(s=>!!s?.paused),ready:this.seats.map(s=>!!s?.ready)});
   if(this.arena)this.broadcast(this.arena.snapshot());
 }
 finish(reason){
   this.ended=true;clearInterval(this.timer);
   for(const s of this.seats)close(s?.ws,reason);
 }
 tick(){
   const now=Date.now();
   if(now-this.created>(this.arena?7200000:600000))return this.finish('Room expired');
   for(const s of this.seats)if(s){
     if(!s.ws&&now-s.seen>90000)return this.finish('The other player did not reconnect');
     if(s.ws&&now-s.seen>16000){
       s.ws.close(4001,'Connection idle');s.ws=null;s.seen=now;this.status();
     }
   }
   if(!this.running)return;
   this.arena.step(.05);
   if(this.arena.end)this.status();
   else {this.half=!this.half;if(this.half)this.broadcast(this.arena.snapshot())}
 }
}
