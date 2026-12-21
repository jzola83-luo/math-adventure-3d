# Hollow Meridian handover

## What exists

The project evolved from a single ranged hero into a ten-character Three.js adventure with district exploration, online pairs, boss challenges, a boss rush and duels. Manual aiming, attack recovery, distinct faces and costumes, boss telegraphs, layered music and hero-specific cues were added over time. Keep keyboard remapping, touch controls, the guide, pause and restart accessible when introducing school UI.

## Code map

| Area | Start here | Check after changes |
| --- | --- | --- |
| Boot, input and presentation | index.html, main.js, style.css, controls.js, manual-fire.js | Solo startup, held aim, remapping and touch targets |
| Exploration | expedition.js, district.js, world.js, city-detail.js, encounters.js | Objectives, collisions, saved progress and reset |
| Models and actions | hero/, sculpt/, COMBAT.md | Pose, timing, hit windows and cooldowns |
| Opponents and cues | boss-model.js, boss-effects.js, combat-effects.js, music.js, sound/, public/ | Readable cues without audio |
| Network | coop/session.js, coop/worker.js, coop/arena.js, coop/trial.js, coop/duel.js | Two clients, reconnect, both ready, same-room changes |
| Tests | artifacts/ | npm test runs the eight engine and rules suites. Browser scripts have separate port and browser assumptions. |

The five district and boss pairings are Cathedral Square / Hollow King, Whispering Market / Plague Merchant, Moonveil Gardens / Thorn Queen, Undercrypt / Bone Collector and Raven Heights / Chronomancer.

The Worker uses Durable Objects for rooms. A join code or seat token identifies a session only. School identity needs separate authorization. Keep school saves isolated from the legacy local storage key meridian.expedition.v1. Use a separate deployment and data store for any approved school pilot.

## Art and maintenance

The runtime uses exported GLBs and procedural parts. The sculpt folder includes six editable Blender portraits. Concepts are visual development references. Some historical authoring scripts expect external source files or local artist tools. Use the supplied exports for the game build. The Unreal scripts cover an exported prop. The browser runs Three.js.

Baseline limitations include large initial assets, browser-specific WebGL performance and historical test scripts. Profile a school device before choosing quality defaults. Review combat, horror imagery and any legacy character references with school staff. Preserve a working build while adapting content.
