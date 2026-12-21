import {createImpacts} from './impact.js';
import * as T from 'three';
import {sample,bursts} from '../orbs.js';
import {emerald} from './hawthorne.js';

export function orbEffects(scene,world,explode){
 const guide=new T.Group(),live=[],impacts=createImpacts(scene);
 const glow=new T.MeshBasicMaterial({color:0x72ffbe,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide});
 const dot=new T.SphereGeometry(.062,8,6),circle=new T.RingGeometry(.975,1,64);
 const ring=new T.Mesh(circle,glow);ring.rotation.x=-Math.PI/2;guide.add(ring);
 const dots=Array.from({length:26},()=>{const ball=new T.Mesh(dot,glow);guide.add(ball);return ball});
 const source=emerald(new T.Group(),.155);
 scene.add(guide);guide.visible=false;
 function preview(o,ready){
   guide.visible=!!o;if(!o)return;
   glow.color.setHex(!ready?0xff8367:o.kind==='royal'?0xffdd80:0x72ffbe);
   dots.forEach((d,i)=>d.position.fromArray(sample(o,o.stop*i/dots.length)));
   ring.position.fromArray(sample(o,o.stop));ring.position.y=Math.max(world.floorAt(ring.position.x,ring.position.z)+.065,ring.position.y);
   ring.scale.setScalar(o.kind==='royal'?5.3:o.kind==='cluster'?4.2:2.65);
 }
 function launch(o,online,origin){
   const obj=source.clone();scene.add(obj);
   live.push({o,origin,age:0,obj,hits:online?[]:bursts(o,world.floorAt)});
 }
 function update(dt){
   for(let i=live.length-1;i>=0;i--){
     const s=live[i];s.age+=dt;
     const t=s.age/s.o.duration;
     s.obj.position.fromArray(sample(s.o,Math.min(t,s.o.stop)));
     if(s.origin&&t<.18)s.obj.position.lerp(s.origin,(1-t/.18)**2);
     s.obj.rotation.set(t*7,t*12,0);s.obj.visible=t<s.o.stop;
     while(s.hits.length&&s.hits[0].at<=s.age)explode(s.hits.shift());
     if(!s.obj.visible&&!s.hits.length){scene.remove(s.obj);live.splice(i,1)}
   }
   impacts.update(dt);
 }
 function clear(){
   guide.visible=false;
   impacts.clear();
   for(const s of live)scene.remove(s.obj);
   live.length=0;
 }
 return {preview,launch,impact:impacts.impact,update,clear,get visible(){return guide.visible}};
}
