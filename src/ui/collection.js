import { asset, icon, rarityBadge } from './components.js';
import { sampleCards, secondaryPages } from './data.js';

function exampleCard({ name, rarity, art }) {
  return `<li class="collection-card">
    <img class="collection-card-art" src="${asset(art)}" alt="">
    <div class="collection-card-caption">
      ${rarityBadge(rarity)}
      <h3>${name}</h3>
    </div>
  </li>`;
}

export function collectionView() {
  const [title, symbol, emptyTitle, emptyDescription] = secondaryPages.collection;
  return `
    <section class="collection-banner framed" aria-labelledby="collection-title">
      <img class="collection-banner-mascot" src="${asset('mascot/otter-summoner.png')}" alt="">
      <img class="collection-banner-book" src="${asset('cards/card-ssr-spellbook.png')}" alt="">
      <div class="collection-banner-title">
        <h1 id="collection-title" tabindex="-1">${title}</h1>
        <p>探索各種稀有度的魔法卡片</p>
      </div>
    </section>
    <div class="collection-layout">
      <section class="panel collection-examples" aria-labelledby="collection-examples-title">
        <header class="panel-heading collection-panel-heading">
          <h2 id="collection-examples-title">${icon(symbol)} 卡片示例</h2>
          <span class="collection-sample-label">示範資料 · ${sampleCards.length} 張</span>
        </header>
        <ul class="collection-grid" aria-label="示範卡片">${sampleCards.map(exampleCard).join('')}</ul>
      </section>
      <section class="panel collection-ownership" aria-labelledby="collection-ownership-title">
        <header class="panel-heading collection-panel-heading">
          <h2 id="collection-ownership-title">${icon('spark')} 我的收藏</h2>
        </header>
        <div class="empty-state collection-empty">
          <img src="${asset('nav/nav-collection.png')}" alt="">
          <h3>${emptyTitle}</h3>
          <p>${emptyDescription}</p>
          <a class="button button-secondary" href="#summon">返回召喚首頁</a>
        </div>
      </section>
    </div>`;
}
