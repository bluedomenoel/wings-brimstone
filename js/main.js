// Screen, input, HUD, sound and online play. Game rules live in sim.js.
(function () {
'use strict';
const { FACTIONS, SKILLS, SK2, HMAX, xpNeed, Game, UNITS, BLD, UPS, MAPS, TPS, UPT, UPMAX, upCost, isU, isB, isMine, st, szOf, rectDist } = window.WB, A = window.ART;
const VER = 3, DT = 1000 / TPS, $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, show = (id, on) => $(id).classList.toggle('off', !on);
const store = { get(k) { try { return localStorage.getItem('wb_' + k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('wb_' + k) : localStorage.setItem('wb_' + k, v); } catch (e) { } } };
const cvs = $('c'), X = cvs.getContext('2d'), mini = $('mini'), MX = mini.getContext('2d');
const TINT = ['#ffe9a0', '#ff7a2a', '#9dffce'], BITS = ['#fff3cf', '#d1443a', '#5fc48a'];
let G = null, me = 0, mf = 0, gone = false, net = null, paused = false, over = false, acc = 0, last = performance.now(), pend = [], prev = new Map(), alpha = 0;
let W = 0, H = 0, dpr = 1, cam = { x: 0, y: 0, z: 44 }, sel = [], groups = {}, place = null, amove = false, boxMode = false, drag = null, fx = [], shake = 0, touch = matchMedia('(pointer:coarse)').matches;
let vis, seen, memo, fogC, baseC, chunks, dirtyBase = true, toastT = 0, alertT = 0, alertAt = null, mouse = { x: -1, y: -1, in: false }, keys = {}, sig = '';
document.body.classList.toggle('touch', touch);
const uiH = () => ({ t: H < 520 ? 32 : 40 });

// ==================================================================== sound (synthesised)
let AC = null, out = null, nbuf = null, muted = store.get('mute') === '1', sc = 0; setInterval(() => sc = 0, 70);
function audio() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); out = AC.createGain(); out.gain.value = .35; out.connect(AC.destination); nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; } }
function tone(f, g, d, v, type, w) { const t = AC.currentTime + (w || 0), o = AC.createOscillator(), a = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d); }
function noise(d, f, v, type) { const t = AC.currentTime, s = AC.createBufferSource(), q = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = nbuf; q.type = type || 'lowpass'; q.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(a); a.connect(out); s.start(t, Math.random() * .5); s.stop(t + d); }
const SND = {
  ack: () => mf === 1 ? tone(190, 120, .12, .12, 'sawtooth') : mf ? tone(440, 587, .14, .14) : tone(660, 880, .12, .12, 'triangle'), sel: () => mf === 1 ? tone(150, 170, .08, .1, 'sawtooth') : mf ? tone(523, 523, .09, .1) : tone(880, 880, .08, .08, 'triangle'), bad: () => tone(180, 140, .18, .14, 'square'),
  m: () => noise(.08, 3200, .22, 'bandpass'), r: () => noise(.1, 1600, .13, 'bandpass'), s: () => { noise(.35, 260, .6); tone(90, 40, .3, .3); }, e: () => noise(.16, 900, .3, 'bandpass'), tower: () => tone(900, 300, .1, .06, 'triangle'), w: () => noise(.05, 2000, .1, 'bandpass'), h: () => noise(.12, 1400, .3, 'bandpass'), x: () => { noise(.4, 220, .7); tone(70, 35, .35, .3); }, cast: () => { tone(330, 990, .5, .18, 'triangle'); tone(495, 1320, .6, .12, 'sine', .08); noise(.5, 900, .2, 'bandpass'); },
  die: () => tone(240, 70, .25, .1, 'sawtooth'), fall: () => { noise(.9, 240, .9); tone(80, 30, .8, .4); }, done: () => [523, 659, 784].forEach((f, i) => tone(f, f, .22, .12, 'triangle', i * .09)), alert: () => [392, 330].forEach((f, i) => tone(f, f, .25, .18, 'square', i * .2)), drop: () => tone(1200, 1500, .05, .03),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, .5, .16, 'triangle', i * .14)), lose: () => [330, 277, 220, 165].forEach((f, i) => tone(f, f * .97, .6, .16, 'sawtooth', i * .22)),
};
function snd(k) { if (!AC || muted || sc > 5 || !SND[k]) return; sc++; try { SND[k](); } catch (e) { } }

// ==================================================================== start / stop
function begin(g, side, n) {
  G = g; me = side; mf = G.S.F[me]; gone = false; net = n || null; paused = over = false; acc = 0; last = performance.now(); pend = []; prev.clear(); sel = []; groups = {}; fx = []; place = null; amove = false; boxMode = false; sig = ''; toastT = 0; $('toast').textContent = '';
  const N = G.n; vis = new Uint8Array(N * N); seen = new Uint8Array(N * N); memo = new Map(); fogC = document.createElement('canvas'); fogC.width = fogC.height = N; baseC = document.createElement('canvas'); baseC.width = baseC.height = N; mini.width = mini.height = N * 2; chunks = {}; dirtyBase = true;
  for (const id of ['menu', 'room', 'wait', 'pause', 'end']) show(id, false); show('hud', true); show('place', false); $('qBox').classList.remove('on');
  const hq = G.S.E.find(e => e.o === me && e.k === 'hq') || G.S.E.find(e => e.o === me); cam.z = clamp(Math.min(W, H * 1.6) / 25, 28, 50); if (hq) { cam.x = hq.x + 2; cam.y = hq.y + 2 + (W < 620 ? 2 : 1); }
  fog(); hud(); $('pQuit').textContent = net ? 'Leave match' : 'Save and quit'; $('pTitle').textContent = net ? 'Menu (the match keeps running)' : 'Paused';
}
function quit(msg) { if (net) net.close(); net = null; G = null; show('hud', false); for (const id of ['room', 'wait', 'pause', 'end']) show(id, false); show('menu', true); show('bCont', !!store.get('save')); $('status').textContent = msg || ''; }
function save() { if (G && !net && !over && !gone) store.set('save', JSON.stringify({ v: VER, me, s: G.S, seen: Array.from(seen).join('') })); }
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (G && !net && !over && !paused) togglePause(true); } });
const order = c => { if (G && !over && !gone) pend.push(c); };

// ==================================================================== main clock. Online, the host numbers the turns and everybody plays the same turns.
function clock() {
  const now = performance.now(), d = now - last; last = now; if (net && !G) return; if (!G || over || (paused && !net)) return;
  const back = net && !net.host ? net.buf.size : 0; acc = Math.min(acc + d * (back > 40 ? 25 : back > 5 ? 1.5 : 1), back > 40 ? DT * 25 : 500);   // a guest that fell behind catches up
  while (acc >= DT) {
    let t; if (net) { t = net.turn(); if (!t) { acc = Math.min(acc, DT); break; } } else { t = { c: G.S.P.map(() => []), s: null }; t.c[me] = pend; pend = []; }
    acc -= DT; prev.clear(); for (const e of G.S.E) if (isU(e)) { prev.set(e.id, e.x); prev.set(-e.id, e.y); }
    G.step(t.c, t.s); events(); if (net) net.after(); if (G.S.tick % 3 === 0) fog(); if (G.S.tick % 300 === 0) save();
    if (G.S.win >= 0) { finish(); break; } if (G.S.P[me].out && !gone) lost();
  }
  if (net) net.watch(now);
}
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); w.onmessage = clock; } catch (e) { setInterval(clock, 33); }   // a worker timer keeps online matches alive in background tabs

