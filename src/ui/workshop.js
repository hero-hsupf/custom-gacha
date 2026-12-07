import { asset, icon, rarityBadge } from './components.js';
import { rarities, sampleCards } from './data.js';

const initialCard = sampleCards.find(card => card.rarity === 'SR');
const nameLimit = 30;

export function workshopView() {
  return `
    <section class="workshop-banner framed" aria-labelledby="workshop-title">
      <img class="workshop-banner-mascot" src="${asset('mascot/otter-summoner.png')}" alt="">
      <div class="workshop-banner-heading">
        <h1 id="workshop-title" tabindex="-1">創作工坊</h1>
        <p>編輯你的魔法卡片</p>
      </div>
    </section>
    <div class="workshop-layout">
      <section class="panel" aria-labelledby="workshop-editor-title">
        <header class="panel-heading workshop-panel-heading">
          <h2 id="workshop-editor-title">${icon('tools')} 卡片編輯器</h2>
          <span class="workshop-draft-label">原型 · 尚未儲存</span>
        </header>
        <form class="workshop-form">
          <label for="workshop-name">卡片名稱</label>
          <div class="workshop-name-field">
            <input id="workshop-name" name="name" type="text" maxlength="${nameLimit}"
              value="${initialCard.name}" placeholder="輸入卡片名稱">
            <span class="workshop-name-count" aria-hidden="true">${initialCard.name.length} / ${nameLimit}</span>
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
            <button class="button button-primary" type="button" disabled aria-describedby="workshop-save-note">儲存卡片</button>
            <p id="workshop-save-note">此原型僅供預覽，離開頁面或重新整理後，編輯內容會清除。</p>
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
            <h3 class="workshop-card-name">${initialCard.name}</h3>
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
  let currentUrl;
  let imageRequest = 0;

  function releaseImage() {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = undefined;
  }

  form.addEventListener('submit', event => event.preventDefault());
  name.addEventListener('input', () => {
    title.textContent = name.value.trim() || '未命名卡片';
    counter.textContent = `${name.value.length} / ${nameLimit}`;
  });
  form.querySelector('.workshop-rarity-options').addEventListener('change', () => {
    badge.src = asset(`rarity/${rarity.value.toLowerCase()}.png`);
    badge.alt = rarity.value;
  });
  sample.addEventListener('change', () => {
    imageRequest += 1;
    releaseImage();
    previewImage.dataset.source = 'sample';
    previewImage.src = asset(sample.value);
    fileInput.value = '';
    status.textContent = '';
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const request = ++imageRequest;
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
      }
      return;
    }
    if (request !== imageRequest) {
      URL.revokeObjectURL(url);
      return;
    }
    releaseImage();
    currentUrl = url;
    previewImage.dataset.source = 'local';
    previewImage.src = url;
    sample.value = '';
    status.textContent = '本機圖片已載入預覽。';
  });

  return () => {
    imageRequest += 1;
    releaseImage();
  };
}
