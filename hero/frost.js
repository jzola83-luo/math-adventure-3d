import * as T from 'three';
import {group,add,path,oval,batch,sheet,fabric} from './portrait.js';
const {sin,cos,PI}=Math;
const ice=fabric(0x7cdafa,.19,.38),white=fabric(0xecfcff),silver=fabric(0xd8edff,.26,.58);
const glow=new T.MeshBasicMaterial({color:0x9cffff});
function shard(parent,x,y,z,r,h,mat=ice){
 const o=add(parent,mat,new T.OctahedronGeometry(1),x,y,z);
 o.scale.set(r,h,r);return o;
}
export function regalia(root,hips,chest,head,arms){
 const crown=group(head,0,.282,0);
 crown.scale.set(.91,.79,.93);
 for(let i=-6;i<=6;i++){
   const a=i*.271,x=.121*sin(a),z=.118*cos(a),h=.046+.051*(1-Math.abs(i)/6)+(i%2?-.028:0);
   shard(crown,x,h*.54,z,.021,h,i%2?silver:ice).rotation.z=-a*.31;
   shard(crown,x,0,z+.012,.012,.018,glow);
 }
 for(const s of [-1,1]){
   path(crown,silver,[[0,-.042,.126],[s*.086,-.009,.089],[s*.126,0,0]],.005);
   for(let i=0;i<7;i++){
     const a=(i-3)*.36;
     oval(chest,white,s*(.127+.117*cos(a)),.49+.024*sin(a*4),.145*sin(a),.081,.055,.061);
     shard(chest,s*(.175+.132*cos(a)),.507,.133*sin(a),.029,.08+(i%2)*.04).rotation.z=-s*.74;
   }
   for(let j=0;j<3;j++){
     path(chest,silver,[[s*.19,.459,-.08],[s*.125,.368-j*.036,-.137],[0,.329-j*.034,-.149]],.003);
   }
   shard(chest,s*.067,.365,.14,.021,.079).rotation.z=-s*.32;
 }
 shard(chest,0,.288,-.164,.036,.086,glow);
 shard(crown,0,-.037,.131,.015,.032,glow);batch(crown);
 const train=group(hips);
 for(let j=0;j<11;j++){
   const a=(j-5)*.37;
   add(train,j%2?ice:silver,sheet(7,15,(u,t)=>{
     const angle=a+(u-.5)*.39,r=.177+.208*t*t;
     return [r*sin(angle),.04-t*(.66+.16*cos(a)-.18*Math.abs(u-.5)), -r*.85*cos(angle)-.022-.27*t*t];
   }));
   shard(train,.306*sin(a),-.525-.103*cos(a),-.288*cos(a)-.213,.018,.091,glow);
 }
 batch(train);
 const focus=group(arms[1].hand,0,-.186,.018);
 shard(focus,0,0,0,.067,.14,ice);
 for(let j=0;j<6;j++){
   const a=j*PI/3;
   shard(focus,.094*cos(a),0,.094*sin(a),.014,.061,glow);
 }
 batch(focus);
 const halo=group(root);
 for(let j=0;j<5;j++){
   const a=j*PI*.4;
   shard(halo,.47*cos(a),1.07+.11*sin(3*a),.47*sin(a),.018,.059,ice);
 }
 batch(halo);
 return {tip:focus,animate({time,aim,fire,run,burst,kick}){
   const wave=burst?sin(PI*burst/.47):0;
   const gather=sin(PI*aim);
   arms.forEach(({upper,fore,hand},i)=>{
     const s=i?1:-1;
     upper.rotation.set(-.21-(i?1.18:.38)*aim-.36*kick-.83*wave,s*((i?-.14:.19)*aim+.11*kick),s*(.28+.36*wave+(i?-.15:.47)*aim));
     fore.rotation.set(-.59+.38*aim-.32*kick,0,s*(.15-.12*aim));
     upper.rotation.z+=s*(.41*gather+(i?-.14:.29)*kick);
     fore.rotation.x-=.52*gather;
     hand.rotation.x=-.12-.29*aim+.48*kick;
     hand.rotation.z=s*(.36*gather-.22*kick);
   });
   chest.rotation.y+=.40*aim+.31*gather-.49*kick;
   chest.rotation.x+=.21*kick-.12*wave;
   head.rotation.y=-.71*chest.rotation.y;
   focus.rotation.y=time*2.7;
   focus.scale.setScalar((1+.062*sin(time*4)+aim*.29)*(1-fire*.93));
   train.rotation.x=.29*run+.03*sin(time*2.4);
   train.rotation.z=.046*sin(time*2);
   halo.rotation.y=time*1.43;halo.position.y=.07*sin(time*2.6)+wave*.4;
 }};
}
export function frostWave(scene){
 const root=group(scene);
 const mat=new T.MeshBasicMaterial({color:0x71eaff,transparent:true,depthWrite:false,side:T.DoubleSide});
 add(root,mat,new T.RingGeometry(.96,1,96)).rotation.x=-PI/2;
 for(let i=0;i<36;i++){
   const a=i*PI/18;
   shard(root,.92*sin(a),.026,.92*cos(a),.018,i%3?.068:.123,mat);
 }
 batch(root);root.visible=false;
 let life=0;
 return {cast(p,r){root.position.copy(p);root.position.y+=.05;life=.52;root.userData.radius=r},
 update(dt){
   life=Math.max(0,life-dt);root.visible=life>0;
   const r=root.userData.radius*(1-(life/.52)**3);
   if(life){root.scale.set(r,4,r);mat.opacity=Math.min(.85,life*3)}
 }};
}
