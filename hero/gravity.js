// Shared by the solo game, co-op rooms and duels. Positions in metres.
export const GRAVITY={range:13,radius:8,charge:60,hold:1.5,film:7,power:70,duelPower:55};
export const cargo={rubble:35,crate:42,barrel:50,bench:60};
export function looseObjects(id,arena){
 const sites=arena?[['rubble',-4,5],['rubble',4,-5],['bench',4,5],['bench',-4,-5]]:
   [['rubble',-1.75,23.6],['bench',3.8,21.9],['rubble',-3,7],['bench',3,-6],['rubble',-2,-18]];
 return sites.map(([type,x,z],i)=>({type,x,z,key:'gravity-'+id+'-'+i}));
}
export function charge(value,dt,active){
 return active?Math.min(60,Math.round((value+dt)*1e6)/1e6):value;
}
export function victims(p,targets,clear){
 const list=[];
 for(const w of targets){
   const q=w.position??w.root?.position??w.p;
   const d=Math.hypot(q.x-p.x,q.z-p.z);
   if(w.hp&&d<=GRAVITY.radius&&!w.dash&&!w.flight&&clear(p,q))list.push([d,w]);
 }
 return list.sort((a,b)=>a[0]-b[0]).map(pair=>pair[1]);
}
export function toss(p,dir,type,blocked,floor){
 const len=Math.hypot(dir[0],dir[2]);
 if(!len||!Number.isFinite(len))return;
 const dx=dir[0]/len,dz=dir[2]/len,meteor=type==='meteor',rock=type==='rock';
 let d=rock?GRAVITY.range:Math.min(GRAVITY.range,Math.max(1,len));
 for(let i=.15;i<=d+.15;i+=.15){
   const x=p.x+i*dx,z=p.z+i*dz;
   if(blocked(x,z,.08,floor(x,z)+1)){d=Math.max(0,i-.15);break}
 }
 const x=p.x+d*dx,z=p.z+d*dz;
 return {type,x,y:floor(x,z),z,dx,dz,d,from:[p.x,p.y,p.z],span:meteor?.76:rock?Math.max(.1,d/22):.29+d*.034,r:meteor?2.5:rock?.45:1.65};
}
export function trajectory(m,t){
 const [x,y,z]=m.from;
 if(m.type==='meteor')return [m.x,m.y+12*(1-t*t)+.36,m.z];
 return [x+m.dx*m.d*t,y+1.26+(m.y-y)*t+(m.type==='rock'?0:7*t*(1-t)-.86*t),z+m.dz*m.d*t];
}
export function gravityHit(m,prev,age,targets,clear,duel=false){
 const rock=m.type==='rock';
 if(!rock&&age<m.span)return [];
 const found=[];
 for(const w of targets){
   if(!w.hp||w.dash||w.flight)continue;
   const p=w.position??w.root?.position??w.p;
   const t=rock?Math.max(prev/m.span,Math.min(1,age/m.span,((p.x-m.from[0])*m.dx+(p.z-m.from[2])*m.dz)/(m.d||1))):1;
   const [x,y,z]=trajectory(m,t);
   if(Math.abs(p.y+1-y)>1.95||Math.hypot(x-p.x,z-p.z)>m.r+(w.radius??.32))continue;
   if(!clear(m.from,p))continue;
   const power=rock?22:m.type==='meteor'?48:cargo[m.type];
   found.push({w,t,power:duel?Math.round(power*.5):power});
 }
 return rock?found.sort((a,b)=>a.t-b.t).slice(0,1):found;
}
