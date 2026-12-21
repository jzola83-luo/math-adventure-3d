# The Hollow Meridian — audio map

| Group | Events | Material | Playback |
| --- | --- | --- | --- |
| Effects | Seven hero attacks and skills | Crystalline burst, heavy steel, orb throw and detonation, twin blades, mechanical pulse, ice shards and a pressurised hiss | One shot on release or cast, three takes of frequent attacks, camera-relative for the other hero |
| Effects | Hero falls | Seven descending motifs with cloth, metal, gear or ice accents | Three takes per hero, local or spatial, once at zero HP |
| Effects | Five ordinary enemy types | Distinct warning, attack and defeat sounds | Three takes per action, distance and pan follow the encounter |
| Effects | Five bosses | Individual wind-ups, two releases per guardian, phase accent | One cue per attack, independent of projectile count |
| Effects | Movement and combat feedback | Footfalls, land, dash, reload, hit, critical, down, revive, heartbeat | Distance falloff, variation and retrigger limits |
| Environment | Five districts and arena beds | Stereo wind, distant storm, building debris, market, garden, crypt and clock details | Filtered looping beds with intermittent directional accents |
| Music | Five boss themes and existing districts | Stereo cyclic compositions with synchronized percussion and a final acceleration | Crossfade when the encounter changes, hold phase continuity |

## Rendering and playback

Run `python3 sound/foley.py` and `python3 sound/score.py` from ruin-city with NumPy and macOS afconvert, then build with Vite. These are original offline synthesizers. There are no external voice, music or sample-service requests. The existing exploration loops still use the top-level score.py.

- public/score/foley.m4a is a mono 32 kHz AAC bank at 96 kbps. sound/cues.json holds each one-shot's offset and duration in seconds. The bank begins at 0.1 seconds plus decoder priming. An alignment pulse before the first playable frame measures the delay.
- public/score/*-battle.m4a carries two stereo 32 kHz AAC loops per boss at 144 kbps. Each theme starts at 0.25 seconds plus priming. Its 4-bar percussion loop starts 0.2 seconds after the end of the main loop. sound/loops.json lists both lengths in seconds. These source files have sync markers and unplayed handles. Listen in the game.
- Both loops start on the same audio clock. Phase II brings in the second layer. Phase III increases its level and raises both playback rates by 8.5%. Escape, pause, the in-game guide and the map silence the mix. The Guide retains three volume settings in local storage.
- Combat wind-ups and releases come from coop/ai.js and coop/bosses.js. Solo plays them directly. Online rooms send the cue and point once per attack, including repeats. Hero attacks use immediate local input and the network attack event for the other player. Stereo pan is relative to camera yaw, with distance falloff. The mixer limits overlapping voices and ducks music under large effects. A short synthesized tone covers a missing or pending effect bank.

| Score | Main cycle | Pulse and instrumentation |
| --- | --- | --- |
| Merchant | 32.4 s | 133.3 BPM, waltz, reed, bowed bass, metal |
| Queen | 30.72 s | 6/8 at 62.5 dotted beats per minute, soprano formants, strings, arpeggios |
| Collector | 42.666 s | 90 BPM, organ, chant, tolling bells |
| Oracle | 30.72 s | 125 BPM, keys, reversed swells, alternating ticks |
| King | 27.2 s | 141.2 BPM, horn, low vocals, war drums |

For regression testing with the local Worker on port 8791 use `node artifacts/audio-heroes.mjs` and `node artifacts/rush-browser.mjs`. The first captures the game output to temporary PCM files at the Web Audio context rate. The second tests the five synchronized score pairs with two scripted clients.
