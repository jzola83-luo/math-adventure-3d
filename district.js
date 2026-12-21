import * as T from 'three';

const tau=Math.PI*2;
const {sin,cos}=Math;

function stainedGlass(scene) {
  const c=document.createElement('canvas');
  c.width=c.height=768;
  const g=c.getContext('2d');
  g.translate(384,384);
  g.strokeStyle='#17182b';g.lineWidth=6;
  function petal(radius,length,width,color){
    g.beginPath();g.moveTo(0,-radius);
    g.bezierCurveTo(width,-radius-length*.39,width,-radius-length*.62,0,-radius-length);
    g.bezierCurveTo(-width,-radius-length*.62,-width,-radius-length*.39,0,-radius);
    g.fillStyle=color;g.fill();g.stroke();
  }
  for(let i=0;i<16;i++){
    g.rotate(tau/16);
    petal(68,252,64,i%2?'#63c7ef':'#a68aff');
    petal(108,166,33,'#f39667');
    petal(151,78,17,'#fff2b8');
    g.rotate(tau/32);
    if(i!==3&&i!==11)petal(195,171,41,'#f55d71');
    g.rotate(-tau/32);
  }
  for(const radius of [43,67,312,359,373]){
    g.beginPath();g.arc(0,0,radius,0,tau);g.strokeStyle='#141429';g.lineWidth=14;g.stroke();
    g.strokeStyle='#ffd491';g.lineWidth=4;g.stroke();
  }
  g.fillStyle='#ffe5a9';g.beginPath();g.arc(0,0,39,0,tau);g.fill();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const glass=new T.Mesh(new T.PlaneGeometry(8.1,8.1),new T.MeshBasicMaterial({map,alphaTest:.32,fog:false}));
  glass.position.set(0,12,-35.78);scene.add(glass);
}

