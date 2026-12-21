import {GRAVITY,cargo,charge,looseObjects,toss,gravityHit,victims} from '../hero/gravity.js';
import {playMove,sweepMove,duration,windowTime,queenTime} from '../hero/gambit.js';
import {castStart,pathFraction,limitEnemy} from './contact.js';
import {stagger} from './reaction.js';
import {maw,gain,shift,blow} from '../hero/rage.js';
import {exposed,gas,infect,poisonTick} from '../hero/poison.js';
import {BLOOD,drain} from '../hero/blood.js';
import {recovery,CHAIN_WINDOW,RELOAD,PILOT,wingShot} from '../hero/shot-timing.js';
import {spell,bursts,inBurst,hpFor} from '../orbs.js';
// Headless room simulation. Clients predict their own motion, the room resolves
// collisions, ability budgets, hits, shared discoveries and all enemy behaviour.
import {Vector3} from 'three/src/math/Vector3.js';
import {decide,stats} from './ai.js';
import {visitors} from './spawns.js';
import zones from './layout.json' with {type:'json'};
const v=(...n)=>new Vector3(...n);
const bells=[[-12,12],[13,-3],[-9,-22]],relics=[[-15,22.4],[15.4,14.6],[-17.8,-18.8]];
const round=n=>Math.round(n*1000)/1000;
const point=p=>p.toArray().map(round);
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;
const valid=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<100);
import {bosses} from './bosses.js';
export class Arena {
 constructor(heroes,expedition=true){
   this.players=heroes.map((hero,i)=>({hero,i,p:v(),hp:hpFor(hero),max:hpFor(hero)}));
   this.data={id:0,visited:[],used:[],bells:[],dead:[],relics:[],coins:0,seals:[],king:false};
   this.time=this.epoch=this.serial=0;this.events=[];this.end='';
   if(expedition)this.visit(0);
 }
 visit(id){
   this.epoch++;this.vote=null;
   this.data.id=id;if(!this.data.visited.includes(id))this.data.visited.push(id);
   this.zone=zones[id];this.magic=[];this.foes=[];this.shots=[];
   this.resetPlayers();
   if(id||!this.data.king){
     visitors[id].forEach(([kind,x,z],i)=>this.spawn(kind,x,z,id+'/'+i));
     if(!id&&this.data.bells.length===3)this.spawn('king',0,-28,'king');
     if(id===3&&this.zone.items.some(q=>q.type==='secret'&&this.used(q)))this.spawn('stalker',0,-23,'crypt');
   }
 }
 resetPlayers(){
   this.gambits=[];this.gravityShots=[];this.film=null;
   if(this.config||this.score)this.data.used=[];
   for(const a of this.players)if(a.hero==='magnus'){
     a.gravity=this.score?0:a.gravity||0;a.carry=null;a.channel=null;
   }
   for(const a of this.players){
     a.p.set(a.i?1:-1,0,25);
     if(a.hero==='maw'&&(this.score||a.rage==null)){a.rage=0;a.beast=false}
     Object.assign(a,{yaw:Math.PI,aim:0,swing:0,speed:0,air:0,cd:0,skill:0,dodge:0,jump:0,flight:0,dash:0,combo:0,chain:0,ammo:[0,0,0],hot:1,moon:0,echo:0,cluster:0,credit:.9,correction:0});
   }
 }
 spawn(kind,x,z,key){
   if(this.data.dead.includes(key))return;
   const [hp,radius,speed]=stats[kind],king=kind==='king',position=v(x,this.floor(x,z),z);
   const max=Math.round(hp*(king?1.65:bosses[kind]?1.55:1.25));
   this.foes.push({kind,key,king,boss:bosses[kind],max,hp:max,radius,speed,seed:this.foes.length,position,home:position.clone(),
    yaw:0,target:v(),memory:v(),phase:1,state:'patrol',cool:king?2.5:1.4,wind:0,alert:0,hurt:0,step:0,turn:0,area:0});
 }
 floor(x,z){
   if(!this.data.id&&x>=13&&x<=17.6&&z>=12&&z<=26)return Math.max(0,Math.min(2.4,(26-z)*.4));
   return this.data.id===4&&Math.abs(x)<5.3&&z<14&&z>=-30?Math.min(4.8,(14-z)*.4):0;
 }
 wall(x,z,r,y){
   if(Math.abs(x)>=19.6-r||z<=-35.7+r||z>=31.7-r)return true;
   return this.zone.walls.find(([l,h,t,b,height,key])=>x+r>l&&x-r<h&&z+r>t&&z-r<b&&y<height&&(!key||!this.data.used.includes(key)));
 }
 clear(a,b){
   const steps=Math.ceil(a.distanceTo(b)/.42);
   for(let j=1;j<steps;j++){
     const t=j/steps;
     if(this.wall(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.03,1.2+a.y+(b.y-a.y)*t))return false;
   }
   return true;
 }
 used(q){return this.data.used.includes(q.key)}
 claim(q,a){
   if(this.used(q))return;
   const d=this.data;
   if(q.type==='seal'&&this.foes.some(w=>w.boss&&w.hp))return;
   if(q.type==='vault'&&d.seals.length!==4)return;
   if(q.type==='secret'&&this.zone.items.some(b=>b.type==='brazier'&&!this.used(b)))return;
   d.used.push(q.key);
   if(q.type==='seal')d.seals.push(d.id);
   d.coins+=({seal:15,chest:10,vault:50,crate:2,barrel:2,coin:1})[q.type]||0;
   if(q.type==='potion')a.hp=Math.min(a.max,a.hp+35);
   if(q.type==='vault')this.players.forEach(b=>{if(b.hp)b.hp=b.max});
   this.events.push(['item',q.type,q.x,q.z]);
   if(q.type==='brazier'&&this.zone.items.every(b=>b.type!=='brazier'||this.used(b))){
     this.claim(this.zone.items.find(b=>b.type==='secret'),a);
     this.spawn('stalker',0,-23,'crypt');
   }
 }
 move(a,m){
   if(!valid(m.p)||![m.angle,m.aim].every(Number.isFinite))return;
   const [x,y,z]=m.p,dx=x-a.p.x,dz=z-a.p.z,dist=Math.hypot(dx,dz);
   const floor=this.floor(x,z);
   const perch=this.wall(x,z,.29,0);
   const h=perch?.[4]||0;
   const high=floor+(a.flight?2.48:a.jump?1.65:0);
   if(dist>a.credit+.06||y<floor-.1||y>Math.max(high,h)+.08||h>Math.max(high,a.p.y+.02)){
     a.correction++;return;
   }
   const n=Math.ceil(dist/.19);
   for(let j=1;j<=n;j++){
     if(this.wall(a.p.x+dx*j/n,a.p.z+dz*j/n,.289,Math.max(a.p.y,y)+.01)){a.correction++;return}
   }
   a.credit=Math.max(0,a.credit-dist);
   // Allow a little tolerance for rounding and interpolation at a tangent.
   const fraction=a.dash||a.flight?1:pathFraction(a.p,dx,dz,this.foes,.035);
   if(fraction<1){
     a.p.x+=dx*fraction;a.p.z+=dz*fraction;
     a.p.y=Math.max(this.floor(a.p.x,a.p.z),a.p.y+(y-a.p.y)*fraction);
     a.correction++;
   }else a.p.set(x,Math.max(floor,y),z);
   a.yaw=m.angle%6.283185;
   a.swing=Number.isFinite(m.swing)?Math.max(0,Math.min(1,m.swing)):0;
   a.moved=this.time;a.speed=Number.isFinite(m.speed)?Math.min(6,Math.max(0,m.speed)):0;a.aim=Math.max(0,Math.min(1,m.aim));
 }
 castOrigin(a,m){
   if(!valid(m.tip))return;
   const tip=v(...m.tip);
   if(tip.distanceTo(a.p)<=3.3&&this.clear(a.p,tip))return tip;
 }
 input(i,m){
   if(this.film||this.end||m.epoch!==this.epoch)return;
   const a=this.players[i],b=this.players[1-i];
   if(!a.hp)return;
   this.move(a,m);
   switch(m.act){
    case 'channel':
     if(a.hero==='magnus'){
       a.channel=m.on?this.time:null;a.press=Number.isSafeInteger(m.press)?m.press:0;
     }
     break;
    case 'lift':{
     if(a.hero!=='magnus'||a.carry||a.dash||a.jump)return;
     const q=[...this.zone.items,...looseObjects(this.data.id,this.config||this.score)].find(q=>q.key===m.key);
     if(!q||!Object.hasOwn(cargo,q.type)||this.used(q)||!near(a.p,q.x,q.z,2.7))return;
     if(!this.clear(a.p,v(q.x,this.floor(q.x,q.z),q.z))&& !q.type.match(/crate|barrel/))return;
     this.claim(q,a);a.carry=q.type;a.channel=null;break;
    }
    case 'jump':if(!a.flight&&!a.jump&&!a.dash)a.jump=.68;break;
    case 'dash':if(!a.dodge&&!a.flight&&!a.jump){
     a.dash=.27;a.dodge=a.hero==='alistair'?3.9:2.35;a.credit+=.6;
     if(a.hero==='alistair')this.blast(a,{...a.p,r:2.2,n:25});
    }break;
    case 'skill':
     if(a.hero==='alistair'||a.skill||a.jump||a.dash)return;
     if(a.hero==='magnus'){
       if(a.gravity<GRAVITY.charge)return;
       const targets=victims(a.p,this.score?[b]:this.foes,(u,v)=>this.clear(u,v));
       if(!targets.length)return;
       this.film={caster:i,age:0,targets:targets.map(w=>this.score?w.i:w.key),survive:targets.map(w=>w.hp>(this.score?GRAVITY.duelPower:GRAVITY.power))};
       for(const h of this.players){h.channel=null;h.speed=0}
       a.gravity=0;return;
     }else if(a.hero==='percival'){
       if(!valid(m.dir)||!this.chess(a,m.dir,5))return;
       a.skill=queenTime;
     }else if(a.hero==='maw'){
       if(!shift(a))return;
       a.skill=.85;
       if(a.beast)this.swing(a,v(),true);
     }else if(a.hero==='doctor'){a.skill=gas.cooldown;a.echo=gas.duration}
     else if(a.hero==='frost'){a.skill=12;this.freeze(a)}
     else if(a.hero==='edmund'){a.skill=PILOT.skill;a.echo=PILOT.echo}
     else if(a.hero==='evangeline'){a.skill=BLOOD.cooldown;a.moon=BLOOD.duration}
     else if(a.hero==='lucien'){a.skill=8.92;this.swing(a,v(),true)}
     else{a.skill=12.92;a.flight=1.35}
     this.events.push(['skill',i]);break;
    case 'attack':{
     if(a.cd||a.flight||!valid(m.dir))return;
     const dir=v(...m.dir).normalize();
     if(!dir.lengthSq())return;
     if(a.hero==='magnus'){
       const type=a.carry||(m.meteor&&a.channel!=null&&this.time-a.channel>=GRAVITY.hold-1e-6?'meteor':'rock');
       const move=toss(a.p,m.dir,type,(...args)=>this.wall(...args),(x,z)=>this.floor(x,z));
       if(!move)return;
       a.channel=null;a.carry=null;a.cd=recovery(a.hero);
       this.gravityShots.push({move,a,age:0});this.events.push(['gravity',move,i]);
     }else if(a.hero==='percival'){
       const n=a.chain>1e-8?a.combo%4+1:1;
       if(!this.chess(a,m.dir,n))return;
       a.combo=n;a.chain=n===4?0:windowTime;a.cd=recovery(a.hero,n);
     }else if(a.hero==='alistair'){
       if(!Math.hypot(m.dir[0],m.dir[2]))return;
       const kind=m.royal&&!a.skill?'royal':a.cluster?'plain':'cluster';
       if(kind==='royal')a.skill=17.9;
       if(kind==='cluster')a.cluster=5.9;
       a.cd=recovery(a.hero);
       const floor=(x,z)=>this.floor(x,z);
       const o=spell(a.p,m.dir,kind,floor,(...args)=>this.wall(...args));
       this.magic.push({o,a,age:0,blasts:bursts(o,floor)});
       this.events.push(['lob',o,i]);
     }else if(a.hero==='doctor'){
       const slot=a.ammo.indexOf(0);
       if(slot<0||Math.hypot(dir.x,dir.z)<.001)return;
       a.ammo[slot]=RELOAD;a.cd=recovery(a.hero);
       this.events.push(['spray',i,dir.toArray(),!!a.echo]);
       this.spray(a,dir);
     }else if(a.hero==='maw'||a.hero==='lucien'||a.hero==='evangeline'){
       a.combo=a.chain?a.combo%3+1:1;a.chain=CHAIN_WINDOW;a.cd=recovery(a.hero,a.combo);
       this.swing(a,dir,false);
     }else{
       const slot=a.ammo.indexOf(0);
       const tip=this.castOrigin(a,m);
       if(slot<0||!tip)return;
       a.ammo[slot]=a.hero==='edmund'?PILOT.charge:RELOAD;a.cd=recovery(a.hero);
       this.launch(castStart(a.p,tip,dir,this.foes),dir,i);
       if(a.echo){
         const origin=wingShot(tip,dir);
         if(this.clear(tip,origin)&&!this.wall(origin.x,origin.z,.04,origin.y))this.launch(origin,dir,i,true);
       }
     }
     this.events.push(['attack',i,a.combo]);break;
    }
    case 'revive':
     if(!b.hp&&a.p.distanceTo(b.p)<2.8&&this.clear(a.p,b.p)){
       b.hp=55;b.hot=2.5;this.events.push(['revive',b.i]);
     }break;
    case 'heal':if(a.hp<a.max&&this.data.coins>=5){this.data.coins-=5;a.hp=Math.min(a.max,a.hp+35)}break;
    case 'use':{
     const q=this.zone.items.find(q=>q.key===m.key);
     if(q&&q.type!=='gate'&&near(a.p,q.x,q.z,2.65))this.claim(q,a);break;
    }
    case 'travel':
     if(b.hp&&!this.vote&&m.to!==this.data.id&&(this.data.visited.includes(m.to)||this.zone.items.some(q=>q.type==='gate'&&q.value===m.to&&near(a.p,q.x,q.z,2.7))))
       this.vote={by:i,to:m.to,until:this.time+12};
     break;
    case 'accept':if(b.hp&&this.vote?.by===b.i&&m.to===this.vote.to)this.visit(m.to);break;
    case 'cancel':this.vote=null;break;
   }
 }
 spray(a,dir){
   for(const w of this.foes)if(w.hp&&exposed(a.p,dir,w.position,a.echo)&&this.clear(a.p,w.position)){
     infect(w,a);this.damage(w,gas.hit,a);
   }
 }
 freeze(a){
   for(const w of this.foes)if(w.hp&&a.p.distanceTo(w.position)<=6&&this.clear(a.p,w.position)){
     w.chill=3;this.damage(w,54,a);
   }
 }
 blast(a,b){
   this.events.push(['bloom',b]);
   for(const w of this.foes)if(w.hp&&inBurst(b,w.position,w.radius)&&this.clear(v(b.x,b.y,b.z),w.position))this.damage(w,b.n,a,v(b.x,b.y,b.z));
   for(const q of this.zone.items)if(['crate','barrel'].includes(q.type)&&inBurst(b,q))this.claim(q,a);
 }
 swing(a,dir,pulse){
   const vamp=a.hero==='evangeline';
   const strike=a.hero==='maw'?blow(a,pulse):null;
   const reach=strike?strike.range:vamp?BLOOD.reach:pulse?4.4:2.65;
   const hits=(p,r)=>Math.abs(a.p.y-p.y)<1.95&&p.distanceTo(a.p)<reach+r&&(pulse||strike?.radial||dir.dot(p.clone().sub(a.p).normalize())>.39);
   for(const w of this.foes)if(w.hp&&hits(w.position,w.radius*.45)&&this.clear(a.p,w.position))this.damage(w,strike?strike.power:vamp?BLOOD.hits[a.combo]:pulse?80:[0,43,52,78][a.combo],a);
   for(const q of this.zone.items)if(['crate','barrel'].includes(q.type)&&hits(v(q.x,q.y,q.z),0))this.claim(q,a);
 }
 damage(w,power,a,origin=a.p){
   gain(a,25);
   if(a.moon)a.hp=drain(a.hp,a.max,Math.min(power,w.hp));
   w.hp=Math.max(0,w.hp-power);w.hurt=.25;w.memory.copy(a.p);w.alert=5;
   stagger(w,origin,power);
   this.events.push(['hit',w.key,power,a.i,point(origin)]);
   if(!w.hp){
     this.data.dead.push(w.key);
     if(w.king){
       this.data.king=true;
       for(const enemy of this.foes)enemy.hp=0;
       this.shots.length=0;
     }
   }else if((w.king||w.boss)&&w.hp<=w.max/2)w.phase=2;
 }
 hurt(a,n){
   if(!a.hp||a.hot||a.flight||a.dash)return;
   gain(a,15);
   a.hp=Math.max(0,a.hp-(a.hero==='alistair'?Math.round(n*.85):n));a.hot=.28;
   if(!a.hp){
     this.vote=null;a.p.y=this.floor(a.p.x,a.p.z);a.speed=0;
     if(this.players.every(q=>!q.hp))this.end='lost';
   }
 }
 launch(origin,dir,owner=-1,echo=false,kind){
   this.shots.push({id:++this.serial,p:origin.clone(),origin,dir,owner,echo,kind,life:owner===-1?3:1.5});
 }
 advance(b,dt){
   const hostile=b.owner===-1,p=b.p,dist=dt*(hostile?5.8:32),steps=Math.ceil(dist/.17);
   b.life-=dt;
   for(let j=0;j<steps;j++){
     p.addScaledVector(b.dir,dist/steps);
     const wall=this.wall(p.x,p.z,.025,p.y);
     if(wall||p.y<this.floor(p.x,p.z)){
       const q=!hostile&&wall&&this.zone.items.find(q=>q.key===wall[5]);
       if(q&&['crate','barrel'].includes(q.type))this.claim(q,this.players[b.owner]);
       return false;
     }
     if(hostile){
       for(const a of this.players)if(a.hp&&near(p,a.p.x,a.p.z,.39)&&p.y>a.p.y&&p.y<a.p.y+1.85){this.hurt(a,12);return false}
     }else for(const w of this.foes){
       const pos=w.position;
       if(!w.hp||!near(p,pos.x,pos.z,w.radius)||p.y<pos.y+.06||p.y>pos.y+(w.king||w.boss?4:w.kind==='stalker'?1.81:2.22))continue;
       const crit=Math.abs((pos.x-b.origin.x)*b.dir.z-(pos.z-b.origin.z)*b.dir.x)<w.radius*.36;
       this.damage(w,this.players[b.owner].hero==='frost'?47:this.players[b.owner].hero==='edmund'?(b.echo?PILOT.extra:PILOT.hit):Math.round((24+Math.min(32,b.origin.distanceTo(p)*2.1))*(crit?1.55:1)),this.players[b.owner],b.origin);
       return false;
     }
   }
   return b.life>0;
 }
 tickPlayer(a,dt,speed=6){
     if(a.hero==='magnus'&&a.hp){
       a.gravity=charge(a.gravity,dt,this.score||this.config||this.foes.some(w=>w.hp&&(w.alert>0||w.position.distanceTo(a.p)<14)));
       if(a.carry)speed*=.61;
     }
     a.credit=Math.min(2.6,a.credit+dt*(a.dash?14:a.flight?8.2:a.beast?speed*maw.speed:speed));
     for(const key of ['echo','moon','cluster','hot','cd','chain','dash','dodge','flight','skill','jump'])a[key]=Math.max(0,a[key]-dt);
     if(a.hero==='percival'&&a.cd<1e-8)a.cd=0;
     a.ammo=a.ammo.map(n=>Math.max(0,n-dt));
 }
 step(dt){
   if(this.end||this.advanceFilm(dt))return;
   this.time+=dt;
   if(this.vote?.until<this.time)this.vote=null;
   const d=this.data;
   for(const a of this.players){
     this.tickPlayer(a,dt,a.hero==='evangeline'?6*BLOOD.speed:6);
     if(!a.hp)continue;
     if(this.time-a.moved>.35)a.speed=0;
     if(!this.config&&!d.id){
       bells.forEach(([x,z],i)=>{
         if(!d.bells.includes(i)&&near(a.p,x,z,1.65)){
           d.bells.push(i);
           for(const b of this.players)if(b.hp){
             b.hp=Math.min(b.max,b.hp+20);
             if(d.bells.length===3){b.hp=b.max;b.skill=0}
           }
           if(d.bells.length===3)this.spawn('king',0,-28,'king');
         }
       });
       relics.forEach(([x,z],i)=>{if(!d.relics.includes(i)&&near(a.p,x,z,1.05))d.relics.push(i)});
       if(d.king&&near(a.p,0,-32,2)){this.end='won';return}
     }
     if(!this.config&&d.id===2&&Math.abs(a.p.x)<3&&Math.abs(a.p.z+25)<4)a.hp=Math.min(a.max,a.hp+dt*9);
     for(const q of this.zone.items)if((q.type==='coin'||q.type==='potion'&&a.hp<a.max)&&near(a.p,q.x,q.z,1.1))this.claim(q,a);
   }
   for(const w of this.foes){
     if(!w.hp||this.end)continue;
     const source=w.poison?.owner;
     if(poisonTick(w,dt))this.damage(w,gas.tick,source);
     if(!w.hp||this.end)continue;
     const p=w.position,alive=this.players.filter(a=>a.hp>0);
     const cost=a=>p.distanceTo(a.p)+(this.clear(p,a.p)?0:35);
     const target=alive.sort((a,b)=>cost(a)-cost(b))[0];
     const before=p.clone();
     decide(w,dt,this.time,{
       player:target.p,floorAt:(x,z)=>this.floor(x,z),unobstructed:(a,b)=>this.clear(a,b),
       move:(p,dx,dz,r)=>{
         if(!this.wall(p.x+dx,p.z,r,0))p.x+=dx;
         if(!this.wall(p.x,p.z+dz,r,0))p.z+=dz;
       },
       origin:()=>p.clone().add(v(0,w.king?2.4:w.boss?1.75:1.29,0)),
       launch:(p,d,_,kind)=>this.launch(p,d,-1,false,kind),
       area:(enemy,amount)=>{for(const a of alive)if(a.p.distanceTo(enemy.target)<enemy.area&&this.clear(p,a.p))this.hurt(a,amount)},
       flash:(p,r,kind)=>this.events.push(['flash',point(p),r,kind]),sound:(key,at)=>this.events.push(['cue',key,point(at)])
     });
     limitEnemy(w,before,alive,(x,z)=>this.floor(x,z));
   }
   this.projectiles(dt);
   if(!d.id&&d.king)this.shots=this.shots.filter(b=>b.owner!==-1);
 }
 chess(a,dir,n){
   const m=playMove(a.p,dir,n,(...args)=>this.wall(...args),(x,z)=>this.floor(x,z));
   if(!m)return false;
   this.gambits.push({a,m,age:0});
   this.events.push(['gambit',{...m},a.i]);return true;
 }
 advanceFilm(dt){
   const cut=this.film;
   if(!cut)return false;
   cut.age=Math.min(GRAVITY.film,Math.round((cut.age+dt)*1000)/1000);
   if(cut.age>=GRAVITY.film){
     this.film=null;
     const a=this.players[cut.caster];
     if(this.score)this.strike(a,GRAVITY.duelPower);
     else for(const key of cut.targets){
       const w=this.foes.find(w=>w.key===key);
       if(w?.hp)this.damage(w,GRAVITY.power,a);
     }
   }
   return true;
 }
 projectiles(dt){
   this.gravityShots=this.gravityShots.filter(s=>{
     const {a,move,age}=s;
     s.age+=dt;
     const hits=gravityHit(move,age,s.age,this.score?[this.players[1-a.i]]:this.foes,
       (o,p)=>this.clear(v(...o),p),!!this.score);
     for(const {w,power} of hits){
       if(this.score)this.strike(a,power);
       else this.damage(w,power,a,v(...move.from));
     }
     return !hits.length&&s.age<move.span;
   });
   this.gambits=this.gambits.filter(s=>{
     const {a,m,age}=s;
     s.age+=dt;
     const duel=!!this.score;
     sweepMove(m,age,s.age,duel?[this.players[1-a.i]]:this.foes,
       (w,power)=>duel?this.strike(a,power):this.damage(w,power,a,v(...m.from)),
       (origin,p)=>this.clear(v(...origin),p),duel);
     return s.age<duration(m.n);
   });
   this.magic=this.magic.filter(s=>{
     s.age+=dt;
     while(s.blasts.length&&s.blasts[0].at<=s.age)this.blast(s.a,s.blasts.shift());
     return s.blasts.length;
   });
   this.shots=this.shots.filter(b=>this.advance(b,dt));
 }
 snapshot(){
   return {type:'world',film:this.film,epoch:this.epoch,data:this.data,end:this.end,vote:this.vote,
     players:this.players.map(a=>({p:point(a.p),hero:a.hero,gravity:a.gravity,carry:a.carry,press:a.channel!=null?a.press:undefined,held:a.channel!=null?round(this.time-a.channel):undefined,rage:a.rage,beast:a.beast,echo:round(a.echo),moon:round(a.moon),hp:Math.ceil(a.hp),angle:round(a.yaw),aim:round(a.aim),swing:round(a.swing),combo:a.combo,chain:round(a.chain),speed:round(a.speed),jump:round(a.jump),flight:round(a.flight),dash:round(a.dash),cluster:round(a.cluster),skill:round(a.skill),dodge:round(a.dodge),ammo:a.ammo.map(round),cd:round(a.cd),correction:a.correction})),
     foes:this.foes.map(w=>({key:w.key,kind:w.kind,hp:w.hp,max:w.max,p:point(w.position),angle:round(w.yaw),poison:w.poison?true:undefined,chill:w.chill>0?round(w.chill):undefined,wind:round(w.wind),target:w.wind?point(w.target):null,area:w.area,phase:w.phase,state:w.state,step:round(w.step)})),
     shots:this.shots.map(b=>[b.id,b.owner,point(b.p),point(b.dir),b.kind]),events:this.events.splice(0)};
 }
}
