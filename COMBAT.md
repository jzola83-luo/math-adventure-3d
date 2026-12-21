# Combat brief
Piper wins by making space, reading silhouettes and lining up long manual shots. Spend three independently returning charges in a burst or save one for a flanker. A short dash escapes a warning ring. A longer parasol leap trades attack time for safe repositioning. No target selection or automatic firing.

# Loop contract
Every few seconds, read the enemy windup, aim and release or move to safety. Central hits at range earn bonus damage. A bell restores health and advances the mission. Losing all health shows a retry tip and resets the expedition on request.

# Encounter plan
The south avenue introduces a heavy knight with a marked strike. The side streets mix flanking stalkers with ranged sentinels. Breaking sight lets Piper evade pursuit while enemies search. Three bells summon the Hollow King at the north gate. Below half health the King alternates wider volleys with delayed ground bursts. Defeat him and cross the gate. The map tracks offscreen threats.

# The Lost Districts
Explore a circuit from Cathedral Square through the Market, Gardens, Undercrypt and Heights. Unlock the next waypoint by crossing its gate, then revisit discovered places from the atlas. Existing bells and boss remain in the square. Collect each district's seal to open the cathedral treasury. Seek cover, jump low barriers, break supply containers and spend recovered marks on healing. Save discoveries at interactions and district arrivals. Retry starts at the district entrance with full health.

Each area uses the same local street bounds and a separate collision list. Only one district is rendered at a time. The market teaches doors and breakables, the gardens offer recovery, crypt braziers reveal a hidden chamber, and rooftop stairs lead to the clock. Gold marks objectives, mint marks routes and violet marks the crypt puzzle.

# The two guardians
Lucien Blackwood closes distance, chains three release attacks and uses Eclipse against a surrounding group. Seraphina Vale controls distance with manual casts and Soar. The Field Guide explains the main goal, the optional four seals, travel, healing and hero-specific controls. The main clock pauses while reading in play.

## Audio matrix
District exploration uses five distinct looping arrangements. Proximity to an alerted foe switches to Combat with a short hold. A living Hollow King overrides that cue. Each score change crossfades. Music gain is saved separately from the master mute. Jump, movement, attack, interaction and warning events use the existing synthesized effects and spatial panning where appropriate. Run score.py with NumPy and afconvert to regenerate the seven stereo masters.

## Rosecourt duels

Select **1v1 Duel**, create a private room, and share its code or invitation. Both players may pick the same hero. The first to two wins takes the match. On each new round the players switch sides and regain full health, charges and abilities. The clock runs for 90 seconds, followed by a 20-second closing ring. In sudden death a single hit wins, crossing the boundary loses, and a simultaneous exit or timeout replays the round. Pause and the guide stop the clock for both players. A disconnected player has 90 seconds to return. Rematches require both votes.

### Starting PvP balance

| Hero | HP | Speed relative to Seraphina | Damage |
| --- | ---: | ---: | --- |
| Lucien | 135 | 110% | 20, 24, 32 in sequence and 28 for Eclipse |
| Seraphina | 100 | 100% | 13 to 23, reaching maximum at 14 metres |
| Alistair | 120 | 90% | 26 direct, 6 per cluster, 9 per barrage burst and 10 for Blast Step |

Lucien has 3.15 metres of reach. Four pillars break sight lines and provide approaches to ranged opponents. Alistair's expedition armour bonus is disabled. These values are initial tuning choices. For balance reviews, record wins, time to first damage, duration and spawn side across all three non-mirror pairings. Swap heroes between players before comparing results.

### Implementation and checks

The Durable Object in coop/worker.js owns the room. The Duel class in coop/duel.js reuses the base movement checks, hero action timers and projectile scheduling. It owns round state, damage, cover checks and scoring. Clients animate and predict movement. The server runs at 20 Hz with 10 Hz snapshots and checks recent positions for melee reach. The shared arena footprint and PvP values live in duel/rules.js. Expedition saves and progression stay outside the duel.

Run node artifacts/duel-engine.mjs for deterministic round and damage checks. With Wrangler serving the latest build on 127.0.0.1 port 8791, run FULL=1 node artifacts/duel-test.mjs for a browser match with rematch and node artifacts/duel-mixed.mjs for touch and keyboard combat. Use node artifacts/party-arena.mjs and node artifacts/party.mjs to check expedition behaviour.

## Boss Fight and Boss Rush

### Design brief
A pair can practise a single guardian or risk five fights on one health pool per hero. Each player chooses a different hero. Manage distance, alternate drawing attacks and watch the partner indicator. The team earns a grade for clearing quickly and staying alive. No changes to solo progress, adventure seals or duel balance.

### Core loop
Aim and release, reposition through a visible wind-up and punish recovery. A nearby survivor can spend a shared revive with F or the touch prompt. A wipe ends the run. Return to the same match by mutual vote, or let the host change the challenge before the next vote. Results show credited damage (excluding overkill), revivals and fight time.

### Encounter plan
Start side by side facing the boss across an open circular floor. The opening camera shows the boss and its tell. Keep the arena edge lit with architecture outside the chase camera sweep. Each arena varies the fighting radius and backdrop. The phases at 65% and 30% add volleys, then a faster sequence. Rush visits Market, Gardens, Crypt, Heights and Cathedral. Each victory clears hazards and restores up to 20 HP to survivors. Downed heroes remain down until revived. Normal has unlimited revives, Nightmare three, Inferno one. Server advances at 20 Hz, snapshots at 10 Hz. Pausing or losing a connection freezes the whole timeline.
