import * as T from 'three';
import {group,add,oval,path,batch,fabric,sheet} from './portrait.js';
const {sin,cos,PI}=Math;
const fur=fabric(0x735448,.95),mane=fabric(0x32272a,.86),tan=fabric(0xa68771,.86),hide=fabric(0x24191a),iron=fabric(0x34313a,.38,.68),brass=fabric(0xc48a49,.3,.74),bone=fabric(0xffdeae),black=fabric(0x100e15),fire=new T.MeshBasicMaterial({color:0xff971c});
function spike(g,m,x,y,z,r,h,rx=0,rz=0){
 const o=add(g,m,new T.ConeGeometry(r,h,7),x,y,z);o.rotation.set(rx,0,rz);return o;
}
function cuff(g,y,r,h){
 for(const j of [-1,0,1])add(g,j?brass:iron,new T.CylinderGeometry(r,r*1.04,j?.021:h,14),0,y+j*h*.5,0);
 for(let j=0;j<8;j++)add(g,brass,new T.IcosahedronGeometry(.016),r*sin(j*PI/4),y,r*cos(j*PI/4));
}
export function gauntlets(arms,chest){
 for(const {fore,hand} of arms){
   cuff(fore,-.21,.078,.105);oval(hand,iron,0,-.036,0,.064,.079,.068);
   for(let j=0;j<4;j++)oval(hand,brass,0,-.098,(j-1.5)*.027,.039,.023,.017);
   batch(hand);batch(fore);
 }
 for(const s of [-1,1])oval(chest,hide,.21*s,.458,0,.102,.07,.146);
}
const ridge=fabric(0x896757,.91),gum=fabric(0x671e25),scar=fabric(0x952e22);
const glint=new T.MeshBasicMaterial({color:0xfff4ad});
// Cross sections run from the lower edge to the upper edge in local space.
function contour(g,mat,rows,n=20){
 return add(g,mat,sheet(n,rows.length-1,(u,t)=>{
   const [y,w,d,x=0,z=0]=rows[Math.round(t*(rows.length-1))];
   return [x+w*sin(u*2*PI),y,z+d*cos(u*2*PI)];
 }));
}
function lock(g,mat,base,tip,r){
 const [x,y,z]=base,[a,b,c]=tip;
 return add(g,mat,sheet(6,4,(u,t)=>{
   const f=r*(1-t*t)*(.8+.24*sin(PI*t)),v=u*PI*2;
   return [x+(a-x)*t+cos(v)*f,y+(b-y)*t+sin(v)*f*.5,z+(c-z)*t*t+sin(v)*f*.68];
 }));
}
// Shared directional coat grain. Each lock and muscle has its own longitudinal UVs.
function coatTexture(){
 if(fur.map)return;
 const c=document.createElement('canvas');c.width=c.height=384;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#e5ded8';ctx.fillRect(0,0,384,384);
 let seed=87;
 function roll(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let j=0;j<11000;j++){
   const x=roll()*384,y=roll()*434-50,l=6+roll()*44;
   ctx.strokeStyle=roll()>.55?'rgba(255,247,230,.44)':'rgba(44,30,21,.21)';
   ctx.lineWidth=.4+roll()*1.2;
   ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo(x+4*sin(x*.13+y*.02),y+l*.55,x+roll()*6-3,y+l);ctx.stroke();
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 for(const m of [fur,ridge,mane,tan])m.map=texture;
}
function beast(parent){
 coatTexture();
 const root=group(parent),hips=group(root,0,.96),torso=group(hips),head=group(torso,0,.95,.264),jaw=group(head,0,-.091,.137);
 hips.scale.set(.87,1,.88);
 head.scale.set(.83,.85,.87);head.position.set(0,.956,.245);
 oval(hips,hide,0,.025,0,.26,.181,.201);
 const belt=group(hips,0,.121);belt.scale.z=.76;cuff(belt,0,.252,.082);batch(belt);
 add(hips,brass,new T.BoxGeometry(.114,.089,.022),0,.12,.198);
 add(hips,hide,new T.BoxGeometry(.079,.054,.025),0,.12,.201);
 contour(torso,fur,[[.06,.193,.153],[.19,.213,.155],[.28,.218,.164],[.43,.294,.194],[.56,.377,.227],[.68,.415,.234],[.773,.344,.193],[.88,.214,.165],[.95,.094,.093]]);
 for(const s of [-1,1]){
   // Pectoral, rib cage and oblique planes, paired across the sternum.
   contour(torso,ridge,[[.477,.047,.033,s*.113,.189],[.5,.137,.058,s*.151,.193],[.557,.167,.091,s*.17,.193],[.647,.193,.092,s*.203,.174],[.726,.171,.054,s*.203,.145],[.761,.082,.037,s*.184,.143]]).rotation.z=s*.025;
   for(let j=0;j<3;j++){
     const x=s*(.064+j*.007),y=.202+j*.102,z=.141+j*.019;
     contour(torso,j===0?fur:ridge,[
       [y-.061,.038,.017,x,z-.004],[y-.031,.068,.028,x,z],
       [y+.023,.071+j*.006,.035,x,z],[y+.061,.064,.026,x,z-.004]
     ],14).rotation.z=-s*.062;
     oval(torso,fur,s*(.158+j*.032),.267+j*.083,.11,.059,.116,.052).rotation.z=-s*.52;
   }
   oval(torso,fur,s*.197,.654,-.145,.17,.216,.096).rotation.z=-s*.36;
   oval(torso,ridge,s*.108,.693,-.187,.098,.198,.057).rotation.z=-s*.42;
   oval(torso,fur,s*.196,.82,-.044,.123,.243,.155).rotation.z=s*1.1;
   path(torso,hide,[[s*.351,.802,-.124],[s*.238,.585,-.235],[0,.35,-.197],[-s*.153,.146,-.135]],.029);
   path(torso,hide,[[s*.367,.787,.112],[s*.336,.576,.276],[s*.157,.155,.139]],.026);
   add(torso,brass,new T.TorusGeometry(.038,.009,6,18),s*.292,.495,.269);
   for(let i=0;i<6;i++){
     lock(torso,i%2?fur:mane,[s*.142,.846-i*.027,.14],[s*(.313-.024*i),.657-i*.024,.286],.068);
     lock(torso,i%2?mane:fur,[s*.141,.899-i*.027,-.116],[s*(.384-.023*i),.705-i*.039,-.328],.079);
   }
   for(let i=0;i<4;i++)lock(torso,i%2?tan:ridge,[s*.052,.743-i*.031,.21],[s*(.13-.021*i),.605-i*.047,.294],.046);
 }
 add(torso,brass,new T.TorusGeometry(.057,.012,6,18),0,.35,-.226);
 for(let j=0;j<11;j++){
   const x=(j-5)*.045;
   lock(torso,j%2?mane:fur,[x,.8,.014],[x*1.45,1.15-Math.abs(x)*.73,-.252],.086);
 }
 oval(head,fur,0,.004,0,.224,.218,.22);
 oval(head,mane,0,.079,-.04,.229,.198,.224);
 oval(head,fur,0,.042,.204,.093,.086,.198).rotation.x=.29;
 oval(head,black,0,-.084,.267,.112,.052,.15);
 oval(head,black,0,-.012,.411,.078,.045,.051);
 oval(jaw,fur,0,-.066,.126,.106,.055,.156);
 oval(jaw,black,0,-.047,.145,.105,.039,.145);
 oval(jaw,gum,0,-.031,.143,.081,.018,.109);
 for(const s of [-1,1]){
   const ear=group(head,s*.145,.175,-.037);
   ear.rotation.z=-s*.32;
   contour(ear,mane,[[0,.103,.057],[.138,.065,.037],[.3,.003,.002]],9);
   contour(ear,fur,[[.03,.074,.02,0,.05],[.126,.044,.014,0,.035],[.253,.002,.002,0,.012]],9);
   batch(ear);
   for(let j=0;j<9;j++){
     const y=.178-.044*j;
     lock(head,j%3?mane:fur,[s*.16,y,.016],[s*(.334+.034*sin(j*4)),y-.105-j*.013,-.105],.078);
     lock(head,j%3?fur:ridge,[s*.147,y,.099],[s*(.298+.031*cos(j*3)),y-.094-.013*j,.052],.058);
     lock(head,j%3?ridge:tan,[s*.134,y-.041,.153],[s*(.226+.024*sin(j*2)),y-.144,.12],.039);
   }
   oval(head,black,s*.109,.068,.181,.102,.043,.052).rotation.z=s*.49;
   oval(head,fire,s*.106,.068,.227,.042,.012,.012).rotation.z=s*.45;
   oval(head,glint,s*.1,.068,.237,.013,.009,.006);
   oval(head,black,s*.104,.068,.241,.004,.013,.003);
   lock(head,mane,[s*.048,.076,.224],[s*.256,.203,.117],.057);
   lock(head,fur,[s*.048,.108,.205],[s*.209,.249,.081],.06);
   oval(head,ridge,s*.056,-.033,.322,.064,.053,.092).rotation.z=s*.38;
   oval(head,black,s*.04,-.012,.45,.016,.01,.009);
   for(let j=0;j<3;j++)oval(head,mane,s*(.065+.015*j),-.052+j*.009,.396-j*.007,.005,.005,.005);
   spike(head,bone,s*.088,-.127,.36,.019,.125,PI-.12,s*.079);
   spike(jaw,bone,s*.072,.006,.221,.013,.057);
   for(let j=0;j<3;j++){
     spike(head,bone,s*(.012+j*.024),-.102,.391-j*.006,.014,.049,PI);
     spike(jaw,bone,s*(.01+j*.022),-.014,.263-j*.006,.012,.042);
     spike(head,bone,s*.104,-.096,.302-j*.038,.014,.056,PI);
   }
 }
 path(head,scar,[[.155,.19,.161],[.12,.116,.216],[.113,.094,.24]],.008);
 path(head,scar,[[.096,.047,.228],[.083,.012,.245],[.08,-.012,.271]],.006);
 for(let j=-4;j<=4;j++)lock(head,j%2?mane:fur,[j*.029,.168,.123],[j*.047,.385-Math.abs(j)*.034,-.166],.061);
 for(let j=0;j<8;j++){
   const a=j*.7854;
   lock(torso,j%2?mane:fur,[.13*cos(a),.865,-.127+.081*sin(a)],[.23*cos(a),1.12+.045*sin(a),-.238],.074);
 }
 for(let j=0;j<9;j++)lock(torso,j%2?fur:mane,[(j-4)*.039,.945,-.145],[(j-4)*.069,.594+.026*sin(j),-.368],.087);
 batch(head);batch(jaw);batch(hips);batch(torso);
 const limbs=[];
 for(const s of [-1,1]){
   const arm=group(torso,s*.409,.694),elbow=group(arm,0,-.436),hand=group(elbow,0,-.427);
   oval(arm,fur,0,-.038,0,.167,.185,.169);
   contour(arm,fur,[[-.472,.075,.071],[-.399,.083,.091],[-.32,.124,.123],[-.194,.127,.133],[-.1,.109,.114]]);
   oval(arm,ridge,s*.016,-.253,.069,.097,.161,.091).rotation.x=.21;
   oval(arm,fur,s*.024,-.228,-.07,.109,.187,.081).rotation.x=-.22;
   for(let i=0;i<4;i++)lock(arm,i%2?fur:ridge,[s*.128,-.059+i*.024,-.081],[s*.181,-.195+i*.018,-.149],.04);
   // Segmented cap follows the deltoid, leaving the biceps exposed.
   for(let j=0;j<2;j++){
     const y=.04-j*.066,x=s*(.012+j*.037);
     contour(arm,iron,[[y,.207,.19,x],[y+.045,.19,.182,x],[y+.114,.121,.129,x],[y+.15,.039,.049,x],[y+.152,0,0,x]],12);
     contour(arm,brass,[[y-.009,.209,.192,x],[y+.011,.207,.191,x]],12);
     for(let i=0;i<5;i++)add(arm,brass,new T.IcosahedronGeometry(.014),x+s*.193*sin(.65*i),y+.036,.183*cos(.65*i));
   }
   for(let i=-1;i<=1;i++)spike(arm,iron,s*.09,.174,i*.088,.034,.15,0,-s*.68);
   contour(elbow,fur,[[-.445,.072,.064],[-.309,.092,.088],[-.207,.118,.111],[-.105,.135,.127],[.012,.094,.088],[.061,.042,.053]]);
   oval(elbow,ridge,s*.039,-.158,.062,.079,.171,.06).rotation.x=.24;
   for(let i=0;i<7;i++){
     const a=i*2.4;
     lock(elbow,i%3?mane:fur,[s*.101,-.194+i*.022,.064*cos(a)],[s*(.175+.027*sin(a)),.012+i*.019,-.124+.06*cos(a)],.044);
   }
   cuff(elbow,-.313,.108,.108);
   const links=group(elbow,s*.111,-.32);
   for(let j=0;j<4;j++){
     const loop=add(links,iron,new T.TorusGeometry(.044,.012,5,12),s*j*.028,-j*.078,0);
     loop.scale.y=1.38;loop.rotation.y=j*1.57;
   }
   hand.scale.set(.9,.9,.9);
   oval(hand,fur,0,-.035,0,.115,.136,.092);
   oval(hand,mane,-s*.105,-.052,.044,.04,.094,.044).rotation.z=-s*.46;
   for(let j=0;j<4;j++){
     const x=(j-1.5)*.055;
     oval(hand,mane,x*1.17,-.159,.032,.034,.104,.044).rotation.z=x*2;
     spike(hand,black,x*1.36,-.268,.075,.03,.16,2.51,x*1.5);
   }
   const thigh=group(hips,s*.173,-.01),shin=group(thigh,0,-.443),foot=group(shin,0,-.416);
   contour(thigh,hide,[[-.476,.085,.085],[-.36,.118,.12],[-.204,.162,.168],[0,.143,.143],[.092,.105,.096]]);
   cuff(thigh,-.312,.135,.042);
   oval(thigh,iron,0,-.415,.088,.101,.094,.053);
   for(let j=0;j<6;j++)spike(thigh,hide,.12*sin(j*1.047),-.371,.123*cos(j*1.047),.06,.162,PI);
   for(let i=0;i<10;i++){
     const a=i*.628;
     spike(shin,i%3?mane:fur,.104*cos(a),-.071,.11*sin(a),.052,.249,PI-.34*sin(a),cos(a)*.34);
   }
   contour(shin,fur,[[-.441,.072,.084],[-.31,.067,.069],[-.131,.106,.12],[.01,.083,.088]]);
   for(let j=0;j<3;j++)spike(shin,mane,s*.069,-.147+j*.06,-.112,.06,.21,-2.49);
   oval(foot,mane,0,.018,.069,.144,.109,.175);
   for(let j=-1;j<=1;j++){
     oval(foot,fur,j*.087,-.004,.177,.057,.076,.097);
     spike(foot,black,j*.087,-.033,.273,.038,.119,1.87);
   }
   for(const g of [arm,elbow,hand,links,thigh,shin,foot])batch(g);
   limbs.push({s,arm,elbow,hand,links,thigh,shin,foot});
 }
 const tail=group(hips,0,.012,-.178);
 for(let j=0;j<15;j++){
   const a=j*2.4,t=.1+j*.023;
   spike(tail,j%3?mane:fur,.078*cos(a),-t,-t+.055*sin(a),.053,.241,-2.29,.24*cos(a));
 }
 oval(tail,mane,0,-.239,-.238,.11,.38,.119).rotation.x=.79;
 spike(tail,fur,0,-.445,-.438,.112,.408,-2.34);batch(tail);
 let cycle=0,pace=0;
 return {root,reset(){cycle=pace=0},update(dt,{speed=0,morph=0,time=0,air=0,cut=0,chain=0,evade=0,impact=0,burst=0,aim=0}){
   const ease=T.MathUtils.smoothstep;
   pace+=(speed-pace)*(1-Math.exp(-15*dt));
   cycle+=dt*pace*2.48;
   const walk=Math.min(1,pace/2.5),run=ease(pace,3.3,5.7)*(1-aim),stride=sin(cycle)*walk;
   const load=ease(cut,0,.18)*(1-ease(cut,.18,.36));
   const drive=ease(cut,.19,.36)*(1-ease(cut,.48,.95));
   const smash=chain===3?drive:0,swipe=chain!==3?drive:0,howl=Math.max(morph,Math.min(1,burst*3));
   hips.position.y=.886-.067*walk+.048*walk*cos(2*cycle)+.12*load-.13*smash-.13*evade-.07*morph;
   hips.position.z=.12*drive-.055*load;
   torso.rotation.set(.29+.94*run+.18*impact-.32*howl+.63*smash-.32*load+.32*evade,
     .14*stride+(.77*swipe-.58*load)*(chain===1?1:chain===2?-1:0),-.06*stride);
   head.rotation.set(-.102-1.053*run-.63*howl,-torso.rotation.y*.6,.05*sin(time*2));
   jaw.rotation.x=.22+.04*sin(3*time)+.49*howl+.22*swipe;
   tail.rotation.set(.68*run,.42*sin(cycle+time*2),0);
   for(const {s,arm,elbow,hand,links,thigh,shin,foot} of limbs){
     const swing=s*stride,active=s===(chain===1?1:-1),hit=active?swipe:0;
     const draw=chain===3||active?load:0;
     thigh.rotation.z=s*.218;thigh.rotation.x=-.39-.74*swing-.45*air-.37*(evade+smash);shin.rotation.x=.75+.72*Math.max(0,s*walk*cos(cycle))+.38*air+.73*(evade+smash);
     foot.rotation.x=-thigh.rotation.x-shin.rotation.x;
     arm.rotation.set(-.18-1.03*run+.56*swing-1.12*hit-1.24*smash-.22*aim-(chain===3?2.54:.43)*draw,
       s*(.76*draw-.88*hit),s*(.243+.83*howl+.13*aim+.49*draw));
     elbow.rotation.x=-.68+.49*run+.42*drive-.53*draw;hand.rotation.x=.38+.09*run-.32*drive;
     links.rotation.x=.4*sin(cycle)+run;
   }
 }};
}

export function ironMaw(human){
 const root=new T.Group();root.add(human.root);
 const wolf=beast(root);
 const ring=add(root,new T.MeshBasicMaterial({color:0xffa642,transparent:true,depthWrite:false,side:T.DoubleSide}),new T.RingGeometry(.92,1,64),0,.065,0);
 ring.rotation.x=-PI/2;ring.castShadow=false;
 // A helix of gold fragments passes the shoulders at the silhouette change.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const motes=new T.InstancedMesh(new T.OctahedronGeometry(1),
   new T.MeshBasicMaterial({color:0xffb44d,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),38);
 root.add(motes);motes.frustumCulled=false;
 const tmp=new T.Object3D();
 let mix;
 return {root,muzzle:human.muzzle,resetMotion(){human.resetMotion();wolf.reset();mix=undefined},update(dt,pose){
   if(mix===undefined)mix=pose.beast?1:0;
   mix=T.MathUtils.clamp(mix+(pose.beast?1:-1)*dt*(reduced?6:1.92),0,1);
   const morph=sin(PI*mix),surge=sin(2*PI*mix);
   motes.visible=!reduced&&morph>.01;
   if(motes.visible){
     motes.material.opacity=morph*.89;
     for(let i=0;i<motes.count;i++){
       const t=i/motes.count,angle=t*13.7+mix*7+i%2*PI;
       const radius=.46+.33*sin(t*PI)+.24*Math.abs(surge);
       tmp.position.set(sin(angle)*radius,.1+2.42*t-.53*surge,cos(angle)*radius);
       tmp.rotation.set(.64,angle,-.97);tmp.scale.set(.025,.27,.036).multiplyScalar(morph);
       tmp.updateMatrix();motes.setMatrixAt(i,tmp.matrix);
     }
     motes.instanceMatrix.needsUpdate=true;
   }
   human.root.visible=mix<.45;wolf.root.visible=!human.root.visible;
   if(human.root.visible){
     human.root.scale.set(1+mix*.56,1+mix*.24,1+mix*.35);
     human.update(dt,{...pose,morph,facingYaw:root.rotation.y});
   }else{
     wolf.root.scale.setScalar(.95-.16*morph+.145*sin(PI*(mix-.45)/.55));
     wolf.update(dt,{...pose,morph});
   }
   const t=pose.burst?1-pose.burst/.47:pose.beast&&pose.chain===3&&pose.cut?Math.max(0,(pose.cut-.35)/.65):0;
   ring.visible=t>0&&t<1;
   if(ring.visible){ring.scale.setScalar((pose.burst?4:3.35)*Math.sqrt(t));ring.material.opacity=.82*(1-t)}
 }};
}