export function buildDistrict(scene,{box,put,block,between,colliders}){
  const cameraOnly=[],relics=[],lamps=[];
  const wall=(x,z,w,d,h,bottom=0)=>cameraOnly.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,height:h,bottom});
  const pier=(x,z,h,w=.82)=>{
    block(x,z,w,w,h);
    box('stone',x,h/2,z,w,h,w);
    for(const y of [.16,.44,h-.42,h-.12])box('trim',x,y,z,w+.24,.20,w+.24);
    put('spike','roof',x,h+.7,z,w,1.4,w);
  };
  function lantern(x,z,y=2.62,post=true){
    if(post){
      block(x,z,.38,.38,y+.5);
      put('tower','iron',x,y*.47,z,.115,y*.94,.115);
      for(const [height,r] of [[.18,.42],[.39,.29],[y-.49,.22]])put('tower','brass',x,height,z,r,.19,r);
    }
    put('tower','ember',x,y,z,.31,.55,.31);
    for(const dy of [-.3,.3])put('tower','iron',x,y+dy,z,.46,.09,.46);
    for(let i=0;i<4;i++)box('iron',x+.155*cos(i*tau/4),y,z+.155*sin(i*tau/4),.033,.59,.033);
    put('spike','roof',x,y+.5,z,.55,.36,.55);
    lamps.push(new T.Vector3(x,y,z));
  }
  // Cathedral transept, radial tracery and paired lancet towers.
  stainedGlass(scene);
  box('dark',0,12,-37,8.8,8.8,1.9);
  wall(0,-37,9,2,16,7.6);
  for(let k=0;k<56;k++){
    const a=k*tau/56;
    box('trim',4.17*cos(a),12+4.17*sin(a),-35.86,.51,.33,.52,0,0,a+Math.PI/2);
  }
  for(const side of [-1,1]){
    box('trim',side*2.5,18,-36.6,7.4,.43,1,0,0,-side*.77);
    for(let j=0;j<8;j++){
      const x=side*(4.7+j*2.25),h=j===0?20:10+2*cos(j);
      box('stone',x,h/2,-36.2,1.04,h,1.25);
      put('spike','roof',x,h+1.98,-36.2,1.29,4.3,1.29);
      for(let k=0;k<3;k++)box('trim',x,2+k*3.3,-36.1,1.33,.27,1.65);
      for(const dx of [-.28,.28])box('ruby',x+dx,h-2.5,-35.55,.15,3,.08);
      if(j>0)box('trim',x-side*1.1,7.8,-36.45,.32,3.3,.48,0,0,side*.68);
    }
    for(const z of [21,10,-4,-18,-29])lantern(side*(z===21?4.2:7.2),z);
    for(let i=0;i<8;i++){
      const x=side*(3.8+i*2.4);
      box('stone',x,4.5,34,2.45,9,2);
      box('void',x,4.4,32.96,1.42,5.8,.15);
      box('ember',x,5,32.84,.14,3.5,.09);
      put('spike','roof',x,10,34,2.5,3,2.5);
    }
    wall(side*12,34,20,2,11);
  }
  // The west cloister has a front arcade and a narrow exit behind the screen.
  for(const x of [-18,-13,-8])pier(x,27,5);
  for(const x of [-15.5,-10.5]){
    for(let k=0;k<16;k++){
      const a=(k+.5)*Math.PI/16;
      box('trim',x+2.5*cos(a),4.4+2.5*sin(a),27,.56,.56,.91,0,0,a);
    }
  }
  for(const [x,z,w,d] of [[-18,24,.55,6],[-13,21,10,.6],[-10.8,24,5.3,.42]]){
    box('stone',x,1.95,z,w,3.9,d);block(x,z,w,d,3.9);
  }
  for(let i=0;i<12;i++){
    const x=-18+i*.88;
    box('wood',x,4.33,24,.28,.28,6.6);
    if(i<4||i>7)box('roof',x,4.60,24,.9,.26,6.4);
  }
  wall(-13,24,10.7,6.6,4.8,4.1);
  lantern(-16.8,22.2,1.24);lantern(-12.6,25.2,1.36);
  // East stairs climb to a lookout with a broken arch spanning the street.
  const floorAt=(x,z)=>x>=13&&x<=17.6&&z>=12&&z<=26?T.MathUtils.clamp((26-z)*.4,0,2.4):0;
  for(let i=0;i<16;i++){
    const h=(i+1)*.15;
    box('trim',15.3,h/2,26-(i+.5)*.375,4.6,h,.375);
  }
  box('stone',15.3,1.2,16,4.6,2.4,8);
  wall(15.3,16,4.6,8,2.4);
  for(const x of [13,17.6]){
    block(x,18.75,.20,13.5,3.2);
    for(let i=0;i<18;i++){
      const z=12+i*.77,h=floorAt(x,z);
      put('tower','iron',x,h+.47,z,.11,.94,.11);
      put('spike','brass',x,h+1,z,.19,.18,.19);
    }
    box('iron',x,3.26,16,.12,.13,8);
    box('iron',x,2.06,23,.12,.13,6.48,.381);
  }
  block(15.3,12,4.6,.27,3.4);box('trim',15.3,2.8,12,4.6,.8,.31);
  for(let i=0;i<8;i++){
    const x=12.7-i*.89;
    box('rubble',x,4.6-.025*i*i,13.4,.89,.45,2.8,0,0,.049*i);
    box('trim',x,5.08-.025*i*i,12.2,.85,.62,.36);
  }
  wall(9.6,13.4,7.1,2.8,5.5,2.9);
  pier(12.1,13.4,5.3);
  // A four-tier fountain and two weathered, hooded effigies.
  const fountainX=5.3,fountainZ=12.6;
  block(fountainX,fountainZ,3.8,3.8,3);
  for(const [w,y,h,m] of [[4,.15,.3,'dark'],[3.7,.39,.26,'trim'],[3.45,.53,.05,'water'],[1.1,.89,.72,'stone'],[2.2,1.26,.23,'trim'],[.51,1.78,1,'stone'],[1.25,2.25,.19,'trim'],[.32,2.62,.64,'brass']]){
    put('tower',m,fountainX,y,fountainZ,w,h,w);
  }
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    put('tower','water',fountainX+1.02*cos(a),.89,fountainZ+1.02*sin(a),.028,.76,.028);
  }
  for(const side of [-1,1]){
    const x=side*5,z=-16;
    pier(x,z,1.35,1.45);colliders.at(-1).height=4.7;
    put('spike','stone',x,2.6,z,1.73,3.7,1.2);
    put('tower','trim',x,3.27,z,1.17,1.24,.80);
    put('spike','trim',x,4.24,z,.95,1.21,.87);
    put('tower','dark',x,3.94,z+.25,.53,.56,.43);
    for(const s of [-1,1])put('shard','trim',x+s*.88,3.45,z-.25,1.05,2.82,.4,0,0,-s*.39);
    wall(x,z,1.7,1.4,4.7);
    for(let i=0;i<9;i++){
      const cx=x+between(-.88,.88),cz=z+between(.85,1.25),h=between(.12,.43);
      put('tower','trim',cx,h/2,cz,.09,h,.09);
      put('spike','ember',cx,h+.064,cz,.07,.13,.07);
    }
    lamps.push(new T.Vector3(x,.38,z+1.08));
  }
  for(const [x,z] of [[-7.6,6],[11,-22]]){
    block(x,z,2.3,3.5,2.4);
    for(let i=0;i<5;i++)box('wood',x,.77+.19*i,z,1.78,.172,3);
    box('roof',x,2.39,z,2.1,.18,3.4,0,0,.09);
    for(const side of [-1,1])for(const end of [-1,1]){
      const wx=x+side,wz=z+end*1.12;
      box('wood',x+side*.82,1.92,wz,.12,1.08,.14);
      put('wheel','iron',wx,.59,wz,1.16,1.16,1.16,0,Math.PI/2);
      for(let k=0;k<6;k++)box('wood',wx,.59,wz,.068,1.12,.054,k*Math.PI/6);
    }
  }
  // A dense fringe of ivy and windblown leaves around broken masonry.
  for(const b of colliders.slice()){
    if(b.maxX-b.minX<.7)continue;
    for(let i=0;i<46;i++){
      const x=between(b.minX-.4,b.maxX+.4),z=b.maxZ+between(0,.65),h=between(.05,.43);
      put('shard',i%2?'moss':'leaf',x,h*.3,z,.13,h,.19,between(-1,1),between(0,tau),between(-1,1));
    }
  }
  for(const s of [-1,1])for(let k=0;k<30;k++){
    const z=between(-33,31),len=between(1,5);
    for(let j=0;j<len*9;j++)put('shard',j%3?'leaf':'moss',s*21.04,7-j*.11,z+.16*sin(j*.63),.22,.34,.38,j,.51,j);
  }
  for(const [x,y,z] of [[-15,0,22.4],[15.4,2.4,14.6],[-17.8,0,-18.8]]){
    const relic=new T.Group();
    const ring=new T.Mesh(new T.TorusGeometry(.24,.021,6,24),new T.MeshBasicMaterial({color:0xffce72}));
    relic.add(ring,new T.Mesh(new T.OctahedronGeometry(.155),new T.MeshBasicMaterial({color:0x90fff3})));
    relic.position.set(x,y+1,z);scene.add(relic);relics.push(relic);
  }
  return {lamps,relics,floorAt,cameraBlocks:[...colliders,...cameraOnly]};
}
