import { calculatePoolProbabilities, fullProbability, parsePercent } from '../engine/pool-probabilities.js';
import { rarities } from './data.js';

const displayNumber = new Intl.NumberFormat('zh-TW', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export function poolProbabilityView() {
  return `
    <fieldset class="pool-probability">
      <legend>機率設定</legend>
      <label for="pool-probability-mode">分配模式</label>
      <select id="pool-probability-mode" name="probabilityMode" aria-describedby="pool-probability-hint">
        <option value="equal">等機率</option>
        <option value="rarity">依稀有度分配</option>
      </select>
      <p id="pool-probability-hint"></p>
      <div class="pool-probability-layout">
        <fieldset class="pool-rarity-rates" hidden disabled>
          <legend>稀有度機率（%）</legend>
          <div class="pool-rarity-inputs">
            ${rarities.map(rarity => `<label>
              <span>${rarity}</span>
              <input type="number" min="0" max="100" step="0.01" inputmode="decimal" value="0"
                data-rarity="${rarity}" aria-label="${rarity} 機率（%）" required>
            </label>`).join('')}
          </div>
          <p id="pool-rarity-total"></p>
        </fieldset>
        <section class="pool-probability-preview" aria-labelledby="pool-probability-heading">
          <h3 id="pool-probability-heading">每張卡片機率</h3>
          <p id="pool-probability-status" role="status">目前沒有可計算的機率。</p>
          <table aria-labelledby="pool-probability-heading" hidden>
            <thead><tr><th scope="col">卡片</th><th scope="col">稀有度</th><th scope="col">機率</th></tr></thead>
            <tbody></tbody>
          </table>
        </section>
      </div>
    </fieldset>`;
}

export function bindPoolProbability(form) {
  const mode = form.elements.probabilityMode;
  const rateFields = form.querySelector('.pool-rarity-rates');
  const rateInputs = [...rateFields.querySelectorAll('input')];
  const hint = form.querySelector('#pool-probability-hint');
  const totalLabel = form.querySelector('#pool-rarity-total');
  const status = form.querySelector('#pool-probability-status');
  const table = form.querySelector('.pool-probability-preview table');
  const rows = table.querySelector('tbody');
  const save = form.querySelector('[type="submit"]');
  let selectedCards = [];

  function render() {
    const settings = { mode: mode.value };
    const byRarity = settings.mode === 'rarity';
    rateFields.hidden = !byRarity;
    rateFields.disabled = !byRarity;
    hint.textContent = byRarity ? '同稀有度的卡片平分該稀有度的機率。' : '池內每張卡片的機率相同。';
    if (byRarity) settings.rates = Object.fromEntries(rateInputs.map(input => [input.dataset.rarity, parsePercent(input.value)]));

    const { valid, invalid, total, missing, results } = calculatePoolProbabilities(selectedCards, settings);
    totalLabel.textContent = total === undefined ? '合計尚無法計算' : `合計 ${(total / 100).toFixed(2)}%`;
    const messages = [];
    if (invalid) messages.push('各稀有度的機率須為 0 至 100，最多輸入兩位小數。');
    if (selectedCards.length === 0) {
      messages.push('目前沒有可計算的機率。');
    } else if (byRarity && !invalid) {
      if (total !== fullProbability) messages.push('稀有度機率合計須為 100%。');
      if (missing.length) messages.push(`以下稀有度有正機率但沒有卡片：${missing.join('、')}。`);
    }
    if (results.length) messages.push('顯示值四捨五入至小數點後四位。');
    status.textContent = messages.join(' ');
    status.classList.toggle('pool-probability-error', !valid);
    table.hidden = results.length === 0;
    rows.replaceChildren(...results.map(({ card, points }) => {
      const row = document.createElement('tr');
      const percent = points / 100;
      const display = percent > 0 && percent < .0001 ? '<0.0001%' : `${displayNumber.format(percent)}%`;
      for (const value of [card.name, card.rarity, display]) row.insertCell().textContent = value;
      return row;
    }));
    save.disabled = !valid;
    return { settings, valid };
  }

  mode.addEventListener('change', render);
  rateFields.addEventListener('input', render);
  render();
  return {
    load(settings) {
      mode.value = settings?.mode === 'rarity' ? 'rarity' : 'equal';
      for (const input of rateInputs) input.value = (settings?.rates?.[input.dataset.rarity] ?? 0) / 100;
    },
    selectCards(cards) {
      selectedCards = cards;
      render();
    },
    validate: render,
  };
}
