import {tiers,clockText,stages} from './challenges.js';
const el=id=>document.getElementById(id);
export function trialHud(run,settings){
 const {total,phase,stage,seconds,remaining,left}=run;
 const info=stages[stage];
 const label=total>1?'Boss Rush  ·  '+(stage+1)+' / '+total:'Boss Fight';
 el('district').textContent=tiers[settings.tier].name+'   /   '+clockText(seconds);
 el('mission').textContent=label;
 el('count').textContent=(remaining??'∞')+' team revive'+(remaining===1?'':'s');
 el('roundCall').hidden=phase==='fight';
 el('hud').classList.toggle('posing',phase!=='fight');
 if(phase==='fight')return;
 const intro=phase==='intro',last=run.cleared===total;
 el('roundKicker').textContent=intro?info.arena+'  ·  '+Math.ceil(left):label;
 el('roundTitle').textContent=intro?info.name:last?'Victory':'Guardian fallen';
 el('roundTip').textContent=intro?info.hint:last?'The arena is yours.':'Survivors recover 20 HP  ·  Next up — '+stages[stage+1].name;
}
export function trialRadar(map,player,ally,boss,yaw,run){
 const scale=58/stages[run.stage].radius;
 map.clearRect(0,0,132,132);
 map.save();map.translate(66,66);
 map.beginPath();map.arc(0,0,58,0,2*Math.PI);map.strokeStyle='#d5a352';map.stroke();
 function dot(p,r,color){
   map.beginPath();map.arc(p.x*scale,p.z*scale,r,0,Math.PI*2);map.fillStyle=color;map.fill();
 }
 if(boss?.hp)dot(boss.root.position,6,'#ff8256');
 dot(ally,5,'#6cdaff');dot(player,4,'#fff');
 map.translate(player.x*scale,player.z*scale);map.rotate(-yaw);
 map.beginPath();map.moveTo(0,-13);map.lineTo(-4,-5);map.lineTo(4,-5);map.fill();map.restore();
}