function lost() { gone = true; store.set('save', null); setSel([], 1); seen.fill(1); vis.fill(1); fogPaint(); snd('lose'); result(false); $('eS').textContent = 'Your last building has fallen. The others fight on.' + (net && net.host ? ' You are the host: if you leave, the match ends for everyone.' : ''); show('eW', true); setTimeout(() => { if (gone && !over) show('end', true); }, 1200); }
function result(w) { for (const id of ['wait', 'pause']) show(id, false); $('eT').textContent = w ? 'Victory' : 'Defeat'; const P = G.S.P, row = (n, k) => `<tr><td>${n}</td>${P.map(p => `<td>${k(p)}</td>`).join('')}</tr>`; $('eTb').innerHTML = '<tr><th></th>' + G.S.F.map((f, i) => `<th>${FACTIONS[f]}${i === me ? ' (you)' : ''}</th>`).join('') + '</tr>' + row('Destroyed', p => p.stat.kill) + row('Lost', p => p.stat.lost) + row('Gathered', p => p.stat.got) + row('Hero level', p => p.hero.st ? p.hero.lv : '-'); }
function finish() { over = true; store.set('save', null); const w = G.S.win === me, t = Math.floor(G.S.tick / TPS); snd(w ? 'win' : 'lose'); result(w); $('eS').textContent = ['Heaven has cleansed the world', 'Hell has swallowed the sky', 'The Wilds have overgrown everything'][G.S.F[G.S.win]] + ' after ' + Math.floor(t / 60) + ' min ' + t % 60 + ' s.'; show('eW', false); seen.fill(1); vis.fill(1); fogPaint(); show('end', false); setTimeout(() => { if (over && G) show('end', true); }, 1500); }
function toast(s) { $('toast').textContent = s; toastT = performance.now() + 2600; }
function events() {
  const t = performance.now(), V = (x, y) => vis[clamp(Math.floor(y), 0, G.n - 1) * G.n + clamp(Math.floor(x), 0, G.n - 1)], on = (x, y) => { const p = scr(x, y); return p[0] > -60 && p[1] > -60 && p[0] < W + 60 && p[1] < H + 60; };
  for (const e of G.ev) {
    if (e.e === 'atk' && V(e.x, e.y)) { if (on(e.x, e.y)) snd(e.k); const shot = e.k === 'r' || e.k === 'tower' || (e.k === 's' && !e.f) || (e.k === 'e' && e.f === 1) || ((e.k === 'x' || e.k === 'h') && e.f === 2); fx.push({ k: shot ? 'shot' : 'cut', u: e.k, o: e.f, x: e.x, y: e.y - (e.k === 'tower' ? 2.2 : e.fly ? 1.4 : .45), tx: e.tx, ty: e.ty - (e.tf ? 1.4 : .4), t, d: shot ? 230 : 170 }); }
    else if (e.e === 'die' && V(e.x, e.y)) { const b = e.b, c = b / 2; if (on(e.x, e.y)) snd(b ? 'fall' : 'die'); if (b) shake = 8; for (let i = 0; i < (b ? 34 : 9); i++) fx.push({ k: 'bit', c: e.f === undefined ? '#8a7a68' : BITS[e.f], x: e.x + c + (Math.random() - .5) * b, y: e.y + c + (Math.random() - .5) * b, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3, t, d: 500 + Math.random() * 500, s: b ? .22 : .12 }); }
    else if (e.e === 'tree') { const x = e.i % G.n, y = Math.floor(e.i / G.n); dirtyBase = true; for (let i = 0; i < 6; i++) fx.push({ k: 'bit', c: '#7a5638', x: x + .5, y: y + .5, vx: (Math.random() - .5) * 2, vy: -Math.random() * 2, t, d: 500, s: .12 }); }
    else if (e.e === 'cast' && V(e.x, e.y)) { const c = { heal: '#fff0a0', judge: '#ffd75a', drain: '#ff3b2e', legion: '#ff7a2a', roots: '#5fe08a', haste: '#d58cff' }[e.id]; if (on(e.x, e.y)) { snd('cast'); if (e.id === 'judge') shake = 9; } for (let i = 0; i < 3; i++) fx.push({ k: 'wave', x: e.x, y: e.y, r: e.r, c, t: t + i * 110, d: 650 }); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * e.r; fx.push({ k: e.id === 'judge' && i < 14 ? 'ray' : 'bit', c, x: e.x + Math.cos(a) * q, y: e.y + Math.sin(a) * q, vx: 0, vy: -2, t: t + Math.random() * 250, d: 700, s: .13, up: 1 }); } }
    else if (e.e === 'lvl' && V(e.x, e.y)) { fx.push({ k: 'wave', x: e.x, y: e.y, r: 1.6, c: '#ffe27a', t, d: 700 }, { k: 'txt', x: e.x, y: e.y - 1.8, s: 'LEVEL ' + e.lv, c: '#ffe27a', t, d: 1600 }); if (e.o === me) { toast(UNITS.h[mf].name + ' reached level ' + e.lv + (e.lv === SK2 ? ': ' + SKILLS[mf][1].name + ' unlocked' : '')); snd('done'); } }
    else if (e.e === 'out' && e.o !== me) { toast(FACTIONS[G.S.F[e.o]] + ' has fallen'); snd('done'); }
    else if (e.o !== me) continue;
    else if (e.e === 'hdie') { toast(UNITS.h[mf].name + ' has fallen. Revive at the ' + BLD.hq.name[mf]); snd('alert'); }
    else if (e.e === 'hit' && t > alertT && !on(e.x, e.y)) { alertT = t + 9000; alertAt = { x: e.x, y: e.y, t }; toast('We are under attack!'); snd('alert'); }
    else if (e.e === 'done') { toast(BLD[e.k].name[mf] + ' complete'); snd('done'); } else if (e.e === 'up') { toast((e.k === 'lv2' ? BLD.hq.name[mf] + ' level 2: ' + UNITS.x[mf].name + ' unlocked' : UPS[e.k].name[mf] + ' complete')); snd('done'); } else if (e.e === 'new') snd('sel');
    else if (e.e === 'fail') { toast('Cannot build there, or not enough resources'); snd('bad'); } else if (e.e === 'drop') { fx.push({ k: 'txt', x: e.x, y: e.y - .9, s: '+' + e.n, c: ['#ffd257', '#eab07a', '#7fe0f0'][e.r], t, d: 800 }); if (on(e.x, e.y)) snd('drop'); }
  }
}

// ==================================================================== fog of war (display only)
function fog() {
  const n = G.n; vis.fill(0);
  for (const e of G.S.E) if (e.o === me) { const u = isU(e), r = e.con ? 3 : st(e).sight, cx = u ? e.x : e.x + szOf(e) / 2, cy = u ? e.y : e.y + szOf(e) / 2, y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(n - 1, Math.floor(cy + r)); for (let y = y0; y <= y1; y++) { const dy = y + .5 - cy, w = r * r - dy * dy; if (w < 0) continue; const q = Math.sqrt(w), a = Math.max(0, Math.ceil(cx - q - .5)), b = Math.min(n - 1, Math.floor(cx + q - .5)); for (let x = a; x <= b; x++) vis[y * n + x] = seen[y * n + x] = 1; } }
  for (const e of G.S.E) if (!isU(e) && e.o !== me && sees(e)) memo.set(e.id, { id: e.id, k: e.k, o: e.o, f: e.f, lv: e.lv, x: e.x, y: e.y, con: e.con, hp: e.hp, mx: e.mx, amt: e.amt, max: e.max });
  for (const [id, m] of memo) if (!G.m.get(id) && sees(m)) memo.delete(id);
  if (gone) { seen.fill(1); vis.fill(1); }
  fogPaint();
}
function fogPaint() { const n = G.n, c = fogC.getContext('2d'), d = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { d.data[i * 4] = 14; d.data[i * 4 + 1] = 9; d.data[i * 4 + 2] = 18; d.data[i * 4 + 3] = vis[i] ? 0 : seen[i] ? 125 : 255; } c.putImageData(d, 0, 0); }
function sees(e) { const n = G.n; if (isU(e)) return vis[Math.floor(e.y) * n + Math.floor(e.x)] === 1; const s = szOf(e); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (vis[(e.y + y) * n + e.x + x]) return true; return false; }

