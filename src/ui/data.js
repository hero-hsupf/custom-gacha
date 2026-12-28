export const desktopNavigation = [
  ['summon', '召喚首頁', 'spark'],
  ['pools', '卡池列表', 'cards'],
  ['collection', '收藏圖鑑', 'book'],
  ['workshop', '創作工坊', 'tools'],
  ['history', '抽卡歷史', 'history'],
  ['analytics', '數據分析', 'chart'],
  ['settings', '系統設定', 'gear'],
];

export const mobileNavigation = [
  ['summon', '召喚', 'orb'],
  ['collection', '收藏', 'book'],
  ['workshop', '工坊', 'tools'],
  ['profile', '我的', 'person'],
];

export const rarities = ['N', 'R', 'SR', 'SSR', 'UR'];

export const pools = [
  {
    id: 'starry',
    name: '星夜祈願卡池',
    theme: 'starry',
    subtitle: '在星夜之下，向魔法之星許下心願，收集專屬於你的夢幻卡牌！',
    description: '在星夜的光芒下，探尋珍藏的卡片。從魔法星塵到水獺召喚師，感受每一張卡牌的光芒。',
    rates: [60, 25, 10, 4, 1],
  },
  {
    id: 'moon',
    name: '月光密語卡池',
    theme: 'moon',
    subtitle: '循著月光的指引，翻開靜夜的秘密。',
    description: '沿著月光灑落的小徑，看看另一組稀有度分布與示範卡牌。',
    rates: [55, 25, 14, 5, 1],
  },
  {
    id: 'dawn',
    name: '晨曦星語卡池',
    theme: 'dawn',
    subtitle: '迎著第一道光，寫下新的召喚故事。',
    description: '讓曙光照亮收藏之旅，探索晨曦主題的示範機率。',
    rates: [65, 22, 9, 3, 1],
  },
];

export const sampleCards = [
  { name: '水獺召喚師', rarity: 'UR', art: 'cards/card-ur-otter.png' },
  { name: '星夜魔法書', rarity: 'SSR', art: 'cards/card-ssr-spellbook.png' },
  { name: '月光雲海', rarity: 'SR', art: 'cards/card-sr-castle.png' },
  { name: '祈願水晶球', rarity: 'R', art: 'cards/card-r-potion.png' },
  { name: '微光星石', rarity: 'N', art: 'cards/card-n-crystal.png' },
];

export const secondaryPages = {
  collection: ['收藏圖鑑', 'book', '尚無收藏', '從自訂卡池取得的卡片會顯示在這裡。'],
  workshop: ['創作工坊', 'tools', '尚無自訂內容', '建立與編輯功能會在後續版本開放。'],
  history: ['抽卡歷史', 'history', '尚無抽卡紀錄', '目前只開放瀏覽示範卡池。'],
  analytics: ['數據分析', 'chart', '尚無統計資料', '取得抽卡紀錄之後，這裡會顯示統計結果。'],
  settings: ['系統設定', 'gear', '尚無可調整設定', '原型目前使用系統的低動態偏好。'],
  profile: ['個人中心', 'person', '尚無個人紀錄', '可從這裡查看歷史、分析與設定。'],
  showcase: ['收藏展示櫃', 'book', '尚無展示櫃', '展示櫃功能會在後續版本開放。'],
  backup: ['備份與還原', 'cards', '尚無可備份資料', '備份功能會在後續版本開放。'],
};

export function readRoute(hash) {
  const [page, pool] = hash.replace(/^#/, '').split('/');
  if (page === 'summon') {
    return { page, poolIndex: pools.findIndex(({ id }) => id === pool) };
  }
  if (page === 'pools' || page === 'draw' || Object.hasOwn(secondaryPages, page)) return { page };
  return { page: 'summon' };
}

export function wrapPool(index) {
  return (index % pools.length + pools.length) % pools.length;
}
