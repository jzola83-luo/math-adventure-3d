import * as T from 'three';
import {group,add,path,oval,fabric,batch,sheet} from './portrait.js';
const {sin,cos,PI}=Math;
const iron=fabric(0x30262a,.38,.55),copper=fabric(0xdc8740,.31,.58),hair=fabric(0x1b1214,.83),hide=fabric(0x71251d,.54),cloth=fabric(0xbda688,.85),dark=fabric(0x311e19),skin=fabric(0x713622);
const light=new T.MeshBasicMaterial({color:0xff8b18}),hot=new T.MeshBasicMaterial({color:0xffeda3});
const box=(g,m,x,y,z,w,h,d)=>add(g,m,new T.BoxGeometry(w,h,d),x,y,z);
function drum(g,m,y,r,h){return add(g,m,new T.CylinderGeometry(r,r*.97,h,20),0,y,0)}
function mill(g,y,r){
 for(let i=-1;i<=1;i++)drum(g,i?copper:iron,y+i*.022,r,.024);
 for(let i=0;i<10;i++)add(g,copper,new T.IcosahedronGeometry(.009),r*sin(i*PI/5),y,r*cos(i*PI/5));
}
export function titanRig(head,arms,chest,legs,hips,root){
 chest.scale.set(1.24,1.045,1.18);hips.scale.x=1.1;
 head.scale.set(.97,1.085,1);head.position.y=.53;
 head.traverse(o=>{
   if(!o.isMesh)return;
   if(o.material.name==='Raven')o.visible=false;
   if(o.material.name.includes('porcelain'))o.material.color.setHex(0x9c5839);
   if(o.material.name.includes('corneal'))o.material.emissive.setHex(0xb54403);
 });
 const features=group(head);
 add(chest,cloth,sheet(14,12,(u,t)=>[(u-.5)*(.175-.12*t),.505-.172*t,.116+.017*t+.006*cos(23*u)]));
 for(const s of [-1,1]){
   add(chest,hide,sheet(16,10,(u,t)=>{
     const a=u*PI;
     return [s*(.178+.058*t)*sin(a),.145+.32*t,.119*cos(a)-.006];
   }));
   path(chest,copper,[[s*.005,.155,-.13],[s*.116,.155,-.1],[s*.18,.155,0],[s*.099,.155,.088]],.004);
 }
 oval(features,hair,0,.223,-.02,.088,.082,.108);
 for(let i=-5;i<=5;i++){
   const u=i/5;
   path(features,hair,[[u*.067,.215-.02*Math.abs(u),.077-.047*u*u],[u*.074,.257,.055-.036*u*u],[u*.055,.294,-.035],[u*.038,.317,-.095]],.012);
 }
 for(let i=0;i<15;i++){
   const a=i*PI*2/15,u=sin(a),z=cos(a);
   path(features,hair,[[.03*u,.288,-.077+.02*z],[.047*u,.353,-.117+.045*z],[.092*u,.356+.028*z,-.14+.069*z],[.113*u,.289+.041*z+.022*sin(4*a),-.158+.066*z]],.014+(i%3)*.0015);
 }
 for(const y of [.301,.32])drum(features,copper,y,.054,.012).position.z=-.098;
 for(const s of [-1,1]){
   add(features,copper,new T.TorusGeometry(.014,.0035,7,18),s*.083,.118,.005);
   add(features,hair,sheet(16,10,(u,t)=>{
     const a=u*1.21;
     return [s*(.066+.006*t)*sin(a),.077+.055*u**3-t*(.047-.018*u),(.077+.01*sin(PI*t))*cos(a)+.003*u];
   }));
   for(let j=0;j<4;j++)path(features,hair,[[0,.096+j*.002,.085],[s*.017,.097+j*.002,.084],[s*.038,.085,.069],[s*.047,.073,.057]],.0026);
   path(features,hair,[[s*.01,.176,.082],[s*.036,.184,.078],[s*.061,.18,.055]],.005);
   oval(chest,hide,s*.21,.434,0,.099,.077,.127);
   oval(chest,copper,s*.238,.459,.096,.012,.012,.012);
   path(chest,dark,[[s*.11,.486,.062],[0,.351,.143],[-s*.13,.19,.099]],.017);
   path(chest,dark,[[s*.12,.483,-.068],[0,.344,-.142],[-s*.119,.18,-.099]],.022);
   const {upper,fore,hand}=arms[s===1?1:0];
   upper.name=s===1?'forge-right':'forge-left';fore.name=upper.name+'-elbow';
   oval(upper,cloth,.02*s,-.079,0,.086,.115,.098);
   oval(upper,skin,.043*s,-.222,0,.067,.103,.076);
   for(let j=0;j<3;j++)drum(upper,cloth,-.126-j*.019,.087-j*.002,.022).position.x=.026*s;
   drum(fore,iron,-.14,.093,.26);mill(fore,-.034,.109);mill(fore,-.253,.102);
   for(let i=0;i<10;i++){
     const a=i*PI/5;
     box(fore,i%2?copper:light,.096*sin(a),-.144,.096*cos(a),.024,.163,.02).rotation.y=a;
   }
   for(const m of [copper,iron,light,hot]){
     const j=[copper,iron,light,hot].indexOf(m);
     oval(fore,m,s*(.085+j*.01),-.144,0,.025,.083-.018*j,.083-.018*j);
   }
   oval(hand,iron,0,-.035,.006,.081,.091,.083);
   for(let i=0;i<4;i++)box(hand,copper,-s*.013,-.097,(i-1.5)*.034,.091,.058,.03);
   oval(hand,iron,-s*.06,-.04,.034,.048,.064,.034);
   batch(hand);batch(fore);batch(upper);
   const {thigh,shin,foot}=legs[s===1?1:0];
   thigh.scale.set(1.29,1,1.3);foot.scale.set(1.1,1,1.15);
   box(thigh,dark,.069*s,-.178,.023,.074,.15,.102);
   box(thigh,copper,.07*s,-.149,.08,.034,.027,.012);
   mill(shin,-.102,.077);batch(thigh);batch(shin);
 }
 batch(features);
 for(const z of [-1,1]){
   oval(chest,iron,0,.356,.131*z,.071,.071,.019);
   add(chest,copper,new T.TorusGeometry(.059,.009,8,32),0,.356,.15*z);
   oval(chest,light,0,.356,.154*z,.039,.039,.012);
   for(let i=0;i<3;i++)box(chest,iron,(i-1)*.022,.356,.164*z,.008,.078,.008);
 }
 const orbit=group(root);
 for(let i=0;i<5;i++)add(orbit,iron,new T.DodecahedronGeometry(.037+.01*(i%3)),sin(i*1.257)*.57,.65+.18*sin(i*2),cos(i*1.257)*.49);
 batch(orbit);
 return {tip:group(chest,.27,.32,.63),animate(time,aim,kick,run,evade){
   orbit.rotation.y=time*1.45;orbit.position.y=.075*sin(time*3);
   hips.position.y+=.115+.028*sin(time*2.7);
   for(let i=0;i<2;i++){
     const s=i?1:-1,{upper,fore}=arms[i];
     upper.rotation.set(-.14-.75*aim-(i?.84:.31)*kick+.23*run,-s*.25*aim,s*(.34+.5*evade+.22*aim));
     fore.rotation.set(-.34-.99*aim+.88*kick,0,-s*.15);
     legs[i].thigh.rotation.z=s*.16;legs[i].thigh.rotation.x=.12+s*.13+.36*run;
     legs[i].shin.rotation.x=.16+.16*i+.18*run;
     legs[i].foot.rotation.x=.24;
   }
 }};
}
