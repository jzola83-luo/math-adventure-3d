import {GRAVITY,cargo,charge as gravityCharge,gravityHit,toss,victims} from './hero/gravity.js';
import {gravityFX,horizon} from './hero/horizon.js';
import {chessEffects} from './hero/grandmaster.js';
import {pieces,playMove,sweepMove,windowTime,queenTime} from './hero/gambit.js';
import {castStart,pathFraction} from './coop/contact.js';
import {bossEffects} from './boss-effects.js';
import {maw,gain,shift,blow} from './hero/rage.js';
import {gas,exposed,infect,poisonTick} from './hero/poison.js';
import {mist} from './hero/doctor.js';
import {frostWave} from './hero/frost.js';
import {keyboard} from './controls.js';
const keys=keyboard();
import {BLOOD,drain} from './hero/blood.js';
import {KIT,blocked} from './duel/rules.js';
import {buildCourt} from './duel/court.js';
import {scorecard,radar} from './duel/hud.js';
import {hpFor,heroes,spell,inBurst} from './orbs.js';
import {orbEffects} from './hero/orb-effects.js';
import {trialHud,trialRadar} from './coop/trial-hud.js';
import {outside,stages} from './coop/challenges.js';
import {coliseum} from './coop/coliseum.js';
import {setupParty} from './coop/session.js';
import {createLucien} from './hero/lucien.js';
import {expedition} from './expedition.js';
import {names} from './lost.js';
import {stagger} from './coop/reaction.js';
import {windup,followThrough,stroke} from './hero/phrasing.js';
import {combatEffects} from './combat-effects.js';
import {createReactions} from './reactions.js';
import {createFireControl} from './manual-fire.js';
import {createChase} from './chase.js';
import * as T from 'three';
import { lightFigure } from './hero/lighting.js';
import { createHero } from './hero/hero.js';
import { SHOT, recovery, CHAIN_WINDOW, RELOAD, PILOT, wingShot, THROW } from './hero/shot-timing.js';
import { WALK_SPEED, SPRINT_SPEED } from './hero/locomotion.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createWorld } from './world.js';
import {visitors} from './coop/spawns.js';
import {foe,think,animateFoe} from './court.js';
import { bell,makeAudio } from './encounters.js';

const el=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
el('stage').appendChild(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.045,190),world=createWorld(scene),audio=makeAudio();
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const player=vec(0,0,25),chase=createChase(cam,world),center=new T.Vector2(),ray=new T.Raycaster(),aimPlane=new T.Plane(vec(0,1,0),-1.15);
const pointer=new T.Vector2(),held=new Set(),stick=new T.Vector2(),travel=vec();
const bells=[bell(-12,12,0),bell(13,-3,1),bell(-9,-22,2)],gate=vec(0,0,-32);
bells.forEach(b=>scene.add(b.root));
const wayfinderLoaded = new GLTFLoader().loadAsync(new URL('./unreal/wayfinder.glb',import.meta.url).href).then(({scene:model})=>{
  const oxidized=new T.MeshStandardMaterial({color:0x75847e,metalness:.34,roughness:.56});
  model.traverse(o=>{if(o.isMesh){o.material=oxidized;o.castShadow=true}});
  for(const b of bells){
    const p=b.root.position,m=model.clone();m.position.set(p.x+2.2,0,p.z-1.8);world.square.add(m);
    world.colliders.push({minX:m.position.x-.65,maxX:m.position.x+.65,minZ:m.position.z-.65,maxZ:m.position.z+.65});world.cameraBlocks.push(world.colliders.at(-1));
  }
});
const reload=[0,0,0],dashVector=vec();
let guardian=null,king=null,dash=0,flight=0,dashCD=0,flightCD=0,ability='',lastDamage=0;
const depleted=()=>Math.min(...reload);
const gateReady=()=>journey.data.id===0&&journey.data.king;
function sound(key,p,variation){
 const listener=run&&!health&&ally?ally.root.position:player;
 const delta=p.clone().sub(listener),d=delta.length();
 const pan=delta.dot(chase.movement(vec(1,0,0)))/Math.max(1.6,d);
 audio.play(key,pan*.92,d,variation);
}
const effects=createReactions(scene);
const combat=combatEffects(scene);
let slow=0,finishLock=0;
function combatDelta(real){
 if(mode!=='play'||paired||chase.reduced)return real;
 finishLock=Math.max(0,finishLock-real);
 slow=Math.max(0,slow-real);
 return real*(1-.61*T.MathUtils.smoothstep(slow,0,.165));
}
function contactFX(w,p,origin,id,amount,critical,mine){
 // Poison over time still has damage numbers but never repeats the initial impact.
 if(amount<=gas.tick&&id==='doctor'&&w.hp)return;
 const heavy=critical||amount>=50,elite=w.king||w.boss;
 const finish=!w.hp&&(heavy||elite);
 const dir=p.clone().sub(origin).setY(0).normalize();
 // Pull contacts at the centre of the body onto the shell. Projectile
 // collisions already on its surface need little or no correction.
 const center=w.root.position;
 const offset=Math.hypot(p.x-center.x,p.z-center.z);
 const surface=p.clone().addScaledVector(dir,-Math.max(0,.82*w.radius-offset));
 w.lean=Math.sign(dir.x*Math.cos(w.body.rotation.y)-dir.z*Math.sin(w.body.rotation.y))||1;
 combat.impact(surface,origin,id,heavy,finish,world.floorAt(surface.x,surface.z));
 effects.burst(surface,heavy?0xffdf9b:w.color,heavy?16:8,heavy?1.24:.86,false,dir);
 if(!mine)return;
 chase.contact(heavy?.93:.32,finish);
 if(finish&&!paired&&!chase.reduced&&(!finishLock||elite)){
   slow=elite?.39:.215;finishLock=1.85;
 }
}
const spells=bossEffects(scene);
function foeImpact(p,r,kind){
 if(!spells.bolts[kind])return flash(p,enemyshot,5*r);
 spells.impact(p,r,kind);
}
let hitSide=0,wasAirborne=false,footDistance=0;
function hurt(amount,incoming){
 if(film||!health||dash>0||flight>0||hot>.35)return;
 hitSide=Math.sign(incoming.x*Math.cos(hero.root.rotation.y)-incoming.z*Math.sin(hero.root.rotation.y))||1;
 effects.burst(player.clone().add(vec(0,1,0)),0xff8b93,12);
 if(hunter)buildRage(15);
 health=Math.max(0,health-(captain?Math.round(amount*.85):amount));hot=1;chase.impact();audio.play(health?'hurt':'fall-'+selected);hud();
}
function contactAt(p){
 return wards.find(w=>w.hp>0&&Math.hypot(p.x-w.root.position.x,p.z-w.root.position.z)<w.radius&&p.y>w.root.position.y+.06&&p.y<w.root.position.y+(w.king||w.boss?4:w.kind==='stalker'?1.81:2.22));
}
function impactLabel(p,amount,critical,mine=true){
 const pos=p.clone().project(cam),label=document.createElement('b');
 label.className='damage'+(critical?' crit':'');label.textContent=(critical?'✦ ':'')+amount;
 label.style.left=(pos.x+1)*50+'%';label.style.top=(1-pos.y)*50+'%';
 el('hud').append(label);setTimeout(()=>label.remove(),860);
 if(mine){lastDamage=amount;if(critical)chase.critical()}
}
function damage(w,b,p,power=0){
 const line=w.root.position.clone().sub(b.origin);
 const miss=Math.abs(line.x*b.dir.z-line.z*b.dir.x);
 const critical=power?power>=70:miss<w.radius*.36;
 lastDamage=power||Math.round((24+Math.min(32,b.origin.distanceTo(p)*2.1))*(critical?1.55:1));
 w.hp=Math.max(0,w.hp-lastDamage);w.hurt=.25;w.memory.copy(player);w.alert=5;
 stagger(w,b.origin,lastDamage);
 impactLabel(p,lastDamage,critical);
 contactFX(w,p,b.origin,selected,lastDamage,critical,true);

 if(!w.hp){
   if(critical&&!w.boss&&!w.king)sound('crit',p);
   w.fall=.48;w.mark.visible=w.bar.visible=false;
   effects.burst(w.core.getWorldPosition(vec()),w.color,w.king||w.boss?72:33,w.king||w.boss?2:1.3);
   kills++;
   journey.data.dead.push(w.token||journey.data.id+'/'+w.kind+'/'+w.seed);
   if(w.king)journey.data.king=true;
   if(w.boss)victory(w);
   journey.save();sound(w.boss||w.king?'break':'vanish-'+w.kind,p);
   if(w.king){
     for(const foe of wards){if(foe.hp){foe.hp=0;foe.fall=.48;foe.mark.visible=foe.bar.visible=false}}
     for(const shot of bolts)if(shot.hostile)shot.ttl=0;
     audio.play('bell');note('The crown falls • Cross the north gate');
   }
 }else{
   sound(critical?'crit':'hit',p);
   if((w.king||w.boss)&&w.phase===1&&w.hp<=w.max/2){
     w.phase=2;note(w.boss?w.boss.name+' • Phase II':'Hollow King • The final toll');audio.play('phase');
   }
 }
 hud();
}
const enemyContext={heroes:[{p:player,get hp(){return health},get dash(){return dash},get flight(){return flight}}],origin:w=>w.core.getWorldPosition(vec()),player,move,unobstructed,launch:(p,d,hostile,kind)=>spawnBolt(p,d,hostile,false,0,false,kind),hurt,sound,floorAt:world.floorAt,
 flash:foeImpact};
