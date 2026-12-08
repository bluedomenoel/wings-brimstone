// node test/balance.js [games] [overrides {"1":{"m":{"hp":90}}}]  -> win rates per faction pair, per 3-player faction and per map slot
require('../js/sim.js'); require('../js/ai.js');
const W = globalThis.WB, N = +process.argv[2] || 12, ov = JSON.parse(process.argv[3] || '{}'); for (const f in ov) for (const k in ov[f]) Object.assign(W.UNITS[k][f], ov[f][k]);
const run = (F, map, s, lv) => { const g = new W.Game({ map, seed: s * 104729 + lv, F, ai: F.map(() => lv) }); while (g.S.win < 0 && g.S.tick < 24000) g.step(); return g.S.win; }, out = {};
for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const w = [0, 0, 0]; for (let s = 1; s <= N; s++) for (const lv of [1, 2]) { const sw = s % 2, F = sw ? [b, a] : [a, b], r = run(F, s % 4 < 2 ? 'small' : 'medium', s, lv); w[r < 0 ? 2 : F[r] === a ? 0 : 1]++; } out['HDW'[a] + 'HDW'[b]] = w.join('/'); }
const w3 = [0, 0, 0, 0], sl = [0, 0, 0]; for (let s = 1; s <= N; s++) { const F = [[0, 1, 2], [1, 2, 0], [2, 0, 1]][s % 3], r = run(F, 'small', s, 2); if (r < 0) w3[3]++; else { w3[F[r]]++; sl[r]++; } }
console.log(process.argv[3] || 'base', JSON.stringify(out), '3p heaven/hell/wilds/unfinished', w3.join('/'), 'slots', sl.join('/'));
