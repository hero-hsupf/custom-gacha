export const fullProbability = 10_000;

export function parsePercent(input) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input)) return NaN;
  const points = Math.round(Number(input) * 100);
  return points <= fullProbability ? points : NaN;
}

export function calculatePoolProbabilities(cards, settings) {
  if (settings.mode === 'equal') {
    return { valid: true, results: cards.map(card => ({ card, points: fullProbability / cards.length })) };
  }
  if (settings.mode === 'weight') {
    const weights = cards.map(card => settings.weights?.[card.id] ?? 1);
    if (weights.some(weight => !Number.isSafeInteger(weight) || weight < 0)) {
      return { valid: false, invalid: true, results: [] };
    }
    if (cards.length === 0) return { valid: true, results: [] };
    const totalWeight = weights.reduce((sum, weight) => sum + BigInt(weight), 0n);
    if (totalWeight === 0n) return { valid: false, zeroWeight: true, results: [] };
    return {
      valid: true,
      results: cards.map((card, index) => ({
        card,
        points: fullProbability * weights[index] / Number(totalWeight),
      })),
    };
  }

  const entries = Object.entries(settings.rates);
  const invalid = entries.some(([, points]) => !Number.isInteger(points) || points < 0 || points > fullProbability);
  if (invalid) return { valid: false, invalid, results: [] };

  const total = entries.reduce((sum, [, points]) => sum + points, 0);
  if (cards.length === 0) return { valid: true, total, results: [] };

  const counts = new Map();
  for (const { rarity } of cards) counts.set(rarity, (counts.get(rarity) ?? 0) + 1);
  const missing = entries.filter(([rarity, points]) => points > 0 && !counts.has(rarity)).map(([rarity]) => rarity);
  const valid = total === fullProbability && missing.length === 0;
  const results = valid ? cards.map(card => ({
    card,
    points: (settings.rates[card.rarity] ?? 0) / counts.get(card.rarity),
  })) : [];
  return { valid, total, missing, results };
}
