import { nightSky } from './night.js';
import { buildDistrict } from './district.js';
import { createWeather } from './weather.js';
import * as THREE from 'three';

export function createWorld(scene) {
  let seed = 78231;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const between = (a, b) => a + (b-a)*random();
  const colliders = [];
  const batches = new Map();
  const temp = new THREE.Object3D();
  const geo = {wheel:new THREE.TorusGeometry(.5,.052,6,20),
    box: new THREE.BoxGeometry(), cone: new THREE.ConeGeometry(0.5,1,4),
    tower: new THREE.CylinderGeometry(.5,.5,1,8), shard: new THREE.TetrahedronGeometry(.65),
    spike: new THREE.ConeGeometry(.5,1,8)
  };
  const palette = {ruby:0xff6154,wood:0x744532,water:0x367689,leaf:0x709852,moss:0x294e3c,
    stone: 0x84918c, trim: 0xa2a59a, dark: 0x253138, roof: 0x253e46,
    iron: 0x283537, rubble: 0x999b8e, distant: 0x33444b, void: 0x111d21,
    ember: 0xff9a58, cyan: 0x80d4ce, brass: 0x987957
  };
  function put(shape, mat, x,y,z,w,h,d, rx=0,ry=0,rz=0) {
    const key = shape+'-'+mat;
    if (!batches.has(key)) batches.set(key, {shape,mat,transforms:[]});
    temp.position.set(x,y,z); temp.rotation.set(rx,ry,rz); temp.scale.set(w,h,d);
    temp.updateMatrix(); batches.get(key).transforms.push(temp.matrix.clone());
  }
  const box=(...args)=>put('box',...args);
  function block(x,z,w,d,height=12) {colliders.push({height,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});}
  scene.background=new THREE.Color(0x263b46);
  scene.fog=new THREE.FogExp2(0x26384e,.012);
  scene.add(new THREE.HemisphereLight(0xc0dafa,0x685e69,1.22));
  const moon = new THREE.DirectionalLight(0xb5dbff,2.35);
  moon.position.set(-27,45,-22); moon.castShadow=true;
  Object.assign(moon.shadow.camera,{left:-45,right:45,top:48,bottom:-48,far:125});
  moon.shadow.camera.updateProjectionMatrix(); moon.shadow.mapSize.set(1536,1536);
  moon.shadow.normalBias=.05; scene.add(moon);
  const warm = new THREE.DirectionalLight(0xcc764b,.64);
  warm.position.set(25,10,17);scene.add(warm);

  // Hand-laid staggered paving, chipped corners and small mineral inclusions.
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');g.fillStyle='#293435';g.fillRect(0,0,512,512);
  for(let row=0;row<16;row++) for(let col=-1;col<9;col++) {
    const x=col*64+(row%2)*32,y=row*32, tone=Math.floor(between(56,83));
    g.fillStyle='rgb('+tone+','+(tone+8)+','+(tone+9)+')';
    g.beginPath();g.roundRect(x+1,y+1,62,30,between(1,5));g.fill();
    g.fillStyle='rgba(195,208,198,.18)';g.fillRect(x+4,y+2,54,1);
  }
  for(let i=0;i<11500;i++){g.fillStyle=random()<.5?'rgba(199,207,195,.08)':'rgba(0,0,0,.12)';g.fillRect(random()*512,random()*512,between(1,4),1);}
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(18,23);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  // Break the repeated street grid with meandering veins in the flagstones.
  let vein=38;
  const crack=()=>((vein=Math.imul(16807,vein)>>>0)/4294967296);
  for(let i=0;i<65;i++){
    let x=crack()*512,y=crack()*512;
    g.beginPath();g.moveTo(x,y);
    for(let j=0;j<6;j++)g.lineTo(x+=(crack()-.37)*13,y+=crack()*6);
    g.strokeStyle='rgba(7,13,22,.34)';g.lineWidth=.9;g.stroke();
  }
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(112,142),new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.035,roughness:.42,metalness:.18}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

  const squareStart=scene.children.length;
  // Pointed lancets and carved finials are repeated across the district.
  function facade(side,z,w,h) {
    const x=side*(21.7+w/2), face=side*21.7,d=between(6.8,8.1);
    const broken = (Math.round((z+42)/8.6)+(side>0?1:0))%3===1;
    if(broken){
      const bays=[.98,.87,.67,.48,.58,.76];
      for(let j=0;j<bays.length;j++){
        const bh=h*bays[j],bz=z-d/2+(j+.5)*d/6;
        box('stone',x,bh/2,bz,w,bh,d/6+.015);
        put('shard','rubble',face+side*.2,bh+.06,bz,.8,1.2,d/6,0,.3,j*.3);
      }
      for(let j=0;j<3;j++)put('box','iron',x,h*(.73+j*.08),z+(j-1)*1.2,w*.82,.16,.19,0,.1,j*.23);
    }else box('stone',x,h/2,z,w,h,d);
    block(x,z,w,d);
    for(const yy of (broken?[.42,3.8]:[.42,3.8,h-.35])) box('trim',x,yy,z,w+.4,.22,d+.35);
    for(const dz of [-d*.43,d*.43]){
      const ph=broken?h*(dz>0?.73:.96):h*.96;box('trim',face-side*.18,ph*.5,z+dz,.55,ph,.55);
      put('spike','trim',face,ph+.48,z+dz,.7,1.5,.7);
    }
    for(let lvl=0;lvl<Math.floor((h-1)/3.8);lvl++) for(let k=-1;k<=1;k++){
      const yy=2+lvl*3.8,zz=z+k*1.74; if(broken&&yy+1.6>h*(k===-1?.82:.48))continue;
      box('void',face-side*.035,yy,zz,.12,2.25,.98);
      if(random()<.22)box('ember',face-side*.11,yy-.15,zz,.08,1.56,.22);
      for(const dir of [-1,1]){
        box('trim',face-side*.15,yy,zz+dir*.58,.23,2.4,.14);
        put('box','trim',face-side*.15,yy+1.46,zz+dir*.3,.23,.89,.14,dir*.69);
      }
      box('trim',face-side*.16,yy-1.13,zz,.32,.15,1.38);
    }
    for(let i=0;i<5;i++)if(!broken&&random()<.78)box('stone',face,h+.35,z+(i-2)*1.4,.65,between(.55,1.5),.78);
    if(!broken&&random()<.55)put('cone','roof',x,h+1.7,z,w*1.38,3.4,d*1.38,0,Math.PI/4);
  }
  for(const side of [-1,1])for(let z=-42;z<45;z+=8.6)facade(side,z,between(4.4,7),between(8,18));

  function steeple(x,z,size,h,mat='stone'){
    put('tower',mat,x,h/2,z,size,h,size);
    for(const y of [h*.37,h*.7,h-.3])put('tower','trim',x,y,z,size*1.12,.34,size*1.12);
    put('spike','roof',x,h+size*1.16,z,size*1.12,size*2.32,size*1.12);
    put('spike','brass',x,h+size*2.32+.5,z,.18,1.5,.18);
  }
  for(let i=0;i<39;i++){
    const x=between(-65,65),z=between(-89,-54),w=between(3,9),h=between(8,26);
    const height=h*(x<0&&x>-31?.32:.60);
    box('distant',x,height/2,z,w,height,w);
    if(random()<.67)steeple(x,z,w*.55,height+between(1,5),'distant');
  }
  // The gate is split around an open portal, with a rose window above.
  for(const side of [-1,1]){
    box('stone',side*13,4.7,-38,19,9.4,3.3);
    for(let i=0;i<7;i++)box('trim',side*(4.7+i*2.6),9.8,-38,1,1.05,3.45);
    steeple(side*5.2,-38,3.6,15);
    for(let i=0;i<8;i++){
      const t=(i+.5)/8,a=t*1.02;
      put('box','trim',side*(3.65-3.65*t*t),5.3+4*t,-36.15,.73,.97,1.1,0,0,side*a);
    }
    box('trim',side*3.63,2.65,-36.15,.76,5.3,1.1);
  }
  box('dark',0,11,-38,8,3.7,2.9);
  for(let k=0;k<24;k++){let a=k*Math.PI/12;
    put('box','cyan',1.18*Math.cos(a),11+1.18*Math.sin(a),-36.49,.32,.095,.09,0,0,a+Math.PI/2);
  }
  for(let k=0;k<4;k++)put('box','brass',0,11,-36.43,.07,2.28,.12,0,0,k*Math.PI/4);
  steeple(-17,-43,4.8,14);steeple(17,-45,5.3,18);

  // Broken arcade piers and small piles of masonry provide cover.
  for(const [x,z,w] of [[-6,18,2.8],[10,18,3],[-16,3,3.3],[5,5,2.8],[-5,-8,3.2],[17,-14,3.1],[4,-23,2.8],[-16,-29,3.2]]){
    let h=between(1.2,2.1); block(x,z,w,1.5,h);
    box('dark',x,.15,z,w+.25,.3,1.7);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      if(j===2&&random()<.4)continue;
      put('box','rubble',x+(i-1)*w/3,(j+.5)*h/3,z,w/3-.04,h/3-.035,1.5,0,between(-.04,.04));
    }
    for(let i=0;i<9;i++)put('shard','rubble',x+between(-w,w),.07,z+between(-1.6,1.6),between(.16,.55),between(.12,.38),between(.2,.52),random(),random());
  }
  // Street lamps and gutters trace the avenue back to the northern gate.
  for(const side of [-1,1]){
    box('trim',side*18.9,.04,0,.38,.08,84);
    for(let z=-28;z<=32;z+=12){
      const x=side*18.2;block(x,z,.44,.44,4);
      box('dark',x,.25,z,.72,.5,.72);put('tower','iron',x,1.7,z,.18,3.1,.18);
      box('ember',x,3.39,z,.39,.6,.39);put('cone','iron',x,3.85,z,.74,.36,.74,0,Math.PI/4);
      for(const i of [-1,1])for(const j of [-1,1])box('iron',x+i*.2,3.39,z+j*.2,.055,.65,.055);
    }
  }
  // The remaining arcade bays stand along the outer walks.
  for(const [x,z,missing] of [[-15,20,1],[15,-10,0],[-15,-13,2]]){
    for(const side of [-1,1]){
      const px=x+side*2.4;
      block(px,z,1.15,1.25);
      box('dark',px,.22,z,1.5,.44,1.6);
      for(let j=0;j<6;j++)box('stone',px,.68+j*.65,z,1.04,.625,1.15);
      box('trim',px,4.16,z,1.44,.34,1.48);
      for(let k=0;k<8;k++){
        if(missing && side===1 && k>7-missing)continue;
        const a=(k+.5)*Math.PI/16;
        put('box','rubble',x+side*2.4*Math.cos(a),4.26+2.4*Math.sin(a),z,.64,.45,1.25,0,0,side*a);
      }
    }
  }
  const wirePoints=[];
  for(const [z,y,sag] of [[19,12,3],[17.9,11.8,3.5],[-9,13,4],[-24,10,2]]){
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-22,y,z),new THREE.Vector3(0,y-sag*2,z-1.8),new THREE.Vector3(22,y+.7,z-4));
    const pts=curve.getPoints(42);
    for(let j=1;j<pts.length;j++)wirePoints.push(pts[j-1],pts[j]);
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wirePoints),new THREE.LineBasicMaterial({color:0x182329})));
  const clothPositions=[],clothColors=[];
  for(const [x,y,z,w,h] of [[-14.5,10.4,18.4,3,4.6],[13.4,11, -12.2,3.7,6],[-9,8.5,-25,2.6,3.8],[15.4,8.6,16,2,3.3]]){
    box('iron',x,y+.04,z,w+.45,.09,.09);
    const strips=26;
    let prev;
    for(let j=0;j<=strips;j++){
      const u=j/strips,xx=x+(u-.5)*w;
      const drop=h*(.75+.22*Math.sin(u*2.8)+between(-.09,.09))-(j%9===0?.8:0);
      const row=[new THREE.Vector3(xx,y,z),new THREE.Vector3(xx+.12,y-h*.46,z+.23*Math.sin(u*18)+.12),new THREE.Vector3(xx+.36,y-drop,z+.32*Math.sin(u*18+.5)+.28)];
      if(prev){
        for(let k=0;k<2;k++) for(const pt of [prev[k],row[k],prev[k+1],row[k],row[k+1],prev[k+1]]){
          clothPositions.push(pt.x,pt.y,pt.z);
          const hue=new THREE.Color((j===3||j===24)?0x9e7854:0x803a46);
          hue.multiplyScalar(.78+.22*Math.cos(u*18));clothColors.push(hue.r,hue.g,hue.b);
        }
      }prev=row;
    }
  }
  const clothGeo=new THREE.BufferGeometry();
  clothGeo.setAttribute('position',new THREE.Float32BufferAttribute(clothPositions,3));
  clothGeo.setAttribute('color',new THREE.Float32BufferAttribute(clothColors,3));clothGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(clothGeo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1})));
  const district=buildDistrict(scene,{box,put,block,between,colliders});
  for(const [x,z] of [[-15,20],[15,-10],[-15,-13]])district.cameraBlocks.push({minX:x-3,maxX:x+3,minZ:z-.7,maxZ:z+.7,bottom:4.15,height:7});
  const stoneCanvas=document.createElement('canvas');stoneCanvas.width=stoneCanvas.height=512;
  const sc=stoneCanvas.getContext('2d');sc.fillStyle='#5b605e';sc.fillRect(0,0,512,512);
  for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
    const x=col*128+(row%2)*64,y=row*64;
    const t=Math.floor(between(147,206));
    const fill=sc.createLinearGradient(x,y,x+60,y+64);
    fill.addColorStop(0,'rgb('+(t+18)+','+(t+16)+','+(t+10)+')');fill.addColorStop(.2,'rgb('+t+','+t+','+(t-3)+')');fill.addColorStop(1,'rgb('+(t-15)+','+(t-11)+','+(t-12)+')');
    sc.fillStyle=fill;sc.beginPath();sc.roundRect(x+2,y+2,124,59,between(2,7));sc.fill();
    if(random()<.6){sc.strokeStyle='rgba(52,58,54,.45)';sc.lineWidth=1.5;sc.beginPath();sc.moveTo(x+15,y+2);sc.lineTo(x+33,y+13);sc.lineTo(x+30,y+18);sc.lineTo(x+48,y+26);sc.stroke();}
  }
  for(let i=0;i<33000;i++){
    sc.fillStyle=random()<.5?'rgba(37,43,40,.11)':'rgba(248,244,226,.16)';
    sc.fillRect(random()*512,random()*512,between(1,4),between(1,2.3));
  }
  const stoneMap=new THREE.CanvasTexture(stoneCanvas);stoneMap.wrapS=stoneMap.wrapT=THREE.RepeatWrapping;stoneMap.colorSpace=THREE.SRGBColorSpace;stoneMap.anisotropy=4;
  function addGroundStains(warm){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,4,64,64,64);
    const tint=warm?'245,157,77':'6,12,15';
    gradient.addColorStop(0,'rgba('+tint+','+(warm?.56:.86)+')');gradient.addColorStop(.45,'rgba('+tint+','+(warm?.28:.52)+')');gradient.addColorStop(1,'rgba('+tint+',0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const marks=[];
    if(warm){for(const side of [-1,1])for(let z=-28;z<=32;z+=12)marks.push([side*17.8,z,5.6,5]);}
    else for(const b of colliders){const w=b.maxX-b.minX,d=b.maxZ-b.minZ;marks.push([(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,w+3.4,d+2.6]);}
    const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),marks.length);
    marks.forEach(([x,z,w,d],i)=>{temp.position.set(x,.023,z);temp.rotation.set(-Math.PI/2,0,0);temp.scale.set(w,d,1);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);});scene.add(mesh);
  }
  addGroundStains(false);addGroundStains(true);
  for(const [key,b] of batches){
    const glow=b.mat==='ruby'||b.mat==='ember'||b.mat==='cyan';
    const material=glow?new THREE.MeshBasicMaterial({color:palette[b.mat]}):new THREE.MeshStandardMaterial({color:palette[b.mat],roughness:b.mat==='roof'?.52:.84,metalness:b.mat==='roof'?.33:.06});
    if(['stone','trim','rubble','dark'].includes(b.mat)){
      material.map=stoneMap;
      material.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
          vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
          vec3 n=abs(normalize(mat3(instanceMatrix)*normal));
          vec2 stoneUV=n.y>max(n.x,n.z)?wp.xz:(n.x>n.z?wp.zy:wp.xy);
          vMapUv=stoneUV*0.29;
        `);
      };
    }
    const mesh=new THREE.InstancedMesh(geo[b.shape],material,b.transforms.length);
    b.transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=key;mesh.castShadow=!glow;mesh.receiveShadow=!glow;scene.add(mesh);
  }
  const square=new THREE.Group();
  square.add(...scene.children.slice(squareStart));scene.add(square);
  const sky=nightSky(scene);
  // Keep the existing deterministic rain and ash sequence.
  for(let i=0;i<320*3;i++)random();
  const weather=createWeather(scene,moon,district,between);
  const ashCount=125,ashPositions=new Float32Array(ashCount*3),speeds=[];
  for(let i=0;i<ashCount;i++){
    ashPositions[i*3]=between(-21,21);ashPositions[i*3+1]=between(.2,11);ashPositions[i*3+2]=between(-37,31);speeds.push(between(.14,.48));
  }
  const ashGeometry=new THREE.BufferGeometry(),ashAttr=new THREE.BufferAttribute(ashPositions,3);
  ashGeometry.setAttribute('position',ashAttr);
  scene.add(new THREE.Points(ashGeometry,new THREE.PointsMaterial({color:0xe9ba8b,size:.055,transparent:true,opacity:.7,depthWrite:false})));
  const clothBase=clothGeo.attributes.position.array.slice();
  let daylight=false;
  function lightCourt(){
    daylight=true;
    moon.position.set(-21,52,-9);moon.color.setHex(0xffe2b5);
    warm.color.setHex(0xffe4c6);warm.intensity=1.15;
    scene.add(new THREE.HemisphereLight(0xd8eeff,0xffddc2,1.1));

  }
  return {square,ground,stoneMap,colliders,...district,lightCourt,update(dt,time,player,id=0,arena=false){
    sky(time,id,daylight,arena);
    if(!id){
      const p=clothGeo.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,clothBase[3*i+2]+.18*Math.sin(2*time+clothBase[i*3]*3+clothBase[i*3+1]));
      p.needsUpdate=true;
    }
    weather(time,player,id,daylight,arena);
    for(let i=0;i<ashCount;i++){
      ashPositions[i*3]+=dt*(.23+.15*Math.sin(time+i));ashPositions[i*3+1]-=dt*speeds[i];
      if(ashPositions[i*3+1]<.06)ashPositions[i*3+1]=11;
      if(ashPositions[i*3]>21)ashPositions[i*3]=-21;
    }
    ashAttr.needsUpdate=true;
  }};
}
