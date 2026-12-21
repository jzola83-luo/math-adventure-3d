import {limitEnemy} from './coop/contact.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
import {bosses} from './coop/bosses.js';
import {bossModel} from './boss-model.js';
import {stats,decide} from './coop/ai.js';
const cache=new Map();
const dark=0x171624,steel=0x596073,gold=0xdba363;
const armor=new T.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.42,flatShading:true});
function sculpt(kind){
 if(cache.has(kind))return cache.get(kind);
 const king=kind==='king',rogue=kind==='stalker',mage=kind==='sentinel';
 const warden=kind==='warden',harrier=kind==='harrier';
 const cloth=warden?0x59241d:harrier?0x07524d:king?0x981634:rogue?0x572b76:mage?0x155575:0x772a20;
 const plate=warden?0x986239:harrier?0x239780:king?0x433149:rogue?0x342947:mage?0x386789:steel;
 let parts=[];
 function part(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const g=shape.index?shape.toNonIndexed():shape;g.scale(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   const colors=new Float32Array(g.attributes.position.count*3),c=new T.Color(color);
   for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
 }
 const cone=(...a)=>part(new T.ConeGeometry(.5,1,8),...a);
 const drum=(...a)=>part(new T.CylinderGeometry(.5,.39,1,10),...a);
 const gem=(...a)=>part(new T.SphereGeometry(.5,8,5),...a);
 const box=(...a)=>part(new T.BoxGeometry(),...a);
 const finish=()=>{const g=mergeGeometries(parts);parts=[];return g};
 drum(dark,0,1,0,.6,.68,.47);
 drum(plate,0,1.29,0,.81,.51,.54);
 drum(gold,0,.99,0,.62,.085,.51);
 for(let j=0;j<3;j++)drum(plate,0,.94-j*.09,0,.68+j*.05,.105,.54,Math.PI);
 for(const s of [-1,1]){
   box(gold,s*.147,1.3,.25,.045,.39,.045,0,0,-s*.77);
   cone(cloth,s*.25,.81,-.28,.57,1.45,.23,.22,0,s*.18);
   gem(plate,s*.41,1.45,0,.43,.33,.55);
   drum(gold,s*.41,1.39,0,.45,.047,.54);
   if(!rogue)cone(gold,s*.52,1.62,0,.135,.4,.15,0,0,-s*.43);
 }
 drum(cloth,0,1.55,0,.63,.17,.53);
 gem(rogue?cloth:plate,0,1.79,0,.55,.59,.51);
 drum(dark,0,1.78,.092,.47,.236,.39);
 box(gold,0,1.87,.258,.49,.042,.07);
 cone(plate,0,1.69,.259,.17,.29,.12,Math.PI);
 if(warden){
   // Flared bell helm and stepped brass pauldrons.
   drum(plate,0,2.01,0,.65,.36,.59,Math.PI);
   drum(gold,0,1.89,0,.79,.075,.69);
   part(new T.TorusGeometry(.095,.034,6,16),gold,0,2.23,0,1,1,1);
   for(const s of [-1,1]){
     for(let i=0;i<3;i++)drum(i===2?gold:plate,s*(.49+i*.035),1.57-i*.101,0,.48+i*.12,.155,.69,Math.PI);
     box(gold,s*.17,1.18,.29,.066,.57,.055);
   }
 }else if(harrier){
   for(const s of [-1,1]){
     for(let i=0;i<5;i++){
       const a=s*(.6+i*.18);
       cone(i%2?plate:cloth,s*(.48+i*.07),1.89-i*.145,-.18,.205,1.23-i*.09,.12,-.2,0,-a);
       gem(0x76ffdf,s*(.48+i*.07),1.89-i*.145,-.09,.083,.083,.08);
     }
     cone(gold,s*.22,2.03,0,.12,.56,.19,0,0,-s*.45);
   }
   cone(gold,0,1.71,.318,.18,.31,.16,1.97);
 }else if(king||mage){
   drum(gold,0,1.99,0,.59,.13,.53);
   for(let j=0;j<9;j++)cone(gold,.26*Math.sin(j*.698),2.16,.23*Math.cos(j*.698),.115,j%2?.32:.49,.12);
   part(new T.TorusGeometry(.56,.028,6,32),gold,0,1.83,-.26,1,1,1);
 }else if(rogue)cone(cloth,0,2,-.11,.61,.49,.57,-.53);
 else cone(cloth,0,2.08,-.095,.22,.54,.31,-.67);
 const torso=finish();
 drum(dark,0,-.26,0,.24,.53,.23);gem(plate,0,-.45,.04,.28,.27,.29);
 drum(gold,0,-.35,0,.255,.07,.26);gem(dark,0,-.58,.07,.23,.22,.27);
 if(warden){
   drum(plate,0,-.51,0,.39,.42,.4,Math.PI);
   drum(gold,0,-.69,0,.43,.085,.45);
 }
 const arm=finish();
 drum(dark,0,-.23,0,.28,.47,.25);drum(plate,0,-.56,0,.279,.4,.29);
 gem(gold,0,-.4,.12,.18,.19,.12);box(dark,0,-.75,.065,.25,.18,.38);
 const leg=finish();
 const result={torso,arm,leg};cache.set(kind,result);return result;
}
const eyeGeo=new T.OctahedronGeometry(1),ringGeo=new T.RingGeometry(.94,1,48);
const warning=new T.MeshBasicMaterial({color:0xff394d,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
const healthBar=new T.SpriteMaterial({color:0xff795e,depthWrite:false});
export function foe(kind,x,z,seed){
 const [max,radius,speed,color]=stats[kind],king=kind==='king',rogue=kind==='stalker';
 const root=new T.Group(),body=new T.Group(),boss=bosses[kind],model=boss?null:sculpt(kind);
 root.position.set(x,0,z);root.add(body);
 body.scale.setScalar(king?1.85:rogue?.86:1);
 const shine=new T.MeshBasicMaterial({color}),arms=[],legs=[];
 function add(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=m===armor;body.add(o);return o}
 const rig=boss?bossModel(body,kind,shine):null;
 if(!boss){
 add(model.torso,armor,0,0,0);
 for(const s of [-1,1]){
   const eye=add(eyeGeo,shine,s*.113,1.797,.291);eye.scale.set(.109,.038,.038);eye.rotation.z=s*.17;
   arms.push(add(model.arm,armor,s*.431,1.38,0));
   legs.push(add(model.leg,armor,s*.169,.84,0));
 }
 }
 const core=add(eyeGeo,shine,0,boss?1.75:1.29,boss?.48:.295);core.scale.set(.112,.172,.07);
 const bar=new T.Sprite(healthBar);bar.position.y=2.59;bar.scale.set(.92,.056,1);bar.visible=false;body.add(bar);
 const mark=new T.Mesh(ringGeo,warning);mark.rotation.x=-Math.PI/2;mark.visible=false;root.add(mark);
 return {kind,boss,rig,king,root,body,arms,legs,core,mark,bar,shine,color,max,hp:max,radius,speed,seed,
 home:root.position.clone(),target:v(),memory:v(),phase:1,state:'patrol',cool:1.4,wind:0,alert:0,hurt:0,step:0,turn:0};
}
export function think(w,dt,time,ctx){
 w.position=w.root.position;
 w.yaw=w.body.rotation.y;
 const before=w.position.clone();
 const moving=decide(w,dt,time,ctx);
 limitEnemy(w,before,ctx.heroes,ctx.floorAt);
 w.body.rotation.y=w.yaw;
 animateFoe(w,time,moving);
}
export function animateFoe(w,time,moving){
 const king=w.king,rogue=w.kind==='stalker',fast=w.phase>=2;
 w.mark.visible=w.wind>0&&w.area>0;
 if(w.wind){
   w.mark.position.subVectors(w.target,w.root.position);w.mark.position.y+=.065;
   w.mark.scale.setScalar(w.area*(1+.06*Math.sin(time*24)));
 }
 const swing=moving?Math.sin(w.step)*.55:0;
 w.body.position.y=.02+.046*Math.abs(swing)+(w.kind==='harrier'?.14+.12*Math.sin(time*4):w.kind==='sentinel'?.16+.09*Math.sin(time*3):0);
 const flinch=Math.sin(Math.PI*w.hurt/.25)*Math.sqrt(w.hurt/.25);
 w.body.rotation.order='YXZ';
 const staggered=w.state==='stagger';
 const weight=w.boss||king?.105:staggered?.52:.23;
 w.body.position.y-=staggered?.085*flinch:0;
 w.body.rotation.x=(rogue?.22:0)-flinch*weight;
 w.body.rotation.z=(w.lean||0)*flinch*weight*.58;
 w.legs.forEach((l,i)=>{l.rotation.x=i?swing:-swing;w.arms[i].rotation.x=w.wind?(w.kind==='warden'?-2.8+1.4*Math.max(0,1-w.wind/.2): -1.55):staggered?flinch*(i?.77:.52):(i?-swing:swing)*.65});
 w.shine.color.setHex(w.hurt?0xffffff:w.wind?0xff2145:w.poison?0xbe44ff:w.chill>0?0x75ecff:fast?0xff991a:w.color);
 w.core.scale.setScalar(w.wind?.22+.05*Math.sin(time*22):.126);
 w.rig?.animate(w,time,moving);
 w.bar.visible=!king&&!w.boss&&w.hp<w.max;w.bar.scale.x=.92*w.hp/w.max;
}
