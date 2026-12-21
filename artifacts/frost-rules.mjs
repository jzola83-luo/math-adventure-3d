import {Arena} from '../coop/arena.js';
import {Duel} from '../coop/duel.js';
import assert from 'node:assert/strict';
const room=new Arena(['frost','vale']);
const cast=r=>r.input(0,{act:'skill',epoch:r.epoch});
const w=room.foes[0];w.position.copy(room.players[0].p);w.position.z-=2;
const hp=w.hp;cast(room);cast(room);
assert.equal(w.chill,3);assert.equal(room.snapshot().foes[0].chill,3);assert.equal(w.hp,Math.max(0,hp-54));assert.equal(room.players[0].skill,12);
for(const [distance,hp] of [[2,79],[5,100]]){
 const d=new Duel(['frost','frost']);d.phase='fight';const t=d.players[1];t.p.copy(d.players[0].p);t.p.z-=distance;cast(d);cast(d);assert.equal(t.hp,hp);assert.equal(t.chill,undefined);
}
console.log('PASS')
