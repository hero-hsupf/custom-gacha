import { asset } from '../ui/components.js';

export function playSingleReveal(card, onReveal, onClose) {
  const dialog = document.createElement('dialog');
  dialog.className = 'summon-reveal';
  dialog.dataset.phase = 'opening';
  dialog.setAttribute('aria-labelledby', 'reveal-title');
  dialog.innerHTML = `
    <div class="reveal-scene">
      <h2 id="reveal-title" tabindex="-1">單次召喚</h2>
      <div class="reveal-stage">
        <img class="reveal-circle" src="${asset('effects/summon-circle.png')}" alt="">
        <img class="reveal-trail" src="${asset('ui/sparkle-trail.png')}" alt="">
        ${['small', 'medium', 'tiny', 'large', 'tall', 'small'].map(size =>
          `<img class="reveal-sparkle" src="${asset(`ui/sparkle-gold-${size}.png`)}" alt="">`).join('')}
        <div class="reveal-glow"></div>
        <img class="reveal-orbit" src="${asset('ui/sparkle-orbit.png')}" alt="">
        <button type="button" class="reveal-card" aria-label="點擊翻牌" disabled>
          <img src="${asset('cards/card-back.png')}" alt="">
        </button>
      </div>
      <p class="reveal-prompt" role="status">星光正在聚集</p>
      <button type="button" class="button button-secondary reveal-skip">跳過動畫</button>
    </div>`;
  const title = dialog.querySelector('h2');
  const face = dialog.querySelector('.reveal-card');
  const prompt = dialog.querySelector('.reveal-prompt');
  const action = dialog.querySelector('.reveal-skip');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  let localUrl;

  function reveal(animate) {
    if (dialog.dataset.phase === 'revealed') return;
    clearTimeout(timer);
    dialog.dataset.phase = 'revealed';
    dialog.dataset.rarity = card.rarity.toLowerCase();
    dialog.classList.toggle('reveal-effects', animate && !reducedMotion);
    if (card.image?.kind === 'local') localUrl = URL.createObjectURL(card.image.blob);
    face.firstElementChild.src = localUrl ?? asset(card.image?.path ?? 'cards/card-back.png');
    face.disabled = true;
    title.textContent = card.name;
    const badge = document.createElement('img');
    badge.src = asset(`rarity/${dialog.dataset.rarity}.png`);
    badge.alt = card.rarity;
    badge.className = 'reveal-badge';
    prompt.textContent = '';
    prompt.append(badge);
    action.textContent = '查看召喚結果';
    onReveal();
    title.focus();
  }

  function dispose() {
    clearTimeout(timer);
    dialog.remove();
    if (localUrl) URL.revokeObjectURL(localUrl);
  }

  function finish() {
    if (dialog.dataset.phase !== 'revealed') reveal(false);
    dispose();
    onClose();
  }

  face.addEventListener('click', () => {
    if (dialog.dataset.phase !== 'waiting') return;
    if (reducedMotion) {
      reveal(false);
      return;
    }
    dialog.dataset.phase = 'turning';
    face.disabled = true;
    timer = setTimeout(() => reveal(true), 230);
  });
  action.addEventListener('click', () => {
    if (dialog.dataset.phase === 'revealed') finish();
    else reveal(false);
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (dialog.dataset.phase === 'revealed') finish();
    else reveal(false);
  });
  document.body.append(dialog);
  dialog.showModal();
  action.focus();
  timer = setTimeout(() => {
    dialog.dataset.phase = 'waiting';
    face.disabled = false;
    prompt.textContent = '點擊翻牌';
    if (document.activeElement === action) face.focus();
  }, reducedMotion ? 0 : 3000);

  return dispose;
}
