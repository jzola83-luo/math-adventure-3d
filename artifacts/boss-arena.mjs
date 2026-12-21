import assert from 'node:assert/strict';
import {Arena} from '../coop/arena.js';
for(const finisher of [0,1]){
 const room=new Arena(['lucien','evangeline']);
 for(let id=1;id<=4;id++){
   room.visit(id);
   const boss=room.foes.find(w=>w.boss),seal=room.zone.items.find(q=>q.type==='seal');
   const [first,last]=[room.players[1-finisher],room.players[finisher]];
   room.claim(seal,last);assert(!room.data.seals.includes(id));
   for(const w of room.foes)if(!w.boss)w.hp=0;
   for(const a of room.players)a.p.copy(boss.position).z+=3;
   const states=new Set();
   for(let i=0;i<240;i++){
     if(i===112)room.damage(boss,Math.ceil(boss.max/2),first);
     for(const a of room.players)a.hp=a.max;
     room.step(.05);
     const f=room.snapshot().foes.find(w=>w.key===boss.key);
     assert.equal(f.phase,i>=112?2:1);
     if(f.wind){states.add(f.state);assert(f.target)}
   }
   for(const move of boss.boss.moves)assert(states.has(move));
   for(const a of [first,last]){
     a.p.copy(boss.position);a.p.z+=1.45;a.combo=1;
     const old=boss.hp;room.swing(a,boss.position.clone().sub(a.p).normalize(),false);assert(boss.hp<old);
   }
   while(boss.hp)room.swing(last,boss.position.clone().sub(last.p).normalize(),false);
   assert(room.data.dead.includes(boss.key));
   room.claim(seal,first);room.claim(seal,last);
   assert.equal(room.data.seals.length,id);
   room.visit(0);room.visit(id);assert(!room.foes.some(w=>w.boss));
   console.log(boss.kind,finisher,'passed');
 }
}
