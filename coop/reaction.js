// Shared displacement for PvE only. Force comes from the attack origin.
// No repeated stun from rapid fire, poison ticks or overlapping party hits.
import {bosses} from './bosses.js';
export function stagger(w,source,power){
 if(!w.hp||w.king||bosses[w.kind]||power<20||w.resist>0)return;
 const armored=w.kind==='warden',heavy=power>=50;
 if((armored&&!heavy)||(w.wind>0&&power<(armored?70:50)))return;
 const p=w.position??w.root.position;
 const x=p.x-source.x,z=p.z-source.z;
 const distance=(heavy?.46:power<32?.085:.17)*(armored?.48:1);
 const scale=distance/Math.max(.01,Math.hypot(x,z));
 const span=(heavy?.245:.135)*(armored?.78:1);
 w.reaction={x:x*scale,z:z*scale,remaining:span,span};
 w.resist=span+(heavy?.65:.38);
 w.state='stagger';
 if(w.wind){w.wind=0;w.area=0;w.cool=Math.max(w.cool,.54)}
}

export function recoilStep(w,dt,ctx){
 if(w.resist>0)w.resist=Math.max(0,w.resist-dt);
 const hit=w.reaction;
 if(!hit)return false;
 const before=hit.remaining/hit.span;
 hit.remaining=Math.max(0,hit.remaining-dt);
 // Integrate the ease-out exactly so displacement is frame-rate independent.
 const amount=before**3-(hit.remaining/hit.span)**3;
 const count=Math.ceil(Math.hypot(hit.x,hit.z)*amount/.07)||1;
 const p=w.position;
 for(let i=0;i<count;i++){
   const x=p.x,z=p.z;
   ctx.move(p,hit.x*amount/count,hit.z*amount/count,.42);
   const y=ctx.floorAt(p.x,p.z);
   if(Math.abs(y-p.y)>.32){p.x=x;p.z=z;break}
   p.y=y;
 }
 if(!hit.remaining){w.reaction=null;w.state='watch'}
 return true;
}
