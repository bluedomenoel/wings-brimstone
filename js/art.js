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
  // ----- Wilds -----
  w2(c, f, s) {                                                        // Gnome
    line(c, '#5b4632', 5, -4, -7, -5 - s * 4, 0); line(c, '#5b4632', 5, 4, -7, 5 + s * 4, 0); S(c, '#3f7fa8', c => { c.moveTo(-10, -22); c.lineTo(10, -22); c.lineTo(11, -5); c.lineTo(-11, -5); c.closePath(); }); line(c, '#3b2a1c', 2.5, -10, -11, 10, -11); c.fillStyle = '#f2c14b'; c.fillRect(-2, -13, 5, 5);
    S(c, '#f2c19a', el(1, -27, 9, 8)); S(c, '#f5f1e6', c => { c.moveTo(-8, -27); c.quadraticCurveTo(-7, -8, 3, -7); c.quadraticCurveTo(12, -10, 11, -27); c.quadraticCurveTo(2, -19, -8, -27); }, 2); S(c, '#e8a07a', el(7, -27, 4, 3.4), 1.6); c.fillStyle = INK; c.fillRect(3, -32, 2.6, 3.4);
    S(c, '#d8402f', c => { c.moveTo(-11, -31); c.quadraticCurveTo(-8, -50, -13 - f * 2, -61); c.quadraticCurveTo(8, -52, 12, -32); c.closePath(); }); line(c, '#8a6238', 2.5, 12, -6, 18, -27 - f * 3); S(c, '#b9c2cc', c => { c.moveTo(8, -28 - f * 3); c.quadraticCurveTo(18, -38 - f * 3, 29, -25 - f * 3); c.quadraticCurveTo(18, -30 - f * 3, 8, -28 - f * 3); }, 2);
  },
  m2(c, f, s) {                                                        // Unicorn
    for (const [x, k, q] of [[-14, 1, '#d3cfe6'], [9, -1, '#d3cfe6'], [-9, -1, '#f8f5ff'], [14, 1, '#f8f5ff']]) line(c, q, 4.5, x, -14, x + s * k * 7, 0);
    c.beginPath(); c.moveTo(-18, -27); c.quadraticCurveTo(-34, -26, -30, -6 - f * 3); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5.5; c.strokeStyle = '#c77dff'; c.stroke();
    S(c, '#f8f5ff', c => { c.moveTo(-20, -28); c.quadraticCurveTo(0, -35, 16, -30); c.lineTo(17, -14); c.quadraticCurveTo(0, -9, -19, -14); c.closePath(); }); S(c, '#f8f5ff', poly(7, -27, 16, -52, 25, -47, 18, -19)); S(c, '#f8f5ff', c => { c.moveTo(14, -53); c.quadraticCurveTo(24, -58, 36, -43 + f); c.quadraticCurveTo(34, -36, 27, -38); c.lineTo(17, -42); c.closePath(); });
    S(c, '#c77dff', c => { c.moveTo(20, -57); c.quadraticCurveTo(6, -60, 2, -42); c.quadraticCurveTo(0, -32, 5, -24); c.quadraticCurveTo(10, -38, 18, -48); c.closePath(); }, 2); glow(c, '#ffe27a', 8, () => S(c, '#ffd75a', poly(22, -55, 38, -73, 28, -52), 2)); c.fillStyle = INK; c.fillRect(24, -49, 3, 4);
  },
  r2(c, f, s) {                                                        // Elf
    S(c, '#1f5a45', c => { c.moveTo(-5, -33); c.quadraticCurveTo(-19, -18, -16 - s * 2, -4); c.lineTo(3, -8); c.closePath(); }, 2); line(c, '#6b4a2f', 4.5, -3, -13, -4 - s * 5, 0); line(c, '#7d5838', 4.5, 4, -13, 4 + s * 5, 0); S(c, '#3fa06c', poly(-8, -33, 8, -33, 10, -10, -10, -10)); line(c, '#e0c070', 2, -8, -19, 8, -19);
    S(c, '#f3d2ac', el(1, -41, 9)); S(c, '#f3d2ac', poly(-4, -43, -18, -50, -6, -37), 1.8); S(c, '#f2e08a', c => { c.arc(0, -43, 9.6, PI * .9, PI * 1.95); c.lineTo(-3, -42); c.lineTo(-11, -26); c.closePath(); }, 2); c.fillStyle = INK; c.fillRect(5, -42, 2.6, 4); line(c, '#6fd39a', 1.6, -7, -47, 9, -46);
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(4, -25, 22, -1.15, 1.15); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#a9713c'; c.stroke(); line(c, '#b8ffe0', 1.6, 1 - f * 4, -25, 33, -25); line(c, '#f3d2ac', 4, 4, -28, 22, -25);
  },
  s2(c, f, s) {                                                        // Minotaur
    line(c, '#54341f', 8, -7, -16, -9 - s * 6, -1); line(c, '#6b4428', 8, 7, -16, 9 + s * 6, -1); S(c, '#8a5a36', c => { c.moveTo(-20, -50); c.quadraticCurveTo(0, -58, 20, -50); c.lineTo(12, -18); c.lineTo(-12, -18); c.closePath(); }, 2.8); S(c, '#7b2f3f', poly(-14, -24, 14, -24, 16, -9, 0, -5, -16, -9)); line(c, '#8a5a36', 8, -18, -47, -24, -28);
    c.save(); c.translate(20, -42); c.rotate(-.35 + f * .4); line(c, '#6b4a2f', 4, -2, 22, 10, -34); S(c, '#c3ccd6', c => { c.moveTo(9, -38); c.quadraticCurveTo(34, -46, 33, -20); c.quadraticCurveTo(22, -26, 13, -22); c.closePath(); c.moveTo(7, -38); c.quadraticCurveTo(-18, -40, -12, -16); c.quadraticCurveTo(-4, -24, 10, -22); c.closePath(); }, 2.4); c.restore(); line(c, '#8a5a36', 8, 17, -47, 24, -34);
    S(c, '#75492b', el(4, -63, 13, 12), 2.6); S(c, '#c99a6b', el(13, -58, 9, 7)); c.fillStyle = INK; c.fillRect(14, -60, 2.5, 3); c.fillRect(18, -59, 2.5, 3); c.lineWidth = 2; c.strokeStyle = '#f2c14b'; c.beginPath(); c.arc(17, -53, 4, 0, PI); c.stroke(); for (const [a, b] of [[-6, -1], [10, 1]]) S(c, '#f0e2c4', c => { c.moveTo(a, -70); c.quadraticCurveTo(a + b * 18, -70, a + b * 16, -90); c.quadraticCurveTo(a + b * 8, -78, a + b, -78); c.closePath(); }, 2.2); c.fillStyle = '#ffdf5a'; c.fillRect(6, -67, 4.5, 3.5);
  },
  e2(c, f) {                                                           // Griffin
    line(c, '#b07a38', 6, -14, -20, -22, -2); line(c, '#b07a38', 6, -8, -18, -12, 1); line(c, '#e8b23c', 4, 10, -20, 16, 0); line(c, '#e8b23c', 4, 15, -22, 23, -3); c.beginPath(); c.moveTo(-20, -30); c.quadraticCurveTo(-40, -30, -42, -14 - f * 4); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#c78d42'; c.stroke(); S(c, '#8a5426', el(-42, -12 - f * 4, 5), 2);
    c.save(); c.scale(-1, 1); wing(c, -4, -40, .9 + f * .4, 44, '#c9a06a', '#8a6238'); c.restore(); S(c, '#d09a4c', c => { c.moveTo(-24, -32); c.quadraticCurveTo(-4, -44, 16, -38); c.lineTo(17, -19); c.quadraticCurveTo(-2, -12, -22, -20); c.closePath(); }, 2.6); wing(c, 0, -38, .65 + f * .45, 62, '#e6c48c', '#9b6c3a');
    S(c, '#fbf4e4', c => { c.moveTo(6, -38); c.quadraticCurveTo(8, -62, 24, -62); c.quadraticCurveTo(36, -60, 32, -46); c.lineTo(20, -22); c.quadraticCurveTo(8, -26, 6, -38); }, 2.6); S(c, '#f0b02e', c => { c.moveTo(31, -58); c.quadraticCurveTo(47, -56, 44, -40); c.quadraticCurveTo(38, -48, 30, -47); c.closePath(); }, 2.2); S(c, '#fbf4e4', poly(12, -58, 8, -72, 20, -62), 2); c.fillStyle = INK; c.fillRect(26, -55, 4, 4);
  },
  // ----- super troops -----
  x0(c, f, s) {                                                        // Nephilim
    wing(c, -8, -62, .8 + f * .15, 46, '#fff', '#f5d27a'); line(c, '#b98a2e', 11, -8, -22, -11 - s * 5, -3); line(c, '#d9a637', 11, 9, -22, 11 + s * 5, -3); S(c, '#f2c552', c => { c.moveTo(-24, -70); c.lineTo(24, -70); c.lineTo(15, -24); c.lineTo(-15, -24); c.closePath(); }, 3); S(c, '#fffaf0', poly(-14, -66, 14, -66, 8, -38, -8, -38), 2); glow(c, '#8fd0ff', 12, () => S(c, '#9fdcff', el(0, -53, 6), 2)); S(c, '#f4efe2', poly(-17, -30, 17, -30, 21, -8, 0, -14, -21, -8)); line(c, '#d9a637', 9, -22, -64, -27, -38); for (const x of [-25, 25]) S(c, '#fff1b8', el(x, -67, 10, 9), 2.4);
    c.save(); c.translate(27, -46); c.rotate(-.15 + f * .4); line(c, '#8a6238', 5, 0, 26, 0, -34); S(c, '#e6ecf5', c => c.rect(-17, -54, 34, 22), 3); S(c, '#f2c552', c => c.rect(-19, -47, 38, 7), 2); c.restore(); line(c, '#d9a637', 9, 22, -62, 27, -44); S(c, '#f2c79a', el(1, -81, 11)); S(c, '#f2c552', c => { c.arc(0, -84, 12.5, PI, 0); c.lineTo(13, -77); c.lineTo(-13, -77); c.closePath(); }, 2.4); c.fillStyle = INK; c.fillRect(3, -83, 10, 3.5); halo(c, 0, -103, 17);
  },
  x1(c, f, s) {                                                        // Cerberus
    for (const [x, k, q] of [[-24, 1, '#1f151c'], [12, -1, '#1f151c'], [-15, -1, '#37262f'], [22, 1, '#37262f']]) line(c, q, 10, x, -24, x + s * k * 7, -2); c.beginPath(); c.moveTo(-32, -40); c.quadraticCurveTo(-52, -44, -50, -66 - f * 5); c.lineWidth = 10; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#4e7a3a'; c.stroke();
    S(c, '#37262f', c => { c.moveTo(-35, -44); c.quadraticCurveTo(-6, -64, 24, -54); c.lineTo(27, -22); c.quadraticCurveTo(-4, -12, -33, -22); c.closePath(); }, 3); glow(c, '#ff5a1e', 12, () => S(c, '#ff6a26', c => { c.moveTo(22, -60); for (let i = 0; i < 8; i++) { c.lineTo(17 - i * 6, -74 + i * 3 - (i % 2 ? 0 : 7) - f * 2); c.lineTo(13 - i * 6, -55 + i); } c.closePath(); }, 0));
    for (const [x, y, q, k] of [[8, -76, '#2c1e26', f], [40, -66, '#37262f', -f], [26, -50, '#493540', f]]) { S(c, q, c => { c.moveTo(x - 14, y + 16); c.lineTo(x - 10, y - 8); c.lineTo(x - 7, y - 19); c.lineTo(x, y - 9); c.quadraticCurveTo(x + 13, y - 8, x + 23, y + 3 + k * 2); c.lineTo(x + 10, y + 13); c.closePath(); }, 2.6); glow(c, '#ffd21e', 8, () => { c.fillStyle = '#ffd94a'; c.fillRect(x + 1, y - 4, 5, 3.6); }); c.fillStyle = '#fff'; c.fillRect(x + 11, y + 5, 3, 5); c.fillRect(x + 16, y + 4, 3, 5); }
    line(c, '#b88a3a', 3, 8, -56, 22, -30);
  },
  x2(c, f) {                                                           // Dragon
    c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(-48, -26, -66, -42 - f * 6); c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = '#2f9a68'; c.stroke(); S(c, '#f2c14b', poly(-64, -50 - f * 6, -80, -48 - f * 6, -65, -33 - f * 6), 2);
    c.save(); c.scale(-1, 1); batwing(c, -2, -48, .75 + f * .4, 60, '#1f6f5a'); c.restore(); line(c, '#267a55', 8, -10, -22, -17, -4); line(c, '#267a55', 8, 9, -22, 13, -3); S(c, '#35a872', c => { c.moveTo(-26, -38); c.quadraticCurveTo(-6, -58, 20, -48); c.quadraticCurveTo(24, -24, 6, -18); c.quadraticCurveTo(-18, -16, -26, -38); }, 3); S(c, '#e9dc9a', c => { c.moveTo(-14, -24); c.quadraticCurveTo(4, -20, 20, -42); c.quadraticCurveTo(21, -20, 4, -18); c.closePath(); }, 1.6);
    S(c, '#f2c14b', c => { for (let i = 0; i < 4; i++) { const x = -19 + i * 10, y = -47 - i * 2.2; c.moveTo(x - 4, y + 5); c.lineTo(x - 3, y - 9); c.lineTo(x + 6, y + 3); c.closePath(); } }, 1.8); S(c, '#35a872', c => { c.moveTo(10, -50); c.quadraticCurveTo(18, -72, 30, -82); c.lineTo(42, -72); c.quadraticCurveTo(30, -58, 22, -38); c.closePath(); }, 3); S(c, '#3fbd82', c => { c.moveTo(24, -86); c.quadraticCurveTo(40, -98, 64, -78 + f * 1.5); c.lineTo(62, -71 + f); c.lineTo(42, -68); c.quadraticCurveTo(26, -70, 24, -86); }, 2.8); S(c, '#f2c14b', poly(27, -88, 12, -104, 34, -94), 2); S(c, '#f2c14b', poly(34, -92, 24, -110, 42, -95), 2); glow(c, '#fff08a', 8, () => { c.fillStyle = '#ffe96a'; c.fillRect(42, -86, 6, 4.5); }); glow(c, '#7dffb0', 14, () => S(c, '#b8ffd0', el(68, -72 + f, 6 + f), 0));
    batwing(c, -2, -50, .3 + f * .45, 74, '#2b9474');
  },
  // ----- heroes -----
  h0(c, f, s) {                                                        // Michael
    wing(c, -5, -46, .8 + f * .18, 50, '#fffdf2', '#ffd35a'); wing(c, -4, -40, .15 + f * .18, 42, '#fffdf2', '#ffbf3a'); S(c, '#b3202e', c => { c.moveTo(-9, -50); c.quadraticCurveTo(-25, -24, -21 - s * 3, -4); c.lineTo(5, -8); c.closePath(); }, 2.2); line(c, '#c9922e', 6, -5, -16, -7 - s * 6, 0); line(c, '#e3b04a', 6, 6, -16, 7 + s * 6, 0);
    S(c, '#ffd968', poly(-14, -50, 14, -50, 10, -18, -10, -18), 2.6); S(c, '#fff7d8', poly(-8, -48, 8, -48, 0, -32), 1.8); S(c, '#b3202e', poly(-11, -22, 11, -22, 13, -10, 0, -14, -13, -10)); c.save(); c.translate(14, -38); c.rotate(-.35 + f * .5); glow(c, '#ffb02e', 18, () => S(c, '#ffc04a', c => { c.moveTo(4, -5); c.quadraticCurveTo(26, -28, 54, -28); c.quadraticCurveTo(38, -10, 10, 6); c.closePath(); }, 0)); line(c, '#fffbe0', 4.5, 5, -1, 44, -22); line(c, '#b3202e', 3.5, 3, -10, 11, 6); c.restore();
    S(c, '#f2c79a', el(1, -59, 10)); S(c, '#8a5426', c => { c.arc(0, -62, 11, PI * .88, PI * 2); c.lineTo(-4, -54); c.lineTo(-14, -46); c.closePath(); }, 2); S(c, '#ffd968', poly(-10, -66, -9, -77, -3, -70, 1, -80, 5, -70, 11, -77, 11, -66), 2); c.fillStyle = INK; c.fillRect(5, -60, 3, 4.5); halo(c, 0, -88, 15);
  },
  h1(c, f, s) {                                                        // Abaddon
    S(c, '#1a1018', c => { c.moveTo(-10, -52); c.quadraticCurveTo(-32, -30, -26 - s * 4, 0); c.lineTo(-14, -7); c.lineTo(-6, 1); c.lineTo(4, -10); c.closePath(); }, 2.4); line(c, '#3a2530', 8, -6, -16, -8 - s * 6, 0); line(c, '#54323c', 8, 7, -16, 8 + s * 6, 0); S(c, '#3f2833', poly(-18, -54, 18, -54, 12, -18, -12, -18), 2.8); glow(c, '#ff3b1e', 12, () => { c.strokeStyle = '#ff5a2e'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-9, -48); c.lineTo(0, -36); c.lineTo(9, -48); c.moveTo(0, -36); c.lineTo(0, -22); c.stroke(); }); for (const x of [-19, 19]) { S(c, '#6b2a30', el(x, -52, 9, 8), 2.4); S(c, '#f0e2c4', poly(x - 4, -58, x, -72, x + 5, -58), 2); }
    c.save(); c.translate(20, -36); c.rotate(-.1 + f * .45); line(c, '#2a1a20', 4, -2, 34, 4, -42); glow(c, '#ff5a1e', 12, () => S(c, '#e8e0ea', c => { c.moveTo(1, -44); c.quadraticCurveTo(34, -56, 46, -22); c.quadraticCurveTo(28, -40, 4, -34); c.closePath(); }, 2.4)); c.restore(); line(c, '#54323c', 6, 16, -48, 21, -36);
    S(c, '#d9cbb0', el(2, -64, 11, 12), 2.6); c.fillStyle = INK; c.beginPath(); c.arc(-1, -65, 3.6, 0, TAU); c.arc(8, -65, 3.8, 0, TAU); c.fill(); glow(c, '#ff3b1e', 8, () => { c.fillStyle = '#ff5a2e'; c.fillRect(-2, -66, 3, 3); c.fillRect(7, -66, 3, 3); }); c.fillStyle = INK; for (let i = 0; i < 4; i++) c.fillRect(-2 + i * 3.5, -57, 1.6, 4); S(c, '#26181f', c => { c.moveTo(-9, -70); c.quadraticCurveTo(-30, -70, -24, -94); c.quadraticCurveTo(-14, -80, -1, -75); c.moveTo(12, -70); c.quadraticCurveTo(32, -70, 27, -94); c.quadraticCurveTo(17, -80, 5, -75); }, 2.4); glow(c, '#ff5a1e', 12, () => S(c, '#ff7a2e', poly(-6, -74, -4, -88 - f * 3, 1, -78, 4, -92 - f * 2, 7, -78, 11, -87 + f * 2, 11, -73), 0));
  },
  h2(c, f) {                                                           // Titania
    for (const [a, L, q] of [[.95, 48, '#b8f5ff'], [.25, 40, '#e3c4ff']]) { c.save(); c.translate(-3, -38); c.rotate(a + f * .25); c.globalAlpha = .82; S(c, q, c => { c.moveTo(0, 0); c.quadraticCurveTo(-L * .5, -L * .55, -L, -L * .2); c.quadraticCurveTo(-L * .9, L * .2, 0, 4); }, 2); c.strokeStyle = '#ffffffaa'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(-L * .8, -L * .16); c.stroke(); c.restore(); }
    S(c, '#2f8f7a', c => { c.moveTo(-7, -44); c.lineTo(8, -44); c.quadraticCurveTo(8, -24, 18, -2); c.quadraticCurveTo(0, 6, -17, -2); c.quadraticCurveTo(-7, -24, -7, -44); }, 2.6); S(c, '#7fe0b0', c => { c.moveTo(-3, -24); c.lineTo(4, -24); c.lineTo(9, 1); c.lineTo(-8, 1); c.closePath(); }, 0); line(c, '#ffd75a', 2, -7, -27, 8, -27); line(c, '#f5d6b8', 4.5, 7, -40, 20, -38 - f * 3); line(c, '#8a6238', 3, 18, -8, 23, -60 - f * 2); glow(c, '#c77dff', 18, () => S(c, '#e6b8ff', poly(23, -80 - f * 2, 30, -68 - f * 2, 24, -58 - f * 2, 17, -68 - f * 2), 2));
    S(c, '#7b3fa0', c => { c.moveTo(-9, -60); c.quadraticCurveTo(-24, -44, -15, -22); c.quadraticCurveTo(-6, -34, 0, -50); c.closePath(); }, 2); S(c, '#f5d6b8', el(1, -55, 9.5)); S(c, '#7b3fa0', c => { c.arc(0, -57, 10.5, PI * .85, PI * 1.98); c.lineTo(-2, -54); c.closePath(); }, 2); S(c, '#f5d6b8', poly(-5, -56, -17, -62, -7, -50), 1.6); S(c, '#ffd75a', poly(-9, -64, -11, -78, -4, -69, 1, -82, 5, -69, 12, -77, 10, -63), 2); c.fillStyle = INK; c.fillRect(5, -56, 2.8, 4.5); c.fillStyle = '#e87a8a'; c.fillRect(6, -49, 4, 2);
  },
};

