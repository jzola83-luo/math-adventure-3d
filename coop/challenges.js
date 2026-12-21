import {bosses} from './bosses.js';

export const stages=[
 ['merchant','The Gilded Exchange',11.5,1],
 ['queen','Orchid Conservatory',12,2],
 ['collector','Chapel of Ash',10.5,3],
 ['oracle','The Astral Dial',12.5,4],
 ['king','Crown Cathedral',11,0]
].map(([kind,arena,radius,district])=>({
 kind,arena,radius,district,name:bosses[kind]?.name||'The Hollow King',
 hint:bosses[kind]?.hint||'Dodge the fan of bolts, then leave the red circle'
}));
export const tiers=[
 {name:'Normal',hp:1,damage:1,revives:null},
 {name:'Nightmare',hp:1.5,damage:1.25,revives:3},
 {name:'Inferno',hp:2,damage:1.5,revives:1}
];
export function challenge(c){
 if(!c||!['fight','rush'].includes(c.mode)||!Number.isInteger(c.tier)||!tiers[c.tier]||
    !Number.isInteger(c.boss)||!stages[c.boss])return null;
 return {mode:c.mode,tier:c.tier,boss:c.mode==='rush'?0:c.boss};
}
export const outside=(stage,x,z,r)=>x*x+z*z>=(stages[stage].radius-r)**2;
export const clockText=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
