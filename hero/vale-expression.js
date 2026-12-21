import {MathUtils} from 'three';

export function fitPortrait(head,sculpt){
  // The body asset retains the neck below the standalone sculpt.
  const retired=[];
  head.traverse(m=>{
    if(!m.isMesh)return;
    if(m.material.name.startsWith('Skin')) {
      m.material=m.material.clone();
      // The old ear shells and neck share a primitive. Filter only this rig's triangles.
      const g=m.geometry=m.geometry.clone(),p=g.attributes.position;
      const triangles=[];
      for(let i=0;i<g.index.count;i+=3){
        if(p.getY(g.index.getX(i))<1.47)triangles.push(g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2));
      }
      g.setIndex(triangles);
      m.material.color.multiply({r:.59,g:.45,b:.44});
    }else retired.push(m);
  });
  retired.forEach(m=>m.removeFromParent());
  const keys=[];
  sculpt.traverse(m=>{
    if(!m.isMesh)return;
    m.castShadow=true;
    if(m.morphTargetDictionary)keys.push(m);
  });
  head.add(sculpt);
  return (time,pose,recoil,motion,hit)=>{
    const beat=time%(2*Math.PI);
    const blink=t=>MathUtils.smoothstep(t,0,.081)*(1-MathUtils.smoothstep(t,.098,.238));
    const closed=Math.max(.94*hit,blink(beat-1.62),blink(beat-5.34),.12*pose+.18*recoil);
    for(const m of keys){
      const d=m.morphTargetDictionary,w=m.morphTargetInfluences;
      if('Blink' in d)w[d.Blink]=closed;
      if('Focus' in d)w[d.Focus]=Math.max(pose,hit);
      if('Smile' in d)w[d.Smile]=(1-hit)*(1-pose)*(.14+.12*Math.sin(time));
      if('Trail' in d)w[d.Trail]=MathUtils.clamp(motion.trail+.3*(m.name==='TendrilL'?motion.left:motion.right),-.15,1);
    }
  };
}
