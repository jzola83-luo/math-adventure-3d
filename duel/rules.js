// The client predicts movement against the same footprint the room enforces.
export const KIT={
 magnus:{hp:95,speed:1},
 percival:{hp:100,speed:1},
 maw:{hp:125,speed:1,reach:2.38},
 doctor:{hp:110,speed:1.05,spray:19},
 frost:{hp:100,speed:1,base:15,bonus:3,velocity:24},
 edmund:{hp:100,speed:1,base:10,bonus:2,velocity:25},
 evangeline:{hp:95,speed:1.14,slashes:[0,14,16,23],reach:2.12},
 lucien:{hp:135,speed:1.1,slashes:[0,20,24,32],pulse:28,reach:3.15},
 vale:{hp:100,speed:1,base:13,bonus:10,velocity:22},
 alistair:{hp:120,speed:.9,orb:26,cluster:6,barrage:9,step:10}
};
export const X=11,Z=13,SPAWN=7.5;
export const cover=[];
for(const x of [-4,4])for(const z of [-3.4,3.4])
 cover.push({minX:x-.88,maxX:x+.88,minZ:z-.88,maxZ:z+.88,height:4.4});
export function blocked(x,z,r,y){
 return Math.abs(x)>=X-r||Math.abs(z)>=Z-r||
 cover.some(c=>y<c.height&&x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ);
}
