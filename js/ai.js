// Computer opponent. Called every tick from the simulation, returns a list of ordinary player commands.
// Levels differ in how often it thinks, economy size and how early and large its attack waves are.
(function (root) {
'use strict';
const LV = [
  { every: 45, workers: 14, wave: 10, grow: 6, cap: 45, lv2: 0, skill: .15, first: 330, gap: 130, rax: 1, towers: 0, ups: 0 },
  { every: 20, workers: 28, wave: 16, grow: 10, cap: 85, lv2: 1, skill: .5, first: 240, gap: 80, rax: 3, towers: 1, ups: 1 },
  { every: 10, workers: 42, wave: 22, grow: 14, cap: 120, lv2: 1, skill: 1, first: 190, gap: 50, rax: 4, towers: 2, ups: 3 },
];
root.WBAI = function (G, p, lv) {
  const L = LV[lv] || LV[1], S = G.S, t = S.tick, f = S.F[p];
  if (t % 10 === p) {                                                  // hero skills are watched more closely than the rest
    const h = G.heroOf(p), K = root.WB.SKILLS; if (h && G.rand() < L.skill) { let near = 0, hurt = 0; G.near(h.x, h.y, 6, e => { const d = G.dist2(e, h.x, h.y); if (e.hp > 0 && e.o !== p && d < 20) near++; if (e.o === p && d < 36 && e.hp < e.mx * .65) hurt++; }); const c = []; if (h.lv >= root.WB.SK2 && near >= 4 && (h.s1 || 0) <= t) c.push({ c: 'cast', i: 1 }); if ((h.s0 || 0) <= t && (K[f][0].id === 'heal' ? hurt >= 3 : near >= 3)) c.push({ c: 'cast', i: 0 }); if (c.length) return c; }
  } if ((t + p * 3) % L.every) return [];
  const { UNITS, BLD, isU, isB, isMine, st, szOf, rectDist, upCost, UPMAX } = root.WB, out = [], P = S.P[p], M = P.ai;
  const mine = S.E.filter(e => e.o === p && e.hp > 0), foe = S.E.filter(e => e.o >= 0 && e.o !== p && e.hp > 0);
  const B = mine.filter(isB), W = mine.filter(e => e.k === 'w'), A = mine.filter(e => isU(e) && e.k !== 'w');
  const of = k => B.filter(b => b.k === k), done = k => of(k).filter(b => !b.con), hq = done('hq')[0] || B[0]; if (!hq) return [];
  const pop = G.pop(p), plan = k => of(k).length + W.filter(w => w.ord === 'place' && w.bk === k && w.lead).length;
  const r = P.r.slice(), afford = c => r[0] >= c[0] && r[1] >= c[1] && r[2] >= c[2], spend = c => { for (let i = 0; i < 3; i++) r[i] -= c[i]; };
  const mid = e => isU(e) ? [e.x, e.y] : [e.x + szOf(e) / 2, e.y + szOf(e) / 2], d2 = (a, x, y) => { const q = mid(a); return (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); };

  // find room for a building: ring search around a point, keeping a walkable gap
  const spot = (k, cx, cy, from, R) => {
    const s = BLD[k].sz, off = G.ri(0, 7);
    for (let q = from; q <= R; q++) for (let i = 0; i < q * 8; i++) {
      const j = (i + off) % (q * 8), side = Math.floor(j / (q * 2)), o = j % (q * 2) - q;
      const x = Math.floor(cx + (side === 0 ? o : side === 1 ? q : side === 2 ? -o : -q)) - (s >> 1), y = Math.floor(cy + (side === 0 ? -q : side === 1 ? o : side === 2 ? q : -o)) - (s >> 1);
      if (!G.canPlace(k, x, y)) continue; let ok = true;
      for (let b = y - 1; b <= y + s && ok; b++) for (let a = x - 1; a <= x + s; a++) if (G.occ[b * G.n + a]) { ok = false; break; }
      if (ok) return [x, y];
    }
    return null;
  };
  let used = null;
  const build = (k, cx, cy, from, R) => {
    if (!afford(BLD[k].cost) || (BLD[k].req && !G.has(p, BLD[k].req))) return false;
    const at = spot(k, cx, cy, from, R); if (!at) return false;
    let w = null, bd = 1e9; for (const u of W) if (u.ord !== 'place' && u.ord !== 'build' && u !== used) { const d = d2(u, at[0], at[1]) + (u.car ? 30 : 0); if (d < bd) { bd = d; w = u; } }
    if (!w) return false; used = w; spend(BLD[k].cost); out.push({ c: 'build', u: [w.id], k, x: at[0], y: at[1] }); return true;
  };
  const [hx, hy] = mid(hq), drops = B.filter(b => BLD[b.k].drop), dropD = e => { let m = 1e9; for (const b of drops) m = Math.min(m, rectDist(...mid(e), b.x, b.y, szOf(b), szOf(b))); return m; };

  // keep building sites manned
  for (const b of B) if (b.con && !W.some(w => w.tid === b.id)) { const w = W.filter(w => w.ord === 'gather' || w.ord === 'idle').sort((a, c) => d2(a, b.x, b.y) - d2(c, b.x, b.y) || a.id - c.id)[0]; if (w) out.push({ c: 'fix', u: [w.id], t: b.id }); }

  // worker jobs: gold / wood / ore split depends on how far the base has come
  const stage = done('barracks').length ? 1 : 0, want = stage ? [.48, .36, .16] : [.58, .42, 0], have = [0, 0, 0];
  for (const w of W) if (w.ord === 'gather') have[w.res]++;
  const near = k => { let b = null, bd = 1e9; for (const e of S.E) if (e.k === k) { const d = Math.max(0, dropD(e) - 4) * 3 + Math.sqrt(d2(e, hx, hy)); if (d < bd) { bd = d; b = e; } } return b; };
  const gm = near('gold'), om = near('ore'), send = (w, i) => { if (i === 1) { const c = G.nearTree(hx, hy, 60); if (c >= 0) out.push({ c: 'gather', u: [w.id], i: c }); } else { const m = i ? om : gm; if (m) out.push({ c: 'gather', u: [w.id], t: m.id }); } have[i]++; };
  const need = () => { let b = 0, bs = -1e9; for (let i = 0; i < 3; i++) { if ((i === 0 && !gm) || (i === 2 && !om)) continue; const s = want[i] * W.length - have[i]; if (s > bs) { bs = s; b = i; } } return b; };
  for (const w of W) if (w.ord === 'idle' && w !== used) send(w, need());
  for (let i = 0; i < 3; i++) if (have[i] > want[i] * W.length + 1.6) { const w = W.find(w => w.ord === 'gather' && w.res === i && !w.car && w !== used); if (w) { have[i]--; send(w, need()); } break; }

  // buildings
  let saving = false; const tryB = (k, n, cx, cy, from, R) => { if (plan(k) >= n) return false; if (BLD[k].req && !G.has(p, BLD[k].req)) return false; if (!build(k, cx, cy, from, R)) saving = true; return true; };
  const ux = G.n / 2 - hx, uy = G.n / 2 - hy, ul = Math.sqrt(ux * ux + uy * uy) || 1, toFoe = [ux / ul * 7, uy / ul * 7];
  if (!of('hq').length) tryB('hq', 1, hx, hy, 2, 14);
  else if (pop.cap < 200 && pop.cap - pop.use < 4 + done('barracks').length * 3 + done('sanctum').length * 4 && plan('house') - done('house').length < (pop.use > 50 ? 2 : 1)) tryB('house', 99, hx, hy, 4, 20);
  else if (W.length >= 8 && tryB('barracks', 1, hx + toFoe[0], hy + toFoe[1], 1, 12)) ;
  else if (gm && dropD(gm) > 6 && plan('store') === done('store').length) { const q = mid(gm); tryB('store', 99, q[0], q[1], 3, 7); }
  else if (W.length >= 12 && A.length >= 4 && tryB('forge', 1, hx, hy, 4, 14)) ;
  else if (A.length >= 5 && tryB('sanctum', 1, hx, hy, 4, 15)) ;
  else if (A.length >= 6 && tryB('barracks', L.rax, hx + toFoe[0], hy + toFoe[1], 1, 13)) ;
  else if (A.length >= 8 && tryB('tower', L.towers, hx + toFoe[0] * 1.3, hy + toFoe[1] * 1.3, 0, 8)) ;

  // training
  const train = (b, k, c) => { if (b.q.length < 2 && afford(c)) { spend(c); out.push({ c: 'train', b: b.id, k }); return true; } return false; };
  for (const b of done('hq')) {
    if (A.length >= 3 || P.hero.st === 2) { const j = G.job(b, 'h'); if (!j.no) train(b, 'h', j.cost); }
    if (L.lv2 && A.length >= 8 && done('sanctum').length) { const j = G.job(b, 'lv2'); if (!j.no) { if (!train(b, 'lv2', j.cost)) saving = true; } }
    if (W.length < L.workers) train(b, 'w', UNITS.w[f].cost); else if (b.lv > 1 && b.q.length < 1) train(b, 'x', UNITS.x[f].cost);
  }
  if (!saving || A.length < 6) {
    const air = foe.filter(e => e.k === 'e').length, cnt = k => A.filter(a => a.k === k).length;
    for (const b of done('sanctum')) train(b, cnt('s') < 1 + cnt('e') ? 's' : 'e', UNITS[cnt('s') < 1 + cnt('e') ? 's' : 'e'][f].cost);
    for (const b of done('barracks')) { const k = cnt('r') < cnt('m') * .8 + air * 4 ? 'r' : 'm'; train(b, k, UNITS[k][f].cost) || train(b, 'm', UNITS.m[f].cost); }
    for (const b of done('forge')) for (const k of ['a', 'd']) if (P.up[k] < Math.min(UPMAX, L.ups) && !b.q.length && !G.job(b, k).no) { if (train(b, k, upCost(P.up[k]))) break; }
  }

  // army: defend home first, otherwise gather at the rally point and attack in waves
  const rx = hx + toFoe[0] * 1.5, ry = hy + toFoe[1] * 1.5, sup = A.reduce((s, a) => s + st(a).sup, 0);
  let threat = null, td = 169; for (const e of foe) if (isU(e)) for (const b of B) { const d = d2(e, ...mid(b)) + (e.k === 'w' ? 60 : 0); if (d < td) { td = d; threat = e; } }
  const free = A.filter(a => a.ord === 'idle' && !a.tg);
  if (threat) { const d = A.filter(a => !a.tg && (a.ord === 'idle' || d2(a, hx, hy) < 500)); if (d.length) out.push({ c: 'move', a: 1, u: d.map(a => a.id), x: threat.x, y: threat.y }); }
  else if (M.out) {                                                    // wave under way: keep pressing until it is spent
    const w = A.filter(a => a.id <= M.out); if (w.reduce((s, a) => s + st(a).sup, 0) < M.size * .25) { M.out = 0; if (w.length) out.push({ c: 'move', u: w.map(a => a.id), x: rx, y: ry }); }
    else { const f = w.filter(a => a.ord === 'idle' && !a.tg); if (f.length) { let b = null, bd = 1e9; for (const e of foe) { const d = d2(e, f[0].x, f[0].y) + (isB(e) ? 0 : 400); if (d < bd) { bd = d; b = e; } } if (b) { const q = mid(b); out.push({ c: 'move', a: 1, u: f.map(a => a.id), x: q[0], y: q[1] }); } } }
  } else if (t > L.first * 10 && t - M.last > L.gap * 10 && sup >= Math.min(L.cap, L.wave + M.wave * L.grow)) {
    const alive = S.P.map((q, i) => i).filter(i => i !== p && !S.P[i].out), prey = alive[G.ri(0, alive.length - 1)]; let b = null, bd = 1e9; for (const e of foe) if (isB(e) && e.o === prey) { const d = d2(e, hx, hy); if (d < bd) { bd = d; b = e; } }
    if (b) { const q = mid(b); out.push({ c: 'move', a: 1, u: A.map(a => a.id), x: q[0], y: q[1] }); M.out = S.nid; M.size = sup; M.last = t; M.wave++; }
  } else { const s = free.filter(a => d2(a, rx, ry) > 90); if (s.length) out.push({ c: 'move', a: 1, u: s.map(a => a.id), x: rx, y: ry }); }
  return out;
};
})(typeof window !== 'undefined' ? window : globalThis);