function victory(w){
 audio.play('bell');note(w.boss.name+' defeated'+(journey.data.seals.includes(journey.data.id)?'':' • Find the seal'));
}
function spawn(kind,x,z){
 const w=foe(kind,x,z,wards.length);
 w.root.position.y=w.home.y=world.floorAt(x,z);
 if(w.boss)guardian=w;
 wards.push(w);scene.add(w.root);return w;
}
const waves=[frostWave(scene),frostWave(scene)];
const clouds=[mist(scene),mist(scene)];
const rage={hero:'maw',beast:false,rage:0};
let press=0,titan=false,mass=0,carryType=null,wind=0,heavy=false,film=null,usedProps=[];
const gravity=gravityFX(scene,(p,type)=>{
 effects.burst(p,0xffa43c,type==='rock'?13:42,type==='rock'?1.1:2.35);
 sound(type==='rock'?'break':'boom',p);
});
let theatre;
function showFilm(cut,caster,models){
 resetInputs();wind=0;heavy=false;film=cut;
 theatre??=horizon(audio);theatre.start(caster,models);
 document.body.classList.add('singularity');
}
function endFilm(){
 if(!film)return;
 film=null;theatre.stop();resetInputs();
 document.body.classList.remove('singularity');
}
function gravityDamage(w,power,origin){
 if(!w.hp)return;
 damage(w,{origin,dir:w.root.position.clone().sub(origin).normalize()},w.root.position.clone().add(vec(0,1,0)),power);
}
function horizonCast(){
 if(mass<60){note('Stay in combat to charge Event Horizon');return}
 if(paired){
   const near=duel?partner?.hp&&!partner.dash&&!partner.flight&&player.distanceTo(ally.root.position)<=8.15&&unobstructed(player,ally.root.position):victims(player,wards,unobstructed).length;
   if(!near){note('Move within 8 m of a visible enemy');return}
   transmit('skill');return;
 }
 const targets=victims(player,wards,unobstructed);
 if(!targets.length){note('Move within 8 m of a visible enemy');return}
 mass=0;journey.data.gravity=0;journey.save();
 showFilm({age:0,targets,survive:targets.map(w=>w.hp>GRAVITY.power)},hero,targets.map(w=>w.body));
}
let master=false,queen=false;
const chess=chessEffects(scene,(p,n)=>{
 if(n>2){
   effects.burst(p.clone().add(vec(0,.4,0)),0xffd587,n===5?58:20,n===5?3:1.2);
   sound(n===5?'royal':n===4?'break':'chime',p);
 }
});
let hunter=false,doctor=false,frost=false,pilot=false,echo=0,vamp=false,moon=0;
let fallTailUntil=0;
let selected='lucien',captain=false,cluster=0,royal=false,maxHP=100;
const magic=orbEffects(scene,world,detonate);
function detonate(b){
 const center=vec(b.x,b.y,b.z);
 magic.impact(b);effects.burst(center,0x64ffac,26,1.7);sound(b.secondary?'scatter':b.kind==='royal'?'royal':'boom',center);
 if(paired)return;
 for(const w of wards)if(w.hp&&inBurst(b,w.root.position,w.radius)&&unobstructed(center,w.root.position)){
   damage(w,{origin:center,dir:w.root.position.clone().sub(center).normalize()},w.root.position.clone().add(vec(0,1,0)),b.n);
 }
 for(const q of journey.zone.items)if(['crate','barrel'].includes(q.type)&&inBurst(b,q))pickup(q);
}
let lucien=false,roster,combo=0,comboTime=0,swingClock=0,nova=0,battle=0;
const fan=new T.Mesh(new T.RingGeometry(.48,2.56,48,1,.42,Math.PI-.84),new T.MeshBasicMaterial({color:0xd58bff,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}));
const slamGeo=new T.RingGeometry(.48,2.56,64),slashGeo=fan.geometry,sprayGeo=new T.RingGeometry(.2,gas.reach,48,1,Math.PI/2-gas.angle,2*gas.angle);
fan.visible=false;scene.add(fan);
function sweep(dir,pulse=false){
 if(!pulse)combat.slash(player,hero.root.rotation.y,selected,combo,hunter&&rage.beast);
 if(paired){transmit(pulse?'skill':'attack',{dir:dir.toArray()});return}
 const strike=hunter?blow({...rage,combo},pulse):null;
 const distance=strike?strike.range:vamp?BLOOD.reach:pulse?4.4:2.65;
 for(const w of wards){
   const p=w.root.position,delta=p.clone().sub(player);
   if(!w.hp||Math.abs(delta.y)>1.95)continue;
   delta.y=0;
   if(delta.length()>distance+w.radius*.45||(!pulse&&!strike?.radial&&dir.dot(delta.normalize())<.39)||!unobstructed(player,p))continue;
   if(hunter)buildRage(25);
   if(moon)health=drain(health,maxHP,Math.min(w.hp,BLOOD.hits[combo]));
   damage(w,{origin:player,dir},p.clone().add(vec(0,1.23,0)),strike?strike.power:vamp?BLOOD.hits[combo]:pulse?80:[0,43,52,78][combo]);
 }
 for(const a of journey.zone.items){
   if(!['crate','barrel'].includes(a.type)||journey.used(a))continue;
   const d=a.root.position.clone().sub(player);
   if(d.length()<distance&&(pulse||strike?.radial||d.normalize().dot(dir)>.39))pickup(a);
 }
}
function saveForm(){
 journey.data.maw={beast:rage.beast,rage:rage.rage};
 journey.save();
}
function buildRage(amount){
 const before=rage.rage;
 gain(rage,amount);
 if(before!==rage.rage)saveForm();
}
function transformFX(p,wolf){
 effects.burst(p.clone().add(vec(0,1.3,0)),0xffab43,65,1.8);
 sound(wolf?'skill-maw':'revert',p);
}
function trigger(which){if(mode==='play'&&health&&!dash&&!flight&&!jump)ability=which}
for(const key of ['dash','flight'])el(key).onpointerdown=e=>{e.preventDefault();trigger(key)};
function mobility(dt,direct){
 echo=Math.max(0,echo-dt);moon=Math.max(0,moon-dt);
 dashCD=Math.max(0,dashCD-dt);flightCD=Math.max(0,flightCD-dt);
 dash=Math.max(0,dash-dt);flight=Math.max(0,flight-dt);
 if(ability==='dash'&&!dashCD){
   dash=.27;dashCD=captain?4:2.4;if(captain&&!paired)detonate({...player,r:2.2,n:25});transmit('dash');dashVector.copy(direct.lengthSq()>.03?direct:chase.movement(vec(0,0,-1))).normalize();audio.play('dash');
 }
 if(ability==='flight'&&titan){horizonCast()}else if(ability==='flight'&&!flightCD&&hunter){
   if(!rage.beast&&rage.rage<100)note('Land hits or take damage to build rage');
   else if(paired)transmit('skill');
   else if(shift(rage)){
     flightCD=.85;combo=comboTime=swingClock=0;
     if(rage.beast){nova=.47;sweep(vec(),true)}
     saveForm();transformFX(player,rage.beast);
   }
 }else if(ability==='flight'&&!flightCD&&master){
   queen=!queen;note(queen?'Queen’s Judgment · Aim and release':'Queen cancelled');
   audio.play('ready');
 }else if(ability==='flight'&&!flightCD&&doctor){
   echo=gas.duration;flightCD=gas.cooldown;transmit('skill');audio.play('skill-doctor');note('Overpressure · Extended spray');
 }else if(ability==='flight'&&!flightCD&&frost){
   flightCD=12;nova=.47;waves[0].cast(player,duel?4:6);audio.play('skill-frost');
   if(paired)transmit('skill');
   else for(const w of wards)if(w.hp&&player.distanceTo(w.root.position)<=6&&unobstructed(player,w.root.position)){
     w.chill=3;damage(w,{origin:player,dir:w.root.position.clone().sub(player).normalize()},w.root.position.clone().add(vec(0,1,0)),54);
   }
 }else if(ability==='flight'&&!flightCD&&pilot){
   echo=PILOT.echo;flightCD=PILOT.skill;transmit('skill');audio.play('skill-edmund');note('Dragonfly · Echo active');
 }else if(ability==='flight'&&!flightCD&&captain){
   royal=!royal;if(royal)audio.play('skill-alistair');note(royal?'Royal Barrage • Aim your next throw':'Barrage cancelled');
 }else if(ability==='flight'&&!flightCD&&vamp){
   moon=BLOOD.duration;flightCD=BLOOD.cooldown;transmit('skill');audio.play('skill-evangeline');note('Blood Moon · Hits restore health');
   effects.burst(player.clone().add(vec(0,1,0)),0xff184e,36,1.45);
 }else if(ability==='flight'&&!flightCD&&lucien){
   flightCD=9;nova=.47;audio.play('skill-lucien');sweep(vec(),true);
   effects.burst(player.clone().add(vec(0,1,0)),0xc489ff,42,1.9);
 }else if(ability==='flight'&&!flightCD){
   flight=1.35;flightCD=13;transmit('skill');fire.reset();pendingShot=null;aim=shotHold=0;audio.play('skill-vale');
 }
 ability='';
 for(const [name,key,cd] of [[pilot?'Boost':vamp?'Bats':captain?'Blast':'Dodge','dash',dashCD],[master?'Queen':hunter?(rage.beast?'Revert':'Howl'):doctor?'Boost':frost?'Nova':pilot?'Echo':vamp?'Moon':captain?'Barrage':lucien?'Eclipse':'Soar','flight',flightCD]]){
   const btn=el(key);
   if(titan&&key==='flight'){
     btn.textContent=mass>=60?'Void':Math.floor(100*mass/60)+'%';
     btn.classList.toggle('spent',mass<60);continue;
   }
   btn.textContent=key==='flight'&&echo?'✧ '+echo.toFixed(1):key==='flight'&&moon?'☾ '+moon.toFixed(1):cd?cd.toFixed(1):name;btn.classList.toggle('spent',cd>0);
 }
}

