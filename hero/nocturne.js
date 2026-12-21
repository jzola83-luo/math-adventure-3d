import {ribbon} from './ribbon.js';
import * as T from 'three';
import {add,group,oval,batch,path,fabric} from './portrait.js';

export function nocturne(root,hips,arms){
 const ruby=new T.MeshBasicMaterial({color:0xff174a}),steel=fabric(0xc8bbcb,.23,.7);
 const daggers=arms.map(({hand},i)=>{
   const h=group(hand);
   const crystal=add(h,ruby,new T.OctahedronGeometry(1),0,-.27,0);
   crystal.scale.set(.048,.19,.021);
   add(h,new T.MeshBasicMaterial({color:0xffb9a6}),new T.OctahedronGeometry(1),0,-.27,0).scale.set(.018,.19,.023);
   for(const s of [-1,1])path(h,steel,[[0,-.1,0],[s*.05,-.083,0],[s*.092,-.055,0],[s*.08,-.108,0]],.009);
   oval(h,steel,0,-.106,0,.033,.045,.03);
   oval(h,ruby,0,-.1,.026,.019,.027,.014);
   batch(h);return h;
 });
 // A single bat silhouette with scalloped wings, repeated in a spiral.
 const shape=new T.Shape();
 shape.moveTo(-.024,.04);
 for(const [x,y] of [[-.016,.09],[0,.061],[.016,.09],[.024,.04],[.12,.11],[.23,.12],[.16,.043],[.15,-.02],[.09,0],[.056,-.049],[.029,-.026],[0,-.09],[-.029,-.026],[-.056,-.049],[-.09,0],[-.15,-.02],[-.16,.043],[-.23,.12],[-.12,.11]])shape.lineTo(x,y);
 const bats=new T.InstancedMesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0x280a21,side:T.DoubleSide}),19);
 root.add(bats);bats.frustumCulled=false;
 const obj=new T.Object3D();
 const ring=add(root,new T.MeshBasicMaterial({color:0xff1846,transparent:true,opacity:.84,side:T.DoubleSide}),new T.RingGeometry(.67,.71,64),0,.07,0);
 ring.rotation.x=-Math.PI/2;ring.castShadow=false;
 const trails=daggers.map(h=>ribbon(root,h,.46,0xff426c));
 return ({dt,time,air,aim,slash,chain,cut,evade,moon,run})=>{
   hips.visible=evade<.4;bats.visible=evade>0||moon>0;ring.visible=moon>0;
   ring.scale.setScalar(1+.06*Math.sin(time*7));
   for(let i=0;i<2;i++){
     const s=i?1:-1,{upper,fore,hand}=arms[i];
     const t=cut-(chain===3?(i-.5)*.105:0);
     const strike=chain===3||chain===i+1?T.MathUtils.smoothstep(t,0,.16)*(1-T.MathUtils.smoothstep(t,.5,.90)):0;
     const sweep=T.MathUtils.smoothstep(t,.22,.5);
     upper.rotation.order='YXZ';
     upper.rotation.x+=(-.45-.4*aim-upper.rotation.x)*(.4+.6*aim)-strike*(.92-.53*sweep);
     upper.rotation.z=s*(.29+.37*aim+.24*air-.49*strike);
     upper.rotation.y=s*(.4*aim+strike*(.32-1.85*sweep));
     fore.rotation.x=-.42-.4*aim-.4*run*(1-aim)+strike*.52;hand.rotation.x=.08-.28*strike*sweep;
     upper.rotation.x+=strike*(chain===3?s*.39:.21*s)*(2*sweep-1);
     daggers[i].rotation.set(.61+.33*strike,0,s*(.35-.84*strike*sweep));
     trails[i](dt,evade?0:strike);
   }
   if(!bats.visible)return;
   bats.count=evade?19:5;
   for(let j=0;j<bats.count;j++){
     const a=j*2.4+time*(evade?8:2.6),r=.52+.21*Math.cos(3*a+j);
     obj.position.set(Math.sin(a)*r,evade?.22+j*.087:.42+.23*Math.sin(a*2),Math.cos(a)*r);
     obj.rotation.set(.23,.4*Math.sin(a),.45*Math.cos(a));
     obj.scale.set(1,.68+.38*Math.sin(time*37+j),1).multiplyScalar(evade?.6+.55*evade:.49);
     obj.updateMatrix();bats.setMatrixAt(j,obj.matrix);
   }
   bats.instanceMatrix.needsUpdate=true;
 };
}
