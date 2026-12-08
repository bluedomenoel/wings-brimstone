// node test/headless.js [games] [levels]  -> AI vs AI without graphics: length, speed, determinism
require('../js/sim.js'); require('../js/ai.js');
const { Game, MAPS, isU, isB, TPS } = globalThis.WB, N = +process.argv[2] || 3, lv = (process.argv[3] || '2,2,2').split(',').map(Number);
for (const F of [[0, 1], [0, 1, 2]]) for (const map of Object.keys(MAPS)) {
  const wins = [0, 0, 0, 0], len = []; let worst = 0, total = 0, ticks = 0, most = 0, marks = [], lvl = [];
  for (let s = 1; s <= N; s++) {
    const g = new Game({ map, seed: s * 7919, F, ai: lv.slice(0, F.length) });
    while (g.S.win < 0 && g.S.tick < 27000) {
      const t = process.hrtime.bigint(); g.step(); const d = Number(process.hrtime.bigint() - t) / 1e6; total += d; ticks++; worst = Math.max(worst, d); most = Math.max(most, g.S.E.length);
      if (g.S.tick % 100 === 0) for (const e of g.S.E) if (!Number.isFinite(e.x + e.y + e.hp)) throw new Error('NaN ' + JSON.stringify(e));
      if (s === 1 && g.S.tick % 1800 === 0) marks.push(F.map((f, p) => g.S.E.filter(e => e.o === p && e.k === 'w').length + 'w' + g.S.E.filter(e => e.o === p && isU(e) && e.k !== 'w').length + 'a' + (g.S.E.some(e => e.o === p && e.k === 'x') ? 'X' : '')).join(' '));
    }
    wins[g.S.win < 0 ? 3 : g.S.win]++; len.push((g.S.tick / TPS / 60).toFixed(0)); lvl.push(Math.max(...g.S.P.map(p => p.hero.lv)));
  }
  console.log(`${F.length}p ${map}: wins ${wins.slice(0, F.length)} unfinished ${wins[3]}  min ${len}  avg ${(total / ticks).toFixed(2)}ms worst ${worst.toFixed(0)}ms  most entities ${most}  hero lv ${lvl}\n   ${marks.slice(0, 7).join(' | ')}`);
}
const o = { map: 'medium', seed: 42, F: [2, 0, 1], ai: [1, 2, 2] }, a = new Game(o), b = new Game(o); let c = null, bad = 0;
for (let i = 0; i < 7000; i++) { a.step(); b.step(); if (i === 2500) c = Game.load(a.serialize()); else if (c) c.step(); if (a.hash() !== b.hash() || (c && i > 2500 && a.hash() !== c.hash())) { bad = i; break; } }
console.log(bad ? 'DESYNC at tick ' + bad : 'deterministic: OK (incl. restored copy), state ' + (a.serialize().length / 1024 | 0) + ' KB');
