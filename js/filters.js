import { norm, queryGroups, matchesGroups } from './normalize.js';

export const CATEGORY_ORDER = ['kidney', 'quasi', 'complete', 'senior', 'general', 'treat', 'support'];
export const CATEGORY_FILTERS = [...CATEGORY_ORDER, 'rx', 'supp', 'none'];
export const FORM_LABELS = { dry: 'ドライ', wet: 'ウェット', other: 'その他' };
export const TEXTURE_LABELS = { smooth: 'なめらか系', thick: 'とろみ系', soup: 'スープ系', chunk: '具材・ほぐし身系' };
export const AGE_LABELS = {
  kitten: '子猫用', adult: '成猫用', s7: '7歳頃から', s11: '11歳頃から', s15: '15歳頃から', all: '全年齢', unknown: '年齢情報なし',
};
export const INGREDIENT_LABELS = {
  maguro: 'まぐろ', katsuo: 'かつお', chicken: '鶏肉・ささみ', salmon: 'サーモン・鮭', whitefish: '白身魚',
  smallfish: 'しらす・小魚', seafood: 'えび・かに・貝', fishmix: '魚（ミックスなど）', beef: '牛肉', othermeat: 'その他の肉', dairy: 'ミルク・チーズ',
};
export const KIDNEY_FILTERS = {
  mark: 'メーカーの腎臓配慮・リン等の調整の表示あり',
  kidney: 'メーカーの腎臓配慮の表示あり（腎臓の明記）',
};
export const RX_PURPOSE_LABELS = {
  kidney: '腎臓病', urinary: '尿路結石・下部尿路疾患', gi: '消化器疾患', allergy: '食物アレルギー・皮膚疾患',
  weight: '体重管理', diabetes: '糖尿病', liver: '肝臓疾患', heart: '心臓疾患', thyroid: '甲状腺機能亢進症',
  recovery: '回復期などの栄養補給', neuter: '避妊・去勢後の健康管理', aging: '中・高齢猫の健康維持', joint: '関節の健康維持',
};
export const PHOS_FILTERS = { has: '数値あり', none: '数値なし（公表値なし・情報なし など）' };
export const VISIBLE_STATUSES = new Set(['current', 'ending', 'official_page', 'dist_only', 'unverified']);

const LIST_KEYS = ['cats', 'makers', 'brands', 'rxp', 'ing', 'age', 'tx'];
const SCALAR_KEYS = ['q', 'form', 'kd', 'phos', 'pmin', 'pmax', 'pbasis', 'sort', 'view'];

export function emptyState() {
  return { q: '', cats: [], form: '', makers: [], brands: [], rxp: [], kd: '', phos: '', pmin: '', pmax: '', pbasis: 'af', ing: [], age: [], tx: [], all: false, sort: '', view: '' };
}

export function parseState(params) {
  const st = emptyState();
  for (const k of SCALAR_KEYS) if (params.has(k)) st[k] = params.get(k) || '';
  for (const k of LIST_KEYS) if (params.get(k)) st[k] = params.get(k).split('|').filter(Boolean);
  st.all = params.get('all') === '1';
  if (!['af', 'k'].includes(st.pbasis)) st.pbasis = 'af';
  return st;
}

export function stateToQuery(st, extra = {}) {
  const p = new URLSearchParams();
  for (const k of SCALAR_KEYS) if (st[k] && !(k === 'pbasis' && st[k] === 'af')) p.set(k, st[k]);
  for (const k of LIST_KEYS) if (st[k] && st[k].length) p.set(k, st[k].join('|'));
  if (st.all) p.set('all', '1');
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? '?' + s : '';
}

export function buildSearchText(it, categoryLabels) {
  const cats = (it.cats || []).map((c) => categoryLabels[c] || '').join(' ');
  const rxp = (it.rxp || []).map((x) => RX_PURPOSE_LABELS[x] || '').join(' ');
  const kd = it.kd === 'yes' ? '腎臓配慮表示' : '';
  const sp = it.sp ? 'サプリメント' : '';
  return norm([it.mk, it.br, it.nm, it.fl, it.use, it.txr, cats, rxp, kd, sp, FORM_LABELS[it.fm] || ''].join(' '));
}

