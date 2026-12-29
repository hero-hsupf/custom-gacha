import { pools, rarities, readRoute, secondaryPages } from './data.js';
import { asset, icon, navLinks, rates, sampleCardList } from './components.js';
import { renderShell } from './shell.js';
import { bindCollection, collectionView } from './collection.js';
import { bindWorkshop, workshopView } from './workshop.js';
import { bindPools, poolsView } from './pools.js';
import { bindSingleSummon, bindSummonHistory, summonResultView, summonHistoryView } from './single-summon.js';

import { listWorkshopPools } from '../storage/workshop-pools.js';
import { listWorkshopCards } from '../storage/workshop-cards.js';
import { prepareSingleSummon } from '../engine/single-summon.js';

const main = document.querySelector('main');
const dialog = document.querySelector('#details-dialog');
let activePool = 0;
let selectablePools = pools;
let workshopCards = [];
let disposeHomeContent;
let homeLoadError = false;

function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
let dialogTrigger;
let disposePage;

const cover = asset('cards/card-back.png');
const mascot = asset('mascot/otter-summoner.png');

function homeView() {
  const pool = selectablePools[activePool];
  const title = escapeText(pool.name);
  const description = escapeText(pool.description ?? '');
  const mode = { equal: '等機率', rarity: '稀有度機率抽卡', weight: '個別卡片權重' }[pool.probability?.mode ?? 'equal'];
  const label = pool.custom ? '自訂卡池' : '示範卡池';
  return `
    <section class="hero framed" data-theme="${pool.theme}" aria-labelledby="pool-name">
      <header class="hero-heading">
        <div class="pool-ribbon">${label}</div>
        <h1 id="pool-name" tabindex="-1">${title}</h1>
        <div class="heading-ornament" aria-hidden="true"></div>
        <p>${pool.custom ? description : pool.subtitle}</p>
      </header>
      <div class="hero-scene">
        <div class="hero-art" aria-hidden="true">
          <div class="moon-glow"></div>
          <img class="summon-circle" src="${asset('effects/summon-circle.png')}" alt="">
          <img class="hero-mascot" src="${mascot}" alt="">
          <img class="hero-card hero-card-echo" src="${cover}" alt="">
          <img class="hero-card hero-card-front" src="${cover}" alt="">
        </div>
        <p class="mascot-note">歡迎來到「${title}」！<br>一起召喚充滿魔法的卡牌吧！</p>
        <div class="pool-steppers">
          <button class="icon-button stepper" type="button" data-step="-1" aria-label="上一個卡池"><img src="${asset('ui/button-arrow-left.png')}" alt=""></button>
          <button class="icon-button stepper" type="button" data-step="1" aria-label="下一個卡池"><img src="${asset('ui/button-arrow-right.png')}" alt=""></button>
        </div>
      </div>
      <div class="hero-board">
        <dl class="pool-modes panel">
          <div><dt>召喚模式</dt><dd>${icon('cards')}${pool.custom ? (mode ?? '設定無效') : '稀有度機率抽卡'}</dd></div>
          <div><dt>活動模式</dt><dd><span class="infinity" aria-hidden="true">∞</span>無限免費抽卡</dd></div>
          <div><dt>標準演出時間</dt><dd>${icon('play')}<span><span class="duration-prefix">標準演出 </span>3–5 秒</span></dd></div>
        </dl>
        <div class="hero-bottom">
          <section class="rate-preview panel" aria-labelledby="rate-heading">
            <h2 id="rate-heading"><span aria-hidden="true">✦</span> 本卡池稀有度機率</h2>${rates(pool)}
          </section>
          <div class="draw-actions">
            <div class="draw-buttons">
              <button type="button" id="start-summon" class="button button-secondary button-ornate" disabled aria-describedby="draw-note">單次召喚</button>
              <button type="button" class="button button-primary button-ornate" disabled aria-describedby="draw-note">十連召喚</button>
            </div>
            <p id="draw-note" role="status">${pool.custom ? '讀取召喚設定中…' : '示範卡池僅供預覽'}</p>
          </div>
        </div>
      </div>
    </section>
    <div class="pool-indicators" role="group" aria-label="選擇卡池">
      ${selectablePools.map(({ name }, index) => `<button type="button" data-pool="${index}" aria-label="${escapeText(name)}" aria-pressed="${index === activePool}"></button>`).join('')}
    </div>
    <div class="home-pool-picker">
      <label for="summon-pool">選擇卡池</label>
      <select id="summon-pool">${selectablePools.map((item, index) => `<option value="${index}"${index === activePool ? ' selected' : ''}>${escapeText(item.name)} · ${item.custom ? '自訂' : '示範'}</option>`).join('')}</select>
      <a class="text-link" href="#pools">管理卡池</a>
      ${homeLoadError ? '<p role="status">無法讀取自訂卡池。請重新整理再試。</p>' : ''}
    </div>
    ${pool.custom ? summonResultView() : ''}
    <div class="home-panels">
      <section class="panel collection-preview" aria-labelledby="sample-heading">
        <header class="panel-heading">
          <h2 id="sample-heading">${icon('spark')} 卡片示例</h2>
          <div class="summon-links">
            <a class="text-link" href="#history">查看抽卡歷史</a>
          </div>
        </header>
        ${sampleCardList()}
      </section>
      <section class="panel pool-details" aria-label="卡池資訊">
        <header class="panel-heading details-heading">
          <h2>${icon('cards')} 卡池詳情</h2>
          <button class="text-link" type="button" data-dialog="rates" aria-haspopup="dialog">${icon('percent')} 機率詳情</button>
          <button class="text-link" type="button" data-dialog="contents" aria-haspopup="dialog">${icon('list')} 可獲得內容</button>
        </header>
        <div class="details-body">
          <img class="details-cover" src="${cover}" alt="">
          <div><h3>${title}</h3><span class="small-tag">${label}</span><p>${description}</p></div>
        </div>
      </section>
    </div>`;
}

