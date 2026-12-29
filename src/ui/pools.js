import { listWorkshopCards } from '../storage/workshop-cards.js';
import { listWorkshopPools, saveWorkshopPool } from '../storage/workshop-pools.js';
import { asset, icon } from './components.js';
import { pools } from './data.js';
import { bindPoolProbability, poolProbabilityView } from './pool-probabilities.js';

export function poolsView() {
  return `
    <div class="pool-page">
      <header class="page-heading">
        <h1 tabindex="-1">卡池列表</h1>
        <a class="text-link" href="#draw">自訂卡池召喚</a>
        <a class="text-link" href="#summon">返回召喚首頁</a>
      </header>
      <div class="pool-management">
        <section class="panel" aria-labelledby="local-pool-heading">
          <header class="panel-heading pool-panel-heading">
            <h2 id="local-pool-heading">${icon('cards')} 我的卡池</h2>
            <button class="button button-secondary" id="pool-new" type="button" disabled>新增卡池</button>
          </header>
          <p id="pool-library-status" class="pool-empty" role="status">正在讀取本機卡池…</p>
          <ul class="pool-library" aria-label="已儲存卡池" hidden></ul>
          <template id="pool-list-entry">
            <li><button class="pool-item" type="button">
              <span class="pool-item-name"></span>
              <span class="pool-item-count"></span>
              <span class="pool-item-action"></span>
            </button></li>
          </template>
        </section>
        <section class="panel" aria-labelledby="pool-editor-heading">
          <header class="panel-heading pool-panel-heading">
            <h2 id="pool-editor-heading">${icon('tools')} 卡池編輯器</h2>
            <span class="small-tag" id="pool-editor-state">尚未儲存</span>
          </header>
          <form class="pool-form">
            <fieldset class="pool-fields" disabled>
              <label for="pool-name-input">卡池名稱</label>
              <input id="pool-name-input" name="name" type="text" maxlength="40" placeholder="輸入卡池名稱" required>
              <label for="pool-description">卡池介紹</label>
              <textarea id="pool-description" name="description" rows="3" maxlength="300" placeholder="輸入卡池介紹（選填）"></textarea>
              <fieldset class="pool-picker">
                <legend>已儲存卡片</legend>
                <div class="pool-picker-bar">
                  <p id="pool-card-count" role="status">已選 0 張</p>
                  <a class="text-link" href="#workshop">前往創作工坊</a>
                </div>
                <p id="pool-card-empty" class="pool-empty">目前沒有已儲存的卡片。</p>
                <div class="pool-card-choices"></div>
              </fieldset>
              ${poolProbabilityView()}
              <div class="pool-save">
                <button class="button button-primary" type="submit" aria-describedby="pool-save-note">儲存卡池</button>
                <p id="pool-save-note">卡池儲存在這台裝置的瀏覽器。</p>
                <p id="pool-save-status" role="status"></p>
              </div>
            </fieldset>
          </form>
          <template id="pool-card-entry">
            <label class="pool-card-choice">
              <input type="checkbox" name="cardIds">
              <img alt="">
              <span class="pool-card-info">
                <span class="pool-card-name"></span>
                <span class="small-tag pool-card-rarity"></span>
              </span>
            </label>
          </template>
        </section>
      </div>
      <section class="pool-examples" aria-labelledby="example-pool-heading">
        <h2 id="example-pool-heading">示範卡池</h2>
        <ul class="pool-list">${pools.map(pool => `<li class="panel">
          <img src="${asset('cards/card-back.png')}" alt=""><div><h3>${pool.name}</h3><p>${pool.description}</p>
          <a class="button button-secondary" href="#summon/${pool.id}">查看卡池<span class="sr-only"> ${pool.name}</span></a></div>
        </li>`).join('')}</ul>
      </section>
    </div>`;
}

