import * as T from 'three';

// Sample the moving edge in character space, then taper older samples.
export function ribbon(root,edge,length,tint){
 const count=20,geo=new T.BufferGeometry(),indices=[];
 const position=new T.BufferAttribute(new Float32Array(count*6),3);
 const color=new T.BufferAttribute(new Float32Array(count*6),3);
 const samples=Array.from({length:count},()=>({point:new T.Vector3(),base:new T.Vector3(),age:1}));
 for(let i=0;i<count-1;i++){const k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3)}
 geo.setIndex(indices);geo.setAttribute('position',position);geo.setAttribute('color',color);
 const mat=new T.MeshBasicMaterial({color:tint,vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
 const mesh=new T.Mesh(geo,mat);root.add(mesh);mesh.frustumCulled=false;mesh.visible=false;
 const inner=new T.Vector3();
 return (dt,intensity)=>{
   if(!intensity){
     if(mesh.visible)for(const s of samples)s.age=1;
     mesh.visible=false;return;
   }
   for(const s of samples)s.age+=dt;
   const head=samples.pop();samples.unshift(head);head.age=0;
   root.worldToLocal(edge.localToWorld(head.point.set(0,-length,0)));
   root.worldToLocal(edge.localToWorld(head.base.set(0,-length*.48,0)));
   let n=0;
   for(const s of samples){
     const fade=1-s.age/.125;if(fade<=0)break;
     inner.lerpVectors(s.point,s.base,fade);
     position.setXYZ(n,s.point.x,s.point.y,s.point.z);position.setXYZ(n+1,inner.x,inner.y,inner.z);
     color.setXYZ(n,fade,fade,fade);color.setXYZ(n+1,0,0,0);n+=2;
   }
   mat.opacity=.88*intensity;
   geo.setDrawRange(0,(n-2)*3);mesh.visible=true;
   position.needsUpdate=color.needsUpdate=true;
 };
}
