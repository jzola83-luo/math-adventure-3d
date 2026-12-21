import {recoveryTime} from './gambit.js';
// Recovery starts on contact or release. Shared by solo and room simulation.
export const recovery=(hero,combo=0)=>hero==='magnus'?.74:hero==='percival'?recoveryTime(combo):hero==='maw'?(combo===3?.96:.54):hero==='doctor'?.88:hero==='frost'?.76:hero==='edmund'?.44:hero==='evangeline'?(combo===3?.82:.45):hero==='alistair'?1.7:hero==='vale'?1:
  combo===3?1.1:combo===2?.7:.65;
export const CHAIN_WINDOW=1.65;
export const RELOAD=3.6;
export const THROW={draw:.30,swing:.19,follow:.54};
export const SHOT = Object.freeze({
  raise: .21,
  hold: .18,
  kick: .16,
  lower: .27,
});

export const PILOT={charge:1.95,echo:5,skill:14,hit:24,extra:11};
export function wingShot(tip,dir){
 const origin=tip.clone();origin.y+=.24;origin.x+=dir.z*.32;origin.z-=dir.x*.32;
 return origin;
}