function phosValue(it, basis) {
  const v = it.n && it.n.phos && it.n.phos[basis];
  return v && typeof v.v === 'number' ? v.v : null;
}

export function matches(it, st, toks, skip = '') {
  if (!st.all && !VISIBLE_STATUSES.has(it.st)) return false;
  if (skip !== 'cats' && st.cats.length) {
    let ok = false;
    for (const c of st.cats) {
      if (c === 'none' ? it.cats.length === 0 : c === 'supp' ? !!it.sp : it.cats.includes(c)) { ok = true; break; }
    }
    if (!ok) return false;
  }
  if (skip !== 'form' && st.form && it.fm !== st.form) return false;
  if (skip !== 'makers' && st.makers.length && !st.makers.includes(it.mk)) return false;
  if (skip !== 'brands' && st.brands.length && !st.brands.includes(it.br)) return false;
  if (st.kd === 'mark' && !(it.kd === 'yes' || it.kd === 'min')) return false;
  if (st.kd === 'kidney' && it.kd !== 'yes') return false;
  if (st.phos || st.pmin !== '' || st.pmax !== '') {
    const v = phosValue(it, st.pbasis || 'af');
    if (st.phos === 'has' && v == null) return false;
    if (st.phos === 'none' && v != null) return false;
    const min = st.pmin === '' ? null : Number(st.pmin);
    const max = st.pmax === '' ? null : Number(st.pmax);
    if ((min != null && !Number.isNaN(min)) || (max != null && !Number.isNaN(max))) {
      if (v == null) return false;
      if (min != null && !Number.isNaN(min) && v < min) return false;
      if (max != null && !Number.isNaN(max) && v > max) return false;
    }
  }
  if (st.rxp.length && !st.rxp.some((x) => (it.rxp || []).includes(x))) return false;
  if (st.ing.length && !st.ing.some((x) => it.ing.includes(x))) return false;
  if (st.age.length && !st.age.some((x) => it.age.includes(x))) return false;
  if (st.tx.length && !st.tx.some((x) => (it.tx || []).includes(x))) return false;
  if (toks && toks.length && !matchesGroups(it._q, toks)) return false;
  return true;
}

export function applyFilters(items, st, skip = '') {
  const toks = queryGroups(st.q);
  return items.filter((it) => matches(it, st, toks, skip));
}

const collator = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' });
export function sortItems(list, sort) {
  const [key, dir] = (sort || 'maker').split(':');
  const sign = dir === 'desc' ? -1 : 1;
  const byName = (a, b) => collator.compare(a.nm, b.nm);
  const cmp = key === 'name'
    ? (a, b) => sign * byName(a, b) || collator.compare(a.mk, b.mk)
    : (a, b) => sign * collator.compare(a.mk, b.mk) || collator.compare(a.br, b.br) || byName(a, b);
  return list.slice().sort(cmp);
}

export function facetCounts(items, st, field) {
  const skip = field === 'cats' ? 'cats' : field === 'makers' ? 'makers' : field === 'form' ? 'form' : field === 'brands' ? 'brands' : '';
  const list = applyFilters(items, st, skip);
  const c = new Map();
  for (const it of list) {
    let vals;
    if (field === 'cats') vals = (it.cats.length ? it.cats : ['none']).concat(it.sp ? ['supp'] : []);
    else if (field === 'makers') vals = [it.mk];
    else if (field === 'brands') vals = [it.br];
    else if (field === 'form') vals = [it.fm];
    else vals = it[field] || [];
    for (const v of vals) c.set(v, (c.get(v) || 0) + 1);
  }
  return c;
}

export function sortByNutrient(list, key, basis, dir) {
  const get = (it) => {
    if (key === 'kcal') return it.kc && typeof it.kc.v === 'number' ? it.kc : null;
    const v = it.n[key] && it.n[key][basis];
    return v && typeof v.v === 'number' ? v : null;
  };
  const tier = (v) => (v == null ? 2 : v.r ? 1 : 0);
  const sign = dir === 'desc' ? -1 : 1;
  return list.slice().sort((a, b) => {
    const x = get(a), y = get(b);
    const tx = tier(x), ty = tier(y);
    if (tx !== ty) return tx - ty;
    if (tx === 2) return collator.compare(a.nm, b.nm);
    return sign * (x.v - y.v) || collator.compare(a.nm, b.nm);
  });
}
