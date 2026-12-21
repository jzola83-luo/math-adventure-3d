// Distances and time in world units and seconds. Both simulations use these paths.
export const windowTime=4, queenTime=18;
export const pieces=['Pawn','Pawn','Bishops','Rook','Queen'];
// Maximum travel for pawns and placement distance for the other pieces.
const ranges=[0,11,11,12,10,14];
const pawnSpeed=16/.66;
export const recoveryTime=n=>[.48,.48,.63,.75][n-1]??.48;
export function playMove(p,dir,n,blocked,floor){
 const length=Math.hypot(dir[0],dir[2]);
 if(!length||!Number.isFinite(length))return;
 const dx=dir[0]/length,dz=dir[2]/length;
 let d=n<=2?ranges[n]:Math.min(ranges[n],Math.max(1,length));
 for(let s=.12;s<=d+.12;s+=.12){
   const x=p.x+s*dx,z=p.z+s*dz;
   if(blocked(x,z,.07,floor(x,z)+1)){d=Math.max(0,s-.12);break}
 }
 const x=p.x+dx*d,z=p.z+dz*d;
 return {n,x,z,y:floor(x,z),dx,dz,d,from:[p.x,p.y,p.z]};
}
export const duration=n=>n<=2?ranges[n]/pawnSpeed:n===3?.52:n===4?.43:1.02;
export function pathAt(m,lane,t){
 const {n,x,y,z,d,dx,dz}=m;
 const along=n<=2?(t-1)*d:n===3?(t-1)*3.6:0;
 const cross=n===3?lane*(1-t)*3.6:n===4?(t-.5)*8:0;
 return [x+along*dx-cross*dz,y+(n<=2?(m.from[1]-y)*(1-t):n===3?3*(1-t)**2:n===5?5*Math.max(0,1-(t/.54)**3):0),z+along*dz+cross*dx];
}
export function sweepMove(m,previous,age,targets,hit,clear,duel=false){
 const {n,x,y,z}=m,span=duration(n);
 const damage=(pve,pvp)=>duel?pvp:pve;
 m.hits??=new Map();
 for(const w of targets){
   if(!w.hp)continue;
   const p=w.position??w.root?.position??w.p,r=w.radius??.32;
   if(!clear(m.from,p))continue;
   const deal=(mask,power)=>{
     const seen=m.hits.get(w)||0;
     if(seen&mask)return;
     m.hits.set(w,seen|mask);hit(w,power);
   };
   if(n===5){
     if(age<.55||Math.abs(y-p.y)>2.4)continue;
     const a=p.x-x,b=p.z-z,dist=Math.hypot(a,b);
     if(dist<2.15+r)deal(1,damage(45,31));
     else if(dist<=Math.min(7,(age-.55)*16)+r&&Math.abs(Math.sin(4*Math.atan2(a,b)))*dist<4*(.27+r))
       deal(1,damage(25,12));
     continue;
   }
   for(const lane of n===3?[-1,1]:[1]){
     const [ax,ay,az]=pathAt(m,lane,Math.min(1,previous/span));
     const [bx,by,bz]=pathAt(m,lane,Math.min(1,age/span));
     const u=bx-ax,v=bz-az;
     const f=Math.min(1,Math.max(0,((p.x-ax)*u+(p.z-az)*v)/(u*u+v*v||1)));
     if(Math.abs(p.y-ay-f*(by-ay))<1.55&&Math.hypot(p.x-ax-f*u,p.z-az-f*v)<r+(n===4?.93:.47)){
       deal(lane===1?1:2,n<=2?damage(18,9):n===3?damage(22,11):damage(40,19));
     }
   }
 }
}
