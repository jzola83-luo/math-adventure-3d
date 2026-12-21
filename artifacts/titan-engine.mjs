import assert from 'node:assert/strict';
import {Trial} from '../coop/trial.js';
import {Duel} from '../coop/duel.js';
import {Arena} from '../coop/arena.js';
import {victims,gravityHit,toss,charge,looseObjects,cargo} from '../hero/gravity.js';
for(const mode of ['trial','duel','adventure']){
 const team=['magnus','lucien'],pvp=mode==='duel';
 const room=pvp?new Duel(team):mode==='trial'?new Trial(team,{mode:'fight',tier:0,boss:2}):new Arena(team);
 room.phase='fight';room.remaining=90;
 const hero=room.players[0],target=pvp?room.players[1]:room.foes[0];
 hero.p.set(0,0,4);const loc=target.position||target.p;
 loc.set(0,0,-2);
 target.hp=target.max=500;target.hot=0;
 if(!pvp)room.foes=[target];
 const cast=(act='attack',extra={})=>room.input(0,{act,dir:[0,0,-6],epoch:room.epoch,...extra});
 const wait=n=>{for(let j=0;j<n;j++){room.tickPlayer(hero,.05);room.projectiles(.05)}};
 cast('skill');assert(!room.film);
 cast('attack',{meteor:true});wait(17);assert.equal(target.hp,pvp?489:478);
 cast('channel',{on:true});for(let i=0;i<30;i++){room.time+=.05;wait(1)}
 cast('attack',{meteor:true});wait(17);assert.equal(target.hp,pvp?465:430);
 const items=looseObjects(room.data.id,pvp||room.config);
 for(const q of (mode==='adventure'?[...items,...room.zone.items.filter(q=>q.type in cargo)]:items)){
  hero.p.set(q.x,0,q.z);cast('lift',{key:q.key});
  assert.equal(hero.carry,q.type);hero.p.set(0,0,4);
  const hp=target.hp;cast();wait(20);
  assert.equal(hp-target.hp,pvp?Math.round(cargo[q.type]/2):cargo[q.type]);
  assert.equal(hero.carry,null);assert(room.data.used.includes(q.key));
 }
 target.hp=200;hero.gravity=0;wait(1199);cast('skill');assert(!room.film);wait(1);assert.equal(hero.gravity,60);
 loc.z=-4.1;cast('skill');assert(!room.film);loc.z=-4;
 cast('skill');assert(room.film);assert.equal(hero.gravity,0);
 const time=room.time,remaining=room.remaining;
 for(let i=0;i<139;i++){room.step(.05);cast();cast('skill')}
 assert.equal(room.time,time);assert.equal(room.remaining,remaining);assert.equal(hero.cd,0);assert.equal(target.hp,200);
 room.step(.05);assert.equal(target.hp,pvp?145:130);assert(!room.film);
 hero.gravity=60;target.hp=1;cast('skill');for(let i=0;i<140;i++)room.step(.05);
 assert.equal(target.hp,0);if(pvp)assert.equal(room.score[0],1);if(mode==='trial')assert.equal(room.cleared,1);
 console.log(mode,'rock, meteor, lift, timer, radius, pause, survival, finish PASS');
}
assert.equal(charge(0,90,false),0);
assert.equal(toss({x:0,y:0,z:0},[0,0,22],'meteor',()=>false,()=>0).d,13);
const origin={x:0,y:0,z:0},foe={hp:100,position:{x:0,y:0,z:-3}};
assert.equal(victims(origin,[foe],()=>false).length,0);
assert.equal(victims(origin,[foe],()=>true).length,1);
const stone=toss(origin,[0,0,-12],'rock',(x,z)=>z<-2,()=>0);
assert(stone.d<=2);
assert.equal(gravityHit(stone,0,stone.span,[foe],()=>false).length,0);
console.log('Wall tests pass');
