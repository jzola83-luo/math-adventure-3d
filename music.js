import loops from './sound/loops.json';
const titles=['cathedral','market','gardens','crypt','heights','combat','king'];

// Browsers can retain the AAC encoder lead-in. Every new asset has an
// inaudible-to-players alignment pulse 50ms before the bank's time zero.
export function origin(buffer){
 const channel=buffer.getChannelData(0),rate=buffer.sampleRate;
 for(let i=0;i<.22*rate;i++)if(Math.abs(channel[i])>.24)return i/rate+.05;
 throw Error('Audio alignment pulse missing');
}
export async function decode(ctx,name){
 const response=await fetch('/score/'+name+'.m4a');
 if(!response.ok)throw Error(name+' '+response.status);
 return ctx.decodeAudioData(await response.arrayBuffer());
}
export function soundtrack(){
 let ctx,output,current,requested,phase=1,retry=0,paused=false;
 const cache=new Map();
 function intensity(){
   if(!current?.rhythm)return;
   const t=ctx.currentTime,rate=phase>=3?1.085:1;
   for(const s of current.sources)s.playbackRate.setTargetAtTime(rate,t,.23);
   current.rhythm.gain.setTargetAtTime([0,0,.64,.98][phase],t,.19);
 }
 function run(buffer,key,theme){
   const t=ctx.currentTime,at=t+.015,fade=current?.88:.38;
   const mix=ctx.createGain(),sources=[];
   mix.gain.value=0;mix.connect(output);
   mix.gain.setValueAtTime(0,t);mix.gain.linearRampToValueAtTime(1,t+fade);
   function cycle(from,length,bus){
     const s=ctx.createBufferSource();
     s.buffer=buffer;s.loop=true;s.loopStart=from;s.loopEnd=from+length;
     s.connect(bus);s.start(at,from);sources.push(s);
   }
   let rhythm;
   if(theme){
     const first=origin(buffer)+.15,[full,extra]=loops[theme];
     rhythm=ctx.createGain();rhythm.gain.value=0;rhythm.connect(mix);
     cycle(first,full,mix);cycle(first+full+.2,extra,rhythm);
   }else cycle(0,buffer.duration,mix);
   if(current){
     const old=current.mix.gain;
     const level=old.value;old.cancelScheduledValues(t);old.setValueAtTime(level,t);
     old.linearRampToValueAtTime(0,t+fade);
     for(const s of current.sources)s.stop(t+fade+.01);
   }
   current={key,mix,sources,rhythm};
   document.getElementById('music').dataset.track=key;
   intensity();
 }
 async function play(id,p=1){
   if(!ctx)return;
   const theme=typeof id==='string'?id:null;
   const key=theme?theme+'-battle':titles[id];
   if(phase!==p){phase=p;intensity()}
   if(requested===key||performance.now()<retry)return;
   requested=key;
   if(current?.key===key)return;
   try{
     if(!cache.has(key))cache.set(key,decode(ctx,key));
     const buffer=await cache.get(key);
     if(requested!==key)return;
     run(buffer,key,theme);
     for(const k of cache.keys())if(k!==key&&cache.size>2)cache.delete(k);
   }catch(error){
     cache.delete(key);
     if(requested===key){requested=null;retry=performance.now()+4500}
     console.warn('Music unavailable',key,error);
   }
 }
 return {play,unlock(context,bus){ctx=context;output=bus;play(0)},
   pause(value){
     if(!ctx||value===paused)return;
     paused=value;
     // Disconnect from the mix while menus are open; no extra loop on resume.
     output.gain.setTargetAtTime(value?0:1,ctx.currentTime,.055);
   }};
}
