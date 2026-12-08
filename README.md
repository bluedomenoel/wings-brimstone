# Wings & Brimstone

**Play now:** https://bluedomenoel.github.io/wings-brimstone/

Real-time strategy for 2 or 3 players: Heaven, Hell and Wilds. Heroes with skills and levels, level 2 main building, super troops, 200 population. Gather gold, wood and ore, build a base, destroy every enemy building. 3 map sizes, 3 computer levels, online with a room code (empty seats are played by the computer), touch and mouse controls.

- `js/sim.js` rules, units, buildings, maps (deterministic, no graphics). Unit and building stats are the tables at the top.
- `js/ai.js` computer opponent
- `js/art.js` all artwork, drawn in code
- `js/relay.js` fallback online route through public MQTT brokers, for networks that block direct connections. Replace with an own server before a public release.
- `js/main.js` screen, input, HUD, sound, online play (PeerJS, the host numbers the turns, all devices run the same simulation). Raise `VER` when rules change, so old and new versions cannot be matched.

Tests: `node test/headless.js` (AI vs AI, speed, determinism), `node test/balance.js 20` (win rates).
