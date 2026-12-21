import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const mobile=!!process.env.TOUCH,url=process.env.URL||'http://127.0.0.1:5181/?inspect',prefix=mobile?'mobile':'desktop';
 const p=await b.newPage(mobile?{isMobile:true,hasTouch:true,viewport:{width:390,height:844}}:{viewport:{width:1060,height:680}});
 const errors=[];p.on('pageerror',e=>{if(!errors.length)console.log(e.stack.slice(0,390));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
 const shot=name=>p.screenshot({path:'artifacts/titan-'+prefix+name+'.jpg',quality:92});
 p.setDefaultTimeout(11000);
 if(!process.env.URL)await p.route('**/main.js*',async route=>{
   const r=await route.fetch();
   await route.fulfill({response:r,body:(await r.text()).replace('visitors[id].forEach',"[['"+(process.env.BOSS||"knight")+"',0,19]].forEach").replace('mass=titan?clamp(Number(journey.data.gravity)||0,0,60):0','mass=59.8')});
 });
 await p.goto(url);await p.click('#inspect:enabled');await p.click('[data-look=magnus]');await p.waitForTimeout(600);await shot('menu');await p.click('#confirmHero');await p.click('#start');
 await p.waitForSelector('#gravityMeter:visible');await p.waitForSelector('#use:visible');await shot('idle');
 if(!process.env.URL){
   await p.waitForFunction(()=>meridianState.mass===60);
   const before=await p.evaluate(()=>meridianState.wards[0][2]);
   if(mobile)await p.tap('#flight');else await p.keyboard.press('r');
   for(const [i,n] of [.62,2.6,4.3,5.24,6.48].entries()){
     await p.waitForFunction(t=>meridianState.cinema>=t,n);await shot(i);
   }
   await p.waitForFunction(()=>meridianState.cinema==null);
   const after=await p.evaluate(()=>meridianState.wards[0][2]);console.log({before,after});assert.equal(before-after,70);
 }
 await p.click('#use');await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Throw'));await shot('lift');
 const cast=()=>mobile?p.tap('#touchshot'):p.keyboard.press('Space');
 await cast();await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Recover'));
 await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Rock'));await cast();
 await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Recover'));
 await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Rock'));
 if(mobile){
   const cd=await p.context().newCDPSession(p),r=await p.locator('#touchshot').boundingBox();
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
   await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Meteor ready'));
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else{
   await p.keyboard.down('Space');await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Meteor ready'));await p.keyboard.up('Space');
 }
 await p.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Recover'));await p.waitForTimeout(490);await shot('meteor');
 assert.deepEqual(errors,[]);console.log('PASS');
}finally{await b.close()}
