import * as T from 'three';
import {BLOOD} from './hero/blood.js';

const {sin,cos,PI,sqrt}=Math;
const hue={lucien:0xbe76ff,evangeline:0xff3159,maw:0xff9326,vale:0xffcc86,
  magnus:0xff8328,percival:0xffce79,frost:0x63ddff,edmund:0x52ffc9,alistair:0x45ff92,doctor:0xcf68ff};
const ink=Object.fromEntries(Object.entries(hue).map(([id,hex])=>[id,new T.Color(hex)]));
const white=new T.Color(0xfff5df);

// All transient strips use one bounded dynamic vertex buffer, including both
// players in a room. Position is local right, height, forward from the event.
export function combatEffects(scene){
 const small=matchMedia('(pointer:coarse)').matches;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const size=small?3600:7200;
 const geo=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
 const col=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('color',col);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
   side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 mesh.material.forceSinglePass=true;mesh.visible=false;mesh.frustumCulled=false;
 mesh.renderOrder=3;scene.add(mesh);
 const pool=Array.from({length:small?14:26},()=>({origin:new T.Vector3(),left:0}));
 let cursor=0,n=0;
 function emit(draw,p,yaw,id,life,r,side=1,tilt=0){
   const e=pool[cursor++%pool.length];
   e.origin.copy(p);e.sin=sin(yaw);e.cos=cos(yaw);e.color=ink[id]||white;
   e.left=e.duration=life;e.r=r;e.draw=draw;e.side=side;e.tilt=tilt;
   return e;
 }
 function vertex(e,x,y,z,c,alpha){
   if(n>=size)return;
   pos.setXYZ(n,e.origin.x+e.cos*x+e.sin*z,e.origin.y+y,e.origin.z-e.sin*x+e.cos*z);
   col.setXYZW(n++,c.r,c.g,c.b,alpha);
 }
 // Taper an inner coloured veil up to a sharp, almost white edge.
 function crescent(e,t){
   const seg=small?16:24,r=e.r*(.86+.17*sqrt(t));
   const reach=1.18,limit=reach*Math.min(1,.13+4*t),start=reach*(t*t*1.92-1);
   const fade=(1-t*t)*(reduced?.48:1);
   function v(j,lane){
     const u=j/seg,a=(start+(limit-start)*u)*e.side;
     const envelope=Math.max(0,sin(u*PI))**.7,edge=lane===1;
     const radius=r-envelope*(lane===0?.19:edge?.04:0);
     const x=radius*sin(a);
     vertex(e,x,1.16+e.tilt*x+(edge?.042:lane===0?.197:0),radius*cos(a),
       edge?white:e.color,fade*(lane===0?0:edge?.99:.79)*envelope);
   }
   for(let j=0;j<seg;j++)for(let k=0;k<2;k++){
     v(j,k);v(j,k+1);v(j+1,k);v(j+1,k);v(j,k+1);v(j+1,k+1);
   }
 }
 function star(e,t){
   const rays=small?8:13,length=e.r*(.36+1.1*sqrt(t));
   for(let j=0;j<rays;j++){
     const a=j*2.4+e.tilt,dx=sin(a),dy=cos(a);
     const w=.036*e.r*(1-t),z=.52*length*t;
     const h=length*(.54+.11*(j%5)),l=h*t;
     vertex(e,dx*l-w*dy,dy*l+w*dx,z,white,1-t);
     vertex(e,dx*l+w*dy,dy*l-w*dx,z,e.color,1-t);
     vertex(e,dx*h,dy*h,z+.17*(j%3-1),e.color,.15*(1-t));
   }
 }
 function ground(e,t){
   const radius=e.r*(.22+.78*(1-(1-t)**4)),opacity=Math.min(1,(1-t)*1.6);
   const seg=small?32:52;
   function point(i,inner){
     const a=i*2*PI/seg,r=radius-(inner?.049:0);
     vertex(e,r*sin(a),.052,r*cos(a),e.color,inner?0:opacity);
   }
   for(let i=0;i<seg;i++){
     point(i,0);point(i,1);point(i+1,0);point(i+1,0);point(i,1);point(i+1,1);
   }
   // Radiating, broken seams with a stationary tip once the shockfront passes.
   for(let i=0;i<(small?7:11);i++){
     let x=0,z=0;
     for(let j=1;j<=5;j++){
       const a=i*2.4+.18*sin(j*7.9+i),r=Math.min(radius,e.r*j*(.116+.024*(i%4)));
       const dx=r*sin(a),dz=r*cos(a),w=.032*(1-j/6);
       vertex(e,x-w*cos(a),.058,z+w*sin(a),e.color,opacity);
       vertex(e,x+w*cos(a),.058,z-w*sin(a),white,opacity);
       vertex(e,dx,.058,dz,e.color,opacity*.71);
       x=dx;z=dz;if(r>=radius)break;
     }
   }
 }
 function slash(p,yaw,id,chain,beast){
   const side=chain===2?-1:1;
   if(id==='maw'&&!beast){
     const point=emit(star,p,yaw,id,.15,.44,side).origin;
     point.x+=sin(yaw)*.91;point.y+=1.27;point.z+=cos(yaw)*.91;
     return;
   }
   const radius=id==='evangeline'?BLOOD.reach:id==='maw'?2.65:2.53;
   const count=id==='maw'?3:id==='evangeline'&&chain===3?2:1;
   for(let i=0;i<count;i++){
     const edge=emit(crescent,p,yaw,id,chain===3?.31:.225,radius-i*.063,side,
       count===2?(i?-.32:.32):chain===3?.39:.24*side);
     edge.origin.y+=(i-(count-1)/2)*.136;
   }
   if(chain===3&&beast)emit(ground,p,yaw,id,.54,3.35);
 }
 function impact(p,origin,id,heavy,finish,floor){
   const yaw=Math.atan2(p.x-origin.x,p.z-origin.z);
   emit(star,p,yaw,id,finish?.39:heavy?.285:.18,(finish?1.38:heavy?.92:.59)*(reduced?.6:1),1,cursor*.43);
   if(heavy||finish)emit(ground,p,yaw,id,finish?.78:.49,finish?2.18:1.27).origin.y=floor;
 }
 function update(dt){
   n=0;
   for(const e of pool)if(e.left>0){
     e.draw(e,1-e.left/e.duration);
     e.left-=dt;
   }
   mesh.visible=n>0;
   if(n){
     geo.setDrawRange(0,n);
     for(const a of [pos,col]){
       a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;
     }
   }
 }
 return {slash,impact,update,
   cast(p,yaw,id){emit(star,p,yaw,id,.16,id==='edmund'?.29:.43,1,cursor)},
   reset(){mesh.visible=false;for(const e of pool)e.left=0},
   get vertices(){return mesh.visible?geo.drawRange.count:0}};
}
