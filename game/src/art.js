// Lantern Lane — hand-drawn Canvas 2D scenes.
//
// Each scene is drawn by one function. The left picture calls it with an
// empty mutation set; the right picture calls it with every difference id
// of the level switched on. A mutation is a tiny branch inside the drawing
// (a colour swapped, an object skipped, an extra object added), which is
// what guarantees the pair is identical everywhere else. Animated details
// (sparkle, glow, fireflies) depend only on the shared clock `t`, so both
// panels always animate in lockstep and never fake a difference.

import { makeRng, PANEL } from './scenes.js';

// ---------- tiny drawing helpers ----------

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function line(ctx, x1, y1, x2, y2, stroke, width = 3, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.stroke();
}

function skyGrad(ctx, stops, height = PANEL) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL, height);
}

function cloud(ctx, x, y, s, colour, alpha = 0.9) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, 46 * s, 17 * s, colour);
  ellipse(ctx, x - 30 * s, y + 5 * s, 32 * s, 13 * s, colour);
  ellipse(ctx, x + 32 * s, y + 5 * s, 34 * s, 14 * s, colour);
  ellipse(ctx, x + 2 * s, y - 11 * s, 30 * s, 15 * s, colour);
  ctx.restore();
}

function gull(ctx, x, y, s, colour = '#33566b') {
  ctx.beginPath();
  ctx.arc(x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95);
  ctx.arc(x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function pine(ctx, x, baseY, h, dark = '#1d4634', light = '#2c6b4c') {
  const w = h * 0.42;
  rr(ctx, x - 4, baseY - h * 0.14, 8, h * 0.16, 3, '#5a3d26');
  for (let i = 0; i < 3; i++) {
    const tierY = baseY - h * 0.1 - i * h * 0.27;
    const tierW = w * (1 - i * 0.24);
    poly(ctx, [[x - tierW / 2, tierY], [x + tierW / 2, tierY], [x, tierY - h * 0.42]], i % 2 ? light : dark);
  }
}

function lantern(ctx, x, y, r, colour, glow = 0.35) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
  g.addColorStop(0, `rgba(255,214,140,${glow})`);
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  ellipse(ctx, x, y, r, r * 0.86, colour);
  ctx.strokeStyle = 'rgba(90,30,20,0.35)';
  ctx.lineWidth = 1.6;
  for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * Math.abs(f)), r * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rr(ctx, x - r * 0.34, y - r * 0.98, r * 0.68, r * 0.2, 2, '#7a4a21');
  rr(ctx, x - r * 0.34, y + r * 0.8, r * 0.68, r * 0.2, 2, '#7a4a21');
  line(ctx, x, y + r, x, y + r * 1.45, '#c0392b', 2.4);
  circle(ctx, x, y + r * 1.5, 3, '#e8b64c');
}

/** Seeded decoration shared by both panels (stars, sparkles, fireflies). */
export function makeDecor(levelId, seed) {
  const rng = makeRng(seed * 7919 + levelId.length * 131);
  const stars = Array.from({ length: 130 }, () => ({
    x: rng() * PANEL, y: rng() * 330, r: 0.8 + rng() * 1.9, tw: rng() * Math.PI * 2,
  }));
  const sparkles = Array.from({ length: 46 }, () => ({
    x: 16 + rng() * (PANEL - 32), y: 322 + rng() * 168, w: 8 + rng() * 22, ph: rng() * Math.PI * 2,
  }));
  const fireflies = Array.from({ length: 22 }, () => ({
    x: 40 + rng() * (PANEL - 80), y: 360 + rng() * 190, ph: rng() * Math.PI * 2, sp: 0.5 + rng(),
  }));
  const bulbs = Array.from({ length: 26 }, () => ({ ph: rng() * Math.PI * 2 }));
  return { stars, sparkles, fireflies, bulbs };
}

// ---------- level 1: Harbour Dawn ----------

