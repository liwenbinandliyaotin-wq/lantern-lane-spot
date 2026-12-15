// Lantern Lane — pure scene logic. No DOM access at import time, so Node
// tests can import this module directly and the browser game shares it.
//
// Every picture is drawn in a 596x596 local space (one panel). A level lists
// its differences once: id, centre, click radius, and a plain-words label
// used for the end-of-level recap. The art module draws the left picture
// plain and the right picture with every difference id switched on, so the
// two pictures can never drift apart anywhere else.

export const PANEL = 596;

export const LEVELS = [
  {
    id: 'harbour',
    name: 'Harbour Dawn',
    tagline: 'Fishing boats, first light, and a lighthouse that cannot decide.',
    parSeconds: 150,
    differences: [
      { id: 'lighthouse-stripe', x: 507, y: 218, r: 42, label: 'The lighthouse stripes changed colour' },
      { id: 'sail-colour', x: 252, y: 332, r: 48, label: 'The big sail changed colour' },
      { id: 'small-boat-gone', x: 420, y: 452, r: 46, label: 'The little rowing boat vanished' },
      { id: 'flag-colour', x: 370, y: 432, r: 38, label: 'The pier flag changed colour' },
      { id: 'extra-crate', x: 132, y: 500, r: 42, label: 'An extra crate appeared on the stack' },
      { id: 'house-window', x: 74, y: 280, r: 36, label: 'A cottage window lit up' },
      { id: 'extra-gull', x: 392, y: 118, r: 38, label: 'One more gull joined the sky' },
    ],
  },
  {
    id: 'market',
    name: 'Lantern Lane Market',
    tagline: 'Dusk stalls, paper lanterns, and one very smug roof cat.',
    parSeconds: 180,
    differences: [
      { id: 'lantern-colour', x: 298, y: 122, r: 40, label: 'The middle lantern changed colour' },
      { id: 'awning-colour', x: 104, y: 332, r: 46, label: 'The left awning changed colour' },
      { id: 'cat-gone', x: 122, y: 150, r: 38, label: 'The roof cat wandered off' },
      { id: 'sign-symbol', x: 458, y: 300, r: 40, label: 'The hanging sign changed its symbol' },
      { id: 'fruit-colour', x: 92, y: 468, r: 44, label: 'The oranges turned into green apples' },
      { id: 'extra-pigeon', x: 334, y: 524, r: 38, label: 'An extra pigeon strutted in' },
      { id: 'curtain-colour', x: 494, y: 192, r: 36, label: 'A curtain changed colour' },
      { id: 'basket-flowers', x: 436, y: 476, r: 38, label: 'The bicycle basket lost its flowers' },
    ],
  },
  {
    id: 'observatory',
    name: 'Observatory Hill',
    tagline: 'A quiet hill, a brass telescope, and fireflies on patrol.',
    parSeconds: 210,
    differences: [
      { id: 'moon-shape', x: 480, y: 105, r: 44, label: 'The moon filled itself in' },
      { id: 'comet-gone', x: 185, y: 94, r: 46, label: 'The comet streaked away' },
      { id: 'telescope-angle', x: 248, y: 266, r: 42, label: 'The telescope swung to a new star' },
      { id: 'dome-window', x: 166, y: 354, r: 36, label: 'The observatory window went dark' },
      { id: 'owl-gone', x: 518, y: 300, r: 38, label: 'The owl left its branch' },
      { id: 'tent-colour', x: 458, y: 440, r: 46, label: 'The tent changed colour' },
      { id: 'lamp-off', x: 148, y: 468, r: 38, label: 'A path lamp went out' },
      { id: 'extra-sapling', x: 78, y: 472, r: 38, label: 'A pine sapling sprouted overnight' },
      { id: 'bright-star', x: 332, y: 132, r: 40, label: 'The brightest star blinked out' },
    ],
  },
];

export function levelByIndex(i) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i | 0))];
}

/**
 * Which difference (if any) a click at panel-local (x, y) hits.
 * `found` is a Set of ids already marked; those never hit again.
 * When circles overlap the nearest centre wins, so a precise click on a
 * small difference is not stolen by a big neighbour.
 */
export function hitTest(level, x, y, found) {
  let best = null;
  let bestDist = Infinity;
  for (const d of level.differences) {
    if (found && found.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

/** Deterministic RNG (mulberry32) so ?seed= replays the same decoration. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded shuffle of a copy; the input order is left alone. */
export function shuffled(items, rng) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Score for a finished (or in-progress) level. Finding is worth the most;
 * dawdling, wrong clicks and hints all shave points off, never below zero.
 */
export function scoreFor({ foundCount, seconds, mistakes, hintsUsed }) {
  const raw = foundCount * 200 - Math.floor(seconds) * 2 - mistakes * 60 - hintsUsed * 90;
  return Math.max(0, raw);
}

/** 1-3 stars for a completed level, judged against its par time. */
export function starsFor(level, { seconds, mistakes, hintsUsed }) {
  let stars = 3;
  if (seconds > level.parSeconds) stars -= 1;
  if (seconds > level.parSeconds * 1.8) stars -= 1;
  if (mistakes >= 4) stars -= 1;
  if (hintsUsed >= 3) stars -= 1;
  return Math.max(1, Math.min(3, stars));
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
