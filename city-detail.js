import * as T from 'three';
const {PI,sin,cos}=Math;
const brass=0xc49452,iron=0x242335,stone=0x716977,ivory=0xc4b699,amber=0xffbb64;
const shapes={beam:new T.BoxGeometry(),spire:new T.ConeGeometry(.5,1,7),
  drum:new T.CylinderGeometry(.5,.5,1,8),gem:new T.OctahedronGeometry(.5)};
const enamel=new T.MeshStandardMaterial({roughness:.65,metalness:.2});
const lit=new T.MeshBasicMaterial({toneMapped:false});

// Cosmetic masonry and metalwork share geometry across districts. All new
// spans clear the traversable space and have no collision or server state.
export function ornament(group,id,items,trees){
 const batches=new Map(),obj=new T.Object3D(),lights=[];
 let seed=id+527;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function part(shape,color,x,y,z,w,h,d,roll=0,hot=false,tilt=0){
   const key=shape+Number(hot);
   if(!batches.has(key))batches.set(key,{shape,hot,list:[]});
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(tilt,0,roll);
   obj.updateMatrix();batches.get(key).list.push([obj.matrix.clone(),color]);
 }
 const beam=(...a)=>part('beam',...a),drum=(...a)=>part('drum',...a);
 const tip=(x,y,z,h=1)=>{part('spire',iron,x,y+h/2,z,h*.38,h,h*.38);part('gem',brass,x,y+h,z,.13,.32,.13)};
 function pin(x,y,z,r,c=amber){lights.push([x,y,z,r,c])}
 function cable(x1,y1,x2,y2,z,w=.05,col=iron){
   beam(col,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1)+.01,w,w,Math.atan2(y2-y1,x2-x1));
 }
 function pendant(x,y,z,drop,r,color){
   drum(iron,x,y+drop/2,z,.038,drop,.038);
   drum(color,x,y,z,r,r*1.45,r,0,true);
   for(const s of [-1,1]){
     drum(brass,x,y+s*r*.73,z,r*1.27,r*.19,r*1.27);
     beam(iron,x+s*r*.45,y,z+r*.22,r*.09,r*1.51,r*.09);
   }
   part('gem',brass,x,y-r,z,r*.39,r*.65,r*.39);
   pin(x,y,z,r*7,color);
 }
 // Bell-gate pilasters, twin needles, hammered gold edging and a star keystone.
 for(const {type,x,y,z} of items)if(type==='gate'){
   for(const s of [-1,1]){
     const u=x+s*1.8;
     for(const k of [-1,1])drum(iron,u+.19*k,y+1.7,z+.26,.12,3.15,.12);
     for(const h of [.31,.62,2.75,3.19,3.56])drum(brass,u,y+h,z,.88,.067,.88);
     drum(stone,u,y+3.97,z,.48,.86,.48);
     tip(u,y+4.37,z,1.39);
     tip(u+s*.29,y+3.58,z,.87);
     pin(u,y+2,z+.56,1.6,0x49edff);
     for(let j=0;j<11;j++){
       const a=j*PI/22,b=(j+1)*PI/22;
       for(const r of [1.56,2.07])cable(x+s*r*cos(a),y+3.38+r*sin(a),x+s*r*cos(b),y+3.38+r*sin(b),z+.38,.047,brass);
       if(j%2===0)part('gem',brass,x+s*1.8*cos(a),y+3.38+1.8*sin(a),z+.42,.155,.36,.16,s*(a-PI/2));
     }
   }
   tip(x,y+5.32,z,.92);
   part('gem',0x94ffed,x,y+5.18,z+.42,.27,.64,.27,0,true);
 }
 // Small chips and curling leaves accumulate beside the masonry, clear
 // of the immediate path and the circular attack indicators.
 for(const side of [-1,1])for(let j=0;j<22;j++){
   const z=30-j*3+rand()*1.5,x=side*(4+rand()*12);
   if(id===4&&Math.abs(x)<6)continue;
   for(let k=0;k<10;k++){
     const r=.04+rand()*.14;
     part('gem',id===2?(k%2?0xd18ca0:0x639565):k%3?0x7f6550:stone,x+rand()*1.8-.9,.039,z+rand()*1.26,r,.02+rand()*.065,r*1.74,.29*rand());
   }
 }
 if(id===0){
   // Buttresses extend from the cathedral towers to the flanking pinnacles.
   for(const side of [-1,1])for(let j=0;j<3;j++){
     const x=side*(5+j*4.45),h=18-j*2.45,z=-35.5;
     for(let k=0;k<10;k++){
       const r=k/10,q=r+.1;
       cable(x+side*4.45*r,h-4*r*r,x+side*4.45*q,h-4*q*q,z,.35,stone);
       if(k%2===1)beam(iron,x+side*4.45*r,h-2*r-2*r*r,z,.085,Math.max(.2,4*r*(1-r)),.12);
     }
     cable(x,h,x+side*4.45,h-4,z,.13,brass);
     beam(stone,x,h-3,z,.67,6.7,.73);tip(x,h+.3,z,2.6);
     for(const dx of [-.24,.24])beam(amber,x+dx,h-2,z+.38,.067,2.7,.075,0,true);
   }
   for(const side of [-1,1])for(const z of [21,10,-4,-18,-29]){
     const x=side*(z===21?4.2:7.2);
     for(const [y,w] of [[.055,.56],[.26,.37],[.63,.23],[1.97,.21]])drum(iron,x,y,z,w,.12,w);
     for(const k of [-1,1])cable(x,1.8,x+.28*k,2.32,z,.047,brass);
     tip(x,3.25,z,.33);
   }
   pin(0,12,-35.45,14,0xff946a);
 }
 if(id===1){
   for(const z of [14,3,-9]){
     const height=x=>4.82+.025*x*x;
     for(let k=-10;k<10;k++)cable(k,height(k),k+1,height(k+1),z,.046);
     for(let k=-6;k<=6;k++){
       const x=k*1.48,len=k%2?.46:.78;
       pendant(x,height(x)-len,z,len,k%2?.21:.33,k%3?0xffb34f:0xff6332);
     }
     for(const s of [-1,1]){
       drum(iron,s*9.85,5.34,z,.1,4.1,.1);
tip(s*9.85,7.36,z,.54);
     }
   }
 }
 if(id===2){
   // Drooping wisteria, with blossoms clustered along each hanging stem.
   for(const [x,h,z] of trees)for(let j=0;j<13;j++){
     const a=2.4*j,l=.85+rand()*2.2,u=x+3.01*cos(a),v=z+3.01*sin(a);
     for(let k=0;k<7;k++){
       const t=k/7,r=.43*(1-t*.83);
       part('gem',j%3?0x417a65:0xdc769e,u+.09*sin(k*2),h+.67-l*t,v,r,.62,r,.4*sin(k));
     }
     if(j%4===0)part('gem',0x80ffcc,u,h+.62-l,v,.075,.18,.075,0,true);
   }
   for(const z of [16,-4,-22])for(let j=0;j<=32;j++){
     const a=j*PI/32,x=3.5*cos(a),y=3.38+3.5*sin(a);
     for(let k=0;k<4;k++)part('gem',k===0?0xff90b3:k===1?0xb44f89:0x287154,x+rand()*.6-.3,y+rand()*.46-.25,z+.44,.38,.53,.29,rand()*PI);
     if(j%5===1)pendant(x,y-.59,z+.46,.59,.18,0x7affdc);
   }
 }
 if(id===3){
   for(let j=0;j<9;j++){
     const z=23-6*j;
     for(const s of [-1,1]){
       for(let k=0;k<12;k++){
         const a=k*PI/24,b=a+PI/24;
         cable(s*3*cos(a),3.26+3.88*sin(a),s*3*cos(b),3.26+3.88*sin(b),z,.24,stone);
       }
       for(const y of [.7,2.92,3.49])drum(brass,s*3,y,z,.75,.087,.75);
       for(const u of [-1,1])drum(iron,s*3+u*.19,1.79,z+.22,.11,2.51,.11);
       pin(11*s,2.27,z,4.1,0xffa13c);
       pendant(3*s,2.7,z+.5,.69,.23,0xffbc66);
     }
     if(j%2===1){
       drum(iron,0,5.58,z,2.3,.13,2.3);drum(brass,0,5.66,z,2.35,.05,2.35);
       for(let k=0;k<9;k++){
         const x=cos(k*2*PI/9),v=z+sin(k*2*PI/9);
         drum(ivory,x,5.87,v,.12,.47,.12);part('gem',amber,x,6.2,v,.12,.24,.12,0,true);
         if(k%3===0)drum(iron,x,6.54,v,.035,2,.035);
       }
       pendant(0,5.04,z,.58,.42,0xde91ff);
     }
   }
 }
 if(id===4){
   for(const s of [-1,1]){
     for(const z of [6,-7,-23]){
       const x=13*s;
       for(const h of [.6,3.25,7.42,7.98])beam(h===7.42?brass:stone,x,h,z,6.35,.19,7.19);
       for(const off of [-2.68,2.68]){
         beam(stone,x+off,4.63,z+3.5,.42,9.26,.47);tip(x+off,9.26,z+3.5,2.54);
       }
       for(const off of [-1,1]){
         beam(iron,x+off,6,z+3.58,.07,2.2,.06);
         for(const k of [-1,1]){
           cable(x+off+.42*k,7,x+off,7.55,z+3.58,.12,ivory);
           beam(iron,x+off,6+k*.38,z+3.58,.79,.07,.07);
         }
         pin(x+off,6,z+3.7,2.6);
       }
       for(let k=0;k<6;k++){
         const h=8.42+k*.9,w=8.65-.99*k;
         drum(iron,x,h,z,w*1.15,.12,w*1.15);
       }
       tip(x,14.3,z,2.26);
     }
     for(const z of [13.5,9,4.5,0,-6,-17,-24]){
       const y=Math.min(4.8,(14-z)*.4);
       pendant(5.18*s,y+1.63,z,.13,.26,amber);
     }
     for(let k=0;k<24;k++)beam(brass,s*3.73,(k+1)*.2+.006,13.75-k*.5,.12,.012,.48);
     beam(stone,4.6*s,10,-32.32,.65,12,.5);tip(4.6*s,16,-32.32,4.2);
   }
   pin(0,11,-31.72,12);
 }
 for(const {shape,list,hot} of batches.values()){
   const mesh=new T.InstancedMesh(shapes[shape],hot?lit:enamel,list.length);
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
   mesh.receiveShadow=!hot;group.add(mesh);
 }
 return lights;
}

