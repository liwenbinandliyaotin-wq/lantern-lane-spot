// Node tests for the pure scene logic: node --test "tests/*.test.mjs"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LEVELS, PANEL, formatClock, hitTest, makeRng, scoreFor, shuffled, starsFor,
} from '../game/src/scenes.js';

test('three levels with 7, 8 and 9 differences', () => {
  assert.equal(LEVELS.length, 3);
  assert.deepEqual(LEVELS.map((l) => l.differences.length), [7, 8, 9]);
});

test('every difference sits inside the panel with a sane radius', () => {
  for (const level of LEVELS) {
    const ids = new Set();
    for (const d of level.differences) {
      assert.ok(d.x > 0 && d.x < PANEL && d.y > 0 && d.y < PANEL, `${level.id}/${d.id} in panel`);
      assert.ok(d.r >= 30 && d.r <= 55, `${level.id}/${d.id} radius ${d.r}`);
      assert.ok(d.label.length > 8, `${level.id}/${d.id} has a recap label`);
      assert.ok(!ids.has(d.id), `${level.id}/${d.id} unique`);
      ids.add(d.id);
    }
  }
});

test('clicking a difference centre hits it; empty sky misses', () => {
  for (const level of LEVELS) {
    for (const d of level.differences) {
      assert.equal(hitTest(level, d.x, d.y, new Set())?.id, d.id);
    }
  }
  assert.equal(hitTest(LEVELS[0], 298, 40, new Set()), null);
});

test('already-found differences never hit again', () => {
  const level = LEVELS[1];
  const d = level.differences[0];
  assert.equal(hitTest(level, d.x, d.y, new Set([d.id])), null);
});

test('seeded rng is deterministic and shuffled() keeps every item', () => {
  const a = makeRng(42);
  const b = makeRng(42);
  const seqA = Array.from({ length: 8 }, () => a());
  const seqB = Array.from({ length: 8 }, () => b());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(shuffled(items, makeRng(7)).sort((x, y) => x - y), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8], 'input untouched');
});

test('score rewards finding and punishes dawdling, misses and hints', () => {
  const clean = scoreFor({ foundCount: 7, seconds: 60, mistakes: 0, hintsUsed: 0 });
  const sloppy = scoreFor({ foundCount: 7, seconds: 300, mistakes: 5, hintsUsed: 3 });
  assert.ok(clean > sloppy);
  assert.equal(scoreFor({ foundCount: 0, seconds: 9999, mistakes: 99, hintsUsed: 3 }), 0);
});

test('stars: fast and clean earns three, slow earns fewer, never below one', () => {
  const level = LEVELS[0];
  assert.equal(starsFor(level, { seconds: 60, mistakes: 0, hintsUsed: 0 }), 3);
  assert.equal(starsFor(level, { seconds: 999, mistakes: 9, hintsUsed: 3 }), 1);
});

test('clock formatting', () => {
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(83), '01:23');
  assert.equal(formatClock(600), '10:00');
});
