// Lantern Lane — tiny WebAudio synth. No audio files, no network: every
// sound is a few oscillators with envelopes, created on first user gesture
// (browsers refuse to start an AudioContext before one).

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, { at = 0, dur = 0.22, type = 'sine', gain = 0.5, slideTo = null } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Bright two-note chime; pitch climbs as more differences are found. */
export function chime(foundCount) {
  const base = 523.25 * Math.pow(2, Math.min(foundCount, 8) / 12);
  tone(base, { dur: 0.28, gain: 0.45 });
  tone(base * 1.5, { at: 0.07, dur: 0.34, gain: 0.4 });
  tone(base * 2, { at: 0.14, dur: 0.3, gain: 0.22 });
}

/** Low buzz for a wrong click. */
export function buzz() {
  tone(160, { dur: 0.24, type: 'sawtooth', gain: 0.16, slideTo: 110 });
  tone(80, { dur: 0.24, type: 'triangle', gain: 0.3 });
}

/** Soft tick for buttons and hints. */
export function tick() {
  tone(880, { dur: 0.07, type: 'triangle', gain: 0.22 });
}

export function hintSound() {
  tone(659.25, { dur: 0.18, gain: 0.3 });
  tone(987.77, { at: 0.1, dur: 0.26, gain: 0.3 });
}

/** Little lantern-festival arpeggio on the win panel. */
export function fanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.42, gain: 0.36 }));
  tone(261.63, { dur: 0.9, type: 'triangle', gain: 0.28 });
  tone(392, { at: 0.22, dur: 0.8, type: 'triangle', gain: 0.22 });
}
