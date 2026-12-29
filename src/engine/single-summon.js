import { calculatePoolProbabilities } from './pool-probabilities.js';

export function prepareSingleSummon(pool, cards) {
  if (!pool) return { reason: '請選擇已儲存的自訂卡池。' };
  if (!pool.cardIds.length) return { reason: '這個卡池沒有卡片，請先在卡池編輯器加入卡片。' };
  const cardsById = new Map(cards.map(card => [card.id, card]));
  const members = [...new Set(pool.cardIds)].map(id => cardsById.get(id));
  if (members.some(card => !card)) return { reason: '卡池含有找不到的卡片，請重新儲存卡池成員。' };

  const settings = pool.probability ?? { mode: 'equal' };
  const invalid = '機率設定無效，請在卡池編輯器修正後儲存。';
  if (!['equal', 'rarity', 'weight'].includes(settings.mode) || (settings.mode === 'rarity' && !settings.rates)) {
    return { reason: invalid };
  }
  const preview = calculatePoolProbabilities(members, settings);
  if (!preview.valid) {
    return { reason: preview.zeroWeight ? '總權重為 0，請在卡池編輯器調整權重。' : invalid };
  }
  return { results: preview.results };
}

export function pickSingleCard(results, random = Math.random) {
  const eligible = results.filter(result => result.points > 0);
  const total = eligible.reduce((sum, result) => sum + result.points, 0);
  const target = random() * total;
  let cumulative = 0;
  for (const { card, points } of eligible) {
    cumulative += points;
    if (target < cumulative) return card;
  }
  return eligible.at(-1)?.card;
}
