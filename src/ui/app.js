import { desktopNavigation, mobileNavigation, pools, rarities, readRoute, secondaryPages, wrapPool } from './data.js';
import { asset, icon, navLinks, rates, sampleCardList } from './components.js';

const main = document.querySelector('main');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const bottomNav = document.querySelector('#bottom-nav');
const dialog = document.querySelector('#details-dialog');
let activePool = 0;
let dialogTrigger;

const cover = asset('cards/card-back.png');
const mascot = asset('mascot/otter.png');
const logo = asset('brand/logo-emblem.png');
const simpleLogo = asset('brand/logo-simple.png');

function renderShell(page) {
  sidebar.innerHTML = `
    <a class="sidebar-logo" href="#summon" aria-label="Custom Gacha · 召喚首頁"><img src="${logo}" alt=""></a>
    <nav aria-label="桌面導覽">${navLinks(desktopNavigation, page)}</nav>
    <div class="sidebar-sky" aria-hidden="true"></div>`;
  topbar.innerHTML = `
    <a class="mobile-logo" href="#summon" aria-label="Custom Gacha · 召喚首頁"><img src="${logo}" alt=""></a>
    <div class="welcome"><img src="${simpleLogo}" alt=""><span>歡迎回來，創作者！</span>${icon('spark')}</div>
    <div class="top-actions">
      <button type="button" class="icon-button" data-dialog="notifications" aria-label="通知" aria-haspopup="dialog">${icon('bell')}</button>
      <a class="icon-button" href="#profile" aria-label="個人中心"${page === 'profile' ? ' aria-current="page"' : ''}>${icon('person')}</a>
    </div>`;
  bottomNav.innerHTML = navLinks(mobileNavigation, page === 'pools' ? 'summon' :
    ['history', 'analytics', 'settings', 'showcase', 'backup'].includes(page) ? 'profile' : page);
}

function homeView() {
  const pool = pools[activePool];
  return `
    <section class="hero framed" data-theme="${pool.theme}" aria-labelledby="pool-name">
      <header class="hero-heading">
        <div class="pool-ribbon"><span aria-hidden="true">✦</span> 示範卡池 <span aria-hidden="true">✦</span></div>
        <h1 id="pool-name" tabindex="-1">${pool.name}</h1>
        <div class="heading-ornament" aria-hidden="true">✦</div>
        <p>${pool.subtitle}</p>
      </header>
      <div class="hero-scene">
        <div class="hero-art" aria-hidden="true">
          <div class="moon-glow"></div>
          <img class="summon-circle" src="${asset('effects/summon-circle.png')}" alt="">
          <img class="hero-mascot" src="${mascot}" alt="">
          <img class="hero-card hero-card-echo" src="${cover}" alt="">
          <img class="hero-card hero-card-front" src="${cover}" alt="">
        </div>
        <p class="mascot-note">歡迎來到「${pool.name}」！<br>一起召喚充滿魔法的卡牌吧！</p>
        <div class="pool-steppers">
          <button class="icon-button stepper" type="button" data-step="-1" aria-label="上一個卡池">${icon('left')}</button>
          <button class="icon-button stepper" type="button" data-step="1" aria-label="下一個卡池">${icon('right')}</button>
        </div>
      </div>
      <div class="hero-board">
        <dl class="pool-modes panel">
          <div><dt>召喚模式</dt><dd>${icon('cards')}稀有度機率抽卡</dd></div>
          <div><dt>活動模式</dt><dd><span class="infinity" aria-hidden="true">∞</span>無限免費抽卡</dd></div>
          <div><dt>標準演出時間</dt><dd>${icon('play')}<span><span class="duration-prefix">標準演出 </span>3–5 秒</span></dd></div>
        </dl>
        <div class="hero-bottom">
          <section class="rate-preview panel" aria-labelledby="rate-heading">
            <h2 id="rate-heading"><span aria-hidden="true">✦</span> 本卡池稀有度機率</h2>${rates(pool)}
          </section>
          <div class="draw-actions">
            <div class="draw-buttons">
              <button type="button" class="button button-secondary" disabled aria-describedby="draw-note">${icon('spark')}單次召喚</button>
              <button type="button" class="button button-primary" disabled aria-describedby="draw-note">${icon('spark')}十連召喚</button>
            </div>
            <p id="draw-note">召喚尚未開放 · V0.3</p>
          </div>
        </div>
      </div>
    </section>
    <div class="pool-indicators" role="group" aria-label="選擇卡池">
      ${pools.map(({ name }, index) => `<button type="button" data-pool="${index}" aria-label="${name}" aria-pressed="${index === activePool}"></button>`).join('')}
    </div>
    <div class="home-panels">
      <section class="panel collection-preview" aria-labelledby="sample-heading">
        <header class="panel-heading">
          <h2 id="sample-heading">${icon('spark')} 卡片示例</h2>
          <a class="text-link" href="#history">查看抽卡歷史</a>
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
          <div><h3>${pool.name}</h3><span class="small-tag">示範卡池</span><p>${pool.description}</p></div>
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
    ${page === 'collection' ? `<section class="collection-preview" aria-label="卡片示例"><h2>卡片示例</h2>${sampleCardList()}</section>` : ''}
    ${page === 'workshop' ? `<section class="workshop-preview"><h2>工坊功能預覽</h2>
      <ul><li>卡片</li><li>卡池</li><li>稀有度</li><li>機率</li><li>演出與音訊</li></ul>
      <label>卡片名稱（示例） <input type="text" value="星夜魔法書" readonly></label>
    </section>` : ''}
  </section>`;
}

