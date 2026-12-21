import * as T from 'three';
import {cover,X,Z} from './rules.js';

function rose(glass){
 const tile=document.createElement('canvas');tile.width=tile.height=768;
 const c=tile.getContext('2d'),tau=2*Math.PI;
 c.translate(384,384);c.strokeStyle=glass?'#241f33':'#efbe78';c.lineWidth=glass?9:3;
 function ring(r,fill){
   c.beginPath();c.arc(0,0,r,0,tau);
   if(fill){c.fillStyle=fill;c.fill()}
   c.stroke();
 }
 ring(375,glass?'#e99a73':null);ring(361,glass?'#47314f':null);ring(322,glass?'#88c6dd':null);
 for(let i=0;i<16;i++){
   c.rotate(tau/16);
   c.beginPath();c.moveTo(0,346);c.lineTo(54,244);c.lineTo(0,49);c.lineTo(-54,244);c.closePath();
   if(glass){c.fillStyle=i%2?'#da4569':'#f29978';c.fill()}
   c.stroke();
   c.beginPath();c.ellipse(0,229,24,63,0,0,tau);
   if(glass){c.fillStyle='#ffe9a9';c.fill()}c.stroke();
   c.save();c.translate(0,344);ring(8,glass?'#ffd8a5':null);c.restore();
 }
 ring(157,glass?'#803859':null);
 for(let i=0;i<8;i++){
   c.rotate(tau/8);
   c.beginPath();c.ellipse(0,86,30,58,0,0,tau);
   if(glass){c.fillStyle='#ffbb74';c.fill()}c.stroke();
 }
 ring(50,glass?'#ffedbb':null);
 const texture=new T.CanvasTexture(tile);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}

