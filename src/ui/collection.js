import { asset, icon, rarityBadge } from './components.js';
import { rarities, secondaryPages } from './data.js';
import { collectionExamples, findCollectionExamples } from './collection-data.js';
import { bindOwnedCards } from './single-summon.js';

const cardBack = 'cards/card-back.png';

function cardArt(card, className) {
  return `<span class="${className}">
    <img src="${asset(card.art ?? cardBack)}" alt="">
    ${card.owned ? '' : `<span class="collection-card-lock">${icon('lock')}</span>`}
  </span>`;
}

function exampleCard(card, selectedId) {
  return `<li class="collection-card" data-rarity="${card.rarity}" data-owned="${card.owned}">
    <button class="collection-card-button" type="button" data-card-id="${card.id}"
      ${card.id === selectedId ? 'aria-current="true"' : ''}
      ${card.owned ? '' : 'aria-label="???，未收藏的示範卡"'}
    >
      ${cardArt(card, 'collection-card-art')}
      ${card.owned ? `<span class="collection-card-rarity">${rarityBadge(card.rarity)}</span>` : ''}
      <span class="collection-card-name">${card.name ?? '???'}</span>
    </button>
  </li>`;
}

function exampleDetails(card) {
  return `
    ${cardArt(card, 'collection-detail-art')}
    <h3>${card.name ?? '???'}</h3>
    <p class="collection-detail-status">${card.owned ? '已收藏' : '未收藏'} · 示範資料</p>
    ${card.owned ? `<p>稀有度 <strong>${card.rarity}</strong></p>` : '<p>取得後即可查看卡片正面。</p>'}`;
}

export function collectionView() {
  const [title, symbol, emptyTitle, emptyDescription] = secondaryPages.collection;
  const total = collectionExamples.length;
  const owned = collectionExamples.filter(card => card.owned).length;
  const percentage = total ? (owned / total * 100).toFixed(1) : '0.0';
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
          <span class="collection-sample-label">示範資料 · ${total} 張</span>
        </header>
        <div class="collection-toolbar">
          <div class="collection-progress">
            <div class="collection-progress-label">
              <span id="collection-progress-title">示範收藏進度</span>
              <span>${owned} / ${total} · ${percentage}%</span>
            </div>
            <progress aria-labelledby="collection-progress-title" max="${total || 1}" value="${owned}"></progress>
          </div>
          <form class="collection-filters" aria-label="篩選示範卡片">
            <label class="collection-search">搜尋卡名
              <input type="search" name="query" placeholder="例如：魔法書">
            </label>
            <label>稀有度
              <select name="rarity">
                <option value="">全部稀有度</option>
                ${[...rarities].reverse().map(rarity => `<option>${rarity}</option>`).join('')}
              </select>
            </label>
            <label>收藏狀態
              <select name="status">
                <option value="">全部狀態</option>
                <option value="owned">已收藏</option>
                <option value="unowned">未收藏</option>
              </select>
            </label>
            <label>排序
              <select name="order">
                <option value="desc">稀有度高到低</option>
                <option value="asc">稀有度低到高</option>
              </select>
            </label>
          </form>
          <p class="collection-results" role="status"></p>
        </div>
        <ul class="collection-grid" aria-label="示範卡片"></ul>
        <p class="collection-no-results" hidden>找不到符合條件的示範卡片。</p>
      </section>
      <section class="panel collection-detail-panel" aria-labelledby="collection-detail-title">
        <header class="panel-heading collection-panel-heading">
          <h2 id="collection-detail-title">${icon('spark')} 卡片詳情</h2>
        </header>
        <div class="collection-detail-content" data-inline-detail></div>
      </section>
      <section class="panel collection-ownership" aria-labelledby="collection-ownership-title">
        <header class="panel-heading collection-panel-heading">
          <h2 id="collection-ownership-title">${icon('spark')} 我的收藏</h2>
        </header>
        <div class="empty-state collection-empty" data-saved-empty>
          <img src="${asset('nav/nav-collection.png')}" alt="">
          <h3>${emptyTitle}</h3>
          <p>${emptyDescription}</p>
          <a class="button button-secondary" href="#summon">返回召喚首頁</a>
        </div>
        <p data-saved-status role="status"></p>
        <div class="saved-card-grid" data-saved-cards></div>
      </section>
    </div>
    <dialog class="modal collection-dialog" aria-labelledby="collection-dialog-title">
      <header class="modal-heading">
        <h2 id="collection-dialog-title">卡片詳情</h2>
        <form method="dialog"><button class="icon-button" aria-label="關閉詳情" autofocus>×</button></form>
      </header>
      <div class="collection-detail-content" data-modal-detail></div>
    </dialog>`;
}

export function bindCollection(container) {
  const filters = container.querySelector('.collection-filters');
  const grid = container.querySelector('.collection-grid');
  const results = container.querySelector('.collection-results');
  const noResults = container.querySelector('.collection-no-results');
  const inlineDetail = container.querySelector('[data-inline-detail]');
  const modalDetail = container.querySelector('[data-modal-detail]');
  const dialog = container.querySelector('.collection-dialog');
  const mobile = matchMedia('(max-width: 767px)');
  let selected;
  let dialogTrigger;
  let visibleCards;

  function refresh() {
    visibleCards = findCollectionExamples(Object.fromEntries(new FormData(filters)));
    selected = visibleCards.find(card => card.id === selected?.id) ?? visibleCards[0];
    grid.innerHTML = visibleCards.map(card => exampleCard(card, selected?.id)).join('');
    results.textContent = `顯示 ${visibleCards.length} / ${collectionExamples.length} 張示範卡片`;
    noResults.hidden = visibleCards.length > 0;
    inlineDetail.innerHTML = selected ? exampleDetails(selected) : '<p>有符合條件的卡片時，詳情會顯示在這裡。</p>';
  }

  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('input', refresh);
  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-card-id]');
    if (!button) return;
    selected = visibleCards.find(card => card.id === button.dataset.cardId);
    for (const cardButton of grid.querySelectorAll('[data-card-id]')) {
      if (cardButton === button) cardButton.setAttribute('aria-current', 'true');
      else cardButton.removeAttribute('aria-current');
    }
    const details = exampleDetails(selected);
    inlineDetail.innerHTML = details;
    if (mobile.matches) {
      dialogTrigger = button;
      modalDetail.innerHTML = details;
      dialog.showModal();
    }
  });
  dialog.addEventListener('close', () => dialogTrigger?.focus({ preventScroll: true }));
  refresh();
  return bindOwnedCards(container);
}
