// Wings & Brimstone: game simulation.
// Fully deterministic (only + - * / sqrt and an integer RNG), because online play is lockstep:
// both devices run this same code and only exchange commands. No DOM, no Math.random, no sin/cos here.
(function (root) {
'use strict';
const TPS = 10;                                   // simulation ticks per second
const MAPS = {
  small:  { name: 'Small',  n: 48, exp: 1, note: 'Quick clash' },
  medium: { name: 'Medium', n: 72, exp: 2, note: 'Room to expand' },
  large:  { name: 'Large',  n: 96, exp: 4, note: 'A long war' },
};
const RES = ['g', 'w', 'o'];                      // gold, wood, ore
const MAXPOP = 100;

// Unit stats as [heaven, hell]. t = build ticks, cd = ticks between attacks, spd = tiles per tick
const UNITS = {
  w: [
    { name: 'Seraphim', sup: 1, cost: [50, 0, 0], t: 120, hp: 45, dmg: 4, rng: 0.5, cd: 12, spd: 0.23, arm: 0, sight: 7, rad: 0.32, from: 'hq', desc: 'Worker. Gathers, builds and repairs.' },
    { name: 'Beelzebul', sup: 1, cost: [50, 0, 0], t: 120, hp: 45, dmg: 4, rng: 0.5, cd: 12, spd: 0.23, arm: 0, sight: 7, rad: 0.32, from: 'hq', desc: 'Worker. Gathers, builds and repairs.' }],
  m: [
    { name: 'Power', sup: 2, cost: [85, 0, 0], t: 150, hp: 105, dmg: 10, rng: 0.5, cd: 11, spd: 0.24, arm: 2, sight: 8, rad: 0.38, from: 'barracks', desc: 'Shield-bearing front line. Cannot hit flyers.' },
    { name: 'Hellhound', sup: 2, cost: [75, 0, 0], t: 130, hp: 87, dmg: 9, rng: 0.5, cd: 8, spd: 0.31, arm: 0, sight: 8, rad: 0.38, from: 'barracks', desc: 'Fast, savage bite. Cannot hit flyers.' }],
  r: [
    { name: 'Cherub', sup: 2, cost: [60, 40, 0], t: 150, hp: 52, dmg: 9, rng: 5.2, cd: 14, spd: 0.24, arm: 0, sight: 9, rad: 0.32, air: 1, from: 'barracks', desc: 'Archer of light. Hits ground and air.' },
    { name: 'Imp', sup: 2, cost: [55, 40, 0], t: 140, hp: 50, dmg: 8, rng: 4.6, cd: 12, spd: 0.26, arm: 0, sight: 9, rad: 0.32, air: 1, from: 'barracks', desc: 'Hurls fireballs at ground and air.' }],
  s: [
    { name: 'Throne', sup: 4, cost: [120, 60, 90], t: 260, hp: 170, dmg: 30, rng: 6.8, cd: 34, spd: 0.17, arm: 1, sight: 9, rad: 0.5, splash: 1.1, siege: 2.2, from: 'sanctum', desc: 'Burning wheel of eyes. Long-range siege, splash damage. Ground only.' },
    { name: 'Behemoth', sup: 4, cost: [130, 50, 90], t: 270, hp: 360, dmg: 34, rng: 0.8, cd: 24, spd: 0.2, arm: 3, sight: 8, rad: 0.6, splash: 1.3, siege: 2, from: 'sanctum', desc: 'Walking mountain. Crushes crowds and walls. Ground only.' }],
  e: [
    { name: 'Archangel', sup: 5, cost: [200, 0, 170], t: 380, hp: 310, dmg: 26, rng: 0.9, cd: 10, spd: 0.34, arm: 3, sight: 10, rad: 0.5, fly: 1, air: 1, heal: 1, from: 'sanctum', desc: 'Flies. Flaming sword. Slowly heals allies nearby.' },
    { name: 'Archdemon', sup: 5, cost: [200, 0, 170], t: 380, hp: 290, dmg: 24, rng: 2.8, cd: 13, spd: 0.33, arm: 2, sight: 10, rad: 0.5, fly: 1, air: 1, splash: 1, from: 'sanctum', desc: 'Flies. Breathes hellfire that burns groups.' }],
};
const BLD = {
  hq:       { name: ['Gate of Heaven', 'Maw of Hell'], sz: 4, cost: [400, 250, 0], t: 800, hp: 1500, sup: 12, drop: 1, sight: 10, train: ['w'], desc: 'Trains workers and stores resources.' },
  house:    { name: ['Cloud Shrine', 'Bone Pit'], sz: 2, cost: [40, 70, 0], t: 200, hp: 320, sup: 8, sight: 5, desc: '+8 population.' },
  store:    { name: ['Reliquary', 'Hoard'], sz: 2, cost: [0, 100, 0], t: 180, hp: 420, drop: 1, sight: 6, desc: 'Drop-off point. Build it next to distant mines and forests.' },
  barracks: { name: ['Choir Hall', 'Kennels'], sz: 3, cost: [120, 120, 0], t: 330, hp: 850, sight: 7, train: ['m', 'r'], desc: 'Trains the basic army.' },
  tower:    { name: ['Beacon', 'Hellspire'], sz: 2, cost: [70, 80, 30], t: 240, hp: 480, sight: 9, req: 'barracks', dmg: 14, rng: 6.5, cd: 13, air: 1, desc: 'Defence. Hits ground and air.' },
  forge:    { name: ['Holy Forge', 'Soul Forge'], sz: 3, cost: [120, 100, 40], t: 330, hp: 750, sight: 6, req: 'barracks', ups: ['a', 'd'], desc: 'Upgrades attack and armour.' },
  sanctum:  { name: ['Sanctuary', 'Infernal Altar'], sz: 3, cost: [160, 130, 100], t: 430, hp: 900, sight: 7, req: 'forge', train: ['s', 'e'], desc: 'Summons siege beings and the great winged ones.' },
};
const UPS = { a: { name: ['Sharper Light', 'Crueler Claws'], desc: '+15% attack for all units' }, d: { name: ['Blessed Mail', 'Cursed Hide'], desc: '+1 armour for all units' } };
const upCost = l => [100 + 100 * l, 0, 80 + 70 * l], UPT = 400, UPMAX = 3;
const isU = e => UNITS[e.k] !== undefined, isB = e => BLD[e.k] !== undefined, isMine = e => e.k === 'gold' || e.k === 'ore';
const st = e => isU(e) ? UNITS[e.k][e.o] : BLD[e.k];
const szOf = e => isB(e) ? BLD[e.k].sz : e.k === 'gold' ? 3 : 2;
const D8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

// distance from a point to an axis-aligned rectangle
function rectDist(x, y, rx, ry, rw, rh) {
  const dx = x < rx ? rx - x : x > rx + rw ? x - rx - rw : 0, dy = y < ry ? ry - y : y > ry + rh ? y - ry - rh : 0;
  return Math.sqrt(dx * dx + dy * dy);
}

class Game {
  // opts: {map, seed, ai:[lvl|-1, lvl|-1]}. State S is plain JSON data so it can be saved or re-synced over the network.
  constructor(opts, state) {
    if (state) this.S = state;
    else {
      const n = MAPS[opts.map].n;
      this.S = { tick: 0, rng: (opts.seed >>> 0) || 1, map: opts.map, n, T: new Array(n * n).fill(0), W: new Array(n * n).fill(0), E: [], nid: 1, win: -1, ai: opts.ai || [-1, -1],
        P: [0, 1].map(() => ({ r: [300, 200, 0], up: { a: 0, d: 0 }, seen: 0, stat: { kill: 0, lost: 0, got: 0 }, ai: { wave: 0, last: 0 } })) };
    }
    this.n = this.S.n; this.ev = []; this.index();
    const N = this.n * this.n;
    this.gs = new Int32Array(N); this.pa = new Int32Array(N); this.mark = new Int32Array(N); this.done = new Int32Array(N); this.gen = 0;
    if (!state) this.generate(MAPS[opts.map].exp);
  }
  index() {
    this.m = new Map(); this.occ = new Int32Array(this.n * this.n);
    for (const e of this.S.E) { this.m.set(e.id, e); if (!isU(e)) this.fill(e, e.id); }
  }
  serialize() { return JSON.stringify(this.S); }
  static load(json) { return new Game(null, JSON.parse(json)); }
  hash() {
    let h = this.S.tick ^ this.S.rng; const mix = v => { h = Math.imul(h ^ v, 16777619) >>> 0; };
    for (const e of this.S.E) { mix(e.id); mix((e.x * 1000) | 0); mix((e.y * 1000) | 0); mix((e.hp * 10) | 0); }
    for (const p of this.S.P) for (const r of p.r) mix(r | 0);
    return h;
  }
  rand() { let t = this.S.rng = (this.S.rng + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  ri(a, b) { return a + Math.floor(this.rand() * (b - a + 1)); }

  // ------------------------------------------------------------------ map
  generate(exp) {
    const S = this.S, n = this.n, T = S.T, I = (x, y) => y * n + x, inb = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
    const put = (x, y, v) => { if (inb(x, y)) { T[I(x, y)] = v; T[I(n - 1 - x, n - 1 - y)] = v; } };
    const bx = 7, by = n - 11;                                         // hell bottom-left, heaven mirrored top-right
    const mines = [{ k: 'gold', x: 2, y: by, a: 7000 }, { k: 'ore', x: bx + 1, y: n - 4, a: 5000 }];
    const spots = [[3, Math.floor(n * 0.4)], [Math.floor(n * 0.5) - 6, n - 6], [Math.floor(n * 0.3), Math.floor(n * 0.55)], [Math.floor(n * 0.12), Math.floor(n * 0.16)]];
    for (let i = 0; i < exp; i++) { const [x, y] = spots[i]; mines.push({ k: 'gold', x, y, a: 6000 }, { k: 'ore', x: x + 5, y: y + (i % 2 ? -1 : 1), a: 4000 }); }
    const far = (x, y, gap, base) => {
      if (rectDist(x, y, bx, by, 4, 4) < base || rectDist(n - 1 - x, n - 1 - y, bx, by, 4, 4) < base) return false;
      for (const m of mines) { const s = m.k === 'gold' ? 3 : 2; if (rectDist(x + .5, y + .5, m.x, m.y, s, s) < gap || rectDist(n - .5 - x, n - .5 - y, m.x, m.y, s, s) < gap) return false; }
      return true;
    };
    const blob = (cx, cy, r, v, gap, base) => {
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (inb(x, y) && d <= r - this.rand() * 1.2 && far(x, y, gap, base)) put(x, y, v);
      }
    };
    for (let i = 0; i < n * n / 520; i++) blob(this.ri(6, n - 7), this.ri(6, n - 7), this.ri(2, 4), 2, 4, 10);
    for (let i = 0; i < n * n / 190; i++) blob(this.ri(1, n - 2), this.ri(1, n - 2), this.ri(1, 4), 1, 3, 7);
    blob(bx + 1, by - 8, 4, 1, 3, 4); blob(bx + 11, n - 4, 3, 1, 3, 4);  // guaranteed wood next to each base
    for (const m of mines) {                                           // carve a corridor to anything that ended up walled in
      const s = m.k === 'gold' ? 3 : 2; this.carve(bx + 5, by + 2, m.x + s, m.y + s, mines, put);
    }
    this.carve(bx + 5, by + 1, n - 1 - bx - 5, n - 2 - by, mines, put);
    for (let i = 0; i < n * n; i++) if (T[i] === 1) S.W[i] = 120;
    for (const m of mines) {
      const s = m.k === 'gold' ? 3 : 2;
      for (const [x, y] of [[m.x, m.y], [n - s - m.x, n - s - m.y]]) { const e = this.add({ k: m.k, o: -1, x, y, hp: 1, amt: m.a, max: m.a }); this.fill(e, e.id); }
    }
    for (const o of [0, 1]) {
      const x = o ? bx : n - 4 - bx, y = o ? by : n - 4 - by, hq = this.add({ k: 'hq', o, x, y, hp: BLD.hq.hp, mx: BLD.hq.hp, q: [], pr: 0, cd: 0 }); this.fill(hq, hq.id);
      for (let i = 0; i < 5; i++) { const u = this.spawnU('w', o, x + 0.5 + i * 0.8, o ? y - 0.8 : y + 4.8); this.gather(u, this.nearMine(u, i < 3 ? 'gold' : 'w')); }
    }
  }
  reach(x0, y0) {
    const n = this.n, seen = new Uint8Array(n * n), q = [y0 * n + x0]; seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) { const x = q[h] % n, y = (q[h] - x) / n; for (let d = 0; d < 4; d++) { const a = x + D8[d][0], b = y + D8[d][1], i = b * n + a; if (a >= 0 && b >= 0 && a < n && b < n && !seen[i] && !this.S.T[i]) { seen[i] = 1; q.push(i); } } }
    return seen;
  }
  carve(x0, y0, x1, y1, mines, put) {
    const n = this.n; x1 = Math.max(1, Math.min(n - 2, x1)); y1 = Math.max(1, Math.min(n - 2, y1));
    put(x0, y0, 0); put(x1, y1, 0);
    if (this.reach(x0, y0)[y1 * n + x1]) return;
    let x = x0, y = y0;
    while (x !== x1 || y !== y1) {
      if (Math.abs(x1 - x) > Math.abs(y1 - y)) x += x1 > x ? 1 : -1; else y += y1 > y ? 1 : -1;
      put(x, y, 0); put(x + 1, y, 0); put(x, y + 1, 0);
    }
  }
  add(e) { e.id = this.S.nid++; this.S.E.push(e); this.m.set(e.id, e); return e; }
  fill(e, v) { const s = szOf(e); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) this.occ[(e.y + y) * this.n + e.x + x] = v; }
  spawnU(k, o, x, y) { const u = UNITS[k][o]; return this.add({ k, o, x, y, hp: u.hp, mx: u.hp, ord: 'idle', tid: 0, hx: x, hy: y, cd: 0, car: 0, ct: 0, wt: 0, p: null, pi: 0, pk: 0, pt: 0, fail: 0, dir: o ? 1 : -1, act: 0 }); }
  walk(x, y) { const n = this.n; if (x < 0 || y < 0 || x >= n || y >= n) return false; const i = Math.floor(y) * n + Math.floor(x); return !this.S.T[i] && !this.occ[i]; }
  freeNear(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y); if (this.walk(cx, cy)) return [x, y];
    for (let r = 1; r < 14; r++) {
      let best = null, bd = 1e9;
      for (let b = cy - r; b <= cy + r; b++) for (let a = cx - r; a <= cx + r; a++) if ((Math.abs(a - cx) === r || Math.abs(b - cy) === r) && this.walk(a, b)) { const d = (a + .5 - x) * (a + .5 - x) + (b + .5 - y) * (b + .5 - y); if (d < bd) { bd = d; best = [a + .5, b + .5]; } }
      if (best) return best;
    }
    return [x, y];
  }

  // ------------------------------------------------------------------ pathfinding (A* to within `rng` of a rectangle)
  path(sx, sy, rx, ry, rw, rh, rng) {
    const n = this.n, occ = this.occ, T = this.S.T, g = ++this.gen, H = [], F = [];
    const h = (x, y) => { const dx = x < rx ? rx - x : x > rx + rw - 1 ? x - rx - rw + 1 : 0, dy = y < ry ? ry - y : y > ry + rh - 1 ? y - ry - rh + 1 : 0; return dx > dy ? dx * 10 + dy * 4 : dy * 10 + dx * 4; };
    const push = (i, f) => { let c = H.length; H.push(i); F.push(f); while (c > 0) { const p = (c - 1) >> 1; if (F[p] <= f) break; H[c] = H[p]; F[c] = F[p]; c = p; } H[c] = i; F[c] = f; };
    const pop = () => { const r = H[0], i = H.pop(), f = F.pop(), L = H.length; if (L) { let c = 0; for (;;) { let k = 2 * c + 1; if (k >= L) break; if (k + 1 < L && F[k + 1] < F[k]) k++; if (F[k] >= f) break; H[c] = H[k]; F[c] = F[k]; c = k; } H[c] = i; F[c] = f; } return r; };
    let s = Math.floor(sy) * n + Math.floor(sx), best = s, bh = 1e9;
    this.gs[s] = 0; this.pa[s] = -1; this.mark[s] = g; push(s, 0);
    while (H.length) {
      const i = pop(); if (this.done[i] === g) continue; this.done[i] = g;
      const x = i % n, y = (i - x) / n, hh = h(x, y);
      if (hh < bh) { bh = hh; best = i; }
      if (rectDist(x + .5, y + .5, rx, ry, rw, rh) <= rng) { best = i; break; }
      for (let d = 0; d < 8; d++) {
        const a = x + D8[d][0], b = y + D8[d][1]; if (a < 0 || b < 0 || a >= n || b >= n) continue;
        const j = b * n + a; if (T[j] || occ[j] || this.done[j] === g) continue;
        if (d > 3) { const u = y * n + a, v = b * n + x; if (T[u] || occ[u] || T[v] || occ[v]) continue; }
        const c = this.gs[i] + D8[d][2]; if (this.mark[j] === g && this.gs[j] <= c) continue;
        this.mark[j] = g; this.gs[j] = c; this.pa[j] = i; push(j, c + h(a, b));
      }
    }
    const out = []; for (let i = best; i !== -1 && i !== s; i = this.pa[i]) out.push(i); return out.reverse();
  }
  clear(x0, y0, x1, y1) {                                              // can a body walk this straight line?
    const dx = x1 - x0, dy = y1 - y0, k = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 4);
    for (let i = 1; i <= k; i++) { const x = x0 + dx * i / k, y = y0 + dy * i / k; if (!this.walk(x - .27, y - .27) || !this.walk(x + .27, y - .27) || !this.walk(x - .27, y + .27) || !this.walk(x + .27, y + .27)) return false; }
    return true;
  }
  // Move towards a rectangle. Returns true once within rng, or 'stuck' when it cannot get closer.
  go(u, rx, ry, rw, rh, rng) {
    if (rectDist(u.x, u.y, rx, ry, rw, rh) <= rng) { u.p = null; u.fail = 0; return true; }
    const s = st(u), n = this.n, gx = rx + rw / 2, gy = ry + rh / 2; u.act = 1;
    if (s.fly) { this.stepTo(u, gx, gy, s.spd); return false; }
    const key = Math.floor(gy) * n + Math.floor(gx) + 1;
    if (!u.p || (key !== u.pk && this.S.tick >= u.pt)) {
      if (this.S.tick < u.pt && u.fail) return false;
      if (this.budget <= 0) return false; this.budget--;
      u.p = this.path(u.x, u.y, rx, ry, rw, rh, rng); u.pi = 0; u.pk = key; u.pt = this.S.tick + 8;
      if (!u.p.length) {                                               // same cell already: final nudge, otherwise stuck
        u.p = null; if (this.clear(u.x, u.y, gx, gy)) { this.stepTo(u, gx, gy, s.spd); return false; }
        u.fail++; u.pt = this.S.tick + 10; return u.fail > 2 ? 'stuck' : false;
      }
    }
    const c = i => [u.p[i] % n + .5, Math.floor(u.p[i] / n) + .5];
    if (u.pi + 1 < u.p.length) { const [ax, ay] = c(u.pi + 1); if (this.clear(u.x, u.y, ax, ay)) u.pi++; }
    const [x, y] = c(u.pi);
    if (!this.walk(x, y)) { u.p = null; return false; }
    const ex = x - u.x, ey = y - u.y, left = s.spd - Math.sqrt(ex * ex + ey * ey);
    this.stepTo(u, x, y, s.spd);
    if (left >= 0) {
      u.pi++;
      if (u.pi >= u.p.length) { u.p = null; if (rectDist(u.x, u.y, rx, ry, rw, rh) > rng) { u.fail++; u.pt = this.S.tick + 6; if (u.fail > 2) return 'stuck'; } }
    }
    return false;
  }
  stepTo(u, x, y, spd) {
    const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy); if (Math.abs(dx) > .05) u.dir = dx > 0 ? 1 : -1;
    if (d <= spd) { u.x = x; u.y = y; } else { u.x += dx / d * spd; u.y += dy / d * spd; }
  }

  // ------------------------------------------------------------------ economy helpers
  can(p, cost) { const r = this.S.P[p].r; return r[0] >= cost[0] && r[1] >= cost[1] && r[2] >= cost[2]; }
  pay(p, cost, k) { const r = this.S.P[p].r; for (let i = 0; i < 3; i++) r[i] -= Math.round(cost[i] * k); }
  pop(p) { let use = 0, cap = 0; for (const e of this.S.E) if (e.o === p) { if (isU(e)) use += st(e).sup; else { if (!e.con && BLD[e.k].sup) cap += BLD[e.k].sup; if (e.q && e.pr > 0 && UNITS[e.q[0]]) use += UNITS[e.q[0]][p].sup; } } return { use, cap: Math.min(MAXPOP, cap) }; }
  has(p, k) { return this.S.E.some(e => e.o === p && e.k === k && !e.con); }
  canPlace(k, x, y) {
    const s = BLD[k].sz, n = this.n; if (x < 1 || y < 1 || x + s > n - 1 || y + s > n - 1) return false;
    for (let b = y; b < y + s; b++) for (let a = x; a < x + s; a++) if (this.S.T[b * n + a] || this.occ[b * n + a]) return false;
    for (const e of this.S.E) if (isMine(e) && e.hp > 0) { const m = szOf(e), gap = BLD[k].drop ? 2 : 1; if (x < e.x + m + gap && x + s > e.x - gap && y < e.y + m + gap && y + s > e.y - gap) return false; }
    return true;
  }
  nearMine(u, k) {                                                     // 'gold' | 'ore' -> entity, 'w' -> tree cell index
    if (k === 'w') return this.nearTree(u.x, u.y, 60);
    let b = null, bd = 1e9; for (const e of this.S.E) if (e.k === k && e.hp > 0) { const d = rectDist(u.x, u.y, e.x, e.y, szOf(e), szOf(e)); if (d < bd) { bd = d; b = e; } } return b;
  }
  nearTree(x, y, R) {
    const n = this.n, cx = Math.floor(x), cy = Math.floor(y); let b = -1, bd = 1e9;
    for (let r = 0; r <= R && (b < 0 || r * r <= bd); r++) for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) {
      if (Math.abs(i - cx) !== r && Math.abs(j - cy) !== r) continue; if (i < 0 || j < 0 || i >= n || j >= n || this.S.T[j * n + i] !== 1) continue;
      if (!this.walk(i + 1, j) && !this.walk(i - 1, j) && !this.walk(i, j + 1) && !this.walk(i, j - 1)) continue;
      const d = (i + .5 - x) * (i + .5 - x) + (j + .5 - y) * (j + .5 - y); if (d < bd) { bd = d; b = j * n + i; }
    }
    return b;
  }
  gather(u, t) {                                                       // t: mine entity, or tree cell index
    if (t === null || t === -1 || t === undefined) { this.idle(u); return; }
    this.reset(u); u.ord = 'gather';
    if (typeof t === 'number') { u.res = 1; u.tc = t; } else { u.res = t.k === 'gold' ? 0 : 2; u.tid = t.id; }
  }
  reset(u) { u.ord = 'idle'; u.tid = 0; u.tg = 0; u.p = null; u.fail = 0; u.wt = 0; u.pt = 0; u.am = 0; u.bk = 0; }
  idle(u) { this.reset(u); u.hx = u.x; u.hy = u.y; }

  // ------------------------------------------------------------------ commands (validated: they may come from the network)
  cmd(p, c) {
    if (!c || typeof c !== 'object' || this.S.win >= 0) return;
    const P = this.S.P[p], own = id => { const e = this.m.get(id); return e && e.o === p ? e : null; }, fin = Number.isFinite;
    const us = Array.isArray(c.u) ? c.u.slice(0, 120).map(own).filter(e => e && isU(e)) : [];
    if (c.c === 'give') { this.S.win = 1 - p; return; }
    if (c.c === 'move' && fin(c.x) && fin(c.y)) {
      const k = us.length, w = Math.ceil(Math.sqrt(k)), gap = us.some(u => st(u).rad > .45) ? 1.25 : 0.95, L = this.n - .5;
      const by = us.slice().sort((a, b) => st(a).rng - st(b).rng || a.id - b.id);
      by.forEach((u, i) => {
        let x = c.x + (i % w - (w - 1) / 2) * gap, y = c.y + (Math.floor(i / w) - (Math.ceil(k / w) - 1) / 2) * gap;
        x = Math.max(.5, Math.min(L, x)); y = Math.max(.5, Math.min(L, y)); if (!st(u).fly) [x, y] = this.freeNear(x, y);
        this.reset(u); u.ord = 'move'; u.am = c.a ? 1 : 0; u.tx = x; u.ty = y;
      });
    } else if (c.c === 'stop') us.forEach(u => this.idle(u));
    else if (c.c === 'atk') { const t = this.m.get(c.t); if (t && t.o === 1 - p) us.forEach(u => { if (this.canHit(u, t)) { this.reset(u); u.ord = 'atk'; u.tg = t.id; } }); }
    else if (c.c === 'gather') {
      const t = c.t ? this.m.get(c.t) : null, ws = us.filter(u => u.k === 'w');
      if (t && isMine(t)) ws.forEach(u => this.gather(u, t));
      else if (Number.isInteger(c.i) && this.S.T[c.i] === 1) { const used = c.i; ws.forEach(u => this.gather(u, used)); }
    } else if (c.c === 'fix') { const t = own(c.t); if (t && isB(t)) us.forEach(u => { if (u.k === 'w') { this.reset(u); u.ord = 'build'; u.tid = t.id; } }); }
    else if (c.c === 'build' && BLD[c.k] && Number.isInteger(c.x) && Number.isInteger(c.y)) {
      const b = BLD[c.k], w = us.filter(u => u.k === 'w');
      if (w.length && (!b.req || this.has(p, b.req)) && this.can(p, b.cost) && this.canPlace(c.k, c.x, c.y)) w.forEach((u, i) => { const back = u.ord === 'gather' ? [u.res, u.tid, u.tc] : 0; this.reset(u); u.ord = 'place'; u.bk = c.k; u.tx = c.x; u.ty = c.y; u.lead = i ? 0 : 1; u.back = back; });
    } else if (c.c === 'train') {
      const b = own(c.b); if (!b || !isB(b) || b.con || !b.q || b.q.length >= 6) return; const d = BLD[b.k];
      let cost = null;
      if (d.train && d.train.includes(c.k)) cost = UNITS[c.k][p].cost;
      else if (d.ups && d.ups.includes(c.k) && !this.S.E.some(e => e.o === p && e.q && e.q.includes(c.k)) && P.up[c.k] < UPMAX) cost = upCost(P.up[c.k]);
      if (cost && this.can(p, cost)) { this.pay(p, cost, 1); b.q.push(c.k); }
    } else if (c.c === 'cancel') {
      const b = own(c.b); if (!b || !isB(b)) return;
      if (b.con) { this.pay(p, BLD[b.k].cost, -.75); this.kill(b, null); }
      else if (b.q && b.q.length) { const k = b.q.pop(); this.pay(p, UPS[k] ? upCost(P.up[k]) : UNITS[k][p].cost, -1); if (!b.q.length) b.pr = 0; }
    } else if (c.c === 'rally' && fin(c.x) && fin(c.y)) { const b = own(c.b); if (b && b.q) b.ral = { x: c.x, y: c.y, t: c.t | 0, i: Number.isInteger(c.i) ? c.i : -1 }; }
  }

  // ------------------------------------------------------------------ combat
  canHit(u, t) { const s = st(u); return !(isU(t) && st(t).fly) || !!s.air; }
  dist(u, t) { const us = isU(u) ? 0 : szOf(u), ux = u.x + us / 2, uy = u.y + us / 2; if (!isU(t)) { const s = szOf(t); return rectDist(ux, uy, t.x, t.y, s, s); } const dx = t.x - ux, dy = t.y - uy; return Math.max(0, Math.sqrt(dx * dx + dy * dy) - st(t).rad); }
  near(x, y, r, f) { const a = Math.max(0, Math.floor((x - r) / 4)), b = Math.floor((x + r) / 4), c = Math.max(0, Math.floor((y - r) / 4)), d = Math.floor((y + r) / 4); for (let j = c; j <= d && j < this.gw; j++) for (let i = a; i <= b && i < this.gw; i++) { const q = this.grid[j * this.gw + i]; if (q) for (const e of q) f(e); } }
  acquire(u, r) {
    const sx = u.x + (isU(u) ? 0 : szOf(u) / 2), sy = u.y + (isU(u) ? 0 : szOf(u) / 2); let b = null, bs = 1e9;
    this.near(sx, sy, r + 1, t => { if (t.o === u.o || t.hp <= 0 || !this.canHit(u, t)) return; const d = this.dist(u, t); if (d > r) return; const s = d + (t.k === 'w' ? 2.5 : 0); if (s < bs || (s === bs && t.id < b.id)) { bs = s; b = t; } });
    if (!b && isU(u)) for (const t of this.S.E) if (t.o === 1 - u.o && isB(t) && t.hp > 0) { const d = this.dist(u, t), s = d + (t.k === 'tower' ? 0 : 3); if (d <= r && s < bs) { bs = s; b = t; } }
    return b;
  }
  hurt(t, raw, src) {
    if (t.hp <= 0) return; const s = st(t), arm = isU(t) ? s.arm + this.S.P[t.o].up.d : 1;
    t.hp -= Math.max(1, raw - arm); t.hit = this.S.tick;
    this.ev.push({ e: 'hit', o: t.o, id: t.id, x: t.x, y: t.y });
    if (t.hp <= 0) this.kill(t, src);
    else if (isU(t) && t.k !== 'w' && t.ord === 'idle' && !t.tg && src && src.hp > 0 && this.canHit(t, src)) t.tg = src.id;   // fight back when sniped
  }
  strike(u, t) {
    const s = st(u), up = isU(u) ? 1 + .15 * this.S.P[u.o].up.a : 1; let d = s.dmg * up; u.cd = s.cd; u.atk = this.S.tick;
    const tx = isU(t) ? t.x : t.x + szOf(t) / 2, ty = isU(t) ? t.y : t.y + szOf(t) / 2, us = isU(u) ? 0 : szOf(u) / 2; if (isU(u) && Math.abs(tx - u.x) > .05) u.dir = tx > u.x ? 1 : -1;
    this.ev.push({ e: 'atk', k: u.k, o: u.o, x: u.x + us, y: u.y + us, tx, ty, fly: s.fly ? 1 : 0, tf: isU(t) && st(t).fly ? 1 : 0 });
    if (s.splash) { const air = isU(t) && !!st(t).fly, L = []; this.near(tx, ty, s.splash + 1, e => { if (e !== t && e.o === t.o && !!st(e).fly === air && this.dist2(e, tx, ty) < s.splash * s.splash) L.push(e); }); L.sort((a, b) => a.id - b.id).forEach(e => this.hurt(e, d * .6, u)); }
    this.hurt(t, isB(t) && s.siege ? d * s.siege : d, u);
  }
  dist2(e, x, y) { return (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y); }
  kill(t, src) {
    t.hp = 0; t.dead = 1; if (!isU(t)) this.fill(t, 0); this.m.delete(t.id);
    this.ev.push({ e: 'die', k: t.k, o: t.o, x: t.x, y: t.y, b: isB(t) ? szOf(t) : 0 });
    if (t.o >= 0) { this.S.P[t.o].stat.lost++; if (src && src.o !== t.o) this.S.P[src.o].stat.kill++; }
  }

  // ------------------------------------------------------------------ one tick
  step(cmds) {
    const S = this.S; this.ev = []; if (S.win >= 0) return; S.tick++; this.budget = 14;
    if (cmds) for (let p = 0; p < 2; p++) if (Array.isArray(cmds[p])) for (const c of cmds[p].slice(0, 40)) this.cmd(p, c);
    for (let p = 0; p < 2; p++) if (S.ai[p] >= 0 && root.WBAI) for (const c of root.WBAI(this, p, S.ai[p])) this.cmd(p, c);
    this.gw = Math.ceil(this.n / 4); this.grid = new Array(this.gw * this.gw);
    const us = []; for (const e of S.E) if (isU(e) && e.hp > 0) { us.push(e); const i = Math.floor(e.y / 4) * this.gw + Math.floor(e.x / 4); (this.grid[i] || (this.grid[i] = [])).push(e); }
    const L = S.E.length; for (let i = 0; i < L; i++) { const e = S.E[(i + S.tick) % L]; if (e.hp > 0 && e.o >= 0) isU(e) ? this.unit(e) : this.building(e); }   // rotating order keeps it fair
    this.separate(us);
    if (S.E.some(e => e.dead)) S.E = S.E.filter(e => !e.dead);
    const alive = [0, 0]; for (const e of S.E) if (e.o >= 0 && isB(e)) alive[e.o]++;
    if (!alive[0] || !alive[1]) S.win = alive[0] ? 0 : 1;
  }
  building(b) {
    const d = BLD[b.k], P = this.S.P[b.o]; if (b.con) return;
    if (d.dmg) { if (b.cd > 0) b.cd--; else { const t = this.acquire(b, d.rng); if (t) this.strike(b, t); } }
    if (!b.q || !b.q.length) return; const k = b.q[0], up = UPS[k];
    if (b.pr === 0 && !up) { const pop = this.pop(b.o); if (pop.use + UNITS[k][b.o].sup > pop.cap) { b.blk = 1; return; } }
    b.blk = 0; b.pr++;
    if (b.pr < (up ? UPT : UNITS[k][b.o].t)) return;
    b.pr = 0; b.q.shift();
    if (up) { P.up[k]++; this.ev.push({ e: 'up', o: b.o, k }); return; }
    const s = d.sz, r = b.ral, cx = b.x + s / 2, dirY = r ? (r.y > b.y + s / 2 ? 1 : -1) : b.o ? -1 : 1;
    const [x, y] = this.freeNear(Math.max(b.x, Math.min(b.x + s, r ? r.x : cx)), dirY > 0 ? b.y + s + .5 : b.y - .5), u = this.spawnU(k, b.o, x, y);
    this.ev.push({ e: 'new', o: b.o, k, x, y });
    if (!r) return; const t = this.m.get(r.t);
    if (k === 'w' && t && isMine(t)) this.gather(u, t); else if (k === 'w' && r.i >= 0 && this.S.T[r.i] === 1) this.gather(u, r.i); else if (k === 'w' && r.i >= 0) this.gather(u, this.nearTree(r.x, r.y, 12));
    else { const [gx, gy] = this.freeNear(r.x, r.y); u.ord = 'move'; u.am = k === 'w' ? 0 : 1; u.tx = gx; u.ty = gy; }
  }
  unit(u) {
    const s = st(u), tick = this.S.tick; u.act = 0; if (u.cd > 0) u.cd--;
    if (s.heal && tick % 10 === u.id % 10) this.near(u.x, u.y, 4, e => { if (e.o === u.o && e.hp > 0 && e.hp < e.mx && e !== u && this.dist2(e, u.x, u.y) < 16) e.hp = Math.min(e.mx, e.hp + 2); });
    if (u.ord === 'gather') return this.doGather(u);
    if (u.ord === 'place') return this.doPlace(u);
    if (u.ord === 'build') return this.doBuild(u);
    const scan = u.k !== 'w' && (u.ord === 'idle' || (u.ord === 'move' && u.am));
    let t = u.tg ? this.m.get(u.tg) : null;
    if (u.tg && (!t || t.hp <= 0)) { u.tg = 0; t = null; u.p = null; if (u.ord === 'atk') this.idle(u); }
    if (scan && tick % 4 === u.id % 4 && (!t || this.dist(u, t) > s.rng || isB(t))) { const a = this.acquire(u, Math.max(7, s.rng + 1)); if (a && a !== t && (!t || isB(t) || this.dist(u, a) < this.dist(u, t) - 1)) { t = a; u.tg = a.id; u.p = null; } }
    if (t) {
      if (u.ord === 'idle' && this.dist2(u, u.hx, u.hy) > 81) { u.tg = 0; u.p = null; u.ord = 'move'; u.am = 0; u.tx = u.hx; u.ty = u.hy; return; }   // leash
      if (this.dist(u, t) <= s.rng) { u.p = null; u.fail = 0; u.act = 2; if (u.cd <= 0) this.strike(u, t); return; }
      const z = isU(t) ? 0 : szOf(t), r = st(t).rad || 0;
      if (this.go(u, t.x, t.y, z, z, s.rng + r * .9) === 'stuck') { u.tg = 0; if (u.ord === 'atk') this.idle(u); }
      return;
    }
    if (u.ord === 'move') { const r = this.go(u, u.tx, u.ty, 0, 0, .12); if (r) this.idle(u); else if (!s.fly && this.dist2(u, u.tx, u.ty) < 1.5) { u.wt++; if (u.wt > 25) this.idle(u); } }
    else if (u.ord === 'idle' && u.k !== 'w' && this.dist2(u, u.hx, u.hy) > 4 && tick % 10 === 0) { const x = u.hx, y = u.hy; this.reset(u); u.ord = 'move'; u.am = 1; u.tx = x; u.ty = y; }
  }
  doGather(u) {
    if (u.car > 0 && (u.car >= 10 || u.ct !== u.res)) {                // carry home
      let b = null, bd = 1e9; for (const e of this.S.E) if (e.o === u.o && isB(e) && BLD[e.k].drop && !e.con && e.hp > 0) { const d = rectDist(u.x, u.y, e.x, e.y, szOf(e), szOf(e)); if (d < bd) { bd = d; b = e; } }
      if (!b) return; const z = szOf(b), r = this.go(u, b.x, b.y, z, z, .75);
      if (r === true) { this.S.P[u.o].r[u.ct] += u.car; this.S.P[u.o].stat.got += u.car; this.ev.push({ e: 'drop', o: u.o, r: u.ct, n: u.car, x: u.x, y: u.y }); u.car = 0; u.wt = 0; } else if (r === 'stuck') { u.fail = 0; u.pt = this.S.tick + 20; }
      return;
    }
    let x, y, z; const n = this.n;
    if (u.res === 1) {
      if (this.S.T[u.tc] !== 1) { const t = this.nearTree(u.x, u.y, 18); if (t < 0) return this.idle(u); u.tc = t; u.p = null; u.wt = 0; }
      x = u.tc % n; y = Math.floor(u.tc / n); z = 1;
    } else {
      let t = this.m.get(u.tid);
      if (!t) { t = this.nearMine(u, u.res ? 'ore' : 'gold'); if (!t || this.dist(u, t) > 16) return this.idle(u); u.tid = t.id; u.p = null; }
      x = t.x; y = t.y; z = szOf(t);
    }
    const r = this.go(u, x, y, z, z, .75);
    if (r === 'stuck') { u.fail = 0; u.pt = this.S.tick + 20; if (u.res === 1) { const t = this.nearTree(u.x, u.y, 18); if (t < 0 || t === u.tc) this.idle(u); else u.tc = t; } return; }
    if (r !== true) return;
    u.act = 3; if (Math.abs(x + z / 2 - u.x) > .2) u.dir = x + z / 2 > u.x ? 1 : -1;
    if (++u.wt < (u.res === 1 ? 42 : 34)) return; u.wt = 0;
    if (u.res === 1) { this.S.W[u.tc] -= 10; if (this.S.W[u.tc] <= 0) { this.S.T[u.tc] = 0; this.ev.push({ e: 'tree', i: u.tc }); } }
    else { const t = this.m.get(u.tid); t.amt -= 10; if (t.amt <= 0) this.kill(t, null); }
    u.car = 10; u.ct = u.res; u.p = null;
  }
  doPlace(u) {
    const b = BLD[u.bk], P = u.o; if (u.lead === 0) {                  // helpers follow the lead builder's site
      const e = this.S.E.find(e => e.o === P && e.k === u.bk && e.x === u.tx && e.y === u.ty); if (e) { u.ord = 'build'; u.tid = e.id; u.p = null; return; }
      if (++u.wt > 400) return this.resume(u);
    }
    const r = this.go(u, u.tx, u.ty, b.sz, b.sz, .8); if (r === 'stuck') return this.resume(u); if (r !== true || u.lead === 0) return;
    if (!this.can(P, b.cost) || !this.canPlace(u.bk, u.tx, u.ty) || (b.req && !this.has(P, b.req))) { this.ev.push({ e: 'fail', o: P }); return this.resume(u); }
    this.pay(P, b.cost, 1);
    const e = this.add({ k: u.bk, o: P, x: u.tx, y: u.ty, hp: b.hp * .1, mx: b.hp, con: 1, pr: 0, cd: 0 }); if (b.train || b.ups) e.q = [];
    this.fill(e, e.id); u.ord = 'build'; u.tid = e.id; u.p = null;
    for (const v of this.S.E) if (isU(v) && !st(v).fly && v.x > e.x - .1 && v.x < e.x + b.sz + .1 && v.y > e.y - .1 && v.y < e.y + b.sz + .1) { const [x, y] = this.freeNear(v.x, v.y); v.x = x; v.y = y; v.p = null; }
  }
  doBuild(u) {
    const b = this.m.get(u.tid); if (!b || (!b.con && b.hp >= b.mx)) return this.resume(u, b);
    const z = szOf(b), r = this.go(u, b.x, b.y, z, z, .8); if (r === 'stuck') return this.resume(u); if (r !== true) return; u.act = 3;
    const d = BLD[b.k]; if (Math.abs(b.x + z / 2 - u.x) > .2) u.dir = b.x + z / 2 > u.x ? 1 : -1;
    if (b.con) { b.pr++; b.hp = Math.min(b.mx, b.hp + b.mx * .9 / d.t); if (b.pr >= d.t) { b.con = 0; b.pr = 0; this.ev.push({ e: 'done', o: b.o, k: b.k, x: b.x, y: b.y }); } }
    else b.hp = Math.min(b.mx, b.hp + b.mx / d.t * .6);
  }
  resume(u, b) {                                                       // after building: go back to work
    const k = u.back; u.back = 0;
    if (b && BLD[b.k].drop) { let m = null, md = 7; for (const e of this.S.E) if (isMine(e) && e.hp > 0) { const d = rectDist(u.x, u.y, e.x, e.y, szOf(e), szOf(e)); if (d < md) { md = d; m = e; } } if (m) return this.gather(u, m); const t = this.nearTree(u.x, u.y, 6); if (t >= 0) return this.gather(u, t); }
    if (!k) return this.idle(u);
    if (k[0] === 1) this.gather(u, this.S.T[k[2]] === 1 ? k[2] : this.nearTree(u.x, u.y, 18)); else this.gather(u, this.m.get(k[1]) || null);
  }
  separate(us) {                                                       // soft bodies: units push apart instead of blocking paths
    const mv = [];
    for (const u of us) {
      if (u.hp <= 0 || u.ord === 'gather' || u.ord === 'build') continue; const s = st(u); let px = 0, py = 0;
      this.near(u.x, u.y, 1.3, v => {
        if (v === u || v.hp <= 0 || v.ord === 'gather' || v.ord === 'build') return; const t = st(v); if (!!t.fly !== !!s.fly) return;
        let dx = u.x - v.x, dy = u.y - v.y; const R = s.rad + t.rad; let d = dx * dx + dy * dy; if (d >= R * R) return;
        d = Math.sqrt(d); if (d < .01) { dx = u.id > v.id ? .7 : -.7; dy = u.id % 2 === v.id % 2 ? .3 : -.7; d = 1; }
        const k = (R - Math.min(d, R)) * (v.act === 2 && u.act !== 2 ? .6 : .35) / d; px += dx * k; py += dy * k;
      });
      if (px || py) mv.push(u, Math.max(-.2, Math.min(.2, px)), Math.max(-.2, Math.min(.2, py)));
    }
    const L = this.n - .3;
    for (let i = 0; i < mv.length; i += 3) { const u = mv[i], f = st(u).fly, x = Math.max(.3, Math.min(L, u.x + mv[i + 1])), y = Math.max(.3, Math.min(L, u.y + mv[i + 2])); if (f || this.walk(x, u.y)) u.x = x; if (f || this.walk(u.x, y)) u.y = y; }
  }
}
root.WB = { Game, UNITS, BLD, UPS, MAPS, RES, TPS, UPT, UPMAX, MAXPOP, upCost, isU, isB, isMine, st, szOf, rectDist };
})(typeof window !== 'undefined' ? window : globalThis);