const wards=[],bolts=[],flashes=[];
const boltGeo=new T.SphereGeometry(1,8,6), playershot=new T.MeshBasicMaterial({color:0xffe2a2}),enemyshot=new T.MeshBasicMaterial({color:0xff5862});
const bloom=new T.PointLight(0xffb44c,0,4);scene.add(bloom);
const gateHalo=new T.Mesh(new T.TorusGeometry(1.4,.05,8,52),new T.MeshBasicMaterial({color:0x8dffec}));
gateHalo.position.copy(gate).y=1.6;scene.add(gateHalo);
let inspectYaw=0,inspectDrag=null,closeup=false,inspectBraced=false,inspectAim=0;
const shadowTile=document.createElement('canvas');shadowTile.width=shadowTile.height=64;
const shadeCtx=shadowTile.getContext('2d'),shadeGrad=shadeCtx.createRadialGradient(32,32,0,32,32,32);
shadeGrad.addColorStop(0,'rgba(2,5,8,.76)');shadeGrad.addColorStop(.55,'rgba(3,7,10,.35)');shadeGrad.addColorStop(1,'rgba(4,8,12,0)');
shadeCtx.fillStyle=shadeGrad;shadeCtx.fillRect(0,0,64,64);
const contact=new T.Mesh(new T.PlaneGeometry(1.2,.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTile),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
contact.rotation.x=-Math.PI/2;scene.add(contact);
let hero,mode='loading',health=100,kills=0,clock=0,lived=0,noteTime=0,hot=0,muted=false,goal=0;
const fire=createFireControl(scene,el('touchshot'),p=>p.y>=world.floorAt(p.x,p.z)&&free(p.x,p.z,.025,p.y)&&!contactAt(p));
let lastDirection=null;
let pendingShot = null;
let shotTarget = null;
let aim = 0;
let recoil = 0;
let cooldown = 0, swing=0;
let shotHold = 0;
let shotsFired = 0;
const chargeFill=el('charge-fill'), chargeLabel=el('charge-label');
function showCharge(){
 if(hunter){
   const action=rage.beast?'Revert':'Howl';
   el('abilityKey').textContent=action;el('flight').setAttribute('aria-label',action);
   el('rageText').textContent=rage.beast?'IRON MAW  ·  Revert at will':rage.rage===100?'RAGE FULL  ·  Howl ready':'RAGE  '+rage.rage+'%';
   el('rageFill').style.width=(rage.beast?100:rage.rage)+'%';
   el('touchshot').setAttribute('aria-label',rage.beast?'Aim claw strike':'Aim punch');
 }
 const reloadTime=pilot?PILOT.charge:RELOAD;
 for(let i=0;i<3;i++)el('ammo').children[i].style.setProperty('--fill',(1-reload[i]/reloadTime)*100+'%');
 const wait=queen?0:Math.max(cooldown,depleted());
 const progress=1-clamp(Math.max(cooldown/recovery(selected,combo),depleted()/reloadTime),0,1);
 const timer=(Math.ceil(wait*10)/10).toFixed(1)+'s';
 const button=el('touchshot');
 button.classList.toggle('recovering',wait>0);
 button.style.setProperty('--ready',progress*100+'%');
 const label=wait?timer:hunter?(rage.beast?'CLAW':'PUNCH'):doctor?'PUMP':captain?'THROW':lucien?'SLASH':'CAST';
 if(button.firstElementChild.textContent!==label)button.firstElementChild.textContent=label;
 const key=wait?timer:hunter?(rage.beast?'Claw':'Punch'):doctor?'Pump':captain?'Throw':lucien?'Slash':'Cast';
 if(el('attackKey').textContent!==key)el('attackKey').textContent=key;
 if(titan){
   const meter=el('gravityMeter'),meteor=wind>=GRAVITY.hold;
   meter.firstElementChild.textContent=mass>=60?'EVENT HORIZON READY':'EVENT HORIZON · '+Math.floor(mass*100/60)+'%';
   meter.lastElementChild.style.width=mass*100/60+'%';
   chargeLabel.textContent=wait?'Recover · '+timer:carryType?'Throw '+carryType:meteor?'Meteor ready':wind?'Lifting meteor':'Rock · Hold for meteor';
   chargeFill.style.transform='scaleX('+(wait?progress:wind?Math.min(1,wind/1.5):1)+')';
   if(!wait)button.firstElementChild.textContent=carryType?'THROW':meteor?'METEOR':'ROCK';
   return;
 }
 if(master){
   const step=queen?4:comboTime?combo%4:0;
   const bar=el('gambit');
   for(const [i,b] of [...bar.querySelectorAll('b')].entries()){
     b.classList.toggle('next',i===step);
     b.classList.toggle('spent',i===4&&flightCD>0);
   }
   bar.lastElementChild.style.width=(comboTime/windowTime*100)+'%';
   chargeLabel.textContent=wait?'Recover · '+timer:pieces[step]+(queen?' armed':' ready');
   chargeFill.style.transform='scaleX('+(wait?progress:1)+')';
   return;
 }
 const text=hunter?(wait?timer:rage.beast&&combo===2?'Ground smash ready':rage.beast?'Claws ready':'Gauntlets ready'):wait?(captain?'Orb':vamp?'Daggers':lucien?'Blade':depleted()?'Reload':doctor?'Gas':frost?'Ice':pilot?'Pulse':'Parasol')+' · '+timer:
   captain?(royal?'Barrage armed':cluster?'Orb ready':'Cluster Bloom ready'):
   lucien?(comboTime>0&&combo<3?'Slash '+(combo+1)+' ready':vamp?'Daggers ready':'Blade ready'):doctor?'Pump ready':frost?'Ice shard ready':pilot?'Pulse ready':'Parasol ready';
 if(captain)for(const cell of el('ammo').children)cell.style.setProperty('--fill',(1-cluster/6)*100+'%');
 if(lucien)for(let i=0;i<3;i++)el('ammo').children[i].style.setProperty('--fill',comboTime&&i<combo?'100%':'0%');
 if(chargeLabel.textContent!==text) chargeLabel.textContent=text;
 chargeFill.style.transform='scaleX('+progress+')';
}
const zoneNames=['West Chapel','Foundry Court','Ash Market'];
const clamp=T.MathUtils.clamp;
const light=new T.PointLight(0xffead9,8,6,2);scene.add(light);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}resize();addEventListener('resize',resize);
const journey=expedition(scene,world);
let jump=0,nearby=null,transition=0,locationAge=0,perch=0;
function beginJump(){
 if(mode==='play'&&health&&!jump&&!dash&&!flight){jump=.68;transmit('jump')}
}
function pickup(a){
 if(journey.used(a))return;
 journey.claim(a);audio.play(a.type==='seal'?'bell':'ready');
 if(a.type==='crate'||a.type==='barrel'){effects.burst(a.root.position.clone().add(vec(0,.65,0)),0xffbc6d,16);audio.play('break')}
 if(a.type==='potion')health=Math.min(maxHP,health+35);
 if(a.type==='vault')health=maxHP;
 const messages={seal:'District seal recovered  •  +15 marks',potion:'Restored vitality',chest:'Treasure  •  +10 marks',vault:'Cathedral treasury  •  +50 marks',door:'Shop unlocked',brazier:'The flame rises',secret:'A hidden passage opens',barrel:'+2 marks',crate:'+2 marks'};
 if(messages[a.type])note(messages[a.type]);
 hud();
}
function interact(){
 if(film||mode!=='play'||!nearby)return;
 const a=nearby;
 if(titan&&Object.hasOwn(cargo,a.type)&&!carryType){
   if(jump||dash)return;
   if(paired)transmit('lift',{key:a.key});
   else if(!journey.used(a)){
     carryType=a.type;journey.claim(a);audio.play('rift');
   }
   nearby=null;el('use').hidden=true;return;
 }
 if(a.type==='revive'){transmit('revive');return}
 if(a.type==='gate'){travelTo(a.value);return}
 if(a.type==='seal'&&guardian?.hp){note('Defeat the '+guardian.boss.name.slice(4)+' first');return}
 if(a.type==='vault'&&journey.data.seals.length<4){note('Bring one seal from each outer district');return}
 if(a.type==='secret'&&journey.zone.items.some(b=>b.type==='brazier'&&!journey.used(b))){note('Light all three violet braziers');return}
 if(paired){transmit('use',{key:a.key});return}
 pickup(a);
 if(a.type==='brazier'&&journey.zone.items.every(b=>b.type!=='brazier'||journey.used(b))){
   const door=journey.zone.items.find(b=>b.type==='secret');pickup(door);
   spawn('stalker',0,-23);
 }
 nearby=null;el('use').hidden=true;
}
function explore(dt){
 const state=journey.data;
 if(wards.some(w=>w.hp>0&&w.root.position.distanceTo(player)<10&&w.state!=='patrol'))battle=3.8;
 else battle=Math.max(0,battle-dt);
 if(guardian?.hp&&!guardian.introduced&&(guardian.wind||guardian.hp<guardian.max||guardian.root.position.distanceTo(player)<17)){
   guardian.introduced=true;note(guardian.boss.hint);hud();
 }
 const boss=king?.hp?king:guardian?.hp&&guardian.introduced&&guardian.root.position.distanceTo(player)<22?guardian:null;
 audio.music.play(boss?.kind??(battle?5:state.id),boss?.phase);
 const before=locationAge;
 locationAge+=dt;
 if(before<6&&locationAge>=6&&noteTime<=0&&state.id===0&&!goal)note(titan?'Hold for a meteor • Interact to lift objects':hunter?'Punch to build rage • Howl at 100%':captain?'Hold Throw to place the landing circle':lucien?'Move close • Release three slashes in succession':'Hold and drag to aim • Release to cast');
 if(before<14&&locationAge>=14&&noteTime<=0&&!goal&&!state.id)note('Cross mint gates for optional district seals');
 if(state.id!==3&&Math.floor((clock-dt)/19)!==Math.floor(clock/19))audio.play('thunder',Math.sin(clock),7);
 if(Math.floor(before/13)!==Math.floor(locationAge/13))audio.play('weather',Math.cos(clock),11);
 if(before>0&&Math.floor(locationAge/7)!==Math.floor(before/7))audio.play(['chime','wood','song','echo','wind'][state.id],.56*Math.sin(clock),12);
 let best=2.45;nearby=null;
 for(const a of journey.zone.items){
   if(journey.used(a))continue;
   const d=player.distanceTo(a.root.position);
   if(a.type==='coin'||a.type==='potion'){
     if(!paired&&d<1.1&&(a.type!=='potion'||health<maxHP))pickup(a);
   }else if(d<best){nearby=a;best=d}
 }
 if(paired){
   if(!health||request)nearby=null;
   else if(!partner.hp&&player.distanceTo(ally.root.position)<2.7)nearby={type:'revive'};
 }
 const label={revive:'Revive ally',door:'Open shop',seal:'Take seal',chest:'Open chest',vault:'Open vault',brazier:'Light brazier',secret:'Examine wall',barrel:'Break barrel',crate:'Break crate'};
 el('use').hidden=!nearby;
 if(nearby)el('use').textContent=(matchMedia('(pointer:coarse)').matches?'':keys.label('KeyF')+'  ·  ')+(nearby.type==='gate'?names[nearby.value]:label[nearby.type]);
 if(!paired&&state.id===2&&Math.abs(player.x)<3&&Math.abs(player.z+25)<4&&health<maxHP){health=Math.min(maxHP,health+dt*9);hud()}
}
function clearEncounter(){
 endFilm();gravity.clear();carryType=null;wind=0;heavy=false;
 slow=finishLock=0;combat.reset();
 spells.clear();for(const cloud of clouds)cloud.clear();
 for(const wave of waves)wave.update(1);
 chess.clear();queen=false;magic.clear();echo=moon=0;cluster=0;royal=false;
 swing=combo=comboTime=swingClock=nova=battle=0;fan.visible=false;
 for(const w of wards){scene.remove(w.root);w.rig?.dispose();w.shine.dispose()}wards.length=0;
 for(const b of bolts)scene.remove(b.obj);bolts.length=0;
 for(const f of flashes)scene.remove(f.obj);flashes.length=0;
 guardian=king=null;el('crown').hidden=true;effects.reset();wasAirborne=false;footDistance=0;
 fire.reset();pendingShot=shotTarget=null;held.clear();drag=null;stick.set(0,0);travel.set(0,0,0);
 el('stick').firstElementChild.style.transform='';el('target').style.display='none';el('touchAim').setAttribute('aria-pressed','false');
 el('use').hidden=true;nearby=null;ability='';perch=jump=flight=dash=hot=aim=recoil=cooldown=shotHold=0;
 reload.fill(0);
}
function loadEncounter(){
 const state=journey.data,id=state.id;
 enemyContext.floorAt=world.floorAt;
 bells.forEach((b,i)=>{b.root.visible=!id;b.awake=state.bells.includes(i);b.cup.material.color.setHex(b.awake?0x7ee1c8:0xc39852)});
 goal=state.bells.length;treasures=state.relics.length;kills=state.dead.length;
 visitors[id].forEach((args,i)=>{
   const token=id+'/'+i;
   if(!state.king||id)if(!state.dead.includes(token)){const w=spawn(...args);w.token=token}
 });
 if(!id&&goal===3&&!state.king){king=spawn('king',0,-28);king.cool=2.5}
 player.set(0,0,25);chase.reset(player);hero.resetMotion();hero.root.visible=true;hero.root.rotation.y=Math.PI;
 locationAge=0;audio.district(id);hud();showCharge();
}
function travelTo(id){
 if(paired){
   if(!partner.hp||!health){note('Revive your partner before travelling');return}
   if(!party.playing)queued=['travel',{to:id}];else transmit('travel',{to:id});
   return;
 }
 if(id===journey.data.id)return;
 clearEncounter();journey.visit(id);journey.save();loadEncounter();
 transition=1;audio.play('bell');note(names[id]+'  •  Checkpoint saved');
}
function restart(fresh=false){
 rage.beast=false;rage.rage=0;
 clearEncounter();journey.start(fresh);mass=titan?clamp(Number(journey.data.gravity)||0,0,60):0;
 if(hunter&&journey.data.maw){
   rage.beast=journey.data.maw.beast===true;
   rage.rage=clamp(Number(journey.data.maw.rage)||0,0,100);
 }
 health=maxHP;dashCD=flightCD=lastDamage=shotsFired=lived=0;
 loadEncounter();note(journey.data.id?names[journey.data.id]:'Find three gold bells • Tap Guide for help');
}
function atlas(){
 if(duel||run)return;
 if(mode!=='play')return;
 if(paired)party.pause(true);
 held.clear();fire.reset();pendingShot=null;swing=0;drag=null;stick.set(0,0);mode='atlas';
 const state=journey.data;const list=el('routes');list.replaceChildren();
 names.forEach((name,i)=>{
   const b=document.createElement('button'),here=i===state.id,visited=state.visited.includes(i);
   b.disabled=here||!visited;
   b.innerHTML='<strong>'+name+'</strong><small>'+(here?'Here':visited?'Travel':'Via '+names[i===4?0:i-1])+(state.seals.includes(i)?'  ·  Seal found':'')+'</small>';
   b.onclick=()=>{if(paired)queued=['travel',{to:i}];else{mode='play';travelTo(i)}el('atlas').close()};list.append(b);
 });
 el('heal').disabled=state.coins<5||health>=maxHP;
 el('balance').textContent=state.coins+' marks   ·   '+state.seals.length+'/4 seals';
 el('stick').firstElementChild.style.transform='';el('atlas').showModal();
}
function returnToAction(){
 if(paired){mode='hold';party.pause(false)}
 else mode='play';
}
el('atlas').onclose=()=>{if(mode==='atlas')returnToAction()};
el('closeAtlas').onclick=()=>el('atlas').close();
el('heal').onclick=()=>{
 if(paired){queued=['heal'];el('atlas').close();return}
 if(journey.data.coins>=5&&health<maxHP){journey.data.coins-=5;health=Math.min(maxHP,health+35);journey.save();hud();el('atlas').close();audio.play('ready')}
};
el('use').onclick=interact;el('jump').onpointerdown=e=>{e.preventDefault();beginJump()};
el('atlasBtn').onclick=atlas;
el('fresh').onclick=()=>{if(mode==='menu'){
   if(el('fresh').textContent==='Replace checkpoint?')enter(true);
   else {el('fresh').textContent='Replace checkpoint?';setTimeout(()=>el('fresh').textContent='New expedition',3500)}
 }};
