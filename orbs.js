// Shared spell geometry for the cursor, solo simulation and the room.
export const hpFor=key=>key==='magnus'?95:key==='maw'?130:key==='alistair'?140:key==='evangeline'?90:100;
export const heroes=['lucien','vale','alistair','evangeline','edmund','frost','doctor','maw','percival','magnus'];
export function sample(o,t){
 const [x,y,z]=o.from,[u,h,v]=o.end;
 return [x+(u-x)*t,y+(h-y)*t+4*t*(1-t)*o.lift,z+(v-z)*t];
}
export function spell(p,dir,kind,floor,blocked){
 const d=Math.hypot(dir[0],dir[2])||1;
 const f=Math.min(16,Math.max(2,d))/d;
 const x=p.x+dir[0]*f,z=p.z+dir[2]*f;
 const o={from:[p.x,p.y+1.64,p.z],end:[x,floor(x,z)+.12,z],lift:1.25+.17*d*f,duration:.39+.035*d*f,stop:1,kind};
 for(let i=1;i<=96;i++){
   const [a,b,c]=sample(o,i/96);
   if(blocked(a,c,.04,b)||b<floor(a,c)){o.stop=(i-1)/96;break}
 }
 return o;
}
export function bursts(o,floor){
 const [x,y,z]=sample(o,o.stop),out=[];
 const add=(delay,dx,dz,r,n)=>out.push({kind:o.kind,secondary:delay>0,at:o.duration*o.stop+delay,x:x+dx,y:dx||dz?floor(x+dx,z+dz)+.12:y,z:z+dz,r,n});
 add(0,0,0,2.65,62);
 const count=o.kind==='royal'?7:o.kind==='cluster'?4:0;
 for(let j=0;j<count;j++){
   const a=j*2*Math.PI/count,d=o.kind==='royal'?2.45:2;
   add(o.kind==='royal'?.21+j*.145:.29,d*Math.cos(a),d*Math.sin(a),o.kind==='royal'?2.85:2.2,o.kind==='royal'?27:14);
 }
 return out;
}
export const inBurst=(b,p,r=0)=>Math.hypot(b.x-p.x,b.z-p.z)<b.r+r*.45&&Math.abs(b.y-p.y)<2.45;