function drawHarbour(ctx, mut, decor, t) {
  skyGrad(ctx, [[0, '#7ec3e8'], [0.42, '#cdeef2'], [0.62, '#ffe3b3'], [1, '#ffd9a0']], 340);
  // sun with halo
  const sunG = ctx.createRadialGradient(118, 108, 8, 118, 108, 120);
  sunG.addColorStop(0, 'rgba(255,236,170,0.95)');
  sunG.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, 260, 240);
  circle(ctx, 118, 108, 36, '#ffdf7e');
  circle(ctx, 118, 108, 30, '#ffeeb0');
  cloud(ctx, 300, 74, 1, '#ffffff', 0.92);
  cloud(ctx, 468, 52, 0.8, '#ffffff', 0.85);
  cloud(ctx, 196, 168, 0.66, '#fff6e8', 0.8);
  cloud(ctx, 520, 150, 0.55, '#ffffff', 0.7);
  // gulls (one extra on the right picture)
  gull(ctx, 262, 128, 1);
  gull(ctx, 330, 96, 0.8);
  gull(ctx, 150, 206, 0.72);
  if (mut.has('extra-gull')) gull(ctx, 392, 118, 0.95);
  // distant headland
  poly(ctx, [[0, 318], [90, 272], [210, 300], [330, 262], [450, 306], [596, 282], [596, 340], [0, 340]], '#6f9db8');
  poly(ctx, [[0, 332], [140, 300], [300, 326], [470, 302], [596, 326], [596, 350], [0, 350]], '#57849f');
  // sea
  const sea = ctx.createLinearGradient(0, 330, 0, 540);
  sea.addColorStop(0, '#3d9db8');
  sea.addColorStop(1, '#1f6f8f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 330, PANEL, 220);
  // sun glitter path + sparkles
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) {
    const y = 344 + i * 19;
    const w = 26 + i * 9 + Math.sin(t * 1.4 + i) * 6;
    rr(ctx, 118 - w / 2, y, w, 4.5, 2.5, '#ffe9a8');
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const s of decor.sparkles) {
    const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.ph));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.w, s.y);
    ctx.stroke();
    ctx.restore();
  }
  // shore cottages, left
  const cottage = (x, y, w, h, wall, roof) => {
    rr(ctx, x, y, w, h, 3, wall);
    poly(ctx, [[x - 8, y + 4], [x + w + 8, y + 4], [x + w / 2, y - h * 0.52]], roof);
  };
  cottage(26, 252, 104, 86, '#fdf3e0', '#c65b4a');
  cottage(140, 276, 76, 62, '#e8f2f7', '#4a7d9b');
  // cottage windows; the left one lights up on the right picture
  rr(ctx, 58, 264, 32, 32, 3, mut.has('house-window') ? '#ffd95e' : '#39586e');
  ctx.strokeStyle = '#fdf3e0';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 264, 32, 32);
  line(ctx, 74, 264, 74, 296, '#fdf3e0', 3);
  rr(ctx, 100, 300, 24, 38, 3, '#7a4a2b');
  rr(ctx, 162, 292, 24, 24, 3, '#ffd95e');
  rr(ctx, 196, 300, 18, 38, 3, '#5d6e7a');
  ellipse(ctx, 78, 342, 120, 16, '#8a7a5c');
  // lighthouse on rocks, right
  poly(ctx, [[428, 392], [470, 336], [540, 330], [584, 386], [596, 402], [420, 402]], '#5d6e7a');
  poly(ctx, [[452, 392], [492, 348], [548, 352], [576, 392]], '#71848f');
  const stripe = mut.has('lighthouse-stripe') ? '#1f9d8f' : '#d94f3d';
  const tower = [[484, 340], [492, 176], [522, 176], [530, 340]];
  poly(ctx, tower, '#fdfaf2');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(484, 340); ctx.lineTo(492, 176); ctx.lineTo(522, 176); ctx.lineTo(530, 340);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = stripe;
  ctx.fillRect(480, 196, 56, 40);
  ctx.fillRect(480, 268, 56, 42);
  ctx.restore();
  rr(ctx, 498, 300, 18, 40, 6, '#39586e');
  rr(ctx, 488, 146, 38, 32, 4, '#33475b');
  rr(ctx, 494, 151, 26, 22, 3, '#ffe9a8');
  poly(ctx, [[482, 148], [532, 148], [507, 120]], '#c65b4a');
  circle(ctx, 507, 116, 5, '#c65b4a');
  // big sailboat, centre
  line(ctx, 272, 268, 272, 404, '#6b4a2b', 5);
  poly(ctx, [[266, 280], [266, 396], [198, 396]], mut.has('sail-colour') ? '#f2784b' : '#fff6e0');
  poly(ctx, [[280, 302], [280, 396], [334, 396]], '#ffe9c9');
  ctx.strokeStyle = 'rgba(107,74,43,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(266, 280); ctx.lineTo(198, 396); ctx.lineTo(266, 396); ctx.closePath(); ctx.stroke();
  poly(ctx, [[272, 268], [272, 284], [296, 276]], '#d94f3d');
  poly(ctx, [[196, 404], [348, 404], [322, 438], [222, 438]], '#8a4b32');
  rr(ctx, 196, 398, 152, 10, 4, '#a85f3f');
  circle(ctx, 248, 420, 7, '#ffd95e');
  circle(ctx, 282, 420, 7, '#ffd95e');
  ellipse(ctx, 272, 448, 86, 8, 'rgba(255,255,255,0.35)');
  // little rowing boat (gone on the right picture)
  if (!mut.has('small-boat-gone')) {
    poly(ctx, [[380, 452], [462, 452], [446, 476], [396, 476]], '#2e7d6b');
    rr(ctx, 380, 446, 82, 9, 4, '#3ba58c');
    line(ctx, 404, 446, 378, 472, '#8a6a42', 4);
    line(ctx, 438, 446, 464, 470, '#8a6a42', 4);
    rr(ctx, 408, 432, 26, 16, 4, '#e8b64c');
  }
  ellipse(ctx, 421, 484, 52, 6, 'rgba(255,255,255,0.3)');
  // buoy
  poly(ctx, [[112, 486], [146, 486], [138, 458], [120, 458]], '#d94f3d');
  rr(ctx, 117, 468, 24, 8, 3, '#fdfaf2');
  circle(ctx, 129, 452, 6, '#e8b64c');
  ellipse(ctx, 129, 492, 30, 5, 'rgba(255,255,255,0.35)');
  // pier foreground
  poly(ctx, [[0, 596], [0, 524], [210, 506], [430, 518], [596, 506], [596, 596]], '#9a6b42');
  ctx.strokeStyle = 'rgba(80,50,26,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const y = 526 + i * 11;
    ctx.beginPath(); ctx.moveTo(0, y + 8); ctx.lineTo(596, y - 8); ctx.stroke();
  }
  for (const x of [70, 200, 330, 470, 560]) rr(ctx, x, 512, 14, 62, 4, '#7a5230');
  // flag pole on the pier
  line(ctx, 352, 516, 352, 414, '#6b4a2b', 5);
  circle(ctx, 352, 410, 5, '#e8b64c');
  poly(ctx, [[352, 416], [394, 430], [352, 448]], mut.has('flag-colour') ? '#8e5bb5' : '#1f9d8f');
  // crates, bottom left (an extra one appears on the right picture)
  const crate = (x, y) => {
    rr(ctx, x, y, 64, 44, 3, '#c08a4e');
    ctx.strokeStyle = '#8a5f30';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, 60, 40);
    line(ctx, x + 2, y + 2, x + 62, y + 42, '#8a5f30', 3);
    line(ctx, x + 62, y + 2, x + 2, y + 42, '#8a5f30', 3);
  };
  crate(28, 522);
  crate(96, 522);
  crate(40, 478);
  if (mut.has('extra-crate')) crate(100, 478);
  // barrels + coiled rope, bottom right
  for (const x of [486, 532]) {
    rr(ctx, x, 516, 42, 56, 10, '#7a8b99');
    rr(ctx, x, 530, 42, 7, 3, '#5d6e7a');
    rr(ctx, x, 552, 42, 7, 3, '#5d6e7a');
  }
  ctx.beginPath();
  ctx.arc(438, 556, 24, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9b878';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(438, 556, 12, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------- level 2: Lantern Lane Market ----------

function drawMarket(ctx, mut, decor, t) {
  skyGrad(ctx, [[0, '#2c3a6e'], [0.35, '#7a4a7d'], [0.6, '#e8845c'], [1, '#f7b267']], 300);
  circle(ctx, 298, 268, 44, 'rgba(255,214,150,0.85)');
  cloud(ctx, 120, 60, 0.8, '#4a4478', 0.8);
  cloud(ctx, 480, 44, 0.7, '#554a86', 0.8);
  // far rooftops down the lane
  poly(ctx, [[196, 300], [196, 214], [250, 186], [300, 214], [352, 188], [402, 216], [402, 300]], '#4a3a63');
  for (const [x, y] of [[228, 238], [272, 226], [322, 240], [364, 230], [250, 268], [340, 270]]) {
    rr(ctx, x, y, 15, 20, 2, '#ffd95e');
  }
  // street
  poly(ctx, [[150, 596], [218, 330], [380, 330], [452, 596]], '#6e5a6b');
  poly(ctx, [[262, 596], [288, 340], [312, 340], [344, 596]], '#7d6878');
  ctx.strokeStyle = 'rgba(255,220,180,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const y = 380 + i * 48;
    ctx.beginPath(); ctx.moveTo(232 - i * 14, y); ctx.lineTo(368 + i * 14, y); ctx.stroke();
  }
  // side pavements
  poly(ctx, [[0, 596], [0, 430], [218, 330], [150, 596]], '#8a7280');
  poly(ctx, [[596, 596], [596, 430], [380, 330], [452, 596]], '#8a7280');

  // left buildings
  rr(ctx, 0, 168, 196, 300, 0, '#a8543f');
  rr(ctx, 0, 168, 196, 26, 0, '#8a4232');
  poly(ctx, [[-6, 172], [202, 172], [168, 128], [28, 128]], '#6e3a4a');
  for (const [x, y, lit] of [[26, 222, true], [86, 222, false], [146, 222, true], [146, 282, false]]) {
    rr(ctx, x, y, 34, 46, 4, lit ? '#ffd95e' : '#3c3554');
    ctx.strokeStyle = '#fdf3e0'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 34, 46);
    line(ctx, x + 17, y, x + 17, y + 46, '#fdf3e0', 2.4);
  }
  // roof cat (wanders off on the right picture)
  if (!mut.has('cat-gone')) {
    ellipse(ctx, 122, 156, 24, 15, '#2e2a3a');
    circle(ctx, 142, 140, 13, '#2e2a3a');
    poly(ctx, [[133, 132], [136, 118], [143, 130]], '#2e2a3a');
    poly(ctx, [[144, 130], [152, 118], [154, 133]], '#2e2a3a');
    ctx.beginPath();
    ctx.arc(98, 150, 16, Math.PI * 0.4, Math.PI * 1.5);
    ctx.strokeStyle = '#2e2a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    circle(ctx, 138, 140, 2.2, '#ffd95e');
    circle(ctx, 147, 140, 2.2, '#ffd95e');
  }
  // right buildings
  rr(ctx, 402, 150, 194, 318, 0, '#3f6b7d');
  rr(ctx, 402, 150, 194, 26, 0, '#33596a');
  poly(ctx, [[396, 154], [602, 154], [568, 108], [430, 108]], '#4a3a63');
  for (const [x, y, lit] of [[424, 216, false], [540, 216, true], [424, 282, true], [540, 282, false]]) {
    rr(ctx, x, y, 34, 46, 4, lit ? '#ffd95e' : '#2c3a4e');
    ctx.strokeStyle = '#e8f2f7'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 34, 46);
    line(ctx, x + 17, y, x + 17, y + 46, '#e8f2f7', 2.4);
  }
  // curtained window, upper right (curtain colour flips)
  rr(ctx, 468, 164, 52, 56, 4, '#ffd95e');
  const curtain = mut.has('curtain-colour') ? '#2e9d8f' : '#c65b7d';
  poly(ctx, [[468, 164], [494, 164], [486, 220], [468, 220]], curtain);
  poly(ctx, [[520, 164], [494, 164], [502, 220], [520, 220]], curtain);
  ctx.strokeStyle = '#e8f2f7'; ctx.lineWidth = 3; ctx.strokeRect(468, 164, 52, 56);

  // shopfronts + awnings
  rr(ctx, 14, 356, 168, 112, 4, '#7a3b2e');
  rr(ctx, 28, 382, 62, 72, 4, '#ffe9a8');
  rr(ctx, 104, 382, 62, 72, 4, '#ffe9a8');
  const awning = mut.has('awning-colour') ? '#3d7dc4' : '#d94f3d';
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[14 + i * 28, 356], [42 + i * 28, 356], [48 + i * 28, 322], [20 + i * 28, 322]],
      i % 2 ? '#fdf3e0' : awning);
  }
  rr(ctx, 414, 356, 168, 112, 4, '#2e4f5e');
  rr(ctx, 428, 382, 62, 72, 4, '#ffe9a8');
  rr(ctx, 504, 382, 62, 72, 4, '#ffe9a8');
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[414 + i * 28, 356], [442 + i * 28, 356], [448 + i * 28, 322], [420 + i * 28, 322]],
      i % 2 ? '#fdf3e0' : '#2e9d8f');
  }
  // hanging sign, right (symbol changes)
  line(ctx, 402, 262, 458, 262, '#2e2a3a', 5);
  line(ctx, 440, 262, 440, 276, '#2e2a3a', 3);
  line(ctx, 476, 262, 476, 276, '#2e2a3a', 3);
  rr(ctx, 428, 274, 60, 54, 8, '#fdf3e0');
  ctx.strokeStyle = '#8a5f30'; ctx.lineWidth = 4; ctx.strokeRect(428, 274, 60, 54);
  if (mut.has('sign-symbol')) {
    // five-point star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 9 : 21;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 458 + Math.cos(a) * r;
      const py = 301 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#e8a13c';
    ctx.fill();
  } else {
    // fish
    ellipse(ctx, 454, 301, 19, 11, '#3d9db8');
    poly(ctx, [[470, 301], [486, 289], [486, 313]], '#3d9db8');
    circle(ctx, 444, 298, 3, '#fdf3e0');
  }
  // fruit stall, bottom left (oranges become green apples)
  rr(ctx, 22, 492, 142, 14, 4, '#7a4a2b');
  rr(ctx, 32, 506, 12, 52, 3, '#5d3a20');
  rr(ctx, 142, 506, 12, 52, 3, '#5d3a20');
  const fruit = mut.has('fruit-colour') ? '#7dc44a' : '#f28c28';
  const fruitDark = mut.has('fruit-colour') ? '#5da338' : '#d97316';
  for (const [cx, cy] of [[58, 470], [92, 458], [126, 470]]) {
    rr(ctx, cx - 26, cy + 8, 52, 26, 3, '#a8763e');
    for (const [dx, dy] of [[-14, 2], [0, -4], [14, 2], [-7, -12], [8, -12], [0, -18]]) {
      circle(ctx, cx + dx, cy + dy, 10, fruit);
      circle(ctx, cx + dx - 3, cy + dy - 3, 3.4, fruitDark);
    }
  }
  // jars stall, bottom right
  rr(ctx, 452, 540, 130, 12, 4, '#7a4a2b');
  for (const [x, c] of [[466, '#c65b7d'], [498, '#e8b64c'], [530, '#2e9d8f']]) {
    rr(ctx, x, 500, 26, 42, 7, c);
    rr(ctx, x + 3, 492, 20, 10, 3, '#8a5f30');
  }
  // bicycle with flower basket, right (flowers vanish)
  ctx.strokeStyle = '#2e2a3a';
  ctx.lineWidth = 5;
  circle(ctx, 462, 528, 27, null);
  ctx.beginPath(); ctx.arc(462, 528, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(540, 528, 27, 0, Math.PI * 2); ctx.stroke();
  line(ctx, 462, 528, 498, 484, '#c65b4a', 5);
  line(ctx, 498, 484, 540, 528, '#c65b4a', 5);
  line(ctx, 498, 484, 486, 528, '#c65b4a', 5);
  line(ctx, 486, 528, 462, 528, '#c65b4a', 5);
  line(ctx, 540, 528, 528, 478, '#2e2a3a', 5);
  line(ctx, 516, 474, 542, 474, '#2e2a3a', 5);
  rr(ctx, 484, 476, 26, 8, 4, '#5d3a20');
  poly(ctx, [[414, 458], [458, 458], [450, 494], [422, 494]], '#a8763e');
  ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 2.6;
  for (const x of [426, 436, 446]) { ctx.beginPath(); ctx.moveTo(x, 460); ctx.lineTo(x - 2, 492); ctx.stroke(); }
  if (!mut.has('basket-flowers')) {
    for (const [x, y, c] of [[424, 452, '#e85d8a'], [438, 444, '#ffd95e'], [452, 452, '#c65b7d'], [431, 458, '#fdf3e0'], [446, 458, '#e8845c']]) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        circle(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4.4, c);
      }
      circle(ctx, x, y, 3.2, '#e8a13c');
    }
    ellipse(ctx, 436, 462, 18, 6, '#4a8f4a');
  }
  // pigeons on the street (one extra struts in)
  const pigeon = (x, y, flip) => {
    ellipse(ctx, x, y, 17, 12, '#8b93a8');
    circle(ctx, x + 14 * flip, y - 11, 8, '#6e7b96');
    poly(ctx, [[x + 20 * flip, y - 11], [x + 28 * flip, y - 8], [x + 20 * flip, y - 6]], '#e8a13c');
    poly(ctx, [[x - 14 * flip, y - 2], [x - 30 * flip, y - 12], [x - 26 * flip, y + 4]], '#6e7b96');
    ellipse(ctx, x - 2, y - 2, 10, 7, '#a7b0c4', -0.4 * flip);
    circle(ctx, x + 16 * flip, y - 13, 1.8, '#1c1c28');
    line(ctx, x - 4, y + 11, x - 4, y + 18, '#c65b4a', 2.4);
    line(ctx, x + 5, y + 11, x + 5, y + 18, '#c65b4a', 2.4);
  };
  pigeon(262, 512, 1);
  pigeon(302, 548, -1);
  if (mut.has('extra-pigeon')) pigeon(334, 518, 1);
  // lantern strings across the lane
  const string = (y, sag, size, colours, centreMut) => {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.quadraticCurveTo(298, y + sag * 2, 588, y);
    ctx.strokeStyle = 'rgba(30,24,48,0.8)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const x = 8 + f * 580;
      const yy = y + 2 * sag * 2 * f * (1 - f) + size * 0.9;
      const sway = Math.sin(t * 1.1 + i * 1.7 + y) * 1.6;
      let colour = colours[i % colours.length];
      if (centreMut && i === 3) colour = mut.has('lantern-colour') ? '#2e9d8f' : '#e2483d';
      line(ctx, x, yy - size * 0.9, x + sway, yy - size * 0.72, 'rgba(30,24,48,0.8)', 2);
      lantern(ctx, x + sway, yy, size, colour, 0.3 + 0.08 * Math.sin(t * 2 + i));
    }
  };
  string(58, 34, 27, ['#e2483d', '#f28c28', '#e8b64c', '#e2483d', '#c65b7d', '#f28c28', '#e2483d'], true);
  string(150, 26, 20, ['#f28c28', '#e8b64c', '#2e9d8f', '#e2483d', '#e8b64c', '#c65b7d', '#f28c28'], false);
  string(226, 20, 15, ['#e8b64c', '#e2483d', '#f28c28', '#c65b7d', '#2e9d8f', '#e8b64c', '#e2483d'], false);
}

