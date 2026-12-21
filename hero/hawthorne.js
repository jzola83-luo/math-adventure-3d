import * as T from 'three';
import {add,path,oval,fabric,sheet,group,batch} from './portrait.js';
const {sin,cos,PI}=Math;
const brass=fabric(0xe9b765,.31,.63),steel=fabric(0x43434b,.32,.65),edge=fabric(0xbdb6ad,.29,.67),strap=fabric(0x542e22),light=new T.MeshBasicMaterial({color:0xa4ffad});
const gem=fabric(0x008753,.21,.3);gem.emissive.setHex(0x00a557);
export function emerald(parent,size){
 const g=group(parent);
 add(g,gem,new T.IcosahedronGeometry(size*.76,1));
 add(g,light,new T.OctahedronGeometry(size*.9)).scale.set(.5,1,.5);
 for(let i=0;i<3;i++)add(g,brass,new T.TorusGeometry(size,.064*size,5,28)).rotation.set(.43*i,i*PI/3,0);
 batch(g);return g;
}
export function officer(chest){
 const belt=(u,t)=>[-.193+.332*t+.044*(u-.5),.493-.387*t+.036*(u-.5),.067+.105*sin(t*PI)+.021*t];
 add(chest,strap,sheet(4,24,belt));
 for(const u of [.08,.92])path(chest,brass,Array.from({length:14},(_,j)=>belt(u,j/13)),.0013);
 const buckle=add(chest,brass,new T.TorusGeometry(.031,.005,6,4),-.051,.329,.184);buckle.rotation.z=.04;
 path(chest,strap,[[-.193,.493,.051],[-.161,.452,-.093],[.018,.23,-.129],[.139,.106,-.066]],.022);
 for(const x of [-.105,-.174]){
  const g=emerald(chest,.037);g.position.set(x,.012+(x+.105)*.43,.129);
  path(chest,brass,[[x,.08,.103],[x-.009,.048,.132],[x,g.position.y,.129]],.002);
 }
 for(const s of [-1,1]){
   for(let i=0;i<4;i++){
     const panel=(u,t)=>{
       const a=(u-.5)*3.5;
       return [s*(.18+.075*sin(t*1.58)+.017*i+.048*cos(a)),.49-.046*i-.08*t+.031*cos(a)*(1-t)-.04*cos(3*a)*t*t,.143*sin(a)];
     };
     add(chest,steel,sheet(24,9,panel));
     path(chest,i%2?edge:brass,Array.from({length:25},(_,j)=>panel(j/24,1)),.0032);
   }
   oval(chest,steel,s*.24,.499,.03,.085,.056,.113);
   const beak=add(chest,steel,new T.ConeGeometry(.045,.129,10),s*.24,.47,.17);
   beak.rotation.x=2.02;
   for(const j of [-1,1])oval(chest,brass,s*.24+j*.044,.511,.115,.01,.007,.009);
   for(let j=0;j<6;j++)path(chest,edge,[[s*.24,.55,.07],[s*(.3-.006*j),.53,.035-.02*j],[s*.315,.48,.012-.022*j]],.002);
 }
}
