import assert from 'node:assert/strict';
import {Arena} from '../coop/arena.js';
import {Trial} from '../coop/trial.js';
import {pathFraction,limitEnemy} from '../coop/contact.js';
for(const mode of ['adventure','trial']){
 const room=mode==='adventure'?new Arena(['lucien','vale']):new Trial(['lucien','vale'],{mode:'fight',boss:3,tier:1});
 const w=room.foes[0];room.foes=[w];room.phase='fight';
 const z=mode==='trial'?0:23;w.position.set(0,0,z);
 const a=room.players[0],b=room.players[1];
 function enter(hero,x=0){
   hero.p.set(x,0,z+1.28);hero.credit=2.6;
   room.input(hero.i,{epoch:room.epoch,p:[x,0,z-1.28],angle:Math.PI,aim:0,speed:6});
 }
 enter(a);assert(Math.abs(a.p.z-z-w.radius-.255)<1e-5);
 enter(b);assert(b.p.z>z);
 enter(a,1.6);assert(a.p.z<z);
 a.dash=.21;enter(a);assert(a.p.z<z);a.dash=0;
 b.flight=.5;enter(b);assert(b.p.z<z);b.flight=0;
 a.p.set(0,0,z);assert.equal(pathFraction(a.p,0,-.29,[w]),1);
 const from=w.position.clone();from.z+=2;w.position.z-=1;
 limitEnemy(w,from,[a],()=>0);assert(w.position.z>=z+w.radius+.2899);
 w.position.set(0,0,z);w.hp=0;enter(a);assert(a.p.z<z);
 console.log(mode,'PASS • segment crossing, second player, sidestep, dodge, flight, overlap escape, incoming movement, dead enemies');
}
const game=new Arena(['vale','lucien']);
const a=game.players[0],w=game.foes[0];game.foes=[w];
a.p.set(0,0,25);w.position.set(0,0,24.17);const hp=w.hp;
game.input(0,{act:'attack',epoch:game.epoch,dir:[0,0,-1],tip:[0,1.3,23.45]});
game.step(.05);assert(w.hp<hp);console.log('Point blank PASS');
