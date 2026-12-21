export const maw={human:[0,36,41,55],wolf:[0,52,58,77],duel:[0,14,16,21],claw:[0,19,21,26],speed:1.22};
export function gain(a,amount){
 if(a.hero==='maw'&&!a.beast)a.rage=Math.min(100,a.rage+amount);
}
export function shift(a){
 if(!a.beast&&a.rage<100)return false;
 a.beast=!a.beast;a.rage=0;a.combo=a.chain=0;return true;
}
export function blow(a,pulse,duel=false){
 const smash=a.beast&&a.combo===3;
 return {
   radial:pulse||smash,
   range:pulse?4:smash?3.35:a.beast?2.95:2.38,
   power:pulse?(duel?12:44):(duel?(a.beast?maw.claw:maw.duel):(a.beast?maw.wolf:maw.human))[a.combo]
 };
}
