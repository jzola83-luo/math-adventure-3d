import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// One filtered probe gives the silver buckle, glazed eyes and satin distinct
// reflections. The city keeps its own lighting and ambient color.
export function lightFigure(renderer, root) {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const probe = generator.fromScene(room, .035, .1, 100, {size:64});
  room.dispose();
  generator.dispose();
  root.traverse(node => {
    if (!node.isMesh || !node.material.isMeshStandardMaterial) return;
    const m = node.material;
    m.envMap = probe.texture;
    m.envMapIntensity = m.metalness > .4 ? .8 : .16;
  });
  root.addEventListener('dispose', () => probe.dispose());
}
