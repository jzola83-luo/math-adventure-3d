import {buildZone,names,tasks} from './lost.js';
const key='meridian.expedition.v1';
export function expedition(scene,world){
 const zones=[],home={...world};
 const blank=()=>({id:0,visited:[0],used:[],bells:[],dead:[],relics:[],coins:0,seals:[],king:false});
 let data=blank(),current,shared=false;
 const used=item=>data.used.includes(item.key);
 const restore=()=>{
   try{
     const s=JSON.parse(localStorage.getItem(key));
     if(s&&Number.isInteger(s.id)&&names[s.id]&&['visited','used','bells','dead','relics','seals'].every(k=>Array.isArray(s[k])))return s;
   }catch{}
 };
 function save(){
   if(shared)return;
   try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 }
 function refresh(){
   for(const a of current.items){
     const done=used(a);
     a.root.visible=!done||a.type==='brazier';
     if(a.block)a.block.disabled=done;
     if(a.type==='brazier')a.flame.scale.y=done?1.95:.65;
   }
 }
 function visit(id){
   if(current)current.group.visible=false;
   if(!zones[id]){
     zones[id]=buildZone(id,home);scene.add(zones[id].group);
   }
   data.id=id;if(!data.visited.includes(id))data.visited.push(id);
   current=zones[id];current.group.visible=true;world.square.visible=!id;
   world.colliders=current.colliders;world.cameraBlocks=current.cameraBlocks;world.floorAt=current.floorAt;
   world.relics=id?[]:home.relics;
   for(const [i,r] of home.relics.entries())r.visible=!id&&!data.relics.includes(i);
   scene.fog.color.setHex([0x345071,0x583647,0x235665,0x302044,0x445880][id]);
   scene.background.copy(scene.fog.color);
   scene.fog.density=[.015,.021,.023,.037,.016][id];
   world.ground.material.color.setHex([0xffffff,0xffd4be,0x84bf90,0x9a82a3,0xb2c9d6][id]);
   refresh();
 }
 function start(newGame){
   data=newGame?blank():restore()||blank();
   visit(data.id);save();
 }
 function claim(a){
   if(used(a))return;
   data.used.push(a.key);
   if(a.type==='seal')data.seals.push(data.id);
   data.coins+=({seal:15,chest:10,vault:50,crate:2,barrel:2,coin:1})[a.type]||0;
   refresh();save();
 }
 function sync(next,changed){
   shared=true;
   const refreshItems=data.used.length!==next.used.length;
   data=next;
   if(changed)visit(next.id);
   else {
     if(refreshItems)refresh();
     if(!data.id)home.relics.forEach((r,i)=>r.visible=!data.relics.includes(i));
   }
 }
 return {sync,visit,start,restore,save,claim,used,get data(){return data},get zone(){return current},
   objective(){
    if(!data.id)return tasks[0];
    if(data.seals.includes(data.id))return data.seals.length===4?'Find the west cloister vault':'Cross the mint gate';
    if(data.id===3){
      const n=current.items.filter(a=>a.type==='brazier'&&used(a)).length;
      return n===3?'Enter the hidden chamber':tasks[3]+' · '+n+'/3';
    }
    return tasks[data.id];
   }};
}
