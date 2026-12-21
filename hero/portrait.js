import {refine} from './celestial.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {sin,cos,PI}=Math;
export const v=(...a)=>new T.Vector3(...a);
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
export function fabric(color,roughness=.57,metalness=.04){
 return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
}
export function add(parent,material,geometry,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
export function oval(parent,m,x,y,z,a,b,c){
 return add(parent,m,new T.SphereGeometry(1,18,12).scale(a,b,c),x,y,z);
}
export function path(parent,m,pts,r){
 return add(parent,m,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),18,r,6,false));
}
export function sheet(n,l,point){
 const pos=[],uv=[],indices=[];
 for(let j=0;j<=l;j++)for(let i=0;i<=n;i++){
   pos.push(...point(i/n,j/l));uv.push(i/n,1-j/l);
   const k=j*(n+1)+i;
   if(i<n&&j<l)indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
 }
 const geo=new T.BufferGeometry();
 geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;
}
export function batch(parent){
 const mats=new Map();
 for(const mesh of [...parent.children]){
   if(!mesh.isMesh||mesh.userData.keep)continue;
   const list=mats.get(mesh.material)||[];mesh.updateMatrix();
   list.push(mesh.geometry.clone().applyMatrix4(mesh.matrix));mats.set(mesh.material,list);parent.remove(mesh);
 }
 for(const [mat,geos] of mats)add(parent,mat,mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g)));
}
function lock(parent,m,pts,r,twist=0){
 const steps=m.name.startsWith("Coiffure")?36:18;
 const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p))),frames=curve.computeFrenetFrames(steps,false);
 add(parent,m,sheet(8,steps,(u,t)=>{
   const j=Math.round(t*steps),a=u*2*PI+t*twist,w=r*(1-t**2.3)*(.8+.2*sin(PI*t));
   return curve.getPointAt(t).addScaledVector(frames.normals[j],w*cos(a)).addScaledVector(frames.binormals[j],w*.61*sin(a)).toArray();
 }));
}
// Refit the studio portrait. Keep the skin, eye and lash surfaces aligned.
export function styleFace(head,male){
 const remove=[];
 head.traverse(m=>{
   if(!m.isMesh)return;
   const name=m.material.name;
   if(male&&(/Coiffure|Hair v2|lash fans/.test(name))){remove.push(m);return}
   const g=m.geometry=m.geometry.clone(),p=g.attributes.position,c=g.attributes.color;
   m.material=m.material.clone();
   if(!male){refine(m);return}

   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     if(c&&name.includes("Brows"))c.setXYZ(i,.035,.021,.031);
     const eye=Math.exp(-(((y-1.522)/.021)**2+((Math.abs(x)-.038)/.032)**2))*T.MathUtils.smoothstep(z,.02,.045);
     const jaw=Math.exp(-(((y-1.46)/.033)**2));
     p.setXYZ(i,x*(1+.084*jaw),y-.009*jaw-.29*(y-1.522)*eye+(name.includes('Brows')?-.004+.10*(Math.abs(x)-.037):0),z+.004*jaw);
     if(c&&name.includes('pigment'))c.setXYZ(i,c.getX(i)*.86,c.getY(i)*.96,c.getZ(i)*.98);

   }
   g.computeVertexNormals();
 });
 remove.forEach(m=>m.removeFromParent());
 if(!male)curtain(head);
}
export function waves(head){
 const hair=group(head),colors=[0x100e19,0x211c29,0x302635,0x191623].map(c=>fabric(c,.46));
 oval(hair,colors[0],0,.235,-.029,.107,.092,.099);
 oval(hair,colors[1],0,.163,-.059,.098,.102,.068);
 for(let j=0;j<38;j++){
   const a=(j/37-.5)*4.13,s=sin(a),c=-cos(a),h=.102+.044*sin(j*2.41)+.027*Math.abs(s);
   lock(hair,colors[j%4],[[0,.285,-.032],[s*.086,.277,c*.077-.015],[s*.108,.215,c*.107-.014],[s*.108+.016*cos(j),h+.032,c*.106-.012],[s*.125,h,c*.121]],.023,1.6);
 }
 for(const side of [-1,1])for(let j=0;j<19;j++){
   const t=j/18,x=side*(.043+.073*t),h=.231+.016*sin(j*1.7)-t**3*.063;
   lock(hair,colors[j%4],[[.02,.287,-.022],[x*.63,.316-.035*t,.025],[x,.26,.092-t*.025],[x+.011*side,h+.02,.092-.033*t],[x-.007*side,h,.091-.038*t]],.018,2);
 }
 for(let j=0;j<7;j++)lock(hair,colors[j%4],[[.053,.281,.014],[.014,.31-j*.004,.072],[-.049,.249+j*.004,.106],[-.027,.224,.11],[-.035+j*.004,.185+j*.005,.099]],.010,2);
 for(let j=0;j<18;j++){
   const t=j/17;
   lock(hair,colors[j%4],[[.061,.265,-.015],[.065-t*.044,.319+.012*sin(j),.048],[-.051-t*.025,.295-.04*t,.093],[-.102,.26-.049*t,.065],[-.089,.223-.039*t,.091]],.011,1.2);
 }
 for(let j=0;j<22;j++){
   const t=j/21,side=j%2?1:-1;
   lock(hair,colors[j%4],[[.069*side,.276,.025],[.033*side,.29-.032*t,.091],[.008*side,.257-.018*t,.106],[-.024*side,.23+.014*cos(j),.101],[-.05*side,.205+.012*sin(j*1.4),.098]],.009,1.4);
 }
 batch(hair);
}
export function braid(head){
 const tail=group(head,0,.215,-.082),silks=[0xe8e2fb,0xb1b1cc,0xd7d9eb].map(c=>fabric(c,.48));
 const band=fabric(0x5c357d),metal=fabric(0xf5dcc1,.29,.65);
 for(let k=0;k<3;k++){
   const points=[];
   for(let i=0;i<28;i++){
     const t=i/27,a=t*23+k*2*PI/3;
     points.push([.029*(1-.4*t)*sin(a),-.55*t,-.085*sin(t*1.9)-.03*t+.017*cos(a)]);
   }
   add(tail,silks[k],new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),96,.022,9));
   lock(tail,silks[k],[[0,-.53,-.115],[.009,-.591,-.117],[.024*k,-.66,-.161]],.022);
 }
 for(const [y,z,r] of [[0,0,.05],[-.54,-.114,.035]]){
   oval(tail,band,0,y,z,r,.034,r);add(tail,metal,new T.TorusGeometry(r,.005,6,24),0,y,z).rotation.x=PI/2;
 }
 batch(tail);
 return (time,motion)=>{tail.rotation.set(.13+.6*motion.trail,.08*sin(3*time),.27*motion.left+.08*sin(2*time))};
}

