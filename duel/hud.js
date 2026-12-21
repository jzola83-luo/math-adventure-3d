import {KIT,X,Z,cover} from './rules.js';
const el=id=>document.getElementById(id);
const text=(id,s)=>{if(el(id).textContent!==s)el(id).textContent=s};
const name={magnus:'Magnus',percival:'Percival',maw:'Iron Maw',doctor:'Doctor',frost:'Duchess',edmund:'Edmund',evangeline:'Evangeline',vale:'Seraphina',lucien:'Lucien',alistair:'Alistair'};
export function scorecard(m,i){
 const a=m.players[i],b=m.players[1-i],d=m.duel;
 const seconds=Math.ceil(d.remaining),countdown=d.phase==='countdown',result=d.phase==='result';
 const clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 text('duelSelf','You · '+name[a.hero]);text('duelRival',name[b.hero]);
 for(const [actor,life,label] of [[a,'myLife','selfHP'],[b,'rivalLife','rivalHP']]){
   el(life).style.width=100*actor.hp/KIT[actor.hero].hp+'%';
   text(label,actor.hp+' HP');
 }
 text('roundNo',d.phase==='sudden'?'Sudden death':'Round '+m.epoch);
 text('timer',countdown?'1:30':result?'—':clock);
 text('scoreline',d.score[i]+'  :  '+d.score[1-i]);
 el('roundCall').hidden=!countdown&&!result;
 if(countdown||result){
   text('roundKicker','Rosecourt   ·   Round '+m.epoch);
   text('roundTitle',countdown?(seconds===4?'Ready':String(seconds)):d.winner===null?'Draw':d.winner===i?'Round won':'Round lost');
   text('roundTip',countdown?'First to two wins · Red diamond marks your rival':'Switching sides');
 }
}
export function radar(ctx,p,target,yaw,d){
 ctx.clearRect(0,0,132,132);
 ctx.save();ctx.translate(66,66);ctx.scale(3.66,3.66);
 ctx.lineWidth=.35;ctx.strokeStyle='#dfbf85';ctx.strokeRect(-X,-Z,2*X,2*Z);
 ctx.fillStyle='#abb6c7';for(const c of cover)ctx.fillRect(c.minX,c.minZ,c.maxX-c.minX,c.maxZ-c.minZ);
 if(d.radius!==null){ctx.strokeStyle='#ff577a';ctx.beginPath();ctx.arc(0,0,d.radius,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle='#ff617a';ctx.beginPath();ctx.arc(target.x,target.z,1.35,0,Math.PI*2);ctx.fill();
 ctx.translate(p.x,p.z);ctx.rotate(-yaw);ctx.fillStyle='#affbfa';ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(-1.55,1.55);ctx.lineTo(1.55,1.55);ctx.fill();
 ctx.restore();
}
