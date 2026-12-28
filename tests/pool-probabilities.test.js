import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePoolProbabilities, fullProbability, parsePercent } from '../src/engine/pool-probabilities.js';

const cards = [
  { id: 1, rarity: 'SR' },
  { id: 2, rarity: 'SR' },
  { id: 3, rarity: 'UR' },
];

test('card weights default to one and normalize explicit weights including zero', () => {
  const preview = weights => calculatePoolProbabilities(cards, { mode: 'weight', weights }).results.map(item => item.points);
  assert.deepEqual(preview({}), Array(3).fill(fullProbability / 3));
  assert.deepEqual(preview({ 1: 1, 2: 2, 3: 7 }), [1000, 2000, 7000]);
  assert.deepEqual(preview({ 1: 0, 2: 1, 3: 1 }), [0, 5000, 5000]);
  assert.deepEqual(preview({ 99: 500 }), preview({}));
});

test('card weights reject invalid values and a zero total for nonempty pools', () => {
  for (const weight of [-1, 0.5, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(calculatePoolProbabilities(cards, { mode: 'weight', weights: { 1: weight } }).invalid, true);
  }
  const weights = { 1: 0, 2: 0, 3: 0 };
  assert.equal(calculatePoolProbabilities(cards, { mode: 'weight', weights }).zeroWeight, true);
  assert.deepEqual(calculatePoolProbabilities([], { mode: 'weight', weights }), { valid: true, results: [] });
});

test('equal mode gives every selected card the same probability', () => {
  const { valid, results } = calculatePoolProbabilities(cards, { mode: 'equal' });
  assert.equal(valid, true);
  assert.deepEqual(results, cards.map(card => ({ card, points: fullProbability / cards.length })));
});

test('rarity mode splits each tier evenly and includes zero-probability cards', () => {
  const selected = [...cards, { id: 4, rarity: 'N' }];
  const { valid, total, results } = calculatePoolProbabilities(selected, {
    mode: 'rarity', rates: { N: 0, R: 0, SR: 3333, SSR: 0, UR: 6667 },
  });
  assert.equal(valid, true);
  assert.equal(total, fullProbability);
  assert.deepEqual(results.map(item => item.points), [1666.5, 1666.5, 6667, 0]);
});

test('nonempty rarity pools require an exact 100% total', () => {
  for (const rate of [3999, 4001]) {
    const { valid, total, results } = calculatePoolProbabilities(cards, {
      mode: 'rarity', rates: { SR: 6000, UR: rate },
    });
    assert.equal(valid, false);
    assert.equal(total, 6000 + rate);
    assert.deepEqual(results, []);
  }
});

test('positive tiers require a selected card while unused zero tiers are allowed', () => {
  const { valid, total, missing } = calculatePoolProbabilities(cards, {
    mode: 'rarity', rates: { N: 0, R: 1000, SR: 6000, SSR: 500, UR: 2500 },
  });
  assert.equal(total, fullProbability);
  assert.equal(valid, false);
  assert.deepEqual(missing, ['R', 'SSR']);
});

test('empty pools in either mode may be saved without calculated rows', () => {
  for (const settings of [{ mode: 'equal' }, { mode: 'rarity', rates: { UR: 2000 } }]) {
    const { valid, results } = calculatePoolProbabilities([], settings);
    assert.equal(valid, true);
    assert.deepEqual(results, []);
  }
});

test('percent input supports two decimals and rejects invalid or out of range values', () => {
  for (const [value, points] of [['0', 0], ['.5', 50], ['33.33', 3333], ['100.00', 10000]]) {
    assert.equal(parsePercent(value), points);
  }
  for (const value of ['', '0.001', '-1', '100.01', 'Infinity', 'abc']) assert.ok(Number.isNaN(parsePercent(value)));
  const { valid, invalid } = calculatePoolProbabilities(cards, { mode: 'rarity', rates: { SR: NaN, UR: 10000 } });
  assert.equal(valid, false);
  assert.equal(invalid, true);
});
