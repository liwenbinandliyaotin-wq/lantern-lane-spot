// Lantern Lane — spot the difference.
// Two hand-drawn pictures side by side; the right one hides a handful of
// changes. Click either picture to mark a change. Wrong clicks cost five
// seconds, hints are limited, and every level is scored and starred.

import { LEVELS, PANEL, formatClock, hitTest, levelByIndex, makeRng, scoreFor, starsFor } from './scenes.js';
import { drawScene, makeDecor } from './art.js';
import * as sfx from './audio.js';

const W = 1280;
const H = 800;
const PANEL_Y = 134;
const LEFT_X = 28;
const RIGHT_X = 656;
const FOOTER_Y = 742;

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shot = params.get('shot'); // start | play | end — deterministic poses for screenshots

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W * 2;
canvas.height = H * 2;
ctx.scale(2, 2);

const state = {
  mode: 'menu', // menu | playing | paused | won
  levelIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  elapsed: 0,
  message: '',
  hintId: null,
  hintUntil: 0,
  wrongMarks: [], // {side, x, y, at}
  floaters: [], // {x, y, text, at, colour}
  shakeUntil: 0,
  wonAt: 0,
  clock: 0, // animation clock; frozen in shot mode
  rng: makeRng(seed),
  decor: new Map(),
  buttons: [],
  hover: null,
};

function decorFor(level) {
  if (!state.decor.has(level.id)) state.decor.set(level.id, makeDecor(level.id, seed));
  return state.decor.get(level.id);
}

function level() {
  return levelByIndex(state.levelIndex);
}

function remaining() {
  return level().differences.length - state.found.size;
}

function startLevel(index, mode = 'playing') {
  state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.found = new Set();
  state.foundAt = new Map();
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.elapsed = 0;
  state.hintId = null;
  state.wrongMarks = [];
  state.floaters = [];
  state.mode = mode;
  state.rng = makeRng(seed + state.levelIndex * 101);
  state.message = `${level().name} — find ${level().differences.length} differences.`;
}

function markFound(diff) {
  state.found.add(diff.id);
  state.foundAt.set(diff.id, state.clock);
  sfx.chime(state.found.size);
  state.floaters.push({ x: LEFT_X + diff.x, y: PANEL_Y + diff.y - diff.r - 8, text: '+200', at: state.clock, colour: '#ffd95e' });
  if (remaining() === 0) {
    state.mode = 'won';
    state.wonAt = state.clock;
    state.message = 'Every difference found. The lane is yours.';
    sfx.fanfare();
  } else {
    state.message = `Found it — ${remaining()} still hiding.`;
  }
}

function wrongClick(side, x, y) {
  state.mistakes += 1;
  state.elapsed += 5;
  state.shakeUntil = state.clock + 0.32;
  state.wrongMarks.push({ side, x, y, at: state.clock });
  state.floaters.push({ x: (side === 0 ? LEFT_X : RIGHT_X) + x, y: PANEL_Y + y - 26, text: '+5s', at: state.clock, colour: '#ff8a7a' });
  state.message = 'No difference there — five seconds added.';
  sfx.buzz();
}

function useHint() {
  if (state.mode !== 'playing') return;
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left on this level.';
    sfx.buzz();
    return;
  }
  const unfound = level().differences.filter((d) => !state.found.has(d.id));
  if (!unfound.length) return;
  const pick = unfound[Math.floor(state.rng() * unfound.length)];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintId = pick.id;
  state.hintUntil = state.clock + 2.0;
  state.message = 'A lantern glows near one of them…';
  sfx.hintSound();
}

function panelClick(side, lx, ly) {
  if (state.mode !== 'playing') return;
  const diff = hitTest(level(), lx, ly, state.found);
  if (diff) markFound(diff);
  else wrongClick(side, lx, ly);
}

// ---------- shot poses (also handy for debugging) ----------

function applyShot() {
  if (shot === 'start') {
    startLevel(0, 'menu');
    state.clock = 2.4;
  } else if (shot === 'play') {
    startLevel(1, 'playing');
    state.clock = 6.0;
    state.elapsed = 83;
    state.mistakes = 1;
    state.hintsLeft = 2;
    state.hintsUsed = 1;
    for (const d of level().differences.slice(0, 3)) {
      state.found.add(d.id);
      state.foundAt.set(d.id, state.clock - 2);
    }
    state.message = 'Found it — 5 still hiding.';
  } else if (shot === 'end') {
    startLevel(0, 'won');
    state.clock = 9.0;
    state.wonAt = state.clock - 1.2;
    state.elapsed = 112;
    state.mistakes = 2;
    state.hintsLeft = 2;
    state.hintsUsed = 1;
    for (const d of level().differences) {
      state.found.add(d.id);
      state.foundAt.set(d.id, state.clock - 2);
    }
    state.message = 'Every difference found. The lane is yours.';
  }
}

