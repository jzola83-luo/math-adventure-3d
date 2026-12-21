import {stages,tiers,clockText} from './challenges.js';
const el=id=>document.getElementById(id);
const tabs=document.querySelectorAll('[data-trial]');
export function trialName(c){
 return c.mode==='rush'?'Boss Rush':'Boss Fight';
}
export function describe(c){
 return (c.mode==='rush'?'All five bosses':stages[c.boss].name)+' · '+tiers[c.tier].name;
}
export function trialMenu(onPick){
 const hunt=el('hunt'),tier=el('tier');
 stages.forEach(({name},i)=>hunt.add(new Option(name,i)));
 tiers.forEach(({name},i)=>tier.add(new Option(name,i)));
 let mode;
 const read=()=>({mode,tier:+tier.value,boss:mode==='rush'?0:+hunt.value});
 function refresh(){
   el('partyMode').textContent='CO-OP   /   '+trialName(read()).toUpperCase();
   const c=read(),t=tiers[c.tier],s=stages[c.boss];
   for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.trial===mode));
   el('huntLabel').hidden=mode==='rush';
   el('trialHint').textContent=mode==='rush'?'Five fights, from the Plague Merchant to the Hollow King. Survivors regain 20 HP after each victory.':s.arena+' · '+s.hint+'.';
   el('rules').textContent=t.hp*100+'% HP  ·  '+t.damage*100+'% damage  ·  '+(t.revives===null?'Unlimited revives':t.revives===1?'1 team revive':'3 team revives');
 }
 for(const b of tabs)b.onclick=()=>{mode=b.dataset.trial;refresh();onPick('mode',mode)};
 hunt.onchange=()=>{refresh();onPick('boss',+hunt.value)};
 tier.onchange=()=>{refresh();onPick('tier',+tier.value)};
 return {read,show(c){
   mode=c.mode;hunt.value=c.boss;tier.value=c.tier;
   el('challenge').hidden=false;refresh();
 }};
}
export function results(summary,index){
 const box=el('results');
 box.hidden=false;box.replaceChildren();
 const row=(values,tag='span')=>{
   const r=document.createElement('div');
   for(const v of values){const cell=document.createElement(tag);cell.textContent=v;r.append(cell)}
   box.append(r);
 };
 row([describe(summary.config),clockText(summary.seconds),summary.cleared+'/'+summary.total],'b');
 row(['Hero','Damage','Revives'],'small');
 summary.heroes.forEach(({hero,damage,revives},i)=>{
   const label=el('guestHero').querySelector('option[value="'+hero+'"]').textContent.split(' ')[0];
   row([label+(i===index?' (you)':''),damage,revives]);
 });
}
