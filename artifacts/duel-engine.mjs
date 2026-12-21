import {Duel} from '../coop/duel.js';
import {Arena} from '../coop/arena.js';
import assert from 'node:assert/strict';
const tick=(room,seconds)=>{for(let j=0;j<Math.round(seconds*20);j++)room.step(.05)};
function emit(r,i,act='attack',dir=[0,0,-15],other={}){
 const a=r.players[i];
 r.input(i,{epoch:r.epoch,angle:Math.PI,aim:1,speed:0,p:a.p.toArray(),act,dir,...other});
}
function fight(h1,h2='vale'){
 const r=new Duel([h1,h2]);
 assert.equal(r.snapshot().foes.length,0);emit(r,0);assert.equal(r.players[0].cd,0);
 tick(r,4);assert.equal(r.phase,'fight');return r;
}
for(const id of ['lucien','alistair','vale']){
 const r=fight(id,id),[a,b]=r.players;
 assert.equal(a.hp,b.hp);
 emit(r,0,'travel',undefined,{to:1});assert.equal(r.data.id,0);
 emit(r,0,'',undefined,{p:[0,2,-6]});assert.equal(a.p.z,7.5);
 emit(r,0,'',undefined,{p:[0,4,7.5]});assert.equal(a.p.y,0);
 emit(r,0,'attack',undefined,{epoch:0});assert.equal(a.cd,0);
 emit(r,0);const cd=a.cd;assert(cd>0);tick(r,.1);emit(r,0);assert(a.cd<cd);
}
{
 const r=fight('lucien'),[a,b]=r.players;
 a.p.z=1;b.p.z=-1;emit(r,0);assert.equal(b.hp,80);
 tick(r,.7);emit(r,1,'dash');emit(r,0);assert.equal(b.hp,80);
 tick(r,.75);emit(r,0);assert.equal(b.hp,48);
 emit(r,0,'skill');assert.equal(b.hp,20);
 tick(r,1.3);emit(r,0);assert.equal(r.phase,'result');assert.deepEqual(r.score,[1,0]);
 tick(r,3);assert.equal(r.epoch,2);assert.equal(b.hp,100);assert.equal(a.p.z,-7.5);
 tick(r,4);for(let j=0;j<7;j++){emit(r,1,'attack',[0,0,-1]);tick(r,1.25)}
 assert.deepEqual(r.score,[1,1]);tick(r,7);assert.equal(r.epoch,3);
}
{
 const r=fight('vale'),[a,b]=r.players;
 a.p.x=b.p.x=-4;emit(r,0);tick(r,1);assert.equal(b.hp,100);
 a.p.x=b.p.x=0;emit(r,1,'skill');emit(r,0);tick(r,1);assert.equal(b.hp,100);
 tick(r,.5);emit(r,0);tick(r,1);assert.equal(b.hp,77);
}
{
 const r=fight('alistair'),[a,b]=r.players;
 emit(r,0);tick(r,1.45);assert.equal(b.hp,50);
 tick(r,.45);emit(r,0,'attack',undefined,{royal:true});tick(r,2.5);
 assert.equal(b.hp,0);assert.deepEqual(r.score,[1,0]);
}
{
 const r=fight('vale');tick(r,90);assert.equal(r.phase,'sudden');
 emit(r,0);tick(r,1);assert.deepEqual(r.score,[1,0]);
 tick(r,7);r.players[0].p.z=0;tick(r,102);assert.equal(r.end,'finished');assert.deepEqual(r.score,[2,0]);
}
{
 const r=fight('lucien');tick(r,102);assert.equal(r.phase,'result');assert.deepEqual(r.score,[0,0]);tick(r,3);assert.equal(r.phase,'countdown');
}
assert.deepEqual(new Arena(['lucien','alistair']).players.map(a=>a.hp),[100,140]);
console.log('PASS: all hero kits, cover, dodges, cooldowns, mirror HP, phase locks, draw, deciding round, sudden death, PvE HP');
