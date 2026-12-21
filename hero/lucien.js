import {titanRig} from './titan.js';
import {grandmaster,mantle as checker} from './grandmaster.js';
import {ironMaw,gauntlets} from './maw.js';
import {physician} from './doctor.js';
import {regalia} from './frost.js';
import {ribbon} from './ribbon.js';
import {pilotRig,teal,brass,boot} from './pilot.js';
import {nocturne} from './nocturne.js';
import {emerald,officer} from './hawthorne.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {group,add,path,oval,fabric,sheet,batch,v} from './portrait.js';
const {PI,sin,cos}=Math,tau=2*PI;
const night=fabric(0x1c1629),plum=fabric(0x502476),lining=fabric(0x8529a3),leather=fabric(0x201b2e,.32),silver=fabric(0xded7ee,.28,.56),silk=fabric(0x352043),skin=fabric(0xc09181),black=fabric(0x100f1c),violet=new T.MeshBasicMaterial({color:0xd88cff});
function weave(captain,vamp){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const c=canvas.getContext('2d');c.fillStyle=captain?'#074635':vamp?'#820e30':'#49205e';c.fillRect(0,0,1024,1024);
 c.strokeStyle=captain?'#dca85c':'#e5cced';c.lineWidth=3;
 for(const x of [8,20,1004,1016]){c.beginPath();c.moveTo(x,0);c.lineTo(x,1024);c.stroke()}
 function star(x,y,r){
   c.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,k=i%2?.21:1;c.lineTo(x+cos(a)*r*k,y+sin(a)*r*k*1.4)}c.closePath();c.fillStyle='#fff3d8';c.fill();
 }
 if(captain||vamp){
   for(const x of [60,964])for(let i=0;i<22;i++){
     c.save();c.translate(x,48*i);c.rotate(i%2?.54:-.54);
     c.beginPath();c.ellipse(0,0,7,25,0,0,tau);c.stroke();c.restore();
   }
 }else for(let i=0;i<90;i++)star(40+(i*311)%940,16+(i*163)%968,i%6===0?10:3);
 for(const x of [111,512,913]){
   c.save();c.translate(x,x===512?535:757);
   for(const r of [79,91,121]){
     c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
   }
   for(let j=0;j<8;j++){
     c.rotate(PI/4);c.beginPath();c.moveTo(0,-201);c.quadraticCurveTo(11,-83,53,-53);c.lineTo(0,-25);c.lineTo(-53,-53);c.quadraticCurveTo(-11,-83,0,-201);c.stroke();
   }
   star(0,0,51);c.restore();
 }
 for(const y of [987,996,1008]){c.beginPath();c.moveTo(0,y);c.lineTo(1024,y);c.stroke()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const cloth=fabric(0xffffff);cloth.map=map;return cloth;
}
function form(parent,mat,rings){
 return add(parent,mat,sheet(30,rings.length-1,(u,t)=>{
   const [y,w,d,z=0]=rings[Math.round(t*(rings.length-1))],a=u*tau;
   return [sin(a)*w,y,z+cos(a)*d];
 }));
}
function blade(hand){
 const sword=group(hand);
 add(sword,silver,new T.CylinderGeometry(.02,.018,.27,12));
 oval(sword,plum,0,.157,0,.034,.045,.035);
 const edge=add(sword,silver,new T.OctahedronGeometry(1));edge.scale.set(.052,.5,.018);edge.position.y=-.625;
 add(sword,leather,new T.OctahedronGeometry(1),0,-.61,.006).scale.set(.04,.472,.017);
 add(sword,violet,new T.OctahedronGeometry(1),0,-.63,.019).scale.set(.008,.439,.011);
 for(const s of [-1,1]){
   path(sword,silver,[[0,-.117,0],[s*.052,-.109,0],[s*.105,-.075,0],[s*.145,-.093,0]],.012);
   path(sword,silver,[[s*.08,-.099,0],[s*.046,-.145,0],[0,-.213,0]],.007);
 }
 oval(sword,plum,0,-.126,.01,.042,.052,.022);
 oval(sword,violet,0,-.126,.033,.016,.022,.01);
 batch(sword);sword.scale.y=.81;return sword;
}
export async function createLucien(captain=false,vamp=false,pilot=false,frost=false,doctor=false,hunter=false,master=false,titan=false){
 if(frost)vamp=true;
 const liningIce=fabric(0x244d88);
 const mantle=fabric(0x102e63,.33,.17);
 const crimson=fabric(frost?0x163478:0x8b0c2c,.42),ruby=new T.MeshBasicMaterial({color:frost?0x79eaff:0xff1742});
 const {scene:head}=doctor?{scene:new T.Group()}:await new GLTFLoader().loadAsync(pilot?new URL('./edmund.glb',import.meta.url).href:frost?new URL('./frost.glb',import.meta.url).href:vamp?new URL('./evangeline.glb',import.meta.url).href:captain?new URL('./alistair.glb',import.meta.url).href:new URL('./lucien.glb',import.meta.url).href);
 const expressions=[];
 head.traverse(m=>{
   if(!m.isMesh)return;
   m.castShadow=true;
   if(hunter){
     if(m.material.name==='Raven')m.material.color.setHex(0x845343);
     if(m.material.name.includes('corneal'))m.material.emissive.setHex(0xb24c09);
   }
   if(vamp&&m.material.name.includes('complexion')){
     m.material.color.setScalar(frost?1.18:1.29);
     m.material.emissive.setHex(frost?0x0c0808:0x1d0f11);
   }
   if(vamp&&m.material.name.includes('corneal')){
     m.material.emissive.setHex(frost?0x08243c:0x51000a);
   }
   if(m.morphTargetDictionary)expressions.push(m);
 });
 const root=new T.Group(),hips=group(root,0,.96),chest=group(hips),coat=group(hips),brocade=titan?fabric(0x74271d):master?checker():hunter?fabric(0x5e261e):doctor?fabric(0x171222):frost?mantle:pilot?teal:weave(captain,vamp);
 const gold=fabric(0xe1af61,.32,.52),green=fabric(0x094330),hide=fabric(0x502e24,.44);
 if(vamp){chest.scale.set(.84,.975,.93);hips.scale.set(.94,1,.97)}
 if(captain){chest.scale.set(1.1,1,1.05);head.scale.setScalar(1)}
 head.position.set(0,vamp?.518:.535,.007);head.scale.set(vamp?1.185:captain?.98:1.055,vamp?1.015:1.065,1.02);chest.add(head);
 const neck=form(chest,titan?fabric(0x713622):doctor?fabric(0x100f1c):pilot?fabric(0xb5724f):captain?fabric(0x965f46):frost?fabric(0x724b42):vamp?fabric(0xb88272):skin,vamp?[[.47,.075,.067],[.525,.052,.049],[.55,.042,.04,-.006],[.561,.038,.037,-.008],[.578,.035,.035,-.011],[.596,.036,.037,-.012],[.618,.043,.04,-.012],[.646,.05,.047,-.013]]:[[.47,.079,.067],[.528,.052,.05],[.56,.044,.045,-.003],[.59,.041,.043,-.005],[.622,.043,.044,-.006],[.666,.053,.049,-.009]]);
 // Soft occlusion from the jaw above and folded collar below.
 const {position,normal}=neck.geometry.attributes,tones=[];
 for(let i=0;i<position.count;i++){
   const y=position.getY(i);
   const light=vamp?.65-.38*T.MathUtils.smoothstep(y,.552,.58):.92-.51*T.MathUtils.smoothstep(y,.562,.608)-.29*(1-T.MathUtils.smoothstep(y,.55,.577));
   tones.push(light,light**1.24,light**1.19);
   if(i%31===0){
     const n=v().fromBufferAttribute(normal,i).add(v().fromBufferAttribute(normal,i+30)).normalize();
     for(const j of [i,i+30])normal.setXYZ(j,n.x,n.y,n.z);
   }
 }
 neck.material.vertexColors=true;
 neck.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 form(chest,pilot?teal:captain?fabric(0x122822):vamp?crimson:night,[[-.05,.17,.116],[.1,.143,.093],[.22,.16,.103],[.38,.222,.126],[.461,.215,.104],[.506,.085,.072]]);
 form(chest,captain?hide:leather,[[.017,.167,.111],[.084,.157,.103]]);
 form(chest,captain?green:silk,[[.45,.092,.088],[.51,.083,.077],[.546,.063,.06]]);
 const legs=[],arms=[];
 for(const s of [-1,1]){
   const lapel=add(chest,brocade,sheet(8,20,(u,t)=>{
     const fold=vamp?(1-t)**8:0;
     return [s*(.08+.072*sin(t*PI)-.065*t+.064*u-.026*fold),
       .555-.455*t-.084*u*sin(t*PI)-fold*(.037+.032*u),
       .104+.033*sin(t*PI)-.042*u-.046*fold];
   }));
   for(const edge of [0,8]){
     const p=lapel.geometry.attributes.position;
     path(chest,silver,Array.from({length:21},(_,j)=>v().fromBufferAttribute(p,j*9+edge).toArray()),.003);
   }
   for(let j=0;j<5;j++)oval(chest,silver,s*.039,.144+j*.058,.112+.004*j,.009,.009,.007);
   for(let j=0;j<3;j++)path(chest,silver,[[s*.146,.134+j*.022,.06],[s*.109,.076+j*.019,.102],[s*.034,.115+j*.017,.114]],.0025);
   if(!titan&&!master&&!pilot&&!captain&&!vamp)for(let j=0;j<17;j++){
     const a=j*.8;
     const z=.105*sin(a),y=.477-.003*j;
     const reach=.147+.056*cos(a);
     add(chest,j%3===0?silk:black,sheet(6,12,(u,t)=>{
       const w=(2*u-1)*.045*sin(PI*t)**.7*(1-.17*cos(t*36));
       return [s*(.153+t*reach),y+.04*sin(3.8*t)-.071*t*t+.007*sin(u*PI)+w*.5,z*(.38+t)+w];
     }));
     path(chest,night,[[.153*s,y,.38*z],[(.153+reach*.5)*s,y+.027,z*.88],[(.153+reach)*s,y-.091,z*1.38]],.002);
   }
   const upper=group(chest,s*.212,.422),fore=group(upper,s*.058,-.304,.01),hand=group(fore,0,-.29,0);
   if(vamp)oval(upper,crimson,s*.014,-.044,0,.096,.107,.096);
   if(vamp){
     for(let j=0;j<7;j++){
       const t=j/6;
       for(const dir of [-1,1])path(upper,black,Array.from({length:12},(_,i)=>{
         const k=i/11,a=dir*(k*3.6+t*tau),r=.074-.018*k;
         return [s*(.022+k*.036)+r*sin(a),-.11-.19*k,r*cos(a)];
       }),.002);
     }
   }
   form(upper,titan?fabric(0x763b25):master?fabric(s>0?0xead5b3:0x1b1923):pilot?(s>0?brass:teal):captain?green:vamp?fabric(frost?0x366cab:0x582036):plum,[[.025,.072,.077],[-.066,.08,.079],[-.175,.058,.067],[-.31,.053,.055]]).rotation.z=s*.186;
   form(fore,pilot?(s>0?fabric(0x28ad95):fabric(0xba734d)):captain?hide:silk,[[.045,.052,.052],[-.045,.066,.067],[-.18,.048,.05],[-.26,.058,.061]]);
   form(fore,master?gold:pilot?boot:brocade,[[-.14,.055,.056],[-.266,.066,.064]]);
   form(fore,silver,[[-.246,.067,.064],[-.254,.067,.065]]);
   oval(hand,leather,0,-.02,0,.042,.066,.047);
   for(let i=0;i<4;i++)oval(hand,black,-s*.017,-.048,(i-1.5)*.019,.025,.045,.012);
   oval(hand,black,-s*.033,-.015,.027,.021,.036,.018);
   if(pilot){
     for(const m of hand.children)m.material=s>0?brass:boot;
     form(upper,s>0?boot:fabric(0xf2dfbd),[[-.22,.073,.076],[-.28,.072,.075]]).rotation.z=s*.186;
   }
   batch(hand);batch(fore);batch(upper);
   arms.push({upper,fore,hand});
   const thigh=group(hips,s*.088,0),shin=group(thigh,0,-.434),foot=group(shin,0,-.433);
   if(pilot){
     form(thigh,boot,[[-.15,.093,.099],[-.19,.091,.096]]);
     for(let j=0;j<5;j++)path(shin,brass,[[s*.035,-.135-j*.042,.054],[0,-.153-j*.042,.074],[-s*.035,-.166-j*.042,.054]],.003);
   }
   form(thigh,night,[[.065,.088,.094],[-.094,.092,.105],[-.29,.066,.081],[-.455,.056,.066]]);
   oval(shin,night,0,0,0,.057,.064,.067);
   form(shin,pilot?boot:leather,[[.025,.063,.066],[-.074,.074,.084],[-.188,.065,.078],[-.357,.044,.054],[-.443,.05,.071]]);
   for(const h of [-.06,-.088,-.374])form(shin,silver,[[h,.076,.084],[h-.007,.076,.084]]).scale.set(h<-.3?.7:1,1,h<-.3?.7:1);
   oval(foot,pilot?boot:leather,0,-.031,.045,.06,.058,.134);
   oval(foot,black,0,-.071,.045,.061,.022,.139);
   batch(foot);batch(shin);batch(thigh);legs.push({thigh,shin,foot});
 }
 if(!titan&&!pilot)for(let j=0;j<3;j++)add(chest,master||captain?fabric(0xffe7c7):silk,sheet(22,9,(u,t)=>[(u-.5)*(.085+.065*t),.5-.049*j-.08*t+.04*(u-.5)**2,.108+.048*t+.008*cos(26*u)]));
 form(chest,pilot?boot:captain?green:vamp?crimson:plum,[[.48,.082,.076],[.529,.069,.066],[.554,.071,.067]]);
 if(vamp)form(chest,black,[[.528,.048,.046,-.004],[.548,.069,.064]]);
 form(chest,silver,[[.551,.071,.067],[.555,.071,.067],[.555,.067,.063]]);
 for(const s of [-1,1])path(chest,silver,[[s*.065,.45,-.088],[s*.132,.38,-.102],[s*.098,.303,-.116],[0,.244,-.114]],.003);
 add(chest,silver,new T.TorusGeometry(.036,.004,5,32),0,.355,-.127);
 oval(chest,plum,0,.355,-.128,.019,.032,.009);
 oval(chest,silver,0,.498,.143,.029,.034,.018);oval(chest,violet,0,.498,.16,.016,.021,.009);
 for(const z of [-.108,.108])add(chest,silver,new T.TorusGeometry(.04,.006,6,22),0,.051,z);
 if(captain){
   officer(chest);
   chest.traverse(m=>{if(m.material===silver)m.material=gold;if(m.material===violet)m.material=green;if(m.material===plum)m.material=green});
 }
 if(vamp){
   chest.traverse(m=>{if(m.material===violet||m.material===plum)m.material=ruby});
   for(const s of [-1,1])path(chest,silver,[[0,.472,.161],[s*.048,.5,.14],[s*.093,.51,.115],[s*.067,.468,.134],[0,.45,.164]],.005);
 }
 if(hunter){
   chest.scale.set(1.09,1,1.03);
   gauntlets(arms,chest);
   const amber=new T.MeshBasicMaterial({color:0xffad39});
   chest.traverse(m=>{
     if(m.material===silver)m.material=gold;
     if(m.material===plum||m.material===silk)m.material=brocade;
     if(m.material===violet)m.material=amber;
   });
 }
 const forge=titan&&titanRig(head,arms,chest,legs,hips,root);
 if(titan)hips.traverse(m=>{
   if(m.material===silver)m.material=gold;
   if(m.material===plum||m.material===silk||m.material===violet)m.material=hide;
 });
 const strategist=master&&grandmaster(head,chest,arms);
 if(master)hips.traverse(m=>{
   if(m.material===silver)m.material=gold;
   if(m.material===plum||m.material===silk)m.material=night;
   if(m.material===violet)m.material=fabric(0xa31d28);
 });
 const medic=doctor&&physician(head,chest,arms);
 if(doctor)chest.traverse(m=>{
   if(m.material===silver)m.material=gold;
   if(m.material===plum||m.material===silk)m.material=brocade;
 });
 const winter=frost&&regalia(root,hips,chest,head,arms);
 if(frost)chest.traverse(m=>{if(m.material===silk)m.material=liningIce});
 const gear=pilot&&pilotRig(root,chest,head,arms);
 if(pilot)chest.traverse(m=>{
   if(m.material===silver||m.material===violet)m.material=brass;
   if(m.material===plum||m.material===silk)m.material=boot;
 });
 batch(chest);
 const tails=add(coat,brocade,sheet(84,26,(u,t)=>{
   const a=.46+.24*t+u*(tau-.92-.48*t);
   const r=.165+(vamp?.28:.209)*t+.033*sin(11*a)*t;
   return [r*sin(a),.092-t*((vamp?.51-.35*cos(a):.77)+.065*sin(5*a)),r*cos(a)*.81-.145*t*t];
 }));
 tails.visible=!pilot&&!titan;
 const rest=tails.geometry.attributes.position.array.slice();
 const animateVamp=vamp&&!frost&&nocturne(root,hips,arms);
 const sword=titan||master||hunter||doctor||captain||vamp||pilot?null:blade(arms[1].hand);
 const tip=titan?forge.tip:master?strategist.tip:hunter?arms[1].hand:doctor?medic.tip:frost?winter.tip:pilot?gear.tip:captain?emerald(arms[1].hand,.079):vamp?arms[1].hand:group(sword,0,-1.12);
 const arcMat=new T.MeshBasicMaterial({color:vamp?0xff1546:0xd290ff,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const streak=sword?ribbon(root,sword,1.12,0xddacff):null;
 const eclipse=add(root,arcMat.clone(),new T.RingGeometry(.83,1,72),0,.21,0);eclipse.rotation.x=PI/2;eclipse.castShadow=false;
 // Eight samples per stride from contact through push-off and knee recovery.
 const thighRun=[-.60,-.42,.10,.43,.25,-.42,-1.04,-.95];
 const kneeRun=[.32,.69,.57,.79,1.52,1.91,1.64,.88];
 const ankleRun=[-.13,0,.36,.99,1.27,1.03,.49,.02];
 const bounce=[.916,.895,.902,.958];
 function pose(keys,t){
   const n=keys.length,i=Math.floor(t)%n,u=t%1;
   const a=keys[(i+n-1)%n],b=keys[i],c=keys[(i+1)%n],d=keys[(i+2)%n];
   return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
 }
 eclipse.visible=false;
 const {lerp,smoothstep}=T.MathUtils;
 const down=v(0,-1,0),direction=v(),facing=new T.Quaternion(),tilt=new T.Quaternion();
 // Inertia lives on the rig so the partner and preview never inherit local turns.
 let cycle=0,pace=0,carry=0,bank=0,brake=0,land=0,aloft=false,previous;
 const dodge=captain?.22:frost?.075:doctor?.28:hunter?.48:vamp?.32:pilot?.14:.39;
 function update(dt,{speed=0,aim=0,air=0,impact=0,evade=0,time=0,moveYaw,facingYaw=root.rotation.y,morph=0,cut=0,chain=0,burst=0,fire=0,swingPhase=0,echo=0,moon=0,orbReady=true}={}){
   speed=Math.min(6,speed);
   if(aloft&&!air)land=1;
   aloft=air>0;
   land=Math.max(0,land-dt*4.7);
   const compress=sin(PI*land)*land;
   const diff=facingYaw-(previous??facingYaw);
   previous=facingYaw;
   const target=dt?T.MathUtils.clamp(Math.atan2(sin(diff),cos(diff))*.084/dt,-1,1):0;
   bank+=(target-bank)*(1-Math.exp(-10*dt));
   brake+=(T.MathUtils.clamp((pace-speed)*.43,-.6,1)-brake)*(1-Math.exp(-13*dt));
   pace+=(speed-pace)*(1-Math.exp(-20*dt));
   const walk=smoothstep(pace,0,1.8),run=smoothstep(pace,2.35,5.8);
   const grounded=1-Math.min(1,air*1.4);
   carry+=(smoothstep(pace,.45,4.9)-carry)*(1-Math.exp(-12*dt));
   const trail=carry*(1-aim);
   cycle=(cycle+dt*pace*tau/(1.42+1.28*smoothstep(pace,2.1,5.8))*grounded)%tau;
   const frame=cycle*8/tau,h=cos(cycle-.23)*walk*grounded,breathe=.007*sin(time*2.2);
   const hit=sin(impact*PI),finish=chain===3,sign=chain===2?-1:1;
   // Load the shoulders, accelerate through the centre, then settle.
   const slash=smoothstep(cut,0,.17)*(1-smoothstep(cut,.56,1));
   const drive=smoothstep(cut,.18,.385)*(1-smoothstep(cut,.48,.91));
   const coil=slash*(1-smoothstep(cut,.16,.34));
   const sweep=smoothstep(cut,finish?.215:.19,finish?.52:.53);
   const twist=slash*(1-2*sweep)*sign*(vamp?-1:1);
   const kick=smoothstep(1-fire,0,doctor?.46:.21)*smoothstep(fire,0,doctor?.49:.76);
   const gather=sin(PI*aim)*(fire?0:1);
   const throwDrive=captain?(fire?smoothstep(fire,0,.74):smoothstep(swingPhase,0,1)):0;
   const load=captain?aim*(1-throwDrive):0;
   const push=drive*(finish?.154:vamp?.123:.094)-.057*coil+throwDrive*.128-load*.062
     +(frost?.094*kick-.048*gather:doctor?.041*aim-.082*kick:pilot?-.056*kick:0);
   const planted=(1-walk)*grounded*(1-evade);
   const bend=planted*(.16*aim+.175*slash+.118*coil+.17*throwDrive+.16*load+.09*kick+.34*morph);
   hips.position.z=push*planted;
   const yaw=(moveYaw??facingYaw)-facingYaw;
   const forward=cos(yaw),stride=run*Math.max(0,forward);
   hips.position.y=lerp(.96,lerp(.933+.019*cos(2*cycle),pose(bounce,frame),stride),walk*grounded)-.09*evade-.06*hit-.867*(1-cos(bend));
   hips.position.x=.022*sin(cycle+.66)*walk*grounded+.042*bank*run+.027*twist*planted;
   hips.position.y+=evade*(frost?.22:vamp?.16:hunter?-.048:0)-.024*Math.max(0,brake)-.109*compress;
   chest.rotation.set(.052*walk+.19*run+.026*run*sin(2*cycle)+.22*evade-.18*hit,(.09+.095*run)*h*forward-.32*aim+.59*twist-.13*burst/.47,-.12*hit+.045*h);
   chest.rotation.x+=slash*(finish?.36:.19)*sweep-.16*coil-(pilot?.176*kick:0)
     -.12*brake*grounded+.43*morph+(dodge-.22)*evade+.32*compress;
   chest.rotation.y+=.18*bank*(1-aim)+evade*(doctor?.48:frost?-.57:captain?-.26:.29);
   chest.rotation.z-=.18*bank*walk+.22*evade*sin(yaw);
   if(pilot)chest.rotation.y+=.21*kick;
   if(doctor)chest.rotation.y+=.19*aim-.27*kick;
   chest.rotation.z+=.132*twist+(pilot?.07*kick:0);
   chest.position.y=breathe;
   head.rotation.set(-.17*run+.022*sin(time)-.11*drive+.34*morph-.53*dodge*evade,-.72*chest.rotation.y+.055*sin(time*.73),-.035*h+.03*sin(time*1.3)+.092*bank);
   const beat=time%6.75;
   const blink=t=>smoothstep(t,0,.073)*(1-smoothstep(t,.096,.224));
   const closed=Math.max(.88*hit,blink(beat-2.41),blink(beat-5.62));
   for(const m of expressions){
     const d=m.morphTargetDictionary,w=m.morphTargetInfluences;
     if('Blink' in d)w[d.Blink]=closed;
     if('Focus' in d)w[d.Focus]=Math.max(aim,.36*run,hit);
     if('Smirk' in d)w[d.Smirk]=(1-aim)*(1-run)*(.17+.12*sin(time*1.4));
     if('Sweep' in d)w[d.Sweep]=Math.min(1,.61*run+.16*h+.28*slash+.25*air+.08*(1+sin(time*2)));
   }
   legs.forEach(({thigh,shin,foot},i)=>{
     const f=frame+(i?0:4),step=(i?1:-1)*cos(cycle)*walk*grounded;
     const lift=Math.max(0,(i?-1:1)*sin(cycle))*walk*grounded;
     const flex=lerp(-step*.43*forward-.44*lift-.1*walk*grounded,pose(thighRun,f)*grounded,stride);
     thigh.rotation.set(flex-(i?.84:.14)*air-(i?.54:.06)*evade,0,(i?1:-1)*(.085+.082*evade)+step*.41*sin(yaw));
     shin.rotation.x=lerp(.22*walk*grounded+.73*lift,pose(kneeRun,f)*grounded,stride)+(i?.74:1.18)*air+(i?.82:.37)*evade;
     const anchor=Math.atan2(hips.position.z,.867);
     thigh.rotation.x+=anchor-bend-.29*compress;
     shin.rotation.x+=2*bend+.58*compress;
     foot.rotation.x=-thigh.rotation.x-shin.rotation.x+lerp(.53*lift,pose(ankleRun,f)*grounded,stride)+.42*air;
   });
   // Counter-swing from the opposite shoulder. The elbow follows the shoulder.
   const swing=cos(cycle-.38)*walk*grounded*forward;
   arms[0].upper.rotation.set(.43*run-(.42+.31*run)*swing+.3*slash,0,-.13-.4*slash-.3*air);
   arms[0].fore.rotation.x=-.16-.19*walk-.89*run-.15*run*sin(cycle);
   const {upper,fore,hand}=arms[1];
   upper.rotation.order='YXZ';
   upper.rotation.set(-.14+.82*trail+(.31-.15*run)*swing*(1-aim)-.59*aim-.7*slash,slash*sign*(.5-cut)*3,.12+.22*trail+.3*aim+.23*slash);
   fore.rotation.x=-.15-.57*trail-.4*aim-.42*slash;
   hand.rotation.x=-.14;
   if(hunter){
     arms.forEach(({upper,fore},i)=>{
       const side=i?1:-1,active=finish||chain===i+1;
       const strike=active?drive:0,draw=active?coil:0;
       // Alternate from guard, leading with the shoulder and extending the elbow last.
       upper.rotation.set(-.34-.47*aim-.73*strike+.41*draw+side*.43*swing*(1-aim)-.33*morph,
         -side*(.31*strike-.48*draw),side*(.25+.44*draw+.58*morph+.27*evade));
       fore.rotation.set(-1.37+.24*aim+1.09*strike-.25*draw+.61*morph,0,-side*(.36-.28*strike));
       hand.rotation.z=-side*.33*strike;
     });
   }else if(titan){forge.animate(time,aim,kick,run,evade)}else if(master){strategist.animate(time,aim,kick,swing,run)}else if(doctor){medic.animate(aim,kick,swing)}else if(frost){
     winter.animate({time,aim,fire,run,burst,kick});
   }else if(pilot){
     gear.animate({time,aim,fire:kick,evade,run,air,echo});
     arms[0].upper.rotation.set(.2*run-.66*swing*(1-aim)-.61*aim+.21*kick,0,-.18-.26*aim);
     arms[0].fore.rotation.x=-.27-.84*run-.52*aim;
     hips.position.y+=.39*evade;
     return;
   }else if(vamp){
     animateVamp({dt,time,air,aim,slash,chain,cut,evade,moon,run});
   }else if(captain){
     // Cock the elbow high, lead with the chest and let the wrist trail.
     const drive=fire?1:smoothstep(swingPhase,0,.96);
     const snap=fire?1:smoothstep(swingPhase,.36,1);
     const follow=fire?smoothstep(1-fire,0,.38):0;
     const recover=fire?smoothstep(1-fire,.30,1):0;
     const pose=(rest,draw,release,end,t=drive)=>
       lerp(lerp(lerp(rest,draw,aim),lerp(release,end,follow),t),rest,recover);
     chest.rotation.y+=.32*aim+pose(0,.68,-.38,-.76);
     chest.rotation.x+=pose(0,-.17,.14,.39);
     chest.rotation.z+=pose(0,-.12,.04,.16);
     head.rotation.y=-.72*chest.rotation.y;
     head.rotation.x-=.65*chest.rotation.x;
     chest.rotation.y+=.14*load-.17*throwDrive;
     arms[0].upper.rotation.x=pose(arms[0].upper.rotation.x,-1.19,.36,.52);
     arms[0].upper.rotation.z=pose(arms[0].upper.rotation.z,-.41,-.52,-.29);
     arms[0].fore.rotation.x=pose(arms[0].fore.rotation.x,-.32,-.67,-.84);
     upper.rotation.set(pose(-.25+.19*swing,.42,-1.73,-1.26),
       pose(0,.22,-.08,-.34),pose(.31,1.57,.51,-.31));
     fore.rotation.set(pose(-1.52,.52,-.46,-.19,snap),0,pose(0,1.49,.08,.06,snap));
     hand.rotation.x=pose(-.14,.41,-.18,-.76,snap);
     tip.position.set(0,-.11,.075+.013*sin(time*3));
     tip.rotation.set(time*1.4,time*2.4,time*.5);tip.visible=orbReady&&!fire;
   }else{

   const a=lerp(1.13,finish?.42-.79*sweep:sign*(1.36-2.67*sweep),slash);
   const elevation=slash*(finish?1.23-2.31*sweep:chain===2?-.35+.91*sweep:.53-.95*sweep);
   upper.rotation.set(-.14+.82*trail+.31*swing*(1-aim)-.59*aim-slash*(finish?1.34-.87*sweep:.54),
      .91*twist,.12+.22*trail+.3*aim-.22*slash);
   fore.rotation.x=-.15-.57*trail-.4*aim+slash*(.28*sweep-.31*(1-sweep));
   arms[0].upper.rotation.y=-twist*.51;
   arms[0].fore.rotation.x-=.48*slash+.37*evade;
   hand.rotation.z=-.22*twist+.13*sign*drive;
   const lag=sin(cycle-.64)*grounded;
   direction.set(.37*(1-aim)+.24*trail+.42*trail*(1-carry)+aim*sin(a)*cos(elevation),-.74*(1-aim)+trail*(.39+.09*lag)+aim*.04+sin(elevation),.47*(1-aim)-1.42*trail+aim*cos(a)*cos(elevation)).normalize();
   hand.getWorldQuaternion(sword.quaternion).invert();
   sword.quaternion.multiply(root.getWorldQuaternion(facing)).multiply(tilt.setFromUnitVectors(down,direction));
   streak(dt,cut>.09&&cut<.87?slash:0);
   eclipse.visible=burst>0;eclipse.scale.setScalar(.4+4.05*(1-burst/.47));eclipse.material.opacity=burst*1.9;
   }
   if(titan)return;
   const p=tails.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
     const k=i*3,t=Math.max(0,-rest[k+1]/.7)**2;
     p.setXYZ(i,rest[k]+t*(.035*sin(time*5+rest[k]*11)+.095*slash*sign),rest[k+1]+t*(.23*run+.108*evade+.045*h),rest[k+2]-t*(.38*run+.14*air)+.04*h*rest[k]);
   }
   p.needsUpdate=true;
 }
 update(0);const rig={root,muzzle:tip,update,resetMotion(){cycle=pace=carry=bank=brake=land=0;aloft=false;previous=undefined}};
 return hunter?ironMaw(rig):rig;
}