function emptyView(page) {
  const [title, symbol, heading, description] = secondaryPages[page];
  const profileLinks = [
    ['history', '抽卡歷史', 'history'], ['analytics', '數據分析', 'chart'],
    ['showcase', '收藏展示櫃', 'book'], ['backup', '備份與還原', 'cards'], ['settings', '系統設定', 'gear'],
  ];
  return `<section class="page-panel panel">
    <header class="page-heading"><h1 tabindex="-1">${title}</h1><a class="text-link" href="#summon">返回召喚首頁</a></header>
    ${page === 'profile' ? `<nav class="profile-links" aria-label="個人中心導覽">${navLinks(profileLinks, page)}</nav>` : ''}
    <div class="empty-state">${icon(symbol)}<h2>${heading}</h2><p>${description}</p></div>
  </section>`;
}

const pageViews = { summon: homeView, pools: poolsView, collection: collectionView, workshop: workshopView, history: summonHistoryView };
const pageBindings = { pools: bindPools, collection: bindCollection, workshop: bindWorkshop, history: bindSummonHistory };

function renderHome() {
  disposeHomeContent?.();
  main.innerHTML = homeView();
  const pool = selectablePools[activePool];
  disposeHomeContent = pool.custom ? bindSingleSummon(main, pool.custom, workshopCards) : undefined;
  main.querySelector('#summon-pool').addEventListener('change', event => {
    selectPool(Number(event.target.value), '#summon-pool');
  });
}

function mountHome(moveFocus, legacyDraw, customId) {
  let disposed = false;
  homeLoadError = false;
  if (legacyDraw || customId) {
    main.innerHTML = '<h1 tabindex="-1">讀取卡池中…</h1>';
  } else {
    renderHome();
  }
  if (moveFocus) main.querySelector('h1').focus({ preventScroll: true });
  Promise.all([listWorkshopPools(), listWorkshopCards()]).then(([saved, cards]) => {
    if (disposed) return;
    workshopCards = cards;
    selectablePools = [...pools, ...saved.map(pool => ({
      ...pool, id: `custom-${pool.id}`, custom: pool, theme: 'starry', rates: customRates(pool, cards),
    }))];
    if (legacyDraw) activePool = saved.length ? pools.length : 0;
    else if (customId) activePool = Math.max(0, selectablePools.findIndex(pool => pool.id === customId));
    if (legacyDraw || customId) history.replaceState(null, '', `#summon/${selectablePools[activePool].id}`);
    if (saved.length || legacyDraw || customId) {
      const focusHeading = document.activeElement === main.querySelector('h1');
      if (legacyDraw || customId) {
        renderHome();
        if (focusHeading) main.querySelector('h1').focus({ preventScroll: true });
      } else {
        // Keep the current hero and its focused controls while adding the saved choices.
        const fresh = document.createElement('template');
        fresh.innerHTML = homeView();
        for (const selector of ['.pool-indicators', '#summon-pool']) {
          main.querySelector(selector).innerHTML = fresh.content.querySelector(selector).innerHTML;
        }
      }
    }
  }).catch(() => {
    if (disposed) return;
    homeLoadError = true;
    renderHome();
  });
  return () => {
    disposed = true;
    disposeHomeContent?.();
    disposeHomeContent = undefined;
  };
}