// ---------- buildings: (0,0) = top-left of the footprint, w = footprint width in px; art rises above it ----------
const T = { // palettes
  0: { wall: '#f4efe2', side: '#cfc6b4', roof: '#4d86d6', roof2: '#3566b3', trim: '#edb945', glow: '#fff0a6', dark: '#5d6f96' },
  2: { wall: '#8a6642', side: '#5f4329', roof: '#3f9a5c', roof2: '#2c7446', trim: '#f2c14b', glow: '#a8ffd8', dark: '#1f4a38' },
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

const leaf = (c, L, q) => { c.fillStyle = INK; for (const [x, y, r] of L) { c.beginPath(); c.arc(x, y, r + 2.6, 0, TAU); c.fill(); } c.fillStyle = q[0]; for (const [x, y, r] of L) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } c.fillStyle = q[1]; for (const [x, y, r] of L) { c.beginPath(); c.arc(x - r * .15, y - r * .2, r * .7, 0, TAU); c.fill(); } };
const GR = ['#2f8a5c', '#4fb87a'], shroom = (c, x, y, r, q) => { S(c, '#f3e8cf', c => c.rect(x - r * .28, y - r * .9, r * .56, r * .9), 2); glow(c, q, 10, () => S(c, q, c => { c.arc(x, y - r * .8, r, PI, 0); c.closePath(); }, 2.2)); c.fillStyle = '#ffffffcc'; for (const [a, b] of [[-.45, -1.1], [.1, -1.45], [.5, -1.05]]) { c.beginPath(); c.arc(x + a * r, y + b * r, r * .14, 0, TAU); c.fill(); } }, stone = (c, x, y, w, h, g) => { S(c, '#8d95a3', c => { c.moveTo(x - w / 2, y); c.lineTo(x - w * .42, y - h); c.lineTo(x + w * .3, y - h - 5); c.lineTo(x + w / 2, y); c.closePath(); }, 2.6); S(c, '#adb5c2', poly(x - w * .4, y - 3, x - w * .34, y - h + 3, x - w * .05, y - h, x - w * .1, y - 3), 0); if (g) glow(c, '#7dffc8', 10, () => { c.strokeStyle = '#a8ffe0'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - h * .75); c.lineTo(x + w * .16, y - h * .55); c.lineTo(x - w * .12, y - h * .4); c.lineTo(x + w * .08, y - h * .2); c.stroke(); }); };
const trunk = (c, x, y, w, h) => { S(c, '#7a5636', c => { c.moveTo(x - w * .75, y); c.quadraticCurveTo(x - w * .42, y - h * .3, x - w * .4, y - h); c.lineTo(x + w * .4, y - h); c.quadraticCurveTo(x + w * .42, y - h * .3, x + w * .75, y); c.quadraticCurveTo(x, y - 9, x - w * .75, y); }, 3); c.strokeStyle = '#4e3520'; c.lineWidth = 2.5; for (const k of [-.22, .05, .25]) { c.beginPath(); c.moveTo(x + w * k, y - 12); c.lineTo(x + w * k * .9, y - h * .8); c.stroke(); } };
const B2 = {                                                            // Wilds buildings grow instead of being built
  hq(c, w, p) { trunk(c, w / 2, w - 8, 118, 130); leaf(c, [[40, 62, 34], [w - 40, 62, 34], [74, 22, 40], [w - 74, 22, 40], [w / 2, -18, 46], [w / 2, 42, 44]], GR); door(c, p, w / 2, w - 12, 42, 66); for (const x of [w / 2 - 38, w / 2 + 38]) glow(c, '#ffe27a', 12, () => S(c, '#ffe88a', el(x, w - 78, 8, 10), 2)); for (const [x, y] of [[48, 84], [88, 72], [w - 86, 78], [w - 46, 88], [w / 2, 88]]) { line(c, '#4e3520', 1.5, x, y - 16, x, y); glow(c, '#ffd75a', 12, () => S(c, '#fff0a6', el(x, y + 5, 5.5), 1.6)); } shroom(c, 30, w - 8, 14, '#e0594a'); shroom(c, w - 26, w - 8, 12, '#b86be0'); },
  house(c, w, p) { shroom(c, 24, w - 12, 15, '#b86be0'); shroom(c, w - 22, w - 10, 13, '#e0594a'); S(c, '#f3e8cf', c => c.rect(w / 2 - 19, w - 62, 38, 48), 2.6); glow(c, '#ff7a5a', 10, () => S(c, '#e0594a', c => { c.ellipse(w / 2, w - 60, 44, 38, 0, PI, 0); c.closePath(); }, 3)); c.fillStyle = '#fff3e0'; for (const [a, b, r] of [[-22, -76, 6], [2, -86, 8], [24, -74, 6], [-4, -68, 4]]) { c.beginPath(); c.arc(w / 2 + a, w + b, r, 0, TAU); c.fill(); } door(c, p, w / 2, w - 14, 18, 28); },
  store(c, w, p) { trunk(c, w / 2, w - 8, 78, 62); S(c, '#d2a878', el(w / 2, w - 70, 32, 13), 2.6); c.strokeStyle = '#9a7048'; c.lineWidth = 2; for (const r of [10, 20]) { c.beginPath(); c.ellipse(w / 2, w - 70, r, r * .4, 0, 0, TAU); c.stroke(); } S(c, '#22160e', c => { c.ellipse(w / 2, w - 30, 18, 17, 0, 0, TAU); }, 2.4); S(c, '#ffc933', c => { for (const [x, y] of [[-8, -22], [2, -25], [9, -20]]) { c.moveTo(w / 2 + x + 5, w + y); c.arc(w / 2 + x, w + y, 5, 0, TAU); } }, 1.6); shroom(c, w - 18, w - 8, 10, '#5ac8d8'); },
  barracks(c, w, p) { for (const x of [26, w - 26]) trunk(c, x, w - 10, 26, 84); S(c, p.wall, c => c.rect(30, 62, w - 60, w - 76), 2.6); c.fillStyle = '#00000022'; for (let i = 0; i < 6; i++) c.fillRect(32, 72 + i * 14, w - 64, 3); leaf(c, [[30, 44, 26], [w - 30, 44, 26], [62, 26, 28], [w - 62, 26, 28], [w / 2, 10, 30]], GR); door(c, p, w / 2, w - 14, 36, 54); S(c, '#e0c070', c => { c.arc(w / 2, 62, 13, 0, PI); c.arc(w / 2, 58, 12, PI, 0, true); }, 2); for (const x of [54, w - 54]) line(c, '#f0e2c4', 3, x, 80, x, 108); },
  tower(c, w, p) { stone(c, w / 2, w - 10, 46, 96); for (const [y, q] of [[w - 34, '#e0594a'], [w - 62, '#f2c14b']]) { S(c, q, el(w / 2, y, 15, 10), 2); c.fillStyle = INK; c.fillRect(w / 2 - 8, y - 3, 4, 5); c.fillRect(w / 2 + 4, y - 3, 4, 5); } glow(c, '#c7b0ff', 24, () => S(c, '#f0e6ff', c => { c.arc(w / 2, -18, 22, .5, 5.2); c.arc(w / 2 + 9, -23, 16, 4.8, .85, true); c.closePath(); }, 2.4)); },
  forge(c, w, p) { stone(c, 32, w - 12, 34, 84, 1); stone(c, w - 30, w - 12, 34, 96, 1); S(c, '#8d95a3', poly(8, 64, 14, 44, w - 14, 38, w - 6, 60), 2.8); leaf(c, [[34, 36, 16], [w / 2, 26, 20], [w - 36, 30, 16]], GR); glow(c, '#4affb0', 20, () => S(c, '#3fd89a', el(w / 2, w - 44, 30, 22), 2.6)); S(c, '#d8ffec', el(w / 2, w - 40, 16, 10), 0); S(c, '#5d6675', c => { c.moveTo(w / 2 - 30, w - 34); c.lineTo(w / 2 + 34, w - 34); c.quadraticCurveTo(w / 2 + 22, w - 24, w / 2 + 12, w - 24); c.lineTo(w / 2 + 17, w - 8); c.lineTo(w / 2 - 17, w - 8); c.lineTo(w / 2 - 12, w - 24); c.closePath(); }, 2.4); },
  sanctum(c, w, p) { S(c, '#2c7446', el(w / 2, w - 44, w * .47, 38), 2.6); S(c, '#4fb87a', el(w / 2, w - 48, w * .4, 28), 0); for (const [x, y, h] of [[w / 2, 70, 92], [40, 84, 78], [w - 40, 84, 78]]) stone(c, x, y, 28, h, 1); glow(c, '#c77dff', 28, () => S(c, '#b86be0', el(w / 2, w - 58, 25, 34), 2.4)); S(c, '#f0d6ff', el(w / 2, w - 56, 12, 20), 0); for (const [x, h] of [[18, 62], [w - 18, 62], [56, 40], [w - 56, 40]]) stone(c, x, w - (h > 50 ? 26 : 6), 26, h, 1); },
};
// level 2 main building: crowned with floating crystals and banners
function crown(c, f, w) { const q = [['#9fdcff', '#4d86d6'], ['#ff8a2e', '#8f2b2b'], ['#c77dff', '#2f8f7a']][f]; for (const x of [10, w - 10]) { line(c, '#d9a637', 4, x, w - 8, x, w - 118); S(c, q[1], poly(x, w - 116, x + (x < w / 2 ? -26 : 26), w - 106, x, w - 88), 2.2); } for (const [x, y, r] of [[w / 2 - 46, -52, 9], [w / 2, -72, 14], [w / 2 + 46, -52, 9]]) glow(c, q[0], 18, () => S(c, q[0], poly(x, y - r * 1.5, x + r, y, x, y + r * 1.5, x - r, y), 2.4)); }

