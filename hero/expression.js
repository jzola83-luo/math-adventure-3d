import * as THREE from 'three';

const {clamp, smoothstep} = THREE.MathUtils;

function addShapes(mesh, shapes) {
  const geometry = mesh.geometry;
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = Object.entries(shapes).map(([name, data]) => {
    const attribute = new THREE.BufferAttribute(data, 3);
    attribute.name = name;
    return attribute;
  });
  mesh.updateMorphTargets();
}

// Reconstruct the curved cornea columns by position. glTF can reorder vertices
// during export, so index order is deliberately irrelevant here.
function lidSurface(eye) {
  const positions = eye.geometry.attributes.position;
  const samples = Array.from({length:81}, () => []);
  for (let i=0; i<positions.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(positions,i);
    const column = clamp(Math.round((Math.abs(p.x)*820-14.6)*80/33.9),0,80);
    samples[column].push(p);
  }
  for (const column of samples) column.sort((a,b)=>b.y-a.y);
  return (t,progress) => {
    const column=samples[clamp(Math.round(t*80),0,80)];
    const index=clamp(progress,0,1)*(column.length-1);
    const i=Math.floor(index);
    return column[i].clone().lerp(column[Math.min(i+1,column.length-1)],index-i);
  };
}

function upperLid(eye, lashes, material) {
  const sample=lidSurface(eye);
  const geometry=eye.geometry.clone();
  const p=geometry.attributes.position;
  const colors=geometry.attributes.color;
  const middle=new Float32Array(p.count*3), closed=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const t=clamp((Math.abs(p.getX(i))*820-14.6)/33.9,0,1);
    const start=sample(t,0), end=sample(t,1);
    const fraction=clamp((start.y-p.getY(i))/Math.max(.00001,start.y-end.y),0,1);
    const fold=.0045*Math.sin(t*Math.PI)*(1-fraction);
    p.setXYZ(i,start.x,start.y+fold,start.z+.00046-.28*fold);
    const light=1-.22*fraction;
    colors.setXYZ(i,.84*light,.468*light,.345*light);
    for (const [amount,delta] of [[.5,middle],[1,closed]]) {
      const dest=sample(t,fraction*amount);
      delta[i*3+1]=dest.y-start.y-.00032*fraction*amount;
      delta[i*3+2]=dest.z-start.z+.00022;
    }
  }
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  for(let i=0;i<normals.count;i++){
    if(normals.getZ(i)===0) normals.setXYZ(i,0,0,1);
  }
  const lid=new THREE.Mesh(geometry,material);
  lid.frustumCulled=false;
  eye.parent.add(lid);
  addShapes(lid,{HalfBlink:middle,Blink:closed});
  for(const mesh of lashes) {
    const pos=mesh.geometry.attributes.position;
    const mid=new Float32Array(pos.count*3), down=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const t=clamp((Math.abs(pos.getX(i))*820-14.6)/33.9,0,1);
      const top=sample(t,0);
      for (const [amount,delta] of [[.5,mid],[1,down]]) {
        const dest=sample(t,amount);
        delta[3*i+1]=dest.y-top.y;
        delta[3*i+2]=dest.z-top.z+.00058;
      }
    }
    addShapes(mesh,{HalfBlink:mid,Blink:down});
  }
  return [lid,...lashes];
}

export function createExpression(head) {
  const eyes=[], lashes=[], curls=[], lids=[];
  let face;
  head.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const name=mesh.material.name;
    if(name.includes('glazed blue eye'))eyes.push(mesh);
    if(/velvet lashes|lash fans/.test(name))lashes.push(mesh);
    if(name.includes('cheek and lip'))face=mesh;
    if(/Hair v2|Coiffure|Rose ribbon|Champagne filigree|Pearl|Rose enamel/.test(name))curls.push(mesh);
  });
  const lidSkin=face.material.clone();
  lidSkin.name='Satin eyelid';
  lidSkin.side=THREE.DoubleSide;
  const side=mesh=>Math.sign(mesh.geometry.attributes.position.getX(0));
  for(const eye of eyes)lids.push(...upperLid(eye,lashes.filter(m=>side(m)===side(eye)),lidSkin));
  const p=face.geometry.attributes.position;
  const smile=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++) {
    if(p.getZ(i)<.036)continue;
    const x=p.getX(i), y=p.getY(i);
    const corner=Math.exp(-(((Math.abs(x)-.021)/.012)**2+((y-1.467)/.012)**2));
    smile[3*i]=.0024*corner*Math.sign(x);
    smile[3*i+1]=.0028*corner;
    smile[3*i+2]=.0018*corner;
  }
  addShapes(face,{Smile:smile});
  for(const mesh of curls) {
    const pos=mesh.geometry.attributes.position;
    const shapes=Array.from({length:4},()=>new Float32Array(pos.count*3));
    for(let i=0;i<pos.count;i++){
      const j=i*3,x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      // Anchor the bun at its tie and let the tips of the side locks lag independently.
      const root=smoothstep(-z,.055,.128)*smoothstep(y,1.54,1.633);
      const loose=smoothstep(z,.012,.045)*(1-smoothstep(y,1.393,1.535))**1.45;
      const side=x<0?0:1;
      shapes[side][j]=.031*loose;
      shapes[side][j+1]=.009*loose*Math.sign(x);
      shapes[2][j]=Math.sign(x)*.020*loose;
      shapes[2][j+1]=.017*loose;
      shapes[2][j+2]=-.054*loose;
      shapes[3][j+1]=.014*root;
      shapes[3][j+2]=.005*root;
      for(let k=0;k<2;k++){
        shapes[k][j]+=.009*root;
        shapes[k][j+1]-=.055*(x-.052)*root;
      }
    }
    addShapes(mesh,{Left:shapes[0],Right:shapes[1],Trail:shapes[2],Bounce:shapes[3]});
  }
  return (time,pose,moving,running,phase,turn,recoil,motion,hit)=>{
    const beat=time%(2*Math.PI);
    const blinkAt=t=>smoothstep(t,0,.081)*(1-smoothstep(t,.098,.238));
    const blink=Math.max(.94*hit,blinkAt(beat-1.62),blinkAt(beat-5.34),.13*pose+.18*recoil);
    for (const mesh of lids) {
      mesh.morphTargetInfluences[0]=1-Math.abs(2*blink-1);
      mesh.morphTargetInfluences[1]=Math.max(0,2*blink-1);
    }
    face.morphTargetInfluences[0]=(1-hit)*(1-pose)*(.60+.21*Math.sin(time));
    for(const mesh of curls){
      const m=mesh.morphTargetInfluences;
      m[0]=clamp(motion.left+.33*motion.bun,-1.2,1.2);
      m[1]=clamp(motion.right+.33*motion.bun,-1.2,1.2);
      m[2]=clamp(motion.trail,-.15,1);
      m[3]=clamp(motion.bounce,-1,1);
    }
  };
}
