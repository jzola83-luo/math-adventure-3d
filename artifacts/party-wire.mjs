import {chromium} from '@playwright/test';
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage();
 const url=process.env.URL||'http://127.0.0.1:8791/';
 await p.goto(new URL('/index.html',url).href,{waitUntil:'commit'});
 p.on('console',m=>{if(m.text().startsWith('room '))console.log(m.text())});
 await p.waitForLoadState('domcontentloaded');
 await p.evaluate(async()=>{
 const code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
 const base=location.origin.replace('http','ws')+'/party/'+code;
 const sockets=[],states=[],reports=[0,0],bossHits=[0,0],ends=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
 let phase=false;
 function join(i){
   return new Promise((resolve,reject)=>{
     const s=sockets[i]=new WebSocket(base);
     s.onopen=()=>s.send(JSON.stringify({type:'hello',token:crypto.randomUUID(),create:i===0,hero:'lucien'}));
     s.onmessage=e=>{
       const m=JSON.parse(e.data);
       if(m.type==='seat'){if(i===2)reject(Error('third seat'));else resolve()}
       if(m.type==='status')ends[i]=m.state;
       if(m.type==='world'){
         states[i]=m;
         if(m.foes.some(w=>w.phase===2))phase=true;
         for(const [type,key,n] of m.events)if(type==='hit'){reports[i]+=n;if(key==='king')bossHits[i]+=n}
       }
     };
     s.onclose=e=>{if(i===2&&e.reason.includes('full'))resolve();else reject(Error(e.reason))};
   });
 }
 await join(0);await join(1);await join(2);
 console.log('room capacity checked');
 const path=[[0,20],[0,13],[-12,12],[-12,8.65],[0,8.65],[0,-2],[13,-3],[13,-9],[-1,-11],[-1,-20],[-9,-22],[0,-21]];
 const indices=[0,0];
 let ending=false;
 for(let tick=0;tick<720;tick++){
   await wait(104);
   if(ends.every(x=>x==='won'))break;
   if(states.length<2)continue;
   if(states[0].data.king&&!ending){ending=true;path.push([0,-32])}
   for(let i=0;i<2;i++){
     const m=states[i],self=m.players[i],other=m.players[1-i];
     const [x,,z]=self.p;
     const dist=([u,,v])=>Math.hypot(x-u,z-v);
     const target=m.foes.filter(w=>w.hp).sort((a,b)=>dist(a.p)-dist(b.p))[0];
     const msg={type:'input',epoch:m.epoch,angle:Math.PI,aim:1,speed:5,p:self.p};
     if(!other.hp&&dist(other.p)<2.7)msg.act='revive';
     else if(target){
       const d=dist(target.p);
       if(i===0&&d<4.2&&!self.skill)msg.act='skill';
       else if(!self.cd&&d<(i?17:2.85)){
         msg.act='attack';msg.dir=[target.p[0]-x,0,target.p[2]-z];msg.tip=[x,1.18,z];
       }
     }
     if(path[indices[i]]){
       const [u,v]=path[indices[i]],d=Math.hypot(x-u,z-v),t=Math.min(.59/d,1);
       if(d<.38)indices[i]++;
       else msg.p=[x+t*(u-x),0,z+t*(v-z)];
     }
     sockets[i].send(JSON.stringify(msg));
   }
   if(tick%50===0)console.log('room '+JSON.stringify([indices,states[0].players.map(q=>[q.p,q.hp]),states[0].data.bells,bossHits,ends]));
   if(ends.includes('lost'))break;
 }
 await wait(300);
 console.log('room results '+JSON.stringify({ends,reports,bossHits,phase}));
 if(ends.length!==2||!ends.every(s=>s==='won')||reports[0]!==reports[1]||!phase||!bossHits[1])throw Error('inconsistent outcome');
 sockets[0].send('{"type":"retry"}');sockets[1].send('{"type":"retry"}');
 await wait(550);
 if(!states.every(s=>s.players[0].hp===100&&s.data.bells.length===0))throw Error('retry failed');
 sockets[0].send('{"type":"leave"}');
 });
 console.log('wire test passed');
}finally{await b.close()}
