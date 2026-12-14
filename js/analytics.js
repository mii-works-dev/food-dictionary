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

export function utmAllowed(key) {
  const list = (SITE_CONFIG.analyticsUtm || {})[key];
  return Array.isArray(list) ? list.filter((v) => typeof v === 'string' && /^[a-z0-9_.-]{1,40}$/.test(v)) : [];
}

export function pageLocation(loc, hash) {
  const base = loc.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const route = routeForAnalytics(hash);
  const src = new URLSearchParams(loc.search);
  const keep = new URLSearchParams();
  for (const k of UTM) {
    const v = src.get(k);
    if (v && utmAllowed(k).includes(v)) keep.set(k, v);
  }
  const q = keep.toString();
  return `${loc.origin}${base}${route === '/' ? '' : route.slice(1)}${q ? '?' + q : ''}`;
}

const SECOND_LEVEL = /^(co|ne|or|ac|go|ed|gr|lg|ad|com|net|org|gov|edu)$/;
export function baseDomain(h) {
  const p = h.split('.');
  const n = p.length >= 3 && p[p.length - 1].length === 2 && SECOND_LEVEL.test(p[p.length - 2]) ? 3 : 2;
  return p.slice(-n).join('.');
}

const PRIVATE_SUFFIX = /\.(local(?:host)?|internal|intranet|lan|home|corp|test|invalid|example|home\.arpa)$/;
export function safeReferrer(referrer, loc) {
  if (!referrer) return '';
  let u;
  try { u = new URL(referrer); } catch { return ''; }
  if (!/^https?:$/.test(u.protocol)) return '';
  if (u.origin === loc.origin) return '';
  const h = u.hostname.toLowerCase();
  if (!h.includes('.') || h.startsWith('[') || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || PRIVATE_SUFFIX.test(h)) return '';
  if (!/^[a-z0-9.-]{1,253}$/.test(h)) return '';
  const keep = (SITE_CONFIG.analyticsReferrerHosts || []).includes(h);
  return `${u.protocol}//${keep ? h : baseDomain(h)}/`;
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
const readCookies = (win) => { try { return win.document.cookie; } catch { return ''; } };
function deleteCookie(win, name, path) {
  for (const d of ['', `; domain=${win.location.hostname}`]) win.document.cookie = `${name}=; Max-Age=0; path=${path}${d}`;
}
function removeLegacyCookies(win, id) {
  for (const n of ownRootCookieNames(readCookies(win), id)) deleteCookie(win, n, '/');
}
function removeOwnCookies(win, id) {
  const base = cookiePath();
  for (const n of ownCookieNames(readCookies(win), id)) for (const path of [base, base.replace(/\/$/, '')]) deleteCookie(win, n, path);
  removeLegacyCookies(win, id);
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
  removeLegacyCookies(win, id);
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

export function tagSettings() {
  return {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...cookieConfig(),
  };
}

function configure(win, id) {
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  lastLocation = null;
  gtag('set', { ...tagSettings(), page_location: pageLocation(win.location, win.location.hash), page_title: win.document.title,
    page_referrer: safeReferrer(win.document.referrer, win.location) });
  gtag('js', new Date());
  gtag('config', id, tagSettings());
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