export function buildCourt(scene,world){
 world.square.visible=false;world.relics.forEach(r=>r.visible=false);
 world.colliders=cover;world.cameraBlocks=[...cover,
   {minX:-20,maxX:-X,minZ:-20,maxZ:20},{minX:X,maxX:20,minZ:-20,maxZ:20},
   {minZ:-20,maxZ:-Z,minX:-20,maxX:20},{minZ:Z,maxZ:20,minX:-20,maxX:20}];world.floorAt=()=>0;
 world.lightCourt();
 scene.fog.color.setHex(0xffebd7);scene.fog.density=.018;scene.background.setHex(0x9fd6ff);
 world.ground.material.color.setRGB(1.75,1.53,1.47);
 world.ground.material.roughness=.64;
 const batches=new Map(),obj=new T.Object3D(),wall=new T.Object3D();
 const arch=new T.BoxGeometry(),tower=new T.CylinderGeometry(.5,.5,1,8),peak=new T.ConeGeometry(.5,1,8);
 const stone=0xb4a5a2,light=0xf2d9ad,gold=0xca8c3d,dark=0x405174,amber=0xffce79,roseRed=0xdb5164;
 function put(geo,color,x,y,z,w,h,d,rz=0){
   const key=geo.id+'-'+color;
   if(!batches.has(key))batches.set(key,{geo,color,matrices:[]});
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,rz);obj.updateMatrix();
   batches.get(key).matrices.push(obj.matrix.clone().premultiply(wall.matrix));
 }
 const box=(...args)=>put(arch,...args);
 const disc=new T.MeshBasicMaterial({map:rose(true),transparent:true,depthWrite:false});
 for(let side=0;side<4;side++){
   const half=side%2?Z:X,depth=side%2?X:Z;
   wall.rotation.y=side*Math.PI/2;wall.position.set(0,0,-depth).applyAxisAngle(new T.Vector3(0,1,0),wall.rotation.y);wall.updateMatrix();
   box(gold,0,.02,0,half*2,.04,.09);
   box(amber,0,.027,.17,half*2,.025,.023);
   box(0x495671,0,.55,-.65,half*2+2,1.1,1.25);
   box(light,0,1.13,-.65,half*2+2,.15,1.32);
   const span=half*2/5;
   for(let i=0;i<=5;i++){
     const x=-half+i*span;
     const h=i===2||i===3?10:7.5;
     box(stone,x,h/2,-.73,1,h,1.4);
     box(light,x,h/2,-.21,.44,h,.39);
     for(const y of [1.6,4.5,h])box(gold,x,y,-.73,1.12,.17,1.54);
     put(peak,dark,x,h+1.8,-.73,1.44,3.6,1.44);
     box(amber,x,2.7,-.015,.09,1.5,.035);
     if(i===5)break;
     const mid=x+span/2;
     // Recessed lancets and paired ribs around the rose windows.
     box(dark,mid,4.5,-1.37,span,7.4,.4);
     for(const s of [-1,1]){
       box(light,mid+s*span*.21,5.72,-.37,.27,Math.hypot(span*.45,2.7),.55,s*.63);
       box(gold,mid+s*span*.21,5.56,-.28,.08,Math.hypot(span*.45,2.7),.47,s*.63);
     }
     if(i===2){
       const pane=new T.Mesh(new T.PlaneGeometry(span*.81,span*.81),disc);
       pane.position.set(mid,3.55,-.53).applyMatrix4(wall.matrix);pane.rotation.y=wall.rotation.y;scene.add(pane);
     }else{
       for(let k=-1;k<=1;k++){
         const h=2.9-.77*Math.abs(k);
         box(k?roseRed:amber,mid+k*.58,1.57+h/2,-.96,.35,h,.2);
         put(peak,k?roseRed:amber,mid+k*.58,1.94+h,-.96,.41,.75,.45);
       }
     }
   }
   for(let i=-6;i<=6;i++){
     const x=i*3.8,y=8+4*Math.sin(i*21+side)**2+Math.cos(i*3)*2;
     box(stone,x,y/2,-7,3.1,y,3.1);put(peak,dark,x,y+3,-7,3.6,6,3.6);
     box(amber,x,y-1,-5.4,.15,1,.1);
   }
 }
 wall.matrix.identity();
 for(const c of cover){
   const x=(c.minX+c.maxX)/2,z=(c.minZ+c.maxZ)/2;
   box(stone,x,2.16,z,1.53,4.32,1.53);
   for(const sign of [-1,1]){
     // Recessed enamel panels, brass lozenges and a bevelled plinth.
     box(dark,x,2.16,z+sign*.77,.96,2.72,.024);
     box(dark,x+sign*.77,2.16,z,.024,2.72,.96);
     for(const offset of [-1,1]){
       box(gold,x+offset*.36,2.16,z+sign*.79,.036,2.36,.04);
       box(gold,x+sign*.79,2.16,z+offset*.36,.04,2.36,.036);
     }
     for(const [size,color,q] of [[.54,gold,.8],[.43,stone,.815],[.2,amber,.835]]){
       box(color,x,2.18,z+sign*q,size,size,.025,Math.PI/4);
       box(color,x+sign*q,2.18,z,.025,size,size);
     }
     for(const y of [1.36,2.98]){
       box(gold,x,y,z+sign*.8,.045,.67,.036);
       box(gold,x+sign*.8,y,z,.036,.67,.045);
     }
   }
   for(const y of [.15,.58,3.8,4.22]){
     box(light,x,y,z,1.76,.26,1.76);
     box(gold,x,y+.14,z,1.76,.05,1.76);
   }
   for(const a of [-1,1])for(const b of [-1,1]){
     put(tower,dark,x+a*.73,2.15,z+b*.73,.22,3.12,.22);
     box(amber,x+a*.54,2.18,z+b*.77,.036,2.56,.04);
     box(amber,x+a*.77,2.18,z+b*.54,.04,2.56,.036);
   }
 }
 for(const {geo,color,matrices} of batches.values()){
   const luminous=color===amber||color===roseRed;
   const mesh=new T.InstancedMesh(geo,luminous?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.74}),matrices.length);
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=!luminous;mesh.receiveShadow=true;scene.add(mesh);
 }
 const tile=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map:rose(false),transparent:true,opacity:.62,depthWrite:false}));
 tile.rotation.x=-Math.PI/2;tile.position.y=.022;scene.add(tile);
 const border=new T.Group();
 const line=new T.Mesh(new T.RingGeometry(.98,1,128),new T.MeshBasicMaterial({color:0xff4f6e,side:T.DoubleSide}));
 line.rotation.x=-Math.PI/2;line.position.y=.04;
 const veil=new T.Mesh(new T.CylinderGeometry(1,1,.9,128,1,true),new T.MeshBasicMaterial({color:0xff3458,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}));
 veil.position.y=.45;border.add(line,veil);scene.add(border);border.visible=false;
 // A high-contrast, constant-size diamond stays legible against the rose window.
 const icon=document.createElement('canvas');icon.width=icon.height=96;
 const pen=icon.getContext('2d');pen.translate(48,48);pen.rotate(Math.PI/4);
 for(const [size,color] of [[61,'#2a1022'],[51,'#fff2ce'],[42,'#ff2449'],[18,'#9b0c42']]){
   pen.fillStyle=color;pen.fillRect(-size/2,-size/2,size,size);
 }
 const badge=new T.CanvasTexture(icon);badge.colorSpace=T.SRGBColorSpace;
 const marker=new T.Sprite(new T.SpriteMaterial({map:badge,sizeAttenuation:false,depthWrite:false,toneMapped:false}));
 marker.scale.setScalar(.026);scene.add(marker);
 const halo=new T.Mesh(new T.RingGeometry(.57,.62,48),new T.MeshBasicMaterial({color:0xff425c,transparent:true,opacity:.92}));
 halo.rotation.x=-Math.PI/2;scene.add(halo);
 return {update(rival,radius,time){
   marker.position.copy(rival).y+=2.36+Math.sin(time*4)*.055;
   halo.position.copy(rival).y=.055;
   border.visible=radius!==null;if(border.visible)border.scale.set(radius,1,radius);
 }};
}
