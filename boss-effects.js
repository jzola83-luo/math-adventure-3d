import * as T from 'three';

const tones={merchant:0xbaff36,queen:0xff398c,collector:0x44ecff,oracle:0xc080ff,king:0xff922c};
const tau=Math.PI*2;
function texture(kind){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');g.translate(256,256);
 const color='#'+tones[kind]?.toString(16);
 if(kind==='light'){
   const fall=g.createRadialGradient(0,0,0,0,0,256);
   for(const [p,a] of [[0,1],[.15,.75],[.5,.21],[1,0]])fall.addColorStop(p,'rgba(255,255,255,'+a+')');
   g.fillStyle=fall;g.fillRect(-256,-256,512,512);
 }else{
   g.shadowColor=color;g.shadowBlur=9;g.lineJoin='round';
   function stroke(width,tint=color){g.strokeStyle=tint;g.lineWidth=width;g.stroke()}
   function circle(r,w,x=0,y=0,tint){g.beginPath();g.arc(x,y,r,0,tau);stroke(w,tint)}
   function line(points,w=5,tint){
     g.beginPath();for(const [x,y] of points)g.lineTo(x,y);stroke(w,tint);
   }
   function repeat(n,draw){g.save();for(let i=0;i<n;i++){draw(i);g.rotate(tau/n)}g.restore()}
   circle(242,6);circle(232,2,0,0,'white');circle(181,4);
   repeat(60,i=>line([[0,-228],[0,i%5?-216:-187]],i%5?3:7,i%5?color:'white'));
   if(kind==='oracle'){
     repeat(12,()=>line([[0,-169],[9,-150],[0,-131],[-9,-150],[0,-169]],4));
     line([[-17,25],[0,0],[48,-125],[8,-13],[82,37],[0,0]],7,'white');circle(18,5);
   }else if(kind==='queen'){
     repeat(8,()=>{
       g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-85,-63,-15,-100,0,-172);
       g.bezierCurveTo(13,-97,90,-56,0,0);stroke(6);
       line([[-24,-96],[0,-138],[24,-96]],3,'white');
     });circle(41,6,0,0,'white');
   }else if(kind==='merchant'){
     repeat(3,()=>{
       g.beginPath();g.arc(0,-87,74,-1.28,4.42);stroke(14);
       circle(28,5,0,-94,'white');circle(8,5,24,-131);
     });circle(22,5);
   }else if(kind==='collector'){
     line([[-55,102],[-94,89],[-86,42],[-121,9],[-113,-76],[-63,-122],[0,-138],[63,-122],[113,-76],[121,9],[86,42],[94,89],[55,102],[48,135],[-48,135],[-55,102]],7);
     for(const s of [-1,1])line([[18*s,7],[90*s,-22],[63*s,30],[28*s,29],[18*s,7]],7,'white');
     for(let x=-32;x<=32;x+=16)line([[x,96],[x,132]],5);
     line([[-16,74],[0,45],[16,74]],6);
   }else{
     line([[-105,53],[-135,-83],[-54,-18],[0,-138],[54,-18],[135,-83],[105,53],[-105,53]],9);
     line([[-93,78],[93,78]],7,'white');
     line([[0,-53],[22,0],[0,38],[-22,0],[0,-53]],6,'white');
   }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

export function bossEffects(scene){
 const plane=new T.PlaneGeometry(),light=texture('light'),maps=new Map();
 const transparent={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide};
 function layer(geo=plane){
   const m=new T.Mesh(geo,new T.MeshBasicMaterial(transparent));m.material.forceSinglePass=true;
   m.visible=false;scene.add(m);return m;
 }
 const seal=layer(),aura=layer(),shock=layer(new T.RingGeometry(.966,1,96)),flare=layer();
 aura.material.map=flare.material.map=light;
 const chips=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),512);
 chips.frustumCulled=false;chips.visible=false;scene.add(chips);
 const spark=new T.InstancedMesh(plane,new T.MeshBasicMaterial({...transparent,map:light}),192);
 spark.material.forceSinglePass=true;spark.frustumCulled=false;spark.visible=false;scene.add(spark);
 const o=new T.Object3D(),col=new T.Color(),at=new T.Vector3(),q=new T.Quaternion();
 const bolts=Object.fromEntries(Object.entries(tones).map(([k,color])=>[k,new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.55)})]));
 let hit=null;
 function stamp(mesh,x,y,z,a,b,c,color,rotation){
   if(mesh.count>=mesh.instanceMatrix.count)return;
   o.position.set(x,y,z);o.scale.set(a,b,c);o.quaternion.copy(rotation);o.updateMatrix();
   mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,col.setHex(color));
 }
 function projectile(b,time,cam,dt){
   const k=b.kind;if(!tones[k])return;
   const p=b.obj.position,d=b.dir,tint=tones[k];
   b.trailAge=Math.min(1,(b.trailAge||0)+dt*4);
   const glow=.43+.74*b.trailAge;
   stamp(spark,p.x,p.y,p.z,glow,glow,1,tint,cam.quaternion);
   for(let j=1;j<=10*b.trailAge;j++){
     const t=j/11,a=time*9+j*.72,r=.12*(1-t),l=t*(k==='collector'?1.65:1.12);
     const x=p.x-d.x*l+r*Math.cos(a),y=p.y-d.y*l+r*Math.sin(a),z=p.z-d.z*l;
     stamp(chips,x,y,z,r*.8,r*.8,k==='queen'?.23:.14,tint,b.obj.quaternion);
     if(j%3===1)stamp(spark,x,y,z,r*7,r*7,1,tint,cam.quaternion);
   }
 }
 function update(dt,time,cam,wards,shots){
   seal.visible=aura.visible=shock.visible=flare.visible=false;
   chips.count=spark.count=0;
   const w=wards.find(f=>f.hp&&f.wind>0&&tones[f.kind]);
   if(w){
     const k=w.kind,tint=tones[k],area=w.area>.8,t=w.target;
     const power=1-Math.min(1,w.wind/1.15);
     w.core.getWorldPosition(at);
     if(!maps.has(k))maps.set(k,texture(k));
     seal.material.map=maps.get(k);seal.visible=aura.visible=true;
     seal.material.opacity=.53+.45*power;
     seal.rotation.set(area?-Math.PI/2:0,area?0:w.body.rotation.y,k==='oracle'?-1.6*time:k==='king'||k==='collector'?.1*Math.sin(3*time):.55*time);
     if(area)seal.position.set(t.x,t.y+.081,t.z);
     else seal.position.copy(at).addScaledVector(o.position.subVectors(t,at).normalize(),.62);
     seal.scale.setScalar(area?w.area*2:1.28+power*1.22);
     aura.position.copy(at);aura.quaternion.copy(cam.quaternion);aura.scale.setScalar(2.6+power);
     aura.material.color.setHex(tint);aura.material.opacity=.33+.33*power;
     for(let i=0;i<26;i++){
       const a=i*2.4+time*3,f=(i/26+time*1.3)%1,r=(1-f)*(1.52-power*.59);
       stamp(chips,at.x+r*Math.cos(a),at.y+(f-.5)*2,at.z+r*Math.sin(a),.027,.075,.027,tint,q.identity());
     }
   }
   if(hit){
     const {p,k,r}=hit,t=Math.min(1,hit.age/.67),f=1-t,tint=tones[k];
     shock.visible=flare.visible=true;
     shock.rotation.x=-Math.PI/2;shock.position.set(p.x,p.y+.095,p.z);
     shock.scale.setScalar(r*(1-f**4));shock.material.color.setHex(tint);shock.material.opacity=f;
     flare.position.set(p.x,p.y+.35,p.z);flare.quaternion.copy(cam.quaternion);
     flare.material.color.setHex(tint);flare.material.opacity=f**4;flare.scale.setScalar(r*2.6);
     for(let i=0;i<52;i++){
       const a=tau*i/52,s=Math.sin(a),c=Math.cos(a),h=.55+.45*Math.sin(31*i);
       const rise=Math.sin(Math.PI*Math.sqrt(t)),edge=i%2===0;
       let radius=r*(.45+h*.51)*(1-f**3),y=rise*(.6+h*1.7),size=.065*f,len=size,tilt=a+t*4;
       if(edge&&k!=='merchant'){
         radius=r*(.87-.08*Math.cos(a*5));
         len=rise*(k==='oracle'?.32:k==='king'?1.16:.88)*(.5+h);
         y=len*.72;size=rise*(k==='oracle'?.036:.12);tilt=k==='queen'?-.55:k==='oracle'?0:.16;
       }
       q.setFromAxisAngle(o.position.set(c,0,-s),tilt);
       stamp(chips,p.x+s*radius,p.y+y,p.z+c*radius,size,len,size,i%5?tint:0xfffbe4,q);
       if(!edge)stamp(spark,p.x+s*radius,p.y+y,p.z+c*radius,f*.73,f*.73,1,tint,cam.quaternion);
     }
     hit.age+=dt;if(t===1)hit=null;
   }
   for(const b of shots)projectile(b,time,cam,dt);
   for(const pool of [chips,spark]){
     pool.visible=pool.count>0;
     if(pool.visible)pool.instanceMatrix.needsUpdate=pool.instanceColor.needsUpdate=true;
   }
 }
 return {bolts,update,impact(p,r,k){hit={p:p.clone(),r,k,age:0}},clear(){
   hit=null;for(const m of [chips,spark,seal,aura,shock,flare])m.visible=false;
 }};
}