// ==================================================================== drawing
function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cvs.width = W * dpr; cvs.height = H * dpr; }
addEventListener('resize', resize); resize();
const scr = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2], wld = (x, y) => [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y];
const ix = e => { const p = prev.get(e.id); return p === undefined ? e.x : p + (e.x - p) * alpha; }, iy = e => { const p = prev.get(-e.id); return p === undefined ? e.y : p + (e.y - p) * alpha; };
const lift = (e, t) => st(e).fly ? 1.15 + Math.sin(t / 420 + e.id) * .08 : 0;
function bar(x, y, w, f, c) { X.fillStyle = A.INK; X.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); X.fillStyle = c || (f > .6 ? '#7ddb63' : f > .3 ? '#f5c342' : '#f0563c'); X.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4); }
function ring(x, y, r, c) { X.beginPath(); X.ellipse(x, y, r, r * .55, 0, 0, 7); X.lineWidth = 2.5; X.strokeStyle = c; X.stroke(); }
function drawB(e, t, ghost) {
  const z = cam.z / A.PX, [x, y] = scr(e.x, e.y), s = szOf(e) * cam.z, on = sel.includes(e.id);
  if (on) { X.strokeStyle = e.o === me ? '#a6f08a' : '#ffe27a'; X.lineWidth = 2.5; X.strokeRect(x - 2, y - 2, s + 4, s + 4); }
  if (isMine(e)) { const i = A.mine(e.k, e.amt > e.max * .6 ? 0 : e.amt > e.max * .25 ? 1 : 2); X.drawImage(i, x - 10 * z, y - 40 * z, i.width * z, i.height * z); return; }
  const im = A.bld(e.k, e.f, e.lv), f = e.con ? clamp(e.hp / e.mx, .08, 1) : 1;
  if (e.con) { X.fillStyle = 'rgba(20,12,18,.45)'; X.fillRect(x, y, s, s); X.strokeStyle = '#d9c089'; X.lineWidth = 2; X.setLineDash([6, 5]); X.strokeRect(x + 2, y + 2, s - 4, s - 4); X.setLineDash([]); const h = im.height * f; X.drawImage(im, 0, im.height - h, im.width, h, x - 12 * z, y - A.BTOP * z + (im.height - h) * z, im.width * z, h * z); }
  else X.drawImage(im, x - 12 * z, y - A.BTOP * z, im.width * z, im.height * z);
  if (!ghost && !e.con && e.hp < e.mx * .5 && Math.random() < .12) fx.push({ k: 'bit', c: '#4a3c46', sm: 1, x: e.x + szOf(e) * (.2 + .6 * Math.random()), y: e.y + szOf(e) * .4, vx: .2, vy: -1.2, t, d: 900, s: .16 });
  if (on || (e.hp < e.mx && !ghost)) bar(x + s / 2, y + s + 3, s * .8, e.hp / e.mx); if (e.q && e.q.length && e.o === me) bar(x + s / 2, y + s + 10, s * .8, e.pr / (e.jt || 1), '#9ac7ff');
}
function drawU(e, t) {
  const s = st(e), x0 = ix(e), y0 = iy(e), up = lift(e, t), [x, y] = scr(x0, y0), z = cam.z / A.PX * ({ e: 1.02, s: 1, x: 1.5, h: 1.12 }[e.k] || .9), mv = e.act === 1, at = G.S.tick - (e.atk || -99);
  if (up) { X.fillStyle = 'rgba(12,6,16,.3)'; X.beginPath(); X.ellipse(x, y, cam.z * .42, cam.z * .17, 0, 0, 7); X.fill(); } else { X.fillStyle = 'rgba(12,6,16,.28)'; X.beginPath(); X.ellipse(x, y + 1, cam.z * s.rad * .85, cam.z * s.rad * .36, 0, 0, 7); X.fill(); }
  if (sel.includes(e.id)) ring(x, y, cam.z * (s.rad + .12), e.o === me ? '#a6f08a' : '#ff7a5a');
  if (e.k === 'h') ring(x, y, cam.z * (.62 + Math.sin(t / 300) * .04), e.o === me ? '#ffd75a' : A.FC[e.f]); if (e.hst > G.S.tick) ring(x, y, cam.z * (s.rad + .25), '#d58cff');
  const fr = Math.floor((t / (mv || s.fly || e.k === 'w' ? (e.k === 'w' && e.f === 1 ? 55 : e.k === 'x' ? 190 : 120) : 330) + e.id) % 4), im = A.unit(e.k, e.f, fr), work = e.act === 3 ? Math.sin(t / 90) * .12 : 0, hop = (mv && !s.fly && e.k !== 's' && e.k !== 'x' ? Math.abs(Math.sin(t / 95 + e.id)) * 3 : 0) + (e.k === 'w' && e.f < 2 ? 5 + Math.sin(t / 260 + e.id) * 2 : 0);
  X.save(); X.translate(x + (at < 2 ? e.dir * 4 : 0), y - up * cam.z - hop * z); X.scale(e.dir * z, z); if (work || at < 3) X.rotate(work + (at < 3 ? .16 : 0)); X.drawImage(im, -A.UW / 2, -A.UY); X.restore();
  if (e.hit && G.S.tick - e.hit < 2) { X.globalCompositeOperation = 'lighter'; X.fillStyle = 'rgba(255,170,120,.35)'; X.beginPath(); X.arc(x, y - up * cam.z - cam.z * .42, cam.z * s.rad, 0, 7); X.fill(); X.globalCompositeOperation = 'source-over'; }
  if (e.root > G.S.tick) { X.strokeStyle = '#3f9a5c'; X.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = x + (i - 1.5) * cam.z * s.rad * .7; X.beginPath(); X.moveTo(a, y + 4); X.quadraticCurveTo(a + 8, y - cam.z * .25, a - 4, y - up * cam.z - cam.z * .5); X.stroke(); } }
  if (e.car) { X.fillStyle = ['#ffc933', '#a9713c', '#59c9dd'][e.ct]; X.strokeStyle = A.INK; X.lineWidth = 1.5; X.beginPath(); X.rect(x + e.dir * cam.z * .2 - cam.z * .1, y - hop * z - cam.z * .34, cam.z * .22, cam.z * .17); X.fill(); X.stroke(); }
  const top = y - up * cam.z - cam.z * ({ e: 1.65, s: 1.5, x: 2.75, h: 1.95 }[e.k] || 1.12); if (e.hp < e.mx || e.k === 'h' || sel.includes(e.id)) bar(x, top, cam.z * (s.rad * 1.5 + .2), e.hp / e.mx);
  if (e.k === 'h') { X.font = '700 12px Segoe UI,sans-serif'; X.textAlign = 'center'; X.lineWidth = 3; X.strokeStyle = A.INK; X.strokeText(e.lv, x - cam.z * .55, top + 6); X.fillStyle = '#ffe27a'; X.fillText(e.lv, x - cam.z * .55, top + 6); }
}
function drawFx(t) {
  fx = fx.filter(f => t - f.t < f.d); if (fx.length > 500) fx.splice(0, fx.length - 500);
  for (const f of fx) {
    const k = (t - f.t) / f.d; if (k < 0) continue;
    if (f.k === 'shot') { const [x, y] = scr(f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k - (f.u === 's' ? Math.sin(k * 3.14) * 1.6 : 0)), r = cam.z * (f.u === 's' || f.u === 'e' || f.u === 'x' ? .22 : .1); X.save(); X.globalCompositeOperation = 'lighter'; X.fillStyle = TINT[f.o]; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); X.globalAlpha = .4; X.beginPath(); X.arc(x, y, r * 2.2, 0, 7); X.fill(); X.restore(); if (k > .85 && (f.u === 's' || f.u === 'e' || f.u === 'x')) { const p = scr(f.tx, f.ty); X.fillStyle = TINT[f.o] + '88'; X.beginPath(); X.arc(p[0], p[1], cam.z * .8, 0, 7); X.fill(); } }
    else if (f.k === 'cut') { const [x, y] = scr(f.tx, f.ty); X.strokeStyle = ['#fff6cf', '#ffb199', '#c9ffe0'][f.o]; X.globalAlpha = 1 - k; X.lineWidth = f.u === 's' || f.u === 'x' ? 6 : 3; X.beginPath(); X.arc(x, y, cam.z * (f.u === 'x' ? 1.1 : f.u === 's' ? .7 : .34), k * 2 - 1.4, k * 2 + .5); X.stroke(); X.globalAlpha = 1; }
    else if (f.k === 'bit') { const s = (t - f.t) / 1000, [x, y] = scr(f.x + f.vx * s, f.y + f.vy * s + (f.sm || f.up ? 0 : 4 * s * s)), q = f.s * cam.z * (f.sm ? 1 + k : 1 - k * .6); X.globalAlpha = (1 - k) * (f.sm ? .5 : 1); X.fillStyle = f.c; X.fillRect(x - q / 2, y - q / 2, q, q); X.globalAlpha = 1; }
    else if (f.k === 'wave') { const [x, y] = scr(f.x, f.y); X.globalAlpha = (1 - k) * .9; X.strokeStyle = f.c; X.lineWidth = 5 * (1 - k) + 1; X.beginPath(); X.ellipse(x, y, f.r * cam.z * k, f.r * cam.z * k * .8, 0, 0, 7); X.stroke(); X.globalAlpha = 1; }
    else if (f.k === 'ray') { const [x, y] = scr(f.x, f.y), w = cam.z * .16 * (1 - k); X.globalAlpha = 1 - k; X.fillStyle = '#fff6cf'; X.fillRect(x - w, y - cam.z * 5, w * 2, cam.z * 5); X.globalAlpha = 1; }
    else if (f.k === 'txt') { const [x, y] = scr(f.x, f.y - k * .7); X.globalAlpha = 1 - k; X.font = '700 13px Segoe UI,sans-serif'; X.textAlign = 'center'; X.lineWidth = 3; X.strokeStyle = A.INK; X.strokeText(f.s, x, y); X.fillStyle = f.c; X.fillText(f.s, x, y); X.globalAlpha = 1; }
    else if (f.k === 'ping') { const [x, y] = scr(f.x, f.y); X.globalAlpha = 1 - k; ring(x, y, cam.z * (.7 - k * .5), f.c); X.globalAlpha = 1; }
  }
}
function draw() {
  requestAnimationFrame(draw); const t = performance.now(); X.setTransform(dpr, 0, 0, dpr, 0, 0); if (!G) { backdrop(t); return; }
  alpha = over ? 1 : clamp(acc / DT, 0, 1); scroll(t); const n = G.n;
  X.fillStyle = '#0e0912'; X.fillRect(0, 0, W, H); if (shake > .3) { X.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .9; }
  const [x0, y0] = wld(0, 0), [x1, y1] = wld(W, H), z = cam.z;
  for (let b = Math.max(0, Math.floor(y0 / A.CH)); b <= Math.min(Math.ceil(n / A.CH) - 1, Math.floor(y1 / A.CH)); b++) for (let a = Math.max(0, Math.floor(x0 / A.CH)); a <= Math.min(Math.ceil(n / A.CH) - 1, Math.floor(x1 / A.CH)); a++) { const c = chunks[b * 99 + a] || (chunks[b * 99 + a] = A.chunk(G.S, a, b)), p = scr(a * A.CH, b * A.CH); X.drawImage(c, p[0], p[1], A.CH * z + .6, A.CH * z + .6); }
  const L = [], fly = []; for (const e of G.S.E) { if (isU(e)) { if (e.x < x0 - 2 || e.x > x1 + 2 || e.y < y0 - 2 || e.y > y1 + 3 || (e.o !== me && !sees(e))) continue; st(e).fly ? fly.push(e) : L.push([e.y, 1, e]); } else if (e.o === me || sees(e)) L.push([e.y + szOf(e) - .4, 2, e]); else if (memo.has(e.id)) L.push([e.y + szOf(e) - .4, 3, memo.get(e.id)]); }
  for (const [id, m] of memo) if (!G.m.get(id)) L.push([m.y + szOf(m) - .4, 3, m]);
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(n - 1, Math.floor(y1) + 2); y++) for (let x = Math.max(0, Math.floor(x0) - 1); x <= Math.min(n - 1, Math.floor(x1) + 1); x++) if (G.S.T[y * n + x] === 1 && seen[y * n + x]) L.push([y + .8, 0, y * n + x]);
  L.sort((a, b) => a[0] - b[0]); const LD = A.land(G.S), tz = z / A.PX * 1.06;
  for (const [, k, e] of L) if (k === 0) { const x = e % n, y = Math.floor(e / n), r = A.rnd(e * 3 + 1), im = A.tree(LD.tree(x, y), Math.floor(r * 3)), p = scr(x + .5 + (r - .5) * .3, y + .85); X.drawImage(im, p[0] - 42 * tz, p[1] - 98 * tz, 84 * tz, 112 * tz); } else if (k === 1) drawU(e, t); else drawB(e, t, k === 3);
  for (const e of fly.sort((a, b) => a.y - b.y)) drawU(e, t); drawFx(t);
  X.imageSmoothingEnabled = true; const f0 = scr(0, 0); X.drawImage(fogC, f0[0], f0[1], n * z, n * z);
  for (const id of sel) { const b = G.m.get(id); if (b && b.o === me && b.ral) { const p = scr(b.ral.x, b.ral.y), q = scr(b.x + szOf(b) / 2, b.y + szOf(b) / 2); X.strokeStyle = '#a6f08a99'; X.setLineDash([5, 5]); X.lineWidth = 2; X.beginPath(); X.moveTo(...q); X.lineTo(...p); X.stroke(); X.setLineDash([]); ring(p[0], p[1], z * .3, '#a6f08a'); } }
  if (place) { const s = BLD[place.k].sz, ok = canPut(), p = scr(place.x, place.y), im = A.bld(place.k, mf), q = z / A.PX; X.globalAlpha = .7; X.drawImage(im, p[0] - 12 * q, p[1] - A.BTOP * q, im.width * q, im.height * q); X.globalAlpha = .4; X.fillStyle = ok ? '#7ddb63' : '#f0563c'; X.fillRect(p[0], p[1], s * z, s * z); X.globalAlpha = 1; }
  if (drag && drag.box) { X.fillStyle = '#a6f08a22'; X.strokeStyle = '#a6f08a'; X.lineWidth = 1.5; X.fillRect(drag.x, drag.y, drag.cx - drag.x, drag.cy - drag.y); X.strokeRect(drag.x, drag.y, drag.cx - drag.x, drag.cy - drag.y); }
  if (t > (draw.h || 0)) { draw.h = t + 180; hud(); minimap(t); } if (toastT && t > toastT) { toastT = 0; $('toast').textContent = ''; }
}
let bg = null, bgC = {}; function backdrop(t) { if (!bg) bg = new Game({ map: 'small', seed: 77, F: [2, 0, 1] }); const z = Math.max(W, H) / 26, ox = bg.n / 2 - W / z / 2 + Math.sin(t / 16000) * 4, oy = bg.n / 2 - H / z / 2 + Math.cos(t / 19000) * 4, q = A.CH * z; for (let b = Math.floor(oy / A.CH); b * A.CH < oy + H / z; b++) for (let a = Math.floor(ox / A.CH); a * A.CH < ox + W / z; a++) X.drawImage(bgC[b * 99 + a] || (bgC[b * 99 + a] = A.chunk(bg.S, a, b)), (a * A.CH - ox) * z, (b * A.CH - oy) * z, q + 1, q + 1); const k = z / A.PX; for (let y = Math.floor(oy); y < oy + H / z + 2; y++) for (let x = Math.floor(ox) - 1; x < ox + W / z + 1; x++) if (x >= 0 && x < bg.n && bg.S.T[y * bg.n + x] === 1) X.drawImage(A.tree(A.land(bg.S).tree(x, y), (x * 7 + y) % 3), (x + .5 - ox) * z - 42 * k, (y + .85 - oy) * z - 98 * k, 84 * k, 112 * k); }
function scroll(t) {
  const d = Math.min(.05, (t - (scroll.t || t)) / 1000) * 900 / cam.z; scroll.t = t; let x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if (mouse.in && !drag && !paused && !over) { if (mouse.x < 6) x = -1; if (mouse.x > W - 7) x = 1; if (mouse.y < 4) y = -1; if (mouse.y > H - 5) y = 1; } cam.x += x * d; cam.y += y * d; const n = G.n; cam.x = clamp(cam.x, 0, n); cam.y = clamp(cam.y, 0, n + 2);
}
function minimap(t) {
  const n = G.n; if (dirtyBase) { dirtyBase = false; const c = baseC.getContext('2d'), LD = A.land(G.S); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = G.S.T[y * n + x]; c.fillStyle = v === 2 ? LD.col(1, x, y) : v === 1 ? ['#2f5b34', '#2a1b20', '#17483c'][LD.dom(x, y)] : LD.col(0, x, y); c.fillRect(x, y, 1, 1); } }
  MX.imageSmoothingEnabled = false; MX.drawImage(baseC, 0, 0, n * 2, n * 2); MX.drawImage(fogC, 0, 0, n * 2, n * 2);
  for (const e of G.S.E) { const u = isU(e), s = e.o === me || sees(e) || (!u && memo.has(e.id)); if (!s) continue; MX.fillStyle = e.o < 0 ? (e.k === 'gold' ? '#ffd23a' : '#59d7ee') : e.o === me ? '#8dff7a' : A.FC[e.f]; const z = u ? (e.k === 'h' || e.k === 'x' ? 5 : 3) : szOf(e) * 2; MX.fillRect(e.x * 2 - (u ? 1 : 0), e.y * 2 - (u ? 1 : 0), z, z); }
  const a = wld(0, uiH().t), b = wld(W, H); MX.strokeStyle = '#fff'; MX.lineWidth = 1.5; MX.strokeRect(a[0] * 2, a[1] * 2, (b[0] - a[0]) * 2, (b[1] - a[1]) * 2); if (alertAt && t - alertAt.t < 5000 && Math.floor(t / 250) % 2) { MX.strokeStyle = '#ff3b2e'; MX.lineWidth = 3; MX.beginPath(); MX.arc(alertAt.x * 2, alertAt.y * 2, 10, 0, 7); MX.stroke(); }
}

