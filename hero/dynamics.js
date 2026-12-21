import * as T from 'three';

const {clamp,smoothstep}=T.MathUtils;
const original=new WeakMap();
const count=20,tau=2*Math.PI;
function spring(frequency,drag){
  let x=0,v=0;
  return (target,h)=>{
    v+=(frequency*frequency*(target-x)-drag*v)*h;
    return x+=v*h;
  };
}

// All layers sample the same circumferential displacement field so the
// braid, satin and underskirt stay together even across separate UV seams.
function bindCloth(mesh){
  const pos=mesh.geometry.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  if(!original.has(pos))original.set(pos,pos.array.slice());
  const rest=original.get(pos),weights=new Float32Array(pos.count*5);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
    const a=Math.atan2(z/.77,x);
    const sector=(a/tau+1)*count;
    const k=5*i;
    weights[k]=Math.floor(sector)%count;
    weights[k+1]=sector%1;
    weights[k+2]=smoothstep(1.096-y,0,.69)**2;
    weights[k+3]=Math.cos(a);
    weights[k+4]=.77*Math.sin(a);
  }
  return (ring,sway,drag)=>{
    if(!mesh.visible)return;
    for(let i=0,k=0,j=0;i<pos.count;i++,k+=5,j+=3){
      const a=weights[k],b=(a+1)%count,f=weights[k+1],w=weights[k+2];
      const r=w*(ring[a].r*(1-f)+ring[b].r*f);
      pos.array[j]=rest[j]+r*weights[k+3]+sway*w;
      pos.array[j+1]=rest[j+1]+w*(ring[a].y*(1-f)+ring[b].y*f);
      pos.array[j+2]=rest[j+2]+r*weights[k+4]+drag*w;
    }
    pos.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  };
}

export function dynamics(meshes){
  const cloth=meshes.map(bindCloth);
  const ring=Array.from({length:count},(_,i)=>{
    const a=tau*i/count;
    return {a,x:Math.cos(a),z:Math.sin(a),r:0,y:0,vr:0,vy:0};
  });
  const tilt=spring(13,13),lag=spring(12,12),bun=spring(22,17),bounce=spring(24,16);
  const left=spring(14,10),right=spring(16,11),trail=spring(13,11);
  let speed0=0,wasFlying=false,landing=0;
  const state={};
  return (dt,speed,turn,swing,phase,t,flight,evade,kick,hit)=>{
    if(wasFlying&&!flight)landing=1;
    wasFlying=flight;
    landing=Math.max(0,landing-dt*3.35);
    state.land=Math.sin(landing*Math.PI)*landing*1.55;
    const accel=dt?clamp((speed-speed0)/dt/34,-1,1):0;
    speed0=speed;
    const run=Math.min(1,speed/5.8),wind=Math.sin(1.7*t)+.5*Math.sin(3.1*t);
    const lift=flight?1:0,beat=Math.cos(phase*tau*2)*run;
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
    for(let step=0;step<n;step++){
      state.sway=tilt(.062*turn+.018*run*swing+.006*wind,h);
      state.drag=lag(-.041*accel-.019*run-.014*evade+.016*kick,h);
      state.bun=bun(turn*.75+.18*swing*run+.24*hit,h);
      state.bounce=bounce(.44*beat+.78*state.land-.4*lift+.7*kick+.53*hit,h);
      const curl=turn+.45*swing*run+.14*wind;
      state.left=left(curl+.18*beat,h);state.right=right(curl-.18*beat,h);
      state.trail=trail(.68*run+.24*accel+.6*lift+.36*kick+.32*hit,h);
      for(let i=0;i<count;i++){
        const p=ring[i],a=ring[(i+count-1)%count],b=ring[(i+1)%count];
        const wave=Math.sin(4*p.a-6*t)*(.004+.011*run+.012*lift);
        const radial=.058*lift+.046*state.land+.025*evade+.03*Math.abs(turn)+wave+.025*p.x*swing*run;
        const rise=.047*lift+.031*state.land+.018*beat+.045*p.x*turn-.031*p.z*accel+wave;
        p.vr+=h*(195*(radial-p.r)+155*(a.r+b.r-2*p.r)-13*p.vr);
        p.vy+=h*(240*(rise-p.y)+185*(a.y+b.y-2*p.y)-14*p.vy);
      }
      for(const p of ring){p.r+=p.vr*h;p.y+=p.vy*h}
    }
    for(const deform of cloth)deform(ring,state.sway,state.drag);
    return state;
  };
}
