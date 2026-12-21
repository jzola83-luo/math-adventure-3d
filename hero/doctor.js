import * as T from 'three';
import {group,add,path,oval,batch,sheet,fabric} from './portrait.js';
import {gas} from './poison.js';

const {sin,cos,PI}=Math;
export function physician(head,chest,arms){
 const black=fabric(0x10101c,.45),plume=fabric(0x251c34,.48),ivory=fabric(0xcbb89a,.44,.14),gold=fabric(0xd0994d,.27,.63);
 const venom=new T.MeshBasicMaterial({color:0x9a25f9}),core=new T.MeshBasicMaterial({color:0xffcfff});
 function disk(parent,mat,x,y,z,r,h,b=r){
   return add(parent,mat,new T.CylinderGeometry(r,b,h,32),x,y,z);
 }
 oval(head,black,0,.145,0,.126,.157,.124);
 oval(head,ivory,0,.144,.048,.119,.139,.094);
 // The mask tapers to a short armoured chin.
 add(head,ivory,sheet(30,20,(u,t)=>{
   const a=(u-.5)*PI;
   return [.109*sin(a)*(1-.58*t),.168-.156*t,.068+.081*cos(a)+.022*(1-t)*cos(a)**8+.006*t];
 }));
 for(const s of [-1,1]){
   const lens=group(head,s*.058,.161,.137);
   lens.rotation.set(0,s*.31,s*.34);
   oval(lens,black,0,0,0,.061,.047,.022);
   oval(lens,gold,0,0,.009,.054,.038,.019);
   oval(lens,black,0,0,.014,.05,.033,.018);
   oval(lens,venom,0,-.002,.021,.037,.013,.014);
   oval(lens,core,0,-.002,.035,.004,.013,.003);
   path(lens,black,[[-s*.052,.009,.025],[s*.007,.028,.031],[s*.061,.032,0]],.008);
   for(let i=0;i<8;i++)oval(lens,gold,.052*cos(i*PI/4),.039*sin(i*PI/4),.014,.003,.003,.003);
   batch(lens);
   oval(head,black,s*.087,.072,.109,.037,.042,.03);
   for(let i=0;i<4;i++)path(head,gold,[[s*.072,.053+i*.011,.139],[s*.105,.057+i*.011,.135]],.002);
   for(let i=0;i<3;i++)oval(head,black,s*(.014+i*.013),.057+i*.006,.157-i*.004,.004,.027,.005);
   for(let j=0;j<2;j++)for(let i=0;i<15;i++){
     const a=(i/14-.5)*2.57;
     const feather=add(chest,(i+j)%2?plume:black,new T.OctahedronGeometry(1),s*(.112+(.136+.046*j)*cos(a)),.48-.057*j,.199*sin(a));
     feather.scale.set(.049,.151+.034*cos(i*5),.043);
     feather.rotation.set(-sin(a)*.76,0,s*(.62+.27*j)*cos(a));
   }
   path(chest,gold,[[s*.208,.447,.131],[s*.125,.32,.164],[0,.274,.165]],.005);
 }
 path(head,gold,[[0,.208,.15],[0,.155,.174],[0,.033,.16]],.003);
 disk(head,black,0,.251,0,.224,.018).scale.z=.91;
 disk(head,gold,0,.252,0,.226,.005).scale.z=.91;
 disk(head,black,0,.351,0,.154,.198,.132);
 disk(head,plume,0,.287,0,.144,.055);
 for(const y of [.268,.312,.449])disk(head,gold,0,y,0,y>.4?.156:.148,.005);
 oval(head,gold,0,.289,.144,.031,.042,.01);
 oval(head,venom,0,.289,.15,.021,.027,.009);
 for(let i=0;i<3;i++){
   const feather=oval(head,i===1?plume:black,.151+i*.018,.375,0,.024,.116,.034);
   feather.rotation.z=-.34-i*.21;
 }
 batch(head);
 const vial=(g,x,y,z,r)=>{
   disk(g,venom,x,y,z,r,r*3.2);disk(g,gold,x,y+r*1.75,z,r*1.1,r*.52);
   disk(g,gold,x,y-r*1.65,z,r*1.1,r*.43);
   oval(g,core,x-r*.45,y,z+r*.91,r*.12,r*.99,r*.1);
 };
 for(let i=0;i<5;i++)vial(chest,-.119+i*.061,.345-i*.041,.158,.019);
 for(const s of [-1,1]){
   const x=s*.105;
   vial(chest,x,.26,-.16,.067);
   for(const y of [.18,.32])disk(chest,black,x,y,-.16,.071,.018);
   for(const dx of [-.048,.048])disk(chest,gold,x+dx,.26,-.21,.006,.231);
   path(chest,gold,[[x,.38,-.16],[x,.426,-.167],[s*.045,.435,-.178],[0,.39,-.18]],.012);
   for(let i=0;i<6;i++)oval(chest,core,x-.022,.189+i*.022,-.224,i%3?.006:.013,.003,.003);
 }
 const pump=group(arms[1].hand,0,-.088,.03);
 vial(pump,0,0,0,.053);
 for(let j=0;j<5;j++)disk(pump,black,0,-.128-j*.019,0,.066,.019,.048);
 disk(pump,gold,0,-.231,0,.059,.055,.081);
 disk(pump,black,0,-.261,0,.068,.008);
 disk(pump,venom,0,-.266,0,.046,.008);
 disk(pump,black,0,-.271,0,.034,.008);
 for(let i=0;i<8;i++)oval(pump,venom,.057*sin(i*PI/4),-.265,.057*cos(i*PI/4),.006,.004,.006);
 batch(pump);
 const tip=group(pump,0,-.264);
 return {tip,animate(aim,kick,swing){
   const a=arms[1],b=arms[0];
   a.upper.rotation.set(-.27+.38*swing*(1-aim)-aim*.89+.38*kick,0,.19-.16*aim);
   a.fore.rotation.x=-.65+.24*aim-.32*kick;
   a.hand.rotation.x=-.37*(1-aim);
   b.upper.rotation.set(-.18-.5*swing*(1-aim)-.72*aim+.76*kick,0,-.21+.19*aim);
   b.fore.rotation.set(-.43-.73*aim+.32*kick,0,.91*aim-.23*kick);
   pump.scale.y=1-.47*kick;
   chest.rotation.x+=.13*aim-.18*kick;
 }};
}

