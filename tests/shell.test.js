import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { asset } from '../src/ui/components.js';
import { desktopNavigation, mobileNavigation, pools, rarities, readRoute, sampleCards, wrapPool } from '../src/ui/data.js';

test('navigation keeps the order from the design system and resolves each destination', () => {
  assert.deepEqual(desktopNavigation.map(([, label]) => label), ['召喚首頁', '卡池列表', '收藏圖鑑', '創作工坊', '抽卡歷史', '數據分析', '系統設定']);
  assert.deepEqual(mobileNavigation.map(([, label]) => label), ['召喚', '收藏', '工坊', '我的']);
  for (const [page] of [...desktopNavigation, ...mobileNavigation]) assert.equal(readRoute('#' + page).page, page);
  assert.equal(readRoute('#unknown').page, 'summon');
});

test('pool selection wraps and resolves direct links', () => {
  assert.equal(wrapPool(-1), pools.length - 1);
  assert.equal(wrapPool(pools.length), 0);
  for (const [index, pool] of pools.entries()) assert.equal(readRoute('#summon/' + pool.id).poolIndex, index);
  assert.equal(readRoute('#summon/missing').poolIndex, -1);
});

test('each demo pool has complete nonnegative rates summing to 100', () => {
  assert.deepEqual(pools[0].rates, [60, 25, 10, 4, 1]);
  for (const { rates } of pools) {
    assert.equal(rates.length, rarities.length);
    assert.ok(rates.every(rate => Number.isFinite(rate) && rate >= 0));
    assert.equal(rates.reduce((total, rate) => total + rate, 0), 100);
  }
});

test('runtime asset paths point to the existing artwork', async () => {
  const paths = [
    'brand/logo-emblem.png', 'brand/logo-simple.png', 'cards/card-back.png', 'effects/summon-circle.png',
    ...rarities.map(rarity => 'rarity/' + rarity.toLowerCase() + '.png'),
    ...sampleCards.flatMap(card => card.art ? [card.art] : []),
  ];
  await Promise.all(paths.map(path => access(new URL(asset(path)))));
});
