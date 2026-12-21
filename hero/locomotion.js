import * as THREE from 'three';

export const WALK_SPEED = 2.45;
export const SPRINT_SPEED = 5.8;
export const WALK_STRIDE = 1.42;
export const RUN_STRIDE = 2.70;

const {lerp, smoothstep, clamp} = THREE.MathUtils;

// Create a short bone chain from the assembled sculpture. Weight the hinges in
// their rest positions so the imported shoe meshes stay rigid below the ankle.
export function articulate(pivot, hinges, weights) {
  const source = [];
  pivot.updateWorldMatrix(true, true);
  pivot.traverse(node => { if (node.isMesh) source.push(node); });
  const toPivot = pivot.matrixWorld.clone().invert();
  const root = new THREE.Bone();
  root.name = pivot.name.replace('Pivot', 'Upper');
  pivot.add(root);
  const bones = [root];
  const previous = new THREE.Vector3();
  for (const {name, position} of hinges) {
    const joint = new THREE.Bone();
    joint.name = name;
    joint.position.fromArray(position).sub(previous);
    previous.fromArray(position);
    bones.at(-1).add(joint);
    bones.push(joint);
  }
  pivot.updateWorldMatrix(true, true);
  const skeleton = new THREE.Skeleton(bones);
  for (const mesh of source) {
    const geometry = mesh.geometry.clone().applyMatrix4(toPivot.clone().multiply(mesh.matrixWorld));
    const positions = geometry.attributes.position;
    const indices = new Uint16Array(positions.count * 4);
    const influences = new Float32Array(positions.count * 4);
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const distribution = weights(positions.getY(vertex), positions.getZ(vertex));
      for (let bone = 0; bone < distribution.length; bone++) {
        indices[vertex * 4 + bone] = bone;
        influences[vertex * 4 + bone] = distribution[bone];
      }
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(influences, 4));
    const skin = new THREE.SkinnedMesh(geometry, mesh.material);
    skin.name = mesh.name;
    skin.castShadow = mesh.castShadow;
    skin.receiveShadow = mesh.receiveShadow;
    // The neutral geometry's bounds cannot contain every stride.
    skin.frustumCulled = false;
    pivot.add(skin);
    skin.updateMatrixWorld(true);
    skin.bind(skeleton, skin.matrixWorld);
    mesh.removeFromParent();
  }
  return bones;
}

const HIP_Y = .94;
const KNEE_Y = .512;
const ANKLE_Y = .102;
const THIGH = HIP_Y - KNEE_Y;
const SHIN = KNEE_Y - ANKLE_Y;

export function createLeg(pivot, side) {
  const [, knee, ankle] = articulate(pivot, [
    {name: 'Knee' + side, position: [0, KNEE_Y - HIP_Y, 0]},
    {name: 'Ankle' + side, position: [0, ANKLE_Y - HIP_Y, 0]},
  ], y => {
    const upper = smoothstep(y, KNEE_Y - HIP_Y - .048, KNEE_Y - HIP_Y + .048);
    const foot = 1 - smoothstep(y, ANKLE_Y - HIP_Y + .004, ANKLE_Y - HIP_Y + .067);
    return [upper, 1 - upper - foot, foot];
  });

  const sole = [];
  pivot.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + HIP_Y;
      if (y < .102) sole.push(y - ANKLE_Y, p.getZ(i));
    }
  });

  const pose = {};
  function prepare(phase, stride, moving, running, advance = 0, stepHeight = 0) {
    const stance = lerp(.58, .36, running);
    const contact = phase < stance;
    const swing = clamp((phase - stance) / (1 - stance), 0, 1);
    const reach = stride * stance * .5;
    // During stance the foot moves backward at exactly the root's travel rate.
    // Push off behind the hips, then recover the heel before reaching forward.
    const roll = smoothstep(phase / stance, .52, 1);
    const recovery = smoothstep(Math.pow(swing, lerp(1, 1.32, running)), 0, 1);
    const step = contact ? reach - stride * phase : lerp(-reach, reach, recovery);
    const lift = contact ? 0 : Math.pow(Math.sin(Math.PI * swing), 1.42) * lerp(.155, .265, running);
    const heel = lerp(-.14, -.06, running);
    const toe = lerp(.39, .68, running);
    const footPitch = moving * (contact
      ? lerp(heel * (1 - smoothstep(phase / stance, 0, .26)), toe, roll)
      : lerp(toe, heel, smoothstep(swing, .14, .85)));
    const cos = Math.cos(footPitch);
    const sin = Math.sin(footPitch);
    let bottom = Infinity;
    for (let i = 0; i < sole.length; i += 2) bottom = Math.min(bottom, sole[i] * cos - sole[i + 1] * sin);

    pose.footPitch = footPitch;
    pose.forward = step * moving + advance;
    pose.ankleHeight = -bottom + lift * moving + stepHeight;
    // Preserve floor contact even at long heel strikes.
    return pose.ankleHeight + Math.sqrt((THIGH + SHIN - .001) ** 2 - pose.forward ** 2) - HIP_Y;
  }
  function apply(hipOffset) {
    const {footPitch, forward, ankleHeight} = pose;
    const down = HIP_Y + hipOffset - ankleHeight;
    const length = clamp(Math.hypot(down, forward), .05, THIGH + SHIN - .0006);
    const lowerFlexion = Math.acos(clamp((length * length - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN), -1, 1));
    const thighAngle = -Math.atan2(forward, down) - Math.acos(clamp((THIGH * THIGH + length * length - SHIN * SHIN) / (2 * THIGH * length), -1, 1));
    pivot.rotation.x = thighAngle;
    knee.rotation.x = lowerFlexion;
    ankle.rotation.x = footPitch - thighAngle - lowerFlexion;
  }
  return {prepare, apply, knee};
}

export function gait(phase, running) {
  // Stagger vertical weight transfer by half a cycle, with suspension between
  // the short sprint contacts. Walking retains support through each transfer.
  const step = (phase * 2) % 1;
  const walkHeight = -.017 - .084 * Math.pow(Math.abs(Math.cos(Math.PI * step)), 2.6);
  const runHeight = step < .72
    ? -.145 - .036 * Math.sin(Math.PI * (step / .72) ** .62)
    : -.145 + .090 * Math.sin(Math.PI * (step - .72) / .28);
  return lerp(walkHeight, runHeight, running);
}
