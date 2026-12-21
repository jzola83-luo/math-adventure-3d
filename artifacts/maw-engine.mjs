import assert from 'node:assert/strict';
import {Duel} from '../coop/duel.js';
import {Arena} from '../coop/arena.js';
import {Trial} from '../coop/trial.js';
const emit=(r,act='attack')=>r.input(0,{act,epoch:r.epoch,dir:[0,0,-1]});
for(const r of [new Arena(['maw','vale']),new Trial(['maw','vale'],{mode:'fight',tier:1,boss:3}),new Duel(['maw','maw'])]){
 const [a,b]=r.players,duel=r instanceof Duel;
 r.phase='fight';emit(r,'skill');assert(!a.beast);
 const w=duel?b:r.foes[0];(duel?w.p:w.position).copy(a.p).z-=1.6;
 if(!duel)w.hp=1000;
 for(let i=0;i<4;i++){a.cd=0;emit(r)}
 assert.equal(a.rage,100);if(duel)assert.equal(b.rage,60);
 emit(r,'skill');assert(a.beast);assert.equal(a.rage,0);
 for(let j=0;j<1800;j++)r.tickPlayer(a,.05);
 assert(r.snapshot().players[0].beast);
 if(!duel){if(r instanceof Trial)r.enter(1);else r.visit(2);assert(a.beast)}
 r.phase='fight';emit(r,'skill');assert(!a.beast);assert.equal(a.rage,0);
 console.log(r.constructor.name,'pass')
}
