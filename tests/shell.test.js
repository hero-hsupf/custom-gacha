import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { collectionExamples, findCollectionExamples } from '../src/ui/collection-data.js';
import { asset, navLinks } from '../src/ui/components.js';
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
    'brand/logo-primary.png', 'mascot/otter-summoner.png', 'cards/card-back.png', 'effects/summon-circle.png',
    ...rarities.map(rarity => 'rarity/' + rarity.toLowerCase() + '.png'),
    ...sampleCards.map(card => card.art),
  ];
  await Promise.all(paths.map(path => access(new URL(asset(path)))));
});

test('navigation artwork tracks routes on both layouts', () => {
  const desktop = navLinks(desktopNavigation, 'analytics');
  const mobile = navLinks(mobileNavigation, 'profile');
  assert.match(desktop, /href="#analytics"[^>]*aria-current="page"[^>]*>\s*<img[^>]*nav-stats\.png/);
  assert.match(mobile, /href="#profile"[^>]*aria-current="page"[^>]*>\s*<img[^>]*nav-profile\.png/);
  assert.match(desktop, /href="#summon"[^>]*>\s*<img[^>]*nav-summon\.png/);
  assert.match(mobile, /href="#summon"[^>]*>\s*<img[^>]*nav-summon\.png/);
});

test('collection examples filter by name, rarity, and ownership without changing the sample progress', () => {
  assert.deepEqual(findCollectionExamples({ query: ' 魔法書 ' }).map(card => card.name), ['星夜魔法書']);
  assert.deepEqual(findCollectionExamples({ query: '不存在的卡名' }), []);
  assert.deepEqual(findCollectionExamples({ rarity: 'SR', status: 'unowned' }).map(card => card.id), ['mystery-sr']);
  assert.equal(collectionExamples.filter(card => card.owned).length, 5);
  assert.equal(collectionExamples.length, 7);
  assert.ok(collectionExamples.filter(card => !card.owned).every(card => !card.name && !card.art));
});

test('collection examples sort from either end of the rarity scale', () => {
  const criteria = { status: 'owned' };
  assert.deepEqual(findCollectionExamples({ ...criteria, order: 'asc' }).map(card => card.rarity), rarities);
  assert.deepEqual(findCollectionExamples({ ...criteria, order: 'desc' }).map(card => card.rarity), [...rarities].reverse());
});
