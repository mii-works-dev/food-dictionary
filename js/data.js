import { buildSearchText } from './filters.js';

let indexPromise = null;
const detailCache = new Map();

export function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('data/foods-index.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('データを読み込めませんでした（' + r.status + '）');
        return r.json();
      })
      .then((data) => {
        const byId = new Map();
        for (const it of data.items) {
          it._q = buildSearchText(it, data.meta.categories);
          byId.set(it.id, it);
        }
        return { meta: data.meta, items: data.items, byId };
      });
  }
  return indexPromise;
}

export function loadDetail(item) {
  const b = String(item.d).padStart(2, '0');
  if (!detailCache.has(b)) {
    detailCache.set(b, fetch(`data/detail/${b}.json`).then((r) => {
      if (!r.ok) throw new Error('詳細データを読み込めませんでした');
      return r.json();
    }));
  }
  return detailCache.get(b).then((m) => m[item.id]);
}
