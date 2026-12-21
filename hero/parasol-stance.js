import * as THREE from 'three';

// Solve a shoulder and elbow in torso space. The elbow pole keeps a visible
// bend throughout the lift, including when the character turns while running.
export function armSolver(shoulder, elbow, endOffset, pole) {
  const upper = elbow.position.clone();
  const lower = endOffset.clone();
  const a = upper.length(), b = lower.length();
  upper.normalize();
  lower.normalize();
  const axis = new THREE.Vector3(), bend = new THREE.Vector3(), segment = new THREE.Vector3(), direction = new THREE.Vector3();
  const qUpper = new THREE.Quaternion(), qLower = new THREE.Quaternion();
  return (target, weight) => {
    axis.subVectors(target, shoulder.position);
    const distance = THREE.MathUtils.clamp(axis.length(), Math.abs(a-b) + .00001, a+b - .00001);
    axis.normalize();
    const along = (a*a - b*b + distance*distance) / (2*distance);
    bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
    segment.copy(axis).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a*a - along*along)));
    qUpper.setFromUnitVectors(upper, direction.copy(segment).normalize());
    segment.negate().addScaledVector(axis, distance).normalize();
    qLower.copy(qUpper).invert();
    segment.applyQuaternion(qLower);
    qLower.setFromUnitVectors(lower, segment);
    shoulder.quaternion.slerp(qUpper, weight);
    elbow.quaternion.slerp(qLower, weight);
  };
}

// Curl the four fingers around the shaft when the support hand closes. Keep
// the palm and thumb volume, and preserve the relaxed hand on the walk cycle.
export function supportGlove(arm) {
  const gloves = [];
  arm.traverse(mesh => {
    if (!mesh.isSkinnedMesh || !['Rose ribbon and gloves','Vale | fingertips'].includes(mesh.material.name)) return;
    const g = mesh.geometry, p = g.attributes.position;
    const fingers = Array.from({length:4},()=>new Float32Array(p.count*3));
    const radius = .015;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - .163, y = p.getY(i) + 1.30, z = p.getZ(i);
      if (x > -.255 || y >= .884) continue;
      // Finger centers are spaced 10 mm apart in the authored glove.
      const finger = THREE.MathUtils.clamp(Math.round((-x-.267)/.010),0,3);
      const offsets = fingers[finger];
      const length = .884 - y;
      const angle = Math.min(Math.PI * 1.12, length / radius);
      const depth = z - .070;
      offsets[3*i+1] = length - (radius-depth) * Math.sin(angle);
      offsets[3*i+2] = (radius-depth) * (1-Math.cos(angle));
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = fingers.map(data=>new THREE.BufferAttribute(data,3));
    mesh.updateMorphTargets();
    mesh.morphTargetDictionary = {Index:0,Middle:1,Ring:2,Little:3};
    gloves.push(mesh);
  });
  return gloves;
}
