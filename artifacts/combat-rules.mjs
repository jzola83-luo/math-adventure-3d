import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {stagger,recoilStep} from '../coop/reaction.js';
import {windup,followThrough,stroke,CONTACT} from '../hero/phrasing.js';
import {Arena} from '../coop/arena.js';
import {recovery} from '../hero/shot-timing.js';
import {decide} from '../coop/ai.js';

for(const id of ['maw','lucien','evangeline'])for(const chain of [1,2,3]){
 const length=followThrough(id,chain);
 assert(length<recovery(id,chain));
 assert(windup(id,chain,true)<=.20);
 assert.equal(stroke(id,chain,0,.6),CONTACT*.6);
 assert.equal(stroke(id,chain,length,0),CONTACT);
 assert(stroke(id,chain,.025,0)>.9);
 assert.equal(stroke(id,chain,0,0),0);
}
const target=(kind='knight')=>({kind,king:kind==='king',hp:120,wind:0,position:new Vector3(),cool:0,area:0});
const origin=new Vector3(-1,0,0);
const floorAt=()=>0;
const move=(p,x,z)=>{p.x+=x;p.z+=z};
const simulate=(dt,ctx={move,floorAt})=>{
 const w=target();stagger(w,origin,60);
 for(let i=0;i<Math.ceil(1/dt);i++)recoilStep(w,dt,ctx);
 assert(!w.reaction&&!w.resist);
 return w.position.x;
};
for(const rate of [15,20,30,60,120]){
 assert(Math.abs(simulate(1/rate)-.46)<1e-6);
 assert(simulate(1/rate,{move:(p,x)=>{if(p.x+x<.18)p.x+=x},floorAt})<.18);
 assert(simulate(1/rate,{move,floorAt:x=>x<.19?0:-4})<.19);
}
for(const type of ['king','collector','merchant','queen','oracle']){
 const w=target(type);w.wind=.8;stagger(w,origin,85);
 assert.equal(w.wind,.8);assert(!w.reaction);
}
const w=target('warden');w.wind=.82;w.area=2;
stagger(w,origin,25);assert(!w.reaction);
stagger(w,origin,55);assert(!w.reaction);
stagger(w,origin,78);assert(w.reaction);assert.equal(w.wind,0);assert.equal(w.area,0);
const hit=w.reaction;stagger(w,new Vector3(1,0,0),80);assert.equal(w.reaction,hit);
const light=target();stagger(light,origin,6);assert(!light.reaction);
light.wind=.1;stagger(light,origin,35);assert.equal(light.wind,.1);
const a=new Arena(['lucien','vale']),foe=a.foes.find(f=>f.kind==='knight');
foe.position.set(0,0,23);a.players[0].p.set(0,0,25);
a.input(0,{act:'attack',epoch:a.epoch,dir:[0,0,-1]});
assert.equal(foe.state,'stagger');
const snap=a.snapshot();assert.equal(snap.foes.find(f=>f.key===foe.key).state,'stagger');
assert.deepEqual(snap.events.find(e=>e[0]==='hit')[4],[0,0,25]);
const prev=foe.hp;
a.input(0,{act:'attack',epoch:a.epoch,dir:[0,0,-1]});
assert.equal(foe.hp,prev);
a.step(.05);assert(foe.position.z<23);
console.log('PASS • contact, recovery, displacement at 15–120 Hz, walls, ledges, resistance, bosses, room snapshots and cooldown');
