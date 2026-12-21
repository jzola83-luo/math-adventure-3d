# The Hollow Meridian · online co-op

Choose a hero and select **Online co-op**. Create a room, then send the link or eight-character code to one friend. A link holder can take the free seat, so keep it private. Each participant needs their own tab. Public game access requires no sign-in.

The host plays the selected hero. The second player plays the other hero. The blue dot tracks the partner. Ring three bells, defeat the Hollow King and send either hero through the north gate. Both players can deal damage, claim shared treasure and heal. Near a downed friend, press F or tap Revive. Both must agree to change districts or retry after defeat or victory. Guide, map and pause stop both players.

Rooms are transient. Leaving ends the room. A dropped connection freezes the room for up to 90 seconds. Reload in the same tab to reuse the session token. Invitations expire after 10 minutes of waiting. Rooms last at most two hours from creation. Deploys or runtime restarts may end active rooms. No multiplayer state is written to solo saves.

## Run and test

Run from the ruin-city folder, with the workspace dependencies installed.

```sh
npx vite build --base=./
npx wrangler dev --ip 127.0.0.1 --port 8791
```

The Vite preview alone serves solo assets and cannot host party connections. For the browser tests, install Chrome. In a second terminal run the following from the same folder.

```sh
node artifacts/party-arena.mjs
node artifacts/party.mjs
node artifacts/party-wire.mjs
```

The arena check uses a deterministic simulation, including revival. The browser check connects two isolated Chrome contexts, verifies an invitation, movement, pause, rejoin and group travel. The wire check drives two scripted WebSocket clients through the encounter and checks room capacity, phase changes, damage agreement, victory and retry. Set URL to the deployed origin to smoke test a live room. Browser movement and travel checks depend on localhost diagnostics.

## Architecture

- The Worker routes same-origin WebSocket upgrades at /party/CODE to one SQLite-class Durable Object per code. No external database or per-frame storage writes. Keep the party-v1 migration when deploying.
- The room ticks at 20 Hz and sends snapshots at 10 Hz. Clients locally predict movement. The server checks bounds, travel distance and obstacles, decides hits and cooldowns, runs enemy AI and maintains the shared expedition. This is intended for cooperative friends, not competitive anti-cheat.
- Layout data comes from the rendered districts. Regenerate coop/layout.json with node artifacts/layout.mjs while Vite runs at localhost:4793 after changing district obstacles, item locations or wayfinders. Keep floor heights and bell locations in arena.js in sync.
- Activity consumes Cloudflare Workers and Durable Objects allowances. Watch request and duration usage in the Cloudflare dashboard before sharing widely.

## Co-op Boss Fight and Boss Rush

Select a hero on the main menu. Host a private Boss Fight to choose an opponent, or select Boss Rush for the fixed five-fight sequence. Pick a difficulty and share the invite. A guest can also select Join by code. Each arena opens with a shared countdown and hint. Move close and press F or tap Revive to bring a fallen teammate back with 55 HP. Surviving heroes recover up to 20 HP at the start of the next arena. Both players vote to replay. From Pause or Results, either player can select **Change heroes or boss**. Choose your hero or select the partner’s hero to propose a swap. Either player can change the mode, boss or difficulty. Edits clear both Ready votes. Both players must select Ready to start a fresh run with the same room code. Cancel changes returns both players to the paused run or results.

The room owns the clock, arena, difficulty, health, revival budget and team results. Combat time excludes introductions, victory sequences, disconnects and pauses. Damage excludes overkill. Grades use time per fight divided by the boss HP multiplier and combined falls. An S requires zero falls and at most 25 adjusted seconds per fight, an A at most one fall and 45 seconds, a B at most three falls, otherwise C.

Run node artifacts/room-edit.mjs and node artifacts/room-loss.mjs against Wrangler on port 8791 to check same-room changes, cancellation, reconnect and defeat. Run node artifacts/trial-engine.mjs for simulation checks, node artifacts/trial-browser.mjs for pairing, pause and reconnect, and node artifacts/rush-browser.mjs for a local scripted two-client run and a switch to a single Inferno match.
