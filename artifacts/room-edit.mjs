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
 const field=(p,id,val)=>p.waitForFunction(([id,val])=>document.getElementById(id).value===val,[id,val]);
 const ready=(p,text)=>p.waitForFunction(t=>document.getElementById('proceed').textContent===t,text);
 await a.goto(url);await a.click('#bossFight:enabled');await a.click('#host');
 await a.waitForSelector('#roomCode');const code=await a.innerText('#roomCode');
 await g.goto(url+'#fight='+code);await g.selectOption('#guestHero','vale');await g.tap('#join');
 await a.waitForSelector('#crown:visible');
 await a.click('#pause');await g.tap('#changeTrial');await a.waitForSelector('#trialHero:visible');
 await g.selectOption('#trialHero','lucien');await field(a,'trialHero','vale');
 await a.click('#cancelTrial');await a.waitForSelector('#proceed:visible');await ready(a,'Resume');await a.click('#proceed');
 await g.waitForSelector('#party',{state:'hidden'});assert.match(await a.innerText('#playerName'),/LUCIEN/);
 console.log('cancel OK');
 if(local){
   await a.click('#help');await g.tap('#changeTrial');await a.waitForSelector('#trialHero:visible');
   assert.equal(await a.locator('#journal').isVisible(),false);
   await g.tap('#cancelTrial');await ready(a,'Resume');await a.click('#proceed');
   await g.waitForSelector('#party',{state:'hidden'});
   console.log('guide OK');
 }
 await g.tap('#pause');await a.click('#changeTrial');
 await a.selectOption('#trialHero','doctor');await g.selectOption('#trialHero','frost');
 await g.selectOption('#hunt','2');await field(a,'hunt','2');
 await a.click('#proceed');await ready(a,'Undo ready');
 await g.selectOption('#tier','1');await ready(a,'Ready');
 await shot(g,'edit-mobile');await shot(a,'edit-desktop');
 if(local){await g.reload();await g.waitForSelector('#trialHero:visible');await field(g,'trialHero','frost');await field(g,'hunt','2')}
 await g.tap('#proceed');await ready(g,'Undo ready');await a.click('#proceed');
 for(const p of [a,g]){
   await p.waitForSelector('#party',{state:'hidden'});
   await p.waitForFunction(()=>document.querySelector('#bossName').textContent.includes('COLLECTOR'));
   assert(p.url().endsWith('#fight='+code));
 }
 assert.match(await a.innerText('#playerName'),/DOCTOR/);assert.match(await g.innerText('#playerName'),/DUCHESS/);
 if(local){assert.equal((await state(a)).partner.hero,'frost');assert.equal((await state(g)).partner.hero,'doctor')}
 await a.waitForSelector('#crown:visible');await shot(g,'switched');console.log('new fight OK');
 await a.click('#pause');await a.click('#changeTrial');
 await g.tap('[data-trial=rush]');await a.waitForSelector('[data-trial=rush][aria-pressed=true]');
 await g.selectOption('#trialHero','doctor');await field(a,'trialHero','frost');
 await a.click('#proceed');await g.tap('#proceed');
 await a.waitForSelector('#party',{state:'hidden'});
 for(const p of [a,g])assert(p.url().endsWith('#rush='+code));
 await a.waitForSelector('#crown:visible');
 assert.match(await a.innerText('#playerName'),/DUCHESS/);assert.match(await g.innerText('#playerName'),/DOCTOR/);
 if(local)assert.equal((await state(a)).run.total,5);
 await a.click('#pause');await a.click('#leave');assert.deepEqual(errors,[]);console.log('PASS');
}finally{await b.close()}