function renderRoute(moveFocus = false) {
  const { page, poolIndex } = readRoute(location.hash);
  if (dialog.open) dialog.close();
  disposePage?.();
  renderShell(page);
  if (moveFocus) window.scrollTo(0, 0);
  if (page === 'summon' || page === 'draw') {
    const target = location.hash.split('/')[1];
    selectablePools = pools;
    activePool = poolIndex >= 0 ? poolIndex : 0;
    document.title = '召喚首頁 · Custom Gacha';
    disposePage = mountHome(moveFocus, page === 'draw', target?.startsWith('custom-') ? target : undefined);
    return;
  }
  const view = pageViews[page] ?? emptyView;
  main.innerHTML = view(page);
  disposePage = pageBindings[page]?.(main);
  const heading = main.querySelector('h1');
  document.title = `${heading.textContent} · Custom Gacha`;
  if (moveFocus) heading.focus({ preventScroll: true });
}

function selectPool(index, focusSelector) {
  activePool = (index + selectablePools.length) % selectablePools.length;
  history.replaceState(null, '', `#summon/${selectablePools[activePool].id}`);
  renderHome();
  main.querySelector(focusSelector)?.focus({ preventScroll: true });
  document.querySelector('#pool-announcement').textContent = `目前卡池：${selectablePools[activePool].name}`;
}

function customRates(pool, cards) {
  const { results = [] } = prepareSingleSummon(pool, cards);
  return rarities.map(rarity => results.reduce((total, row) =>
    total + (row.card.rarity === rarity ? row.points / 100 : 0), 0));
}

function openDialog(kind, trigger) {
  const pool = selectablePools[activePool];
  dialogTrigger = trigger;
  const title = dialog.querySelector('#dialog-title');
  const content = dialog.querySelector('#dialog-content');
  if (pool.custom && (kind === 'rates' || kind === 'contents')) {
    const { results, reason } = prepareSingleSummon(pool.custom, workshopCards);
    title.textContent = kind === 'rates' ? '機率詳情' : '可獲得內容';
    content.replaceChildren();
    const list = document.createElement('ul');
    const members = kind === 'rates'
      ? (results ?? []).map(({ card, points }) => `${card.name} · ${(points / 100).toFixed(4)}%`)
      : workshopCards.filter(card => pool.custom.cardIds.includes(card.id)).map(card => `${card.name} · ${card.rarity}`);
    for (const member of members) {
      const entry = document.createElement('li');
      entry.textContent = member;
      list.append(entry);
    }
    if (members.length) content.append(list);
    else content.textContent = reason ?? '目前沒有卡片。';
  } else if (kind === 'rates') {
    title.textContent = '機率詳情';
    content.innerHTML = `<p><strong>${pool.name}</strong> · 示範機率</p>
      <table><thead><tr><th scope="col">稀有度</th><th scope="col">機率</th></tr></thead>
      <tbody>${rarities.map((rarity, index) => `<tr><th scope="row">${rarity}</th><td>${pool.rates[index].toFixed(2)}%</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">合計</th><td>100.00%</td></tr></tfoot></table>
      <p>此處顯示示範卡池的機率。單次召喚可從自訂卡池進行。</p>`;
  } else if (kind === 'contents') {
    title.textContent = '可獲得內容';
    content.innerHTML = `<p><strong>${pool.name}</strong> · 卡片示例</p>${sampleCardList()}`;
  } else {
    title.textContent = '通知';
    content.innerHTML = '<p>目前沒有通知。</p>';
  }
  dialog.showModal();
}

document.body.insertAdjacentHTML('beforeend', '<p id="pool-announcement" class="sr-only" role="status"></p>');
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
document.addEventListener('click', event => {
  const trigger = event.target.closest('button[data-step], button[data-pool], button[data-dialog]');
  if (!trigger) return;
  if (trigger.hasAttribute('data-dialog')) openDialog(trigger.dataset.dialog, trigger);
  else if (trigger.hasAttribute('data-step')) selectPool(activePool + Number(trigger.dataset.step), `[data-step="${trigger.dataset.step}"]`);
  else selectPool(Number(trigger.dataset.pool), `[data-pool="${trigger.dataset.pool}"]`);
});
dialog.addEventListener('close', () => dialogTrigger?.focus({ preventScroll: true }));
window.addEventListener('hashchange', () => renderRoute(true));
renderRoute();
