import { SITE_CONFIG } from './site-config.js';

const OPTOUT_KEY = 'cfd:ga-optout';
const ROUTES = new Set(['/', '/list', '/search', '/table', '/compare', '/fav', '/about', '/privacy']);
const CATS = new Set(['kidney', 'quasi', 'complete', 'senior', 'general', 'treat', 'support']);
const UTM = ['utm_source', 'utm_medium', 'utm_campaign'];

export function isProduction(loc, host = SITE_CONFIG.analyticsHost, base = SITE_CONFIG.analyticsBasePath) {
  return !!host && loc.protocol === 'https:' && loc.hostname === host && loc.pathname.startsWith(base);
}

export function routeForAnalytics(hash) {
  if (!hash || !hash.startsWith('#/')) return '/';
  let path = hash.slice(1).split('?')[0];
  try { path = decodeURIComponent(path); } catch { return '/other'; }
  if (ROUTES.has(path)) return path;
  const m = path.match(/^\/(c|p)\/(.+)$/);
  if (m && m[1] === 'c' && CATS.has(m[2])) return path;
  if (m && m[1] === 'p' && /^[A-Za-z0-9_.-]{1,60}$/.test(m[2])) return path;
  return '/other';
}

export function pageLocation(loc, hash) {
  const base = loc.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const route = routeForAnalytics(hash);
  const src = new URLSearchParams(loc.search);
  const keep = new URLSearchParams();
  for (const k of UTM) {
    const v = src.get(k);
    if (v && /^[A-Za-z0-9_.-]{1,40}$/.test(v)) keep.set(k, v);
  }
  const q = keep.toString();
  return `${loc.origin}${base}${route === '/' ? '' : route.slice(1)}${q ? '?' + q : ''}`;
}

export function safeReferrer(referrer, loc) {
  if (!referrer) return '';
  let u;
  try { u = new URL(referrer); } catch { return ''; }
  if (!/^https?:$/.test(u.protocol)) return '';
  if (u.origin === loc.origin) return '';
  return `${u.origin}/`;
}

export function isPaused() { return !!SITE_CONFIG.analyticsPausedSince; }

export function isOptedOut(win = window) {
  try { return win.localStorage.getItem(OPTOUT_KEY) === '1'; } catch { return false; }
}

let mode = 'off';
let gtag = null;
let lastRoute = null;
let lastLocation = null;

export const COOKIE_PREFIX = 'cfd';
const cookiePath = () => SITE_CONFIG.analyticsBasePath || '/food-dictionary/';
export function cookieConfig() {
  return { cookie_prefix: COOKIE_PREFIX, cookie_path: cookiePath(), cookie_domain: 'none' };
}
export function ownCookieNames(cookieText, id = SITE_CONFIG.analyticsId) {
  const names = new Set([`${COOKIE_PREFIX}_ga`, `${COOKIE_PREFIX}_ga_${(id || '').replace(/^G-/, '')}`]);
  for (const part of (cookieText || '').split(';')) {
    const n = part.split('=')[0].trim();
    if (n.startsWith(`${COOKIE_PREFIX}_ga`)) names.add(n);
  }
  return [...names];
}

export function ownRootCookieNames(cookieText, id = SITE_CONFIG.analyticsId) {
  if (!id) return [];
  const mine = `_ga_${id.replace(/^G-/, '')}`;
  return (cookieText || '').split(';').map((p) => p.split('=')[0].trim()).filter((n) => n === mine);
}
function removeOwnCookies(win, id) {
  const host = win.location.hostname;
  const base = cookiePath();
  let current = '';
  try { current = win.document.cookie; } catch { }
  const del = (n, path) => { for (const d of ['', `; domain=${host}`]) win.document.cookie = `${n}=; Max-Age=0; path=${path}${d}`; };
  for (const n of ownCookieNames(current, id)) for (const path of [base, base.replace(/\/$/, '')]) del(n, path);
  for (const n of ownRootCookieNames(current, id)) del(n, '/');
}

export function setAnalyticsEnabled(enabled, win = window) {
  const id = SITE_CONFIG.analyticsId;
  try {
    if (enabled) win.localStorage.removeItem(OPTOUT_KEY);
    else win.localStorage.setItem(OPTOUT_KEY, '1');
  } catch { return false; }
  if (id) win[`ga-disable-${id}`] = !enabled;
  if (!enabled) {
    removeOwnCookies(win, id);
  } else {
    if (!gtag && !isPaused()) initAnalytics(win);
    lastRoute = routeForAnalytics(win.location.hash);
  }
  return true;
}

export function analyticsState(win = window) {
  return { enabled: !isOptedOut(win), production: isProduction(win.location), paused: isPaused(), mode };
}

export function initAnalytics(win = window) {
  const id = SITE_CONFIG.analyticsId;
  if (!id) return 'off';
  if (gtag) return mode;
  if (isPaused()) {
    mode = 'paused';
    if (isProduction(win.location)) removeOwnCookies(win, id);
    return mode;
  }
  if (isOptedOut(win)) { mode = 'optout'; return mode; }
  mode = isProduction(win.location) ? 'live' : 'off';
  if (mode === 'off') return mode;
  const queue = win.dataLayer = win.dataLayer || [];
  gtag = function () { queue.push(arguments); };
  win.gtag = gtag;
  configure(win, id);
  const s = win.document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  win.document.head.appendChild(s);
  return mode;
}

function configure(win, id) {
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  lastLocation = null;
  gtag('set', { page_location: pageLocation(win.location, win.location.hash), page_title: win.document.title,
    page_referrer: safeReferrer(win.document.referrer, win.location) });
  gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...cookieConfig(),
  });
}

export function trackPageView(win = window) {
  if (!gtag || isOptedOut(win)) return false;
  const route = routeForAnalytics(win.location.hash);
  if (route === lastRoute) return false;
  lastRoute = route;
  const loc = pageLocation(win.location, win.location.hash);
  const params = { page_location: loc, page_title: win.document.title,
    page_referrer: lastLocation || safeReferrer(win.document.referrer, win.location) };
  lastLocation = loc;
  gtag('set', params);
  gtag('event', 'page_view', params);
  return true;
}
