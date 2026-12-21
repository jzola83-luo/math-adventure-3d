// Physical keys map to stable gameplay inputs. Only the active profile is persisted.
const names={
 KeyW:'Forward',KeyS:'Back',KeyA:'Left',KeyD:'Right',ShiftLeft:'Sprint',KeyJ:'Jump',KeyE:'Dodge',
 Space:'Attack',KeyQ:'Aim',KeyR:'Hero skill',KeyF:'Interact / revive',KeyC:'Face north',KeyM:'Map',KeyH:'Guide'
};
const actions=Object.keys(names),defaults=Object.fromEntries(actions.map(k=>[k,k]));
const store='meridian.keys.v1';
const aliases=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftRight','Escape'];
const valid=k=>typeof k==='string'&&/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|ShiftLeft|ShiftRight|Arrow(Up|Down|Right|Left)|Space|Enter|Minus|Equal|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash)$/.test(k);
const pretty=k=>({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',ShiftLeft:'L Shift',ShiftRight:'R Shift',BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',Quote:"'",Semicolon:';'}[k]||k.replace(/^(Key|Digit)/,'').replace('Numpad','Num '));
const el=id=>document.getElementById(id);
export function keyboard(){
 let active={...defaults},draft,listening;
 try{
   const saved=JSON.parse(localStorage.getItem(store));
   if(saved&&actions.every(k=>valid(saved[k]))&&new Set(actions.map(k=>saved[k])).size===actions.length)
     for(const a of actions)active[a]=saved[a];
 }catch{}
 const dialog=el('bindings'),status=el('keyStatus'),buttons={};
 function label(k){
   if(k==='move')return ['KeyW','KeyA','KeyS','KeyD'].map(a=>pretty(active[a])).join(' ');
   return pretty(active[k]);
 }
 function refresh(){
   for(const item of document.querySelectorAll('[data-binding]'))item.textContent=label(item.dataset.binding);
 }
 function draw(message){
   for(const a of actions){
     buttons[a].textContent=listening===a?'Press key':pretty(draft[a]);
     buttons[a].setAttribute('aria-pressed',String(listening===a));
     buttons[a].setAttribute('aria-label',names[a]+', '+buttons[a].textContent);
   }
   status.textContent=message;
   el('saveKeys').disabled=!!listening;
 }
 for(const a of actions){
   const row=document.createElement('div'),b=document.createElement('button');
   row.textContent=names[a];row.append(b);buttons[a]=b;b.dataset.action=a;
   el('keyRows').append(row);
   b.onclick=()=>{listening=a;draw('Press a key for '+names[a]+'. Esc cancels.')};
 }
 for(const b of document.querySelectorAll('[data-keyboard]'))b.onclick=()=>{
   draft={...active};listening=null;draw('Select a key to change it. Assigned keys swap places.');
   dialog.showModal();dialog.scrollTop=0;
 };
 dialog.addEventListener('keydown',e=>{
   if(!listening)return;
   e.preventDefault();e.stopPropagation();
   if(e.repeat)return;
   if(e.code==='Escape'){listening=null;draw('Assignment cancelled.');return}
   if(!valid(e.code)||e.metaKey||e.ctrlKey||e.altKey){draw('Use a letter, number, arrow, Shift, Space, Enter or punctuation.');return}
   const other=actions.find(a=>draft[a]===e.code),a=listening;
   if(other)draft[other]=draft[a];
   draft[a]=e.code;listening=null;
   draw(names[a]+' → '+pretty(e.code)+(other&&other!==a?'   ·   '+names[other]+' → '+pretty(draft[other]):''));
 });
 el('resetKeys').onclick=()=>{draft={...defaults};listening=null;draw('Defaults restored. Save to apply.')};
 el('cancelKeys').onclick=()=>dialog.close();
 el('saveKeys').onclick=()=>{
   active={...draft};refresh();
   try{localStorage.setItem(store,JSON.stringify(active))}
   catch{draw('Applied for this session. Browser storage is unavailable.');return}
   dialog.close();
 };
 refresh();
 return {label,resolve(code){
   return actions.find(a=>active[a]===code)||(aliases.includes(code)&&!(code==='ShiftRight'&&active.ShiftLeft!=='ShiftLeft')?code:null);
 }};
}
