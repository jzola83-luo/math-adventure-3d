import assert from 'node:assert/strict';
import {Trial} from '../coop/trial.js';
import {challenge,tiers,stages} from '../coop/challenges.js';

const advance=(room,n)=>{for(let i=0;i<n;i++)room.step(.05)};
const players=['lucien','vale'];
for(const bad of [null,{}, {mode:'rush',tier:4,boss:1},{mode:'fight',tier:'1',boss:2},{mode:'fight',tier:2,boss:5}])assert.equal(challenge(bad),null);
for(let tier=0;tier<tiers.length;tier++){
 const difficulty=tiers[tier];
 const rush=new Trial(players,{mode:'rush',tier,boss:0});
 let sum=0;
 for(let i=0;i<5;i++){
   const w=rush.foes[0],before=rush.epoch;
   assert.equal(rush.phase,'intro');assert.equal(rush.stage,i);
   assert.equal(w.kind,stages[i].kind);
   assert.equal(w.max,Math.round([558,636,682,744,759][i]*difficulty.hp));
   sum+=w.max;
   assert.equal(rush.foes.length,1);
   const [a,b]=rush.players;
   rush.input(0,{act:'skill',epoch:before});assert.equal(a.skill,0);
   advance(rush,70);assert.equal(rush.phase,'fight');
   rush.input(0,{act:'skill',epoch:before-1});assert.equal(a.skill,0);
   rush.input(0,{act:'travel',to:2,epoch:before});assert.equal(rush.vote??null,null);
   assert(rush.wall(stages[i].radius,0,.29));
   rush.damage(w,Math.ceil(.36*w.max),a);assert.equal(w.phase,2);
   rush.damage(w,Math.ceil(.35*w.max),b);assert.equal(w.phase,3);
   b.hp=53; a.hp=91;
   rush.damage(w,9000,b);assert.equal(rush.phase,'clear');
   rush.hurt(b,50);assert.equal(b.hp,53);
   advance(rush,48);assert.equal(rush.cleared,i+1);
   if(i<4){
     assert.equal(a.hp,100);assert.equal(b.hp,73);
     assert(rush.epoch>before);assert(!rush.magic.length&&!rush.shots.length);
   }
 }
 assert.equal(rush.end,'won');assert.equal(rush.summary().grade,'S');
 assert.equal(rush.results.reduce((x,a)=>x+a.damage,0),sum);
 const r=new Trial(players,{mode:'fight',tier,boss:4}),[a,b]=r.players;
 advance(r,70);
 a.hot=0;r.hurt(a,12);assert.equal(a.hp,100-12*difficulty.damage);
 for(let n=0;n<(difficulty.revives??6);n++){
   b.hot=0;r.hurt(b,999);assert(!b.hp);r.input(0,{act:'revive',epoch:r.epoch});assert.equal(b.hp,55);
 }
 if(tier){
   b.hot=0;r.hurt(b,999);r.input(0,{act:'revive',epoch:r.epoch});assert(!b.hp);
   assert.equal(r.remaining,0);
 }else{assert.equal(r.remaining,null);b.hot=0;r.hurt(b,999)}
 assert.equal(r.results[0].revives,difficulty.revives??6);
 a.hot=0;r.hurt(a,999);assert.equal(r.end,'lost');
}
for(let boss=0;boss<stages.length;boss++){
 const room=new Trial(players,{mode:'fight',tier:0,boss});
 advance(room,70);const w=room.foes[0];
 room.damage(w,w.max,room.players[1]);advance(room,48);assert.equal(room.end,'won');
}
console.log('PASS • five choices, three tiers, phase thresholds, carryover, revivals, losses, damage accounting and stale inputs');
