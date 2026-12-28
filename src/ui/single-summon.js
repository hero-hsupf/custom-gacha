import { prepareSingleSummon } from '../engine/single-summon.js';
import { listOwnedCards, listSummons, saveSingleSummon } from '../storage/summon-records.js';
import { listWorkshopCards } from '../storage/workshop-cards.js';
import { listWorkshopPools } from '../storage/workshop-pools.js';
import { asset, icon } from './components.js';

function byNewest(first, second) {
  return second.createdAt - first.createdAt;
}

function cardView(card, detail, urls) {
  const entry = document.createElement('article');
  entry.className = 'summoned-card';
  const art = document.createElement('img');
  art.alt = '';
  if (card.image?.kind === 'local') {
    art.src = URL.createObjectURL(card.image.blob);
    urls.push(art.src);
  } else {
    art.src = asset(card.image?.path ?? 'cards/card-back.png');
  }
  const text = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = card.name;
  const info = document.createElement('p');
  info.textContent = detail;
  text.append(title, info);
  entry.append(art, text);
  return entry;
}

export function singleSummonView() {
  return `
    <header class="page-heading"><h1 tabindex="-1">自訂卡池召喚</h1><a class="text-link" href="#pools">管理卡池</a></header>
    <div class="single-summon">
      <section class="panel summon-controls" aria-labelledby="summon-control-title">
        <header class="panel-heading"><h2 id="summon-control-title">${icon('spark')} 單次召喚</h2></header>
        <div class="summon-content">
          <label for="summon-pool">已儲存的自訂卡池</label>
          <select id="summon-pool" disabled><option value="">請選擇卡池</option></select>
          <p id="summon-status" role="status">讀取自訂卡池中…</p>
          <button id="start-summon" class="button button-primary" aria-describedby="summon-status" disabled>單次召喚</button>
        </div>
      </section>
      <section class="panel" aria-labelledby="summon-result-title">
        <header class="panel-heading"><h2 id="summon-result-title" tabindex="-1">${icon('cards')} 召喚結果</h2></header>
        <div class="summon-content">
          <div id="summon-result" aria-live="polite"></div>
          <div class="summon-links">
            <button id="next-summon" class="button button-secondary" hidden>準備下一次召喚</button>
            <a class="text-link" href="#history">抽卡歷史</a>
            <a class="text-link" href="#collection">收藏圖鑑</a>
          </div>
        </div>
      </section>
    </div>`;
}

export function bindSingleSummon(container) {
  const select = container.querySelector('#summon-pool');
  const status = container.querySelector('#summon-status');
  const button = container.querySelector('#start-summon');
  const next = container.querySelector('#next-summon');
  const result = container.querySelector('#summon-result');
  const urls = [];
  let pools = [];
  let cards = [];
  let busy = false;
  let completed = false;
  let disposed = false;

  function updateControls() {
    const pool = pools.find(item => item.id === Number(select.value));
    const { reason } = prepareSingleSummon(pool, cards);
    select.disabled = busy || pools.length === 0;
    button.disabled = busy || completed || Boolean(reason);
    next.hidden = !completed;
    status.textContent = busy ? '正在保存召喚結果…' : completed ? '這次召喚已儲存。'
      : pools.length ? (reason ?? '可執行一次召喚。') : '目前沒有已儲存的自訂卡池。';
  }

  function showResult(record) {
    for (const url of urls.splice(0)) URL.revokeObjectURL(url);
    result.replaceChildren();
    if (!record) {
      result.textContent = '完成召喚後，結果會顯示在這裡。';
      return;
    }
    result.append(cardView(record.card, `${record.card.rarity} · ${record.poolName} · 持有 ${record.count} 張`, urls));
  }

  select.addEventListener('change', () => {
    completed = false;
    updateControls();
  });
  next.addEventListener('click', () => {
    completed = false;
    updateControls();
    button.focus();
  });
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    busy = true;
    updateControls();
    try {
      const record = await saveSingleSummon(Number(select.value), crypto.randomUUID());
      if (disposed) return;
      completed = true;
      showResult(record);
      container.querySelector('#summon-result-title').focus();
    } catch {
      if (!disposed) {
        button.disabled = true;
        select.disabled = false;
        status.textContent = '召喚未能完成。請重新整理，確認卡池設定與儲存空間後再試。';
      }
      return;
    } finally {
      busy = false;
    }
    if (!disposed) updateControls();
  });

  Promise.all([listWorkshopPools(), listWorkshopCards(), listSummons()]).then(([savedPools, savedCards, records]) => {
    if (disposed) return;
    pools = savedPools;
    cards = savedCards;
    for (const pool of pools) select.add(new Option(pool.name, pool.id));
    const latest = records.sort(byNewest)[0];
    select.value = String(latest?.poolId ?? pools[0]?.id ?? '');
    if (select.selectedIndex === -1) select.selectedIndex = 0;
    showResult(latest);
    updateControls();
  }).catch(() => {
    if (!disposed) status.textContent = '無法讀取本機召喚資料。請重新整理再試。';
  });

  return () => {
    disposed = true;
    for (const url of urls) URL.revokeObjectURL(url);
  };
}

export function summonHistoryView() {
  return `<header class="page-heading"><h1 tabindex="-1">抽卡歷史</h1><a class="text-link" href="#draw">前往自訂卡池召喚</a></header>
    <section class="panel summon-content" aria-label="召喚紀錄">
      <p data-saved-empty>尚無抽卡紀錄</p><p data-saved-status role="status"></p><div class="saved-card-grid" data-saved-cards></div>
    </section>`;
}

export function bindSummonHistory(container) {
  return bindSavedCards(container, async () => (await listSummons()).sort(byNewest), record =>
    `${record.card.rarity} · ${record.poolName} · ${new Date(record.createdAt).toLocaleString('zh-TW')}`);
}

export function bindOwnedCards(container) {
  return bindSavedCards(container.querySelector('.collection-ownership'), listOwnedCards, record =>
    `${record.card.rarity} · 持有 ${record.count} 張`);
}

function bindSavedCards(container, load, detail) {
  const urls = [];
  let disposed = false;
  load().then(records => {
    if (disposed || records.length === 0) return;
    container.querySelector('[data-saved-empty]').hidden = true;
    container.querySelector('[data-saved-cards]').append(...records.map(record => cardView(record.card, detail(record), urls)));
  }).catch(() => {
    if (disposed) return;
    container.querySelector('[data-saved-empty]').hidden = true;
    container.querySelector('[data-saved-status]').textContent = '無法讀取本機資料。請重新整理再試。';
  });
  return () => {
    disposed = true;
    for (const url of urls) URL.revokeObjectURL(url);
  };
}
