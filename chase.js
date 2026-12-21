import * as T from 'three';

const {damp,clamp,lerp}=T.MathUtils;
const up=new T.Vector3(0,1,0);

export function createChase(camera,world) {
  const follow=new T.Vector3(), pivot=new T.Vector3(), desired=new T.Vector3();
  const ray=new T.Ray(), hit=new T.Vector3(), bounds=new T.Box3();
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let lift=0,punch=0,landing=0,beat=0,focus=0;
  let yaw=0,pitch=.142,zoom=0,run=0,arm=4.15,shock=0;
  function reset(player,heading=0) {
    yaw=heading; pitch=.142; lift=zoom=run=shock=punch=landing=beat=focus=0; arm=4.15;
    follow.copy(player);
    update(0,player,0,false,0);
  }
  function orbit(dx,dy) {
    yaw-=dx*.005;
    pitch=clamp(pitch+dy*.004,-.31,.94);
  }
  function update(dt,player,aim,sprinting,recoil,lob=false) {
    lift=damp(lift,lob?1:0,10,dt);
    const view=lerp(pitch,Math.max(pitch,.57),lift);
    zoom=damp(zoom,aim,10,dt);
    run=damp(run,sprinting?1:0,6,dt);
    punch=damp(punch,0,10,dt);landing=damp(landing,0,12,dt);
    beat=damp(beat,0,16,dt);focus=damp(focus,0,5.8,dt);
    shock=damp(shock,0,13,dt);
    follow.lerp(player,1-Math.exp(-14*dt));
    const portrait=camera.aspect<.85;
    const shoulder=lerp(portrait?.14:.42,portrait?.34:.69,zoom);
    const distance=lerp(4.15+run*.42,2.36,zoom)+lift*2.5;
    pivot.copy(follow);
    pivot.y+=1.38+.05*zoom;
    desired.set(shoulder,Math.sin(view)*distance,Math.cos(view)*distance)
      .applyAxisAngle(up,yaw).add(pivot);
    desired.y=Math.max(world.floorAt(desired.x,desired.z)+.28,desired.y);
    // Sweep a padded arm from Piper to the camera. Retract immediately,
    // then ease out again when the obstruction clears.
    ray.origin.copy(player);ray.origin.y+=1.35;
    ray.direction.subVectors(desired,ray.origin);
    let limit=ray.direction.length();
    ray.direction.normalize();
    for(const b of world.cameraBlocks){ if(b.disabled)continue;
      bounds.min.set(b.minX-.14,(b.bottom??0)-.14,b.minZ-.14);
      bounds.max.set(b.maxX+.14,(b.height??6)+.14,b.maxZ+.14);
      if(!bounds.containsPoint(ray.origin)&&ray.intersectBox(bounds,hit)){
        limit=Math.min(limit,Math.max(.16,ray.origin.distanceTo(hit)-.06));
      }
    }
    arm=Math.min(limit,damp(arm,limit,7,dt));
    ray.at(arm,camera.position);
    camera.rotation.set(-view+.17*lift+(reduced?0:.018*recoil+.023*shock-.013*beat-.027*landing),yaw,reduced?0:.018*shock,'YXZ');
    camera.fov=lerp(56+run*7,45,zoom)+(reduced?0:shock*1.2-punch*1.4-beat*1.27-focus*3.35);
    camera.updateProjectionMatrix();
  }
  return {reset,orbit,update,reduced,
    contact(weight,finisher){beat=Math.max(beat,weight);if(finisher)focus=1},
    get yaw(){return yaw},get distance(){return arm},
    movement:v=>v.applyAxisAngle(up,yaw),impact(){shock=1},critical(){punch=1},land(){landing=1},
    recenter(){yaw=0;pitch=.142;}};
}