// ---------- drawing ----------

function rr(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function text(str, x, y, { size = 16, colour = '#f5eeda', weight = 600, align = 'left', font = "'Segoe UI', system-ui, sans-serif" } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141b38');
  g.addColorStop(0.55, '#1d2547');
  g.addColorStop(1, '#2a2140');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint paper-lantern dots drifting in the backdrop
  const rng = makeRng(seed * 31 + 5);
  for (let i = 0; i < 70; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 1 + rng() * 2.2;
    ctx.save();
    ctx.globalAlpha = 0.1 + rng() * 0.22;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd9a0';
    ctx.fill();
    ctx.restore();
  }
}

function drawHeader() {
  // lantern mark
  const lx = 52;
  const ly = 52;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 56);
  glow.addColorStop(0, 'rgba(255,190,100,0.55)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 56, ly - 56, 112, 112);
  ctx.beginPath();
  ctx.ellipse(lx, ly, 24, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e2483d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,20,0.4)';
  ctx.lineWidth = 1.6;
  for (const f of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.max(2, 24 * Math.abs(f)), 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rr(lx - 9, ly - 25, 18, 6, 2, '#c9a24e');
  rr(lx - 9, ly + 19, 18, 6, 2, '#c9a24e');
  text('Lantern Lane', 92, 40, { size: 37, weight: 700, font: "Georgia, 'Times New Roman', serif", colour: '#fff3d6' });
  text('S P O T   T H E   D I F F E R E N C E', 94, 72, { size: 14.5, weight: 700, colour: '#e8b64c' });
  text(level().name, 94, 98, { size: 16.5, weight: 600, colour: '#b9c4e8' });

  // the big remaining counter, dead centre — the number the whole game is about
  const left = remaining();
  rr(470, 16, 340, 96, 20, 'rgba(255,243,214,0.08)');
  ctx.strokeStyle = 'rgba(232,182,76,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(470, 16, 340, 96, 20);
  ctx.stroke();
  text(String(left), 566, 58, { size: 62, weight: 800, align: 'center', colour: left === 0 ? '#8fe3a8' : '#ffd95e' });
  text(left === 1 ? 'difference' : 'differences', 618, 44, { size: 18, weight: 700, colour: '#f5eeda' });
  text('still to find', 618, 68, { size: 18, weight: 700, colour: '#f5eeda' });
  // progress dots
  const total = level().differences.length;
  const dotGap = 26;
  const startX = 640 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * dotGap, 96, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#8fe3a8' : 'rgba(245,238,218,0.22)';
    ctx.fill();
    if (i < state.found.size) {
      ctx.strokeStyle = '#173d2c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(startX + i * dotGap - 3.4, 96);
      ctx.lineTo(startX + i * dotGap - 0.8, 99);
      ctx.lineTo(startX + i * dotGap + 3.8, 92.6);
      ctx.stroke();
    }
  }

  // timer / score / mistakes, right
  const score = scoreFor({ foundCount: state.found.size, seconds: state.elapsed, mistakes: state.mistakes, hintsUsed: state.hintsUsed });
  const stats = [
    ['TIME', formatClock(state.elapsed)],
    ['SCORE', String(score)],
    ['MISSES', String(state.mistakes)],
  ];
  stats.forEach(([label, value], i) => {
    const x = 880 + i * 128;
    rr(x, 24, 116, 80, 16, 'rgba(255,243,214,0.07)');
    text(label, x + 58, 46, { size: 13, weight: 700, align: 'center', colour: '#93a3cf' });
    text(value, x + 58, 78, { size: 30, weight: 800, align: 'center', colour: '#fff3d6' });
  });
}

function drawPanel(side) {
  const x0 = side === 0 ? LEFT_X : RIGHT_X;
  const shake = state.clock < state.shakeUntil
    ? Math.sin((state.shakeUntil - state.clock) * 55) * 5 * (state.shakeUntil - state.clock) / 0.32
    : 0;
  const x = x0 + (side === state.wrongMarks[state.wrongMarks.length - 1]?.side ? shake : 0);
  // frame + shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(x - 6, PANEL_Y - 6, PANEL + 12, PANEL + 12, 18, '#f5eeda');
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, PANEL_Y, PANEL, PANEL, 12);
  ctx.clip();
  ctx.translate(x, PANEL_Y);
  const mutated = side === 0 ? new Set() : new Set(level().differences.map((d) => d.id));
  drawScene(ctx, level(), mutated, decorFor(level()), state.clock);
  ctx.restore();
  // tag
  const tag = side === 0 ? 'ORIGINAL' : 'CHANGED';
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  const tw = ctx.measureText(tag).width + 26;
  rr(x + 14, PANEL_Y + 12, tw, 27, 13.5, side === 0 ? 'rgba(20,27,56,0.82)' : 'rgba(194,65,45,0.9)');
  text(tag, x + 14 + tw / 2, PANEL_Y + 26, { size: 13, weight: 700, align: 'center', colour: '#fff3d6' });
  return x;
}

