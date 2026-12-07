// node test/balance.js [games] [mirror|real] [json overrides for hell, e.g. {"m":{"hp":95}}]
require('../js/sim.js'); require('../js/ai.js');
const W = globalThis.WB, N = +process.argv[2] || 20, mode = process.argv[3] || 'real', ov = JSON.parse(process.argv[4] || '{}');
if (mode === 'mirror') for (const k in W.UNITS) W.UNITS[k][1] = W.UNITS[k][0];
for (const k in ov) Object.assign(W.UNITS[k][1], ov[k]);
const r = {};
for (const map of ['small', 'medium']) for (const lv of [1, 2]) { const w = [0, 0, 0]; let m = 0;
  for (let s = 1; s <= N; s++) { const g = new W.Game({ map, seed: s * 104729 + lv, ai: [lv, lv] }); while (g.S.win < 0 && g.S.tick < 24000) g.step(); w[g.S.win < 0 ? 2 : g.S.win]++; m += g.S.tick / 600; }
  r[map + lv] = w.join('/') + ' ' + (m / N).toFixed(0) + 'm'; }
console.log(mode, JSON.stringify(ov), JSON.stringify(r));
