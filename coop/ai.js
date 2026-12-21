import {Vector3} from 'three/src/math/Vector3.js';
const v=(...args)=>new Vector3(...args);
import {bosses,fightBoss} from './bosses.js';
import {recoilStep} from './reaction.js';
export const stats={
 ...Object.fromEntries(Object.entries(bosses).map(([k,b])=>[k,b.stats])),
 warden:[126,.64,1.18,0xffba41],harrier:[54,.48,2.18,0x46ffbe],
 knight:[92,.54,1.55,0xff783c],stalker:[58,.43,2.55,0xda80ff],
 sentinel:[72,.51,1.3,0x69e9ff],king:[460,1.02,1.5,0xff385b]
};
export function decide(w,dt,time,ctx){
 if(w.chill>0){w.chill-=dt;dt*=.56}
 if(bosses[w.kind])return fightBoss(w,dt,ctx);
 const {player,move,unobstructed,launch,hurt,sound,flash,floorAt}=ctx;
 const p=w.position,king=w.king,rogue=w.kind==='stalker',warden=w.kind==='warden',harrier=w.kind==='harrier',ranged=king||harrier||w.kind==='sentinel';
 const dist=p.distanceTo(player),sees=dist<(king?27:17)&&unobstructed(p,player);
 w.cool-=dt;w.hurt=Math.max(0,w.hurt-dt);w.alert-=dt;
 if(recoilStep(w,dt,ctx))return false;
 // When a runner approaches in clear sight, melee guards can step across
 // their route. Estimate movement over a short window to smooth room packets.
 const tracking=sees&&w.tracked===player;
 const blend=1-Math.exp(-dt*8);
 w.vx=tracking?(w.vx||0)*(1-blend)+blend*(player.x-w.memory.x)/Math.max(dt,.001):0;
 w.vz=tracking?(w.vz||0)*(1-blend)+blend*(player.z-w.memory.z)/Math.max(dt,.001):0;
 w.tracked=sees?player:null;
 if(sees){w.memory.copy(player);w.alert=4}
 const dir=v().subVectors(w.memory,p);dir.y=0;dir.normalize();
 const fast=w.phase>=2,frenzy=w.phase===3;
 let moving=false;
 if(w.wind>0){
   w.wind=Math.max(0,w.wind-dt);

   if(!w.wind){

     if(w.burst){
       flash(w.target,w.area,w.kind);
       if(ctx.area)ctx.area(w,king?23:warden?20:rogue?10:15);
       else if(w.target.distanceTo(player)<w.area&&unobstructed(p,player))hurt(king?23:warden?20:rogue?10:15,dir);
     }else{
       const origin=ctx.origin(w),heading=w.target.clone().add(v(0,1.1,0)).sub(origin).normalize();
       const count=harrier?.5:king?(frenzy?3:fast?2:1):0;
       for(let j=-count;j<=count;j++)launch(origin,heading.clone().applyAxisAngle(v(0,1,0),j*(harrier?.32:.18)),true,w.kind);
     }
     sound(king?(w.burst?'quake':'judgment'):'strike-'+w.kind,w.burst?w.target:p);w.cool=king?(frenzy?.82:fast?1.18:1.9):warden?2.45:harrier?3.15:ranged?2.55:1.7;
   }
 }else if(sees&&w.cool<=0&&dist<(ranged?16:warden?3:1.95)){
   w.state='windup';w.target.copy(player);w.target.y=floorAt(player.x,player.z);
   w.burst=!ranged||(king&&++w.turn%2===0);
   w.wind=king?(frenzy?.9:1.12):warden?1.22:harrier?.98:rogue?.58:.85;w.area=w.burst?(king?(fast?3.35:2.55):warden?2.55:1.57):.74;
   sound(king?'tell-king':'call-'+w.kind,p);
 }else{
   let pace=w.speed;
   if(w.alert<=0){
     w.state='patrol';dir.copy(w.home).add(v(Math.sin(time*.47+w.seed)*2,0,Math.cos(time*.47+w.seed)*1.6)).sub(p);pace=.64;
   }else if(!sees){w.state='search';if(dir.lengthSq()&&w.memory.distanceTo(p)<.6)pace=0}
   else if(w.hurt>0||(ranged&&dist<5)){w.state='retreat';dir.negate();pace*=1.3}
   else if(harrier&&dist<11){
     w.state='circle';dir.applyAxisAngle(v(0,1,0),Math.cos(time*1.08+w.seed)>0?1.51:-1.51);
   }
   else if(rogue&&dist>3){w.state='flank';dir.applyAxisAngle(v(0,1,0),.85*Math.cos(time*.72+w.seed))}
   else if(dist<(ranged?10:1.3)){w.state='watch';pace=0}
   else w.state='pursue';
   if(!ranged&&sees&&(w.state==='pursue'||w.state==='flank')){
     const speed=Math.hypot(w.vx,w.vz);
     const closing=(p.x-player.x)*w.vx+(p.z-player.z)*w.vz;
     if(speed>3.4&&speed<9&&closing>0){
       const lead=Math.min(1.6,closing/(speed*speed));
       const crossing=v(player.x+w.vx*lead,p.y,player.z+w.vz*lead);
       if(crossing.distanceTo(p)<3.2&&unobstructed(p,crossing)){
         dir.subVectors(crossing,p);
         if(dir.lengthSq()<.0225)pace=0;
       }
     }
   }
   dir.y=0;dir.normalize();
   if(pace>0){
     const before=p.clone();move(p,dir.x*dt*pace,dir.z*dt*pace,.42);
     if(before.distanceTo(p)<dt*pace*.18)move(p,-dir.z*dt*pace,dir.x*dt*pace,.42);
     moving=before.distanceToSquared(p)>.000001;w.step+=dt*pace*5;
   }
   w.yaw=sees?Math.atan2(player.x-p.x,player.z-p.z):Math.atan2(dir.x,dir.z);
 }
 p.y=floorAt(p.x,p.z);
 return moving;
}
