import {Duel} from '../coop/duel.js';
import {Arena} from '../coop/arena.js';
import assert from 'node:assert/strict';
const act=(r,act='attack')=>r.input(0,{epoch:r.epoch,act,dir:[0,0,-1]});
for(const [x,z,boost,hit] of [[0,4,false,true],[0,5,false,false],[0,5,true,true],[0,7,true,false],[3,2,false,false],[0,-1,false,false]]){
 const r=new Duel(['doctor','doctor']);r.phase='fight';const [a,b]=r.players;
 b.p.copy(a.p);b.p.x+=x;b.p.z-=z;
 if(boost)act(r,'skill');
 act(r);act(r);assert.equal(b.hp,hit?91:110);assert.equal(a.cd,.88);assert.equal(r.shots.length,0);
}
const r=new Arena(['doctor','vale']);const w=r.foes[0],a=r.players[0];w.position.copy(a.p);w.position.z-=3;
const before=w.hp;act(r);assert.equal(w.hp,before-35);assert.equal(r.snapshot().events.filter(x=>x[0]==='spray').length,1);
for(let j=0;j<33;j++)r.step(.05);
assert.equal(w.hp,before-53);assert(!w.poison);assert.equal(r.shots.length,0);
console.log('Doctor cone, skill, cooldown, poison and duel damage passed')
