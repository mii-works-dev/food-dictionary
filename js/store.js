const KEY_FAV = 'cfd:fav';
const KEY_CMP = 'cfd:cmp';
const KEY_PREF = 'cfd:pref';
export const CMP_MAX = 10;

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { }
  window.dispatchEvent(new CustomEvent('store-change', { detail: key }));
}

export const favorites = {
  list: () => read(KEY_FAV, []),
  has: (id) => read(KEY_FAV, []).includes(id),
  toggle(id) {
    const l = read(KEY_FAV, []);
    const i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.unshift(id);
    write(KEY_FAV, l);
    return i < 0;
  },
  set: (l) => write(KEY_FAV, l),
};

export const compare = {
  list: () => read(KEY_CMP, []),
  has: (id) => read(KEY_CMP, []).includes(id),
  toggle(id) {
    const l = read(KEY_CMP, []);
    const i = l.indexOf(id);
    if (i >= 0) { l.splice(i, 1); write(KEY_CMP, l); return 'removed'; }
    if (l.length >= CMP_MAX) return 'full';
    l.push(id); write(KEY_CMP, l); return 'added';
  },
  addMany(ids) {
    const l = read(KEY_CMP, []);
    for (const id of ids) if (!l.includes(id) && l.length < CMP_MAX) l.push(id);
    write(KEY_CMP, l);
    return l.length;
  },
  remove(id) { write(KEY_CMP, read(KEY_CMP, []).filter((x) => x !== id)); },
  clear() { write(KEY_CMP, []); },
};

export const prefs = {
  get: (k, d) => (read(KEY_PREF, {})[k] ?? d),
  set(k, v) { const p = read(KEY_PREF, {}); p[k] = v; write(KEY_PREF, p); },
};
