import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau=Math.PI*2,{sin,cos}=Math;
const material=(color,extras={})=>new T.MeshStandardMaterial({color,roughness:.52,side:T.DoubleSide,...extras});
function lace(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const c=canvas.getContext('2d');
  const grad=c.createLinearGradient(0,0,0,512);
  grad.addColorStop(0,'#e4d1c5f7');grad.addColorStop(.63,'#e1cbc0ed');
  grad.addColorStop(.645,'#b59da08a');grad.addColorStop(1,'#a58d965a');
  c.fillStyle=grad;c.fillRect(0,0,512,512);
  c.strokeStyle='#fffdf8';c.fillStyle='#fffef7';
  function flower(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);c.lineWidth=3;
    for(let i=0;i<6;i++){
      c.rotate(tau/6);c.beginPath();c.ellipse(0,-14,6,13,0,0,tau);c.stroke();
    }
    c.beginPath();c.arc(0,0,6,0,tau);c.fill();c.restore();
  }
  for(let j=0;j<4;j++)for(let i=0;i<8;i++)flower(32+i*64,50+j*77,.26);
  for(let i=0;i<4;i++){
    const x=i*128;
    c.lineWidth=7;
    for(const y of [303,313,395,459,470]){
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+35,y+42,x+93,y+42,x+128,y);c.stroke();
    }
    flower(x+64,382,1.32);flower(x,348,.84);flower(x+64,462,.74);
    for(let k=0;k<8;k++)flower(x+k*16,434+28*sin(k*Math.PI/8),.21);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=4;return map;
}

// A continuous grid with a shared seam for every flounce and veil panel.
function fabric(cols,rows,fn,repeat=1){
  const pts=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,t=j/rows;
    pts.push(...fn(u,t));uv.push(u*repeat,1-t);
    const a=j*(cols+1)+i,b=a+cols+1;
    if(i<cols&&j<rows)indices.push(a,a+1,b,b,a+1,b+1);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;
}
function ellipsoid(x,y,z,w,h,d,angle=0){
  return new T.SphereGeometry(1,12,8).scale(w,h,d).rotateZ(angle).translate(x,y,z);
}
function tube(points,r){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,6,false);
}
function ribbon(){
  const parts=[ellipsoid(0,0,0,.012,.011,.01)];
  for(const s of [-1,1]){
    parts.push(ellipsoid(.023*s,.006,0,.025,.014,.007,s*.34));
    parts.push(fabric(2,15,(u,t)=>[s*(.005+.028*t+.006*sin(6*t))+(u-.5)*.013,-.083*t,.004+.012*sin(4*t)]));
  }
  return mergeGeometries(parts);
}

