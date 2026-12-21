import * as T from 'three';
import {stages} from './challenges.js';

const tau=2*Math.PI;
const palettes=[
 // haze, paving, stone, accent, light
 [0x563432,0xe4b581,0x5b3d32,0x953533,0xffba58],
 [0x184958,0x87bfb4,0x205456,0xc64179,0xffb4c9],
 [0x201b39,0x9995c3,0x393657,0x535483,0x86e6ff],
 [0x393865,0xc8bcf5,0x413257,0x614391,0xf5cfff],
 [0x4b2438,0xe3ac9c,0x482334,0xa71a3e,0xff9d65]
];

// Keep the sightline from any playable point clear, including the camera arm.
export function coliseum(scene,world,index){
 const {radius:r}=stages[index],root=new T.Group();
 const [fog,floor,stone,accent,light]=palettes[index];
 const metal=0xb58043,dark=0x191729;
 world.square.visible=false;world.relics.forEach(o=>o.visible=false);
 world.colliders=[];world.cameraBlocks=[];world.floorAt=()=>0;
 world.ground.material.color.setHex(floor);
 scene.background.setHex(fog);scene.fog.color.setHex(fog);scene.fog.density=.023;
 scene.add(root);
 root.add(new T.HemisphereLight(0xe3ecff,light,.76));
 const geom={block:new T.BoxGeometry(),spire:new T.ConeGeometry(.5,1,8),
  pillar:new T.CylinderGeometry(.5,.5,1,10),ball:new T.SphereGeometry(.5,12,8),
  arch:new T.TorusGeometry(1,.084,6,32,Math.PI),band:new T.TorusGeometry(1,.022,5,48),
  shard:new T.OctahedronGeometry(.5)};
 const chunks=new Map(),pivot=new T.Object3D(),unit=new T.Object3D();
 function place(shape,c,x,y,z,w,h,d,roll=0){
   const key=shape+(c===light?'lit':'');
   if(!chunks.has(key))chunks.set(key,{shape,list:[],lit:c===light});
   unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.z=roll;
   unit.updateMatrix();pivot.updateMatrix();
   chunks.get(key).list.push([new T.Matrix4().multiplyMatrices(pivot.matrix,unit.matrix),new T.Color(c)]);
 }
 const box=(...args)=>place('block',...args);
 const n=16,R=r+7,W=R*Math.tan(Math.PI/n)*2;
 for(let j=0;j<n;j++){
   const a=j*tau/n;
   pivot.position.set(-R*Math.sin(a),0,-R*Math.cos(a));pivot.rotation.y=a;
   const H=8+(j%3)*2;
   box(stone,0,H/2,-3,W+2,H,3);
   box(dark,0,H+.2,-3,W+2.5,.4,3.6);
   for(let i=-2;i<=2;i++){
     const y=H-1.7-Math.abs(i)*.4;
     box(j%3&&i%2?accent:light,i*1.21,y,-1.46,.43,1.7,.1);
   }
   place('pillar',stone,W/2,4,0,1,8,1);
   for(const y of [.28,1.1,5,7.6])place('pillar',metal,W/2,y,0,1.26,.19,1.26);
   place('spire',dark,W/2,9,0,1.74,3,1.74);
   place('shard',light,W/2,4,.6,.32,1.28,.36);
   place('arch',stone,0,4.9,0,W*.5,3.2,3);
   place('arch',metal,0,4.9,.22,W*.49,3.04,1.3);
   box(stone,0,.39,0,W,.78,1.25);
   if(index===0){
     // Striped canvas stalls with pendants, hanging chains and warm lamps.
     for(let k=-4;k<=4;k++){
       const x=k*W/9,c=k%2?accent:0xffb967;
       box(c,x,4.7,.5,W/9, .22,3.7);
       place('ball',c,x,4.59,2.27,W/9,.85,.25);
       if(!(k%2))box(0x583123,x,1,1.2,.8,2,.98);
     }
     for(const x of [-2,2]){
       box(dark,x,3.98,2.2,.046,1.6,.046);
       place('pillar',light,x,3.1,2.21,.47,.79,.47);
       place('spire',metal,x,3.69,2.21,.78,.5,.78);
     }
   }else if(index===1){
     for(let i=-3;i<=3;i++){
       const x=i*.88,y=1.6+1.04*Math.cos(i*5+j);
       place('ball',0x246355,x,1,.95,2.25,2.3,2.1);
       for(let k=0;k<5;k++){
         const angle=tau*k/5;
         place('ball',i%2?accent:0xf688b1,x+.32*Math.sin(angle),y+.38*Math.cos(angle),2,.47,1,.49,-angle);
       }
       place('ball',light,x,y,2.21,.33,.33,.34);
       place('ball',0x193940,x,8.4+y,1,4,4,4);
       place('ball',accent,x,9.6+y,1.2,3,2,3);
       box(0x225343,x,7.7-y/2,1,.082,y+2,.1);
     }
   }else if(index===2){
     for(let i=-2;i<=2;i++){
       const x=i*1.32,h=2+Math.cos(j*2+i*4)*.69;
       box(dark,x,h/2,1,.98,h,.55);
       place('arch',stone,x,h,1,.51,.7,1);
       box(light,x,h-.3,1.29,.045,.95,.06);box(light,x,h-.1,1.29,.47,.05,.06);
     }
     place('ball',0xd1c3a9,0,4.96,1,2.17,2.22,1.38);
     for(const s of [-1,1])place('ball',dark,s*.43,4.86,1.59,.66,.62,.3);
     for(let i=-2;i<=2;i++)box(0xd1c3a9,.21*i,4.02,1.42,.17,.51,.23);
   }else if(index===3){
     for(const size of [2.35,2.68,3.1])place('band',size===2.35?light:metal,0,4.05,.6,size,size,2);
     for(let i=0;i<12;i++){
       const a=i*tau/12;
       box(light,2.12*Math.sin(a),4.05+2.12*Math.cos(a),.7,.09,.31,.1,-a);
     }
     for(const a of [.6+j,.7-j*.62])box(metal,.9*Math.sin(a),4.05+.9*Math.cos(a),.8,.13,2.1,.1,-a);
     place('shard',light,0,4.05,.83,.6,1.14,.56);
   }else{
     box(accent,0,3.46,.34,3.9,6.28,.1);
     for(let i=-2;i<=2;i++){
       const h=2.85-Math.abs(i)*.62;
       box(metal,i*.65,2.7,.54,.18,1.32,.16);
       place('shard',light,i*.65,3.52+h/3,.58,.58,h,.21);
     }
     box(metal,0,2.12,.64,3,.22,.21);
     for(const x of [-2.6,2.6]){
       place('pillar',metal,x,1.6,1,.43,3.1,.43);
       place('shard',light,x,3.45,1,.54,1.65,.54);
     }
   }
 }
 // Floor inlays and a bright, continuous boundary matching the room collision circle.
 for(let j=0;j<48;j++){
   const a=tau*j/48;
   pivot.position.set(0,0,0);pivot.rotation.y=a;
   box(metal,0,.018,r-.61,.073,.018,j%4?.54:1.12);
   if(!(j%4))place('shard',light,0,.029,r-1.45,.27,.026,.58);
 }
 for(const {shape,list,lit} of chunks.values()){
   const m=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.65});
   const inst=new T.InstancedMesh(geom[shape],m,list.length);
   list.forEach(([matrix,c],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,c)});
   root.add(inst);
 }
 for(const size of [r,r-.25,r-1.96,4.42,4.21,1.5]){
   const mesh=new T.Mesh(new T.RingGeometry(size-(size===r?.14:.04),size,128),new T.MeshBasicMaterial({color:size===r?light:metal}));
   mesh.rotation.x=-Math.PI/2;mesh.position.y=.016;root.add(mesh);
 }
 return ()=>{scene.remove(root);for(const mesh of root.children)if(mesh.isMesh){
   mesh.dispose?.();mesh.geometry.dispose();mesh.material.dispose();
 }};
}
