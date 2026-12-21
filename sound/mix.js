import {soundtrack,decode,origin} from '../music.js';
import cues from './cues.json';

const ambient=new Set(['weather','wood','song','echo','wind','thunder','chime']);
const levels={
 lucien:.44,vale:.34,evangeline:.4,edmund:.33,alistair:.34,
 hit:.27,crit:.33,step:.094,land:.19,heart:.22,ready:.059,dash:.29,
 scatter:.2,boom:.56,royal:.64,down:.32,revive:.36,bell:.23,phase:.26,win:.38,
 thunder:.26,wood:.13,wind:.18,weather:.16,song:.092,echo:.15,chime:.094,
 warn:.15,hostile:.15,hurt:.33,break:.32
};
const heavy=new Set(['boom','royal','quake','grave','pounce','phase','win']);
const clamp=x=>Math.max(-1,Math.min(1,x));

function channel(ctx,out,id,initial){
 const bus=ctx.createGain(),slider=document.getElementById(id);
 const key='meridian.'+id;
 let value=initial;
 try{const v=localStorage.getItem(key);if(v!==null&&+v>=0&&+v<=1)value=+v}catch{}
 slider.value=Math.round(value*100);
 bus.gain.value=value;bus.connect(out);
 slider.oninput=()=>{
   const v=slider.value/100;
   bus.gain.setTargetAtTime(v,ctx.currentTime,.025);
   try{localStorage.setItem(key,String(v))}catch{}
 };
 return bus;
}

// Two independently drifting noise fields, plus localized, intermittent details.
function air(ctx,bus){
 const filters=[];
 for(const side of [-1,1]){
   const length=ctx.sampleRate*7,buffer=ctx.createBuffer(1,length,ctx.sampleRate),d=buffer.getChannelData(0);
   for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*(.68+.28*Math.sin(2*Math.PI*i/length));
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
   pan.pan.value=side*.76;filter.type='bandpass';filter.Q.value=.87;
   src.buffer=buffer;src.loop=true;src.connect(filter).connect(pan).connect(bus);
   src.playbackRate.value=1+side*.113;src.start(0,side===1?2.4:0);
   filters.push(filter);
 }
 return id=>filters.forEach((f,i)=>{
   const centers=[[186,740],[372,1250],[613,1850],[130,261],[224,520]];
   f.frequency.setTargetAtTime(centers[id][i],ctx.currentTime,.61);
 });
}

export function makeAudio(){
 const music=soundtrack();
 let ctx,master,sfx,bed,space,duck,bank,base,mixer,tune,loading=false,retry=0;
 let muted=false,paused=false,zone=0,pulse=0;
 const recent=new Map(),take=new Map(),active=new Set();
 const activity=[];
 const diagnostics=location.hostname==='127.0.0.1'&&location.search==='?inspect';
 function masterLevel(){
   if(!ctx)return;
   master.gain.setTargetAtTime(muted||document.hidden||paused?0:.92,ctx.currentTime,.024);
 }
 document.addEventListener('visibilitychange',masterLevel);
 async function load(){
   if(loading||bank||performance.now()<retry)return;
   loading=true;
   try{
     const data=await decode(ctx,'foley');
     base=origin(data);bank=data;
   }catch(err){retry=performance.now()+5000;console.warn('Using backup effects',err)}
   finally{loading=false}
 }
 function resume(){
   if(!ctx){
     ctx=new AudioContext();
     const limiter=ctx.createDynamicsCompressor();
     limiter.threshold.value=-9;limiter.knee.value=9;limiter.ratio.value=9;limiter.attack.value=.004;limiter.release.value=.19;
     master=ctx.createGain();master.connect(limiter).connect(ctx.destination);
     sfx=channel(ctx,master,'effects',.82);
     bed=channel(ctx,master,'ambience',.59);
     space=ctx.createGain();space.gain.value=.055;space.connect(bed);
     tune=air(ctx,space);tune(zone);
     const score=channel(ctx,master,'music',.62);
     duck=ctx.createGain();duck.gain.value=.68;duck.connect(score);
     mixer=ctx.createGain();mixer.connect(duck);
     masterLevel();music.unlock(ctx,mixer);
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   load();
 }
 function play(key,pan=0,distance=0,variation){
   if(key==='magnus')key='grave';
   if(key==='fall-magnus')key='fall-alistair';
   if(key==='percival')key='chime';
   if(key==='skill-percival')key='bell';
   if(key==='fall-percival')key='fall-lucien';
   if(key==='frost'){play('chime',pan,distance);key='thorns'}
   if(key==='skill-frost'){play('rift',pan,distance);key='revive'}
   if(!ctx||paused||muted||document.hidden||!cues[key])return;
   const t=ctx.currentTime;
   const cooldown=key==='step'?.062:key==='scatter'?.085:key==='hit'?.068:.043;
   if(t-(recent.get(key)??-1)<cooldown||active.size>=32)return;
   recent.set(key,t);
   const pool=cues[key],index=variation??((take.get(key)??-1)+1)%pool.length;
   take.set(key,index);
   const [start,len]=pool[index%pool.length];
   const where=ctx.createStereoPanner(),amp=ctx.createGain();
   where.pan.value=clamp(pan);
   amp.gain.value=(levels[key]??(key.startsWith('fall-')?.56:key.startsWith('call-')?.19:key.startsWith('strike-')?.22:key.startsWith('vanish-')?.29:key.startsWith('tell-')?.31:.389))/(1+.038*distance+.0019*distance*distance);
   amp.connect(where).connect(ambient.has(key)?bed:sfx);
   if(heavy.has(key)||key.startsWith('fall-')){
     duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(.4,t,.015);
     duck.gain.setTargetAtTime(.68,t+.16,.14);
   }
   let voice;
   if(bank){
     voice=ctx.createBufferSource();voice.buffer=bank;
     voice.playbackRate.value=1+(Math.random()-.5)*(pool.length>1?.085:.026);
     voice.connect(amp);voice.start(t,base+start,len);
   }else{
     load();
     voice=ctx.createOscillator();
     voice.frequency.setValueAtTime(key.startsWith('tell-')?784:329,t);
     voice.frequency.exponentialRampToValueAtTime(94,t+.15);
     amp.gain.value*=.29;amp.gain.exponentialRampToValueAtTime(.0001,t+.18);
     voice.connect(amp);voice.start();voice.stop(t+.2);
   }
   if(diagnostics){activity.push([key,Math.round(pan*100)/100,!!bank]);if(activity.length>50)activity.shift()}
   active.add(voice);voice.onended=()=>{active.delete(voice);voice.disconnect();amp.disconnect();where.disconnect()};
 }
 return {music,resume,play,activity,
   cinema(on){if(ctx)mixer.gain.setTargetAtTime(on?.08:1,ctx.currentTime,on?.14:.45)},
   district(id){zone=id;tune?.(id);pulse=0},
   mute(v){muted=v;masterLevel()},
   update(hold,low){
     if(!ctx)return;
     if(paused!==hold){
       paused=hold;masterLevel();music.pause(hold);
       if(hold)for(const v of active)v.stop(ctx.currentTime+.11);
     }
     if(!paused&&low&&ctx.currentTime>=pulse){play('heart');pulse=ctx.currentTime+.91}
   }};
}
