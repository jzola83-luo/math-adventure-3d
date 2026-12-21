import {Vector3} from 'three/src/math/Vector3.js';

export const bosses={
 merchant:{name:'The Plague Merchant',stats:[360,.87,1.7,0xbafa48],moves:['plague','swarm'],hint:'Leave the swarm, then dodge sideways'},
 queen:{name:'The Thorn Queen',stats:[410,.82,2.5,0xff58a9],moves:['pounce','thorns'],hint:'Sidestep the leap and punish the landing'},
 collector:{name:'The Bone Collector',stats:[440,.85,1.55,0x66eeff],moves:['souls','grave'],hint:'Slip between the soul volleys'},
 oracle:{name:'The Chronomancer',stats:[480,.8,1.65,0xd598ff],moves:['echo','rift'],hint:'Keep moving until the last echo fades'}
};
const up=new Vector3(0,1,0);
function lock(w,ctx,state,radius,delay){
 w.state=state;w.area=radius;w.wind=delay;
 w.target.copy(ctx.player);
 w.target.y=ctx.floorAt(w.target.x,w.target.z);
 ctx.sound('tell-'+w.kind,w.position);
}
function advance(w,ctx,dir,distance){
 const p=w.position;
 ctx.move(p,dir.x*distance,dir.z*distance,.55);
 p.y=ctx.floorAt(p.x,p.z);
 w.step+=distance*4;
}
export function fightBoss(w,dt,ctx){
 const p=w.position,hero=ctx.player,fast=w.phase>=2,frenzy=w.phase===3;
 const dist=p.distanceTo(hero),seen=(w.trial||dist<18)&&ctx.unobstructed(p,hero);
 w.cool-=dt;w.hurt=Math.max(0,w.hurt-dt);w.alert-=dt;
 if(seen){w.memory.copy(hero);w.alert=4}
 const dir=new Vector3().subVectors(w.wind?w.target:w.alert>0?w.memory:w.home,p);
 dir.y=0;
 const range=dir.length();dir.normalize();
 if(range>.01)w.yaw=Math.atan2(dir.x,dir.z);
 if(w.wind>0){
   w.wind=Math.max(0,w.wind-dt);
   const leap=w.state==='pounce';
   if(leap&&w.wind<.36&&range>.8)advance(w,ctx,dir,Math.min(range-.8,dt*22));
   if(w.wind)return leap&&w.wind<.36;
   ctx.sound(w.state==='echo'?'echoStrike':w.state,w.area?w.target:p);
   if(w.area){
     ctx.flash(w.target,w.area,w.kind);
     const damage=leap?22:w.state==='echo'?13:18;
     if(ctx.area)ctx.area(w,damage);
     else if(w.target.distanceTo(hero)<w.area&&ctx.unobstructed(p,hero))ctx.hurt(damage,dir);
   }
   const fan={plague:1,thorns:2,souls:3,rift:1}[w.state];
   if(fan){
     const origin=ctx.origin(w),heading=w.target.clone().add(up).sub(origin).normalize();
     for(let i=-fan-Number(fast);i<=fan+Number(fast);i++)
       ctx.launch(origin,heading.clone().applyAxisAngle(up,i*(w.state==='souls'?.42:.21)),true,w.kind);
   }
   if(w.repeat>0&&seen){
     w.repeat--;lock(w,ctx,w.state,w.area,w.state==='souls'?.57:.78);
   }else{w.cool=frenzy?.76:fast?1.15:1.8;w.state='recover'}
   return false;
 }
 const move=bosses[w.kind].moves[w.turn%2],reach=move==='pounce'?8:15;
 if(seen&&dist<=reach&&w.cool<=0){
   w.turn++;
   w.repeat=move==='echo'?(fast?2:1):((fast&&['souls','swarm'].includes(move))||frenzy?1:0);
   const radius={swarm:2.8,pounce:2.45,grave:3.1,echo:2.25}[move]||0;
   lock(w,ctx,move,radius,frenzy?(radius?.98:.75):radius?1.15:.88);
 }else if(range>(seen?Math.min(6,reach-1):.3)&&(w.trial||w.alert<=0||p.distanceTo(w.home)<15)){
   w.state='pursue';advance(w,ctx,dir,dt*w.speed*(fast?1.24:1));return true;
 }else w.state='watch';
 return false;
}