// ==================================================================== selection & orders
const own = () => sel.map(i => G.m.get(i)).filter(e => e && e.o === me), units = () => own().filter(isU), hasW = () => units().some(u => u.k === 'w');
function pick(x, y, f) {                                                // entity under a screen point
  let b = null, bd = 1e9; const t = performance.now(); for (const e of G.S.E) if (isU(e) && (e.o === me || sees(e)) && (!f || f(e))) { const p = scr(ix(e), iy(e)), d = Math.hypot(p[0] - x, p[1] - (lift(e, t) + .42) * cam.z - y), r = Math.max(touch ? 22 : 12, cam.z * (st(e).rad + .2)); if (d < r && d < bd) { bd = d; b = e; } } if (b) return b;
  const [wx, wy] = wld(x, y); for (const e of G.S.E) if (!isU(e) && (e.o === me || sees(e) || memo.has(e.id)) && (!f || f(e))) { const s = szOf(e); if (wx >= e.x && wx < e.x + s && wy >= e.y - .6 && wy < e.y + s) return e; } return null;
}
function setSel(ids, quiet) { sel = ids; sig = ''; amove = false; if (ids.length && !quiet) snd('sel'); hud(); }
function smart(x, y, am) {                                              // context order at a screen point
  const us = units(), [wx, wy] = wld(x, y), ids = us.map(u => u.id), n = G.n, e = pick(x, y, e => !us.includes(e)), cell = Math.floor(wy) * n + Math.floor(wx), ping = c => fx.push({ k: 'ping', x: wx, y: wy, c, t: performance.now(), d: 450 }); if (wx < 0 || wy < 0 || wx >= n || wy >= n) return;
  const tree = G.S.T[cell] === 1 && seen[cell];
  if (!us.length) { for (const b of own()) if (b.q && !b.con && BLD[b.k].train) { order({ c: 'rally', b: b.id, x: wx, y: wy, t: e && isMine(e) ? e.id : 0, i: tree ? cell : -1 }); ping('#a6f08a'); } return; }
  snd('ack');
  if (e && e.o >= 0 && e.o !== me) { const ok = us.filter(u => G.canHit(u, e)); if (!ok.length) { toast('These units cannot reach a flyer'); snd('bad'); return; } order({ c: 'atk', u: ok.map(u => u.id), t: e.id }); ping('#ff7a5a'); return; }
  const ws = us.filter(u => u.k === 'w').map(u => u.id), rest = us.filter(u => u.k !== 'w').map(u => u.id);
  if (ws.length && e && isMine(e)) { order({ c: 'gather', u: ws, t: e.id }); if (rest.length) order({ c: 'move', u: rest, x: wx, y: wy, a: am }); ping('#ffd257'); return; }
  if (ws.length && e && e.o === me && isB(e) && (e.con || e.hp < e.mx)) { order({ c: 'fix', u: ws, t: e.id }); ping('#a6f08a'); return; }
  if (ws.length && tree) { order({ c: 'gather', u: ws, i: cell }); if (rest.length) order({ c: 'move', u: rest, x: wx, y: wy, a: am }); ping('#ffd257'); return; }
  order({ c: 'move', u: ids, x: wx, y: wy, a: am ? 1 : 0 }); ping(am ? '#ff7a5a' : '#a6f08a');
}
let lastTap = { t: 0, id: 0 };
function choose(e, add) {
  const t = performance.now(); if (!e) { if (!add) setSel([]); return; }
  if (e.o === me && lastTap.id === e.id && t - lastTap.t < 380) { const ids = G.S.E.filter(q => q.o === me && q.k === e.k && (() => { const p = scr(q.x, q.y); return p[0] > 0 && p[1] > 0 && p[0] < W && p[1] < H; })()).map(q => q.id); setSel(ids); return; }
  lastTap = { t, id: e.id }; if (add && e.o === me && isU(e)) setSel(sel.includes(e.id) ? sel.filter(i => i !== e.id) : units().map(u => u.id).concat(e.id)); else setSel([e.id]);
}
function tap(x, y) {                                                    // touch: one finger does both selecting and ordering
  if (place) { movePlace(x, y); return; } const us = units(), e = pick(x, y);
  if (us.length) { if (e && e.o === me) { if (isB(e) && hasW() && (e.con || e.hp < e.mx)) return smart(x, y); return choose(e); } return smart(x, y, $('qAm').classList.contains('on') && us.some(u => u.k !== 'w')); }
  if (!e && own().some(b => b.q && BLD[b.k].train)) { smart(x, y); return; } if (e && isMine(e) && own().some(b => b.k === 'hq')) { smart(x, y); return; } choose(e);
}
function boxSel(a, add) { const x0 = Math.min(a.x, a.cx), x1 = Math.max(a.x, a.cx), y0 = Math.min(a.y, a.cy), y1 = Math.max(a.y, a.cy), t = performance.now(); let L = G.S.E.filter(e => { if (e.o !== me || !isU(e)) return false; const p = scr(e.x, e.y - lift(e, t) - .3); return p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1; }); if (L.some(e => e.k !== 'w')) L = L.filter(e => e.k !== 'w'); const ids = L.map(e => e.id); setSel(add ? [...new Set(sel.concat(ids))] : ids); }
// building placement
function startPlace(k) { if (!G.can(me, BLD[k].cost)) { toast('Not enough resources'); snd('bad'); return; } place = { k, x: 0, y: 0 }; const u = units().find(u => u.k === 'w'), p = scr(u.x, u.y); movePlace(touch ? clamp(p[0], 60, W - 60) : mouse.x, touch ? clamp(p[1], 120, H - 160) : mouse.y); if (touch) { for (let r = 0; r < 8 && !canPut(); r++) { const bx = place.x, by = place.y; out: for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { place.x = bx + i; place.y = by + j; if (canPut()) break out; place.x = bx; place.y = by; } } } $('place').firstElementChild.textContent = touch ? 'Tap or drag to position' : 'Click to build, Esc to cancel'; show('place', true); show('pOk', touch); }
function movePlace(x, y) { const w = wld(x, y), s = BLD[place.k].sz; place.x = Math.round(w[0] - s / 2); place.y = Math.round(w[1] - s / 2); }
function canPut() { const s = BLD[place.k].sz; if (!G.canPlace(place.k, place.x, place.y)) return false; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (!seen[(place.y + y) * G.n + place.x + x]) return false; return true; }
function putIt(more) { if (!canPut()) { toast('Cannot build there'); snd('bad'); return; } order({ c: 'build', u: units().filter(u => u.k === 'w').map(u => u.id), k: place.k, x: place.x, y: place.y }); snd('ack'); if (!more) endPlace(); }
function endPlace() { place = null; show('place', false); show('panel', sel.length > 0); }

