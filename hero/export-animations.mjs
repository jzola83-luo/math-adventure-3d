// Run with Node 24+ from this workspace, with its installed three dependency.
import { readFile, writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { SHOT } from './shot-timing.js';
import { createHero } from './hero.js';
import { WALK_SPEED, SPRINT_SPEED, WALK_STRIDE, RUN_STRIDE } from './locomotion.js';

const source = new URL('./piper.glb', import.meta.url);
const destination = new URL('./piper-animated.glb', import.meta.url);
const glb = await readFile(source);
const nativeFetch = globalThis.fetch;
globalThis.fetch = (request, ...args) => {
  if ((request.url ?? String(request)) !== source.href) return nativeFetch(request, ...args);
  return Promise.resolve(new Response(glb, {headers: {'Content-Length': String(glb.length)}}));
};
globalThis.ProgressEvent ??= class extends Event {
  constructor(type, fields) { super(type); Object.assign(this, fields); }
};
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

const base = await createHero();
function channels(hero) {
  hero.root.name = 'Piper';
  hero.root.children[0].name = 'CharacterMotion';
  const list = [];
  let shapeIndex = 0;
  hero.root.traverse(node => {
    if (node.isBone || node.name === 'CharacterMotion' || node.name.endsWith('Pivot')) {
      list.push({node, field: 'position', type: THREE.VectorKeyframeTrack});
      list.push({node, field: 'quaternion', type: THREE.QuaternionKeyframeTrack});
    }
    if (node.morphTargetInfluences?.length) {
      const shape = Object.keys(node.morphTargetDictionary ?? {})[0];
      node.name = shape + 'Mesh' + (++shapeIndex);
      list.push({node, field: 'morphTargetInfluences', type: THREE.NumberKeyframeTrack});
    }
  });
  return list;
}
channels(base);
const clips = [];
for (const [name, duration, speed] of [
  ['Idle', 2*Math.PI, 0],
  ['Walk', WALK_STRIDE / WALK_SPEED, WALK_SPEED],
  ['Run', RUN_STRIDE / SPRINT_SPEED, SPRINT_SPEED],
  ['Parasol Fire', SHOT.raise + SHOT.cooldown, 0],
]) {
  const hero = await createHero();
  const properties = channels(hero);
  const frames = Math.ceil(duration*60);
  const dt = duration / frames;
  // Establish a steady-state stride over complete cycles before recording.
  if (speed) for (let f=0; f<frames*5; f++) hero.update(dt,{speed, time:0});
  if (name === 'Idle') for (let f=0; f<frames; f++) hero.update(dt,{time:f*dt});
  const times = [];
  const samples = properties.map(() => []);
  for (let f=0; f<=frames; f++) {
    const t=f*dt;
    const shooting = name === 'Parasol Fire';
    const afterShot = t - SHOT.raise;
    const aim = shooting ? THREE.MathUtils.clamp(Math.min(t / SHOT.raise, 1 - (afterShot - SHOT.hold) / SHOT.lower), 0, 1) : 0;
    const fire = shooting && afterShot >= 0 ? Math.max(0, 1 - afterShot / SHOT.kick) : 0;
    hero.update(f === 0 ? 0 : dt, {speed, aim, fire, time: name === 'Idle' ? t : 0});
    times.push(t);
    properties.forEach(({node,field},i) => {
      const value = node[field];
      samples[i].push(...(Array.isArray(value) ? value : value.toArray()));
    });
  }
  const tracks = properties.map(({node,field,type},i) =>
    new type(node.name+'.'+field,times,samples[i]).optimize());
  clips.push(new THREE.AnimationClip(name,duration,tracks));
}
const output = await new GLTFExporter().parseAsync(base.root,{binary:true,animations:clips,trs:true});
await writeFile(destination,new Uint8Array(output));
console.log('Wrote', destination.pathname, output.byteLength, 'bytes');