function poolListView() {
  return `<section class="page-panel panel">
    <header class="page-heading"><h1 tabindex="-1">卡池列表</h1><a class="text-link" href="#summon">返回召喚首頁</a></header>
    <ul class="pool-list">${pools.map(pool => `<li class="panel">
      <img src="${cover}" alt=""><div><h2>${pool.name}</h2><p>${pool.description}</p>
      <a class="button button-secondary" href="#summon/${pool.id}">查看卡池<span class="sr-only"> ${pool.name}</span></a></div>
    </li>`).join('')}</ul>
  </section>`;
}

function renderRoute(moveFocus = false) {
  const { page, poolIndex } = readRoute(location.hash);
  if (poolIndex >= 0) activePool = poolIndex;
  if (dialog.open) dialog.close();
  renderShell(page);
  main.innerHTML = page === 'summon' ? homeView() : page === 'pools' ? poolListView() : emptyView(page);
  const heading = main.querySelector('h1');
  document.title = `${page === 'summon' ? '召喚首頁' : heading.textContent} · Custom Gacha`;
  if (moveFocus) {
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
  }
}

function selectPool(index, trigger) {
  activePool = wrapPool(index);
  // Keep direct links, reload and the carousel selection on the same pool.
  history.replaceState(null, '', `#summon/${pools[activePool].id}`);
  main.innerHTML = homeView();
  const selector = trigger.hasAttribute('data-step') ? `[data-step="${trigger.dataset.step}"]` : `[data-pool="${activePool}"]`;
  main.querySelector(selector).focus({ preventScroll: true });
  document.querySelector('#pool-announcement').textContent = `目前卡池：${pools[activePool].name}`;
}

function openDialog(kind, trigger) {
  const pool = pools[activePool];
  dialogTrigger = trigger;
  const title = dialog.querySelector('#dialog-title');
  const content = dialog.querySelector('#dialog-content');
  if (kind === 'rates') {
    title.textContent = '機率詳情';
    content.innerHTML = `<p><strong>${pool.name}</strong> · 示範機率</p>
      <table><thead><tr><th scope="col">稀有度</th><th scope="col">機率</th></tr></thead>
      <tbody>${rarities.map((rarity, index) => `<tr><th scope="row">${rarity}</th><td>${pool.rates[index].toFixed(2)}%</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">合計</th><td>100.00%</td></tr></tfoot></table>
      <p>此機率僅供原型展示。召喚功能將於 V0.3 開放。</p>`;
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
  else if (trigger.hasAttribute('data-step')) selectPool(activePool + Number(trigger.dataset.step), trigger);
  else selectPool(Number(trigger.dataset.pool), trigger);
});
dialog.addEventListener('close', () => dialogTrigger?.focus({ preventScroll: true }));
window.addEventListener('hashchange', () => renderRoute(true));
renderRoute();