function drawMarkers(panelXs) {
  for (const diff of level().differences) {
    const isFound = state.found.has(diff.id);
    const isHint = state.hintId === diff.id && state.clock < state.hintUntil;
    if (!isFound && !isHint) continue;
    for (const px of panelXs) {
      const cx = px + diff.x;
      const cy = PANEL_Y + diff.y;
      if (isHint) {
        const pulse = 1 + Math.sin(state.clock * 9) * 0.14;
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(cx, cy, diff.r * 1.25 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 9]);
        ctx.stroke();
        ctx.restore();
      }
      if (isFound) {
        const age = state.clock - (state.foundAt.get(diff.id) ?? state.clock);
        const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.35 : 1;
        const r = diff.r * 0.92 * pop;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(30,24,10,0.65)';
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd95e';
        ctx.lineWidth = 4.6;
        ctx.stroke();
        // check badge at the ring's shoulder
        const bx = cx + r * 0.72;
        const by = cy - r * 0.72;
        ctx.beginPath();
        ctx.arc(bx, by, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#3fae62';
        ctx.fill();
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 5.5, by);
        ctx.lineTo(bx - 1.4, by + 4.4);
        ctx.lineTo(bx + 6, by - 4.6);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }
  // wrong-click X marks, fading
  state.wrongMarks = state.wrongMarks.filter((m) => state.clock - m.at < 0.9);
  for (const m of state.wrongMarks) {
    const age = state.clock - m.at;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 0.9);
    const cx = panelXs[m.side] + m.x;
    const cy = PANEL_Y + m.y;
    ctx.strokeStyle = '#e2483d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 15); ctx.lineTo(cx + 15, cy + 15);
    ctx.moveTo(cx + 15, cy - 15); ctx.lineTo(cx - 15, cy + 15);
    ctx.stroke();
    ctx.restore();
  }
  // floaters
  state.floaters = state.floaters.filter((f) => state.clock - f.at < 1.25);
  for (const f of state.floaters) {
    const age = state.clock - f.at;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.25);
    text(f.text, f.x, f.y - age * 42, { size: 24, weight: 800, align: 'center', colour: f.colour });
    ctx.restore();
  }
}

function button(x, y, w, h, label, action, { primary = false, disabled = false, size = 16.5 } = {}) {
  state.buttons.push({ x, y, w, h, action, disabled });
  const hovered = state.hover && state.hover.x >= x && state.hover.x <= x + w && state.hover.y >= y && state.hover.y <= y + h;
  rr(x, y, w, h, 13, disabled ? 'rgba(255,243,214,0.06)' : primary ? (hovered ? '#f2c14e' : '#e8b64c') : hovered ? 'rgba(255,243,214,0.2)' : 'rgba(255,243,214,0.11)');
  ctx.strokeStyle = primary ? 'rgba(120,84,20,0.7)' : 'rgba(245,238,218,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 13);
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, {
    size, weight: 700, align: 'center',
    colour: disabled ? '#77819f' : primary ? '#3a2a08' : '#f5eeda',
  });
}

function drawFooter() {
  const y = FOOTER_Y;
  button(28, y, 168, 44, `Hint  ·  ${state.hintsLeft} left`, useHint, { disabled: state.mode !== 'playing' || state.hintsLeft <= 0 });
  button(208, y, 118, 44, state.mode === 'paused' ? 'Resume' : 'Pause', togglePause, { disabled: state.mode !== 'playing' && state.mode !== 'paused' });
  button(338, y, 128, 44, 'Restart', () => { startLevel(state.levelIndex); sfx.tick(); });
  button(478, y, 118, 44, sfx.isMuted() ? 'Unmute' : 'Mute', () => { sfx.setMuted(!sfx.isMuted()); sfx.tick(); });
  // level chips
  LEVELS.forEach((lv, i) => {
    const x = 1024 + i * 76;
    const active = i === state.levelIndex;
    state.buttons.push({ x, y, w: 64, h: 44, action: () => { startLevel(i); sfx.tick(); }, disabled: false });
    rr(x, y, 64, 44, 13, active ? '#e8b64c' : 'rgba(255,243,214,0.11)');
    ctx.strokeStyle = 'rgba(245,238,218,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x, y, 64, 44, 13); ctx.stroke();
    text(String(i + 1), x + 32, y + 23, { size: 19, weight: 800, align: 'center', colour: active ? '#3a2a08' : '#f5eeda' });
  });
  text(state.message, 806, y + 23, { size: 16.5, weight: 600, align: 'center', colour: '#d7def5' });
}

