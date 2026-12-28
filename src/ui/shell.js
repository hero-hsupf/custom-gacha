import { desktopNavigation, mobileNavigation } from './data.js';
import { asset, icon, navIcon, navLinks } from './components.js';

const logo = asset('brand/logo-primary.png');

export function renderShell(page) {
  if (page === 'draw') page = 'summon';
  const sidebar = document.querySelector('#sidebar');
  const topbar = document.querySelector('#topbar');
  const bottomNav = document.querySelector('#bottom-nav');
  sidebar.innerHTML = `
    <a class="sidebar-logo" href="#summon" aria-label="Custom Gacha · 召喚首頁"><img src="${logo}" alt=""></a>
    <nav aria-label="桌面導覽">${navLinks(desktopNavigation, page)}</nav>`;
  topbar.innerHTML = `
    <a class="mobile-logo" href="#summon" aria-label="Custom Gacha · 召喚首頁"><img src="${logo}" alt=""></a>
    <div class="welcome"><span>歡迎回來，創作者！</span>${icon('spark')}</div>
    <div class="top-actions">
      <button type="button" class="icon-button" data-dialog="notifications" aria-label="通知" aria-haspopup="dialog">${icon('bell')}</button>
      <a class="icon-button" href="#profile" aria-label="個人中心"${page === 'profile' ? ' aria-current="page"' : ''}>${navIcon('profile', 'person')}</a>
    </div>`;
  bottomNav.innerHTML = navLinks(mobileNavigation, page === 'pools' ? 'workshop' :
    ['history', 'analytics', 'settings', 'showcase', 'backup'].includes(page) ? 'profile' : page);
}