// ---------- level 3: Observatory Hill ----------

function drawObservatory(ctx, mut, decor, t) {
  skyGrad(ctx, [[0, '#0d1533'], [0.5, '#1d2c5e'], [0.78, '#35507d'], [1, '#4a6b8f']], 430);
  for (const s of decor.stars) {
    const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.tw));
    ctx.save();
    ctx.globalAlpha = a;
    circle(ctx, s.x, s.y, s.r, '#fdf6d8');
    ctx.restore();
  }
  // the brightest star (blinks out on the right picture)
  if (!mut.has('bright-star')) {
    ctx.save();
    ctx.translate(332, 132);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 6 : 22;
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    circle(ctx, 332, 132, 5, '#ffffff');
  }
  // comet (streaks away on the right picture)
  if (!mut.has('comet-gone')) {
    const tail = ctx.createLinearGradient(128, 60, 222, 116);
    tail.addColorStop(0, 'rgba(160,220,255,0)');
    tail.addColorStop(1, 'rgba(200,240,255,0.9)');
    ctx.strokeStyle = tail;
    ctx.lineCap = 'round';
    for (const [off, w] of [[0, 9], [-9, 4], [9, 4]]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(130, 62 + off);
      ctx.lineTo(220, 114 + off * 0.4);
      ctx.stroke();
    }
    circle(ctx, 224, 116, 10, '#eaf7ff');
    circle(ctx, 224, 116, 6, '#ffffff');
  }
  // moon: crescent, or full on the right picture
  const moonG = ctx.createRadialGradient(480, 105, 10, 480, 105, 110);
  moonG.addColorStop(0, 'rgba(253,246,216,0.5)');
  moonG.addColorStop(1, 'rgba(253,246,216,0)');
  ctx.fillStyle = moonG;
  ctx.fillRect(360, 0, 236, 230);
  circle(ctx, 480, 105, 36, '#fdf6d8');
  if (!mut.has('moon-shape')) {
    circle(ctx, 502, 92, 32, '#16224c');
  } else {
    circle(ctx, 466, 92, 7, '#e8dcb0');
    circle(ctx, 492, 118, 9, '#e8dcb0');
    circle(ctx, 478, 128, 5, '#e8dcb0');
  }
  // mountains + hill
  poly(ctx, [[0, 400], [90, 318], [180, 382], [290, 306], [400, 388], [500, 326], [596, 392], [596, 470], [0, 470]], '#24365e');
  poly(ctx, [[78, 332], [90, 318], [104, 334], [94, 340], [86, 336]], '#dfeaf5');
  poly(ctx, [[276, 322], [290, 306], [306, 324], [294, 330], [284, 326]], '#dfeaf5');
  const hill = ctx.createLinearGradient(0, 400, 0, 596);
  hill.addColorStop(0, '#2c5d46');
  hill.addColorStop(1, '#173d2c');
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, 596);
  ctx.lineTo(0, 452);
  ctx.quadraticCurveTo(298, 392, 596, 452);
  ctx.lineTo(596, 596);
  ctx.closePath();
  ctx.fill();
  // winding path
  poly(ctx, [[268, 596], [292, 508], [318, 462], [330, 440], [352, 446], [344, 470], [330, 516], [344, 596]], '#c9b18a');
  ctx.fillStyle = 'rgba(120,95,60,0.5)';
  for (const [x, y, w] of [[306, 560, 26], [316, 516, 20], [330, 478, 15]]) ellipse(ctx, x, y, w, 5, 'rgba(120,95,60,0.45)');
  // background pines
  pine(ctx, 40, 470, 150, '#14301f', '#1d4634');
  pine(ctx, 92, 448, 104, '#14301f', '#1d4634');
  pine(ctx, 560, 462, 160, '#14301f', '#1d4634');
  pine(ctx, 512, 440, 96, '#14301f', '#1d4634');
  // observatory building + dome
  rr(ctx, 122, 336, 172, 104, 6, '#e8e0cc');
  rr(ctx, 122, 336, 172, 16, 6, '#c9bfa4');
  for (let i = 0; i < 5; i++) rr(ctx, 134 + i * 32, 352, 8, 88, 3, 'rgba(160,148,120,0.5)');
  ctx.beginPath();
  ctx.arc(208, 338, 84, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#7d93a8';
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,0.45)';
  ctx.lineWidth = 3;
  for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) {
    ctx.beginPath();
    ctx.ellipse(208, 338, Math.max(4, 84 * Math.abs(f)), 84, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // dome slit + telescope (swings on the right picture)
  poly(ctx, [[196, 338], [204, 258], [228, 258], [232, 338]], '#22334d');
  const tip = mut.has('telescope-angle') ? [262, 196] : [306, 222];
  line(ctx, 214, 292, tip[0], tip[1], '#b8862e', 17);
  line(ctx, 214, 292, tip[0], tip[1], '#e0aa4e', 10);
  circle(ctx, tip[0], tip[1], 11, '#8a6420');
  circle(ctx, tip[0], tip[1], 7, '#bfe3f5');
  circle(ctx, 214, 292, 12, '#6e5226');
  // door + window (window goes dark on the right picture)
  rr(ctx, 228, 382, 34, 58, 12, '#6e4a2b');
  circle(ctx, 254, 412, 3.4, '#e8b64c');
  rr(ctx, 146, 338, 40, 34, 4, mut.has('dome-window') ? '#2c3a4e' : '#ffd95e');
  ctx.strokeStyle = '#a89a7c'; ctx.lineWidth = 3; ctx.strokeRect(146, 338, 40, 34);
  line(ctx, 166, 338, 166, 372, '#a89a7c', 3);
  // owl on a branch (leaves on the right picture)
  line(ctx, 596, 316, 492, 330, '#4a3421', 9);
  line(ctx, 540, 324, 522, 300, '#4a3421', 5);
  ellipse(ctx, 566, 306, 26, 13, '#1d4634', -0.5);
  ellipse(ctx, 530, 318, 20, 10, '#2c6b4c', -0.4);
  if (!mut.has('owl-gone')) {
    ellipse(ctx, 518, 300, 19, 24, '#8a6a4a');
    ellipse(ctx, 518, 308, 12, 15, '#d9c4a3');
    circle(ctx, 518, 282, 15, '#9a7a56');
    poly(ctx, [[505, 272], [508, 260], [515, 270]], '#8a6a4a');
    poly(ctx, [[531, 272], [528, 260], [521, 270]], '#8a6a4a');
    circle(ctx, 512, 282, 6, '#fdf6d8');
    circle(ctx, 524, 282, 6, '#fdf6d8');
    circle(ctx, 512, 282, 3, '#1c1c28');
    circle(ctx, 524, 282, 3, '#1c1c28');
    poly(ctx, [[514, 288], [522, 288], [518, 294]], '#e8a13c');
  }
  // tent (colour flips)
  const tent = mut.has('tent-colour') ? '#2e9d8f' : '#f2784b';
  poly(ctx, [[396, 482], [458, 396], [520, 482]], tent);
  poly(ctx, [[458, 396], [520, 482], [486, 482]], 'rgba(0,0,0,0.18)');
  poly(ctx, [[436, 482], [458, 430], [480, 482]], '#4a3421');
  poly(ctx, [[458, 430], [480, 482], [464, 482]], '#6e4a2b');
  line(ctx, 458, 396, 458, 378, '#8a6a42', 3.4);
  poly(ctx, [[458, 378], [482, 386], [458, 394]], '#ffd95e');
  ellipse(ctx, 458, 488, 70, 8, 'rgba(0,0,0,0.25)');
  // campfire
  for (const [x, a] of [[338, 0.5], [362, -0.5], [350, 0.1]]) {
    ctx.save();
    ctx.translate(x, 528);
    ctx.rotate(a);
    rr(ctx, -22, -5, 44, 10, 5, '#6e4a2b');
    ctx.restore();
  }
  const flick = 1 + Math.sin(t * 7) * 0.07;
  poly(ctx, [[332, 528], [350, 482 * flick + 528 * (1 - flick)], [368, 528]], '#f2784b');
  poly(ctx, [[340, 528], [350, 496], [360, 528]], '#ffb347');
  poly(ctx, [[345, 528], [350, 508], [355, 528]], '#ffe9a8');
  const fireG = ctx.createRadialGradient(350, 516, 6, 350, 516, 92);
  fireG.addColorStop(0, 'rgba(255,170,80,0.4)');
  fireG.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = fireG;
  ctx.fillRect(258, 424, 184, 184);
  // path lamps (the left one goes out on the right picture)
  const lamp = (x, baseY, lit) => {
    line(ctx, x, baseY, x, baseY - 52, '#2e2a3a', 5);
    if (lit) {
      const g = ctx.createRadialGradient(x, baseY - 62, 4, x, baseY - 62, 52);
      g.addColorStop(0, 'rgba(255,220,150,0.75)');
      g.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 52, baseY - 114, 104, 104);
    }
    rr(ctx, x - 11, baseY - 76, 22, 28, 5, lit ? '#ffe9a8' : '#3c4a5e');
    ctx.strokeStyle = '#2e2a3a'; ctx.lineWidth = 3; ctx.strokeRect(x - 11, baseY - 76, 22, 28);
    poly(ctx, [[x - 15, baseY - 76], [x + 15, baseY - 76], [x, baseY - 90]], '#2e2a3a');
  };
  lamp(148, 530, !mut.has('lamp-off'));
  lamp(430, 556, true);
  // sapling that sprouts on the right picture
  if (mut.has('extra-sapling')) pine(ctx, 78, 506, 72, '#2c6b4c', '#3d8f63');
  pine(ctx, 120, 566, 92);
  pine(ctx, 552, 576, 110);
  // fireflies
  for (const f of decor.fireflies) {
    const x = f.x + Math.sin(t * f.sp + f.ph) * 14;
    const y = f.y + Math.cos(t * f.sp * 0.8 + f.ph) * 9;
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.4 + f.ph * 2));
    ctx.save();
    ctx.globalAlpha = a;
    circle(ctx, x, y, 3, '#e8ffb0');
    ctx.restore();
  }
  // grass tufts
  ctx.strokeStyle = 'rgba(90,180,120,0.6)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const [x, y] of [[60, 540], [200, 566], [420, 580], [520, 540], [300, 580], [160, 500], [480, 508]]) {
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y);
      ctx.quadraticCurveTo(x + dx * 1.6, y - 12, x + dx * 2.1, y - 18);
      ctx.stroke();
    }
  }
}

const PAINTERS = { harbour: drawHarbour, market: drawMarket, observatory: drawObservatory };

/**
 * Draw one picture into the current transform (panel-local 596x596 space,
 * clipped by the caller). `mutated` is the set of difference ids switched
 * on: empty for the left picture, all of them for the right.
 */
export function drawScene(ctx, level, mutated, decor, t) {
  PAINTERS[level.id](ctx, mutated, decor, t);
}
