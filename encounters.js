export {makeAudio} from './sound/mix.js';
import * as T from 'three';

const shell = new T.MeshStandardMaterial({color:0x303239,metalness:.7,roughness:.32});
const gold = new T.MeshStandardMaterial({color:0xab8257,metalness:.64,roughness:.37});
const pale = new T.MeshStandardMaterial({color:0xa4a7a0,metalness:.58,roughness:.34});
const pink = new T.MeshBasicMaterial({color:0xff626b});
const aqua = new T.MeshBasicMaterial({color:0x8ff9e4});
const mesh=(parent,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o};
const ring=(r,t,n=28)=>new T.TorusGeometry(r,t,7,n);
export function bell(x,z,index){
  const root=new T.Group(); root.position.set(x,0,z);
  for(const [rb,rt,h,y] of [[.95,.83,.16,.08],[.70,.53,.20,.26],[.36,.22,.98,.82]]){
    mesh(root,new T.CylinderGeometry(rt,rb,h,8),shell,0,y,0);
  }
  const cradle=mesh(root,ring(.59,.055),gold,0,1.62,0);
  const shape=[new T.Vector2(.02,.27),new T.Vector2(.19,.20),new T.Vector2(.22,-.04),new T.Vector2(.34,-.25),new T.Vector2(.36,-.28),new T.Vector2(.30,-.29)];
  const brass=new T.MeshStandardMaterial({color:0xc39852,emissive:0x775119,emissiveIntensity:.4,metalness:.63,roughness:.3,side:T.DoubleSide});
  const cup=mesh(root,new T.LatheGeometry(shape,24),brass,0,1.67,0);
  mesh(cup,new T.SphereGeometry(.074,10,8),gold,0,-.25,0);
  const rune=mesh(root,ring(.85,.022),aqua,0,.16,0);rune.rotation.x=-Math.PI/2;
  return {root,cradle,cup,rune,index,awake:false};
}
