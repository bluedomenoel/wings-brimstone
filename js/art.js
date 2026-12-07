// All artwork is drawn in code (no image files) and cached to small canvases.
(function (root) {
'use strict';
const INK = '#1d1522', PI = Math.PI, TAU = PI * 2, PX = 56;             // sprite pixels per tile
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// colour along the map: 0 = deep hell, 1 = deep heaven
const ramp = (stops, t) => { t = Math.max(0, Math.min(.9999, t)) * (stops.length - 1); const i = Math.floor(t); return mix(stops[i], stops[i + 1], t - i); };
const rnd = s => { let t = (s * 2654435761) >>> 0; t ^= t >>> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; };

function S(c, fill, f, lw) { c.beginPath(); f(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw !== 0) { c.lineWidth = lw || 2.4; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
const el = (x, y, a, b, r) => c => c.ellipse(x, y, a, b === undefined ? a : b, r || 0, 0, TAU);
const poly = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
function line(c, col, w, ...p) { c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineWidth = w + 3; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
function glow(c, col, r, f) { c.save(); c.shadowColor = col; c.shadowBlur = r; f(); c.restore(); }
// feathered wing growing from (x,y); a = angle, L = length
function wing(c, x, y, a, L, col, tip) {
  c.save(); c.translate(x, y); c.rotate(a);
  S(c, tip, c => { c.moveTo(0, -3); c.quadraticCurveTo(-L * .45, -L * .38, -L, -L * .12); c.quadraticCurveTo(-L * .86, L * .1, -L * .72, L * .1); c.quadraticCurveTo(-L * .66, L * .26, -L * .48, L * .22); c.quadraticCurveTo(-L * .36, L * .36, -L * .22, L * .26); c.quadraticCurveTo(-L * .06, L * .2, 0, 4); c.closePath(); }, 2);
  S(c, col, c => { c.moveTo(0, -2); c.quadraticCurveTo(-L * .42, -L * .32, -L * .86, -L * .1); c.quadraticCurveTo(-L * .45, L * .12, 0, 3); c.closePath(); }, 0); c.restore();
}
function batwing(c, x, y, a, L, col) { c.save(); c.translate(x, y); c.rotate(a); S(c, col, c => { c.moveTo(0, 0); c.lineTo(-L * .45, -L * .5); c.lineTo(-L, -L * .3); c.quadraticCurveTo(-L * .82, -L * .02, -L * .84, L * .2); c.quadraticCurveTo(-L * .6, 0, -L * .5, L * .28); c.quadraticCurveTo(-L * .3, .04 * L, -L * .16, L * .3); c.closePath(); }, 2.2); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); for (const q of [[-.84, .2], [-.5, .28]]) { c.moveTo(-L * .45, -L * .5); c.lineTo(L * q[0], L * q[1]); } c.stroke(); c.restore(); }
function halo(c, x, y, r) { glow(c, '#ffe27a', 8, () => { c.beginPath(); c.ellipse(x, y, r, r * .36, 0, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#ffe27a'; c.stroke(); }); }

// ---------- units: origin at the feet, facing right, f = animation phase -1..1, s = step -1..1 ----------
const U = {
  w0(c, f, s) {                                                        // Seraphim: six wings
    const b = f * .22; wing(c, -2, -30, .75 + b, 30, '#fff', '#ffd98a'); wing(c, -2, -24, .05 + b, 33, '#fff', '#ffc96b'); wing(c, -2, -18, -.7 + b, 26, '#fff', '#ffd98a');
    S(c, '#fff7e6', c => { c.moveTo(-8, -28); c.lineTo(9, -28); c.lineTo(12, -2 + s); c.quadraticCurveTo(0, 4, -12, -2 - s); c.closePath(); }); line(c, '#e6a83a', 2.5, -9, -15, 10, -15);
    line(c, '#f2c79a', 4, 4, -24, 15, -18 - f * 3); S(c, '#f2c79a', el(1, -36, 9)); S(c, '#e8b94e', c => { c.arc(0, -38, 9.5, PI * .95, PI * 1.95); c.quadraticCurveTo(0, -38, -9, -35); }, 1.8); c.fillStyle = INK; c.fillRect(4, -37, 2.5, 4); halo(c, 0, -51, 10);
  },
  w1(c, f, s) {                                                        // Beelzebul: the fly lord
    line(c, '#3a2b33', 2, -6, -8, -10, 1 + s * 2); line(c, '#3a2b33', 2, 2, -8, 2, 2 - s * 2); line(c, '#3a2b33', 2, 9, -10, 13, 1 + s * 2);
    S(c, '#4d5b2a', el(-9, -17, 15, 11, -.25)); c.strokeStyle = '#8fa83e'; c.lineWidth = 2.5; for (const x of [-16, -10, -4]) { c.beginPath(); c.ellipse(x, -17, 3, 9, -.2, -PI / 2, PI / 2); c.stroke(); }
    c.globalAlpha = .75; S(c, '#e6d9ff', el(-12, -32, 18, 7, .55 + f * .3), 1.6); S(c, '#cdbcf0', el(-4, -34, 16, 6, .95 + f * .3), 1.6); c.globalAlpha = 1;
    S(c, '#5a3a45', el(6, -20, 10, 10)); S(c, '#3a2830', el(14, -27, 9, 8)); glow(c, '#ff3b2e', 8, () => S(c, '#ff4a35', el(17, -29, 6, 6.5), 1.8)); c.fillStyle = '#ffb199'; c.fillRect(17, -33, 3, 3); line(c, '#3a2830', 1.5, 20, -22, 24, -17); S(c, '#f0b93a', poly(7, -34, 6, -43, 10, -39, 13, -45, 16, -39, 20, -42, 19, -34), 1.8);
  },
  m0(c, f, s) {                                                        // Power: armoured guardian
    wing(c, -5, -32, .55 + f * .12, 27, '#fff', '#b9d4f5'); line(c, '#8593ad', 5, -4, -12, -6 - s * 5, 0); line(c, '#a9b7cf', 5, 5, -12, 6 + s * 5, 0);
    S(c, '#dfe8f5', c => { c.moveTo(-11, -34); c.lineTo(11, -34); c.lineTo(10, -10); c.lineTo(-10, -10); c.closePath(); }); S(c, '#3e78c9', poly(-10, -16, 10, -16, 12, -6, 0, -3, -12, -6), 2);
    c.save(); c.translate(10, -24); c.rotate(-.5 + f * .7); line(c, '#e9f1ff', 4, 4, 0, 30, -14); line(c, '#d9a637', 3, 5, -7, 11, 3); c.restore();
    S(c, '#e3b04a', c => { c.arc(1, -41, 10, PI, 0); c.lineTo(11, -34); c.lineTo(-9, -34); c.closePath(); }); c.fillStyle = INK; c.fillRect(3, -41, 8, 3.5); S(c, '#4f90e6', c => { c.moveTo(-3, -50); c.quadraticCurveTo(-14, -58, -17, -44); c.quadraticCurveTo(-9, -50, -1, -47); }, 1.8);
    S(c, '#e3b04a', el(8, -20, 11, 13)); S(c, '#fff6da', el(8, -20, 7, 9), 1.5); line(c, '#e3b04a', 1.5, 8, -26, 8, -14); line(c, '#e3b04a', 1.5, 4, -20, 12, -20);
  },
  r0(c, f, s) {                                                        // Cherub archer
    wing(c, -5, -22, .65 + f * .35, 21, '#fff', '#ffd1dc'); line(c, '#f4c9a4', 5, -3, -8, -4 - s * 4, 0); line(c, '#f4c9a4', 5, 4, -8, 4 + s * 4, 0);
    S(c, '#f4c9a4', el(0, -15, 10, 10)); S(c, '#fff', c => { c.moveTo(-10, -13); c.lineTo(10, -13); c.quadraticCurveTo(9, -3, 0, -3); c.quadraticCurveTo(-9, -3, -10, -13); }, 2); S(c, '#f4c9a4', el(2, -31, 11));
    S(c, '#c9772f', c => { c.arc(-3, -39, 6, 0, TAU); c.arc(5, -41, 6, 0, TAU); c.arc(-9, -33, 5, 0, TAU); }, 0); c.fillStyle = INK; c.fillRect(6, -32, 2.6, 4); c.fillStyle = '#ee8f8f'; c.fillRect(7, -26, 4, 2);
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(8, -17, 15, -1.2, 1.2); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#e0a83c'; c.stroke(); line(c, '#ffe9a0', 1.6, 2 - f * 3, -17, 28, -17); line(c, '#f4c9a4', 4, 3, -18, 12, -17);
  },
  s0(c, f) {                                                           // Throne: burning wheels within wheels
    const y = -30 + f * 2, eye = (x, yy, r) => { S(c, '#fff', el(x, yy, r, r * .75), 1.4); c.fillStyle = '#2b69c7'; c.beginPath(); c.arc(x + .8, yy, r * .45, 0, TAU); c.fill(); };
    glow(c, '#ff9d2e', 16, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + f * .25, r = 31 + (i % 2 ? 4 : 0) + f * 2; S(c, i % 2 ? '#ffd35a' : '#ff9432', el(Math.cos(a) * r, y + Math.sin(a) * r, 5, 8, a + PI / 2), 0); } });
    for (const [a, b, r] of [[28, 28, 0], [28, 11, .5 + f * .2], [28, 11, -.6 + f * .2]]) { c.beginPath(); c.ellipse(0, y, a, b, r, 0, TAU); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5.5; c.strokeStyle = '#f2c14b'; c.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + f * .25; eye(Math.cos(a) * 28, y + Math.sin(a) * 28, 4.5); } glow(c, '#fff3b0', 14, () => S(c, '#fff8d8', el(0, y, 10))); eye(0, y, 8);
  },
  e0(c, f) {                                                           // Archangel
    wing(c, -4, -44, .75 + f * .35, 58, '#fff', '#ffe09a'); wing(c, -2, -40, .1 + f * .3, 50, '#fff', '#cfe3ff'); c.save(); c.scale(-1, 1); wing(c, -2, -44, .85 + f * .35, 46, '#f3f6ff', '#ffe09a'); c.restore();
    line(c, '#8fa2c6', 5, -4, -14, -9, 4); line(c, '#a9bbdb', 5, 4, -14, 1, 6); S(c, '#f5f8ff', poly(-11, -46, 12, -46, 9, -24, 12, -8, -11, -8, -8, -24)); S(c, '#2f6fd0', poly(-9, -26, 10, -26, 14, -5, 2, -10, -12, -4)); S(c, '#e9b745', poly(-7, -45, 8, -45, 1, -33), 1.8);
    c.save(); c.translate(11, -38); c.rotate(-.25 + f * .5); glow(c, '#ff8a1e', 14, () => { S(c, '#ff9a2e', c => { c.moveTo(6, -6); c.quadraticCurveTo(24, -22, 47, -22); c.quadraticCurveTo(34, -8, 12, 4); c.closePath(); }, 0); }); line(c, '#fff4c4', 3.5, 6, -1, 38, -17); line(c, '#e9b745', 3, 4, -8, 11, 5); c.restore();
    S(c, '#f2c79a', el(1, -54, 9)); S(c, '#f0c65a', c => { c.arc(0, -57, 10, PI * .9, PI * 2); c.lineTo(-4, -50); c.lineTo(-12, -44); c.closePath(); }, 2); c.fillStyle = INK; c.fillRect(5, -55, 2.6, 4); halo(c, 0, -70, 13);
  },
  m1(c, f, s) {                                                        // Hellhound
    for (const [x, k, col] of [[-13, 1, '#241a22'], [9, -1, '#241a22'], [-8, -1, '#3b2a33'], [13, 1, '#3b2a33']]) line(c, col, 5, x, -12, x + s * k * 7, 0);
    S(c, '#3b2a33', c => { c.moveTo(-19, -24); c.quadraticCurveTo(0, -33, 15, -26); c.lineTo(15, -11); c.quadraticCurveTo(0, -7, -17, -12); c.closePath(); }); line(c, '#3b2a33', 3, -18, -21, -28, -30 - f * 3);
    glow(c, '#ff5a1e', 10, () => S(c, '#ff6a26', c => { c.moveTo(16, -33); for (let i = 0; i < 6; i++) { c.lineTo(11 - i * 5, -42 + i * 2.6 - (i % 2 ? 0 : 5) - f * 2); c.lineTo(8 - i * 5, -31 + i * .8); } c.closePath(); }, 0));
    S(c, '#4a343e', c => { c.moveTo(10, -34); c.lineTo(12, -44); c.lineTo(17, -36); c.quadraticCurveTo(27, -35, 34, -26 + f * 1.5); c.lineTo(22, -20); c.quadraticCurveTo(11, -20, 10, -34); }); c.fillStyle = '#fff'; c.fillRect(25, -23, 2.5, 4); c.fillRect(30, -24, 2.5, 4); glow(c, '#ffd21e', 8, () => { c.fillStyle = '#ffd94a'; c.fillRect(19, -32, 4.5, 3); });
  },
  r1(c, f, s) {                                                        // Imp
    c.beginPath(); c.moveTo(-7, -10); c.quadraticCurveTo(-24, -6, -21, -22 - f * 3); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#c53a2e'; c.stroke(); S(c, '#8c1f1c', poly(-26, -21 - f * 3, -21, -30 - f * 3, -16, -21 - f * 3), 1.5);
    line(c, '#b5322a', 4, -3, -9, -5 - s * 4, 0); line(c, '#b5322a', 4, 4, -9, 5 + s * 4, 0); S(c, '#d1443a', el(0, -16, 9, 10)); S(c, '#f07b5c', el(2, -14, 5, 6), 0); line(c, '#b5322a', 4, -5, -19, -12, -12);
    S(c, '#d1443a', el(2, -31, 11, 10)); S(c, '#f3e2c0', poly(-6, -37, -10, -49, -1, -40), 1.8); S(c, '#f3e2c0', poly(5, -40, 11, -50, 11, -37), 1.8); S(c, '#b5322a', poly(-8, -32, -18, -36, -8, -26), 1.6); c.fillStyle = '#ffe14a'; c.fillRect(4, -34, 5, 3.6); c.fillStyle = INK; c.fillRect(7, -34, 2, 3.6); c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(6, -28, 4.5, .1, 2.4); c.stroke();
    line(c, '#b5322a', 4, 6, -19, 15, -27 - f * 3); glow(c, '#ff7a1e', 12, () => { S(c, '#ff8a26', el(18, -33 - f * 3, 6.5), 0); S(c, '#fff0a0', el(18, -32 - f * 3, 3.2), 0); });
  },
  s1(c, f, s) {                                                        // Behemoth
    for (const [x, k, col] of [[-22, 1, '#33262b'], [17, -1, '#33262b'], [-14, -1, '#4b383d'], [25, 1, '#4b383d']]) line(c, col, 12, x, -18, x + s * k * 5, -3);
    S(c, '#5b454a', c => { c.moveTo(-36, -22); c.quadraticCurveTo(-34, -56, -4, -58); c.quadraticCurveTo(26, -58, 32, -34); c.lineTo(28, -14); c.quadraticCurveTo(0, -6, -33, -14); c.closePath(); }, 3);
    S(c, '#8a7468', c => { for (let i = 0; i < 5; i++) { const x = -27 + i * 12, y = -50 - (2 - Math.abs(i - 2)) * 5; c.moveTo(x - 6, y + 7); c.lineTo(x - 1, y - 9); c.lineTo(x + 7, y + 6); c.closePath(); } }, 2);
    glow(c, '#ff5a1e', 9, () => { c.strokeStyle = '#ff7a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, -34); c.lineTo(-15, -27); c.lineTo(-18, -18); c.moveTo(-6, -44); c.lineTo(2, -32); c.lineTo(-3, -22); c.lineTo(5, -15); c.moveTo(16, -42); c.lineTo(13, -30); c.stroke(); });
    S(c, '#6b5257', c => { c.ellipse(34, -31 + f * 1.5, 15, 14, .2, 0, TAU); }, 3); S(c, '#f0e2c4', c => { c.moveTo(38, -24 + f); c.quadraticCurveTo(54, -20, 55, -40 + f); c.quadraticCurveTo(47, -29, 36, -31 + f); }, 2); S(c, '#f0e2c4', poly(26, -42, 25, -58, 34, -44), 2); glow(c, '#ff3b1e', 8, () => { c.fillStyle = '#ffcf3a'; c.fillRect(37, -38 + f, 6, 4); });
  },
  e1(c, f) {                                                           // Archdemon
    batwing(c, -5, -40, .3 + f * .35, 60, '#7a1b22'); c.save(); c.scale(-1, 1); batwing(c, -5, -40, .45 + f * .35, 48, '#932630'); c.restore();
    c.beginPath(); c.moveTo(-6, -14); c.quadraticCurveTo(-26, 0, -30, -16 - f * 4); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#8c1f24'; c.stroke();
    line(c, '#7d1c22', 7, -5, -16, -10, 4); line(c, '#9a262d', 7, 5, -16, 2, 6); S(c, '#b52f34', c => { c.moveTo(-16, -48); c.lineTo(16, -48); c.lineTo(9, -14); c.lineTo(-9, -14); c.closePath(); }, 2.8); S(c, '#2a1c26', poly(-11, -22, 11, -22, 9, -10, 0, -6, -9, -10)); glow(c, '#ff8a1e', 8, () => { c.strokeStyle = '#ffa53a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, -43); c.lineTo(0, -34); c.lineTo(7, -43); c.moveTo(0, -34); c.lineTo(0, -26); c.stroke(); });
    line(c, '#b52f34', 6, 13, -43, 24, -32 - f * 3); line(c, '#b52f34', 6, -13, -43, -20, -29);
    S(c, '#b52f34', el(2, -58, 10, 11)); S(c, '#2a1c26', c => { c.moveTo(-6, -63); c.quadraticCurveTo(-22, -68, -17, -86); c.quadraticCurveTo(-12, -74, 0, -68); }, 2); S(c, '#2a1c26', c => { c.moveTo(8, -64); c.quadraticCurveTo(23, -68, 20, -86); c.quadraticCurveTo(13, -75, 3, -68); }, 2); glow(c, '#ffe14a', 8, () => { c.fillStyle = '#ffe96a'; c.fillRect(4, -60, 6, 3.4); }); c.fillStyle = '#fff'; c.fillRect(5, -52, 2.5, 4); c.fillRect(9, -52, 2.5, 4);
  },
};

// ---------- buildings: (0,0) = top-left of the footprint, w = footprint width in px; art rises above it ----------
const T = { // palettes
  0: { wall: '#f4efe2', side: '#cfc6b4', roof: '#4d86d6', roof2: '#3566b3', trim: '#edb945', glow: '#fff0a6', dark: '#5d6f96' },
  1: { wall: '#4a3a44', side: '#2f232c', roof: '#8f2b2b', roof2: '#641c21', trim: '#d8c49c', glow: '#ff7a2a', dark: '#120b10' },
};
const block = (c, p, x, y, w, h, d) => { S(c, p.side, c => c.rect(x, y, w, h)); S(c, p.wall, c => c.rect(x, y, w, h * .9)); c.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < h / 12; i++) for (let j = 0; j < w / 24; j++) c.fillRect(x + 3 + j * 24 + (i % 2) * 11, y + 9 + i * 12, 11, 2); };
const roof = (c, p, o, x, y, w, h) => { S(c, p.roof, poly(x - 6, y, x + w * .5, y - h, x + w + 6, y)); S(c, p.roof2, poly(x + w * .5, y - h, x + w + 6, y, x + w * .6, y), 0); if (o) S(c, p.trim, poly(x + w / 2 - 4, y - h + 5, x + w / 2, y - h - 15, x + w / 2 + 4, y - h + 5), 2); else glow(c, '#ffe27a', 8, () => S(c, p.trim, el(x + w / 2, y - h - 4, 5), 2)); };
const door = (c, p, x, y, w, h) => glow(c, p.glow, 14, () => S(c, p.glow, c => { c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h * .6); c.quadraticCurveTo(x, y - h * 1.25, x + w / 2, y - h * .6); c.lineTo(x + w / 2, y); c.closePath(); }));
const spike = (c, x, y, h, w) => S(c, '#d8c49c', c => { c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .4, y - h * .6, x + w * .7, y - h); c.quadraticCurveTo(x + w * .9, y - h * .4, x + w, y); c.closePath(); }, 2.2);
const column = (c, x, y, h) => { S(c, '#fffaf0', c => c.rect(x - 6, y - h, 12, h), 2); S(c, '#edb945', c => c.rect(x - 9, y - h - 5, 18, 6), 2); S(c, '#d9cfba', c => c.rect(x - 9, y - 5, 18, 6), 2); };
const cloud = (c, x, y, r) => { c.fillStyle = '#fff'; for (const [a, b, k] of [[-1, 0, .7], [0, -.25, 1], [1, 0, .75], [.3, .2, .8]]) { c.beginPath(); c.ellipse(x + a * r, y + b * r, r * k, r * k * .6, 0, 0, TAU); c.fill(); } };
const B = {
  hq(c, o, w, p) {
    if (!o) {
      for (const x of [26, 80, 144, 198]) cloud(c, x, w - 8, 24); block(c, p, 22, 60, w - 44, w - 78);
      for (const x of [34, 64, w - 64, w - 34]) column(c, x, w - 18, 100); S(c, p.trim, c => c.rect(14, 46, w - 28, 18)); roof(c, p, o, 26, 46, w - 52, 62); for (const x of [26, w - 26]) { S(c, p.wall, c => c.rect(x - 15, -2, 30, 60)); roof(c, p, o, x - 15, -2, 30, 44); }
      door(c, p, w / 2, w - 18, 50, 82); c.strokeStyle = p.trim; c.lineWidth = 3; for (const x of [-14, -5, 5, 14]) { c.beginPath(); c.moveTo(w / 2 + x, w - 20); c.lineTo(w / 2 + x, w - 78); c.stroke(); } glow(c, '#fff3b0', 22, () => S(c, '#fff8d2', el(w / 2, 22, 13))); S(c, '#f0b93a', el(w / 2, 22, 6), 0);
    } else {
      S(c, '#2a1e26', c => { c.moveTo(6, w - 6); c.quadraticCurveTo(0, 40, 46, 4); c.lineTo(66, 22); c.lineTo(w / 2, -32); c.lineTo(w - 66, 22); c.lineTo(w - 46, 4); c.quadraticCurveTo(w, 40, w - 6, w - 6); c.closePath(); }, 3); S(c, '#43323c', c => { c.moveTo(22, w - 12); c.quadraticCurveTo(20, 56, 60, 34); c.lineTo(w / 2, 0); c.lineTo(w - 60, 34); c.quadraticCurveTo(w - 20, 56, w - 22, w - 12); c.closePath(); }, 0);
      spike(c, 34, 22, 62, 11); c.save(); c.translate(w, 0); c.scale(-1, 1); spike(c, 34, 22, 62, 11); c.restore();
      glow(c, '#ff5a1e', 26, () => S(c, '#ff6b22', c => { c.ellipse(w / 2, w * .62, 66, 56, 0, 0, TAU); }, 3)); S(c, '#ffb13a', el(w / 2, w * .66, 46, 36), 0); S(c, '#fff0a0', el(w / 2, w * .7, 24, 17), 0);
      S(c, '#f0e2c4', c => { for (let i = 0; i < 7; i++) { const x = w / 2 - 54 + i * 18, u = Math.abs(i - 3) * 6; c.moveTo(x - 8, w * .62 - 50 + u); c.lineTo(x, w * .62 - 22 + u); c.lineTo(x + 8, w * .62 - 50 + u); c.closePath(); if (i % 2 === 0) { c.moveTo(x - 8, w * .62 + 52 - u); c.lineTo(x, w * .62 + 28 - u); c.lineTo(x + 8, w * .62 + 52 - u); c.closePath(); } } }, 2);
      for (const x of [70, w - 70]) glow(c, '#ffe14a', 12, () => S(c, '#ffd23a', c => { c.moveTo(x - 17, 42); c.quadraticCurveTo(x, 22, x + 17, 42); c.quadraticCurveTo(x, 50, x - 17, 42); }, 2));
    }
  },
  house(c, o, w, p) {
    if (!o) { for (const x of [22, 56, 90]) cloud(c, x, w - 12, 20); for (const x of [26, w - 26]) column(c, x, w - 18, 48); S(c, p.trim, c => c.rect(14, w - 78, w - 28, 10)); roof(c, p, o, 20, w - 78, w - 40, 34); glow(c, '#ffe27a', 18, () => S(c, '#fff3bf', el(w / 2, w - 40, 11))); }
    else { S(c, '#2a1e26', el(w / 2, w - 34, 48, 28), 3); glow(c, '#ff5a1e', 14, () => S(c, '#8f2416', el(w / 2, w - 36, 35, 18), 2)); for (const [x, h] of [[16, 46], [34, 62]]) spike(c, x, w - 22, h, 8); c.save(); c.translate(w, 0); c.scale(-1, 1); for (const [x, h] of [[16, 46], [34, 62]]) spike(c, x, w - 22, h, 8); c.restore(); S(c, '#efe2c6', el(w / 2, w - 42, 15, 14)); S(c, '#efe2c6', c => c.rect(w / 2 - 8, w - 33, 16, 9), 2); c.fillStyle = INK; c.fillRect(w / 2 - 9, w - 46, 7, 8); c.fillRect(w / 2 + 2, w - 46, 7, 8); }
  },
  store(c, o, w, p) {
    block(c, p, 12, 34, w - 24, w - 44); if (!o) { roof(c, p, o, 12, 34, w - 24, 34); } else { S(c, p.roof, poly(6, 36, 20, 8, w - 20, 8, w - 6, 36)); for (const x of [22, 48, 78]) spike(c, x, 12, 20, 5); }
    S(c, '#8a5a30', c => c.rect(22, w - 40, 40, 26)); S(c, '#f5c342', c => { c.moveTo(22, w - 40); c.quadraticCurveTo(42, w - 60, 62, w - 40); }, 2); S(c, '#b8793f', c => c.rect(22, w - 30, 40, 5), 1.5); S(c, '#b8793f', c => { for (const y of [0, 10]) c.rect(68, w - 34 + y, 32, 9); }, 2);
  },
  barracks(c, o, w, p) {
    block(c, p, 14, 48, w - 28, w - 62);
    if (!o) { roof(c, p, o, 14, 48, w - 28, 52); for (const x of [26, w - 26]) column(c, x, w - 14, 78); door(c, p, w / 2, w - 14, 36, 54); for (const x of [46, w - 46]) S(c, '#4d86d6', poly(x - 8, 66, x + 8, 66, x + 8, 100, x, 92, x - 8, 100), 2); c.strokeStyle = p.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2 - 12, 34); c.quadraticCurveTo(w / 2 - 12, 12, w / 2, 16); c.quadraticCurveTo(w / 2 + 12, 12, w / 2 + 12, 34); c.stroke(); }
    else { S(c, p.roof, poly(6, 52, 30, 12, w - 30, 12, w - 6, 52), 3); S(c, p.roof2, poly(6, 52, 18, 32, w - 18, 32, w - 6, 52), 0); for (const x of [30, 62, 98, 130]) spike(c, x, 18, 32, 7); for (const x of [46, w - 46]) { glow(c, '#ff5a1e', 12, () => S(c, '#e04a1c', c => c.rect(x - 20, w - 60, 40, 46))); c.strokeStyle = INK; c.lineWidth = 4; for (let i = -12; i <= 12; i += 8) { c.beginPath(); c.moveTo(x + i, w - 60); c.lineTo(x + i, w - 14); c.stroke(); } } line(c, '#8d8087', 3, w / 2, 58, w / 2, 96); S(c, '#efe2c6', el(w / 2, 104, 10, 9)); c.fillStyle = INK; c.fillRect(w / 2 - 6, 101, 4, 5); c.fillRect(w / 2 + 2, 101, 4, 5); }
  },
  tower(c, o, w, p) {
    if (!o) { S(c, p.wall, poly(34, w - 10, 40, -14, w - 40, -14, w - 34, w - 10), 2.8); c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 8; i++) c.fillRect(42 + (i % 2) * 14, -2 + i * 13, 13, 2.5); S(c, p.trim, c => c.rect(30, -22, w - 60, 10)); glow(c, '#ffe88a', 26, () => S(c, '#fff6c8', el(w / 2, -36, 14))); roof(c, p, o, 36, -50, w - 72, 24); for (const x of [38, w - 38]) line(c, p.trim, 3, x, -22, x, -50); }
    else { S(c, '#33262e', c => { c.moveTo(26, w - 10); c.quadraticCurveTo(44, 40, 36, -18); c.lineTo(w - 36, -18); c.quadraticCurveTo(w - 44, 40, w - 26, w - 10); c.closePath(); }, 3); spike(c, 32, -8, 44, 8); c.save(); c.translate(w, 0); c.scale(-1, 1); spike(c, 32, -8, 44, 8); c.restore(); glow(c, '#ff5a1e', 24, () => S(c, '#ff7a26', c => { c.moveTo(w / 2 - 14, -18); c.quadraticCurveTo(w / 2 - 18, -42, w / 2, -64); c.quadraticCurveTo(w / 2 + 18, -42, w / 2 + 14, -18); c.closePath(); }, 2)); S(c, '#ffe08a', el(w / 2, -28, 6, 11), 0); glow(c, '#ff5a1e', 8, () => { c.strokeStyle = '#ff7a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2 + 4, 4); c.lineTo(w / 2 - 6, 28); c.lineTo(w / 2 + 6, 48); c.lineTo(w / 2 - 4, 80); c.stroke(); }); }
  },
  forge(c, o, w, p) {
    block(c, p, 12, 54, w - 24, w - 68); S(c, p.side, c => c.rect(w - 58, -18, 30, 76)); S(c, p.trim, c => c.rect(w - 63, -26, 40, 11)); if (!o) roof(c, p, o, 12, 54, w - 64, 42); else { S(c, p.roof, poly(6, 58, 28, 20, w - 66, 20, w - 56, 58)); for (const x of [34, 62]) spike(c, x, 24, 28, 7); }
    const g = o ? '#ff5a1e' : '#ffb63a'; glow(c, g, 20, () => S(c, g, c => { c.moveTo(26, w - 14); c.lineTo(26, w - 50); c.quadraticCurveTo(52, w - 78, 78, w - 50); c.lineTo(78, w - 14); c.closePath(); })); S(c, '#fff0a0', el(52, w - 24, 15, 9), 0); S(c, '#727b8e', c => { c.moveTo(94, w - 46); c.lineTo(146, w - 46); c.quadraticCurveTo(136, w - 34, 126, w - 34); c.lineTo(130, w - 14); c.lineTo(104, w - 14); c.lineTo(109, w - 34); c.quadraticCurveTo(98, w - 35, 94, w - 46); });
  },
  sanctum(c, o, w, p) {
    if (!o) { for (const x of [24, 84, 144]) cloud(c, x, w - 10, 26); block(c, p, 26, 62, w - 52, w - 80); for (const x of [30, 56, w - 56, w - 30]) column(c, x, w - 18, 84); S(c, p.trim, c => c.rect(16, 46, w - 32, 14)); S(c, '#f3c24e', c => { c.moveTo(34, 46); c.quadraticCurveTo(36, -18, w / 2, -22); c.quadraticCurveTo(w - 36, -18, w - 34, 46); c.closePath(); }, 2.8); c.strokeStyle = '#c98e24'; c.lineWidth = 2.5; for (const k of [-.5, 0, .5]) { c.beginPath(); c.moveTo(w / 2, -20); c.quadraticCurveTo(w / 2 + k * 70, 0, w / 2 + k * 84, 45); c.stroke(); } door(c, p, w / 2, w - 18, 40, 60); wing(c, w / 2 - 6, -28, .5, 34, '#fff', '#ffe09a'); c.save(); c.translate(w, 0); c.scale(-1, 1); wing(c, w / 2 - 6, -28, .5, 34, '#fff', '#ffe09a'); c.restore(); glow(c, '#fff3b0', 20, () => S(c, '#fff8d2', el(w / 2, -34, 10))); }
    else { for (let i = 0; i < 3; i++) S(c, ['#2a1e26', '#3a2b34', '#4d3b45'][i], poly(8 + i * 16, w - 10 - i * 20, 18 + i * 16, w - 32 - i * 20, w - 18 - i * 16, w - 32 - i * 20, w - 8 - i * 16, w - 10 - i * 20), 2.6); for (const x of [22, 48]) spike(c, x, w - 30 - x * .6, 100, 10); c.save(); c.translate(w, 0); c.scale(-1, 1); for (const x of [22, 48]) spike(c, x, w - 30 - x * .6, 100, 10); c.restore(); glow(c, '#ff3b1e', 26, () => { S(c, '#c9281c', c => { c.moveTo(w / 2 - 24, w - 72); c.quadraticCurveTo(w / 2 - 34, 40, w / 2, -8); c.quadraticCurveTo(w / 2 + 34, 40, w / 2 + 24, w - 72); c.closePath(); }, 2); }); S(c, '#ff8a2e', c => { c.moveTo(w / 2 - 13, w - 74); c.quadraticCurveTo(w / 2 - 18, 60, w / 2, 26); c.quadraticCurveTo(w / 2 + 18, 60, w / 2 + 13, w - 74); c.closePath(); }, 0); S(c, '#fff0a0', el(w / 2, w - 84, 7, 15), 0); }
  },
};

// ---------- caches ----------
const cache = {};
const UW = 170, UH = 150, UY = 122;                                     // unit sprite canvas, feet at (UW/2, UY)
function unit(k, o, fr) {
  const id = k + o + fr; if (cache[id]) return cache[id]; const c = cv(UW, UH), x = c.getContext('2d'); x.translate(UW / 2, UY);
  U[k + o](x, [0, 1, 0, -1][fr], [1, 0, -1, 0][fr]); return cache[id] = c;
}
const BTOP = 100;
function bld(k, o) { const id = 'b' + k + o; if (cache[id]) return cache[id]; const w = root.WB.BLD[k].sz * PX, c = cv(w + 24, w + BTOP + 14), x = c.getContext('2d'); x.translate(12, BTOP); x.fillStyle = 'rgba(15,8,20,.28)'; x.beginPath(); x.ellipse(w / 2 + 5, w - 14, w * .53, w * .16, 0, 0, TAU); x.fill(); B[k](x, o, w, T[o]); return cache[id] = c; }
function mine(k, low) {
  const id = 'm' + k + low; if (cache[id]) return cache[id]; const s = (k === 'gold' ? 3 : 2) * PX, c = cv(s + 20, s + 50), x = c.getContext('2d'); x.translate(10, 40); x.fillStyle = 'rgba(15,8,20,.3)'; x.beginPath(); x.ellipse(s / 2, s - 14, s * .5, s * .17, 0, 0, TAU); x.fill();
  const g = k === 'gold', A = g ? ['#7d6a58', '#9a8670'] : ['#4c4a5f', '#686680']; S(x, A[0], c => { c.moveTo(4, s - 12); c.lineTo(s * .12, s * .4); c.lineTo(s * .34, s * .12); c.lineTo(s * .6, s * .05); c.lineTo(s * .84, s * .3); c.lineTo(s - 4, s - 14); c.quadraticCurveTo(s / 2, s + 4, 4, s - 12); }, 3); S(x, A[1], poly(s * .12, s * .42, s * .34, s * .14, s * .58, s * .08, s * .46, s * .4, s * .2, s * .6), 0);
  const n = (g ? 9 : 6) - low * 3; glow(x, g ? '#ffd23a' : '#5ad7e8', 10, () => { for (let i = 0; i < n; i++) { const a = s * (.2 + .6 * rnd(i * 7 + 3)), b = s * (.34 + .46 * rnd(i * 13 + 5)), r = s * (g ? .07 : .1); S(x, g ? '#ffc933' : '#59c9dd', poly(a - r * .7, b + r, a - r * .5, b - r * .5, a, b - r * 1.5, a + r * .6, b - r * .4, a + r * .7, b + r), 2); S(x, g ? '#fff0a8' : '#c9f6ff', poly(a - r * .3, b, a, b - r * 1.2, a + r * .1, b), 0); } });
  return cache[id] = c;
}
function tree(th, v) {                                                  // th 0 (hell) .. 4 (heaven), v variant
  const id = 't' + th + v; if (cache[id]) return cache[id]; const c = cv(84, 112), x = c.getContext('2d'); x.translate(42, 98); x.fillStyle = 'rgba(15,8,20,.3)'; x.beginPath(); x.ellipse(2, 0, 25, 8, 0, 0, TAU); x.fill();
  if (th < 2) { const k = th ? '#4a3540' : '#2e222a'; line(x, k, 8, 0, 0, -2, -34); line(x, k, 5, -2, -30, -19 + v * 3, -60); line(x, k, 5, -1, -26, 16, -54 - v * 4); line(x, k, 3, -12, -48, -25, -52); line(x, k, 3, 9, -42, 25, -44); line(x, k, 4, -2, -32, 2 + v * 2, -72); glow(x, '#ff5a1e', 8, () => { for (let i = 0; i < (th ? 9 : 5); i++) S(x, th ? '#b5432e' : '#ff7a2e', el(-24 + 48 * rnd(i + v * 9 + 1), -42 - 32 * rnd(i * 3 + v + 4), th ? 6 : 2.6), th ? 1.5 : 0); }); }
  else { const A = { 2: ['#7c4a6e', '#a0638b', '#c78aa8'], 3: ['#3f7a45', '#5a9c55', '#85c070'], 4: ['#4c9a58', '#79c26a', '#ffe08a'] }[th]; line(x, '#7a5638', 8, 0, 0, 0, -24); const q = [[-15, -36, 17], [15, -38, 17], [0, -56, 20 - v], [v * 4 - 4, -38, 18]]; x.fillStyle = INK; for (const [a, b, r] of q) { x.beginPath(); x.arc(a, b, r + 2.4, 0, TAU); x.fill(); } x.fillStyle = A[0]; for (const [a, b, r] of q) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } x.fillStyle = A[1]; for (const [a, b, r] of q) { x.beginPath(); x.arc(a - 3, b - 4, r * .72, 0, TAU); x.fill(); } x.fillStyle = A[2]; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(-22 + 42 * rnd(i + v * 5 + 2), -66 + 38 * rnd(i * 7 + v + 1), th === 4 ? 3 : 2.4, 0, TAU); x.fill(); } }
  return cache[id] = c;
}
const GROUND = ['#3a2529', '#4d3030', '#62483f', '#6f6a4c', '#6d9150', '#83b45c', '#a3cf7a'], WATER = ['#ff6a1c', '#e8521e', '#8a3a66', '#4a5fae', '#3f8ed0', '#62b8ea'], SHORE = ['#22141a', '#33201f', '#4b3a38', '#6b6350', '#b9a878', '#ead9a0'];
const theme = (x, y, n) => { const t = (x + n - y) / (2 * n) + (Math.sin(x * .5 + y * .17) + Math.sin(y * .43 - x * .21)) * .018; return Math.max(0, Math.min(1, (t - .5) * 1.35 + .5)); };
const CH = 12, CP = 40;                                                 // terrain chunk: 12x12 tiles at 40 px
function chunk(S0, cx, cy) {
  const n = S0.n, c = cv(CH * CP, CH * CP), x = c.getContext('2d'), X = cx * CH, Y = cy * CH, at = (a, b) => a < 0 || b < 0 || a >= n || b >= n ? 0 : S0.T[b * n + a], h = CP / 2;
  for (let b = 0; b < CH * 2; b++) for (let a = 0; a < CH * 2; a++) { const gx = X * 2 + a, gy = Y * 2 + b, s = gy * 4099 + gx; x.fillStyle = mix(ramp(GROUND, theme(gx / 2, gy / 2, n)), rnd(s) > .5 ? '#000000' : '#ffffff', rnd(s + 7) * .03); x.fillRect(a * h, b * h, h, h); }
  for (let i = 0; i < CH * CH * 1.3; i++) {
    const s = (cy * 97 + cx) * 1009 + i, a = rnd(s) * CH * CP, b = rnd(s + 1e5) * CH * CP, th = theme(X + a / CP, Y + b / CP, n), k = rnd(s + 2e5);
    if (th > .5) { x.strokeStyle = th > .75 ? '#5f9a48' : '#55743c'; x.lineWidth = 2; x.beginPath(); for (const q of [-4, 0, 4]) { x.moveTo(a + q * .5, b); x.lineTo(a + q, b - 7); } x.stroke(); if (th > .68 && k > .6) { x.fillStyle = ['#fff', '#ffe27a', '#ffc0d6'][Math.floor(k * 30) % 3]; x.beginPath(); x.arc(a + 8, b - 5, 2.6, 0, TAU); x.fill(); } }
    else if (k > .62) { x.strokeStyle = th < .28 && k > .86 ? '#ff6a26' : 'rgba(15,6,10,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 8, b + 5); x.lineTo(a + 12, b - 2); x.lineTo(a + 22, b + 3); x.stroke(); } else if (k < .12) { x.fillStyle = '#d8c8a8'; x.fillRect(a, b, 9, 2.6); x.fillRect(a + 5, b - 3, 2.6, 8); }
  }
  for (const [pad, pal] of [[.2, SHORE], [.02, WATER]]) for (let b = -1; b <= CH; b++) for (let a = -1; a <= CH; a++) if (at(X + a, Y + b) === 2) {
    const px = (a + .5) * CP, py = (b + .5) * CP, r = CP * (.5 + pad); x.fillStyle = ramp(pal, theme(X + a, Y + b, n)); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    if (at(X + a + 1, Y + b) === 2) x.fillRect(px, py - r, CP, r * 2); if (at(X + a, Y + b + 1) === 2) x.fillRect(px - r, py, r * 2, CP); if (pal === WATER && rnd(a * 7 + b * 31 + X + Y) > .55) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 8, PI * 1.15, PI * 1.85); x.stroke(); }
  }
  return c;
}
root.ART = { unit, bld, mine, tree, chunk, theme, ramp, rnd, GROUND, WATER, PX, UW, UH, UY, BTOP, CH, CP, INK };
})(window);
