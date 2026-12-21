import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const url=process.env.URL||'http://127.0.0.1:5181/?inspect';
const errors=[];
try{
for(const mobile of [false,true]){
 const p=await b.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1060,height:680}});
 p.setDefaultTimeout(11000);
 p.on('pageerror',e=>{errors.push(e.message);if(errors.length<3)console.log(e.stack.slice(0,350))});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140))});
 const shot=name=>p.screenshot({path:'artifacts/gm-'+(mobile?'m':'d')+name+'.jpg',quality:92});
 await p.goto(url);await p.click('#inspect:enabled');await p.click('[data-look=percival]');await p.waitForTimeout(450);await shot('select');await p.click('#confirmHero');await p.click('#start');
 await p.waitForSelector('#gambit:visible');
 const cast=async()=>{if(mobile)await p.tap('#touchshot');else await p.keyboard.press('Space')};
 const wait=n=>p.waitForFunction(n=>document.querySelector('#charge-label').textContent.startsWith(n),n);
 await wait('Pawn');await cast();await wait('Recover');await shot('pawn');await wait('Pawn');await cast();await wait('Bishops');
 await cast();await wait('Recover');await shot('bishop');await wait('Rook');await cast();await wait('Recover');await shot('rook');await wait('Pawn');
 if(mobile)await p.tap('#flight');else await p.keyboard.press('r');
 await wait('Queen');await cast();await p.waitForTimeout(339);await shot('queen');await wait('Pawn');
 if(!process.env.URL){
  console.log(await p.evaluate(()=>{const {combo,health,flightCD,shotsFired,selected}=meridianState;return {combo,health,flightCD,shotsFired,selected}}));
  assert.equal(await p.evaluate(()=>meridianState.shotsFired),5);
 }
 await p.close();
}
assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}