export function bindPools(container) {
  const poolList = container.querySelector('.pool-library');
  const poolTemplate = container.querySelector('#pool-list-entry');
  const listStatus = container.querySelector('#pool-library-status');
  const newButton = container.querySelector('#pool-new');
  const editorState = container.querySelector('#pool-editor-state');
  const form = container.querySelector('.pool-form');
  const fields = form.querySelector('.pool-fields');
  const { name, description } = form.elements;
  const picker = form.querySelector('.pool-card-choices');
  const cardTemplate = container.querySelector('#pool-card-entry');
  const cardCount = form.querySelector('#pool-card-count');
  const saveButton = form.querySelector('[type="submit"]');
  const saveStatus = form.querySelector('#pool-save-status');
  const probability = bindPoolProbability(form);
  const savedPools = new Map();
  const cardsById = new Map();
  const objectUrls = [];
  let editingId;
  let disposed = false;

  function renderPoolList() {
    poolList.hidden = savedPools.size === 0;
    listStatus.hidden = !poolList.hidden;
    listStatus.textContent = '目前沒有卡池。可先新增一個卡池。';
    const entries = [...savedPools.values()].reverse().map(pool => {
      const entry = poolTemplate.content.cloneNode(true);
      const button = entry.querySelector('button');
      button.dataset.poolId = pool.id;
      const active = pool.id === editingId;
      if (active) button.setAttribute('aria-current', 'true');
      entry.querySelector('.pool-item-name').textContent = pool.name;
      entry.querySelector('.pool-item-count').textContent = `${pool.cardIds.length} 張卡片`;
      entry.querySelector('.pool-item-action').textContent = active ? '編輯中' : '開啟編輯';
      return entry;
    });
    poolList.replaceChildren(...entries);
  }

  function renderCardChoices(cards) {
    container.querySelector('#pool-card-empty').hidden = cards.length > 0;
    const entries = cards.map(card => {
      cardsById.set(card.id, card);
      const entry = cardTemplate.content.cloneNode(true);
      entry.querySelector('input').value = card.id;
      entry.querySelector('.pool-card-name').textContent = card.name;
      entry.querySelector('.pool-card-rarity').textContent = card.rarity;
      if (card.image.kind === 'local') {
        const url = URL.createObjectURL(card.image.blob);
        objectUrls.push(url);
        entry.querySelector('img').src = url;
      } else {
        entry.querySelector('img').src = asset(card.image.path);
      }
      return entry;
    });
    picker.replaceChildren(...entries);
  }

  function selectedCardIds() {
    return [...picker.querySelectorAll('input:checked')].map(input => Number(input.value));
  }

  function updateCount() {
    const ids = selectedCardIds();
    cardCount.textContent = `已選 ${ids.length} 張`;
    probability.selectCards(ids.map(id => cardsById.get(id)));
  }

  function openPool(pool) {
    editingId = pool?.id;
    name.value = pool?.name ?? '';
    description.value = pool?.description ?? '';
    name.setCustomValidity('');
    const selected = new Set(pool?.cardIds);
    for (const input of picker.querySelectorAll('input')) input.checked = selected.has(Number(input.value));
    probability.load(pool?.probability);
    updateCount();
    editorState.textContent = pool ? '已儲存於本機' : '尚未儲存';
    saveStatus.textContent = '';
    renderPoolList();
    name.focus();
  }

  function disableControls(disabled) {
    fields.disabled = disabled;
    newButton.disabled = disabled;
    for (const button of poolList.querySelectorAll('button')) button.disabled = disabled;
  }

  newButton.addEventListener('click', () => openPool());
  poolList.addEventListener('click', event => {
    const button = event.target.closest('[data-pool-id]');
    if (button) openPool(savedPools.get(Number(button.dataset.poolId)));
  });
  form.addEventListener('input', () => {
    name.setCustomValidity('');
    editorState.textContent = editingId === undefined ? '尚未儲存' : '有未儲存的變更';
    saveStatus.textContent = '';
  });
  picker.addEventListener('change', updateCount);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.disabled) return;
    const { settings, valid } = probability.validate();
    if (!valid) return;
    const poolName = name.value.trim();
    if (!poolName) {
      name.setCustomValidity('請輸入卡池名稱。');
      name.reportValidity();
      return;
    }
    const existing = editingId !== undefined;
    const record = { name: poolName, description: description.value.trim(), cardIds: selectedCardIds(), probability: settings };
    if (existing) record.id = editingId;
    disableControls(true);
    saveStatus.textContent = '正在儲存卡池…';
    try {
      const saved = await saveWorkshopPool(record);
      if (disposed) return;
      editingId = saved.id;
      savedPools.set(saved.id, saved);
      name.value = saved.name;
      description.value = saved.description;
      editorState.textContent = '已儲存於本機';
      saveStatus.textContent = existing ? '已更新這個卡池。' : '已儲存卡池，可從「我的卡池」開啟。';
      renderPoolList();
    } catch {
      if (!disposed) saveStatus.textContent = '儲存失敗。編輯內容仍在表單中，請再試一次。';
    } finally {
      if (!disposed) {
        disableControls(false);
        if (document.activeElement === document.body) saveButton.focus({ preventScroll: true });
      }
    }
  });

  Promise.all([listWorkshopPools(), listWorkshopCards()]).then(([records, cards]) => {
    if (disposed) return;
    for (const pool of records) savedPools.set(pool.id, pool);
    renderPoolList();
    renderCardChoices(cards);
    disableControls(false);
  }).catch(() => {
    if (!disposed) listStatus.textContent = '無法讀取本機資料。請確認瀏覽器允許網站儲存資料，再重新整理。';
  });

  return () => {
    disposed = true;
    for (const url of objectUrls) URL.revokeObjectURL(url);
  };
}
