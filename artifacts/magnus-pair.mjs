import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const url=process.env.URL||'http://127.0.0.1:8791/?inspect';
const local=!process.env.URL;
const a=await b.newPage({viewport:{width:1040,height:690}}),g=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const errors=[];
for(const p of [a,g]){
 p.setDefaultTimeout(24000);
 p.on('pageerror',err=>{console.log('error',err.message.slice(0,250));errors.push(err.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
 p.on('websocket',w=>{console.log(w.url());w.on('close',()=>console.log('closed'));});
}
const state=p=>p.evaluate(()=>meridianState);
const shot=(p,name)=>p.screenshot({path:'artifacts/trial-'+name+'.jpg',quality:86});
try{
 const casts=[];
 g.on('websocket',ws=>ws.on('framereceived',({payload})=>{
   const m=JSON.parse(payload);
   for(const [event,data,id] of m.events||[])if(event==='gravity'&&id===0)casts.push(data.type);
 }));
 await a.goto(url);await a.click('#inspect:enabled');await a.click('[data-look=magnus]');await a.click('#confirmHero');
 await a.click('#online');await a.click('#host');await a.waitForSelector('#invitation');const code=await a.innerText('#roomCode');
 await g.goto(url+'#room='+code);await g.selectOption('#guestHero','vale');await g.tap('#join');
 await a.waitForSelector('#use:visible');await a.keyboard.press('f');
 await a.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Throw'));
 if(local)await g.waitForFunction(()=>meridianState.partner?.carry==='rubble');
 const label=text=>a.waitForFunction(t=>document.querySelector('#charge-label').textContent.startsWith(t),text);
 await a.keyboard.press('Space');await label('Recover');await label('Rock');
 await a.keyboard.press('Space');await label('Recover');await label('Rock');
 await a.keyboard.down('Space');await label('Meteor ready');await a.keyboard.up('Space');await label('Recover');
 await a.waitForTimeout(900);
 console.log(casts);assert.deepEqual(casts,['rubble','rock','meteor']);assert.deepEqual(errors,[]);
 await a.click('#pause');await a.click('#leave');console.log('PASS')
}finally{await b.close()}
