// Normalized travel through the key poses. Frame 0.36 is the contact plane.
// The release input winds the body up even if aim is already fully raised.
export const CONTACT=.36;
export function windup(hero,chain,beast){
 const heavy=chain===3;
 if(hero==='evangeline')return heavy?.126:.088;
 if(hero==='maw')return beast?(heavy?.195:.128):(heavy?.14:.095);
 return heavy?.17:.12;
}
export function followThrough(hero,chain){
 const length=hero==='evangeline'?.275:hero==='maw'?.315:.37;
 return length+(chain===3?.108:0);
}
export function stroke(hero,chain,timeLeft,load){
 return timeLeft?CONTACT+(1-CONTACT)*Math.max(0,1-timeLeft/followThrough(hero,chain)):CONTACT*load;
}
