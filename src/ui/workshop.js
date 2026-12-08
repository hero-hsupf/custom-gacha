import { asset, icon, rarityBadge } from './components.js';
import { rarities, sampleCards } from './data.js';
import { listWorkshopCards, saveWorkshopCard } from '../storage/workshop-cards.js';

const initialCard = sampleCards.find(card => card.rarity === 'SR');
const nameLimit = 30;
const imageSizeLimit = 10_000_000;
const defaultImage = { kind: 'sample', path: initialCard.art };

export function workshopView() {
  return `
    <section class="workshop-banner framed" aria-labelledby="workshop-title">
      <img class="workshop-banner-mascot" src="${asset('mascot/otter-summoner.png')}" alt="">
      <div class="workshop-banner-heading">
        <h1 id="workshop-title" tabindex="-1">創作工坊</h1>
        <p>編輯你的魔法卡片</p>
      </div>
    </section>
    <section class="panel workshop-library" aria-labelledby="workshop-library-title">
      <header class="panel-heading workshop-panel-heading">
        <h2 id="workshop-library-title">${icon('cards')} 已儲存卡片</h2>
        <div class="workshop-library-actions">
          <a class="text-link" href="#pools">管理卡池</a>
          <button class="button button-secondary" id="workshop-new" type="button">新增卡片</button>
        </div>
      </header>
      <p id="workshop-library-status" role="status">正在讀取本機卡片…</p>
      <ul class="workshop-library-list" aria-label="本機卡片" hidden></ul>
      <template id="workshop-library-entry">
        <li><button class="workshop-library-card" type="button">
          <span class="workshop-library-name"></span>
          <span class="workshop-library-rarity"></span>
          <span class="workshop-library-action"></span>
        </button></li>
      </template>
    </section>
    <div class="workshop-layout">
      <section class="panel" aria-labelledby="workshop-editor-title">
        <header class="panel-heading workshop-panel-heading">
          <h2 id="workshop-editor-title">${icon('tools')} 卡片編輯器</h2>
          <span class="workshop-draft-label">尚未儲存</span>
        </header>
        <form class="workshop-form">
          <label for="workshop-name">卡片名稱</label>
          <div class="workshop-name-field">
            <input id="workshop-name" name="name" type="text" maxlength="${nameLimit}"
              placeholder="輸入卡片名稱" required>
            <span class="workshop-name-count" aria-hidden="true">0 / ${nameLimit}</span>
          </div>
          <fieldset class="workshop-rarity">
            <legend>稀有度</legend>
            <div class="workshop-rarity-options">
              ${rarities.map(rarity => `<label>
                <input class="sr-only" type="radio" name="rarity" value="${rarity}"${rarity === initialCard.rarity ? ' checked' : ''}>
                ${rarityBadge(rarity)}
              </label>`).join('')}
            </div>
          </fieldset>
          <label for="workshop-sample">示範圖片</label>
          <select id="workshop-sample" name="sample">
            <option value="" disabled>使用本機圖片</option>
            ${sampleCards.map(card => `<option value="${card.art}"${card === initialCard ? ' selected' : ''}>${card.name}</option>`).join('')}
          </select>
          <label for="workshop-file">選擇本機圖片</label>
          <input id="workshop-file" type="file" accept="image/*" aria-describedby="workshop-image-status">
          <p id="workshop-image-status" class="workshop-image-status" role="status"></p>
          <div class="workshop-save">
            <button class="button button-primary" type="submit" disabled aria-describedby="workshop-save-note">儲存卡片</button>
            <p id="workshop-save-note">卡片及圖片儲存在這台裝置的瀏覽器。清除網站資料會移除已儲存的卡片。</p>
            <p id="workshop-save-status" role="status"></p>
          </div>
        </form>
      </section>
      <section class="panel workshop-preview-panel" aria-labelledby="workshop-preview-title">
        <header class="panel-heading workshop-panel-heading">
          <h2 id="workshop-preview-title">${icon('spark')} 即時卡片預覽</h2>
        </header>
        <div class="workshop-card">
          <div class="workshop-card-art">
            <div class="workshop-card-illustration">
              <img src="${asset(initialCard.art)}" data-source="sample" alt="預覽卡面">
            </div>
          </div>
          <div class="workshop-card-caption">
            ${rarityBadge(initialCard.rarity)}
            <h3 class="workshop-card-name">未命名卡片</h3>
          </div>
        </div>
      </section>
    </div>`;
}