let priorHero,priorMode;
function inspectModel(){
 priorHero=selected;priorMode=mode;
 hero.root.visible=true;
 hero.root.rotation.set(0,0,0);
 mode='inspect';closeup=false;inspectBraced=false;inspectAim=0;el('stance').setAttribute('aria-pressed','false');inspectYaw=0;inspectDrag=null;
 el('menu').hidden=true;el('atelier').hidden=false;el('detail').textContent='Face detail';
 el('atelier').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
const looks=document.querySelectorAll('[data-look]');
function chooseLook(name,temporary=false){
 if(!roster||mode==='pause')return;
 titan=name==='magnus';el('gravityMeter').hidden=!titan;
 master=name==='percival';queen=false;
 el('gambit').hidden=!master;el('ammo').hidden=master||titan;
 hunter=name==='maw';rage.beast=false;rage.rage=0;el('rage').hidden=!hunter;
 selected=name;doctor=name==='doctor';fan.geometry=doctor?sprayGeo:slashGeo;frost=name==='frost';pilot=name==='edmund';echo=0;vamp=name==='evangeline';moon=0;captain=name==='alistair';maxHP=hpFor(name);lucien=hunter||vamp||name==='lucien';
 fan.scale.setScalar(vamp?BLOOD.reach/2.56:1);fan.material.color.setHex(vamp?0xff3056:0xd58bff);
 const who=titan?'Magnus Kingsley':master?'Lord Percival Blackwood':hunter?'The Iron Maw':doctor?'The Plague Doctor':frost?'The Frost Duchess':pilot?'Edmund Sterling':vamp?'Evangeline Nocturne':captain?'Alistair Hawthorne':lucien?'Lucien Blackwood':'Seraphina Vale';
 const old=hero;
 hero=roster[name];
 if(old&&old!==hero){hero.root.position.copy(old.root.position);hero.root.rotation.copy(old.root.rotation)}
 for(const model of Object.values(roster))model.root.visible=model===hero;
 swing=combo=comboTime=swingClock=nova=aim=recoil=shotHold=cooldown=flight=0;reload.fill(0);shotTarget=null;
 fan.visible=false;hero.resetMotion();inspectAim=0;inspectBraced=false;
 el('stance').setAttribute('aria-pressed','false');
 el('stance').textContent=hunter?'Wolf form':doctor?'Pump stance':vamp?'Dagger stance':captain?'Throw stance':lucien?'Sword stance':'Casting stance';
 el('chosenHero').textContent=el('name').textContent=who;
 el('heroHP').textContent=maxHP+' HP';
 el('chosenImage').src='./portraits/'+name+'.jpg';
 el('playerName').textContent=who.toUpperCase();
 el('attackKey').textContent=hunter?(rage.beast?'Claw':'Punch'):doctor?'Pump':captain?'Throw':lucien?'Slash':'Cast';
 el('abilityKey').textContent=titan?'Void':master?'Queen':hunter?(rage.beast?'Revert':'Howl'):doctor?'Boost':frost?'Nova':pilot?'Echo':vamp?'Moon':captain?'Barrage':lucien?'Eclipse':'Soar';
 el('flight').setAttribute('aria-label',el('abilityKey').textContent);
 el('touchshot').firstElementChild.textContent=hunter?(rage.beast?'CLAW':'PUNCH'):doctor?'PUMP':captain?'THROW':lucien?'SLASH':'CAST';
 el('touchshot').setAttribute('aria-label',doctor?'Drag to aim a gas spray':captain?'Drag to throw an emerald orb':lucien?'Drag to direct a slash':'Drag to aim and release to cast');
 el('role').textContent=titan?'Iron Titan  ·  Tap for rock, hold for meteor. Lift objects with Interact. Fight for 60s to summon Event Horizon.':master?'Grandmaster  ·  Pawn, pawn, twin bishops, rook. Continue within 4s. Arm Queen, then aim and release for eight rays.':hunter?'Huntsman  ·  Fight to build rage. Howl at 100% and stay a wolf until you choose Revert.':doctor?'Poison Alchemist  ·  Pump purple gas at close range. Overpressure extends your reach for 5 seconds.':frost?'Ice Sorceress  ·  Cast ice shards. Frost Nova chills nearby enemies.':pilot?'Aether Pilot  ·  Rapid casts. Echo doubles each pulse with a weaker second shot.':vamp?'Twin daggers  ·  Dodge as bats. Blood Moon heals on hit.':captain?'Emerald orbs  ·  Aim the arc. Barrage empowers your next throw.':lucien?'Longsword  ·  Chain three slashes. Eclipse strikes all around you.':'Moon parasol  ·  Aim at range. Soar above danger.';
 for(const b of looks)b.setAttribute('aria-pressed',String(b.dataset.look===name));
 if(!temporary)try{localStorage.setItem('meridian.hero',name)}catch{}
}
for(const b of looks)b.onclick=()=>{chooseLook(b.dataset.look,true);audio.play('ready')};
el('inspect').onclick=inspectModel;
for(const gesture of ['pointerdown','keydown'])addEventListener(gesture,()=>audio.resume(),{once:true});
let returnMode='menu';
function openGuide(){
 if(el('journal').open||mode==='atlas')return;
 returnMode=mode;
 if(mode==='play'||mode==='round'){
   el('target').style.display='none';el('stick').firstElementChild.style.transform='';el('touchAim').setAttribute('aria-pressed','false');
   if(paired)party.pause(true);
   mode='journal';held.clear();stick.set(0,0);fire.reset();drag=null;pendingShot=null;fan.visible=false;
 }
 el('journal').showModal();el('journal').scrollTop=0;if(duel)el('duelGuide').scrollIntoView();else if(run)el('trialGuide').scrollIntoView();
}
el('help').onclick=el('how').onclick=openGuide;
el('understood').onclick=()=>el('journal').close();
el('journal').onclose=()=>{if(mode==='journal')returnToAction()};

el('stance').onclick=()=>{inspectBraced=!inspectBraced;if(hunter)el('stance').textContent=inspectBraced?'Human form':'Wolf form';el('stance').setAttribute('aria-pressed',String(inspectBraced))};
el('detail').onclick=()=>{closeup=!closeup;el('detail').textContent=closeup?'Full figure':'Face detail'};
function leaveSelection(confirm){
 chooseLook(confirm?selected:priorHero,!confirm);
 cam.clearViewOffset();mode=priorMode;inspectDrag=null;
 el('atelier').hidden=true;el('menu').hidden=false;el('inspect').focus({preventScroll:true});
 if(confirm)audio.play('chime');
}
el('back').onclick=()=>leaveSelection(false);
el('confirmHero').onclick=()=>leaveSelection(true);
function enter(fresh=false){if(!hero||mode==='play'||mode==='atlas')return;audio.resume();if(mode!=='pause'||fresh===true)restart(fresh===true||mode==='won');mode='play';el('hud').hidden=false;el('menu').hidden=true;hud();showCharge()}
function overlay(state,title,story,button){
 el('restartSolo').hidden=state!=='pause';
 el('hunts').hidden=el('duel').hidden=el('online').hidden=state==='pause';
 el('fresh').hidden=true;el('inspect').hidden=state==='pause';mode=state;fan.visible=false;drag=null;el('touchAim').setAttribute('aria-pressed','false');el('target').style.display='none';held.clear();stick.set(0,0);fire.reset();pendingShot=null;shotHold=0;el('stick').firstElementChild.style.transform='';
 el('menu').hidden=false;el('hud').hidden=true;el('title').innerHTML=title;el('story').textContent=story;el('start').textContent=button;
}
function pause(){if(paired){if(mode==='play'||mode==='round')party.pause(true);return}if(mode==='play')overlay('pause','City at<br><em>rest</em>','The wardens will wait. Return when you are ready.','Resume expedition');}
el('restartSolo').onclick=()=>el('restartConfirm').showModal();
el('keepSave').onclick=()=>el('restartConfirm').close();
el('eraseSave').onclick=()=>{el('restartConfirm').close();if(mode==='pause')enter(true)};
el('start').onclick=enter;el('pause').onclick=pause;el('mute').onclick=()=>{muted=!muted;audio.mute(muted);el('mute').textContent=muted?'Sound off':'Sound on'};
function note(s){el('caption').textContent=s;noteTime=3}
function hud(){el('health').style.transform='scaleX('+health/maxHP+')';el('vital').textContent=health+' / '+maxHP;if(duel)return;
 if(run)trialHud(run,settings);
 else{
 el('district').textContent=names[journey.data.id];
 el('count').textContent=goal+'/3 bells  ·  '+journey.data.seals.length+'/4 seals  ·  '+journey.data.coins+' marks'+(treasures?' · '+treasures+'/3 relics':'');
 el('mission').textContent=guardian?.hp?(guardian.introduced?'Defeat the boss':'Defeat the '+guardian.boss.name.slice(4)):journey.data.id?journey.objective():gateReady()?'Reach the north gate':king?'Defeat the Hollow King':'Wake the bell towers';
 }
 const leader=guardian||king;
 el('crown').hidden=!leader?.hp||!run&&!!guardian&&!guardian.introduced;
 if(leader){
   el('bossName').textContent=(leader.boss?.name.toUpperCase()||'HOLLOW KING')+'   /   '+(['','I','II','III'][leader.phase]);
   el('bossHP').style.width=100*leader.hp/leader.max+'%';
 }
}
function free(x,z,r=.29,y=0){if(run)return !outside(run.stage,x,z,r);if(duel)return !blocked(x,z,r,y);return Math.abs(x)<19.6-r&&z>-35.7+r&&z<31.7-r&&!world.colliders.some(c=>!c.disabled&&y<(c.height??12)&&x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ)}
function move(p,dx,dz,r){
 const y=p===player?(jump?Math.max(perch,p.y):perch):0;
 const solid=p===player&&!dash&&!flight&&!duel;
 if(dx&&free(p.x+dx,p.z,r,y))p.x+=dx*(solid?pathFraction(p,dx,0,wards):1);
 if(dz&&free(p.x,p.z+dz,r,y))p.z+=dz*(solid?pathFraction(p,0,dz,wards):1);
}
function unobstructed(a,b){const dist=a.distanceTo(b),steps=Math.ceil(dist/.42);for(let n=1;n<steps;n++){const t=n/steps;if(!free(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.03,1.2+a.y+(b.y-a.y)*t))return false}return true}
const streak=new T.CylinderGeometry(.008,.058,1,8);streak.rotateX(Math.PI/2);
const gleam=new T.MeshBasicMaterial({color:0xffb531,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false});
const iceGeo=new T.OctahedronGeometry(1),iceMat=new T.MeshBasicMaterial({color:0x8cecff});
const pulseMaterial=new T.MeshBasicMaterial({color:0x56ffce});
function expireBolt(b){
 if(spells.bolts[b.kind])effects.burst(b.obj.position,b.obj.material.color.getHex(),8,.75);
 scene.remove(b.obj);
}
function spawnBolt(start,dir,hostile,aether=false,power=PILOT.hit,ice=false,kind){
 const obj=new T.Mesh(ice?iceGeo:boltGeo,ice?iceMat:hostile?(spells.bolts[kind]||enemyshot):aether?pulseMaterial:playershot);obj.scale.set(hostile?.115:.075,hostile?.115:.075,hostile?.31:.55);if(ice)obj.scale.set(.096,.096,.47);obj.position.copy(start);
 obj.quaternion.setFromUnitVectors(vec(0,0,1),dir);if(!hostile){
   const trail=new T.Mesh(streak,gleam);trail.scale.set(12,12,-4.6);trail.position.z=-2.3;obj.add(trail);
 }
 scene.add(obj);bolts.push({obj,kind,dir,power:ice?47:aether?power:0,origin:start.clone(),hostile,ttl:hostile?3:1.5});
}
function flash(pos,mat,scale=1){const obj=new T.Mesh(boltGeo,mat);obj.position.copy(pos);obj.scale.setScalar(.13*scale);scene.add(obj);flashes.push({obj,ttl:.16,scale})}
// Manual input never selects or follows a warden. Freeze the vector on release.
function startFire(kind,e){
 if(film)return;
 if(titan&&!fire.source){wind=0;if(paired)transmit('channel',{on:true,press:++press})}
 fire.begin(kind,e);
}
function aimVector(kind){
 if(captain||master||titan){
   if(kind==='pad'&&fire.offset.lengthSq())return chase.movement(vec(fire.offset.x,0,fire.offset.y).multiplyScalar(.4));
   if(kind==='mouse'&&!held.has('KeyQ')){
     ray.setFromCamera(pointer,cam);aimPlane.constant=-player.y;
     const point=ray.ray.intersectPlane(aimPlane,vec());
     const d=point?point.sub(player):ray.ray.direction.clone();d.y=0;
     return d.setLength(point?clamp(d.length(),2,16):16);
   }
   return chase.movement(vec(0,0,-10));
 }
 if(kind==='pad'&&fire.offset.lengthSq()){
   return chase.movement(vec(fire.offset.x,0,fire.offset.y).normalize().multiplyScalar(22));
 }
 if(kind!=='mouse'&&!held.has('KeyQ'))return chase.movement(vec(0,0,-22));
 ray.setFromCamera(held.has('KeyQ')?center:pointer,cam);
 const origin=player.clone();origin.y+=1.28;
 aimPlane.constant=-origin.y;
 const point=vec();
 if(held.has('KeyQ'))return ray.ray.at(22,point).sub(origin);
 if(ray.ray.intersectPlane(aimPlane,point)&&point.distanceTo(cam.position)<48){
   return point.sub(origin).normalize().multiplyScalar(22);
 }
 return ray.ray.at(30,point).sub(origin);
}
function release(kind,cancel=false){
 if(fire.source?.id!==kind)return;
 if(health&&!cancel&&!fire.source.cancel&&mode==='play'&&!pendingShot&&!flight&&(queen||Math.max(cooldown,depleted())===0)){
   swing=0;pendingShot=aimVector(kind);heavy=titan&&wind>=GRAVITY.hold;
   if(lucien&&paired)sendAt=0;
 }
 wind=0;fire.reset();
}
function updatePlayerPose(dt, speed, moveYaw) {
 cluster=Math.max(0,cluster-dt);swingClock=Math.max(0,swingClock-dt);comboTime=Math.max(0,comboTime-dt);nova=Math.max(0,nova-dt);
 if(!comboTime&&(!master||!cooldown))combo=0;
 for(let i=0;i<3;i++)if(reload[i]>0){reload[i]=Math.max(0,reload[i]-dt);if(!reload[i])audio.play('ready')}
 cooldown=Math.max(0,cooldown-dt);
 shotHold=Math.max(0,shotHold-dt);
 recoil=Math.max(0,recoil-dt/(captain?THROW.follow:SHOT.kick));
 const input=pendingShot||(fire.source?aimVector(fire.source.id):held.has('KeyQ')?aimVector('space'):null);
 if(input)shotTarget=player.clone().add(vec(0,1.28,0)).add(input);
 const aiming=!flight&&Boolean(input||shotHold>0||swingClock);
 aim=clamp(aim+dt*(aiming?1/(captain?THROW.draw:lucien?.105:SHOT.raise):-1/SHOT.lower),0,1);
 const aimYaw=shotTarget&&aiming?Math.atan2(shotTarget.x-player.x,shotTarget.z-player.z):moveYaw;
 if (aimYaw!==undefined) {
   const difference=aimYaw-hero.root.rotation.y;
   hero.root.rotation.y+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-(aiming?28:13)*dt));
 }
 hero.root.position.copy(player);
 if(hunter){
   const smash=rage.beast&&combo===2;
   fan.geometry=smash?slamGeo:slashGeo;
   fan.scale.setScalar(blow({...rage,combo:combo+1}).range/2.56);
 }
 if(doctor)fan.scale.setScalar(echo?gas.boost/gas.reach:1);
 fan.visible=!!((lucien||doctor)&&fire.source&&!fire.source.cancel&&input);
 if(fan.visible){
   fan.position.copy(player);fan.position.y+=.09;
   fan.rotation.set(Math.PI/2,aimYaw,0,'YXZ');
 }
 if(lucien){
   swing=pendingShot?Math.min(aim,swing+dt/windup(selected,combo%3+1,hunter&&rage.beast)):0;
 }
 if(lucien&&pendingShot&&swing===1&&aim===1&&cooldown===0){
   const dir=pendingShot.clone();dir.y=0;dir.normalize();
   combo=combo%3+1;comboTime=CHAIN_WINDOW;swing=0;swingClock=followThrough(selected,combo);shotHold=swingClock;
   hero.root.rotation.y=Math.atan2(dir.x,dir.z);
   cooldown=recovery(selected,combo);
   lastDirection=dir.toArray();shotsFired++;pendingShot=null;
   audio.play(hunter&&rage.beast?'claw':selected,0,0,combo-1);sweep(dir);
 }
 if(captain)swing=pendingShot&&aim===1?Math.min(1,swing+dt/THROW.swing):0;
 hero.update(dt,{beast:hunter&&rage.beast,echo,moon,swingPhase:swing,orbReady:cooldown<.35,cut:lucien?stroke(selected,combo,swingClock,swing):0,chain:lucien&&pendingShot?combo%3+1:combo,burst:nova,speed:Math.min(6,speed),moveYaw,impact:hot,hitSide,air:Math.sin(flight*Math.PI/1.35)+.7*Math.sin(jump*Math.PI/.68),evade:dash?Math.sin(Math.PI*dash/.27):0,flying:flight>0,aim,aimAt:shotTarget,fire:recoil,time:clock});
 if(titan){
   if(!paired&&fire.source&&!carryType)wind=Math.min(GRAVITY.hold,wind+dt);
   const type=carryType||((pendingShot?heavy:wind>=GRAVITY.hold)?'meteor':'rock');
   const move=input&&toss(player,input.toArray(),type,(...args)=>!free(...args),world.floorAt);
   gravity.preview(fire.source&&!fire.source.cancel&&move);
   if(pendingShot&&aim===1&&!cooldown){
     if(move){
       lastDirection=pendingShot.toArray();
       if(paired)transmit('attack',{dir:lastDirection,meteor:heavy});
       else gravity.launch(move);
       carryType=null;cooldown=recovery(selected);shotHold=.3;recoil=1;shotsFired++;
       audio.play(type==='meteor'?'thunder':'magnus');
       combat.cast(hero.muzzle.getWorldPosition(vec()),hero.root.rotation.y,selected);
     }
     heavy=false;pendingShot=null;
   }
   showCharge();return;
 }
 if(master){
   const n=queen?5:comboTime?combo%4+1:1;
   const move=input&&playMove(player,input.toArray(),n,(...args)=>!free(...args),world.floorAt);
   chess.preview(fire.source&&!fire.source.cancel&&move);
   if(pendingShot&&aim===1&&(queen?!jump&&!dash:!cooldown)){
     if(move){
       lastDirection=pendingShot.toArray();
       if(paired)transmit(queen?'skill':'attack',{dir:lastDirection});
       else chess.launch(move);
       if(queen){flightCD=queenTime;queen=false;note('Queen’s Judgment')}
       else{combo=n;comboTime=n===4?0:windowTime;cooldown=recovery(selected,n)}
       combat.cast(hero.muzzle.getWorldPosition(vec()),hero.root.rotation.y,selected);
       audio.play(n===5?'skill-percival':n===4?'quake':n===3?'rift':'percival');
       shotsFired++;shotHold=.31;recoil=1;
     }
     pendingShot=null;
   }
   showCharge();return;
 }
 if(captain){
   const kind=royal?'royal':cluster?'plain':'cluster';
   const path=input&&spell(player,input.toArray(),kind,world.floorAt,(...args)=>!free(...args));
   magic.preview(fire.source&&!fire.source.cancel&&path,!cooldown);
   if(pendingShot&&swing===1&&!cooldown){
     combat.cast(hero.muzzle.getWorldPosition(vec()),hero.root.rotation.y,selected);
     lastDirection=pendingShot.toArray();
     if(paired)transmit('attack',{dir:lastDirection,royal,swing:0});else magic.launch(path,false,hero.muzzle.getWorldPosition(vec()));
     if(royal)flightCD=18;else if(!cluster)cluster=6;
     pendingShot=null;royal=false;swing=0;cooldown=recovery(selected);shotHold=THROW.follow;recoil=1;shotsFired++;audio.play('alistair');
   }
   showCharge();return;
 }
 if(!doctor&&!lucien&&fire.source&&shotTarget&&!flight){
   const start=aim===1&&!duel?hero.muzzle.getWorldPosition(vec()):player.clone().add(vec(0,1.28,0));
   fire.draw(start,shotTarget.clone().sub(start).normalize(),Math.max(depleted(),cooldown)===0);
 }
 if (!lucien&&pendingShot&&aim===1&&cooldown===0&&!depleted()) {
   const tip=hero.muzzle.getWorldPosition(vec());
   const direction=doctor?pendingShot.clone().setY(0).normalize():duel?pendingShot.clone().normalize():shotTarget.clone().sub(tip).normalize();lastDirection=direction.toArray();
   combat.cast(tip,hero.root.rotation.y,selected);
   if(doctor){
     clouds[0].cast(player,direction,echo,unobstructed,tip);
     if(paired)transmit('attack',{dir:direction.toArray()});
     else for(const w of wards){
       const p=w.root.position;
       if(w.hp&&exposed(player,direction,p,echo)&&unobstructed(player,p)){
         infect(w,null);damage(w,{origin:player,dir:direction},p.clone().add(vec(0,1,0)),gas.hit);
       }
     }
   }else if(paired)transmit('attack',{dir:direction.toArray(),tip:tip.toArray()});else {
     spawnBolt(castStart(player,tip,direction,wards),direction,false,pilot,PILOT.hit,frost);
     if(echo){
       const origin=wingShot(tip,direction);
       if(free(origin.x,origin.z,.04,origin.y))spawnBolt(origin,direction,false,true,PILOT.extra);
     }
   }
   if(!doctor)bloom.position.copy(tip);
   audio.play(selected);
   shotsFired++;
   pendingShot=null;
   reload[reload.indexOf(0)]=pilot?PILOT.charge:RELOAD;
   cooldown=recovery(selected);
   shotHold=SHOT.hold;
   recoil=1;
 }
 showCharge();
}
addEventListener('keydown',e=>{
 if(el('party').open||el('bindings').open||el('journal').open||el('restartConfirm').open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(mode==='inspect'){
   if(e.key==='Escape')leaveSelection(false);
   if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
     e.preventDefault();
     const cols=getComputedStyle(el('atelier').querySelector('.roster')).gridTemplateColumns.split(' ').length;
     const offset={ArrowLeft:-1,ArrowRight:1,ArrowDown:cols,ArrowUp:-cols}[e.key];
     const button=looks[([...looks].findIndex(b=>b.dataset.look===selected)+offset+looks.length)%looks.length];
     button.focus();button.click();
   }
   return;
 }
 const code=keys.resolve(e.code);
 if(!code)return;
 if(mode==='atlas'){
   if(!e.repeat&&(code==='Escape'||code==='KeyM')){e.preventDefault();el('atlas').close()}
   return;
 }
 if(code==='Escape'&&!e.repeat){
   if(mode==='play'||mode==='round')pause();else if(mode==='pause')enter();
   return;
 }
 if(film||mode!=='play')return;
 e.preventDefault();
 if(e.repeat)return;
 if(code==='KeyH'){openGuide();return}
 if(code==='KeyM'){atlas();return}
 if(code==='KeyF'){interact();return}
 held.add(code);
 if(code==='KeyJ')beginJump();
 if(code==='KeyE')trigger('dash');
 if(code==='KeyR')trigger('flight');
 if(code==='KeyC')chase.recenter();
 if(code==='Space')startFire('space');
});
addEventListener('keyup',e=>{
 const code=keys.resolve(e.code);
 if(!held.delete(code))return;
 if(code==='Space')release('space');
 if(code==='KeyQ')el('target').style.display='none';
});
addEventListener('blur',()=>paired?resetInputs():pause());
const canvas=renderer.domElement;
let drag=null,treasures=0;
function point(e){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
 if(!held.has('KeyQ'))el('target').style.cssText='display:block;left:'+e.clientX+'px;top:'+e.clientY+'px';
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(mode==='inspect'){inspectDrag=e.clientX;canvas.setPointerCapture(e.pointerId);return}
 if(mode!=='play')return;
 canvas.setPointerCapture(e.pointerId);
 if(e.button===2||e.pointerType==='touch'){
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
 }else if(e.button===0){point(e);startFire('mouse')}
};
canvas.onpointermove=e=>{
 if(mode==='inspect'&&inspectDrag!==null){inspectYaw+=(e.clientX-inspectDrag)*.012;inspectDrag=e.clientX;return}
 if(mode!=='play')return;
 if(drag?.id===e.pointerId){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<6)return;
   drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
   chase.orbit(dx,dy);
   if(!held.has('KeyQ'))el('target').style.display='none';
 }else if(e.pointerType==='mouse')point(e);
};
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(drag?.id===e.pointerId){
   if(mode==='play'&&!drag.moved&&e.pointerType==='touch'&&e.type==='pointerup'){point(e);startFire('mouse');release('mouse')}
   drag=null;
 }
 if(e.pointerType==='mouse'&&fire.source?.id==='mouse'){point(e);release('mouse',e.type==='pointercancel')}
 inspectDrag=null;
};