export function mist(scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.52,'#ffffff88');gradient.addColorStop(1,'#ffffff00');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),depthWrite:false,transparent:true});
 const clouds=new T.InstancedMesh(new T.PlaneGeometry(),mat,96);
 clouds.visible=false;clouds.frustumCulled=false;scene.add(clouds);
 const obj=new T.Object3D(),color=new T.Color(),particles=[];
 let age=1;
 return {clear(){age=1;clouds.visible=false},cast(p,d,boost,clear,nozzle){
   particles.length=0;age=0;
   for(let i=0;i<96;i++){
     const a=Math.atan2(d.x,d.z)+gas.angle*sin(i*37)*.95;
     const dir=new T.Vector3(sin(a),0,cos(a));
     let length=(boost?gas.boost:gas.reach)*(.72+.28*cos(i*13));
     const point=p.clone();
     for(let r=.3;r<length;r+=.3)if(!clear(p,point.copy(p).addScaledVector(dir,r))){length=r-.3;break}
     particles.push({p:p.clone(),dir,length,start:nozzle.clone()});
     clouds.setColorAt(i,color.setHex([0x7312b0,0xca52ff,0x691cb2,0xe790ff,0x401363][i%5]));
   }
   clouds.instanceColor.needsUpdate=true;
 },update(dt,cam){
   age+=dt;clouds.visible=age<.8;if(!clouds.visible)return;
   mat.opacity=.47*(1-age/.8);
   particles.forEach(({p,dir,length,start},i)=>{
     const t=Math.max(0,(age-i%8*.019)/.63);
     obj.position.copy(p).addScaledVector(dir,length*(1-(1-Math.min(1,t*1.42))**3));
     obj.position.y+=1.18+.43*t+.34*sin(i*51+t*4);
     obj.position.lerp(start,Math.max(0,1-t*5));
     obj.scale.setScalar(t>0?(i%6===0?.11:.41+1.12*t):0);
     obj.quaternion.copy(cam.quaternion);obj.updateMatrix();clouds.setMatrixAt(i,obj.matrix);
   });clouds.instanceMatrix.needsUpdate=true;
 }};
}
