// Sweep a horizontal movement segment against a living opponent's body.
// Returning a fraction rather than checking the endpoint prevents tunnelling
// between room snapshots. A character already inside can move out freely.
export function contactTime(p,dx,dz,center,radius){
 const x=p.x-center.x,z=p.z-center.z;
 const towards=-(x*dx+z*dz);
 if(towards<=0||Math.abs(p.y-center.y)>1.85)return 1;
 const gap=x*x+z*z-radius*radius;
 if(gap<=0)return 0;
 const speed2=dx*dx+dz*dz;
 const disc=towards*towards-speed2*gap;
 if(disc<=0)return 1;
 return Math.min(1,gap/(towards+Math.sqrt(disc)));
}

export function pathFraction(p,dx,dz,foes,margin=0){
 let t=1;
 for(const w of foes){
   if(w.hp<=0)continue;
   const center=w.remote??w.position??w.root.position;
   t=Math.min(t,contactTime(p,dx,dz,center,w.radius+.29-margin));
 }
 return t;
}

// Stop at the edge of a hero if an enemy's own motion, including a boss leap,
// would otherwise carry it through them.
export function limitEnemy(w,from,heroes,floorAt){
 const p=w.position,dx=p.x-from.x,dz=p.z-from.z;
 if(!dx&&!dz)return;
 let t=1;
 for(const a of heroes)if(a.hp&&!a.dash&&!a.flight)
   t=Math.min(t,contactTime(from,dx,dz,a.p,w.radius+.29));
 if(t<1){
   p.x=from.x+dx*t;p.z=from.z+dz*t;
   p.y=floorAt(p.x,p.z);
 }
}

// A long casting prop can extend behind a body at contact distance. Keep
// the chosen heading and pull the projectile back along that exact ray.
export function castStart(player,tip,dir,foes){
 const reach=Math.max(0,(tip.x-player.x)*dir.x+(tip.z-player.z)*dir.z);
 if(!reach)return tip;
 const start=tip.clone().addScaledVector(dir,-reach);
 const t=pathFraction(start,dir.x*reach,dir.z*reach,foes,.29);
 return t<1?start.addScaledVector(dir,reach*t):tip;
}