el('touchAim').onclick=()=>{
 const enabled=!held.has('KeyQ');
 if(enabled)held.add('KeyQ');else {held.delete('KeyQ');el('target').style.display='none'}
 el('touchAim').setAttribute('aria-pressed',String(enabled));
};
const joy=el('stick');function stickAt(e){const r=joy.getBoundingClientRect();stick.set((e.clientX-r.left-r.width/2)/(r.width*.38),(e.clientY-r.top-r.height/2)/(r.height*.38));if(stick.length()>1)stick.normalize();joy.firstElementChild.style.transform='translate('+stick.x*27+'px,'+stick.y*27+'px)'}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);stickAt(e)};joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))stickAt(e)};joy.onpointerup=joy.onpointercancel=()=>{stick.set(0,0);joy.firstElementChild.style.transform=''};
const pad=el('touchshot');
pad.oncontextmenu=e=>e.preventDefault();
pad.onpointerdown=e=>{if(mode==='play')startFire('pad',e)};
pad.onpointermove=fire.move;
pad.onpointerup=e=>{
 if(fire.source?.pointer!==e.pointerId)return;
 fire.move(e);release('pad');
};
pad.onpointercancel=pad.onlostpointercapture=e=>{
 if(fire.source?.pointer===e.pointerId)release('pad',true);
};
canvas.addEventListener('mousedown',e=>{
 if(mode==='play'&&e.button===0&&drag&&held.has('KeyQ'))startFire('mouse');
});
addEventListener('mouseup',e=>{if(e.button===0)release('mouse');if(e.button===2)drag=null});
const map=el('map').getContext('2d');
function chart(){if(run)return trialRadar(map,player,ally.root.position,guardian||king,chase.yaw,run);if(duel)return radar(map,player,ally.root.position,chase.yaw,duel);map.clearRect(0,0,132,132);const X=x=>66+x*1.6,Z=z=>66+z*1.55;
 map.fillStyle='#86938e66';for(const c of world.colliders)if(!c.disabled)map.fillRect(X(c.minX),Z(c.minZ),(c.maxX-c.minX)*1.6,(c.maxZ-c.minZ)*1.55);
 const dot=(p,r,color)=>{map.beginPath();map.fillStyle=color;map.arc(X(p.x),Z(p.z),r,0,Math.PI*2);map.fill()};
 for(const a of journey.zone.items)if(!journey.used(a)){
   if(a.type==='gate')dot(a.root.position,4,'#64ffde');
   if(['door','seal','chest','vault','secret','brazier'].includes(a.type))dot(a.root.position,3,a.type==='brazier'?'#dd85ff':'#ffe393');
 }
 if(paired)dot(ally.root.position,4.5,'#65caff');
 if(!journey.data.id)bells.forEach(b=>{
   dot(b.root.position,b.awake?2.5:5,b.awake?'#70c7b7':'#ffd081');
   if(!b.awake)dot(b.root.position,2,'#453229');
 });wards.forEach(w=>{if(w.hp>0)dot(w.root.position,w.king||w.boss?5:2,w.king||w.boss?'#ffe36c':'#ef7877')});if(!journey.data.id)dot(gate,3,gateReady()?'#9affdd':'#777d79');map.save();map.translate(X(player.x),Z(player.z));map.rotate(-chase.yaw);map.fillStyle='#fff';map.beginPath();map.moveTo(0,-11);map.lineTo(-4,-5);map.lineTo(4,-5);map.fill();map.restore();dot(player,4,'#fff');map.fillStyle='#c4b59b';map.font='9px sans-serif';map.fillText('N',94,16)}
