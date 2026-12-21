# Character portraits

Run from ruin-city with Blender installed in /Applications.

- `sh sculpt/make.sh lucien` regenerates Lucien.blend and ../hero/lucien.glb.
- `sh sculpt/make.sh` regenerates Seraphina.blend and ../hero/seraphina.glb.

These commands overwrite the respective generated files. Save manual edits separately. The portrait textures are packed into the Blender files. Both heads are modelled in millimetres relative to the neck pivot and exported in metres. The game applies Lucien's scale on attachment. The irises are projected onto curved surfaces with a separate gloss material. They have no independent gaze rig.

Lucien's Blink, Focus, Smirk and Sweep keys are driven in hero/lucien.js. Seraphina's Blink, Focus, Smile and Trail keys are driven in hero/vale-expression.js. The body archive is compacted by hero/prepare-vale.py and retains the neck. Neither head depends on the other character's geometry.

With Vite on localhost port 4793, run `node artifacts/blackwood-turn.mjs` and `node artifacts/lucien-blink.mjs` for the standalone mesh. For in-game portraits use `URL=http://localhost:4793/ node artifacts/blackwood.mjs`.

## Independent heroine heads

Run `sh sculpt/make.sh` for Seraphina A, `sh sculpt/make.sh evangeline` for Evangeline A, and `sh sculpt/make.sh frost` for the Frost Duchess C. Keep the 1536 × 1024 concept sheets under `concepts/faces/` with their original panel layout. The facial UV landmarks in build.py use those bitmap coordinates. Each head exports a separate editable Blender file and GLB. A front projection gives the best match from the front and three-quarter views. Extreme profiles have less texture detail.

To refresh selection portraits with the game running on local port 5181, run `PORTRAITS=1 SIDE=1 node artifacts/faces.mjs`. Check all three for open eyes before building.
