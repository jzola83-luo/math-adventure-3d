import * as T from 'three';

// Paint once. All bursts share the same two transparent textures.
function paint(draw){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const c=canvas.getContext('2d');
 c.translate(256,256);draw(c);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 return map;
}
function seal(c){
 const edge=c.createRadialGradient(0,0,0,0,0,256);
 for(const [at,opacity] of [[0,.36],[.5,.03],[.79,.14],[.9,.48],[.94,.85],[1,0]])
   edge.addColorStop(at,'rgba(255,255,255,'+opacity+')');
 c.fillStyle=edge;c.fillRect(-256,-256,512,512);
 c.strokeStyle=c.fillStyle='white';c.shadowColor='white';c.shadowBlur=6;
 for(const radius of [178,211,240]){
   c.lineWidth=radius===240?4:2;
   c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
 }
 for(let j=0;j<48;j++){
   c.rotate(Math.PI/24);
   if(j%4){c.fillRect(-1,216,2,12);continue}
   c.beginPath();c.moveTo(0,142);c.lineTo(-10,208);c.lineTo(0,235);c.lineTo(10,208);c.closePath();c.fill();
 }
}
function flare(c){
 const halo=c.createRadialGradient(0,0,0,0,0,256);
 for(const [at,alpha] of [[0,1],[.1,1],[.24,.68],[.52,.24],[1,0]])
   halo.addColorStop(at,'rgba(255,255,255,'+alpha+')');
 c.fillStyle=halo;c.fillRect(-256,-256,512,512);
 c.fillStyle='white';
 for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);c.beginPath();c.moveTo(-13,0);c.lineTo(0,i%2?242:120);c.lineTo(13,0);c.fill();
 }
}
export function createImpacts(scene){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const stamp=paint(seal),flash=paint(flare),plane=new T.PlaneGeometry(2,2);
 const common={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
 const pool=[],scratch=new T.Object3D(),direction=new T.Vector3(),up=new T.Vector3(0,1,0);
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(common),240);
 sparks.frustumCulled=false;sparks.count=0;scene.add(sparks);
 const tint=new T.Color();
 function make(){
   const root=new T.Group();
   const wave=new T.Mesh(plane,new T.MeshBasicMaterial({...common,map:stamp,side:T.DoubleSide}));
   wave.rotation.x=-Math.PI/2;
   const light=new T.Sprite(new T.SpriteMaterial({...common,map:flash}));
   root.add(wave,light);scene.add(root);
   const w={root,wave,light};pool.push(w);return w;
 }
 function impact(b){
   const w=pool.find(w=>!w.root.visible)??(pool.length<12?make():pool.reduce((a,b)=>a.age>b.age?a:b));
   w.age=0;w.r=b.r;w.royal=b.kind==='royal';w.small=b.secondary&&!w.royal;
   w.phase=Math.random()*Math.PI*2;
   w.root.visible=true;w.root.position.set(b.x,b.y+.065,b.z);
   w.wave.material.color.setHex(w.royal?0xffbd47:0x29ffaf);
   w.light.material.color.setHex(w.royal?0xffdf83:0x72ffd1);
   w.light.position.y=w.small?.35:.62;
 }
 function update(dt){
   let n=0;
   for(const w of pool){
     if(!w.root.visible)continue;
     w.age+=dt;
     const t=w.age/(w.small?.58:.84);
     if(t>=1){w.root.visible=false;continue}
     const spread=1-(1-t)**4;
     w.wave.scale.setScalar(w.r*spread);
     w.wave.rotation.z=w.phase+t*.48;
     w.wave.material.opacity=(1-t*t)*(w.small?.58:.95);
     const fade=Math.max(0,1-t*1.85);
     w.light.visible=fade>0;
     w.light.scale.setScalar(w.r*(.58+spread)*(w.small?1:1.55));
     w.light.material.opacity=fade**2*(reduced?.38:w.small?.8:1.65);
     const count=reduced?5:w.small?10:20;
     for(let j=0;j<count;j++){
       const u=t*(1+(j%5)*.1);
       if(u>=1)continue;
       const a=j*2.399963+w.phase,x=Math.cos(a),z=Math.sin(a);
       const reach=w.r*(.56+.11*(j%5)),height=w.r*(.15+.12*(j%7));
       const d=reach*u*(2-u);
       scratch.position.set(x*d,4*height*u*(1-u),z*d).add(w.root.position);
       direction.set(x*reach*(2-2*u),4*height*(1-2*u),z*reach*(2-2*u)).normalize();
       scratch.quaternion.setFromUnitVectors(up,direction);
       const width=(1-u)*(w.small?.029:.047);
       scratch.scale.set(width,width*(3+9*(1-u)**3),width);scratch.updateMatrix();
       sparks.setMatrixAt(n,scratch.matrix);
       sparks.setColorAt(n++,tint.setHex(j%3===0?0xffdc79:w.royal?0xfff2bc:0x60ffbd).multiplyScalar(1.6-u));
     }
   }
   sparks.count=n;
   if(n){sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true}
 }
 function clear(){for(const w of pool)w.root.visible=false;sparks.count=0}
 return {impact,update,clear};
}
