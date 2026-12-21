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
 await a.goto(url);await a.click('#inspect:enabled');await a.click('[data-look=magnus]');await a.click('#confirmHero');await a.click('#duel');await a.click('#host');await a.waitForSelector('#invitation');
 const code=await a.innerText('#roomCode');
 await g.goto(url+'#duel='+code);await g.selectOption('#guestHero','lucien');await g.tap('#join');
 await a.waitForFunction(()=>meridianState.duel?.phase==='fight');
 await a.keyboard.down('w');await a.waitForFunction(()=>Math.abs(meridianState.z)<.38);await a.keyboard.up('w');
 console.log('Ready',await a.evaluate(()=>[meridianState.z,meridianState.partner.p]));
 await a.waitForFunction(()=>meridianState.mass===60,null,{timeout:76000});
 const before=await state(g);console.log('charged',before.health,before.duel.remaining);
 await a.keyboard.press('r');await g.waitForFunction(()=>meridianState.cinema>1);
 const left=await g.evaluate(()=>meridianState.duel.remaining);
 await a.waitForFunction(()=>meridianState.cinema>4.1);
 await Promise.all([shot(a,'event-host'),shot(g,'event-guest')]);
 assert.equal((await state(g)).duel.remaining,left);
 await a.waitForFunction(()=>meridianState.cinema==null);
 await g.waitForFunction(()=>meridianState.health===80);assert((await state(a)).mass<3);
 console.log('PASS 55 damage, charge and frozen timer');assert.deepEqual(errors,[]);
 await a.click('#pause');await a.click('#leave');
}finally{await b.close()}
