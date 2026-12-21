import {nightSky} from '../night.js';
import * as T from 'three';
import {add,group,fabric,batch,v} from './portrait.js';
import {trajectory,looseObjects} from './gravity.js';
const {sin,cos,PI}=Math;
const iron=fabric(0x504452,.65,.28),wood=fabric(0x9e5730),brass=fabric(0xee9a40,.42,.45);
const glow=new T.MeshBasicMaterial({color:0xff9e30}),fire=new T.MeshBasicMaterial({color:0xffec9c});
const rock=new T.DodecahedronGeometry(1,0),chunk=new T.IcosahedronGeometry(1,0);
const cube=new T.BoxGeometry(1,1,1);
const box=(g,m,x,y,z,a,b,c)=>add(g,m,cube,x,y,z).scale.set(a,b,c);
const forms={};
function prop(type){
 if(forms[type])return forms[type].clone();
 const g=new T.Group();
 if(type==='bench'){
   for(let j=0;j<4;j++)box(g,wood,0,.04,j*.137-.21,1.88,.08,.125);
   for(const s of [-1,1]){
     box(g,iron,s*.74,.014,0,.095,.12,.64);
     for(const t of [-1,1])box(g,iron,s*.74,-.21,t*.22,.088,.42,.093);
     box(g,iron,s*.74,.31,-.256,.09,.72,.091);
     box(g,brass,s*.74,.69,-.256,.112,.065,.105);
   }
   for(let j=0;j<3;j++)box(g,wood,0,.26+.16*j,-.193,1.87,.135,.077);
 }else if(type==='barrel'){
   add(g,wood,new T.CylinderGeometry(.47,.47,1.06,14));
   for(const y of [-.39,0,.39])add(g,iron,new T.CylinderGeometry(.49,.49,.1,14),0,y,0);
 }else if(type==='crate'){
   box(g,wood,0,0,0,1,1,1);
   for(const s of [-1,1]){
     box(g,iron,0,.41*s,0,1.04,.11,1.03);
     for(const k of [-1,1])add(g,brass,cube,0,0,s*.51).scale.set(.08,1.22,.05);
   }
   g.children.filter(o=>o.material===brass).forEach((o,i)=>o.rotation.z=i%2?.78:-.78);
 }else{
   const r=type==='meteor'?.83:type==='rubble'?.46:.29;
   add(g,iron,rock).scale.setScalar(r);
   for(let i=0;i<13;i++){
     const a=i*2.4,y=i/6-1,b=Math.sqrt(1-y*y);
     const o=add(g,type==='meteor'&&i%3===0?glow:iron,chunk,.8*r*b*sin(a),.76*r*y,.8*r*b*cos(a));
     o.scale.setScalar(.39*r);o.rotation.set(i,.3*i,0);
   }
   add(g,glow,rock).scale.set(r*.86,r*1.02,r*.91);
 }
 batch(g);forms[type]=g;return g.clone();
}
const halo=new T.RingGeometry(.95,1,56);
function circle(scene){
 const m=add(scene,glow,halo);m.rotation.x=-PI/2;m.visible=false;m.castShadow=false;return m;
}
export function gravityFX(scene,impact){
 const active=[],guide=circle(scene),hands=[group(scene),group(scene)],props=group(scene);
 let area='',items=[];
 function stock(id,arena,used,floor){
   const key=id+':'+arena;
   if(area!==key){
     props.clear();area=key;items=looseObjects(id,arena);
     for(const q of items){
       q.root=prop(q.type);q.root.position.set(q.x,floor(q.x,q.z)+.43,q.z);
       props.add(q.root);
     }
   }
   for(const q of items)q.root.visible=!used.includes(q.key);
   return items;
 }
 function hold(i,actor,type,t){
   const h=hands[i];
   if(h.name!==type){
     h.name=type;h.clear();if(type)h.add(prop(type));
   }
   h.visible=!!type;
   if(!type)return;
   h.position.copy(actor.position);h.position.y+=2.31+.07*sin(t*3);
   h.rotation.set(.18*sin(t),actor.rotation.y+.22*t,.1*cos(t*3));
 }
 return {stock,hold,clear(){
   for(const a of active)scene.remove(a.root);
   active.length=0;area='';props.clear();guide.visible=false;
   for(const h of hands)h.visible=false;
 },preview(m){
   guide.visible=!!m;
   if(m){guide.position.set(m.x,m.y+.05,m.z);guide.scale.setScalar(m.r)}
 },launch(m){
   const root=group(scene),obj=prop(m.type);root.add(obj);
   const mark=circle(root);mark.position.set(m.x,m.y+.06,m.z);mark.scale.setScalar(m.r);mark.visible=m.type!=='rock';
   const sparks=[];
   for(let i=0;i<10;i++)sparks.push(add(root,i%2?glow:fire,chunk));
   obj.position.fromArray(trajectory(m,0));active.push({root,m,obj,sparks,age:0});
 },update(dt,resolve){
   for(let i=active.length-1;i>=0;i--){
     const a=active[i],{obj,m,sparks}=a,prior=a.age;a.age+=dt;
     const t=Math.min(1,a.age/m.span);
     obj.position.fromArray(trajectory(m,t));obj.rotation.set(t*4,t*6,t*3);
     for(let j=0;j<sparks.length;j++){
       const s=sparks[j],k=j/10;
       s.position.fromArray(trajectory(m,Math.max(0,t-k*.32)));
       s.position.x+=sin(j*14)*k*.38;s.position.z+=cos(j*14)*k*.38;
       s.scale.setScalar((1-k)*(m.type==='meteor'?.59:.118));
     }
     const hit=resolve(m,prior,a.age);
     if(hit||t>=1){
       impact(obj.position,m.type);scene.remove(a.root);active.splice(i,1);
     }
   }
 }};
}
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const disk=new T.ShaderMaterial({
 uniforms:{time:{value:0}},transparent:true,depthWrite:false,
 vertexShader:'varying vec2 st; void main(){ st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
 fragmentShader:`varying vec2 st;uniform float time;
 void main(){
   vec2 p=mat2(.964,.266,-.266,.964)*st;
   float r=length(p),a=atan(p.y,p.x);
   float orbit=length(p*vec2(1.,4.2));
   float swirl=.66+.2*sin(orbit*142.+sin(a*6.-time*8.)*2.)+.14*sin(46.*orbit+7.*a-time*11.);
   float rim=exp(-abs(r-.335)*38.);
   float belt=(1.-smoothstep(.36,.99,orbit))*swirl*.87;
   float haze=pow(max(0.,1.-r),3.)*(.7+.3*sin(a*17.+r*27.-time*4.));
   vec3 c=vec3(1.,.28,.028)*(belt*1.8+rim*2.+haze*3.)+vec3(1.,.87,.49)*(rim*rim+pow(belt,3.));
   float hole=1.-smoothstep(.31,.332,r);
   c=mix(c,vec3(.006,.002,.009),hole);
   gl_FragColor=vec4(c,clamp(hole+rim*3.+belt*2.+haze*3.,0.,1.));
 }`
});
// A separate stage lets the camera turn around a fighter even beside a wall.
// All figures here are disposable poses sharing the gameplay meshes.
export function horizon(audio){
 const set=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.05,100);
 set.background=new T.Color(0x160e20);set.fog=new T.FogExp2(0x2b1929,.055);
 set.add(new T.HemisphereLight(0xffdab0,0x69547c,1.52));
 const sun=new T.DirectionalLight(0xffd7a8,2.5);sun.position.set(-3,6,5);set.add(sun);
 const flare=new T.PointLight(0xff6814,70,22);flare.position.set(0,4,-2);set.add(flare);
 const sky=nightSky(set);
 const wave=add(set,new T.MeshBasicMaterial({color:0xffcf86,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),new T.RingGeometry(.92,1,96));
 const scenery=group(set);
 for(let j=0;j<16;j++){
   const a=j*PI/8,x=10*sin(a),z=10*cos(a),h=4+2.5*sin(j*13);
   if(z>2)continue; // Leave the portrait camera track open.
   box(scenery,iron,x,h/2-1,z,1,h+2,1);
   for(const y of [0,h-.4,h])box(scenery,brass,x,y,z,1.28,.14,1.28);
   add(scenery,iron,new T.ConeGeometry(.76,3,6),x,h+1.5,z);
   for(let k=0;k<3;k++){
     const u=a+(k-1)*.028;
     box(scenery,glow,9.4*sin(u),h*.47,9.4*cos(u),.08,h*(k===1?.45:.32),.08);
   }
   for(const s of [-1,1]){
     const beam=add(scenery,iron,cube,x+s*1.02*cos(a),h-.18,z-s*1.02*sin(a));
     beam.scale.set(2.6,.26,.32);beam.rotation.set(0,a,s*.51,'YXZ');
   }
   box(scenery,glow,x*.945,h*.5,z*.945,.14,h*.48,.14);
 }
 for(let j=-6;j<=6;j++)for(let i=-6;i<=10;i++)box(scenery,iron,j*1.38,-.26,i*1.38,1.35,.5,1.35);
 for(let i=0;i<32;i++){
   const x=sin(i*.27)*14,z=-11-Math.abs(cos(i*.27))*8,h=2+3*(1+sin(i*14));
   box(scenery,iron,x,h/2,z,1.55,h,1.52);
   for(let j=1;j<h;j+=1.2)box(scenery,glow,x,j,z+.78,.16,.43,.08);
 }
 batch(scenery);
 const platform=add(set,iron,rock);platform.scale.set(1.44,.48,1.09);
 const singularity=add(set,disk,new T.PlaneGeometry(1,1));
 const debris=new T.InstancedMesh(chunk,iron,100),embers=new T.InstancedMesh(chunk,glow,240),dummy=new T.Object3D();
 for(const o of [debris,embers]){o.frustumCulled=false;set.add(o)}
 const actors=group(set);
 let caster,enemies=[],previous=-1,arms;
 function start(hero,targets){
   actors.clear();previous=-1;
   caster=hero.root.clone();caster.visible=true;caster.rotation.set(0,0,0);actors.add(caster);
   arms=['forge-left','forge-right'].map(key=>[caster.getObjectByName(key),caster.getObjectByName(key+'-elbow')]);
   enemies=targets.map((model,i)=>{
     const actor=group(actors),body=model.clone();
     body.traverse(o=>{if(o.isSprite)o.visible=false});
     body.visible=true;body.position.set(0,0,0);body.rotation.set(0,0,0);actor.add(body);
     const height=new T.Box3().setFromObject(body).getSize(v()).y;
     body.scale.multiplyScalar(Math.min(1.15,2.1/Math.max(.5,height)));
     return actor;
   });
   audio.cinema(true);
 }
 function render(renderer,aspect,t,survive){
   const pull=smooth(t,4.42,5.96),collapse=smooth(t,5.88,6.24),reveal=smooth(t,1.46,3.1);
   const grow=smooth(t,2.8,4.93),drop=smooth(t,6.24,6.91);
   for(const [at,key] of [[0,'heart'],[1.56,'grave'],[2.86,'rift'],[4.31,'thunder'],[6.04,'royal'],[6.8,'land']])if(previous<at&&t>=at)audio.play(key);
   previous=t;
   sky(t,1,false,true);
   const shock=smooth(t,6.01,6.81);
   wave.position.set(-.52,4.13,-3.9);wave.scale.setScalar(shock*14);
   wave.material.opacity=1-shock;wave.visible=shock>0&&shock<1;
   camera.aspect=aspect;camera.updateProjectionMatrix();
   const wide=Math.max(1,1.03/aspect);
   const arc=.29*sin(t*1.9)*(1-reveal);
   camera.position.set(arc*3+1.7*reveal*(1-pull),1.54-.52*reveal+1.3*pull,2.08*wide+reveal*(4.3*wide-1)+2.7*pull);
   camera.lookAt(.56*reveal*(1-pull),1.47+reveal*.92+pull*.46-drop*1.27,-1.4*reveal);
   camera.rotation.z=.027*sin(t*27)*(grow-collapse);
   const rise=1.46+.09*sin(3*t)+.68*grow;
   caster.position.set(1.25,rise,-2.44);caster.visible=platform.visible=t>1.45;
   platform.position.set(1.25,rise-.43,-2.44);platform.rotation.y=t*.31;
   caster.rotation.y=-.33;
   caster.rotation.x=.12*collapse-.085*grow;
   arms.forEach(([upper,fore],i)=>{
     const summon=smooth(t,2.2+i*.38,3.61);
     upper.rotation.set(-.5-1.86*summon+1.01*collapse,0,(i?1:-1)*(.57+.4*grow-.66*collapse));
     fore.rotation.x=-.48-.4*summon-.36*collapse;
   });
   wave.quaternion.copy(camera.quaternion);
   singularity.position.set(-.52,4.13,-3.9);singularity.quaternion.copy(camera.quaternion);
   singularity.scale.setScalar(.001+9.1*grow*(1-collapse));
   disk.uniforms.time.value=t;flare.intensity=34+142*grow*(1-collapse)+360*Math.exp(-Math.pow((t-6.15)*10,2));
   for(let i=0;i<enemies.length;i++){
     const o=enemies[i],s=i%2?1:-1,x=i?s*(1.4+Math.floor((i-1)/2)*.89):0;
     o.visible=i===0||reveal>.3;
     const angle=PI*pull*1.24+i*2.1;
     o.position.set(x*(1-pull)-.52*pull+sin(angle)*1.43*sin(PI*pull),pull*3.9+sin(PI*pull)*.38,-i*.33-3.88*pull);
     o.rotation.set(-.49*pull,.92*sin(t*4.85)*(1-smooth(t,1.28,1.9))+2.77*smooth(t,1.62,2.81)+pull*4.7,.75*pull);
     o.scale.setScalar(1-smooth(pull,.64,1));
     if(t>=6.18&&survive[i]){
       o.scale.setScalar(smooth(t,6.18,6.42));
       o.position.set(x,3.5*(1-drop),-3.4*(1-drop));
       o.rotation.set(-.67*(1-drop),2.83,.4*sin(drop*PI));
     }
   }
   for(const set of [debris,embers]){
     for(let i=0;i<set.count;i++){
       const spin=i*2.4+t*(.24+.06*(i%5))+pull*3.4;
       const r=(3.4+4*(.5+.5*sin(i*53)))*(1-pull)+drop*9;
       dummy.position.set(cos(spin)*r-.52*pull,(i%13)*.034+.22+(i%7)*.74*smooth(t,0,4)*(1-pull)+3.7*pull-drop*3.2,Math.min(-.45,sin(spin)*r-3.9*pull-2.4*(1-pull)));
       dummy.rotation.set(t*1.6,i+t,i+pull*6);
       dummy.scale.setScalar((set===debris?.05+.024*(i%7):.013+.006*(i%4))*(1-pull+drop));
       dummy.updateMatrix();set.setMatrixAt(i,dummy.matrix);
     }
     set.instanceMatrix.needsUpdate=true;
   }
   renderer.render(set,camera);
 }
 return {start,render,stop(){actors.clear();caster=null;enemies=[];audio.cinema(false)}};
}
