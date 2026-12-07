// node test/headless.js  -> plays AI vs AI without graphics: balance, match length, speed, determinism, map sanity
require('../js/sim.js'); require('../js/ai.js');
const { Game, MAPS, isU, isB, TPS } = globalThis.WB;
const N = +process.argv[2] || 4, lv = process.argv[3] ? process.argv[3].split(',').map(Number) : [2, 2];
for (const map of Object.keys(MAPS)) {
  const wins = [0, 0, 0], len = []; let worst = 0, total = 0, ticks = 0;
  for (let s = 1; s <= N; s++) {
    const g = new Game({ map, seed: s * 7919, ai: lv }), max = 45 * 60 * TPS, marks = [];
    while (g.S.win < 0 && g.S.tick < max) {
      const t = process.hrtime.bigint(); g.step(); const d = Number(process.hrtime.bigint() - t) / 1e6; total += d; ticks++; if (d > worst) worst = d;
      for (const e of g.S.E) if (!Number.isFinite(e.x + e.y + e.hp)) throw new Error('NaN in ' + JSON.stringify(e));
      if (g.S.tick % 1800 === 0) marks.push([0, 1].map(p => g.S.E.filter(e => e.o === p && e.k === 'w').length + 'w' + g.S.E.filter(e => e.o === p && isU(e) && e.k !== 'w').length + 'a' + g.S.E.filter(e => e.o === p && isB(e)).length + 'b').join(' v '));
    }
    wins[g.S.win < 0 ? 2 : g.S.win]++; len.push((g.S.tick / TPS / 60).toFixed(1));
    if (s === 1) console.log('  ' + map + ' timeline (3 min): ' + marks.slice(0, 8).join(' | '));
  }
  console.log(`${map}: heaven ${wins[0]} hell ${wins[1]} unfinished ${wins[2]}  minutes ${len.join(' ')}  avg ${(total / ticks).toFixed(2)}ms worst ${worst.toFixed(0)}ms/tick`);
}
// determinism + re-sync: a copy restored from JSON half way must stay identical
const a = new Game({ map: 'medium', seed: 42, ai: [1, 2] }), b = new Game({ map: 'medium', seed: 42, ai: [1, 2] }); let c = null, bad = 0;
for (let i = 0; i < 6000; i++) { a.step(); b.step(); if (i === 2500) c = Game.load(a.serialize()); else if (c) c.step(); if (a.hash() !== b.hash() || (c && i > 2500 && a.hash() !== c.hash())) { bad = i; break; } }
console.log(bad ? 'DESYNC at tick ' + bad : 'deterministic: OK (incl. restored copy), state size ' + (a.serialize().length / 1024 | 0) + ' KB');
