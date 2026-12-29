import assert from 'node:assert/strict';
import test from 'node:test';
import { pickSingleCard, prepareSingleSummon } from '../src/engine/single-summon.js';

const cards = [{ id: 1, rarity: 'N' }, { id: 2, rarity: 'UR' }, { id: 3, rarity: 'UR' }];
const pool = { cardIds: [1, 2, 3] };

test('single summon uses the same distribution in each probability mode', () => {
  for (const [probability, expected] of [
    [{ mode: 'equal' }, [10000 / 3, 10000 / 3, 10000 / 3]],
    [{ mode: 'rarity', rates: { N: 2000, UR: 8000 } }, [2000, 4000, 4000]],
    [{ mode: 'weight', weights: { 1: 1, 2: 2, 3: 7 } }, [1000, 2000, 7000]],
  ]) {
    const { results } = prepareSingleSummon({ ...pool, probability }, cards);
    assert.deepEqual(results.map(result => result.points), expected);
  }
});

test('selection skips zero probabilities and uses half-open cumulative ranges', () => {
  const { results } = prepareSingleSummon({ ...pool, probability: { mode: 'weight', weights: { 1: 0, 2: 1, 3: 9 } } }, cards);
  assert.equal(pickSingleCard(results, () => 0).id, 2);
  assert.equal(pickSingleCard(results, () => 0.099).id, 2);
  assert.equal(pickSingleCard(results, () => 0.1).id, 3);
});

test('empty, missing card and invalid distribution report reasons', () => {
  assert.match(prepareSingleSummon({ cardIds: [] }, cards).reason, /沒有卡片/);
  assert.match(prepareSingleSummon({ cardIds: [4] }, cards).reason, /找不到/);
  assert.match(prepareSingleSummon({ ...pool, probability: { mode: 'rarity', rates: { SSR: 10000 } } }, cards).reason, /無效/);
  assert.match(prepareSingleSummon({ ...pool, probability: { mode: 'weight', weights: { 1: 0, 2: 0, 3: 0 } } }, cards).reason, /總權重為 0/);
});