// ==================================================================== input
const ptr = new Map(); let pinch = null;
cvs.addEventListener('pointerdown', e => {
  audio(); if (!G || over) return; const x = e.clientX, y = e.clientY, tch = e.pointerType !== 'mouse'; if (tch !== touch) { touch = tch; document.body.classList.toggle('touch', touch); } try { cvs.setPointerCapture(e.pointerId); } catch (q) { }
  if (tch) { ptr.set(e.pointerId, { x, y }); if (ptr.size === 2) { drag = null; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, w: wld((a.x + b.x) / 2, (a.y + b.y) / 2) }; return; } if (ptr.size > 2) return; drag = { x, y, cx: x, cy: y, lx: x, ly: y, pan: !boxMode, box: false }; return; }
  if (e.button === 2) { if (place) endPlace(); else if (amove) { amove = false; sig = ''; } else smart(x, y); return; } if (e.button === 1) { drag = { x, y, cx: x, cy: y, lx: x, ly: y, pan: true }; return; }
  if (place) { movePlace(x, y); putIt(e.shiftKey); return; } if (amove) { amove = false; sig = ''; smart(x, y, 1); return; } drag = { x, y, cx: x, cy: y, lx: x, ly: y, pan: false, box: false, add: e.shiftKey };
});
cvs.addEventListener('pointermove', e => {
  const x = e.clientX, y = e.clientY; if (e.pointerType === 'mouse') { mouse = { x, y, in: true }; if (place) movePlace(x, y); } if (!G) return;
  if (ptr.has(e.pointerId)) { ptr.set(e.pointerId, { x, y }); if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.z = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 16, 84); cam.x = pinch.w[0] - (mx - W / 2) / cam.z; cam.y = pinch.w[1] - (my - H / 2) / cam.z; return; } }
  if (!drag) return; drag.cx = x; drag.cy = y; if (Math.hypot(x - drag.x, y - drag.y) > (touch ? 10 : 5)) drag.moved = true; if (!drag.moved) return;
  if (drag.pan && place && touch) movePlace(x, y); else if (drag.pan) { cam.x -= (x - drag.lx) / cam.z; cam.y -= (y - drag.ly) / cam.z; } else drag.box = true; drag.lx = x; drag.ly = y;
});
function up(e) {
  ptr.delete(e.pointerId); if (pinch) { if (!ptr.size) pinch = null; drag = null; return; } const d = drag; drag = null; if (!d || !G || e.type === 'pointercancel') return;
  if (d.box) { boxSel(d, d.add); if (boxMode) { boxMode = false; $('qBox').classList.remove('on'); } return; } if (d.moved || e.button === 1) return; if (touch) tap(d.x, d.y); else choose(pick(d.x, d.y), d.add);
}
cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up); cvs.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('mouseleave', () => mouse.in = false); document.addEventListener('mousemove', e => { if (e.target !== cvs) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = e.clientX < 2 || e.clientY < 2 || e.clientX > W - 3 || e.clientY > H - 3; } });
cvs.addEventListener('wheel', e => { e.preventDefault(); if (!G) return; const w = wld(e.clientX, e.clientY); cam.z = clamp(cam.z * (e.deltaY > 0 ? .88 : 1.14), 16, 84); cam.x = w[0] - (e.clientX - W / 2) / cam.z; cam.y = w[1] - (e.clientY - H / 2) / cam.z; }, { passive: false });
const miniAt = e => { const r = mini.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * G.n, (e.clientY - r.top) / r.height * G.n]; };
mini.addEventListener('pointerdown', e => { e.preventDefault(); if (!G) return; const [x, y] = miniAt(e); if (e.button === 2) { const u = units(); if (u.length) order({ c: 'move', u: u.map(q => q.id), x, y, a: 0 }); return; } if (amove) { amove = false; sig = ''; order({ c: 'move', u: units().map(q => q.id), x, y, a: 1 }); return; } mini.setPointerCapture(e.pointerId); mini.dg = true; cam.x = x; cam.y = y; }); mini.addEventListener('pointermove', e => { if (mini.dg && G) [cam.x, cam.y] = miniAt(e); }); mini.addEventListener('pointerup', () => mini.dg = false); mini.addEventListener('pointercancel', () => mini.dg = false); mini.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!G || e.target.tagName === 'INPUT') return; keys[e.key] = true; if (e.key.startsWith('Arrow') || /^F[123]$/.test(e.key) || e.key === ' ') e.preventDefault(); if (e.repeat) return;
  if (e.key === 'Escape') { if (place) endPlace(); else if (amove) { amove = false; sig = ''; } else if (sel.length && !paused) setSel([]); else togglePause(); return; } if (paused || over) return;
  if (/^[1-9]$/.test(e.key)) { if (e.ctrlKey || e.altKey) { e.preventDefault(); groups[e.key] = sel.slice(); toast('Group ' + e.key + ' saved'); } else if (groups[e.key]) { const L = groups[e.key].filter(i => G.m.get(i)); if (L.length && L.join() === sel.join()) jump(G.m.get(L[0])); setSel(L); } return; }
  if (e.key === 'F1') return $('qIdle').click(); if (e.key === 'F2') return $('qArmy').click(); if (e.key === 'F3') return $('qHero').click(); if (e.key === ' ' && alertAt) { cam.x = alertAt.x; cam.y = alertAt.y; return; } if (e.ctrlKey || e.metaKey) return; const b = document.querySelector(`#cmds button[data-k="${e.key.toUpperCase()}"]`); if (b) b.click();
});
addEventListener('keyup', e => { keys[e.key] = false; }); addEventListener('blur', () => { keys = {}; mouse.in = false; });
const jump = e => { if (e) { cam.x = e.x; cam.y = e.y + (H < 520 ? 1 : 0); } };
let idleI = 0; const idles = () => G.S.E.filter(e => e.o === me && e.k === 'w' && e.ord === 'idle');
$('qIdle').onclick = () => { const L = idles(); if (!L.length) { toast('No idle workers'); return; } const u = L[idleI++ % L.length]; setSel([u.id]); jump(u); };
$('qArmy').onclick = () => { const L = G.S.E.filter(e => e.o === me && isU(e) && e.k !== 'w').map(e => e.id); if (!L.length) toast('No army yet'); else setSel(L); };
$('qHero').onclick = () => { const h = G.heroOf(me), q = G.S.E.find(e => e.o === me && e.k === 'hq' && !e.con); if (h) { if (sel.length === 1 && sel[0] === h.id) jump(h); setSel([h.id]); } else if (q) { setSel([q.id]); toast('Revive your hero here'); } };
$('qBox').onclick = () => { boxMode = !boxMode; $('qBox').classList.toggle('on', boxMode); if (boxMode) toast('Drag over your units'); }; $('qAm').onclick = () => { const on = $('qAm').classList.toggle('on'); $('qAm').textContent = on ? 'Attack move' : 'Just move'; };
$('pOk').onclick = () => putIt(); $('pNo').onclick = endPlace;