export function bindWorkshop(container) {
  const form = container.querySelector('.workshop-form');
  const { name, sample, rarity } = form.elements;
  const fileInput = container.querySelector('#workshop-file');
  const counter = container.querySelector('.workshop-name-count');
  const card = container.querySelector('.workshop-card');
  const title = card.querySelector('.workshop-card-name');
  const badge = card.querySelector('.rarity-badge');
  const previewImage = card.querySelector('.workshop-card-art img');
  const status = container.querySelector('#workshop-image-status');
  const saveButton = form.querySelector('[type="submit"]');
  const saveStatus = container.querySelector('#workshop-save-status');
  const draftLabel = container.querySelector('.workshop-draft-label');
  const newButton = container.querySelector('#workshop-new');
  const library = container.querySelector('.workshop-library-list');
  const libraryStatus = container.querySelector('#workshop-library-status');
  const libraryEntry = container.querySelector('#workshop-library-entry');
  const savedCards = new Map();
  const fields = form.querySelectorAll('input, select');
  let editingId;
  let image = defaultImage;
  let currentUrl;
  let imageRequest = 0;
  let imagePending = false;
  let storageReady = false;
  let saving = false;
  let disposed = false;

  function releaseImage() {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = undefined;
  }

  function previewName() {
    title.textContent = name.value.trim() || '未命名卡片';
    counter.textContent = `${name.value.length} / ${nameLimit}`;
  }

  function previewRarity() {
    badge.src = asset(`rarity/${rarity.value.toLowerCase()}.png`);
    badge.alt = rarity.value;
  }

  function previewCardImage(nextImage, url) {
    releaseImage();
    image = nextImage;
    previewImage.dataset.source = image.kind;
    if (image.kind === 'local') {
      currentUrl = url ?? URL.createObjectURL(image.blob);
      previewImage.src = currentUrl;
      sample.value = '';
    } else {
      previewImage.src = asset(image.path);
      sample.value = image.path;
    }
  }

  function updateSaveButton() {
    saveButton.disabled = !storageReady || saving || imagePending;
  }

  function markChanged() {
    draftLabel.textContent = editingId === undefined ? '尚未儲存' : '有未儲存的變更';
    saveStatus.textContent = '';
  }

  function renderLibrary() {
    library.hidden = savedCards.size === 0;
    libraryStatus.hidden = !library.hidden;
    libraryStatus.textContent = library.hidden ? '目前沒有已儲存的卡片。' : '';
    const entries = [...savedCards.values()].reverse().map(({ id, name: cardName, rarity: cardRarity }) => {
      const entry = libraryEntry.content.cloneNode(true);
      const button = entry.querySelector('button');
      const active = id === editingId;
      button.dataset.cardId = id;
      if (active) button.setAttribute('aria-current', 'true');
      entry.querySelector('.workshop-library-name').textContent = cardName;
      entry.querySelector('.workshop-library-rarity').textContent = cardRarity;
      entry.querySelector('.workshop-library-action').textContent = active ? '編輯中' : '開啟編輯';
      return entry;
    });
    library.replaceChildren(...entries);
  }

  function openCard(record) {
    imageRequest += 1;
    imagePending = false;
    editingId = record?.id;
    name.value = record?.name ?? '';
    name.setCustomValidity('');
    rarity.value = record?.rarity ?? initialCard.rarity;
    fileInput.value = '';
    previewName();
    previewRarity();
    previewCardImage(record?.image ?? defaultImage);
    status.textContent = image.kind === 'local' ? '已載入儲存的本機圖片。' : '';
    saveStatus.textContent = '';
    draftLabel.textContent = record ? '已儲存於本機' : '尚未儲存';
    if (storageReady) renderLibrary();
    updateSaveButton();
    name.focus();
  }

  newButton.addEventListener('click', () => openCard());
  library.addEventListener('click', event => {
    const button = event.target.closest('[data-card-id]');
    if (button && !saving) openCard(savedCards.get(Number(button.dataset.cardId)));
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saveButton.disabled) return;
    const cardName = name.value.trim();
    if (!cardName) {
      name.setCustomValidity('請輸入卡片名稱。');
      name.reportValidity();
      return;
    }
    const existing = editingId !== undefined;
    const record = { name: cardName, rarity: rarity.value, image };
    if (existing) record.id = editingId;
    saving = true;
    updateSaveButton();
    newButton.disabled = true;
    for (const field of fields) field.disabled = true;
    for (const button of library.querySelectorAll('button')) button.disabled = true;
    saveStatus.textContent = '正在儲存卡片…';
    try {
      const saved = await saveWorkshopCard(record);
      if (disposed) return;
      editingId = saved.id;
      savedCards.set(saved.id, saved);
      name.value = saved.name;
      previewName();
      draftLabel.textContent = '已儲存於本機';
      saveStatus.textContent = existing ? '已更新這張卡片。' : '已儲存卡片，可從上方清單開啟。';
    } catch (error) {
      if (disposed) return;
      saveStatus.textContent = error?.name === 'QuotaExceededError'
        ? '瀏覽器儲存空間不足。請改用較小的圖片後再試。'
        : '儲存失敗。編輯內容仍在表單中，請再試一次。';
    } finally {
      if (!disposed) {
        saving = false;
        newButton.disabled = false;
        for (const field of fields) field.disabled = false;
        renderLibrary();
        updateSaveButton();
        if (document.activeElement === document.body) saveButton.focus({ preventScroll: true });
      }
    }
  });

  name.addEventListener('input', () => {
    name.setCustomValidity('');
    previewName();
    markChanged();
  });
  form.querySelector('.workshop-rarity-options').addEventListener('change', () => {
    previewRarity();
    markChanged();
  });
  sample.addEventListener('change', () => {
    imageRequest += 1;
    imagePending = false;
    previewCardImage({ kind: 'sample', path: sample.value });
    fileInput.value = '';
    status.textContent = '';
    markChanged();
    updateSaveButton();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const request = ++imageRequest;
    if (file.size > imageSizeLimit) {
      fileInput.value = '';
      status.textContent = '請選擇 10 MB 以下的圖片。';
      imagePending = false;
      updateSaveButton();
      return;
    }
    imagePending = true;
    updateSaveButton();
    const url = URL.createObjectURL(file);
    const candidate = new Image();
    candidate.src = url;
    try {
      await candidate.decode();
    } catch {
      URL.revokeObjectURL(url);
      if (request === imageRequest) {
        fileInput.value = '';
        status.textContent = '這個檔案無法顯示，請選擇可讀取的圖片。';
        imagePending = false;
        updateSaveButton();
      }
      return;
    }
    if (request !== imageRequest) {
      URL.revokeObjectURL(url);
      return;
    }
    previewCardImage({ kind: 'local', blob: file }, url);
    status.textContent = '本機圖片已載入預覽。';
    imagePending = false;
    markChanged();
    updateSaveButton();
  });

  listWorkshopCards().then(records => {
    if (disposed) return;
    for (const record of records) savedCards.set(record.id, record);
    storageReady = true;
    renderLibrary();
    updateSaveButton();
  }).catch(() => {
    if (!disposed) libraryStatus.textContent = '無法讀取本機卡片。請確認瀏覽器允許網站儲存資料，再重新整理。';
  });

  return () => {
    disposed = true;
    imageRequest += 1;
    releaseImage();
  };
}
