import assert from 'node:assert/strict';
import {Trial} from '../coop/trial.js';
import {Duel} from '../coop/duel.js';
import {Arena} from '../coop/arena.js';
import {playMove,sweepMove,pathAt,duration} from '../hero/gambit.js';
for(const mode of ['trial','duel','adventure']){
 const team=['percival','lucien'];
 const room=mode==='duel'?new Duel(team):mode==='trial'?new Trial(team,{mode:'fight',tier:0,boss:2}):new Arena(team);
 room.phase='fight';
 const hero=room.players[0],target=mode==='duel'?room.players[1]:room.foes[0];
 hero.p.set(0,0,4);(target.position||target.p).set(0,0,-2);
 target.hp=target.max=500;target.hot=0;
 if(mode!=='duel')room.foes=[target];
 const cast=(act='attack')=>room.input(0,{act,dir:[0,0,-6],epoch:room.epoch});
 const wait=n=>{for(let j=0;j<n;j++){room.tickPlayer(hero,.05);room.projectiles(.05)}};
 for(let i=1;i<=4;i++){
   const old=target.hp;
   cast();cast();assert.equal(hero.combo,i);
   const m=room.snapshot().events.find(e=>e[0]==='gambit');assert.equal(m[1].n,i);
   if(i===2){hero.hot=0;if(mode!=='duel')room.hurt(hero,3);assert.equal(hero.combo,2)}
   if(i===4){assert.equal(hero.cd,.75);wait(14);cast();assert.equal(hero.combo,4);wait(1);assert.equal(hero.cd,0)}
   else wait(15);
   assert.equal(old-target.hp,(mode==='duel'?[9,9,22,19]:[18,18,44,40])[i-1]);
 }
 cast();assert.equal(hero.combo,1);cast('skill');cast('skill');assert.equal(hero.skill,18);assert.equal(hero.chain,4);
 const before=target.hp;wait(22);assert.equal(before-target.hp,mode==='duel'?40:63);
 cast();assert.equal(hero.combo,2);wait(80);cast();assert.equal(hero.combo,1);
 console.log(mode,'passes');
}
for(const rate of [15,30,60,120]){
 const p={x:0,y:0,z:0},m=playMove(p,[0,0,-8],5,()=>false,()=>0);
 const targets=Array.from({length:8},(_,i)=>({position:{x:5*Math.sin(i*Math.PI/4),y:0,z:-8+5*Math.cos(i*Math.PI/4)},hp:100}));
 for(let t=0;t<1.02;t+=1/rate)sweepMove(m,t,t+1/rate,targets,(w,n)=>w.hp-=n,()=>true);
 assert(targets.every(w=>w.hp===75));
}
console.log('Queen rays pass');

for(const [n,range] of [[1,11],[2,11],[3,12],[4,10],[5,14]]){
 const p={x:3,y:0,z:4};
 const place=(dir,wall=()=>false)=>playMove(p,dir,n,wall,()=>0);
 const m=place([30,0,-40]);
 assert.equal(m.d,range);
 assert(Math.abs(Math.hypot(m.x-p.x,m.z-p.z)-range)<1e-6);
 assert.equal(place([0,0,-5]).d,n<=2?range:5);
 assert(place([0,0,-20],(x,z)=>z<0).d<=4);
 if(n<=2){
   assert(Math.abs(range/duration(n)-16/.66)<1e-6);
   const [x,,z]=pathAt(m,1,1);
   assert.equal(x,m.x);assert.equal(z,m.z);
   const targets=[10,13].map(d=>({hp:100,position:{x:p.x,y:0,z:p.z-d}}));
   sweepMove(place([0,0,-16]),0,duration(n),targets,(w,h)=>w.hp-=h,()=>true);
   assert.deepEqual(targets.map(w=>w.hp),[82,100]);
 }
}
console.log('Range limits, wall clipping, pawn speed and damage reach pass');
