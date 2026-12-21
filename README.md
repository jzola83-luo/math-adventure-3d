# Math Adventure 3D

A private school project starting from a working copy of **Hollow Meridian**. This snapshot runs the original adventure. Maths quests, school accounts and teacher tools are planned work.

**[Start here](START_HERE.md)** · [School brief](education/Math%20Gaming.pdf) · [Blueprint](education/MATH_ADVENTURE_BLUEPRINT.md) · [Prompt library](prompts/) · [Game handover](documentation/PROJECT_HANDOVER.md)

## Run locally

Use Node.js 24 and npm. From this folder run

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5181). For two-player testing run `npm run rooms` and open http://127.0.0.1:8791 in two separate browser sessions. Vite alone supports solo play. The shipped models and audio are ready to use without Blender or Unreal.

Keep this repository private. Review asset permissions and suitability for pupils before distributing. Use fictional test records only. The original Cloudflare deployment is separate.
