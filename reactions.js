import * as T from 'three';

// Reuse one batch for rain kicked up by a stride and shards shed by the court.
export function createReactions(scene){
  const capacity=192, scratch=new T.Object3D(),tint=new T.Color();
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),capacity);
  particles.frustumCulled=false;particles.count=0;scene.add(particles);
  const pool=Array.from({length:capacity},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}));
  let cursor=0;
  function burst(origin,color,n,force=1,water=false,dir=null){
    for(let i=0;i<n;i++){
      const q=pool[cursor++%capacity],a=cursor*2.39996;
      const radius=force*(.8+(cursor%9)*.21);
      q.p.copy(origin);q.v.set(Math.cos(a)*radius,force*(.6+cursor%8*.38),Math.sin(a)*radius);
      if(dir)q.v.addScaledVector(dir,force*(1.3+cursor%4*.53));
      q.life=q.total=water?.26:.42+.03*(cursor%8);q.floor=water?origin.y-.035:0;
      q.size=force*(water?.015:.034);q.color=color;
    }
  }
  function update(dt){
    let i=0;
    for(const q of pool){
      if(q.life<=0)continue;
      q.v.y-=dt*8;q.p.addScaledVector(q.v,dt);q.life-=dt;
      if(q.p.y<q.floor||q.life<=0){q.life=0;continue}
      const scale=q.size*q.life/q.total;
      scratch.position.copy(q.p);scratch.scale.set(scale,scale*2.8,scale);
      scratch.rotation.set(q.life*9,i,q.life*5);scratch.updateMatrix();
      particles.setMatrixAt(i,scratch.matrix);particles.setColorAt(i++,tint.setHex(q.color));
    }
    particles.count=i;particles.instanceMatrix.needsUpdate=true;
    if(i)particles.instanceColor.needsUpdate=true;
  }
  return {burst,update,reset(){for(const p of pool)p.life=0;particles.count=0}};
}