// ==================================================================== HUD
const icon = (k, b) => { const c = document.createElement('canvas'); c.width = 88; c.height = 76; const x = c.getContext('2d'), im = b ? A.bld(k, mf) : A.unit(k, mf, 1), s = b ? Math.min(86 / im.width, 74 / (im.height - (k === 'tower' ? 25 : 62))) : { e: .56, s: .68, x: .6, h: .66 }[k] || 1; if (b) x.drawImage(im, (88 - im.width * s) / 2, 76 - im.height * s, im.width * s, im.height * s); else x.drawImage(im, 44 - A.UW / 2 * s, 70 - A.UY * s, im.width * s, im.height * s); return c; };
const cost = c => '<span class="cost">' + c.map((v, i) => v ? `<span class="${'gwo'[i]}${G.S.P[me].r[i] < v ? ' bad' : ''}">${v}</span>` : '').join('') + '</span>';
function cmdList() {
  const o = own(), us = o.filter(isU), L = []; if (us.length) {
    const he = us.find(u => u.k === 'h'); if (he) SKILLS[mf].forEach((k, i) => { const w = Math.ceil(((he['s' + i] || 0) - G.S.tick) / TPS), lock = i && he.lv < SK2; L.push({ h: 'DE'[i], n: k.name, sub: lock ? 'Level ' + SK2 : w > 0 ? w + ' s' : 'Ready', skill: 1, dis: lock || w > 0, tip: lock ? 'Unlocks at hero level ' + SK2 : w > 0 ? 'Ready in ' + w + ' s' : k.desc, f: () => order({ c: 'cast', i }) }); });
    if (us.some(u => u.k === 'w')) for (const [k, h] of [['house', 'H'], ['store', 'R'], ['barracks', 'B'], ['tower', 'T'], ['forge', 'F'], ['sanctum', 'C'], ['hq', 'G']]) { const b = BLD[k], lock = b.req && !G.has(me, b.req); L.push({ h, n: b.name[mf], i: [k, 1], c: b.cost, dis: lock, tip: lock ? 'Needs ' + BLD[b.req].name[mf] : b.desc, f: () => startPlace(k) }); }
    if (us.some(u => u.k !== 'w') || !L.length) L.push({ h: 'A', n: amove ? 'Pick a target' : 'Attack move', sm: 1, on: amove, desk: 1, f: () => { amove = !amove; sig = ''; } }); L.push({ h: 'S', n: 'Stop', sm: 1, f: () => order({ c: 'stop', u: units().map(u => u.id) }) }); return L;
  }
  const b = o[0]; if (!b || !isB(b)) return L; if (b.con) return [{ h: 'X', n: 'Cancel building', sm: 1, f: () => order({ c: 'cancel', b: b.id }) }]; const d = BLD[b.k], same = o.filter(q => q.k === b.k && !q.con);
  const make = (k, h, n, i, desc) => { const j = G.job(b, k); L.push({ h, n, i, c: j.cost, dis: !!j.no, tip: j.no || desc, f: () => { const q = same.map(a => G.m.get(a.id)).filter(a => a && !G.job(a, k).no).sort((a, c) => a.q.length - c.q.length)[0], jj = q && G.job(q, k); if (!q) return; if (q.q.length >= 6) { toast('Queue is full'); return snd('bad'); } if (!G.can(me, jj.cost)) { toast('Not enough resources'); return snd('bad'); } order({ c: 'train', b: q.id, k }); snd('ack'); } }); };
  (d.train || []).forEach((k, i) => make(k, 'QWE'[i], (k === 'h' && G.S.P[me].hero.st === 2 ? 'Revive ' : '') + UNITS[k][mf].name, [k, 0], UNITS[k][mf].desc)); if (b.k === 'hq' && b.lv < 2) make('lv2', 'U', 'Upgrade to level 2', null, 'Unlocks ' + UNITS.x[mf].name + ', more health, +20 population');
  (d.ups || []).forEach((k, i) => { const l = G.S.P[me].up[k]; make(k, 'QW'[i], UPS[k].name[mf] + (l < UPMAX ? ' ' + 'I'.repeat(l + 1) : ' max'), null, UPS[k].desc); });
  if (b.q && b.q.length) L.push({ h: 'X', n: 'Cancel last', sm: 1, f: () => order({ c: 'cancel', b: b.id }) }); return L;
}
function hint() {
  if (gone) return 'You are watching'; if (net || G.S.tick > 6000) return ''; const B = G.S.E.filter(e => e.o === me && isB(e)), k = q => B.some(b => b.k === q), w = G.S.E.filter(e => e.o === me && e.k === 'w').length, hq = B.find(b => b.k === 'hq');
  if (w < 8 && hq && !hq.q.length) return `Tap the ${BLD.hq.name[mf]} and train more ${UNITS.w[mf].name}`; if (!k('house')) return `Select a ${UNITS.w[mf].name} and build a ${BLD.house.name[mf]} for more population`; if (!k('barracks')) return `Next: build ${BLD.barracks.name[mf]} to train an army`; if (!G.S.P[me].hero.st && hq && G.has(me, 'barracks') && !hq.q.includes('h')) return `Summon your hero ${UNITS.h[mf].name} at the ${BLD.hq.name[mf]}`; if (!G.S.E.some(e => e.o === me && e.k === 'w' && e.res === 2)) return 'Send a few workers to the blue ore'; if (!k('forge')) return `Build a ${BLD.forge.name[mf]} to unlock level 2 and the ${BLD.sanctum.name[mf]}`; if (hq && hq.lv < 2 && G.has(me, 'forge') && !hq.q.includes('lv2')) return `Upgrade the ${BLD.hq.name[mf]} to level 2 for the ${UNITS.x[mf].name}`; return '';
}
function hud() {
  if (!G) return; const P = G.S.P[me], pop = G.pop(me), L0 = sel.length; sel = sel.filter(i => G.m.get(i) && (G.m.get(i).o === me || sees(G.m.get(i)) || memo.has(i))); if (sel.length !== L0) sig = ''; if (place && !hasW()) endPlace();
  $('rg').textContent = P.r[0]; $('rw').textContent = P.r[1]; $('ro').textContent = P.r[2]; $('rp').textContent = pop.use + '/' + pop.cap; $('rp').className = pop.use >= pop.cap ? 'bad' : ''; const t = Math.floor(G.S.tick / TPS); $('clock').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); $('qIdle').firstElementChild.textContent = idles().length; const HR = P.hero, qh = HR.st === 1 ? UNITS.h[mf].name + ' ' + HR.lv : HR.st === 2 ? 'Revive hero' : ''; if ($('qHero').textContent !== qh) { $('qHero').textContent = qh; show('qHero', !!qh); $('qHero').classList.toggle('dead', HR.st === 2); } const hn = hint(); if ($('hint').textContent !== hn) $('hint').textContent = hn;
  show('panel', sel.length > 0 && !(place && touch)); if (!sel.length) { sig = ''; return; } const es = sel.map(i => G.m.get(i)), e = es[0], s = isMine(e) ? null : st(e); let h = '';
  if (isMine(e)) h = `<b>${e.k === 'gold' ? 'Gold mine' : 'Ore vein'}</b><small>${e.amt} left</small>`;
  else if (es.length > 1) { const c = {}; es.forEach(q => c[q.k] = (c[q.k] || 0) + 1); h = '<b>' + es.length + (isU(e) ? ' units' : ' buildings') + '</b><small>' + Object.keys(c).map(k => c[k] + ' ' + (UNITS[k] ? UNITS[k][e.f].name : BLD[k].name[e.f])).join(', ') + '</small>'; }
  else { const u = isU(e), up = G.S.P[e.o].up; h = `<b>${u ? s.name : s.name[e.f]}${e.k === 'h' || (e.k === 'hq' && !e.con) ? ', level ' + e.lv : ''}</b><small>${Math.ceil(e.hp)}/${e.mx} health${s.dmg ? `, ${Math.round(s.dmg * (u ? 1 + .15 * up.a : 1) * (e.k === 'h' ? 1 + .1 * (e.lv - 1) : 1))} attack` : ''}${u ? `, ${s.arm + up.d} armour` : ''}</small>`; if (e.con) h += `<small>Under construction</small><div class="bar"><i style="width:${e.pr / s.t * 100}%"></i></div>`; else if (e.o === me && e.q && e.q.length) h += `<small>${e.blk ? 'Waiting: population full' : (e.q[0] === 'lv2' ? 'Upgrading' : UPS[e.q[0]] ? UPS[e.q[0]].name[mf] : UNITS[e.q[0]][mf].name) + (e.q.length > 1 ? ' +' + (e.q.length - 1) : '')}</small><div class="bar"><i style="width:${e.pr / (e.jt || 1) * 100}%"></i></div>`; else if (e.k === 'h' && e.o === me) { const q = G.S.P[me].hero; h += q.lv < HMAX ? `<small>${q.xp}/${xpNeed(q.lv)} experience</small><div class="bar xp"><i style="width:${q.xp / xpNeed(q.lv) * 100}%"></i></div>` : '<small>Maximum level</small>'; } else h += `<small class="ds">${s.desc}</small>`; }
  h += '<button data-x>Deselect</button>'; if (hud.h !== h) { hud.h = h; $('info').innerHTML = h; }
  const L = cmdList().filter(c => !(c.desk && touch)), g = sel.join() + touch + L.map(c => c.n + (c.sub || '') + (c.dis ? 1 : 0) + (c.c ? c.c.map((v, i) => P.r[i] < v ? 1 : 0).join('') : '')).join('|'); if (g === sig) { hud.L = L; return; } sig = g; hud.L = L; const box = $('cmds'); box.textContent = '';
  L.forEach((c, i) => { const b = document.createElement('button'); b.className = c.sm ? 'sm' : c.skill ? 'skill' : ''; b.dataset.k = c.h; b.title = c.tip || c.n; b.innerHTML = `<u>${c.h}</u>`; if (c.i) b.appendChild(icon(...c.i)); b.insertAdjacentHTML('beforeend', `<span>${c.n}</span>` + (c.c ? cost(c.c) : '') + (c.sub ? `<span class="cost">${c.sub}</span>` : '')); if (c.dis) b.style.opacity = .42; b.onclick = () => { audio(); const q = hud.L[i]; if (q.dis) { toast(q.tip); snd('bad'); } else q.f(); }; box.appendChild(b); });
}
$('info').addEventListener('click', e => { if (e.target.dataset.x !== undefined) setSel([], 1); });
function togglePause(on) { if (!G || over) return; if (gone) { show('end', true); return; } paused = on === undefined ? !paused : on; show('pause', paused); last = performance.now(); }
$('bMenu').onclick = () => togglePause(); $('pBack').onclick = () => togglePause(false); const sl = () => $('pSnd').textContent = 'Sound: ' + (muted ? 'off' : 'on'); sl(); $('pSnd').onclick = () => { muted = !muted; store.set('mute', muted ? '1' : '0'); sl(); };
$('pGive').onclick = () => { if ($('pGive').dataset.s) { delete $('pGive').dataset.s; $('pGive').textContent = 'Surrender'; order({ c: 'give' }); togglePause(false); } else { $('pGive').dataset.s = 1; $('pGive').textContent = 'Tap again to surrender'; setTimeout(() => { delete $('pGive').dataset.s; $('pGive').textContent = 'Surrender'; }, 3000); } }; $('pQuit').onclick = () => { save(); quit(); }; $('eM').onclick = () => quit(); $('eW').onclick = () => { show('end', false); toast('Watching. Menu brings this back.'); }; $('wQuit').onclick = () => quit();