function togglePause() {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
  sfx.tick();
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,14,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2;
  const y = (H - h) / 2 + 18;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  rr(x, y, w, h, 24, '#1e2749');
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,182,76,0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 24);
  ctx.stroke();
  return { x, y, w, h };
}

function drawMenu() {
  const { x, y, w } = overlayCard(540, 486);
  const cx = x + w / 2;
  text('Lantern Lane', cx, y + 52, { size: 44, weight: 700, align: 'center', font: "Georgia, 'Times New Roman', serif", colour: '#fff3d6' });
  text('spot the difference', cx, y + 90, { size: 19, weight: 600, align: 'center', colour: '#e8b64c' });
  const lines = [
    'The right-hand picture hides a few changes.',
    'Click either picture to ring one. A wrong click',
    'adds five seconds. Hints glow — but only three.',
  ];
  lines.forEach((s, i) => text(s, cx, y + 128 + i * 25, { size: 16.5, weight: 500, align: 'center', colour: '#d7def5' }));
  LEVELS.forEach((lv, i) => {
    const by = y + 216 + i * 58;
    const active = i === state.levelIndex;
    state.buttons.push({ x: x + 44, y: by, w: w - 88, h: 48, action: () => { state.levelIndex = i; state.found = new Set(); sfx.tick(); }, disabled: false });
    rr(x + 44, by, w - 88, 48, 14, active ? 'rgba(232,182,76,0.24)' : 'rgba(255,243,214,0.07)');
    ctx.strokeStyle = active ? '#e8b64c' : 'rgba(245,238,218,0.3)';
    ctx.lineWidth = active ? 2.4 : 1.6;
    ctx.beginPath(); ctx.roundRect(x + 44, by, w - 88, 48, 14); ctx.stroke();
    text(`${i + 1}.  ${lv.name}`, x + 68, by + 25, { size: 18.5, weight: 700, colour: '#fff3d6' });
    text(`${lv.differences.length} to find`, x + w - 68, by + 25, { size: 16, weight: 700, align: 'right', colour: '#e8b64c' });
  });
  button(x + 130, y + 400, w - 260, 56, 'Start looking', () => { startLevel(state.levelIndex); sfx.tick(); }, { primary: true, size: 21 });
  text('Keys:  H hint   ·   P pause   ·   M mute   ·   R restart   ·   1–3 level', cx, y + 472, { size: 13.5, weight: 600, align: 'center', colour: '#93a3cf' });
}

function drawPaused() {
  const { x, y, w } = overlayCard(420, 250);
  const cx = x + w / 2;
  text('Paused', cx, y + 62, { size: 40, weight: 700, align: 'center', font: "Georgia, 'Times New Roman', serif", colour: '#fff3d6' });
  text('The lanterns wait. No peeking at the clock.', cx, y + 104, { size: 16, weight: 500, align: 'center', colour: '#d7def5' });
  button(cx - 110, y + 140, 220, 54, 'Keep looking', togglePause, { primary: true, size: 19 });
}

function drawConfetti() {
  const age = state.clock - state.wonAt;
  if (age < 0 || age > 6) return;
  const rng = makeRng(seed * 17 + state.levelIndex);
  const colours = ['#ffd95e', '#e2483d', '#2e9d8f', '#f28c28', '#c65b7d', '#8fe3a8'];
  for (let i = 0; i < 110; i++) {
    const x0 = rng() * W;
    const speed = 60 + rng() * 110;
    const sway = 18 + rng() * 30;
    const ph = rng() * Math.PI * 2;
    const size = 4 + rng() * 6;
    const colour = colours[i % colours.length];
    const yy = -30 + ((age * speed + rng() * 500) % (H + 80));
    const xx = x0 + Math.sin(age * 2 + ph) * sway;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, 6 - age));
    ctx.translate(xx, yy);
    ctx.rotate(ph + age * (1 + (i % 5) * 0.4));
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.restore();
  }
}

