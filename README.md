# Wings & Brimstone

**Play now:** https://bluedomenoel.github.io/wings-brimstone/

Real-time strategy, Heaven vs Hell. Gather gold, wood and ore, build a base, destroy every enemy building. 3 map sizes, 3 computer levels, online 1v1 with a room code, touch and mouse controls.

- `js/sim.js` rules, units, buildings, maps (deterministic, no graphics). Unit and building stats are the tables at the top.
- `js/ai.js` computer opponent
- `js/art.js` all artwork, drawn in code
- `js/main.js` screen, input, HUD, sound, online play (PeerJS, lockstep: devices exchange commands only). Raise `VER` when rules change, so old and new versions cannot be matched.

Tests: `node test/headless.js` (AI vs AI, speed, determinism), `node test/balance.js 20` (win rates).