// ==================================================================== online play
const PRE = 'wingsbrim-', token = (() => { let t = store.get('tok'); if (!t) { t = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('tok', t); } return t; })();
class Net {
  constructor(host) { this.host = host; this.peer = null; this.c = null; this.buf = new Map(); this.q = []; this.sys = []; this.hs = new Map(); this.slots = null; this.ok = this.heard = performance.now(); }
  // ----- host: slots[i] = player i {f: faction, k: device token or null, c: connection, t: last heard, bot}
  all(m) { if (this.slots) for (const s of this.slots) this.to(s, m); }
  to(s, m) { try { if (s.c && s.c.open) s.c.send(m); } catch (e) { } }
  lobby() { this.slots.forEach((s, i) => this.to(s, { t: 'lobby', map: this.map, you: i, slots: this.slots.map((q, j) => ({ f: q.f, h: j === 0 ? 2 : q.k ? 1 : 0 })) })); if (this.host) room(this.map, 0, this.slots.map((q, j) => ({ f: q.f, h: j === 0 ? 2 : q.k ? 1 : 0 }))); }
  want(i, f) { if (![0, 1, 2].includes(f)) return; const s = this.slots, j = s.findIndex(q => q.f === f); if (j === i) return; if (j < 0) s[i].f = f; else if (!s[j].k) { s[j].f = s[i].f; s[i].f = f; } }
  enter(c) {
    c.on('data', m => {
      if (!m || typeof m !== 'object') return; let i = this.slots.findIndex(s => s.c === c);
      if (m.t === 'hi') {
        if (m.v !== VER) { c.send({ t: 'old' }); return; } i = this.slots.findIndex((s, j) => j && s.k === m.k); if (i < 0 && !this.on) i = this.slots.findIndex(s => !s.k); if (i < 0) { c.send({ t: 'full' }); return; }
        const s = this.slots[i], back = s.k === m.k, was = s.c; s.k = m.k; s.c = c; if (was && was !== c) try { was.close(); } catch (e) { } s.t = performance.now(); if (!this.on) { if (!back) this.want(i, m.f); this.lobby(); snd('sel'); } else { if (s.bot) { s.bot = 0; this.sys.push({ p: i, ai: -1 }); } this.q[i] = []; toast(FACTIONS[s.f] + ' player is back'); this.sync(i); } return;
      }
      if (i < 1) return; const s = this.slots[i]; s.t = performance.now();
      if (m.t === 'pick' && !this.on) { this.want(i, m.f); this.lobby(); } else if (m.t === 'c' && Array.isArray(m.c) && this.on) { if (this.q[i].length < 200) this.q[i].push(...m.c.slice(0, 60)); } else if (m.t === 'h' && this.on) { const h = this.hs.get(m.n); if (h !== undefined && h !== m.h) { console.warn('desync at', m.n, '- re-syncing player', i); this.sync(i); } }
      else if (m.t === 'need' && this.on) { const now = performance.now(); if (now - (s.ns || 0) > 2000) { s.ns = now; this.sync(i); } } else if (m.t === 'bye') { s.c = null; s.k = this.on ? 'left' : null; if (this.on) this.sys.push({ p: i, give: 1 }); else this.lobby(); }
    });
    c.on('close', () => { const s = this.slots.find(s => s.c === c); if (!s) return; s.c = null; if (!this.on) { s.k = null; this.lobby(); } }); c.on('error', () => { });
  }
  mk() { if (typeof Peer === 'undefined') return; const p = this.peer = new Peer(PRE + this.code.toLowerCase()); this.up = performance.now(); p.on('connection', c => this.enter(c)); p.on('error', () => { }); }
  start() { const s = this.slots, ai = s.map(q => q.k ? -1 : opt.lv); this.on = true; this.q = s.map(() => []); pre = null; begin(new Game({ map: this.map, seed: Math.floor(Math.random() * 4294967295), F: s.map(q => q.f), ai }), 0, this); s.forEach((q, i) => { if (i) { q.bot = q.k ? 0 : 1; q.t = performance.now(); this.sync(i); } }); }
  sync(i) { this.to(this.slots[i], { t: 'sync', you: i, s: G.serialize() }); }
  // ----- every tick
  turn() {
    if (!this.host) { if (pend.length) { this.send({ t: 'c', c: pend }); pend = []; } const n = G.S.tick + 1, t = this.buf.get(n); if (t) this.buf.delete(n); return t; }
    const c = this.q.map(q => q.splice(0, 40)); c[0] = pend.splice(0, 40); const t = { t: 't', n: G.S.tick + 1, c, s: this.sys }; this.sys = []; for (const q of this.slots) if (q.c) { const k = q.c.step || 1; if (k < 2) this.to(q, t); else { (q.out || (q.out = [])).push(t); if (q.out.length >= k) { this.to(q, { t: 'ts', l: q.out }); q.out = []; } } } return t;
  }
  after() { const t = G.S.tick; this.ok = performance.now(); if (t % 50 === 0) { const h = G.hash(); if (this.host) { this.hs.set(t, h); for (const k of this.hs.keys()) if (k < t - 1500) this.hs.delete(k); } else this.send({ t: 'h', n: t, h }); } }
  watch(now) {
    if (this.host) { this.slots.forEach((s, i) => { if (i && !s.bot && s.k !== 'left' && now - s.t > 20000 && !G.S.P[i].out) { s.bot = 1; this.sys.push({ p: i, ai: 1 }); toast(FACTIONS[s.f] + ' player lost connection. The computer takes over.'); } }); return; }
    if (now - (this.pt || 0) > 2000) { this.pt = now; this.send({ t: 'p' }); } const late = now - this.ok; if ((late > 2500 || (late > 700 && this.buf.size > 5)) && now - (this.nt || 0) > 3000) { this.nt = now; this.send({ t: 'need' }); } show('wait', late > 2500 && !over); if (late > 2500) { $('wTxt').textContent = this.c && this.c.open && now - this.heard < 8000 ? 'Connection is slow.' : 'Trying to reach the host again. Their screen may be off.'; if (now - (this.retry || 0) > 7000 && (!this.c || !this.c.open || now - this.heard > 8000)) { this.retry = now; this.dial(); } }
  }
  // ----- guest
  send(m) { try { if (this.c && this.c.open) this.c.send(m); } catch (e) { } }
  dial() {                                                              // ways in: 0 = direct, 1.. = relay brokers. Keep the one that worked.
    const old = this.c; this.c = null; if (old) try { old.close(); } catch (e) { } if (this.way === undefined) this.way = 0; else if (!this.good) this.way = (this.way + 1) % (1 + Relay.count); this.good = false;
    if (!this.way && (!this.peer || !this.peer.open)) this.way = 1; let c; try { c = this.way ? Relay.join(this.code, this.way - 1) : this.peer.connect(PRE + this.code.toLowerCase(), { reliable: true }); } catch (e) { } if (!c) return;
    this.c = c; const hi = () => { if (this.c === c) c.send({ t: 'hi', v: VER, k: token, f: opt.f }); }; c.on('open', hi); c.on('data', m => { if (this.c === c) { this.good = true; this.msg(m); } }); c.on('close', () => { if (this.c === c) this.c = null; }); c.on('error', () => { });
  }
  seek() {                                                              // lobby: keep trying until the host answers
    const t0 = performance.now(); let at = 0; const go = () => {
      if (pre !== this || G) { clearInterval(tm); return; } const now = performance.now(), s = (now - t0) / 1000;
      if (this.in) { if (now - (this.lp || 0) > 2000) { this.lp = now; this.send({ t: 'p' }); } if (this.c && this.c.open) return; }
      if (!at && this.peer && !this.peer.open && s < 3) return;                // give the direct route a fair chance first
      if (now - at > (this.way ? 6000 : 5000)) { if (s > 180 && !this.in) { clearInterval(tm); this.kill(); $('status').textContent = 'Could not reach room ' + this.code + '. Ask the host to open a new room.'; return; } at = now; this.dial(); }
      if (!this.in) $('status').textContent = s < 14 ? 'Joining ' + this.code + '...' : 'Still trying (' + Math.round(s) + ' s). Check the code, and ask the host to keep the game open on screen.';
    }, tm = setInterval(go, 500);
  }
  msg(m) {
    if (!m || typeof m !== 'object') return; this.heard = performance.now();
    if (m.t === 'ts') { for (const t of m.l) this.msg(t); } else if (m.t === 't') { if (!G || net !== this || m.n > G.S.tick) this.buf.set(m.n, m); } else if (m.t === 'lobby') { this.in = true; room(m.map, m.you, m.slots); }
    else if (m.t === 'sync') { const g = Game.load(m.s); for (const n of this.buf.keys()) if (n <= g.S.tick) this.buf.delete(n); this.ok = performance.now(); pre = null; if (net === this && G) { G = g; prev.clear(); dirtyBase = true; sig = ''; } else begin(g, m.you, this); }
    else if (m.t === 'full') { this.kill(); quit('That room is full or already playing.'); } else if (m.t === 'old') { this.kill(); quit('Versions differ. Everyone should refresh the page.'); } else if (m.t === 'end') { if (!over) { this.kill(); net = null; quit('The host left, so the match ended.'); } }
  }
  kill() { const p = this.peer, c = this.c, y = this.relay; this.peer = this.relay = null; if (pre === this) pre = null; setTimeout(() => { if (y) y.close(); if (c) try { c.close(); } catch (e) { } try { p && p.destroy(); } catch (e) { } }, 400); }
  close() { this.host ? this.all({ t: 'end' }) : this.send({ t: 'bye' }); this.kill(); }
}
let pre = null;
function room(map, you, slots) {                                        // lobby: who is in, which faction everyone plays
  show('menu', false); show('room', true); $('status').textContent = ''; const n = pre || net; if (!n) return; $('rcode').textContent = n.code; $('rMap').textContent = MAPS[map].name + ' map, ' + slots.length + ' players';
  $('rSl').innerHTML = slots.map((s, i) => `<div class="slot f${s.f}"><b>${FACTIONS[s.f]}</b><span>${i === you ? 'You' : s.h === 2 ? 'Host' : s.h ? 'Friend' : n.host ? 'Empty: computer plays' : 'Waiting...'}</span></div>`).join('');
  const taken = slots.filter((s, i) => s.h && i !== you).map(s => s.f); $('rPk').innerHTML = ''; FACTIONS.forEach((q, f) => { const b = document.createElement('button'); b.textContent = q; b.disabled = taken.includes(f); b.classList.toggle('on', slots[you].f === f); b.onclick = () => { if (n.host) { n.want(0, f); n.lobby(); } else n.send({ t: 'pick', f }); }; $('rPk').appendChild(b); });
  show('rStart', n.host); $('rStart').disabled = !slots.some(s => s.h === 1); $('rTxt').textContent = n.host ? 'Send the code or link to your friends, then start when they are in.' : 'Waiting for the host to start.';
}
function host() {
  audio(); const A0 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', n = pre = new Net(true); n.code = Array.from({ length: 5 }, () => A0[Math.floor(Math.random() * A0.length)]).join(''); n.map = opt.map; const rest = [0, 1, 2].filter(f => f !== opt.f); n.slots = [{ f: opt.f, k: token }, ...rest.slice(0, opt.np - 1).map(f => ({ f, k: null }))]; $('status').textContent = ''; n.mk(); n.relay = Relay.host(n.code, c => n.enter(c)); n.lobby();
}
function join() {
  const code = $('code').value.trim().toUpperCase(); if (code.length !== 5) { $('status').textContent = 'Type the 5-letter code from your friend.'; return; } audio(); if (pre) pre.kill(); const n = pre = new Net(false); n.code = code; $('status').textContent = 'Joining ' + code + '...'; if (typeof Peer !== 'undefined') { n.peer = new Peer(); n.peer.on('error', () => { }); } n.seek();
}
// phones drop connections when the player switches apps: reconnect as soon as they are back, and keep the screen on
function revive() { const n = net || pre, now = performance.now(); if (!n) return; if (n.host) { if (n.peer && n.peer.open) n.up = now; else if (now - (n.up || 0) > 12000 && !n.slots.some(s => s.c && s.c.peerConnection && s.c.open)) { const o = n.peer; n.mk(); if (o) try { o.destroy(); } catch (e) { } } } if (n.peer && n.peer.disconnected && !n.peer.destroyed) try { n.peer.reconnect(); } catch (e) { } if (n.relay) n.relay.wake(); if (!document.hidden && navigator.wakeLock && !revive.w) { revive.w = 1; navigator.wakeLock.request('screen').then(l => l.addEventListener('release', () => revive.w = 0), () => revive.w = 0); } }
setInterval(revive, 3000); document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });
$('bHost').onclick = host; $('bJoin').onclick = join; $('code').onkeydown = e => { if (e.key === 'Enter') join(); }; $('rCancel').onclick = () => { const n = pre; if (n) n.close(); quit(); }; $('rStart').onclick = () => { if (pre && pre.host) pre.start(); };
$('rCopy').onclick = async () => { const u = location.href.split(/[?#]/)[0] + '?room=' + $('rcode').textContent; try { await navigator.clipboard.writeText(u); $('rCopy').textContent = 'Copied'; } catch (e) { $('rCopy').textContent = 'Copy failed, send the code'; } setTimeout(() => $('rCopy').textContent = 'Copy invite link', 2000); };

// ==================================================================== menu
const opt = { f: +(store.get('f') || 0), np: +(store.get('np') || 2), map: MAPS[store.get('map')] ? store.get('map') : 'small', lv: +(store.get('lv') || 0) };
function menu() {
  document.querySelectorAll('.side').forEach(b => { b.classList.toggle('on', +b.dataset.f === opt.f); b.onclick = () => { opt.f = +b.dataset.f; store.set('f', opt.f); menu(); }; });
  const seg = (id, L, key) => { $(id).innerHTML = ''; L.forEach(([v, n, d]) => { const b = document.createElement('button'); b.innerHTML = n + (d ? `<small>${d}</small>` : ''); b.classList.toggle('on', opt[key] === v); b.onclick = () => { opt[key] = v; store.set(key, v); menu(); }; $(id).appendChild(b); }); };
  seg('sNp', [[2, '2 players', 'One rival'], [3, '3 players', 'Everyone for themselves']], 'np'); seg('sMap', Object.keys(MAPS).map(k => [k, MAPS[k].name, MAPS[k].note]), 'map'); seg('sLv', [[0, 'Easy', ''], [1, 'Normal', ''], [2, 'Hard', '']], 'lv');
}
document.querySelectorAll('.side canvas').forEach((c, o) => { const x = c.getContext('2d'); [['w', 34, .75], ['m', 78, .75], ['x', 160, .92], ['h', 222, .85], ['r', 268, .75]].forEach(([k, px, s]) => x.drawImage(A.unit(k, o, 1), px - A.UW / 2 * s, 122 - A.UY * s, A.UW * s, A.UH * s)); });
$('bPlay').onclick = () => { audio(); const o = [0, 1, 2].filter(f => f !== opt.f); if (Math.random() < .5) o.reverse(); const F = [opt.f, ...o.slice(0, opt.np - 1)], at = Math.floor(Math.random() * F.length); [F[0], F[at]] = [F[at], F[0]]; begin(new Game({ map: opt.map, seed: Math.floor(Math.random() * 4294967295), F, ai: F.map((f, i) => i === at ? -1 : opt.lv) }), at); };
$('bCont').onclick = () => { audio(); try { const d = JSON.parse(store.get('save')); if (d.v !== VER) throw 0; begin(new Game(null, d.s), d.me); for (let i = 0; i < seen.length; i++) if (d.seen[i] === '1') seen[i] = 1; fog(); } catch (e) { store.set('save', null); quit('That save no longer works. Start a new game.'); } };
menu(); show('bCont', !!store.get('save')); const q = new URLSearchParams(location.search).get('room'); if (q) { $('code').value = q.toUpperCase().slice(0, 5); $('status').textContent = 'Press Join to enter your friend\'s match.'; }
requestAnimationFrame(draw);
window.DBG = { get pre() { return pre; }, get G() { return G; }, get net() { return net; }, get me() { return me; }, get sel() { return sel; }, cam, order, setSel, scr, smart, vis: () => { seen.fill(1); vis.fill(1); fogPaint(); } };
})();
