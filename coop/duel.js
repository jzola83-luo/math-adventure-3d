import {gain,blow} from '../hero/rage.js';
import {exposed} from '../hero/poison.js';
import {drain} from '../hero/blood.js';
import {Vector3} from 'three/src/math/Vector3.js';
import {Arena} from './arena.js';
import {KIT,SPAWN,blocked} from '../duel/rules.js';
import {inBurst} from '../orbs.js';

// No expedition, AI, revives, treasure, armour multiplier or client-declared hits.
export class Duel extends Arena {
 constructor(heroes){
   super(heroes,false);
   this.score=[0,0];this.foes=[];this.zone={items:[]};this.next();
 }
 next(){
   this.epoch++;this.phase='countdown';this.remaining=4;this.winner=null;
   this.radius=null;this.magic=[];this.shots=[];this.events=[];
   this.resetPlayers();
   for(const a of this.players){
     a.hp=a.max=KIT[a.hero].hp;
     const south=(this.epoch+a.i)%2===1;
     a.p.set(0,0,south?SPAWN:-SPAWN);a.yaw=south?Math.PI:0;
     a.history=[];a.moved=this.time;a.hot=0;
   }
 }
 floor(){return 0}
 wall(...args){return blocked(...args)}
 get fighting(){return this.phase==='fight'||this.phase==='sudden'}
 input(i,m){
   if(!this.fighting||this.end||m.epoch!==this.epoch)return;
   if(m.act&&!['channel','lift','skill','jump','dash','attack'].includes(m.act))return;
   super.input(i,m);
 }
 move(a,m){
   // Vertical motion is computed from server jump / flight timers.
   if(!Array.isArray(m.p)||m.p.length!==3||!m.p.every(Number.isFinite))return;
   if(Math.hypot(m.p[0]-a.p.x,m.p[2]-a.p.z)>a.credit){a.correction++;return}
   super.move(a,{...m,p:[m.p[0],a.p.y,m.p[2]]});
 }
 strike(a,power){
   const target=this.players[1-a.i];
   if(!this.fighting||target.dash||target.flight||!target.hp)return;
   const damage=this.phase==='sudden'?target.hp:Math.min(target.hp,power);
   if(a.moon)a.hp=drain(a.hp,a.max,damage);
   gain(a,25);gain(target,15);
   target.hp-=damage;this.events.push(['duelHit',target.i,damage,a.i]);
   if(!target.hp)this.finishRound(a.i);
 }
 swing(a,dir,pulse){
   const t=this.players[1-a.i],kit=KIT[a.hero];
   const strike=a.hero==='maw'?blow(a,pulse,true):null;
   const inArc=p=>Math.abs(a.p.y-p.y)<1.85&&a.p.distanceTo(p)<(strike?strike.range:pulse?4.25:kit.reach)&&
     (pulse||strike?.radial||dir.dot(p.clone().sub(a.p).normalize())>.38)&&this.clear(a.p,p);
   // Accommodate one 100ms snapshot interval, never through new cover or dodge.
   if(inArc(t.p)||(this.clear(a.p,t.p)&&t.history.some(inArc)))
     this.strike(a,strike?strike.power:pulse?kit.pulse:kit.slashes[a.combo]);
 }
 spray(a,dir){
   const rival=this.players[1-a.i];
   if(exposed(a.p,dir,rival.p,a.echo)&&this.clear(a.p,rival.p))this.strike(a,KIT.doctor.spray);
 }
 freeze(a){
   const rival=this.players[1-a.i];
   if(a.p.distanceTo(rival.p)<=4&&this.clear(a.p,rival.p))this.strike(a,21);
 }
 blast(a,b){
   if(!this.fighting)return;
   this.events.push(['bloom',b]);
   const t=this.players[1-a.i],k=KIT.alistair;
   if(inBurst(b,t.p)&&this.clear(new Vector3(b.x,b.y,b.z),t.p))
     this.strike(a,!b.kind?k.step:!b.secondary?k.orb:b.kind==='royal'?k.barrage:k.cluster);
 }
 // Use the validated caster position, independent of the rendered pose.
 castOrigin(a){return a.p.clone().add(new Vector3(0,1.28,0))}
 advance(b,dt){
   const k=KIT[this.players[b.owner].hero],t=this.players[1-b.owner],p=b.p;
   const steps=Math.ceil(dt*k.velocity/.14);b.life-=dt;
   for(let j=0;j<steps;j++){
     p.addScaledVector(b.dir,dt*k.velocity/steps);
     if(this.wall(p.x,p.z,.04,p.y)||p.y<0)return false;
     if(Math.hypot(p.x-t.p.x,p.z-t.p.z)<.51&&p.y>=t.p.y&&p.y<t.p.y+1.96){
       this.strike(this.players[b.owner],b.echo?5:k.base+Math.round(k.bonus*Math.min(1,p.distanceTo(b.origin)/14)));
       return false;
     }
   }
   return b.life>0;
 }
 finishRound(winner){
   this.winner=winner;this.phase='result';this.remaining=3;
   if(winner!==null&&++this.score[winner]===2)this.end='finished';
 }
 step(dt){
   if(this.end||this.advanceFilm(dt))return;
   this.time+=dt;this.remaining=Math.max(0,Math.round((this.remaining-dt)*1000)/1000);
   if(!this.fighting){
     if(!this.remaining){
       if(this.phase==='result')this.next();
       else {this.phase='fight';this.remaining=90}
     }
     return;
   }
   for(const a of this.players){
     this.tickPlayer(a,dt,5.9*KIT[a.hero].speed);
     if(this.time-a.moved>.35)a.speed=0;
     a.p.y=1.5*Math.sin(a.jump*Math.PI/.68)+2.35*Math.sin(a.flight*Math.PI/1.35);
     a.history.push(a.p.clone());if(a.history.length>3)a.history.shift();
   }
   this.projectiles(dt);
   if(!this.fighting)return;
   if(this.phase==='fight'&&!this.remaining){this.phase='sudden';this.remaining=20}
   if(this.phase==='sudden'){
     this.radius=17*this.remaining/20;
     const out=this.players.map(a=>Math.hypot(a.p.x,a.p.z)>this.radius);
     if(out[0]||out[1]||!this.remaining)this.finishRound(out[0]===out[1]?null:out[0]?1:0);
   }
 }
 snapshot(){
   const s=super.snapshot();
   s.duel={phase:this.phase,remaining:this.remaining,score:[...this.score],winner:this.winner,radius:this.radius};
   return s;
 }
}