// ---------- caches ----------
const cache = {};
const UW = 190, UH = 150, UY = 126;                                     // unit sprite canvas, feet at (UW/2, UY)
function unit(k, o, fr) {
  const id = k + o + fr; if (cache[id]) return cache[id]; const c = cv(UW, UH), x = c.getContext('2d'); x.translate(UW / 2, UY);
  U[k + o](x, [0, 1, 0, -1][fr], [1, 0, -1, 0][fr]); return cache[id] = c;
}
const BTOP = 100;
function bld(k, o, lv) { const id = 'b' + k + o + (lv > 1 ? 'L' : ''); if (cache[id]) return cache[id]; const w = root.WB.BLD[k].sz * PX, c = cv(w + 24, w + BTOP + 14), x = c.getContext('2d'); x.translate(12, BTOP); x.fillStyle = 'rgba(15,8,20,.28)'; x.beginPath(); x.ellipse(w / 2 + 5, w - 14, w * .53, w * .16, 0, 0, TAU); x.fill(); if (lv > 1) crown(x, o, w); o === 2 ? B2[k](x, w, T[2]) : B[k](x, o, w, T[o]); return cache[id] = c; }
function mine(k, low) {
  const id = 'm' + k + low; if (cache[id]) return cache[id]; const s = (k === 'gold' ? 3 : 2) * PX, c = cv(s + 20, s + 50), x = c.getContext('2d'); x.translate(10, 40); x.fillStyle = 'rgba(15,8,20,.3)'; x.beginPath(); x.ellipse(s / 2, s - 14, s * .5, s * .17, 0, 0, TAU); x.fill();
  const g = k === 'gold', A = g ? ['#7d6a58', '#9a8670'] : ['#4c4a5f', '#686680']; S(x, A[0], c => { c.moveTo(4, s - 12); c.lineTo(s * .12, s * .4); c.lineTo(s * .34, s * .12); c.lineTo(s * .6, s * .05); c.lineTo(s * .84, s * .3); c.lineTo(s - 4, s - 14); c.quadraticCurveTo(s / 2, s + 4, 4, s - 12); }, 3); S(x, A[1], poly(s * .12, s * .42, s * .34, s * .14, s * .58, s * .08, s * .46, s * .4, s * .2, s * .6), 0);
  const n = (g ? 9 : 6) - low * 3; glow(x, g ? '#ffd23a' : '#5ad7e8', 10, () => { for (let i = 0; i < n; i++) { const a = s * (.2 + .6 * rnd(i * 7 + 3)), b = s * (.34 + .46 * rnd(i * 13 + 5)), r = s * (g ? .07 : .1); S(x, g ? '#ffc933' : '#59c9dd', poly(a - r * .7, b + r, a - r * .5, b - r * .5, a, b - r * 1.5, a + r * .6, b - r * .4, a + r * .7, b + r), 2); S(x, g ? '#fff0a8' : '#c9f6ff', poly(a - r * .3, b, a, b - r * 1.2, a + r * .1, b), 0); } });
  return cache[id] = c;
}
function tree(th, v) {                                                  // th 0-1 hell, 2 borderland, 3-4 heaven, 5 wilds; v variant
  const id = 't' + th + v; if (cache[id]) return cache[id]; const c = cv(84, 112), x = c.getContext('2d'); x.translate(42, 98); x.fillStyle = 'rgba(15,8,20,.3)'; x.beginPath(); x.ellipse(2, 0, 25, 8, 0, 0, TAU); x.fill();
  if (th < 2) { const k = th ? '#4a3540' : '#2e222a'; line(x, k, 8, 0, 0, -2, -34); line(x, k, 5, -2, -30, -19 + v * 3, -60); line(x, k, 5, -1, -26, 16, -54 - v * 4); line(x, k, 3, -12, -48, -25, -52); line(x, k, 3, 9, -42, 25, -44); line(x, k, 4, -2, -32, 2 + v * 2, -72); glow(x, '#ff5a1e', 8, () => { for (let i = 0; i < (th ? 9 : 5); i++) S(x, th ? '#b5432e' : '#ff7a2e', el(-24 + 48 * rnd(i + v * 9 + 1), -42 - 32 * rnd(i * 3 + v + 4), th ? 6 : 2.6), th ? 1.5 : 0); }); }
  else { const A = { 5: ['#1f6a5c', '#2f9a7c', '#c7a0ff'], 2: ['#7c4a6e', '#a0638b', '#c78aa8'], 3: ['#3f7a45', '#5a9c55', '#85c070'], 4: ['#4c9a58', '#79c26a', '#ffe08a'] }[th]; line(x, '#7a5638', 8, 0, 0, 0, -24); const q = [[-15, -36, 17], [15, -38, 17], [0, -56, 20 - v], [v * 4 - 4, -38, 18]]; x.fillStyle = INK; for (const [a, b, r] of q) { x.beginPath(); x.arc(a, b, r + 2.4, 0, TAU); x.fill(); } x.fillStyle = A[0]; for (const [a, b, r] of q) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } x.fillStyle = A[1]; for (const [a, b, r] of q) { x.beginPath(); x.arc(a - 3, b - 4, r * .72, 0, TAU); x.fill(); } x.fillStyle = A[2]; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(-22 + 42 * rnd(i + v * 5 + 2), -66 + 38 * rnd(i * 7 + v + 1), th === 4 ? 3 : 2.4, 0, TAU); x.fill(); } }
  return cache[id] = c;
}
const GC = ['#a6cf78', '#46292c', '#3c8a66'], WC = ['#62b8ea', '#f2611c', '#6a6ae0'], SC = ['#ead9a0', '#22141a', '#9db36e'], FC = ['#8fc7ff', '#ff5240', '#d58cff'], lands = new WeakMap();
function land(S0) {                                                     // how strongly each faction's realm covers a spot
  let L = lands.get(S0.HQ); if (L) return L; const n = S0.n, w = new Float32Array(n * n * 3), dom = new Uint8Array(n * n), str = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0; const i = (y * n + x) * 3, wob = 1 + Math.sin(x * .31 + y * .17) * .12 + Math.sin(y * .37 - x * .13) * .12; S0.HQ.forEach(([a, b], p) => { const d = (x - a) * (x - a) + (y - b) * (y - b) + 30, v = Math.pow(1 / d, 1.7) * (p ? 1 : wob); w[i + S0.F[p]] += v; t += v; }); for (let f = 0; f < 3; f++) { w[i + f] /= t; if (w[i + f] > str[y * n + x]) { str[y * n + x] = w[i + f]; dom[y * n + x] = f; } } }
  const R = [GC, WC, SC].map(P => P.map(hex)), col = (P, x, y) => { x = Math.max(0, Math.min(n - 1, Math.floor(x))); y = Math.max(0, Math.min(n - 1, Math.floor(y))); const i = (y * n + x) * 3; return '#' + [0, 1, 2].map(k => Math.round(R[P][0][k] * w[i] + R[P][1][k] * w[i + 1] + R[P][2][k] * w[i + 2]).toString(16).padStart(2, '0')).join(''); };
  const at = (x, y) => Math.max(0, Math.min(n - 1, Math.floor(y))) * n + Math.max(0, Math.min(n - 1, Math.floor(x)));
  L = { col, dom: (x, y) => dom[at(x, y)], str: (x, y) => str[at(x, y)], tree: (x, y) => { const f = dom[at(x, y)], s = str[at(x, y)]; return s < .56 ? 2 : f === 2 ? 5 : f ? (s > .85 ? 0 : 1) : s > .85 ? 4 : 3; } }; lands.set(S0.HQ, L); return L;
}
const CH = 12, CP = 40;                                                 // terrain chunk: 12x12 tiles at 40 px
function chunk(S0, cx, cy) {
  const n = S0.n, LD = land(S0), c = cv(CH * CP, CH * CP), x = c.getContext('2d'), X = cx * CH, Y = cy * CH, at = (a, b) => a < 0 || b < 0 || a >= n || b >= n ? 0 : S0.T[b * n + a], h = CP / 2;
  for (let b = 0; b < CH * 2; b++) for (let a = 0; a < CH * 2; a++) { const gx = X * 2 + a, gy = Y * 2 + b, s = gy * 4099 + gx; x.fillStyle = mix(LD.col(0, gx / 2, gy / 2), rnd(s) > .5 ? '#000000' : '#ffffff', rnd(s + 7) * .03); x.fillRect(a * h, b * h, h, h); }
  for (let i = 0; i < CH * CH * 1.3; i++) {
    const s = (cy * 97 + cx) * 1009 + i, a = rnd(s) * CH * CP, b = rnd(s + 1e5) * CH * CP, fa = LD.dom(X + a / CP, Y + b / CP), th = LD.str(X + a / CP, Y + b / CP), k = rnd(s + 2e5);
    if (fa !== 1) { x.strokeStyle = fa === 2 ? '#256b4c' : th > .75 ? '#5f9a48' : '#55743c'; x.lineWidth = 2; x.beginPath(); for (const q of [-4, 0, 4]) { x.moveTo(a + q * .5, b); x.lineTo(a + q, b - 7); } x.stroke(); if (th > .6 && k > .6) { x.fillStyle = (fa === 2 ? ['#d58cff', '#8affd8', '#ff9ac8'] : ['#fff', '#ffe27a', '#ffc0d6'])[Math.floor(k * 30) % 3]; x.beginPath(); x.arc(a + 8, b - 5, 2.6, 0, TAU); x.fill(); } }
    else if (k > .62) { x.strokeStyle = th > .75 && k > .86 ? '#ff6a26' : 'rgba(15,6,10,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 8, b + 5); x.lineTo(a + 12, b - 2); x.lineTo(a + 22, b + 3); x.stroke(); } else if (k < .12) { x.fillStyle = '#d8c8a8'; x.fillRect(a, b, 9, 2.6); x.fillRect(a + 5, b - 3, 2.6, 8); }
  }
  for (const [pad, pal] of [[.2, 2], [.02, 1]]) for (let b = -1; b <= CH; b++) for (let a = -1; a <= CH; a++) if (at(X + a, Y + b) === 2) {
    const px = (a + .5) * CP, py = (b + .5) * CP, r = CP * (.5 + pad); x.fillStyle = LD.col(pal, X + a, Y + b); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    if (at(X + a + 1, Y + b) === 2) x.fillRect(px, py - r, CP, r * 2); if (at(X + a, Y + b + 1) === 2) x.fillRect(px - r, py, r * 2, CP); if (pal === 1 && rnd(a * 7 + b * 31 + X + Y) > .55) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 8, PI * 1.15, PI * 1.85); x.stroke(); }
  }
  return c;
}
root.ART = { unit, bld, mine, tree, chunk, land, rnd, FC, PX, UW, UH, UY, BTOP, CH, CP, INK };
})(window);