// Build in the imported head's coordinates so the existing curl morphs
// can carry the fine strands along with the larger sculpted locks.
function curtain(head){
 const layers=group(head,0,-1.37);
 const silk=[0xd2cbdc,0xe4dcec,0xbfb6ce,0xfff6f0].map(color=>{
   const m=fabric(color,.45);m.name='Coiffure | pearl wisps';return m;
 });
 for(const side of [-1,1]){
   for(let j=0;j<22;j++){
     const t=j/21,d=.0017*sin(12*j),w=.013*t;
     const shape=[[.001,1.612,.081],[.014+w,1.634+.023*t,.097-.032*t],[.033+w,1.634+.023*t,.106-.025*t],[.048+w,1.617+.026*t,.106-.019*t],[.062+w,1.574+.022*t,.095],[.088+w,1.546+.021*t,.077],[.11+w,1.553+.024*t,.042]];
     lock(layers,silk[j%4],shape.map(([x,y,z],i)=>[side*x,y+d+.003*side*sin(i),z+.003*cos(j*4+i)]),j%4===3?.00064:.0042,1.1);
   }
   for(let j=0;j<13;j++){
     const t=j/12,d=.006*sin(8*j),w=.011*t;
     const wave=[[.078,1.58,.053],[.082+w,1.538,.059],[.074+w,1.499,.061],[.088+w,1.469,.046],[.081+w,1.442,.059],[.068+w,1.418,.071],[.075+w,1.399,.076]];
     lock(layers,silk[j%4],wave.map(([x,y,z],i)=>[side*(x+d*sin(i*.94)),y+d*1.6+side*.006,z+.005*cos(i+j)]),j%4===3?.00065:.0035,1.9);
   }
   for(let j=0;j<5;j++){
     const t=j/4;
     lock(layers,silk[j%4],[[0,1.611,.092],[side*(.019+t*.007),1.625,.111],[side*.039,1.594,.105],[side*(.038+.007*t),1.57,.096],[side*(.031+.007*t),1.547+.013*t,.085]],.0007+.001*t,1);
   }
 }
 batch(layers);
}
