import * as T from 'three';
import {group,add,sheet,batch,v} from './hero/portrait.js';
const {sin,cos,PI}=Math, tau=2*PI, sides=[-1,1];
const gem=(g,m,x,y,z,a,b=a,c=a)=>add(g,m,new T.OctahedronGeometry(1).scale(a,b,c),x,y,z);
const orb=(g,m,x,y,z,a,b=a,c=a)=>add(g,m,new T.SphereGeometry(1,12,9).scale(a,b,c),x,y,z);
const box=(g,m,x,y,z,a,b,c)=>add(g,m,new T.BoxGeometry(a,b,c),x,y,z);
const drum=(g,m,x,y,z,a,b,h)=>add(g,m,new T.CylinderGeometry(a,b,h,18),x,y,z);
const ring=(g,m,x,y,z,r,d)=>add(g,m,new T.TorusGeometry(r,d,6,32),x,y,z);
function curl(g,m,points,r,end=.006,flat=1){
 const curve=new T.CatmullRomCurve3(points.map(p=>v(...p))),frames=curve.computeFrenetFrames(12,false);
 add(g,m,sheet(8,12,(u,t)=>{
   const j=Math.round(t*12),w=r*(1-t)+end*t;
   return curve.getPointAt(t).addScaledVector(frames.normals[j],w*cos(tau*u)).addScaledVector(frames.binormals[j],w*flat*sin(tau*u)).toArray();
 }));
}
function cape(g,m,y,h,top,base,slit=0){
 add(g,m,sheet(56,12,(u,t)=>{
   const a=slit+(tau-2*slit)*u,r=top+(base-top)*t*t+.065*sin(12*a)*t;
   return [sin(a)*r,y-h*t+.13*t**4*cos(7*a),cos(a)*r*.79-.19*t*t];
 }));
}
export function bossModel(body,kind,shine){
 const paint=(color,metalness=.25)=>new T.MeshStandardMaterial({color,metalness,roughness:.42,side:T.DoubleSide,emissive:color,emissiveIntensity:.19});
 const gold=paint(0xffb950,.64),ink=paint(0x21192c),ivory=paint(0xffefd0),root=group(body);
 const glass=(color,opacity)=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide});
 const anim=[],hover=kind==='collector'||kind==='oracle';
 function lantern(g,x,y,z){
   ring(g,gold,x,y+.37,z,.113,.022);
   drum(g,gold,x,y+.24,z,.08,.25,.16);drum(g,gold,x,y-.24,z,.24,.14,.1);
   orb(g,shine,x,y,z,.18,.25,.18);
   for(let i=0;i<6;i++)drum(g,ink,x+.2*cos(i*PI/3),y,z+.2*sin(i*PI/3),.018,.018,.46);
   gem(g,gold,x,y-.36,z,.06,.12,.06);
 }
 function face(g,y,z,skin){
   orb(g,skin,0,y,z,.32,.405,.29);orb(g,skin,0,y-.16,z+.1,.235,.234,.196);
   for(const s of sides){
     orb(g,ink,s*.13,y,z+.269,.105,.052,.027).rotation.z=s*.24;
     orb(g,shine,s*.13,y,z+.295,.063,.022,.018).rotation.z=s*.24;
     curl(g,ink,[[s*.045,y+.044,z+.3],[s*.16,y+.104,z+.266],[s*.255,y+.115,z+.19]],.023);
   }
   orb(g,ink,0,y-.218,z+.295,.067,.012,.01);
 }
 if(kind==='merchant'){
   const coat=paint(0x896022),fur=paint(0x342b30),pink=paint(0x68343b),wood=paint(0x361e1d);
   box(root,wood,0,2.19,-.77,1.91,2.35,.86);
   for(const s of sides){
     box(root,gold,s*.92,2.19,-.77,.065,2.43,.96);
     box(root,ink,s*.64,2.19,-.76,.115,2.47,1);
     for(let i=0;i<3;i++){
       const y=1.43+i*.76;
       box(root,ink,s*1.06,y,-.77,.22,.64,.72);
       orb(root,shine,s*1.19,y,-.75,.14,.23,.21);
       for(let j=-2;j<=2;j++)box(root,gold,s*1.34,y,-.75+j*.14,.028,.68,.026);
       box(root,wood,s*1.14,y+.34,-.76,.5,.09,.83);
     }
     drum(root,wood,s*.69,3.56,-.72,.25,.28,.39);
     ring(root,gold,s*.69,3.57,-.72,.276,.033).rotation.x=PI/2;
     orb(root,ink,s*.38,.18,.15,.28,.19,.43);
   }
   box(root,gold,0,3.38,-.76,2.14,.12,1.04);
   orb(root,wood,0,1.25,.07,.83,1.07,.75);
   cape(root,coat,2.36,2.05,.68,1.06,.32);
   for(const s of sides){
     curl(root,coat,[[s*.18,2.15,.69],[s*.49,1.34,.69],[s*.33,.43,.62]],.178,.085);
     curl(root,gold,[[s*.12,2.04,.82],[s*.34,1.38,.808],[s*.25,.5,.72]],.036,.026);
   }
   for(let j=0;j<4;j++)orb(root,gold,0,1.75-j*.24,.79,.071);
   box(root,ink,0,1.06,.77,1.25,.16,.111);
   box(root,gold,0,1.06,.835,.25,.221,.05);
   // A low-slung head hangs out over a crooked mantle of matted fur.
   const ash=paint(0x665956),rust=paint(0x843638),bone=paint(0xdec997);
   const black=paint(0x100b13),brass=paint(0x95612a,.56);
   const eyes=new T.MeshBasicMaterial({color:0xff3114});
   const head=group(root,0,2.5,.64),jaw=group(head,0,-.16,.32);
   orb(root,coat,0,2.15,-.13,1.18,.65,.74);
   orb(root,fur,0,2.67,-.07,1,.73,.67);
   orb(head,fur,0,.12,0,.67,.59,.56);
   orb(head,black,0,-.21,.51,.427,.32,.428);
   orb(jaw,fur,0,-.32,.38,.358,.115,.369);
   orb(jaw,rust,0,-.25,.44,.295,.063,.317);
   // Narrow the muzzle towards a scarred nose.
   curl(head,ash,[[0,.19,.22],[0,.09,.66],[0,-.042,1.04]],.337,.158,.81);
   orb(head,black,0,-.027,1.049,.188,.113,.106);
   for(const s of sides){
     orb(head,ink,s*.084,-.038,1.141,.043,.029,.019);
     const ear=group(head,s*.42,.39,-.16);
     ear.rotation.z=-s*(s>0?.93:.66);
     ear.scale.y=s>0?.82:1;
     for(const layer of [0,1]){
       add(ear,layer?pink:fur,sheet(16,18,(u,t)=>{
         const w=(u-.5)*2,r=(.2+.17*sin(PI*t))*(1-t**3);
         const torn=t>.5&&t<.64&&s*w>.45?.08:0;
         return [w*r*(layer?.69:1),t*(layer?.87:1)-torn,.165*w*w-.24*t*t+layer*.075];
       }));
     }
     for(let j=0;j<6;j++){
       const x=s*(.26+j*.116),y=3.16-j*.114;
       curl(root,j%2?ash:fur,[[x,y-.14,.02],[x+s*.25,y+.03,.1],[x+s*.43,y+.47-j*.085,.03]],.203);
       curl(head,j%2?fur:ash,[[s*.38,.27-j*.085,.13],[s*.61,.23-j*.112,.21],[s*(.85-.023*j),.27-j*.168,.26]],.147);
     }
     orb(head,black,s*.327,.195,.478,.295,.164,.118).rotation.z=s*.44;
     orb(head,eyes,s*.321,.19,.592,.166,.052,.041).rotation.z=s*.46;
     orb(head,ivory,s*.313,.182,.63,.042,.033,.014);
     curl(head,fur,[[s*.055,.199,.64],[s*.37,.394,.514],[s*.698,.55,.12]],.105,.016);
     curl(head,ash,[[s*.1,.263,.71],[s*.315,.408,.606],[s*.622,.521,.266]],.046);
     curl(head,ash,[[s*.495,.051,.32],[s*.34,-.053,.676],[s*.15,-.09,.957]],.14,.087);
     // Irregular incisors and a second row in the moving jaw.
     for(let j=0;j<4;j++){
       const x=s*(.056+j*.094),z=1.008-.031*j*j;
       curl(head,bone,[[x,-.098,z],[x*.95,-.194,z+.015],[x*.79,-.25-(j===0?.167:j===2?.108:.008)+s*.018,z+.006]],j===0?.064:.05);
       curl(jaw,bone,[[x*.87,-.301,z-.287],[x,-.23,z-.274],[x*1.11,-.16+(j===3?.122:0),z-.289]],.045);
     }
     for(let j=0;j<4;j++)curl(head,ash,[[s*.22,-.071,.918],[s*.648,-.134+j*.061,.827],[s*(1.22-.093*j),-.47+j*.191,.652]],.015);
     curl(root,coat,[[s*.6,2.27,0],[s*1.24,1.92,.22],[s*1.12,1.56,.78]],.49,.204);
     for(let j=0;j<4;j++)curl(root,coat,[[s*(.69+j*.17),2.21,.36],[s*(.91+j*.128),1.81,.54],[s*(.91+j*.15),1.1+.19*sin(j*4),.27]],.163);
     orb(root,fur,s*1.09,1.62,.926,.231,.18,.221);
     for(let j=0;j<4;j++){
       const x=s*(.934+j*.1);
       curl(root,ash,[[x,1.69,.94],[x,1.63,1.127],[x,1.47,1.16]],.067,.04);
       curl(root,bone,[[x,1.47,1.16],[x,1.402,1.142],[x-s*.06,1.36,1.08]],.045);
     }
   }
   // The broken spectacle hangs from one ear.
   ring(head,brass,-.718,-.19,.313,.16,.021);
   curl(head,brass,[[-.55,.51,.1],[-.756,.24,.24],[-.718,-.03,.31]],.019,.018);
   for(let j=0;j<3;j++)curl(head,rust,[[.184+j*.081,.6,.301],[.24+j*.083,.426,.62],[.282+j*.095,.334,.648]],.024);
   anim.push((w,t)=>{
     const snarl=Math.min(1,w.wind*4);
     jaw.rotation.x=.087+.49*snarl+.059*sin(t*4);
     head.rotation.z=-.094+.05*sin(t*2);
     head.rotation.x=.035-snarl*.149;
     head.position.z=.64+.064*sin(t*3)+.12*snarl;
     eyes.color.setHex(w.phase>=2?0xff970d:0xff2412);
   });
   lantern(root,-1.08,1.13,1);
   drum(root,wood,1.08,1.02,.96,.057,.04,2);
   orb(root,brass,1.08,2.03,.96,.12);
   curl(root,pink,[[0,.5,-.64],[1,.16,-1.2],[1.65,.25,-.53],[1.67,.61,-.37]],.096);
   for(let i=0;i<5;i++){
     const rat=group(root);
     orb(rat,fur,0,.143,0,.13,.138,.28);
     for(const s of sides){orb(rat,pink,s*.09,.233,.15,.069);orb(rat,shine,s*.056,.16,.23,.025)}
     curl(rat,pink,[[0,.11,-.2],[.09,.07,-.43],[0,.06,-.68]],.029);
     anim.push((w,t)=>{const a=i*tau/5+t*1.6,r=w.state==='swarm'?1.4+w.wind:1.2;
       rat.position.set(r*cos(a),.032*sin(t*16+i),r*sin(a));
       if(w.state==='swarm'&&w.wind){
         const delta=w.target.clone().sub(w.root.position).applyAxisAngle(v(0,1,0),-body.rotation.y);
         rat.position.addScaledVector(delta,Math.min(1,(1.15-w.wind)*2.5));
       }
       rat.rotation.y=-a});
   }
 }else if(kind==='queen'){
   const jade=paint(0x114344,.49),rose=paint(0xcd1964),petal=paint(0xff91bf),wing=glass(0xefa0ef,.46);
   orb(root,jade,0,1.42,-.27,.5,.5,.94);orb(root,ink,0,2,.03,.416,.76,.36);
   face(root,2.89,.14,ivory);
   gem(root,rose,0,3.25,.37,.17,.31,.1);gem(root,shine,0,3.18,.45,.063,.106,.04);
   for(let i=0;i<10;i++){
     const a=i*tau/10;
     const bud=group(root,0,2.39,.04);bud.rotation.y=a;
     orb(bud,i%2?rose:petal,0,.15,.44,.26,.134,.47).rotation.x=-.48;
   }
   for(const s of sides){
     curl(root,rose,[[s*.19,3.13,.13],[s*.45,3.63,.1],[s*.8,3.81,.3]],.061);
     orb(root,shine,s*.8,3.81,.3,.055);
     for(let j=0;j<3;j++){
       const leg=group(root,s*.28,1.37,.48-j*.65);
       const k=.99+.31*(j%2);
       curl(leg,jade,[[0,0,0],[s*.57,.18,0],[s*k,.5,0]],.155,.087);
       gem(leg,rose,s*k,.51,0,.143,.21,.135);
       curl(leg,ink,[[s*k,.5,0],[s*(k+.22),-.41,.08],[s*(k+.13),-1.37,.3-j*.3]],.14);
       anim.push((w,t,m)=>leg.rotation.x=m?.26*sin(w.step+j*PI+s):0);
     }
     const arm=group(root,s*.32,2.34,.16);
     curl(arm,jade,[[0,0,0],[s*.65,-.47,.19],[s*1.16,.25,.46]],.18,.117);
     curl(arm,rose,[[s*1.16,.25,.46],[s*1.17,-.78,.7],[s*.65,-1.42,.9]],.198);
     curl(arm,petal,[[s*1.27,.23,.53],[s*1.26,-.75,.76],[s*.65,-1.42,.9]],.065);
     for(let i=0;i<4;i++)gem(arm,ivory,s*(1-i*.04),-.08-i*.22,.68,.092,.141,.07);
     const fan=group(root,s*.23,2.32,-.26);
     for(const j of [0,1]){
       const lobe=group(fan);lobe.rotation.z=s*(j?-1.86:-1.01);
       orb(lobe,wing,0,1.13,0,.39,1.19,.066);
       for(const k of [-1,0,1])curl(lobe,j?rose:petal,[[0,0,0],[k*.36,1.2,.065],[0,2.29,0]],.021);
       orb(lobe,shine,0,1.94,.064,.068,.15,.027);
     }
     anim.push((w,t)=>{arm.rotation.x=w.wind?-1.46:.1*sin(t*2);fan.rotation.y=s*(.41+.39*sin(t*(w.wind?23:6)))});
   }
 }else if(kind==='collector'){
   const navy=paint(0x253266),ghost=glass(0x80ebff,.62);
   cape(root,navy,2.42,2.22,.51,.88,.49);
   orb(root,ink,0,2,.03,.54,.66,.37);
   face(root,2.95,.08,ivory);
   drum(root,ink,0,3.23,.05,.61,.61,.07);
   drum(root,ink,0,3.57,.05,.452,.376,.66);
   drum(root,navy,0,3.37,.05,.405,.406,.17);
   drum(root,gold,0,3.45,.05,.411,.41,.031);
   gem(root,shine,0,3.38,.46,.09,.15,.055);
   for(const s of sides){
     curl(root,ink,[[s*.24,1.74,0],[s*.31,.95,.16],[s*.29,.38,.05]],.21,.133);
     orb(root,ink,s*.29,.38,.18,.16,.147,.302);
     curl(root,navy,[[s*.38,2.38,0],[s*.65,1.88,.1],[s*.88,1.96,.54]],.23,.135);
     orb(root,ivory,s*.88,1.96,.55,.135);
     curl(root,gold,[[s*.47,2.56,.24],[s*.29,2.23,.368],[0,1.74,.4]],.042);
     gem(root,ivory,s*.115,2.45,.414,.143,.195,.055);
     for(let j=0;j<3;j++){
       const hand=group(root,s*(j===1?1.79:1.38),0,-.14);
       orb(hand,ghost,0,0,0,.255,.121,.21);
       for(let k=-2;k<=2;k++)curl(hand,ghost,[[k*.072,0,.09],[k*.113,.09,.22],[k*.108,.26,.16]],.045,.017);
       curl(hand,ghost,[[0,0,0],[-s*.14,-.26,-.16],[-s*.57,-.49,-.26]],.138);
       if(j===1){
         for(const k of sides)drum(hand,shine,0,.37+k*.126,0,k===1?.151:.02,k===1?.02:.151,.252);
       }else{
         orb(hand,ivory,0,.385,0,.217,.234,.193);
         box(hand,ivory,0,.226,.075,.25,.171,.161);
         for(const k of sides)orb(hand,ink,k*.094,.38,.162,.075,.085,.05);
       }
       anim.push((w,t)=>{hand.position.y=.82+j*1.13+.138*sin(t*2+j+s)+(w.wind?.33:0);hand.rotation.y=-s*.28});
     }
   }
   lantern(root,-.88,1.47,.59);
 }else{
   const purple=paint(0x6136a8),veil=glass(0xc7a0ff,.35);
   cape(root,ivory,1.46,1.34,.34,.91);
   cape(root,purple,1.41,1.35,.36,.94,.62);
   for(const s of sides){
     drum(root,shine,0,1.87+s*.214,0,s>0?.37:.034,s>0?.034:.37,.43);
     drum(root,gold,0,1.87+s*.458,0,.448,.448,.082);
     curl(root,gold,[[s*.38,1.41,0],[s*.23,1.87,.13],[s*.38,2.31,0]],.044,.044);
     curl(root,ivory,[[s*.37,2.46,0],[s*.76,1.92,0],[s*1.19,2.26,.17]],.215,.159);
     cape(group(root,s*.89,1.97,.04),ivory,0,1.13,.165,.32);
     orb(root,gold,s*1.22,2.34,.2,.109,.194,.106);
     gem(root,shine,s*1.26,2.77,.18,.089,.22,.089);
     const echo=group(root,s*1.48,0,-.79);
     cape(echo,veil,2.39,2.03,.28,.63);
     orb(echo,veil,0,2.76,0,.272,.43,.21);
     ring(echo,veil,0,2.82,-.18,.59,.027);
     anim.push((w,t)=>{echo.position.x=s*(1.35+.26*sin(t*2));echo.position.y=.17*sin(t*3+s);echo.visible=w.wind>0||w.phase>=2});
   }
   orb(root,ivory,0,2.45,0,.71,.23,.41);
   orb(root,ink,0,2.99,.13,.32,.568,.293);
   ring(root,gold,0,2.99,.225,.304,.032).scale.y=1.78;
   gem(root,gold,0,3,.423,.078,.374,.031);
   gem(root,shine,0,3,.457,.043,.143,.02);
   const halo=group(root,0,3,-.26);
   for(const r of [.73,.88])ring(halo,gold,0,0,0,r,.027);
   for(let i=0;i<24;i++){
     const a=i*tau/24;
     gem(halo,i%3?gold:shine,.927*sin(a),.927*cos(a),0,.05,i%3?.16:.32,.046).rotation.z=-a;
   }
   const orbit=group(root,0,1.23,0);
   for(let i=0;i<10;i++)gem(orbit,i%2?purple:veil,1.54*cos(i*tau/10),.6*sin(i*tau/10),1.54*sin(i*tau/10),.106,.326,.115).rotation.z=i*.73;
   anim.push((w,t)=>{halo.rotation.z=t*.23;orbit.rotation.y=t*1.2});
 }
 root.traverse(o=>{if(o.isGroup&&o!==root&&o.children.some(c=>c.isMesh))batch(o)});
 batch(root);
 const materials=new Set(),geos=new Set();
 root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);materials.add(o.material);o.castShadow=!o.material.transparent}});
 return {animate(w,t,m){
   root.position.y=hover?.14+.104*sin(t*2):w.state==='pounce'&&w.wind<.36?.73*sin(PI*w.wind/.36):0;
   root.rotation.z=m?.046*sin(w.step):0;
   for(const fn of anim)fn(w,t,m);
 },dispose(){for(const g of geos)g.dispose();for(const mat of materials)if(mat!==shine)mat.dispose()}};
}
