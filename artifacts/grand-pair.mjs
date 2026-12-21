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
 const duel=!!process.env.DUEL;
 const moves=[];
 g.on('websocket',ws=>ws.on('framereceived',({payload})=>{
   const m=JSON.parse(payload);
   for(const [event,data,id] of m.events||[])if(event==='gambit'&&id===0)moves.push(data.n);
 }));
 await a.goto(url);await a.click('#inspect:enabled');await a.click('[data-look=percival]');await a.click('#confirmHero');
 await a.click(duel?'#duel':'#bossFight');await a.click('#host');await a.waitForSelector('#invitation');
 const code=await a.innerText('#roomCode');
 await g.goto(url+(duel?'#duel=':'#fight=')+code);await g.selectOption('#guestHero',duel?'percival':'vale');await g.tap('#join');
 await a.waitForSelector(duel?'#duelHUD':'#crown');await a.waitForFunction(()=>document.querySelector('#roundCall').hidden);
 const attack=async n=>{
  await a.waitForFunction(()=>!document.querySelector('#charge-label').textContent.includes('Recover'));
  await a.keyboard.press('Space');
  for(let i=0;i<28&&moves.length<n;i++)await a.waitForTimeout(100);
  console.log(moves);assert.equal(moves.length,n);
 };
 for(let j=1;j<=4;j++)await attack(j);
 await a.keyboard.press('r');await a.waitForFunction(()=>document.querySelector('#charge-label').textContent.includes('Queen'));
 await attack(5);await a.waitForTimeout(600);
 await shot(a,duel?'chess-duel':'chess-battle');await shot(g,duel?'chess-mirror':'chess-guest');
 assert.deepEqual(moves,[1,2,3,4,5]);
 if(local)console.log(await a.evaluate(()=>[meridianState.bossHP,meridianState.partner.hp,meridianState.flightCD]));
 await a.click('#pause');await a.click('#leave');assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}
