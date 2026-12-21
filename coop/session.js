import {trialMenu,trialName,describe,results} from './trial-menu.js';
const el=id=>document.getElementById(id);
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('');
const key=code=>'meridian.room.'+code;
const invited=()=>location.hash.match(/^#(?:room|duel|fight|rush)=([A-Z2-9]{8})$/)?.[1];
export function setupParty(game){
 const dialog=el('party');
 let socket,token,code,index,timeout,heartbeat,created,lastSeen,retryUntil,joined=false;
 let duel=location.hash.startsWith('#duel=');
 let draft;
 function pick(field,value){
   if(draft)send({type:'trialPick',draft:draft.id,field,value});
 }
 const menu=trialMenu(pick);
 const heroSelect=el('trialHero');
 for(const option of el('guestHero').options)heroSelect.add(option.cloneNode(true));
 heroSelect.onchange=()=>pick('hero',heroSelect.value);
 el('cancelTrial').onclick=()=>send({type:'cancelTrial',draft:draft.id});
 const defaults=mode=>({mode,tier:0,boss:0});
 const inviteMode=location.hash.match(/^#(fight|rush)=/)?.[1];
 let config=inviteMode?defaults(inviteMode):null;
 const hash=()=> '#'+(duel?'duel':config?.mode||'room')+'='+code;
 let state='',pausedByMe=false,round=0;
 function send(m){if(socket?.readyState===1)socket.send(JSON.stringify(m))}
 function panel(title,text,action='',click=null){
   for(const id of ['challenge','results','changeTrial','pauseOptions','trialTeam','cancelTrial'])el(id).hidden=true;
   dialog.classList.toggle('trial',!!config);
   el('partyMode').textContent=config?'CO-OP   /   '+trialName(config).toUpperCase():duel?'ONLINE   /   1v1 DUEL':'ONLINE   /   CO-OP';
   dialog.classList.toggle('dueling',duel);
   el('setup').hidden=true;el('invitation').hidden=true;
   el('partyTitle').textContent=title;el('partyText').textContent=text;
   el('leave').textContent=code?'Leave room':'Back';
   const btn=el('proceed');btn.hidden=!action;btn.textContent=action;btn.onclick=click;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
 }
 function shutdown(){
   clearInterval(heartbeat);clearTimeout(timeout);
   const old=socket;socket=null;old?.close();
 }
 function forget(){
   try{sessionStorage.removeItem(key(code))}catch{}
   history.replaceState(null,'',location.pathname+location.search);
 }
 function leave(){
   if(code){send({type:'leave'});shutdown();forget();location.reload()}
   else{dialog.close();if(invited())forget()}
 }
 function error(reason){
   state='closed';game.stop();shutdown();forget();
   if(!joined)code='';
   panel('Room unavailable',reason,joined?'':'Try again',setup);
   if(joined)el('leave').textContent='Return to menu';
 }
 function setup(){
   panel('Enter together','Host as '+game.name()+'. Your friend can play any other hero.');
   el('setup').hidden=false;el('code').value=invited()||'';
   el('host').hidden=!!invited();el('guestHero').value=game.hero();
   el('setup').classList.toggle('invited',!!invited());
   if(invited()){
     el('partyTitle').textContent='Join your friend';
     el('partyText').textContent='Pick a hero and join when you’re ready. If your pick is taken, you’ll get a different hero.';
   }
   el('roomInfo').textContent=duel?'First to two wins. After 90 seconds, stay inside the shrinking ring. One hit wins sudden death.':'Separate from solo saves. The expedition ends when someone leaves. Rooms last up to two hours.';
   el('host').textContent=duel?'Create private duel':'Create private room';
   el('join').textContent=duel?'Join duel':'Join room';
   if(duel){
     el('partyTitle').textContent=invited()?'Accept the duel':'Duel at Rosecourt';
     el('partyText').textContent=invited()?'Pick your hero. You may both play the same hero.':'Host as '+game.name()+' or join a friend by code. Both players can pick the same hero.';
   }
   el('joinByCode').hidden=!config||!!invited();
   el('joinForm').hidden=!!config&&!invited();
   el('roomInfo').hidden=!!config&&!invited();
   if(config){
     el('partyTitle').textContent=invited()?'Join your friend':'Choose a challenge';
     el('partyText').textContent=invited()?'Choose a different hero from your friend. The countdown starts when you join.':'Host as '+game.name()+'. Invite one friend to fight alongside you.';
     if(!invited())menu.show(config);
     el('roomInfo').textContent='Room settings come from the host. Solo saves are unaffected.';
   }
   if(invited())el('join').focus();
 }
 function status(m){
   const updating=state==='choosing'&&m.state==='choosing';
   state=m.state;
   draft=m.draft;
   if(state!=='paused'&&el('bindings').open)el('bindings').close();
   config=m.challenge||null;
   if(state==='playing'){
     if(round!==m.round){
       if(config){
         game.pick(m.heroes[index],true);
         history.replaceState(null,'',hash());
       }
       game.begin(duel,config);round=m.round;
     }
     game.resume();dialog.close();return;
   }
   game.stop(state==='choosing');
   if(state==='choosing'){
     const scroll=dialog.scrollTop;
     const mine=m.ready[index],other=1-index;
     const action=mine?'Undo ready':'Ready';
     const hint=m.summary?'Both players must be ready.':'When both are ready, a new run starts. Cancel to keep this run.';
     panel('Plan your fight',describe(draft.config)+' · '+hint,action,
       ()=>send({type:'trialReady',draft:draft.id,ready:!mine,revision:m.revision}));
     el('trialTeam').hidden=el('cancelTrial').hidden=false;
     heroSelect.value=draft.heroes[index];
     const friend=draft.heroes[other];
     for(const option of heroSelect.options){
       const name=el('guestHero').options[option.index].textContent;
       const label=name+(option.value===friend?' (swap)':'');
       if(option.textContent!==label)option.textContent=label;
       if(option.value===friend)el('trialFriend').textContent='Partner · '+name+' · '+(m.ready[other]?'Ready':'Choosing');
     }
     menu.show(draft.config);
     if(updating)dialog.scrollTop=scroll;
     return;
   }
   function offerEdit(){
     el('changeTrial').hidden=false;
     el('changeTrial').onclick=()=>send({type:'editTrial',round:m.round});
   }
   if(m.summary&&['won','lost'].includes(state)){
     const ready=m.ready[index],won=state==='won';
     const text=ready?'Waiting for your partner.':m.ready[1-index]?'Your partner is ready.':'Both heroes must agree to play again.';
     panel(won?'Victory  ·  Rank '+m.summary.grade:'Both heroes fell',text+' Next up — '+describe(config)+'.',
       ready?'':'Rematch',()=>send({type:'retry',revision:m.revision}));
     results(m.summary,index);
     offerEdit();
     return;
   }
   switch(state){
     case 'waiting':
       panel(duel?'Challenge a friend':'Invite a friend',duel?'Share this link or code. The countdown starts when your opponent joins. Unused rooms expire in 10 minutes.':'Share this code or link. You’ll enter Cathedral Square together as soon as your friend joins. Unused rooms expire in 10 minutes.');
       if(config)el('partyText').textContent=describe(config)+'. Share this link or code. Both heroes enter the arena when your friend joins.';
       el('invitation').hidden=false;el('roomCode').textContent=code;
       el('shareUrl').value=location.origin+location.pathname+hash();break;
     case 'offline':panel('Connection lost','Holding the room for up to 90 seconds while the other player reconnects.');break;
     case 'paused':
       if(el('journal').open||el('atlas').open)break;
       pausedByMe=m.paused[index];
       if(m.restartBy!=null){
         const mine=m.restartBy===index;
         panel('Restart adventure?',mine?'Waiting for your friend to agree.':'Your friend wants to start over. All progress in this room will be lost. Solo saves are safe.',
           mine?'':'Agree and restart',()=>send({type:'restartAdventure',action:'agree',round:m.round}));
         el('pauseOptions').hidden=false;
         el('restartParty').hidden=false;
         el('restartParty').textContent=mine?'Cancel request':'Decline';
         el('restartParty').onclick=()=>send({type:'restartAdventure',action:'cancel'});
         break;
       }
       panel(config?'Challenge paused':duel?'Duel paused':'Expedition paused',pausedByMe?'Both players are paused.':'Waiting for the other player to resume.',pausedByMe?'Resume':'',()=>pause(false));
       if(config)offerEdit();
       el('pauseOptions').hidden=!pausedByMe;
       el('restartParty').hidden=!!config||duel;
       el('restartParty').textContent='Restart adventure';
       el('restartParty').onclick=()=>send({type:'restartAdventure',action:'ask'});
       break;
     case 'finished':{
       const mine=m.score[index],theirs=m.score[1-index];
       panel(mine>theirs?'Victory':'Defeat',mine+' – '+theirs+'  ·  '+(m.ready[index]?'Waiting for your opponent.':m.ready[1-index]?'Your opponent wants a rematch.':'First to two wins. Play another match?'),m.ready[index]?'':'Rematch',()=>send({type:'retry'}));
       break;
     }
     default:
       panel(state==='won'?'The city sings again':'The bells fell silent',m.ready[index]?'Waiting for your friend to vote.':state==='won'?'You broke the seal together. Return for another expedition?':'Both heroes fell. Stay close to revive each other.',m.ready[index]?'':'Play again',()=>send({type:'retry'}));
   }
 }
 function pause(on){if(code)send({type:'pause',on})}
 function reconnect(){
   if(Date.now()>retryUntil)return error('The connection timed out. Create a new room to try again.');
   state='connecting';game.stop();panel('Reconnecting…','Restoring your seat in room '+code+'.');
   timeout=setTimeout(connect,1400);
 }
 function connect(){
   const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/party/'+code);
   socket=ws;lastSeen=Date.now();
   ws.onopen=()=>{if(socket===ws)send({type:'hello',token,duel,challenge:config,create:created,hero:created?game.hero():el('guestHero').value,resume:joined})};
   let queue=Promise.resolve(),prepared=false;
   ws.onmessage=e=>{
     if(socket!==ws)return;
     lastSeen=Date.now();retryUntil=lastSeen+85000;
     queue=queue.then(async()=>{
       if(socket!==ws)return;
       const m=JSON.parse(e.data);
       if(m.type==='seat'){
         index=m.i;joined=true;duel=!!m.duel;config=m.challenge||null;
         history.replaceState(null,'',hash());
         try{sessionStorage.setItem(key(code),token)}catch{}
         game.pick(m.hero);
       }else if(m.type==='status')status(m);
       else if(m.type==='world'&&round){
         if(duel&&!prepared&&m.players[0].hero===m.players[1].hero){
           await game.prepare(m.players[index].hero);prepared=true;
           if(socket!==ws)return;
         }
         game.world(m,index);
       }
     }).catch(err=>{console.error(err);if(socket===ws)error('Unable to load the room. Refresh to try again.')});
   };
   ws.onclose=e=>{
     if(socket!==ws)return;
     socket=null;clearInterval(heartbeat);
     if(e.code===4000)error(e.reason);
     else if(!joined)error('Could not connect. Check your connection and try again.');
     else reconnect();
   };
   heartbeat=setInterval(()=>{
     if(Date.now()-lastSeen>13000){shutdown();if(joined)reconnect();else error('Room connection timed out.');return}
     send({type:'ping'});
   },4000);
 }
 function start(room,create=false,resumeToken){
   if(!/^[A-Z2-9]{8}$/.test(room)){el('partyText').textContent='Enter the 8 characters from your friend’s invitation.';return}
   code=room;created=create;token=resumeToken||crypto.randomUUID();joined=!!resumeToken;
   panel('Connecting…','Opening room '+code);connect();
 }
 el('joinByCode').onclick=()=>{
   el('joinByCode').hidden=el('challenge').hidden=el('host').hidden=true;
   el('roomInfo').hidden=el('joinForm').hidden=false;
   el('partyTitle').textContent='Join your friend';
   el('partyText').textContent='Enter the code from your friend. The host chooses the challenge.';
   el('code').focus();
 };
 el('bossFight').onclick=()=>{duel=false;config=defaults('fight');setup()};
 el('bossRush').onclick=()=>{duel=false;config=defaults('rush');setup()};
 el('online').onclick=()=>{duel=false;config=null;setup()};
 el('duel').onclick=()=>{duel=true;config=null;setup()};
 el('host').onclick=()=>{if(config)config=menu.read();start(newCode(),true)};
 el('joinForm').onsubmit=e=>{e.preventDefault();start(el('code').value.toUpperCase().replace(/[\s-]/g,''))};
 el('copy').onclick=async()=>{
   const url=el('shareUrl');
   try{await navigator.clipboard.writeText(url.value);el('copy').textContent='Link copied'}
   catch{url.hidden=false;url.select()}
 };
 el('leave').onclick=leave;
 dialog.oncancel=e=>{e.preventDefault();if(!code)leave();else if(state==='choosing')el('cancelTrial').click();else if(state==='paused'&&pausedByMe)pause(false)};
 return {pause,send,get lost(){return state==='lost'},get playing(){return state==='playing'},get active(){return !!code&&joined},
   ready(){
     el('bossFight').disabled=el('bossRush').disabled=el('online').disabled=el('duel').disabled=false;
     if(invited()){
       let saved;try{saved=sessionStorage.getItem(key(invited()))}catch{}
       if(saved)start(invited(),false,saved);else setup();
     }
   }};
}