function drawWon() {
  drawConfetti();
  const { x, y, w } = overlayCard(692, 512);
  const cx = x + w / 2;
  const stars = starsFor(level(), { seconds: state.elapsed, mistakes: state.mistakes, hintsUsed: state.hintsUsed });
  const score = scoreFor({ foundCount: state.found.size, seconds: state.elapsed, mistakes: state.mistakes, hintsUsed: state.hintsUsed });
  text(`${level().name} — solved!`, cx, y + 48, { size: 33, weight: 700, align: 'center', font: "Georgia, 'Times New Roman', serif", colour: '#fff3d6' });
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * 76;
    const sy = y + 104;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 ? 15 : 34;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < stars ? '#ffd95e' : 'rgba(245,238,218,0.16)';
    ctx.fill();
    ctx.strokeStyle = i < stars ? '#c9a24e' : 'rgba(245,238,218,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(`Time ${formatClock(state.elapsed)}   ·   Misses ${state.mistakes}   ·   Hints ${state.hintsUsed}   ·   Score ${score}`,
    cx, y + 158, { size: 18.5, weight: 700, align: 'center', colour: '#d7def5' });
  text('What was hiding:', x + 48, y + 196, { size: 15, weight: 700, colour: '#e8b64c' });
  level().differences.forEach((d, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    text(`•  ${d.label}`, x + 44 + col * 336, y + 224 + row * 27, { size: 13.5, weight: 500, colour: '#eef1fb' });
  });
  const rows = Math.ceil(level().differences.length / 2);
  const by = y + 224 + rows * 27 + 22;
  if (state.levelIndex < LEVELS.length - 1) {
    button(cx - 252, by, 240, 54, 'Next picture', () => { startLevel(state.levelIndex + 1); sfx.tick(); }, { primary: true, size: 19 });
    button(cx + 12, by, 240, 54, 'Play again', () => { startLevel(state.levelIndex); sfx.tick(); }, { size: 19 });
  } else {
    text('That was the last picture — the whole lane is lit.', cx, by + 4, { size: 16.5, weight: 600, align: 'center', colour: '#8fe3a8' });
    button(cx - 130, by + 30, 260, 54, 'Back to the harbour', () => { startLevel(0); sfx.tick(); }, { primary: true, size: 19 });
  }
}

function draw() {
  state.buttons = [];
  drawBackground();
  drawHeader();
  const leftX = drawPanel(0);
  const rightX = drawPanel(1);
  drawMarkers([leftX, rightX]);
  drawFooter();
  if (state.mode === 'menu') drawMenu();
  else if (state.mode === 'paused') drawPaused();
  else if (state.mode === 'won') drawWon();
}

// ---------- input ----------

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  state.hover = toLogical(event);
  const overButton = state.buttons.some((b) => !b.disabled && state.hover.x >= b.x && state.hover.x <= b.x + b.w && state.hover.y >= b.y && state.hover.y <= b.y + b.h);
  canvas.style.cursor = overButton || state.mode === 'playing' ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toLogical(event);
  // overlay buttons are pushed last, so search back-to-front
  for (let i = state.buttons.length - 1; i >= 0; i--) {
    const b = state.buttons[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.mode !== 'playing') return;
  if (y >= PANEL_Y && y <= PANEL_Y + PANEL) {
    if (x >= LEFT_X && x <= LEFT_X + PANEL) panelClick(0, x - LEFT_X, y - PANEL_Y);
    else if (x >= RIGHT_X && x <= RIGHT_X + PANEL) panelClick(1, x - RIGHT_X, y - PANEL_Y);
  }
});

window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'p' || k === 'escape') togglePause();
  else if (k === 'm') { sfx.setMuted(!sfx.isMuted()); sfx.tick(); }
  else if (k === 'r') startLevel(state.levelIndex);
  else if (k >= '1' && k <= '3') startLevel(Number(k) - 1);
  else if ((k === ' ' || k === 'enter') && state.mode === 'menu') { event.preventDefault(); startLevel(state.levelIndex); }
  else if ((k === ' ' || k === 'enter') && state.mode === 'won') {
    event.preventDefault();
    startLevel(state.levelIndex < LEVELS.length - 1 ? state.levelIndex + 1 : 0);
  }
});

// ---------- main loop ----------

applyShot();
if (!shot) {
  const startAt = Number.parseInt(params.get('level') ?? '0', 10);
  if (startAt >= 1 && startAt <= LEVELS.length) startLevel(startAt - 1, 'playing');
  else startLevel(0, 'menu');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    state.clock += dt;
    if (state.mode === 'playing') state.elapsed += dt;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
