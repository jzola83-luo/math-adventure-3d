// Rebuild the headless collision data after editing the Three.js districts.
import {chromium} from '@playwright/test';
import {writeFileSync} from 'node:fs';
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage();
 await p.route('**/layout.html',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
 await p.goto('http://localhost:4793/layout.html');
 const zones=await p.evaluate(async()=>{
   const {buildZone}=await import('/lost.js'),{createWorld}=await import('/world.js');
   const T=await import((await(await fetch('/world.js')).text()).match(/["']([^"']+three\.js[^"']*)["']/)[1]);
   const home=createWorld(new T.Scene());
   for(const [x,z] of [[-12,12],[13,-3],[-9,-22]])home.colliders.push({minX:x+1.55,maxX:x+2.85,minZ:z-2.45,maxZ:z-1.15});
   return Array.from({length:5},(_,id)=>{
     const {items,colliders}=buildZone(id,home);
     return {items:items.map(({key,type,x,y,z,value})=>({key,type,x,y,z,value})),walls:colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ,c.height??12,items.find(it=>it.block===c)?.key])};
   });
 });
 writeFileSync('coop/layout.json',JSON.stringify(zones,(_,n)=>typeof n==='number'?+n.toFixed(5):n));
 console.log(zones.map(z=>[z.items.length,z.walls.length]));
}finally{await b.close()}
