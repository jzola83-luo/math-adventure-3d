import {Arena} from '../coop/arena.js';
import assert from 'node:assert/strict';
const room=new Arena(['lucien','vale']);
const [knight,mage]=room.players;
const emit=(a,act,values={})=>room.input(a.i,{epoch:room.epoch,angle:Math.PI,aim:1,speed:0,p:a.p.toArray(),act,...values});
emit(knight,'',{p:[0,0,-32]});assert.equal(knight.p.z,25);
room.hurt(mage,100);assert.equal(mage.hp,100); // spawn protection
for(let i=0;i<22;i++)room.step(.05);
room.hurt(mage,100);assert.equal(mage.hp,0);
emit(knight,'revive');assert.equal(mage.hp,55);
const hits=[0,0];
function advance(){
 for(const a of room.players){
  const enemies=room.foes.filter(w=>w.hp&&room.clear(a.p,w.position));
  const foe=enemies.sort((u,v)=>u.position.distanceTo(a.p)-v.position.distanceTo(a.p))[0];
  if(!foe)continue;
  const dir=foe.position.clone().sub(a.p).normalize().toArray();
  const d=foe.position.distanceTo(a.p);
  if(a===knight&&d<4.25&&!a.skill)emit(a,'skill');
  else if(!a.cd&&d<(a===mage?18:2.8))emit(a,'attack',{dir,tip:[a.p.x,1.2,a.p.z]});
 }
 room.step(.05);
 const snapshot=room.snapshot();
 for(const [type,k,n,i] of snapshot.events)if(type==='hit')hits[i]+=n;
 if(room.end==='lost')throw Error('lost');
}
function travel(list){
 for(const [x,z] of list){
  for(let j=0;j<280;j++){
   let done=true;
   for(const a of room.players){
    if(!a.hp)continue;
    const d=Math.hypot(x-a.p.x,z-a.p.z);
    if(d<.22)continue;
    done=false;
    const f=Math.min(.28/d,1);
    emit(a,null,{p:[a.p.x+(x-a.p.x)*f,0,a.p.z+(z-a.p.z)*f]});
   }
   if(done||room.end)break;
   if(j===279)throw Error(JSON.stringify({x,z,pos:room.players.map(a=>a.p)}));
   advance();
  }
 }
}
travel([[0,20],[0,13],[-12,12],[-12,8.65],[0,8.65],[0,-2],[13,-3],[13,-9],[-1,-11],[-1,-20],[-9,-22],[0,-21]]);
assert.equal(room.data.bells.length,3);
for(let i=0;i<500&&!room.data.king;i++)advance();
console.log(hits,room.players.map(a=>a.hp),room.foes.map(a=>[a.key,a.hp]));
assert.ok(hits[0]&&hits[1]);assert.ok(room.data.king);
travel([[0,-32]]);assert.equal(room.end,'won');
console.log('Victory, movement checks and revival passed');