// Online play keeps local input, camera and animation responsive while the room
// owns encounters. The other hero is already loaded for the selection screen.
const heroName=key=>key==='magnus'?'Magnus':key==='percival'?'Percival':key==='maw'?'Iron Maw':key==='doctor'?'Doctor':key==='frost'?'Duchess':key==='edmund'?'Edmund':key==='evangeline'?'Evangeline':key==='alistair'?'Alistair':key==='lucien'?'Lucien':'Seraphina';
let duel=null,court,mirror,run=null,settings,removeArena;
let paired=false,ally,partner,epoch=0,correction=0,sendAt=0,localSpeed=0;
let partnerStep=0,partnerCut=0,partnerCombo=0,partnerFire=0,partnerBurst=0,partnerHit=0,partnerYaw=0;
let request=null,queued=null,restoring=false;
const serverBolts=new Map();
const allyShadow=contact.clone();allyShadow.visible=false;scene.add(allyShadow);
function resetInputs(){
 wind=0;heavy=false;
 held.clear();stick.set(0,0);travel.set(0,0,0);drag=null;fire.reset();pendingShot=null;swing=0;ability='';fan.visible=false;
 el('stick').firstElementChild.style.transform='';el('target').style.display='none';el('touchAim').setAttribute('aria-pressed','false');
}
const party=setupParty({
 name:()=>heroName(selected),
 hero:()=>selected,
 pick:(key,newTrial)=>{if(!paired||newTrial)chooseLook(key,true)},
 async prepare(id){
   if(mirror)return;
   mirror=await (id==='vale'?createHero():createLucien(id==='alistair',id==='evangeline',id==='edmund',id==='frost',id==='doctor',id==='maw',id==='percival',id==='magnus'));
   lightFigure(renderer,mirror.root);mirror.root.visible=false;scene.add(mirror.root);
 },
 begin(isDuel,challenge){
   settings=challenge;run=null;
   if(settings){
     el('hud').classList.add('trial');
     el('atlasBtn').disabled=true;el('atlasBtn').setAttribute('aria-label','Boss arena radar');
     el('map').setAttribute('aria-label','Orange boss, white player and blue ally');
   }
   if(isDuel){
     court??=buildCourt(scene,world);
     duel={phase:'loading',radius:null};
     if(lucien)fan.scale.setScalar(KIT[selected].reach/2.56);
     maxHP=KIT[selected].hp;
     el('hud').classList.add('dueling');el('duelHUD').hidden=true;
     el('atlasBtn').disabled=true;el('atlasBtn').setAttribute('aria-label','Duel radar');
     el('map').setAttribute('aria-label','Red rival, blue player and arena pillars');
     el('caption').textContent='';noteTime=0;
   }
   paired=true;epoch=0;partner=null;queued=null;
   ally=null;
   el('hud').classList.add('paired');el('partner').hidden=false;
   el('menu').hidden=true;el('hud').hidden=false;el('online').hidden=true;
   lived=lastDamage=shotsFired=0;audio.resume();
 },
 stop(choosing){
   if(!paired)return;
   resetInputs();
   if(choosing&&mode==='journal'){mode='hold';el('journal').close()}
   if(mode==='play'||mode==='round')mode='hold';
 },
 resume(){restoring=true;if(settings&&!epoch){mode='hold';return}if(!el('journal').open&&!el('atlas').open)mode='play'},
 world:applyWorld
});
function transmit(act,extra={}){
 if(!paired||!epoch||!party.playing||!health||run&&run.phase!=='fight')return;
 party.send({type:'input',epoch,p:player.toArray(),angle:hero.root.rotation.y,aim,swing,speed:localSpeed,act,...extra});
 sendAt=performance.now()+98;
}
function applyWorld(m,i){
 const self=m.players[i],friend=m.players[1-i],data=m.data;
 const changed=m.epoch!==epoch,previous=journey.data;
 const first=epoch===0;
 const lastPhase=run?.phase;
 run=m.trial||null;
 if(changed){
   clearEncounter();epoch=m.epoch;
   for(const b of serverBolts.values())scene.remove(b.obj);
   serverBolts.clear();
   ally=duel&&friend.hero===selected?mirror:roster[friend.hero];ally.resetMotion();ally.root.visible=true;allyShadow.visible=true;
   partnerStep=partnerCut=partnerFire=partnerBurst=partnerHit=0;
   locationAge=localSpeed=0;audio.district(data.id);
   if(!first)transition=1;
   if(duel){
     el('jump').textContent='Jump';
     el('dash').textContent=pilot?'Boost':vamp?'Bats':captain?'Blast':'Dodge';
     el('flight').textContent=el('abilityKey').textContent;
     for(const key of ['dash','flight'])el(key).classList.remove('spent');
   }
   if(!duel&&!run)note(first?'Blue marks your ally • Use Revive if they fall':names[data.id]+' • Party arrived');
 }
 if(duel){
   const old=duel.phase;
   duel=m.duel;scorecard(m,i);el('duelHUD').hidden=false;
   const locked=duel.phase==='countdown'||duel.phase==='result';
   if(party.playing&&!el('journal').open)mode=locked?'round':'play';
   if(locked&&old!==duel.phase){
     resetInputs();magic.clear();noteTime=0;el('caption').style.opacity=0;
     if(duel.phase==='result')audio.play(duel.winner===i?'win':'bell');
   }
   if(old!==duel.phase&&!locked){
     audio.play(duel.phase==='sudden'?'warn':'bell');
     note(duel.phase==='sudden'?'Stay inside the ring · Next hit wins':'Fight');
     if(duel.phase==='fight')noteTime=1;
   }
 }else if(run){
   if(changed){
     removeArena?.();removeArena=coliseum(scene,world,run.stage);
     el('partner').textContent='';noteTime=0;el('caption').style.opacity=0;
     audio.music.play(stages[run.stage].kind,m.foes[0]?.phase);
   }
   if(party.playing&&!el('journal').open)mode=run.phase==='fight'?'play':'round';
   if(lastPhase!==run.phase||changed){
     if(run.phase==='fight'){
       audio.play('bell');chase.reset(player);
     }else{
       resetInputs();magic.clear();noteTime=0;el('caption').style.opacity=0;
       el('use').hidden=true;nearby=null;
       audio.play(run.phase==='intro'?'warn':run.cleared===run.total?'win':'bell');
       if(run.phase==='clear'){
         for(const a of m.players)if(a.hp)effects.burst(vec(...a.p).add(vec(0,1,0)),0xffcd71,52,1.8);
       }
     }
   }
 }else journey.sync(data,changed);
 if(changed||restoring||correction!==self.correction||!self.hp||!health){
   player.fromArray(self.p);correction=self.correction;
   if(changed||restoring){
     hero.root.rotation.y=self.angle;hero.root.position.copy(player);hero.root.visible=true;
     hero.resetMotion();chase.reset(player,duel?(changed?(self.p[2]<0?Math.PI:0):chase.yaw):0);travel.set(0,0,0);
     ally.root.position.fromArray(friend.p);ally.root.rotation.y=friend.angle;
     reload.splice(0,3,...self.ammo);cluster=self.cluster;flightCD=self.skill;dashCD=self.dodge;cooldown=self.cd;combo=self.combo;comboTime=self.chain;
     flight=self.flight;jump=self.jump;dash=0;
   }
 }
 // A room loss opens the results panel just before the final HP snapshot.
 if(party.lost&&!changed&&!restoring&&((health&&!self.hp)||(partner?.hp&&!friend.hp)))fallTailUntil=performance.now()+1900;
 if(!changed&&!restoring&&self.hp<health){chase.impact();audio.play(self.hp?'hurt':'fall-'+self.hero);hot=1;effects.burst(player.clone().add(vec(0,1,0)),0xff8b93,12)}
 if(partner&&friend.hp<partner.hp)partnerHit=1;
 if(!changed&&!restoring&&partner?.hp&&!friend.hp)sound('fall-'+friend.hero,vec(...friend.p));
 if(!self.hp&&health)resetInputs();
 if(hunter){
   if(!changed&&self.beast!==rage.beast){combo=comboTime=swingClock=0;if(self.beast)nova=.47;transformFX(player,self.beast)}
   rage.beast=self.beast;rage.rage=self.rage;flightCD=self.skill;
 }
 echo=self.echo;moon=self.moon;health=self.hp;partner=friend;restoring=false;
 el('down').hidden=!!duel||!!health;
 el('hud').classList.toggle('spectating',!!run&&!health);
 el('down').textContent=run?.remaining===0?'Down • No revives left':'Down • '+heroName(friend.hero)+' can revive you';
 if(!changed&&data.bells.length>previous.bells.length){
   audio.play('bell');if(data.bells.length===3)flightCD=0;
   note(data.bells.length===3?'The Hollow King awaits at the north gate':'Bell awakened • Party healed');
 }
 if(!run&&!changed&&!previous.king&&data.king){audio.play('bell');note('The crown falls • Cross the north gate')}
 if(!changed&&previous.relics.length<data.relics.length)note('Meridian relic recovered');
 goal=data.bells.length;kills=data.dead.length;treasures=data.relics.length;
 for(const b of bells){
   b.root.visible=!duel&&!run&&!data.id;b.awake=data.bells.includes(b.index);
   b.cup.material.color.setHex(b.awake?0x7ee1c8:0xc39852);
 }
 for(const f of m.foes){
   let w=wards.find(w=>w.token===f.key);
   if(!w){
     w=spawn(f.kind,f.p[0],f.p[2]);w.token=f.key;w.max=f.max;w.remote=vec();
     if(w.king)king=w;
   }
   if(!f.hp&&w.hp){
     const consumed=film?.targets.includes(f.key);
     w.fall=changed||consumed?0:.48;w.root.visible=!changed&&!consumed;w.mark.visible=w.bar.visible=false;
     if(!changed){if(w.boss&&!run)victory(w);effects.burst(w.root.position,w.color,22);sound(w.boss||w.king?'break':'vanish-'+w.kind,w.root.position)}
   }

   if(run&&f.hp&&f.phase>w.phase&&!changed){note(f.phase===3?'Final phase • Faster attacks':'Phase II • Watch the volleys');audio.play('phase')}
   if(!run&&(w.king||w.boss)&&w.phase===1&&f.phase===2)note(w.boss?w.boss.name+' • Phase II':'Hollow King • The final toll');
   w.remote.fromArray(f.p);w.remoteYaw=f.angle;w.chill=f.chill||0;w.poison=f.poison;
   w.moving=w.step!==f.step;
   if(f.target)w.target.fromArray(f.target);
   for(const key of ['hp','step','wind','area','phase','state'])w[key]=f[key];
 }
 if(titan){
   mass=self.gravity||0;carryType=self.carry||null;
   // The room acknowledges this specific hold before advertising a meteor.
   if(fire.source&&!carryType&&self.press===press)wind=Math.min(GRAVITY.hold,self.held);
 }
 usedProps=data.used;
 if(m.film){
   if(!film){
     const caster=m.film.caster===i?hero:ally;
     const models=m.film.targets.map(k=>duel?(k===i?hero:ally).root:wards.find(w=>w.token===k)?.body).filter(Boolean);
     showFilm(m.film,caster,models);
   }else film.age=m.film.age;
 }else if(film)endFilm();
 const alive=new Set();
 for(const [id,owner,p,dir,kind] of m.shots){
   alive.add(id);let b=serverBolts.get(id);
   if(!b){
     spawnBolt(vec(...p),vec(...dir),owner===-1,m.players[owner]?.hero==='edmund',PILOT.hit,m.players[owner]?.hero==='frost',kind);
     b=bolts.pop();b.to=vec();serverBolts.set(id,b);

   }
   b.to.fromArray(p);
 }
 for(const [id,b] of serverBolts)if(!alive.has(id)){expireBolt(b);serverBolts.delete(id)}
 for(const [event,key,value,by,origin] of m.events){
   if(event==='spray'&&key!==i)clouds[1].cast(vec(...friend.p),vec(...value),by,unobstructed,ally.muzzle.getWorldPosition(vec()));
   if(event==='gravity'){
     gravity.launch(key);
     if(value===i)cooldown=self.cd;
   }
   if(event==='gambit'){
     chess.launch(key);
     if(value===i){
       combo=self.combo;comboTime=self.chain;cooldown=self.cd;flightCD=self.skill;
     }else partnerFire=1;
   }
   if(event==='cue')sound(key,vec(...value));
   if(event==='lob')magic.launch(key,true,(value===i?hero:ally).muzzle.getWorldPosition(vec()));
   if(event==='bloom')detonate(key);
   if(event==='attack'&&key===i){
     cooldown=Math.max(cooldown,self.cd);
     if(lucien)combo=value;
   }
   if(event==='attack'&&key!==i){
     if(friend.hero==='maw'||friend.hero==='lucien'||friend.hero==='evangeline'){
       partnerCut=followThrough(friend.hero,value);partnerCombo=value;
       combat.slash(vec(...friend.p),friend.angle,friend.hero,value,friend.beast);
       sound(friend.beast?'claw':friend.hero,ally.root.position,value-1)}
     else{partnerFire=1;combat.cast(ally.muzzle.getWorldPosition(vec()),friend.angle,friend.hero);sound(friend.hero,ally.root.position)}
   }
   if(event==='skill'&&key!==i){
     if(friend.hero==='frost'){waves[1].cast(vec(...friend.p),duel?4:6);partnerBurst=.47}
     if(friend.hero==='lucien')partnerBurst=.47;
     if(friend.hero==='maw'){partnerBurst=friend.beast?.47:0;transformFX(vec(...friend.p),friend.beast)}
     else sound('skill-'+friend.hero,ally.root.position);
   }
   if(event==='flash')foeImpact(vec(...key),value,by);
   if(event==='revive'){audio.play('revive');note(heroName(m.players[key].hero)+' revived')}
   if(event==='item'){
     const text={barrel:'+2 marks',crate:'+2 marks',seal:'District seal recovered',vault:'Treasury opened',potion:'Vitality restored',secret:'Hidden passage opened',brazier:'The flame rises',door:'Shop unlocked',chest:'Treasure • +10 marks'};
     if(text[key])note(text[key]);audio.play(key==='seal'?'bell':'ready');
     effects.burst(vec(value,world.floorAt(value,by)+.6,by),0xffbc6d,9);
   }
   if(event==='duelHit'){
     const p=vec(...m.players[key].p).add(vec(0,1.3,0));
     const heavy=value>=26;
     combat.impact(p,vec(...m.players[by].p),m.players[by].hero,heavy,!m.players[key].hp,0);
     if(by===i){
       impactLabel(p,value,heavy);
       chase.contact(heavy?.85:.29,!friend.hp);
       sound(heavy?'crit':'hit',p);
     }
   }
   if(event==='hit'){
     const w=wards.find(w=>w.token===key);
     if(w){
       const p=w.root.position.clone().add(vec(0,1.3,0)),source=m.players[by];
       w.hurt=.25;impactLabel(p,value,value>=70,by===i);
       contactFX(w,p,vec(...(origin||source.p)),source.hero,value,value>=70,by===i);
       sound(value>=70?'crit':'hit',p);
     }
   }
 }
 request=m.vote;
 el('proposal').hidden=!request;
 if(request){
   el('proposal').querySelector('span').textContent=request.by===i?'Waiting to travel to '+names[request.to]:'Travel to '+names[request.to]+'?';
   el('agree').hidden=request.by===i;
 }
 if(queued&&party.playing){transmit(...queued);queued=null}
 hud();showCharge();
}
el('agree').onclick=()=>{if(request)transmit('accept',{to:request.to})};
el('decline').onclick=()=>transmit('cancel');
function followPartner(dt,speed){
 localSpeed=speed;
 if(performance.now()>=sendAt)transmit();
 const p=ally.root.position,target=vec(...partner.p);
 const d=p.distanceTo(target);
 if(partner.speed>.6&&partner.hp&&!partner.jump&&!partner.flight&&!partner.dash){
   partnerStep+=partner.speed*dt;
   if(partnerStep>1.13){sound('step',p);partnerStep=0}
 }
 if(d>.03)partnerYaw=Math.atan2(target.x-p.x,target.z-p.z);
 const blend=1-Math.exp(-17*dt);
 p.lerp(target,d>4?1:blend);
 const a=partner.angle-ally.root.rotation.y;
 ally.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*blend;
 partnerCut=Math.max(0,partnerCut-dt);partnerFire=Math.max(0,partnerFire-dt/(partner.hero==='alistair'?THROW.follow:SHOT.kick));
 partnerBurst=Math.max(0,partnerBurst-dt);partnerHit=Math.max(0,partnerHit-dt*2.5);
 ally.update(dt,{beast:partner.beast,time:clock,echo:partner.echo,moon:partner.moon,speed:partner.speed,moveYaw:partnerYaw,impact:partnerHit,
   aim:partner.aim,swingPhase:partner.swing,orbReady:partner.cd<.35,fire:partnerFire,cut:partner.hero==='alistair'?0:stroke(partner.hero,partnerCombo,partnerCut,partner.swing),
   chain:partnerCut?partnerCombo:partner.combo%3+1,burst:partnerBurst,
   air:Math.sin(partner.flight*Math.PI/1.35)+.7*Math.sin(partner.jump*Math.PI/.68),
   flying:partner.flight>0,evade:Math.sin(partner.dash*Math.PI/.27)});
 ally.root.rotation.z=partner.hp?0:1.36;hero.root.rotation.z=health?0:1.36;
 allyShadow.position.copy(p).y=world.floorAt(p.x,p.z)+.034;
 for(const b of serverBolts.values())b.obj.position.lerp(b.to,blend);
 if(duel)return;
 const label=heroName(partner.hero)+'  ·  '+(partner.hp?partner.hp+' HP':'DOWN')+'  ·  '+Math.round(p.distanceTo(player))+' m';
 if(el('partner').textContent!==label)el('partner').textContent=label;
}

