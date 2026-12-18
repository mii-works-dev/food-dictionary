import { loadIndex } from './data.js';
import { installToggleHandlers } from './ui.js';
import { favorites, compare } from './store.js';
import { icons } from './icons.js';
import { SITE_CONFIG, reportUrl } from './site-config.js';
import { initAnalytics, trackPageView } from './analytics.js';
import { renderHome } from './views/home.js';
import { renderResults, CATEGORY_INFO } from './views/results.js';
import { renderDetail } from './views/detail.js';
import { renderTable, renderCompare } from './views/compare.js';
import { renderFavorites, renderAbout } from './views/misc.js';
import { renderPrivacy } from './views/privacy.js';

const main = document.getElementById('app');
const scrollPos = new Map();
let cleanups = [];
let renderId = 0;
let currentHash = '';

function parseHash() {
  const h = location.hash.startsWith('#/') ? location.hash.slice(1) : '/';
  const [path, query = ''] = h.split('?');
  return { path, params: new URLSearchParams(query) };
}

function setNav(path) {
  const key = path === '/' ? 'home' : path.startsWith('/table') || path.startsWith('/compare') ? 'compare'
    : path.startsWith('/fav') ? 'fav' : path.startsWith('/list') ? 'list' : (path.startsWith('/search') || path.startsWith('/c/')) ? 'search' : '';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function updateBadges() {
  const f = favorites.list().length;
  const c = compare.list().length;
  document.querySelectorAll('[data-badge="fav"]').forEach((b) => { b.textContent = f || ''; });
  document.querySelectorAll('[data-badge="cmp"]').forEach((b) => { b.textContent = c || ''; });
}

async function route() {
  if (renderId && location.hash && !location.hash.startsWith('#/')) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) { target.setAttribute('tabindex', '-1'); target.focus(); return; }
  }
  if (currentHash) scrollPos.set(currentHash, window.scrollY);
  currentHash = location.hash;
  cleanups.forEach((fn) => { try { fn(); } catch { } });
  cleanups = [];
  const id = ++renderId;
  const { path, params } = parseHash();
  setNav(path);
  closeDrawer();

  let data;
  try {
    data = await loadIndex();
  } catch (e) {
    main.innerHTML = `<p class="empty">${e.message}<br>ページを再読み込みしてください。</p>`;
    return;
  }
  if (id !== renderId) return;

  const view = document.createElement('div');
  main.replaceChildren(view);
  const ctx = {
    data, params, el: view,
    onCleanup: (fn) => cleanups.push(fn),
    isCurrent: () => id === renderId,
  };
  document.title = 'シニアねこのフード辞典｜シニアねこと、ゆっくり。';

  const m = path.match(/^\/(c|p)\/(.+)$/);
  if (path === '/' || path === '') renderHome(ctx);
  else if (path === '/list') renderResults(ctx, 'list');
  else if (path === '/search') renderResults(ctx, 'search');
  else if (m && m[1] === 'c' && CATEGORY_INFO[m[2]]) renderResults(ctx, 'category', m[2]);
  else if (m && m[1] === 'p') await renderDetail(ctx, decodeURIComponent(m[2]));
  else if (path === '/table') renderTable(ctx);
  else if (path === '/compare') renderCompare(ctx);
  else if (path === '/fav') renderFavorites(ctx);
  else if (path === '/about') renderAbout(ctx);
  else if (path === '/privacy') renderPrivacy(ctx);
  else view.innerHTML = '<h1 class="page-title">ページが見つかりません</h1><p><a href="#/">トップへ戻る</a></p>';

  if (id !== renderId) return;
  const y = scrollPos.get(location.hash);
  requestAnimationFrame(() => window.scrollTo(0, y || 0));
  const h1 = view.querySelector('h1');
  if (h1 && path !== '/') { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  trackPageView();
}

const drawer = document.getElementById('drawer');
const backdrop = document.getElementById('drawer-backdrop');
function openDrawer() { drawer.hidden = false; backdrop.hidden = false; drawer.querySelector('a, button').focus(); document.getElementById('menu-btn').setAttribute('aria-expanded', 'true'); }
function closeDrawer() { drawer.hidden = true; backdrop.hidden = true; document.getElementById('menu-btn').setAttribute('aria-expanded', 'false'); }
document.getElementById('menu-btn').addEventListener('click', openDrawer);
backdrop.addEventListener('click', closeDrawer);
drawer.addEventListener('click', (e) => { if (e.target.closest('[data-close], a')) closeDrawer(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });

document.querySelectorAll('[data-icon]').forEach((el) => { el.insertAdjacentHTML('afterbegin', icons[el.dataset.icon]); });
installToggleHandlers();
window.addEventListener('store-change', updateBadges);
window.addEventListener('storage', updateBadges);
window.addEventListener('hashchange', route);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
updateBadges();
initAnalytics();
loadIndex().then((d) => {
  document.getElementById('footer-date').textContent = d.meta.updated || d.meta.sourceChecked;
  const extra = [];
  if (SITE_CONFIG.reportFormUrl) extra.push(`<a href="${reportUrl()}" target="_blank" rel="noopener">誤りのお知らせ</a>`);
  if (SITE_CONFIG.privacyUrl) extra.push(`<a href="${SITE_CONFIG.privacyUrl}">プライバシーポリシー</a>`);
  document.getElementById('footer-extra').innerHTML = extra.map((x) => '　' + x).join('');
}).catch(() => {});
route();
