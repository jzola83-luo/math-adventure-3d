// Floor-plane cone shared by the solo simulation and authoritative rooms.
export const gas={angle:.52,reach:4.4,boost:6.2,duration:5,cooldown:14,hit:35,tick:6};
export function exposed(p,d,target,boost){
 const x=target.x-p.x,z=target.z-p.z,r=Math.hypot(x,z);
 return r<=(boost?gas.boost:gas.reach)&&Math.abs(target.y-p.y)<1.85&&
   x*d.x+z*d.z>=r*Math.cos(gas.angle)*Math.hypot(d.x,d.z)&&Math.hypot(d.x,d.z)>.001;
}
export function infect(w,owner){
 w.poison={owner,left:3,next:w.poison?.next??.5};
}
export function poisonTick(w,dt){
 const a=w.poison;
 if(!a||!w.hp)return false;
 a.next-=dt;if(a.next>0)return false;
 a.next+=.5;if(!--a.left)w.poison=null;
 return true;
}
