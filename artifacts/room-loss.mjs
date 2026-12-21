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
 await a.goto(url);await a.click('#bossFight:enabled');await a.selectOption('#hunt','4');await a.selectOption('#tier','2');await a.click('#host');
 await a.waitForSelector('#roomCode');const code=await a.innerText('#roomCode');
 await g.goto(url+'#fight='+code);await g.selectOption('#guestHero','vale');await g.tap('#join');
 await g.waitForSelector('#results:visible',{timeout:70000});
 console.log(await g.innerText('#partyTitle'));await a.click('#proceed');await g.tap('#changeTrial');
 await g.selectOption('#trialHero','maw');await a.selectOption('#hunt','1');
 await g.waitForFunction(()=>document.querySelector('#hunt').value==='1');
 await a.waitForFunction(()=>document.querySelector('#trialFriend').textContent.includes('Maw'));
 await g.tap('#proceed');await a.click('#proceed');
 await a.waitForSelector('#party',{state:'hidden'});
 await g.waitForFunction(()=>document.querySelector('#bossName').textContent.includes('QUEEN'));
 assert.match(await g.innerText('#playerName'),/MAW/);
 assert.equal((await state(a)).partner.hero,'maw');
 await a.click('#pause');await a.click('#leave');assert.deepEqual(errors,[]);console.log('PASS');
}finally{await b.close()}
