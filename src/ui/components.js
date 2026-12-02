import { rarities, sampleCards } from './data.js';

const paths = {
  spark: '<path d="M12 2c.8 5.5 4.5 9.2 10 10-5.5.8-9.2 4.5-10 10-.8-5.5-4.5-9.2-10-10 5.5-.8 9.2-4.5 10-10Z"/>',
  cards: '<path d="m9 4 10 2-3 15-10-2zM8 5 4 6l-2 13 3 1M19 7l3 2-4 12"/><path d="M11 10v5m-2-2.5h4"/>',
  book: '<path d="M12 6c-3-3-7-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  tools: '<path d="m3 4 3-2 5 4-2 3-3-1m3 1 11 11-2 2L7 11m6-3 5-5 3 3-5 5M9 14l-6 6 2 2 6-6"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2"/>',
  chart: '<path d="M3 20h18M5 16v-4h3v4m3 0V8h3v8m3 0V4h3v12"/>',
  gear: '<path d="m10 3 4 0 1 3 3 1 3 4-2 2-1 4-3 1-1 3h-4l-1-3-3-1-1-4-2-2 3-4 3-1z"/><circle cx="12" cy="12" r="3"/>',
  orb: '<circle cx="12" cy="9" r="7"/><path d="m8 15-2 5h12l-2-5M12 5v8m-3-4h6"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2z"/>',
  bell: '<path d="M4 17h16l-2-3v-4a6 6 0 0 0-12 0v4zM9 20a3 3 0 0 0 6 0"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/><path d="M17 3v6m-3-3h6"/>',
  percent: '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function asset(path) {
  return new URL(`../../assets/${path}`, import.meta.url).href;
}

export function navLinks(items, current) {
  return items.map(([id, label, symbol]) => `
    <a href="#${id}" class="nav-link"${id === current ? ' aria-current="page"' : ''}>
      ${icon(symbol)}<span>${label}</span>
    </a>`).join('');
}

function badge(rarity) {
  return `<img class="rarity-badge" src="${asset(`rarity/${rarity.toLowerCase()}.png`)}" alt="${rarity}">`;
}

export function rates(pool) {
  return `<ul class="rate-list" aria-label="各稀有度的示例機率">${rarities.map((rarity, index) =>
    `<li>${badge(rarity)}<span>${pool.rates[index].toFixed(2)}%</span></li>`).join('')}</ul>`;
}

export function sampleCardList() {
  return `<ul class="sample-cards">${sampleCards.map(({ name, rarity, icon: symbol, art }) => `
  <li class="sample-card" data-rarity="${rarity}">
    <div class="card-face">${art ? `<img src="${asset(art)}" alt="">` : icon(symbol)}${badge(rarity)}</div>
    <span>${name}</span>
  </li>`).join('')}</ul>`;
}
