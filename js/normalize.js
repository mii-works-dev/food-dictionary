import { SEARCH_ALIASES } from './aliases.js';

const KATA = /[ァ-ヶ]/g;
const DASHES = /[~〜～‐‑‒–—―−ｰ]/g;
const SYMBOLS = /[\s・･·,，、。.．｡「」『』()（）\[\]［］【】〈〉《》<>＜＞!！?？'"’”‘“＆&/／+＋:：;；*＊#＃%％]/g;

export function norm(s) {
  if (s == null) return '';
  let t = String(s).normalize('NFKC').toLowerCase();
  t = t.replace(KATA, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  t = t.replace(/[ゕ]/g, 'か').replace(/[ゖ]/g, 'け');
  t = t.replace(DASHES, 'ー');
  t = t.replace(SYMBOLS, '');
  return t;
}

export function tokens(q) {
  return String(q || '')
    .normalize('NFKC')
    .split(/\s+/)
    .map(norm)
    .filter(Boolean);
}

export function matchesAll(hay, toks) {
  for (const t of toks) if (!hay.includes(t)) return false;
  return true;
}

let aliasMap = null;
const MAX_JOIN = 3;
function getAliasMap() {
  if (aliasMap) return aliasMap;
  aliasMap = new Map();
  for (const [canon, aliases] of SEARCH_ALIASES) {
    const cs = canon.map(norm).filter(Boolean);
    for (const a of aliases) {
      const k = norm(a);
      if (k.length < (/^[\u4e00-\u9fff々]+$/.test(k) ? 2 : 3) || cs.includes(k)) continue;
      const set = aliasMap.get(k) || new Set();
      cs.forEach((c) => set.add(c));
      aliasMap.set(k, set);
    }
  }
  return aliasMap;
}

export function queryGroups(q) {
  const toks = tokens(q);
  const map = getAliasMap();
  const groups = [];
  for (let i = 0; i < toks.length;) {
    let used = 1;
    let canon = null;
    for (let n = Math.min(MAX_JOIN, toks.length - i); n >= 1; n--) {
      const joined = toks.slice(i, i + n).join('');
      if (map.has(joined)) { used = n; canon = map.get(joined); break; }
    }
    const word = toks.slice(i, i + used).join('');
    groups.push(canon ? [word, ...canon] : [word]);
    i += used;
  }
  return groups;
}

export function matchesGroups(hay, groups) {
  for (const g of groups) if (!g.some((t) => hay.includes(t))) return false;
  return true;
}
