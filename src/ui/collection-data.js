import { rarities, sampleCards } from './data.js';

export const collectionExamples = [
  ...sampleCards.map(card => ({ ...card, id: card.rarity.toLowerCase(), owned: true })),
  { id: 'mystery-sr', rarity: 'SR', owned: false },
  { id: 'mystery-n', rarity: 'N', owned: false },
];

export function findCollectionExamples({ query = '', rarity = '', status = '', order = 'desc' } = {}) {
  const term = query.trim().toLocaleLowerCase();
  const direction = order === 'asc' ? 1 : -1;
  return collectionExamples.filter(card =>
    (!rarity || card.rarity === rarity) &&
    (!status || card.owned === (status === 'owned')) &&
    (card.name ?? '???').toLocaleLowerCase().includes(term)
  ).sort((first, second) =>
    direction * (rarities.indexOf(first.rarity) - rarities.indexOf(second.rarity))
  );
}