function tick(dt){
 if(paired&&!partner)return;
 lived+=dt;hot=Math.max(0,hot-dt*2.5);el('hurt').style.opacity=hot*.65;
 const mx=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'))+stick.x;
 const mz=Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'))+stick.y;
 const direct=chase.movement(vec(mx,0,mz));if(direct.length()>1)direct.normalize();const sprint=held.has('ShiftLeft')||held.has('ShiftRight')||stick.length()>.92;
 if(paired&&!health){direct.set(0,0,0);travel.set(0,0,0);dash=flight=jump=0;pendingShot=null;fire.reset()}
 jump=Math.max(0,jump-dt);
 if(titan&&!paired){
   mass=gravityCharge(mass,dt,wards.some(w=>w.hp&&(w.alert>0||w.root.position.distanceTo(player)<14)));
   journey.data.gravity=mass;
 }
 mobility(dt,direct);
 if(film)return;
 if(carryType)direct.multiplyScalar(.61);
 travel.lerp(direct.multiplyScalar(flight?8:(sprint?SPRINT_SPEED:WALK_SPEED)*(hunter&&rage.beast?maw.speed:duel?KIT[selected].speed:vamp?BLOOD.speed:captain?.88:1)),1-Math.exp(-14*dt));
 const previousX=player.x,previousZ=player.z;
 if(dash){
   for(let i=0;i<5;i++)move(player,dashVector.x*dt*2.7,dashVector.z*dt*2.7,.29);
 }else move(player,travel.x*dt,travel.z*dt,.29);
 const ground=world.floorAt(player.x,player.z);
 perch=0;
 for(const c of world.colliders){
   if(!c.disabled&&c.height<=player.y+.01&&c.height>ground&&player.x+.29>c.minX&&player.x-.29<c.maxX&&player.z+.29>c.minZ&&player.z-.29<c.maxZ)perch=Math.max(perch,c.height);
 }
 player.y=Math.max(perch,ground+1.5*Math.sin(jump*Math.PI/.68)+2.35*Math.sin(flight*Math.PI/1.35));
 const dx=player.x-previousX,dz=player.z-previousZ;
 const speed=dt>0?Math.hypot(dx,dz)/dt:0;
 updatePlayerPose(dt,speed,speed>.08?Math.atan2(dx,dz):undefined);
 if(paired)followPartner(dt,speed);
 gravity.update(dt,(m,t,end)=>{
   if(paired){
     return !duel&&gravityHit(m,t,end,wards,(o,p)=>unobstructed(vec(...o),p)).length>0;
   }
   const hits=gravityHit(m,t,end,wards,(o,p)=>unobstructed(vec(...o),p));
   for(const {w,power} of hits)gravityDamage(w,power,vec(...m.from));
   return hits.length>0;
 });
 chess.update(dt,(m,t,end)=>{
   if(!paired)sweepMove(m,t,end,wards,(w,power)=>{
     const origin=vec(...m.from),dir=vec(m.dx,0,m.dz);
     damage(w,{origin,dir},w.root.position.clone().add(vec(0,1,0)),power);
   },(origin,p)=>unobstructed(vec(...origin),p));
 });
 magic.update(dt);effects.update(dt);
 if(!flight&&!jump){
   footDistance+=Math.hypot(dx,dz);
   if(wasAirborne||footDistance>(dash?.38:speed>3?1.35:.71)){
     if(player.y<.05)effects.burst(player.clone().add(vec(0,.035,0)),0xaadffa,wasAirborne?34:9,wasAirborne?1.25:.73,true);
     if(health&&!dash)audio.play(wasAirborne?'land':'step',Math.sin(clock*9)*.13);
     if(wasAirborne)chase.land();
     footDistance=0;
   }
 }
 wasAirborne=!!flight||!!jump;
 for(const w of wards){
   if(!paired&&poisonTick(w,dt)){
     const p=w.root.position;
     damage(w,{origin:player,dir:p.clone().sub(player).normalize()},p.clone().add(vec(0,1,0)),gas.tick);
   }
   if(paired&&w.hp){
     const t=1-Math.exp(-18*dt);
     w.root.position.lerp(w.remote,t);
     const turn=w.remoteYaw-w.body.rotation.y;
     w.body.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*t;
     w.hurt=Math.max(0,w.hurt-dt);
     animateFoe(w,clock,w.moving);
   }else if(w.hp>0)think(w,dt,lived,enemyContext);
   else if(w.fall>0){
     w.fall=Math.max(0,w.fall-dt);const fade=w.fall/.48;
     const collapse=1-fade;
     w.body.rotation.x=-.72*collapse;
     w.body.rotation.z=(w.lean||1)*.39*collapse;
     w.body.position.y=.14*Math.sin(collapse*Math.PI);
     w.body.scale.setScalar((w.king?1.85:w.kind==='stalker'?.86:1)*T.MathUtils.smoothstep(fade,0,.84));
     w.root.visible=w.fall>0;
   }
 }
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],p=b.obj.position;const distance=(b.hostile?5.8:32)*dt,steps=Math.ceil(distance/.18);b.ttl-=dt;
 for(let j=0;j<steps&&b.ttl>0;j++){p.addScaledVector(b.dir,distance/steps);if(p.y<world.floorAt(p.x,p.z)||!free(p.x,p.z,.025,p.y)){
   if(!paired&&!b.hostile)for(const a of journey.zone.items)if(['crate','barrel'].includes(a.type)&&!journey.used(a)&&Math.abs(a.x-p.x)<.65&&Math.abs(a.z-p.z)<.65){pickup(a);effects.burst(p,0xffbb77,14)}
   b.ttl=0;break}
 if(b.hostile){if(Math.hypot(p.x-player.x,p.z-player.z)<.39&&p.y<player.y+1.85&&p.y>player.y){hurt(12,b.dir);b.ttl=0}}
 else{const w=contactAt(p);if(w){b.ttl=0;damage(w,b,p,b.power)}}}
 if(b.ttl<=0){expireBolt(b);bolts.splice(i,1)}}
 for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.ttl-=dt;f.obj.scale.setScalar(Math.max(.001,f.ttl*f.scale*2));if(f.ttl<=0){scene.remove(f.obj);flashes.splice(i,1)}}
 if(!paired&&health===0){overlay('lost','The bells<br><em>fell silent</em>','Dodge out of red circles. Keep your distance for stronger shots.','Try again');return}
 if(run){
   const phase=(guardian||king)?.phase;
   if(Math.floor(lived/9)!==Math.floor((lived-dt)/9))audio.play(['wood','song','echo','wind','thunder'][run.stage],Math.cos(lived),9);
   audio.music.play(stages[run.stage].kind,phase);
   nearby=health&&!partner.hp&&run.remaining!==0&&player.distanceTo(ally.root.position)<2.7?{type:'revive'}:null;
   el('use').hidden=!nearby;
   if(nearby)el('use').textContent=matchMedia('(pointer:coarse)').matches?'Revive ally':keys.label('KeyF')+'  ·  Revive ally';
 }else if(duel)audio.music.play(5);else explore(dt);
 if(!paired){
 if(!journey.data.id)for(const b of bells){if(!b.awake&&player.distanceTo(b.root.position)<1.65){b.awake=true;goal++;journey.data.bells.push(b.index);journey.save();health=Math.min(maxHP,health+20);b.cup.material.color.setHex(0x7ee1c8);audio.play('bell');if(goal===3){king=spawn('king',0,-28);king.cool=2.5;health=maxHP;flightCD=0}
 note(goal===3?'The Hollow King awaits at the north gate':zoneNames[b.index]+' awakened');hud()}}
 if(gateReady()&&player.distanceTo(gate)<2){audio.play('win');journey.save();overlay('won','The city<br><em>sings again</em>',kills+' wardens broken. '+journey.data.seals.length+' of 4 seals found. Reload to continue exploring.','Play again');return}
 for(const r of world.relics)if(r.visible&&Math.hypot(r.position.x-player.x,r.position.z-player.z)<1.05){
   r.visible=false;journey.data.relics.push(world.relics.indexOf(r));journey.save();treasures++;hud();note('Meridian relic  •  '+treasures+' / 3');audio.play('hit');
 }
 }
 if(titan||partner?.hero==='magnus'){
   const used=paired?usedProps:journey.data.used;
   const props=gravity.stock(run?.stage??journey.data.id,!!(run||duel),used,world.floorAt);
   gravity.hold(0,hero.root,health&&carryType,clock);
   if(paired)gravity.hold(1,ally.root,partner.hp&&partner.carry,clock);
   if(duel){nearby=null;el('use').hidden=true}
   if(titan&&health&&!carryType&&(!nearby||Object.hasOwn(cargo,nearby.type))){
     if(!nearby)nearby=props.find(q=>q.root.visible&&player.distanceTo(q.root.position)<2.5&&unobstructed(player,q.root.position));
     if(nearby){
       el('use').hidden=false;el('use').textContent=(matchMedia('(pointer:coarse)').matches?'':keys.label('KeyF')+' · ')+'Lift '+nearby.type;
     }
   }
 }
 if(held.has('KeyQ'))el('target').style.cssText='display:block;left:50%;top:50%';
 chase.update(dt,run&&!health?ally.root.position:player,held.has('KeyQ')?1:0,sprint&&speed>2,recoil,(captain||master||titan)&&fire.source?.id==='pad');
 hero.root.visible=chase.distance>.52;
 noteTime-=dt;el('caption').style.opacity=Math.min(1,Math.max(0,noteTime));chart();
}
let last=performance.now();function frame(now){requestAnimationFrame(frame);const elapsed=(now-last)/1000,dt=combatDelta(Math.min(.05,elapsed));last=now;clock+=dt;world.update(dt,clock,player,run?stages[run.stage].district:duel?1:journey.data.id,!!run);
 audio.update(mode==='pause'||(mode==='hold'&&!(party.lost&&now<fallTailUntil))||mode==='journal'||mode==='atlas',mode==='play'&&health>0&&health<=maxHP*.25);
 if(film){
   if(mode==='play')film.age=Math.min(7,film.age+(paired?dt:Math.min(.15,elapsed)));
   if(!paired&&film.age>=GRAVITY.film){
     const targets=film.targets;endFilm();
     for(const w of targets){
       gravityDamage(w,GRAVITY.power,player.clone());
       if(!w.hp){w.root.visible=false;w.fall=0}
     }
   }else{
     theatre.render(renderer,cam.aspect,film.age,film.survive);return;
   }
 }
 if(mode==='play')for(const wave of waves)wave.update(dt);
 journey.zone?.update(clock);
 if(transition>0){transition=Math.max(0,transition-dt*1.6);el('fade').style.opacity=transition}
 if(hero){if(mode==='play')tick(dt);else if(mode==='round'&&partner){
   hero.update(dt,{beast:rage.beast,time:clock});ally.update(dt,{beast:partner.beast,time:clock});
   hero.root.rotation.z=health?0:1.36;ally.root.rotation.z=partner.hp?0:1.36;
   allyShadow.position.copy(ally.root.position).y=.034;
   if(run){
     const w=guardian||king;
     if(run.phase==='intro'&&w){
       animateFoe(w,clock,false);
       const progress=1-run.left/3.5;
       const wide=cam.aspect<.85;
       cam.position.set((1-progress)*-2.7,1.2+progress*.8,w.root.position.z+(wide?7.7:6.5)+progress*1.2);
       cam.lookAt(0,wide?.63:1.14,w.root.position.z);
     }else if(run.phase==='clear'){
       if(w&&w.root.visible){w.body.scale.multiplyScalar(Math.exp(-dt*8));w.root.visible=run.left>1.8}
       effects.update(dt);
       const p=health?hero.root.position:ally.root.position;
       const turn=.4*(2.4-run.left);
       cam.position.set(p.x+4.6*Math.sin(turn),1.47,p.z-4.6*Math.cos(turn));
       cam.lookAt(p.x,.63,p.z);
     }
   }
   el('hurt').style.opacity=0;chart();
 }else if(mode==='inspect'){hero.root.rotation.y=inspectYaw;inspectAim=clamp(inspectAim+dt*(inspectBraced?1/SHOT.raise:-1/SHOT.lower),0,1);hero.update(dt,{time:clock,beast:hunter&&inspectBraced,aim:inspectAim});const narrow=matchMedia('(max-width:700px) and (orientation:portrait)').matches;
 const previewWolf=hunter&&inspectBraced;
 const h=previewWolf?(closeup?1.652:1.085):closeup?(vamp?1.599:lucien||captain||pilot||frost||doctor||master||titan?(titan?1.83:1.655):1.49):.97;
 const space=narrow?Math.max(130,el('atelier').querySelector('.selection').offsetTop-48):innerHeight-70;
 const z=(previewWolf?(closeup?1.66:2.69):closeup?.81:2.35)*innerHeight/space;
 cam.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.196,(innerHeight-space)*.5,innerWidth,innerHeight);
 cam.position.copy(player).add(vec(.14,h+.08,z));cam.lookAt(player.x,h,player.z)}else if(mode==='menu'||mode==='loading'){
 const portrait=innerWidth<650,phase=Math.sin(clock*.16)*.19;hero.root.position.copy(player);hero.root.rotation.y=lucien?-.22:-.36;hero.update(dt,{speed:0,fire:0,time:clock});
 cam.position.copy(player).add(vec(1.15+phase,1.38,portrait?3.95:2.96));cam.lookAt(player.x-(portrait?.10:.85),portrait?.56:.96,player.z);
 }contact.position.copy(player).y=Math.max(perch,world.floorAt(player.x,player.z))+.035;light.position.copy(player).add(vec(1.2,2.5,1.8))}
 for(const b of bells){b.cradle.rotation.y=clock*.62+b.index;b.cup.rotation.z=Math.sin(clock*(b.awake?2.8:1.5)+b.index)*(b.awake?.21:.06)}
 if(mode==='play')for(const cloud of clouds)cloud.update(dt,cam);
 else if(!['pause','hold','journal','atlas'].includes(mode))for(const cloud of clouds)cloud.clear();
 bloom.intensity=mode==="play"&&!titan&&!master&&!doctor?recoil*recoil*12:0;
 if(duel&&ally)court.update(ally.root.position,duel.radius,clock);
 if(mode==='play'||mode==='round')combat.update(dt);
 else if(!['pause','hold','journal','atlas'].includes(mode))combat.reset();
 if(mode==='play')spells.update(dt,clock,cam,wards,paired?serverBolts.values():bolts);
 else if(!['pause','hold','journal','atlas'].includes(mode))spells.clear();
 gateHalo.visible=!!gateReady();gateHalo.rotation.z=clock*.5;renderer.render(scene,cam)}