export function createOrchid({root,torso,head,skirt,canopy,armL,armR,elbowL,elbowR}){
  const classics=[],extras=[],swap=[];
  skirt.traverse(m=>{if(m.isMesh)classics.push(m)});
  const palette=[
    [/raspberry belt|rose silk belt|Rose ribbon|Blue enamel|raspberry folds|Midnight sapphire/,0x211c2a],
    [/brass|filigree|rose stitching|silver buckle/,0xd6b998],
    [/Rose enamel/,0xf2bb83],
    [/pale blue|lighter blue/,0xe4c9b6],
    [/cornflower|azure satin|soft ivory|porcelain cotton|blush satin/,0xfff3e8]
  ];
  const visited=new Set();
  root.traverse(m=>{
    if(!m.isMesh||visited.has(m.material))return;
    const mat=m.material;visited.add(mat);
    const entry=palette.find(([pattern])=>pattern.test(mat.name));
    if(!entry&&!canopy.children.includes(m))return;
    const color=entry?.[1]??(mat.color.getHex()===0xac285d?0xdcc2b4:0xfff4e1);
    const old=mat.color.clone(),vertex=mat.vertexColors;
    swap.push(on=>{if(on)mat.color.setHex(color);else mat.color.copy(old);mat.vertexColors=on?false:vertex;mat.needsUpdate=true});
  });
  const black=material(0x211b29),ivory=material(0xfff5ed),metal=material(0xe1be8c,{metalness:.52,roughness:.34});
  const map=lace(),net=material(0xfffaf3,{map,transparent:true,depthWrite:false,roughness:.74});
  function add(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);extras.push(m);
    m.castShadow=!mat.transparent;m.receiveShadow=true;return m;
  }
  const knot=ribbon();
  function bow(parent,x,y,z,size=1){
    const m=add(parent,knot,black,x,y,z);m.scale.setScalar(size);return m;
  }
  // The new pieces use the same bind-space coordinates as the animated skirt.
  const bows=[];
  for(let i=0;i<4;i++){
    const surface=(u,t)=>{
      const a=u*tau,front=Math.max(0,cos(a))**3;
      const drop=[.685,.694,.526,.342][i];
      const edge=drop-front*(i<2?.14:.078)+.039*sin(5*a+i*1.65)+.009*cos(40*a);
      const h=t*edge,r=.098+.476*h**.88+(.019*sin(16*a+.4*i)+.01*cos(8*a))*t+(.033*i)*t**1.7;
      return [r*sin(a),1.105-h,.77*r*cos(a)];
    };
    const g=fabric(160,22,surface,i===3?3:5);
    if(i>0){
      const trim=fabric(160,2,(u,t)=>{
        const [x,y,z]=surface(u,.965+.034*t);
        return [x*1.004,y,z*1.004];
      });
      add(skirt,trim,material(0xe9d6c3),0,-1.09);
    }
    if(i===3||i===2)for(const s of [-1,1])for(const back of [0,.5]){
      const u=back+s*(i===3?.106:.167);
      const [x,y,z]=surface(u,.80);
      bows.push(knot.clone().scale(.91,.91,.91).rotateX(-.54).rotateY(u*tau).translate(x*1.048,y,z*1.048));
    }
    const m=add(skirt,g,i===0?material(0xe5cebf):net,0,-1.09);
    m.renderOrder=i;
  }
  add(skirt,mergeGeometries(bows),black,0,-1.09);
  // Fitted pointed waist with a gold cord and paired eyelets.
  const bodice=fabric(80,14,(u,t)=>{
    const a=u*tau,r=.115-.019*sin(t*Math.PI)+.009*(1-t);
    return [sin(a)*r,1.214-.144*t-.041*t*cos(a)**8,cos(a)*r*.845];
  });
  add(torso,bodice,black,0,-.94);
  const cords=[];
  for(let i=0;i<4;i++){
    const y=1.19-i*.032,z=[.101,.093,.091,.096][i];
    for(const s of [-1,1]){
      cords.push(ellipsoid(.027*s,y,z,.006,.006,.005));
      if(i<3)cords.push(tube([[s*.027,y,z],[0,y-.016,z+.006],[-s*.027,y-.032,[.093,.091,.096][i]]],.0022));
    }
  }
  add(torso,mergeGeometries(cords.map(g=>{g.deleteAttribute('uv');return g})),metal,0,-.94);
  bow(torso,0,.403,.090,.84);
  add(torso,new T.CylinderGeometry(.053,.054,.013,32,1,true),black,0,.462,.004);
  add(torso,ellipsoid(0,.455,.060,.008,.012,.007),metal);
  for(const s of [-1,1]){
    const elbow=s<0?elbowL:elbowR,arm=s<0?armL:armR;
    const end=s<0?[s*.041,-.167,.047]:[.056,-.087,.229];
    const sleeve=fabric(40,14,(u,t)=>{
      const a=u*tau,r=.034+.022*sin(t*Math.PI)+.005*cos(8*a);
      return [r*sin(a),-t*Math.hypot(...end),r*cos(a)];
    },2);
    const puff=add(elbow,sleeve,net);puff.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(...end).normalize());
    bow(arm,.057*s,-.095,.043,.48);
    bow(elbow,end[0],end[1]+.012,end[2]+.035,.57);
    const ankle=root.getObjectByName(s<0?'AnkleL':'AnkleR');
    const boot=fabric(36,14,(u,t)=>{
      const a=u*tau,r=.04+.01*t+.006*cos(t*9);
      return [r*sin(a),-.042+.14*t,.003+r*cos(a)];
    });
    add(ankle,boot,ivory);
    bow(ankle,0,.065,.048,.78).material=ivory;
    const laces=[];
    for(let j=0;j<4;j++)for(const side of [-1,1]){
      const y=.047-j*.019;
      laces.push(tube([[side*.022,y,.048],[0,y-.008,.054],[-side*.022,y-.018,.048]],.0018));
    }
    add(ankle,mergeGeometries(laces),metal);
  }
  const veilMat=net.clone();veilMat.opacity=.60;
  const veil=add(head,fabric(64,22,(u,t)=>{
    const a=(u-.5)*2.96,r=.089+.148*t+.016*t*cos(19*a);
    return [r*sin(a),-.465*t+.025*t*cos(8*a),-.043-r*.71*cos(a)-.068*t];
  },3),veilMat,0,.255,0);
  veil.renderOrder=5;
  let active=false;
  return {
    set(on){
      active=on;for(const m of classics)m.visible=!on;
      for(const m of extras)m.visible=on;
      for(const fn of swap)fn(on);
    },
    animate(motion,time){
      if(!active)return;
      veil.rotation.set(.15*motion.trail+.03*sin(time*2),.11*motion.bun,.13*motion.left);
    }
  };
}
