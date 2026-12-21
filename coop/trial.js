import {Arena} from './arena.js';
import {stages,tiers,outside} from './challenges.js';

export class Trial extends Arena {
 constructor(heroes,config){
   super(heroes,false);
   this.config=config;
   this.tier=tiers[config.tier];
   this.remaining=this.tier.revives;
   this.zone={items:[],walls:[]};
   this.results=heroes.map(hero=>({hero,damage:0,revives:0,falls:0}));
   this.cleared=0;
   this.total=config.mode==='rush'?stages.length:1;
   this.enter(config.boss);
 }
 enter(stage){
   this.stage=stage;
   const {district,kind}=stages[stage];
   this.epoch++;
   this.data.id=district;this.data.king=false;this.data.dead=[];
   this.shots=[];this.magic=[];this.foes=[];this.events=[];
   this.resetPlayers();
   for(const a of this.players){
     a.p.set(a.i?1.3:-1.3,0,6.3);
     if(a.hp&&this.cleared)a.hp=Math.min(a.max,a.hp+20);
   }
   this.spawn(kind,0,-5.2,'trial/'+stage);
   const w=this.foes[0];
   w.max=w.hp=Math.round(w.max*this.tier.hp);
   w.trial=true;
   this.phase='intro';this.left=3.5;
 }
 floor(){return 0}
 wall(x,z,r){return outside(this.stage,x,z,r)}
 input(i,m){
   if(this.phase!=='fight'||this.end||m.epoch!==this.epoch)return;
   if(![undefined,'','skill','attack','jump','dash','revive','channel','lift'].includes(m.act))return;
   if(m.act==='revive'&&this.remaining===0)return;
   const ally=this.players[1-i],down=!ally.hp;
   super.input(i,m);
   if(down&&ally.hp){
     this.results[i].revives++;
     if(this.remaining!==null)this.remaining--;
   }
 }
 damage(w,power,a){
   if(this.phase!=='fight'||!w.hp||this.end)return;
   const before=w.hp;
   super.damage(w,power,a);
   this.results[a.i].damage+=before-w.hp;
   w.phase=w.hp<=w.max*.3?3:w.hp<=w.max*.65?2:1;
   if(!w.hp){
     this.cleared++;
     this.phase='clear';this.left=2.4;
     this.shots=[];this.magic=[];
   }
 }
 hurt(a,n){
   if(this.phase!=='fight'||!a.hp)return;
   super.hurt(a,Math.round(n*this.tier.damage));
   if(!a.hp)this.results[a.i].falls++;
 }
 step(dt){
   if(this.end)return;
   if(this.phase==='fight'){
     super.step(dt);
     if(this.phase==='clear'){this.magic=[];this.shots=[]}
     return;
   }
   this.left=Math.max(0,this.left-dt);
   if(this.left>.0001)return;
   if(this.phase==='intro')this.phase='fight';
   else if(this.cleared===this.total)this.end='won';
   else this.enter(this.stage+1);
 }
 summary(){
   const falls=this.results.reduce((n,a)=>n+a.falls,0);
   const pace=this.time/this.total/this.tier.hp;
   const grade=this.end!=='won'?'—':!falls&&pace<=25?'S':falls<=1&&pace<=45?'A':falls<=3?'B':'C';
   return {heroes:this.results,cleared:this.cleared,total:this.total,seconds:Math.floor(this.time),grade};
 }
 snapshot(){
   const m=super.snapshot();
   m.trial={stage:this.stage,phase:this.phase,left:Math.round(this.left*100)/100,remaining:this.remaining,
     seconds:Math.floor(this.time),total:this.total,cleared:this.cleared};
   return m;
 }
}
