import {ornament,scatter} from './city-detail.js';
import * as T from 'three';
export const names=['Cathedral Square','Whispering Market','Moonveil Gardens','The Undercrypt','Raven Heights'];
export const tasks=['Wake the bell towers','Search the north shop','Find the moon shrine','Light the three braziers','Climb to the clock'];
const {sin,cos,PI}=Math,tau=PI*2;
const shapes={block:new T.BoxGeometry(),column:new T.CylinderGeometry(.5,.5,1,12),peak:new T.ConeGeometry(.5,1,8),leaf:new T.IcosahedronGeometry(.54,0),ring:new T.TorusGeometry(.5,.032,6,40),orb:new T.SphereGeometry(.5,12,8)};
const palette={slate:0x394059,stone:0x80858e,ivory:0xd7c5a6,ink:0x181a2b,iron:0x343044,brass:0xb78951,wine:0xa2364a,linen:0xf4c780,oak:0x78452c,pine:0x1b544d,fern:0x427855,rose:0xca618c,water:0x20768a,amber:0xffba57,mint:0x62ffe3,star:0xf8edbd,violet:0xca87ff};
const mats={};
const hardware=new T.MeshStandardMaterial({roughness:.69,metalness:.18});
for(const [id,color] of Object.entries(palette)){
 mats[id]=['amber','mint','star','violet'].includes(id)?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:id==='brass'?.62:.13,roughness:id==='water'?.13:.77});
}
function label(str){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=90;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#0d1624dd';ctx.fillRect(1,1,510,88);
 ctx.strokeStyle='#e9bd80';ctx.lineWidth=3;ctx.strokeRect(5,5,502,80);
 ctx.fillStyle='#ffe6bd';ctx.font='34px Georgia';ctx.textAlign='center';ctx.fillText(str,256,57,480);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sign.scale.set(3.9,.69,1);return sign;
}
export function buildZone(id,home){
 const group=new T.Group(),items=[],batches=new Map(),wind=[],over=[],tmp=new T.Object3D();
 const clock={value:0};
 const portal=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{time:clock},
   vertexShader:`varying vec2 st;
     void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;
     uniform float time;
     void main(){
       float r=length(st),a=atan(st.y,st.x),t=time*.56;
       float d=abs(r-.79);
       float runes=smoothstep(.47,.72,cos(32.*a+t*4.))*(1.-smoothstep(.015,.034,abs(r-.72)));
       float rim=exp(-100.*d)+.43*exp(-22.*d)+.7*runes;
       float veil=(.45+.27*sin(a*5.-t*3.+16.*r)+.21*cos(9.*a+6.*r+t))*pow(r,3.);
       float flare=pow(max(0.,cos(3.*a-t*2.)),14.)*exp(-16.*d);
       gl_FragColor=vec4(vec3(.34,.99,.87)+.48*flare,(rim+flare+veil)*(1.-smoothstep(.81,.99,r)));
     }`
 });
 portal.forceSinglePass=true;
 const trees=[];
 const colliders=id?[]:home.colliders;
 let seed=126+id;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const floorAt=id===0?home.floorAt:(x,z)=>id===4&&Math.abs(x)<5.3&&z<14&&z>=-30?Math.min(4.8,(14-z)*.4):0;
 function block(x,z,w,d,height=12){
   const c={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,height};
   colliders.push(c);return c;
 }
 function put(shape,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const key=shape+':'+mat;
   if(!batches.has(key))batches.set(key,[]);
   tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
   batches.get(key).push(tmp.matrix.clone());
 }
 const box=(...a)=>put('block',...a),post=(...a)=>put('column',...a);
 function wall(x,z,w,d,h=4,mat='slate'){
   block(x,z,w,d,h);box(mat,x,h/2,z,w,h,d);
   box('stone',x,h-.09,z,w+.14,.2,d+.14);
   box('iron',x,.23,z,w+.16,.46,d+.16);
 }
 function arch(x,z,width,y=0){
   const r=width/2;
   for(const s of [-1,1]){
     const px=x+s*r;block(px,z,.62,.76,y+4);
     post('stone',px,y+1.65,z,.6,3.3,.6);
     for(const dy of [.18,.48,3.07,3.33])box('ivory',px,y+dy,z,.84,.21,.87);
   }
   for(let i=0;i<17;i++){
     const a=PI*(i+.5)/17;box(i===8?'brass':'stone',x+r*cos(a),y+3.38+r*sin(a),z,.55,r*PI/17+.01,.73,0,0,a);
   }
   over.push({minX:x-r,maxX:x+r,minZ:z-.42,maxZ:z+.42,bottom:y+3.35,height:y+3.7+r});
 }
 function item(type,x,z,value=0){
   const y=floorAt(x,z),root=new T.Group();root.position.set(x,y,z);group.add(root);
   const key=id+'-'+type+'-'+x+'-'+z;
   const a={key,type,x,z,y,value,root};items.push(a);
   function part(shape,mat,u,v,q,w,h,d){
     const m=new T.Mesh(shapes[shape],mats[mat]);m.position.set(u,v,q);m.scale.set(w,h,d);root.add(m);return m;
   }
   if(type==='gate'){
     arch(x,z,3.6,y);const l=label(names[value]);l.position.y=3.35;root.add(l);
     part('ring','brass',0,1.55,0,2.77,2.77,2.77);
     const veil=new T.Mesh(new T.PlaneGeometry(3.25,3.25),portal);
     veil.position.y=1.55;root.add(veil);
     const seal=new T.Mesh(new T.PlaneGeometry(3.68,3.68),portal);
     seal.position.y=.06;seal.rotation.x=-PI/2;root.add(seal);
     for(const s of [-1,1])part('leaf','mint',s*1.79,2,.42,.27,.56,.28);
   }else if(type==='door'||type==='secret'){
     a.block=block(x,z,3,.32,4);
     part('block',type==='door'?'oak':'stone',0,1.68,0,3,3.36,.31);
     for(const u of [-1.24,0,1.24])part('block','iron',u,1.65,.18,.13,3.3,.12);
     for(const v of [.4,2.9])part('block','brass',0,v,.18,3,.16,.09);
     part('ring',type==='door'?'amber':'violet',0,1.6,.27,.81,.81,.81);
   }else if(type==='brazier'){
     part('column','stone',0,.52,0,.58,1.04,.58);
     part('column','brass',0,1.13,0,.9,.25,.9);
     a.flame=part('leaf','violet',0,1.63,0,.45,.89,.45);
     part('ring','violet',0,.08,0,2.1,2.1,2.1).rotation.x=PI/2;
   }else if(type==='chest'||type==='seal'||type==='vault'){
     a.block=block(x,z,1.45,.92,y+1.12);
     part('block','oak',0,.46,0,1.44,.84,.9);
     part('column','wine',0,.85,0,.84,1.45,.84).rotation.z=PI/2;
     for(const u of [-.57,.57])part('block','brass',u,.62,0,.13,1.14,.97);
     part('block','amber',0,.74,.5,.23,.29,.1);
     a.flame=part('leaf','amber',0,1.8,0,.34,.53,.34);
     if(type!=='chest')part('ring','amber',0,1.8,0,.95,.95,.95);
   }else if(type==='crate'||type==='barrel'){
     const shape=type==='crate'?'block':'column';a.block=block(x,z,1.05,1.05,y+1.16);
     part(shape,'oak',0,.56,0,1.06,1.12,1.06);
     for(const v of [.12,.98])part(shape,'iron',0,v,0,1.11,.12,1.11);
     if(type==='crate'){
       for(const s of [-1,1]){
         part('block','linen',0,.54,.55,.076,1.26,.044).rotation.z=s*.78;
         for(const k of [-1,1])part('block','iron',s*.49,.56,k*.49,.085,1.16,.085);
       }
       for(let i=-2;i<=2;i++)part('block',i%2?'oak':'brass',i*.19,.56,.534,.18,.81,.008);
     }else{
       for(let i=0;i<12;i++)part('block','iron',.53*cos(i*PI/6),.55,.53*sin(i*PI/6),.021,.89,.021);
     }
     // Keep each breakable's fittings together when it disappears.
     for(const geometry of [shapes.block,shapes.column]){
       const pieces=root.children.filter(m=>m.geometry===geometry);
       if(pieces.length<2)continue;
       const batch=new T.InstancedMesh(geometry,hardware,pieces.length);
       pieces.forEach((piece,i)=>{
         piece.updateMatrix();
         batch.setMatrixAt(i,piece.matrix);
         batch.setColorAt(i,piece.material.color);
         root.remove(piece);
       });
       root.add(batch);
     }
   }else{
     a.flame=part(type==='potion'?'orb':'column',type==='potion'?'rose':'amber',0,.83,0,.43,type==='potion'?.52:.09,.43);
     if(type==='potion')part('column','ivory',0,1.11,0,.22,.18,.22);
     else a.flame.rotation.x=PI/2;
   }
   return a;
 }
 function lamp(x,z,y=0){
   post('iron',x,y+1.32,z,.14,2.64,.14);
   for(const h of [2.43,3.06])post('brass',x,y+h,z,.53,.1,.53);
   for(const s of [-1,1])box('iron',x+.17*s,y+2.74,z+.1,.046,.58,.05);
   post('brass',x,y+.25,z,.39,.5,.39);
   post('amber',x,y+2.75,z,.39,.61,.39);
   put('peak','ink',x,y+3.27,z,.73,.53,.73);
 }
 function banner(x,z,y,mat){
   const g=new T.PlaneGeometry(1.46,3.3,5,9),m=new T.Mesh(g,mats[mat]);m.position.set(x,y,z);group.add(m);
   wind.push({m,base:g.attributes.position.array.slice()});
   box('brass',x,y+1.66,z,1.8,.09,.1);
 }
 if(!id){
   item('gate',-5.35,15.6,1);item('gate',5.35,16.7,4);
   item('vault',-16.55,25.6);item('chest',14.8,17);item('crate',6,19);item('barrel',7.3,19);
   // A recessed chapel around the original gate.
   for(const s of [-1,1]){
     wall(6.8*s,-32,1,7.5,7);
     for(const z of [-29,-32,-35]){post('stone',5.7*s,3,z,.72,6,.72);post('brass',5.7*s,5.7,z,1,.3,1)}
   }
   arch(0,-29,8);
 }else{
   item('gate',0,29,id-1);if(id!==4)item('gate',id===3?12:0,-32,(id+1)%5);
   item('potion',-2,11);item('chest',-14.9,18);item('barrel',6,19);item('crate',7.3,19);
   for(let j=0;j<5;j++)item('coin',2,17-j*8);
   for(const side of [-1,1]){
     for(let j=0;j<12;j++){
       const z=31-j*6,h=id===3?8:7+rand()*13;
       const x=side*22;
       if(id!==2){
         box('slate',x,h/2,z,4,h,6);
         for(let f=2;f<h;f+=3.15)for(const u of [-1.37,1.37]){
           box('ink',side*19.98,f,z+u,.16,2,1.22);
           box(rand()<.38?'amber':'iron',side*19.86,f,z+u,.09,1.69,.84);
           box('stone',side*19.8,f,z+u,.11,1.72,.1);
         }
         put('peak','ink',x,h+2,z,6,4,7);
         box('stone',side*19.94,h*.5,z-3,.63,h,.68);
       }
     }
     for(const z of [-35.9,33])for(let j=0;j<5;j++){
       const x=side*(5+j*3.75),h=7+rand()*7;
       box('slate',x,h/2,z,3.8,h,2);put('peak','ink',x,h+2.4,z,4,5,3.4);
       for(let k=0;k<3;k++)box('amber',x,1.7+k*2.4,z+(z<0?1:-1),.44,1.53,.16);
     }
     for(const z of [20,6,-9,-24])lamp(side*7.2,z);
   }
 }
 if(id===1){
   for(const side of [-1,1])for(const z of [12,1,-11]){
     const x=side*10;
     wall(x,z-2.4,7,.4,4,'oak');wall(x+side*3.35,z,.35,5,4);
     for(const s of [-1,1])post('oak',x+s*3.2,1.68,z+2.25,.21,3.36,.21);
     for(let j=0;j<12;j++){
       const u=x-3.3+j*.6,mat=j%2?'wine':'linen';
       box(mat,u,3.8,z,.61,.14,5.94,.25);
       put('orb',mat,u,3.02,z+2.77,.61,.79,.18);
     }
     wall(x+side*.66,z+1.07,4.1,.86,1,'oak');
     for(let k=0;k<60;k++)put('orb',['wine','fern','linen'][k%3],x+side*.66+rand()*3.9-1.95,1.16+rand()*.18,z+.76+rand()*.6,.24,.24,.24);
     banner(x,z-2.11,2.14,'wine');
   }
   for(const s of [-1,1]){
     wall(-10+s*3.2,-21,3.4,.42,5);wall(-10+s*4.75,-25,.42,8,5);
     wall(-10,-29,10,.4,5);banner(-10+s*3,-20.69,3,'wine');
   }
   box('oak',-10,5,-25,10.2,.36,9);over.push({minX:-15,maxX:-5,minZ:-30,maxZ:-20,bottom:4.7,height:5.3});
   arch(-10,-21,3.55);item('door',-10,-21);item('seal',-10,-26);
   for(const x of [8,13]){
     wall(x,-18,2.35,4,1.56,'oak');box('wine',x,2.65,-18,2.55,.28,4.3);
     for(const s of [-1,1])for(const z of [-19.25,-16.75]){
       post('brass',x+s,2,z,.14,1.4,.14);
       put('ring','ink',x+1.24*s,.69,z,1.46,1.46,1.46,0,PI/2);
     }
   }
 }
 if(id===2){
   for(const side of [-1,1]){
     for(let j=0;j<20;j++){
       const x=side*(j%3?18+rand()*4:8+rand()*9),z=30-j*3.3,h=3+rand()*4;
       trees.push([x,h,z]);post('oak',x,h*.5,z,.54,h,.54);
       if(Math.abs(x)<19.6)block(x,z,.52,.52,h);
       for(let k=0;k<5;k++){
         const a=k*tau/5;
         post('oak',x+cos(a)*.74,h-.72,z+sin(a)*.74,.18,2.77,.18);
         put('column','oak',x+cos(a)*.7,h-1.34,z+sin(a)*.7,.23,2.4,.23,sin(a)*.84,0,-cos(a)*.84);
       }
       for(let k=0;k<13;k++){
         const a=k*2.4;
         put('leaf',k%4===0?'rose':k%2?'pine':'fern',x+cos(a)*1.95,h+rand()*2,z+sin(a)*1.96,3.6,2.65,3.3);
       }
     }
     for(const z of [6,-12]){
       put('column','water',side*10,.024,z,10,.05,12);
       for(let k=0;k<42;k++){
         const a=k*tau/42;
         put('leaf','stone',10*side+5*cos(a),.17,z+6*sin(a),.96,.62,1.1);
         post('pine',10*side+rand()*7-3.5,.09,z+rand()*7-3.5,.69,.05,.69);
       }
     }
     for(let j=0;j<460;j++){
       const x=side*(3.8+rand()*14),z=rand()*57-29,h=.15+rand()*.6;
       if((x-side*10)**2+Math.min((z-6)**2,(z+12)**2)<32)continue;
       put('leaf','fern',x,h/2,z,.125,h,.19,0,0,.56*sin(j));
       put('leaf','pine',x+.065,h*.39,z,.17,h*.85,.14,0,0,-.64*cos(j));
       if(j%3===0){
         for(let q=0;q<5;q++)put('leaf',j%2?'mint':'violet',x+.083*cos(q*1.257),h,z+.083*sin(q*1.257),.115,.112,.12);
         put('leaf','star',x,h+.042,z,.114,.126,.11);
       }
     }
     for(let i=0;i<5;i++)put('peak','pine',side*(6+i*4),5,-34,6,15,6);
   }
   for(const z of [16,-4,-22])arch(0,z,7);
   put('ring','star',0,5.1,-25,5,5,5);put('orb','mint',0,5,-25,1.6,1.6,1.6);
   item('seal',0,-25);item('potion',-4,-9);item('potion',4,-16);
 }
 if(id===3){
   box('ink',0,8,0,42,1,76);
   for(const side of [-1,1]){
     for(let i=0;i<9;i++){
       const z=23-6*i,x=side*11;
       arch(side*6,z,6);
       wall(x,z,2.5,3.7,1.25);
       box('ivory',x,1.52,z,2.18,.36,3.18);
       box('iron',x,1.77,z,.19,.16,2.6);box('iron',x,1.77,z-.6,1.44,.16,.21);
       for(let k=0;k<10;k++){
         const u=x+rand()*1.7-.85,v=z+rand()-.55,h=.14+.46*rand();
         post('ivory',u,1.76+h/2,v,.103,h,.103);put('leaf','amber',u,1.83+h,v,.09,.18,.09);
       }
     }
     for(const z of [-16,2,14])wall(16*side,z,6,1,7);
     wall(side*4.5,-19,6,.5,7);wall(side*7.5,-24,.4,10,7);
   }
   wall(0,-29,15,.49,7);item('secret',0,-19);item('seal',0,-25);
   for(const [x,z] of [[-5,13],[5,1],[-5,-10]])item('brazier',x,z);
   for(const z of [17,5,-7,-19])arch(0,z,5.5);
 }
 if(id===4){
   // Two rooftop landings linked by a suspended wooden span.
   for(let i=0;i<24;i++){
     const h=.2*(i+1);box('stone',0,h/2,13.75-i*.5,10.4,h,.5);
     box('ivory',0,h,13.97-i*.5,10.36,.042,.08);
   }
   for(const z of [-3,-23]){
     box('slate',0,2.38,z,10.6,4.76,z===-3?10:14);
     box('stone',0,4.7,z,10.58,.2,z===-3?10:14);
     const depth=z===-3?10:14;
     for(let row=0;row<depth;row++)for(let col=0;col<7;col++)
       box((row+col)%5?'slate':'iron',(col-3)*1.49,4.795,z-depth/2+row+.5,1.46,.022,.973);
     for(const s of [-1,1])box('brass',s*4.85,4.812,z,.089,.016,depth);
   }
   for(let j=0;j<22;j++)box('oak',0,4.63,-8.18-j*.364,10.6,.34,.35);
   for(const s of [-1,1]){
     block(s*5.3,-8,.23,44,5.95);
     for(let j=0;j<45;j++){
       const z=14-j,y=floorAt(5,z);
       post('iron',s*5.16,y+.55,z,.15,1.1,.15);
       put('orb','brass',s*5.16,y+1.14,z,.22,.22,.22);
       if(j<44)box('brass',s*5.16,y+1.03+(z>2?.2:0),z-.5,.115,.12,1.11,z>2?.38:0);
     }
     for(const z of [-6,-17]){
       box('iron',s*5.17,7.14,z,.4,4.68,.4);banner(s*5.2,z,8,'wine');
     }
     for(let j=0;j<18;j++){
       const z=-6.2-j*.61;
       const top=9.32-2.25*sin(PI*j/17);
       box('iron',s*5.18,top,z,.15,.15,.85,-.60*cos(PI*j/17));
       post('brass',s*5.18,(top+5.8)/2,z,.056,top-5.8,.056);
     }
     for(const z of [6,-7,-23]){
       wall(s*13,z,6,7,8);put('peak','slate',s*13,11,z,10.4,7,10.4);
       for(const v of [-1,1])box('amber',s*13+v,6,z+3.51,.6,2,.04);
     }
   }
   block(0,-30,10.6,.3,5.7);box('iron',0,5.2,-30,10.6,.8,.3);
   wall(0,-34,10,3,16);
   put('column','linen',0,11,-32.35,7,.24,7,PI/2);
   put('ring','brass',0,11,-32.1,7.4,7.4,7.4);
   for(let i=0;i<12;i++)box('ink',2.87*sin(i*PI/6),11+2.87*cos(i*PI/6),-32.17,.18,.66,.12,0,0,-i*PI/6);
   for(let j=0;j<60;j++){
     const a=j*PI/30;
     box('brass',3.34*sin(a),11+3.34*cos(a),-32.1,.07,.19,.08,0,0,-a);
   }
   put('ring','ink',0,11,-32.15,5,5,5);put('orb','brass',0,11,-31.8,.46,.46,.28);
   box('ink',.83,11.8,-32,.24,2.52,.14,0,0,-.81);box('ink',-.86,11.42,-32,.19,2,.13,0,0,1.1);
   put('peak','slate',0,20,-34,13,9,12);
   item('seal',0,-24);
   item('gate',3,-26,0);
 }
 for(const [key,transforms] of batches){
   const [shape,mat]=key.split(':'),m=new T.InstancedMesh(shapes[shape],mats[mat],transforms.length);
   transforms.forEach((t,i)=>m.setMatrixAt(i,t));m.castShadow=m.receiveShadow=!mats[mat].isMeshBasicMaterial;
   if(['stone','ivory','slate'].includes(mat)){
     m.material=m.material.clone();m.material.map=home.stoneMap;
     m.material.onBeforeCompile=shader=>{
       shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
         vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
         vec3 axis=abs(mat3(instanceMatrix)*normal);
         vMapUv=.31*(axis.y>max(axis.x,axis.z)?wp.xz:axis.x>axis.z?wp.zy:wp.xy);`);
     };
   }
   if(mat==='fern'||mat==='rose'){
     const material=m.material=m.material.clone();
     material.onBeforeCompile=shader=>{
       shader.uniforms.breeze=clock;
       shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.072*sin(breeze*1.5+instanceMatrix[3].z)*(.6+position.y);');
     };
   }
   group.add(m);
 }

 const lights=ornament(group,id,items,trees);
 if(id){
   for(const side of [-1,1])for(const z of [20,6,-9,-24]){
     const x=side*7.2;
     lights.push([x,2.75,z,4.1,0xff9d46],[x,.054,z,7,0xff8b38,true]);
   }
 }else{
   for(const {x,y,z} of home.lamps)
     lights.push([x,y,z,3.7,0xffa14f],[x,floorAt(x,z)+.032,z,6.3,0xff8736,true]);
 }
 scatter(group,lights,clock);

 function update(time){
   clock.value=time;
   for(const {m,base} of wind){
     const pos=m.geometry.attributes.position;
     for(let i=0;i<pos.count;i++)pos.setZ(i,.24*(1.65-base[i*3+1])*sin(time*2+base[i*3]*4+base[i*3+1]));
     pos.needsUpdate=true;
   }
   for(const a of items)if(a.flame&&a.root.visible)a.flame.rotation.y=time*1.8;
 }
 const cameraBlocks=id?[...colliders,...over]:[...new Set([...home.cameraBlocks,...colliders,...over])];
 return {group,items,colliders,cameraBlocks,floorAt,update};
}
