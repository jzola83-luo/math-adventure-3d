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
const shot=(p,name)=>p.screenshot({path:'artifacts/party-'+name+'.jpg',quality:86});
try{
 await a.goto(url);await a.locator('#online:enabled').waitFor();await shot(a,'menu');
 await a.click('#online');await a.click('#host');
 await a.locator('#invitation').waitFor();const code=await a.innerText('#roomCode');await shot(a,'waiting');
 console.log('code',code);
 await g.goto(url+'#room='+code);await g.locator('#join').waitFor();await shot(g,'join');await g.tap('#join');
 for(const p of [a,g])await p.locator('#partner').waitFor();
 await a.waitForTimeout(550);
 console.log(await a.innerText('#partner'),await g.innerText('#partner'));
 await shot(g,'mobile');await shot(a,'desktop');
 if(local){
   await a.keyboard.down('Shift');await a.keyboard.down('w');
   await a.waitForFunction(()=>meridianState.z<21);await a.keyboard.up('w');await a.keyboard.up('Shift');
   await g.waitForFunction(()=>meridianState.partner.p[2]<21.4);
   console.log('move', (await state(a)).z,(await state(g)).partner.p);
 }
 await a.click('#pause');await g.locator('#party').waitFor();await a.click('#proceed');await g.locator('#party').waitFor({state:'hidden'});
 await g.tap('#help');await a.locator('#party').waitFor();await g.tap('#understood');await a.locator('#party').waitFor({state:'hidden'});
 await g.reload();await g.locator('#partner').waitFor();console.log('rejoin',await g.innerText('#partner'));
 if(local){
   await a.keyboard.down('Shift');await a.keyboard.down('w');await a.waitForFunction(()=>meridianState.z<14.8);await a.keyboard.up('w');
   await a.keyboard.down('a');await a.waitForFunction(()=>meridianState.x< -4.85);await a.keyboard.up('a');await a.keyboard.up('Shift');
   await a.waitForFunction(()=>meridianState.near==='gate');
   await a.keyboard.press('f');await g.tap('#agree');
   for(const p of [a,g])await p.waitForFunction(()=>meridianState.zone===1);
   for(const p of [a,g]){
     await p.waitForFunction(()=>meridianState.bossHP===558&&meridianState.states.some(([kind])=>kind==='merchant'));
     assert.match(await p.innerText('#mission'),/Merchant/);
   }
   console.log('travel ok');await shot(a,'market');
 }
 assert.deepEqual(errors,[]);
 await a.click('#pause');await a.click('#leave');await g.waitForFunction(()=>document.querySelector('#partyTitle').textContent==='Room unavailable');
 console.log('PASS');
} catch(e){
 for(const p of [a,g])console.log((await p.locator('body').innerText({timeout:1200}).catch(()=>'' )).slice(0,440));
 throw e;
} finally{await b.close()}
