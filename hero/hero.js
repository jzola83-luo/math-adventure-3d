import {braid} from './portrait.js';
import {createOrchid} from './orchid.js';
import {dynamics} from './dynamics.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { articulate, createLeg, gait, WALK_SPEED, SPRINT_SPEED, WALK_STRIDE, RUN_STRIDE } from './locomotion.js';

import { fitPortrait } from './vale-expression.js';
import { armSolver, supportGlove } from './parasol-stance.js';

const asset = new URL('./vale.glb', import.meta.url);

export async function createHero() {
  const loader=new GLTFLoader();
  const [{scene},{scene:sculpt}]=await Promise.all([
    loader.loadAsync(asset.href),loader.loadAsync(new URL('./seraphina.glb',import.meta.url).href)
  ]);
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.name = 'CharacterMotion';
  const torso = new THREE.Group();
  torso.name = 'TorsoPivot';
  torso.position.y = .94;
  root.add(body);
  body.add(torso);
  const {damp, smoothstep, lerp, clamp} = THREE.MathUtils;
  scene.updateMatrixWorld(true);

  function joint(name, position, parent = body) {
    const mesh = scene.getObjectByName(name);
    if (!mesh) throw new Error('Missing Vale mesh ' + name);
    const pivot = new THREE.Group();
    pivot.name = name + 'Pivot';
    pivot.position.fromArray(position);
    parent.add(pivot);
    pivot.attach(mesh);
    mesh.traverse(object => {
      if (object.isMesh) {
        const material = object.material;
        if (material.name.startsWith('Hair v2')) {
          material.roughness = .60;
          if ('anisotropy' in material) material.anisotropy = 0;
          if ('sheen' in material) material.sheen = .08;
          material.metalness = 0;
          if ('clearcoat' in material) material.clearcoat = 0;
          if ('specularIntensity' in material) material.specularIntensity = .35;
          if (material.name.includes('furrows')) material.color.multiplyScalar(.72);
          if (material.name.includes('directional ribbons')) material.color.setRGB(.98,.91,.78);
        }
        if (material.name.includes('glazed blue eye')) {
          material.roughness = .28;
          material.specularIntensity = .37;
        }
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return pivot;
  }

  const waist = .94;
  joint('Body', [0, -waist, 0], torso);
  const head = joint('Head', [0, 1.37 - waist, 0], torso);
  const expression=fitPortrait(head,sculpt);
  const skirt=new THREE.Group();skirt.position.y=1.09-waist;torso.add(skirt);
  const bow = joint('Bow', [0, 1.09 - waist, -.085], torso);
  const legL = createLeg(joint('LegL', [-.075, waist, 0]), 'L');
  const legR = createLeg(joint('LegR', [.075, waist, 0]), 'R');
  const armL = joint('ArmL', [-.163, 1.30 - waist, 0], torso);
  const elbowBind = new THREE.Vector3(-.063, -.185, .010);
  const wristBind = new THREE.Vector3(-.104, -.352, .057);
  const [, elbowL, wristL] = articulate(armL, [
    {name:'ElbowL', position:elbowBind.toArray()},
    {name:'WristL', position:wristBind.toArray()},
  ], y => {
    const upper = smoothstep(y, -.225, -.145);
    const hand = 1 - smoothstep(y, -.363, -.340);
    return [upper, 1-upper-hand, hand];
  });
  const gloves = supportGlove(armL);
  const armR = joint('ArmR', [.163, 1.30 - waist, 0], torso);
  // The sculpt already has a bent right forearm. The last hinge sits in the
  // glove pocket so the hand can roll around the handle without losing it.
  const gripBind = new THREE.Vector3(.119,-.272,.239);
  const [, elbowR, gripR] = articulate(armR, [
    {name:'ElbowR',position:[.063,-.185,.010]},
    {name:'GripR',position:gripBind.toArray()},
  ], (y,z) => {
    const upper = smoothstep(y, -.195, -.148);
    const hand = (1-upper)*smoothstep(z,.143,.195);
    return [upper, 1-upper-hand, hand];
  });
  const parasol = joint('Parasol', [.48, .22, -.10]);
  elbowR.add(parasol);
  parasol.position.copy(gripR.position);
  const solveRight = armSolver(armR, elbowR, parasol.position, new THREE.Vector3(.85,-.70,-.35));
  const solveLeft = armSolver(armL, elbowL, wristL.position, new THREE.Vector3(-.80,-.90,-.25));
  // Point inside the pocket formed by the four curled fingers, in wrist space.
  const pocket = new THREE.Vector3(-.015,-.064,.028);
  const handContact = new THREE.Object3D();
  handContact.position.copy(pocket);
  wristL.add(handContact);
  handContact.name = 'SupportGrip';
  const forwardGrip = new THREE.Object3D();
  forwardGrip.name = 'ShaftGrip';
  forwardGrip.position.y = .166;
  parasol.add(forwardGrip);
  const bracedGrip = new THREE.Vector3(.050, 1.312-waist, .214);
  const targetWrist = new THREE.Vector3(), shaft = new THREE.Vector3(), lateral = new THREE.Vector3(), normal = new THREE.Vector3();
  const undoSculptBend = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), .90);
  const rearHandRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -.95);
  const basis = new THREE.Matrix4(), wristPose = new THREE.Quaternion(), forearmPose = new THREE.Quaternion();
  parasol.scale.setScalar(.86);
  // Only the enamel and threading on the parasol respond to the charge.
  const embroidery = [];
  parasol.traverse(mesh=>{
    if (!mesh.isMesh || !['Champagne filigree','Rose enamel'].includes(mesh.material.name)) return;
    mesh.material=mesh.material.clone();
    mesh.material.emissive.setHex(0xffad64);
    mesh.material.emissiveIntensity=0;
    embroidery.push(mesh.material);
  });
  const muzzle = new THREE.Object3D();
  muzzle.name = 'ParasolTip';
  muzzle.position.y = 1.18;
  muzzle.rotation.x = -Math.PI / 2;
  parasol.add(muzzle);

  const folded=parasol.children.filter(o=>o!==muzzle&&o!==forwardGrip);
  const canopy=new THREE.Group();parasol.add(canopy);
  const rim=new THREE.MeshStandardMaterial({color:0xffd482,metalness:.5});
  const silk=[0xff5f99,0xac285d].map(color=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const panel=new THREE.Mesh(new THREE.SphereGeometry(1.06,5,6,a,Math.PI/6,0,1.49),silk[i%2]);
    panel.scale.y=.39;panel.position.y=.84;canopy.add(panel);
    const bead=new THREE.Mesh(new THREE.OctahedronGeometry(.048),rim);
    bead.position.set(-1.06*Math.cos(a),.87,1.06*Math.sin(a));canopy.add(bead);
  }
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,1.3,8),rim);stem.position.y=.65;canopy.add(stem);
  const orchid=createOrchid({root,torso,head,skirt,canopy,armL,armR,elbowL,elbowR});
  orchid.set(true);
  const swayBraid=braid(head);
  const skirtMeshes = [];
  skirt.traverse(mesh => {
    if (!mesh.isMesh) return;
    // The dress swings behind the hips and opens at the hem on a long stride.
    const p = mesh.geometry.attributes.position;
    const offsets = new Float32Array(p.count * 3);
    const kneeDrape = new Float32Array(p.count * 3);
    const ripple = new Float32Array(p.count * 3);
    const hipEase = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const flare = 1 - smoothstep(p.getY(i), .58, 1.087);
      offsets[3*i] = p.getX(i) * flare * .09;
      offsets[3*i+1] = flare * .04;
      offsets[3*i+2] = p.getZ(i) * flare * .32;
      const x = p.getX(i), z = p.getZ(i);
      // Ease the gathers over the trailing hip only during a step. The
      // resting skirt keeps a continuous A-line from the belt to the hem.
      const t = clamp((1.102-p.getY(i))/.674, 0, 1);
      const sideDepth = (z+.007*t)/.77;
      const radius = Math.max(.001, Math.hypot(x,sideDepth));
      const ease = .043*Math.exp(-Math.pow((t-.165)/.130,2))*Math.min(1,t/.075);
      hipEase[3*i] = ease*x/radius;
      hipEase[3*i+2] = .77*ease*sideDepth/radius;
      const angle = Math.atan2(z,x);
      const billow = .036*flare*flare*Math.sin(5*angle+.7);
      ripple[3*i] = billow*Math.cos(angle);
      ripple[3*i+1] = .45*billow;
      ripple[3*i+2] = billow*Math.sin(angle);
      const front = Math.pow(Math.max(0, z / Math.max(.01, Math.hypot(x, z))), 1.2);
      const release = 1 - smoothstep(p.getY(i), .88, 1.085);
      kneeDrape[3*i+2] = front * release * .33;
    }
    mesh.geometry.morphTargetsRelative = true;
    mesh.geometry.morphAttributes.position = [
      new THREE.BufferAttribute(offsets, 3),
      new THREE.BufferAttribute(kneeDrape, 3),
      new THREE.BufferAttribute(hipEase, 3),
      new THREE.BufferAttribute(ripple, 3),
    ];
    mesh.updateMorphTargets();
    mesh.morphTargetDictionary = {Flare:0,KneeDrape:1,HipEase:2,Ripple:3};
    skirtMeshes.push(mesh);
  });

  let simulate=dynamics(skirtMeshes);
  const axis = new THREE.Vector3(0, 1, 0);
  const grip = new THREE.Vector3();
  const carry = new THREE.Vector3();
  const discharge = new THREE.Vector3();
  const kneePosition = new THREE.Vector3();
  const armSpace = new THREE.Quaternion();
  const heading = new THREE.Quaternion();
  let phase = .08;
  let moving = 0;
  let running = 0;
  let legsYaw = 0;
  let previousYaw = 0, turnLag = 0, flutter = 0, flutterVelocity = 0;
  function update(dt, {speed = 0, moveYaw, impact=0, hitSide=0, air=0, evade=0, flying=false, aim = 0, aimAt, fire = 0, time = 0} = {}) {
    const step = clamp(dt, 0, .1);
    if(flying)speed=0;
    moving = damp(moving, smoothstep(speed, .03, .9), 12, step);
    running = damp(running, smoothstep(speed, WALK_SPEED, SPRINT_SPEED - .35), 12, step);
    const angle = moveYaw === undefined ? 0 : moveYaw - root.rotation.y;
    const backwards=Math.cos(angle)<-.56;
    const stride = lerp(WALK_STRIDE, RUN_STRIDE, running);
    phase = (phase + 1 + (backwards?-1:1)*step*speed/stride)%1;
    const swing = Math.sin(phase * Math.PI * 2);
    const pump = Math.cos(phase * Math.PI * 2 - .22);
    const pose = smoothstep(aim, 0, 1);
    const recoil = smoothstep(1-fire,0,.23)*smoothstep(fire,0,.8);
    const lift = Math.sin(Math.PI*pose);
    const settle = fire ? Math.sin(Math.PI*(1-fire))**2 : 0;
    const hipAngle=angle+(backwards?Math.PI:0);
    legsYaw = damp(legsYaw, clamp(Math.atan2(Math.sin(hipAngle), Math.cos(hipAngle)), -1.1, 1.1) * moving, 12, step);
    const turn = root.rotation.y - previousYaw;
    previousYaw = root.rotation.y;
    const turnSpeed = step ? Math.atan2(Math.sin(turn), Math.cos(turn)) / step : 0;
    turnLag = damp(turnLag,clamp(turnSpeed*.085,-.85,.85),9,step);
    const hit=Math.sin(impact*Math.PI)*Math.sqrt(impact);
    const motion=simulate(step,speed,turnLag,swing,phase,time,flying,evade,recoil,hit);
    orchid.animate(motion,time);swayBraid(time,motion);
    const relaxed = (1-moving)*(1-pose);
    const breath = Math.sin(2*time)*relaxed;
    torso.position.y = waist + .0035*breath;
    body.rotation.y = legsYaw;
    torso.rotation.y = .28 * pose + .088*recoil - legsYaw - swing * moving * .06 * (1 - pose);
    torso.rotation.x = moving * lerp(.065, .25, running) + .052*pose-.066*lift-.158*recoil+.046*settle-.15*hit+.15*motion.land+.24*evade-.14*air;
    torso.rotation.z = swing * moving * lerp(.033, .065, running)-.09*turnLag+.14*hitSide*hit-(.17+.13*Math.sin(angle))*evade;
    // At a standstill she steps into the lift and settles over bent knees.
    // Transfer control back to the travelling gait as soon as she moves.
    const planted = 1-moving, brace = pose*planted;
    body.position.z = .054*brace-(.052*recoil+.037*lift)*planted;
    const heightL = legL.prepare(phase, stride, moving, running, .134*brace-.10*air, .028*planted*Math.sin(Math.PI*pose)+.20*air);
    const heightR = legR.prepare((phase + .5) % 1, stride, moving, running, -body.position.z-.135*air,.095*air);
    const hipOffset = Math.min(moving * gait(phase, running) - .040*brace-.093*motion.land-.055*evade-.04*hit, heightL, heightR);
    body.position.y = hipOffset;
    legL.apply(hipOffset);
    legR.apply(hipOffset);
    armL.rotation.set(-.055 + pump * moving * lerp(.23, .67, running), 0, .64*air+.23*evade);
    elbowL.rotation.set(-moving * lerp(.20, .94 - .22 * pump, running), 0, 0);
    wristL.quaternion.identity();
    armR.rotation.set(.17 + swing * moving * .13 - running * .16, 0, .08);
    elbowR.quaternion.identity();
    gripR.quaternion.identity();
    if (pose > 0) {
      targetWrist.copy(bracedGrip);
      targetWrist.z -= .073 * recoil+.041*lift;
      targetWrist.y += .032 * recoil-.013*settle;
      solveRight(targetWrist, pose);
    }
    if(flying)solveRight(targetWrist.set(.28,1.51-waist,.158),1);
    head.rotation.y = -.085 + swing*moving*.04 - pose*.195 + relaxed*.092*Math.sin(time) + .06*turnLag*(1-pose);
    head.rotation.z = .032*relaxed*Math.sin(time*2+.42) - .045*turnLag-.12*hit*hitSide;
    expression(time,pose,recoil,motion,hit);
    head.rotation.x = .085 * pose - torso.rotation.x * .72 + .02 * Math.sin(time * 2) - .068 * recoil+.135*hit+.11*motion.land;
    skirt.rotation.set(-.20 * running + .04 * moving * Math.cos(phase * Math.PI * 4), .70 * legsYaw + .055 * swing * moving, -.057 * swing * moving);
    // A damped spring carries momentum through direction changes and stops.
    const target = .53*turnLag + .25*moving*pump + .09*breath;
    const steps = Math.max(1,Math.ceil(step*90));
    for(let i=0;i<steps;i++){
      flutterVelocity += (125*(target-flutter)-13*flutterVelocity)*step/steps;
      flutter += flutterVelocity*step/steps;
    }
    bow.rotation.set(.16*running+.04*Math.sin(time*2), -.42*flutter, -.11*swing*moving-.3*flutter);

    skirt.rotation.x-=evade*.15+.65*motion.land*.15;
    head.rotation.z+=evade*.105;
    bow.rotation.x+=evade*.32+motion.bounce*.24;
    // The grip stays attached to the hand. Blend the shaft from a downward
    // carry to the target line, clearing the ground during a low sprint step.
    root.updateMatrixWorld(true);
    const kneeL = skirt.worldToLocal(legL.knee.getWorldPosition(kneePosition)).z;
    const kneeR = skirt.worldToLocal(legR.knee.getWorldPosition(kneePosition)).z;
    const drape = Math.max(air,moving,motion.land*.6) * smoothstep(Math.max(kneeL, kneeR), .075, .30);
    for (const mesh of skirtMeshes) {
      mesh.morphTargetInfluences[0] = moving * lerp(.22, .96, running);
      mesh.morphTargetInfluences[1] = drape;
      mesh.morphTargetInfluences[3] = flutter;
      mesh.morphTargetInfluences[2] = Math.max(moving,.60*pose);
    }
    elbowR.getWorldQuaternion(armSpace).invert();
    root.getWorldQuaternion(heading);
    parasol.getWorldPosition(grip);
    canopy.visible=flying;
    canopy.scale.x=canopy.scale.z=.12+.88*smoothstep(air,0,.35);
    for(const piece of folded)piece.visible=!flying;

    const downward = clamp((grip.y - root.position.y - .105) / (muzzle.position.y * parasol.scale.y), .49, .94);
    const slant = Math.sqrt(1 - downward * downward);
    carry.set(.73, 0, lerp(.68, .10, running)).normalize().multiplyScalar(slant);
    carry.y = -downward;
    carry.applyQuaternion(heading);
    if (aimAt) discharge.copy(aimAt).sub(grip).normalize();
    else discharge.set(0, .02, 1).normalize().applyQuaternion(heading);
    carry.lerp(discharge, pose).normalize();
    carry.y += .116*recoil-.032*settle;
    carry.normalize();
    if(flying)carry.set(0,1,0);
    shaft.copy(carry).applyQuaternion(armSpace);
    parasol.quaternion.setFromUnitVectors(axis, shaft);
    if (pose > 0) {
      // Roll the crook toward her outside elbow so it clears her bodice.
      lateral.set(1,0,0).applyQuaternion(heading).projectOnPlane(carry).normalize();
      normal.crossVectors(lateral,carry);
      wristPose.setFromRotationMatrix(basis.makeBasis(lateral,carry,normal)).premultiply(armSpace);
      parasol.quaternion.slerp(wristPose,pose);
    }
    parasol.updateWorldMatrix(false, true);
    for(const material of embroidery) material.emissiveIntensity = .18*pose+2.2*recoil;
    for (const glove of gloves) {
      for (let finger=0; finger<4; finger++) {
        const relaxedCurl=.024+.019*finger+.012*breath+.05*moving;
        const closing=smoothstep(pose,.30+.055*finger,.82+.05*finger);
        glove.morphTargetInfluences[finger]=lerp(relaxedCurl,1,closing);
      }
    }
    if (pose > 0) {
      // Align the knuckles along the shaft and place the palm underneath it.
      targetWrist.copy(forwardGrip.position);
      parasol.localToWorld(targetWrist);
      torso.worldToLocal(targetWrist);
      torso.getWorldQuaternion(forearmPose).invert();
      muzzle.getWorldDirection(shaft).applyQuaternion(forearmPose).negate();
      lateral.crossVectors(axis, shaft).normalize();
      normal.crossVectors(shaft, lateral);
      wristPose.setFromRotationMatrix(basis.makeBasis(shaft, lateral, normal));
      targetWrist.sub(normal.copy(pocket).applyQuaternion(wristPose));
      solveLeft(targetWrist, pose);
      forearmPose.copy(armL.quaternion).multiply(elbowL.quaternion).invert();
      wristL.quaternion.slerp(wristPose.premultiply(forearmPose), pose);
      // Mirror the rear hand across the shaft, then roll the knuckles around
      // the side of the handle. Undo the forward bend baked into the sculpt.
      shaft.negate();
      lateral.negate();
      normal.crossVectors(shaft,lateral);
      wristPose.setFromRotationMatrix(basis.makeBasis(shaft,lateral,normal))
        .multiply(rearHandRoll).multiply(undoSculptBend);
      forearmPose.copy(armR.quaternion).multiply(elbowR.quaternion).invert();
      gripR.quaternion.slerp(wristPose.premultiply(forearmPose), pose);
      armL.updateWorldMatrix(false, true);
      armR.updateWorldMatrix(false, true);
    }
  }
  update(0);
  return { root, update, muzzle, resetMotion(){
    simulate=dynamics(skirtMeshes);
    moving=running=legsYaw=turnLag=flutter=flutterVelocity=0;
    phase=.08;previousYaw=Math.PI;
  }};
}