Promise.all([createHero(),createLucien(),createLucien(true),createLucien(false,true),createLucien(false,false,true),createLucien(false,false,false,true),createLucien(false,false,false,false,true),createLucien(false,false,false,false,false,true),createLucien(false,false,false,false,false,false,true),createLucien(false,false,false,false,false,false,false,true),wayfinderLoaded]).then(([vale,lucien,alistair,evangeline,edmund,duchess,doctorModel,huntsman,percival,magnus])=>{roster={vale,lucien,alistair,evangeline,edmund,frost:duchess,doctor:doctorModel,maw:huntsman,percival,magnus};
 const both=new T.Group();both.add(roster.vale.root,roster.lucien.root,roster.alistair.root,roster.evangeline.root,roster.edmund.root,duchess.root,doctorModel.root,huntsman.root,percival.root,magnus.root);
 lightFigure(renderer,both);scene.add(both);
 let look='lucien';try{const saved=localStorage.getItem('meridian.hero');if(heroes.includes(saved))look=saved}catch{}
 chooseLook(look);mode='menu';party.ready();el('start').disabled=false;el('inspect').disabled=false;const saved=journey.restore();el('fresh').hidden=!saved;el('start').textContent=saved?'Continue solo  →':'Play solo   →';requestAnimationFrame(frame)}).catch(e=>{console.error(e);el('story').textContent='The heroes could not load. Reload this page to try again.'});

if (location.hostname==='127.0.0.1' && location.search==='?inspect') {
 Object.defineProperty(window,'meridianState',{get:()=>({selected,mass,carryType,wind,cinema:film?.age,queen,comboTime,rage:rage.rage,beast:rage.beast,audio:audio.activity,run,paired,pilot,echo,vamp,moon,duel,epoch,partner,mode,lucien,captain,royal,cluster,flightCD,combo,nova,zone:journey.data.id,progress:journey.data,jump,near:nearby?.type,reload:[...reload],dash,flight,lastDamage,swing,swingClock,slow,effectVertices:combat.vertices,phase:(guardian||king)?.phase,bossHP:(guardian||king)?.hp,states:wards.map(w=>[w.kind,w.state]),lastDirection,guiding:fire.visible||magic.visible,cameraYaw:chase.yaw,cameraDistance:chase.distance,fov:cam.fov,y:player.y,treasures,x:player.x,z:player.z,health,kills,goal,lived,aim,cooldown,shotsFired,tip:hero?.muzzle.getWorldPosition(vec()).toArray(),shaft:hero?.muzzle.getWorldDirection(vec()).toArray(),triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,wards:wards.map(w=>[w.root.position.x,w.root.position.z,w.hp]),colliders:world.colliders})});
}
