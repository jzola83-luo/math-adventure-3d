export const BLOOD={reach:2.12,hits:[0,31,35,52],duration:5,cooldown:15,speed:1.14};
export function drain(hp,max,damage){
 return Math.min(max,hp+Math.round(damage*.35));
}