// Camera-facing light scatter, batched with the pools of light on wet stone.
// Per-fragment falloff avoids a separate light or transparent draw per candle.
export function scatter(group,pins,clock){
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{time:clock},vertexShader:`
     uniform float time;
     varying vec2 v;
     varying vec3 tint;
     void main(){
       vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
       float r=instanceMatrix[0].x;
       v=uv*2.-1.;
       float floorLight=instanceMatrix[1].y;
       vec4 p=center;
       if(floorLight>0.5){
         p=modelViewMatrix*vec4(instanceMatrix[3].xyz+vec3(position.x,0.,position.y)*r,1.);
       }else p.xy+=position.xy*r;
       float pulse=.94+.035*sin(time*6.+instanceMatrix[3].x)+.025*sin(time*3.2+instanceMatrix[3].z);
       tint=instanceColor*pulse*smoothstep(.35,2.,-center.z)*(1.-smoothstep(20.,62.,-center.z));
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`
     varying vec2 v;
     varying vec3 tint;
     void main(){
       float r=length(v);
       float soft=max(0.,1.-r);
       float a=soft*soft*(.33+.64*exp(-r*10.));
       gl_FragColor=vec4(tint,a);
       #include <colorspace_fragment>
     }`
 });
 material.forceSinglePass=true;
 const m=new T.InstancedMesh(new T.PlaneGeometry(),material,pins.length);
 const dummy=new T.Object3D();
 pins.forEach(([x,y,z,r,c,floor=false],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(r,floor?1:.1,1);dummy.updateMatrix();
   m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(c));
 });
 m.frustumCulled=false;m.renderOrder=1;group.add(m);
}
