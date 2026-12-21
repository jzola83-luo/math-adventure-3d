import * as T from 'three';
import {add,group,oval,batch,path,fabric,sheet} from './portrait.js';
export const teal=fabric(0x134951),brass=fabric(0xd49145,.31,.58),boot=fabric(0x482718);
const bronze=fabric(0x88552b,.38,.45),dark=fabric(0x202533),wool=fabric(0xf6dec4),silk=fabric(0xeb890e);
const mint=new T.MeshBasicMaterial({color:0x74ffd4}),glass=fabric(0x173b42,.17,.52);
const {sin,cos,PI}=Math;
function hoop(parent,x,y,z,r,t=.006,mat=brass){
 return add(parent,mat,new T.TorusGeometry(r,t,7,28),x,y,z);
}
export function pilotRig(root,chest,head,arms){
 const goggles=group(head),jets=[],fins=[],wings=[];
 const curl=fabric(0x1f100e);
 for(let j=0;j<5;j++){
   const t=j*.0027;
   path(goggles,curl,[[.008+t,.247,.078],[.024+t,.217,.087],[.021+t,.197,.084],[.008+t*.6,.19+t*.2,.081],[.003+t*.25,.197+t*.45,.079]],.0023+j*.00018);
 }
 const pet=group(root);
 oval(pet,bronze,0,0,0,.035,.038,.086);
 for(let j=0;j<7;j++)oval(pet,j%2?brass:mint,0,0,-.08-.03*j,.021-.0016*j,.021-.0016*j,.021);
 for(const s of [-1,1]){
   oval(pet,mint,.022*s,.005,.069,.022,.025,.026);
   for(const k of [-1,1]){
     const w=group(pet,0,.025,.038*k);wings.push({w,s});
     const membrane=fabric(0x68f5cc,.2,.16);membrane.transparent=true;membrane.opacity=.69;
     oval(w,membrane,.124*s,0,.047*k,.119,.006,.037).rotation.y=-s*k*.41;
     path(w,brass,[[0,0,0],[.11*s,0,.08*k],[.23*s,0,.1*k],[.19*s,0,.045*k],[0,0,0]],.004);
     path(w,brass,[[0,0,0],[.11*s,.005,.044*k],[.23*s,0,.1*k]],.002);
     batch(w);
   }
   const lens=group(goggles,s*.039,.257,.084);
   lens.rotation.y=s*.29;lens.scale.setScalar(.77);
   oval(lens,boot,0,0,0,.053,.046,.036);
   hoop(lens,0,0,.033,.038,.008);
   oval(lens,glass,0,0,.033,.036,.036,.012);
   oval(lens,wool,-.011,.015,.044,.012,.003,.003);
   path(goggles,boot,[[s*.05,.24,.08],[s*.102,.223,.018],[s*.083,.221,-.078],[0,.212,-.116]],.014);
   const pack=group(chest,s*.126,.294,-.187);
   add(pack,bronze,new T.CylinderGeometry(.088,.076,.41,20));
   for(const y of [-.195,-.13,.08,.17,.209]){
     add(pack,brass,new T.CylinderGeometry(.094,.094,.022,20),0,y);
   }
   for(let i=0;i<8;i++)add(pack,i%2?mint:dark,new T.BoxGeometry(.016,.18,.016),.083*cos(i*PI/4),-.022,.083*sin(i*PI/4));
   hoop(pack,0,.019,-.087,.059,.011);
   oval(pack,mint,0,.019,-.089,.049,.049,.015);
   for(let i=0;i<8;i++){
     const a=i*PI/4;
     add(pack,dark,new T.BoxGeometry(.015,.02,.069),.043*sin(a),.23,.043*cos(a)).rotation.y=a;
   }
   hoop(pack,0,.23,0,.086,.007).rotation.x=PI/2;
   oval(pack,mint,0,.229,0,.037,.019,.037);
   batch(pack);
   const jet=add(pack,mint,new T.ConeGeometry(.07,.4,12),0,-.39);
   jet.rotation.z=PI;jets.push(jet);
   const fin=group(pack,s*.064,.08,0);fins.push({fin,s});
   const pts=[[0,0,0],[.2*s,-.1,0],[.4*s,-.31,0],[.14*s,-.25,0],[0,-.19,0]];
   add(fin,bronze,sheet(12,6,(u,t)=>[s*u*(.39-.25*t),-.31*u*u-.19*t+.25*u*u*t,-.018*sin(PI*t)]));
   path(fin,brass,[...pts,pts[0]],.009);
   for(let j=1;j<4;j++)path(fin,brass,[[0,0,0],[.05*s*j,-.115,-.02],[.099*s*j,-.207-.027*j,0]],.005);
   batch(fin);
   for(let j=0;j<12;j++){
     const a=j*.21;
     oval(chest,wool,.155*s*cos(a),.49+.033*sin(a),.098*sin(a)-.012,.044,.045,.039);
   }
   path(chest,boot,[[s*.124,.47,.096],[s*.109,.335,.119],[s*.122,.12,.079]],.018);
   hoop(chest,s*.11,.35,.14,.022,.005);
 }
 batch(pet);batch(goggles);
 for(let i=0;i<3;i++)oval(chest,silk,0,.487+i*.018,.021,.13,.041,.128-i*.006).rotation.z=.09*(i-1);
 const scarf=add(root,silk,sheet(28,6,(u,t)=>[-.09-u*.37,1.46-.45*u+.073*t,-.1-u*.42]));
 const hand=arms[1].hand;
 const cap=group(arms[1].upper);
 oval(cap,bronze,0,-.021,0,.091,.097,.097);
 for(const z of [-.09,.09]){
   hoop(cap,0,-.014,z,.042,.007);
   oval(cap,mint,0,-.014,z,.022,.022,.009);
 }
 for(let j=0;j<4;j++){
   hoop(cap,.017+j*.009,-.095-j*.046,0,.074-.005*j,.007,bronze).rotation.x=PI/2;
 }
 batch(cap);
 oval(arms[0].upper,teal,0,-.023,0,.082,.088,.088);
 const bag=group(root,-.17,.89,.105);
 add(bag,boot,new T.BoxGeometry(.141,.159,.081));
 add(bag,bronze,new T.BoxGeometry(.15,.067,.09),0,.05,0);
 hoop(bag,0,.016,.054,.019,.005);
 batch(bag);
 const tip=group(hand,0,-.132,0);
 oval(hand,mint,0,-.091,0,.031,.039,.031);
 for(let j=0;j<4;j++){
   const z=.065*sin(j*PI/2),x=.065*cos(j*PI/2);
   path(arms[1].fore,brass,[[x,0,z],[x,-.12,z],[x*.78,-.24,z*.78]],.009);
 }
 for(const y of [0,-.07,-.195,-.25])hoop(arms[1].fore,0,y,0,.064,.009).rotation.x=PI/2;
 return {tip,animate({time,aim,fire,evade,run,air,echo}){
   const {upper,fore}=arms[1];
   upper.rotation.set(-.28-aim*1.11+.14*fire+.38*run*(1-aim),.14*aim,.2-.11*aim);
   fore.rotation.x=-.9+.71*aim-.46*fire;
   upper.rotation.z+=.16*fire+.29*evade;
   arms[1].hand.rotation.z=.25*aim+.38*fire;
   arms[1].hand.rotation.x=-.14-.21*fire;
   const boost=Math.max(air,evade);bag.position.y=.89+.016*run*sin(time*14);
   for(const jet of jets){jet.visible=boost>.02;jet.scale.y=.3+boost;jet.position.y=-.21-.2*jet.scale.y}
   for(const {fin,s} of fins)fin.rotation.z=s*(-.25+.84*boost+.08*sin(time*4));
   pet.position.set(-.49-.059*sin(time*2),1.52+.083*sin(time*4),.12+.14*cos(time*2));
   pet.rotation.y=.85+.35*sin(time*3);pet.scale.setScalar(echo?1.35:1);
   for(const {w,s} of wings)w.rotation.z=s*(.19+.51*sin(time*38));
   scarf.position.y=.39*evade;
   const p=scarf.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
     const u=(i%29)/28,v=Math.floor(i/29)/6;
     p.setXYZ(i,.054+u*(.42+.067*sin(6*u+time*4)),1.47-u*u*(.33-.24*run)+.09*v+.052*u*sin(time*7-8*u),-.083-u*(.59+run*.23)+.017*sin(7*v+6*u));
   }
   p.needsUpdate=true;scarf.geometry.computeVertexNormals();
 }};
}
