import { esc, packLine, phosFigure, kcalFigure } from './format.js';
import { icons } from './icons.js';
import { favorites, compare, CMP_MAX } from './store.js';
import {
  CATEGORY_ORDER, CATEGORY_FILTERS, FORM_LABELS, TEXTURE_LABELS, AGE_LABELS, INGREDIENT_LABELS,
  KIDNEY_FILTERS, PHOS_FILTERS, TAG_LABELS, NOTE_STATUSES, undecided, stateToQuery, RX_PURPOSE_LABELS, facetCounts, applyFilters, emptyState, VISIBLE_STATUSES,
} from './filters.js';

export const CAT_SHORT = {
  kidney: '腎臓用療法食', quasi: '準療法食', complete: '総合栄養食', senior: '高齢猫用', general: '一般食・副食',
  treat: 'おやつ', support: '栄養・カロリー補給', rx: '療法食（すべて）', supp: 'サプリメント', none: '用途情報なし',
};

export function categoryLabels(it) {
  const out = [];
  if (it.cats.includes('kidney')) out.push(['rx', '腎臓用療法食']);
  else if (it.cats.includes('rx')) {
    const p = (it.rxp || []).map((x) => RX_PURPOSE_LABELS[x]).filter(Boolean);
    out.push(['rx', p.length ? `療法食（${p.join('・')}）` : '療法食']);
  }
  for (const c of ['quasi', 'complete', 'general', 'treat', 'support', 'senior']) {
    if (it.cats.includes(c)) out.push(['cat', c === 'complete' && it.cf ? 'コンプリートフード' : CAT_SHORT[c]]);
  }
  if (it.sp) out.push(['cat', 'サプリメント']);
  if (!out.length) out.push(['muted', '用途情報なし']);
  return out;
}

export function statusChip(it, meta) {
  if (!NOTE_STATUSES.has(it.st)) return '';
  return `<span class="chip chip--status" title="${esc(meta.statuses[it.st] || it.st)}">${esc((meta.statusShort || {})[it.st] || meta.statuses[it.st] || it.st)}</span>`;
}

export function chipsHtml(it, meta) {
  let h = categoryLabels(it).map(([k, l]) => `<span class="chip chip--${k}">${esc(l)}</span>`).join('');
  if (it.kd === 'yes' && !it.cats.includes('rx') && !it.cats.includes('quasi')) {
    h += '<span class="chip chip--kd" title="メーカーが腎臓の健康維持への配慮を表示しています（編集部が効果や適否を判断したものではありません）">腎臓配慮の表示あり</span>';
  }
  h += `<span class="chip chip--muted">${esc(FORM_LABELS[it.fm])}</span>`;
  h += statusChip(it, meta);
  return `<div class="chips">${h}</div>`;
}

const SHORT_TAG = { '一般食・副食': '一般食', '栄養・カロリー補給': '栄養補給' };
export function tableCategoryText(it, meta) {
  const cats = categoryLabels(it);
  const all = cats.map(([, l]) => l).join('・');
  const tags = cats.map(([k, l], i) => {
    const more = i === 1 && cats.length > 2 ? `<span class="ctag-more">+${cats.length - 2}</span>` : '';
    const short = SHORT_TAG[l] || (l.startsWith('療法食（') ? '療法食' : l);
    const label = short === l ? esc(l) : `<span class="l-short">${esc(short)}</span><span class="l-full">${esc(l)}</span>`;
    return `<span class="ctag ctag--${k}${i >= 2 ? ' ctag--x' : ''}">${label}${more}</span>`;
  }).join('');
  const st = NOTE_STATUSES.has(it.st) ? `・<span class="st">${esc((meta.statusShort || {})[it.st] || meta.statuses[it.st])}</span>` : '';
  return `<span class="ctags" title="${esc(all)}">${tags}</span><span class="cform">${esc(FORM_LABELS[it.fm])}${st}</span>`;
}

const TOGGLE_LABELS = {
  full: { favOn: '登録済', favOff: 'お気に入り', cmpOn: '比較に追加済', cmpOff: '比較に追加' },
  compact: { favOn: '登録済', favOff: 'お気に入り', cmpOn: '比較中', cmpOff: '比較に追加' },
};
export function toggleButtons(it, size = 'full') {
  const L = TOGGLE_LABELS[size];
  const fav = favorites.has(it.id);
  const cmp = compare.has(it.id);
  return `<button type="button" class="toggle-btn fav" data-fav="${esc(it.id)}" data-size="${size}" aria-pressed="${fav}" aria-label="お気に入り${fav ? 'から外す' : 'に追加'}">${icons.heart}<span>${fav ? L.favOn : L.favOff}</span></button>`
    + `<button type="button" class="toggle-btn" data-cmp="${esc(it.id)}" data-size="${size}" aria-pressed="${cmp}" aria-label="比較${cmp ? 'から外す' : 'に追加'}">${cmp ? icons.check : icons.plus}<span>${cmp ? L.cmpOn : L.cmpOff}</span></button>`;
}

export function cardHtml(it, meta) {
  const brand = it.br && it.br !== it.mk ? ` ／ ${esc(it.br)}` : '';
  const known = (x) => x && !/^未確認|詳細未確認|^－$|^-$/.test(x);
  const pending = '<span class="muted">情報なし</span>';
  const fl = it.fld ?? it.fl;
  const txr = it.txd ?? it.txr;
  const tex = known(txr) ? esc(txr) : '';
  const texTags = it.tx && it.tx.length ? `<span class="val-note">（${it.tx.map((t) => TEXTURE_LABELS[t]).join('・')}）</span>` : '';
  const ph = phosFigure(it);
  const kc = kcalFigure(it);
  const href = `#/p/${encodeURIComponent(it.id)}`;
  return `<article class="card">
    <div class="card__maker">${esc(it.mk)}${brand}</div>
    <h3 class="card__name"><a href="${href}">${esc(it.nm)}</a></h3>
    ${chipsHtml(it, meta)}
    <div class="card__figs">
      <div class="fig"><span class="fig__label">リン</span><span class="fig__val">${ph.main}</span><span class="fig__sub">${ph.sub}</span></div>
      <div class="fig"><span class="fig__label">カロリー</span><span class="fig__val">${kc.main}</span><span class="fig__sub">${kc.sub}</span></div>
    </div>
    <dl class="card__rows">
      <div><dt>用途</dt><dd>${it.ud ? esc(it.ud) + (it.uc ? '<span class="muted">（確認中）</span>' : '') : '<span class="muted">用途情報なし</span>'}</dd></div>
      <div><dt>味</dt><dd>${known(fl) ? esc(fl) : pending}</dd></div>
      <div><dt>食感</dt><dd>${tex || texTags ? tex + texTags : pending}</dd></div>
      <div><dt>内容量</dt><dd>${packLine(it)}</dd></div>
    </dl>
    <div class="card__actions">${toggleButtons(it, 'compact')}<a class="detail-link" href="${href}">詳細${icons.arrow}</a></div>
  </article>`;
}

export function mountCardList(el, list, meta, step = 30) {
  let shown = 0;
  const grid = document.createElement('div');
  grid.className = 'cards';
  const more = document.createElement('div');
  more.className = 'more';
  el.innerHTML = '';
  el.append(grid, more);
  function next() {
    const end = Math.min(list.length, shown + step);
    grid.insertAdjacentHTML('beforeend', list.slice(shown, end).map((it) => cardHtml(it, meta)).join(''));
    shown = end;
    more.innerHTML = shown < list.length
      ? `<button type="button" class="btn btn--ghost">さらに表示（残り${(list.length - shown).toLocaleString()}件）</button>`
      : '';
  }
  more.addEventListener('click', (e) => { if (e.target.closest('button')) next(); });
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
    if (ents.some((e) => e.isIntersecting) && shown < list.length) next();
  }, { rootMargin: '600px' }) : null;
  if (!list.length) {
    el.innerHTML = '<p class="empty">条件に合うフードが見つかりませんでした。条件を減らしてお試しください。</p>';
    return { destroy() {} };
  }
  next();
  if (io) io.observe(more);
  return { destroy() { if (io) io.disconnect(); } };
}

export function mountVirtualRows(body, list, getRowH, renderRow) {
  let start = -1, end = -1, rowH = getRowH(), raf = 0;
  function layout() {
    rowH = getRowH();
    body.style.setProperty('--row-h', rowH + 'px');
    body.style.height = list.length * rowH + 'px';
    start = end = -1;
    update();
  }
  function update() {
    raf = 0;
    const rect = body.getBoundingClientRect();
    const top = -rect.top;
    const vh = window.innerHeight;
    const s = Math.max(0, Math.floor(top / rowH) - 12);
    const e = Math.min(list.length, Math.ceil((top + vh) / rowH) + 12);
    if (s === start && e === end) return;
    start = s; end = e;
    let html = '';
    for (let i = s; i < e; i++) html += renderRow(list[i], i, `position:absolute;left:0;right:0;top:${i * rowH}px`);
    body.innerHTML = html;
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', layout);
  layout();
  return { destroy() { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', layout); if (raf) cancelAnimationFrame(raf); } };
}

export function mountVirtualGrid(scroller, rowsEl, list, rowH, renderRow) {
  const topPad = document.createElement('div');
  const botPad = document.createElement('div');
  rowsEl.before(topPad);
  rowsEl.after(botPad);
  let start = -1, end = -1, raf = 0;
  function update() {
    raf = 0;
    const offset = rowsEl.offsetTop - topPad.offsetHeight;
    const top = Math.max(0, scroller.scrollTop - offset);
    const vh = scroller.clientHeight;
    const s = Math.max(0, Math.floor(top / rowH) - 8);
    const e = Math.min(list.length, Math.ceil((top + vh) / rowH) + 8);
    if (s === start && e === end) return;
    start = s; end = e;
    topPad.style.height = s * rowH + 'px';
    botPad.style.height = (list.length - e) * rowH + 'px';
    let html = '';
    for (let i = s; i < e; i++) html += renderRow(list[i], i);
    rowsEl.innerHTML = html;
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  return { destroy() { scroller.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); topPad.remove(); botPad.remove(); } };
}

let toastTimer = 0;
export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

export function installToggleHandlers() {
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fav]');
    if (f) {
      const on = favorites.toggle(f.dataset.fav);
      document.querySelectorAll(`[data-fav="${CSS.escape(f.dataset.fav)}"]`).forEach((b) => {
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', on ? 'お気に入りから外す' : 'お気に入りに追加');
        const L = TOGGLE_LABELS[b.dataset.size] || TOGGLE_LABELS.full;
        const s = b.querySelector('span'); if (s) s.textContent = on ? L.favOn : L.favOff;
      });
      toast(on ? 'お気に入りに追加しました（この端末に保存）' : 'お気に入りから外しました');
      return;
    }
    const c = e.target.closest('[data-cmp]');
    if (c) {
      const r = compare.toggle(c.dataset.cmp);
      if (r === 'full') { toast(`比較できるのは${CMP_MAX}商品までです`); return; }
      const on = r === 'added';
      document.querySelectorAll(`[data-cmp="${CSS.escape(c.dataset.cmp)}"]`).forEach((b) => {
        const L = TOGGLE_LABELS[b.dataset.size] || TOGGLE_LABELS.full;
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', on ? '比較から外す' : '比較に追加');
        b.innerHTML = `${on ? icons.check : icons.plus}<span>${on ? L.cmpOn : L.cmpOff}</span>`;
      });
      toast(on ? `比較に追加しました（${compare.list().length}/${CMP_MAX}）` : '比較から外しました');
    }
  });
}

function opts(name, entries, selected, counts, type = 'checkbox') {
  return `<div class="opt-list">${entries.map(([v, label]) => {
    const n = counts ? counts.get(v) || 0 : null;
    const checked = type === 'radio' ? selected === v : selected.includes(v);
    return `<label class="opt"><input type="${type}" name="${name}" value="${esc(v)}" ${checked ? 'checked' : ''}><span>${esc(label)}${n != null && v !== '' ? `<small>${n.toLocaleString()}</small>` : ''}</span></label>`;
  }).join('')}</div>`;
}

export function filterPanelHtml(items, st, { lockCats = false } = {}) {
  const catCounts = facetCounts(items, st, 'cats');
  const formCounts = facetCounts(items, st, 'form');
  const makerCounts = facetCounts(items, st, 'makers');
  const allMakers = [...new Set(items.map((i) => i.mk))].sort((a, b) => a.localeCompare(b, 'ja'));
  let brandHtml = '';
  if (st.makers.length) {
    const brandCounts = facetCounts(items, st, 'brands');
    const brands = [...new Set(items.filter((i) => st.makers.includes(i.mk)).map((i) => i.br))].sort((a, b) => a.localeCompare(b, 'ja'));
    brandHtml = `<div class="fgroup__title" style="margin-top:10px">ブランド</div><div class="maker-list">${brands.map((b) =>
      `<label class="check-row"><input type="checkbox" name="brands" value="${esc(b)}" ${st.brands.includes(b) ? 'checked' : ''}>${esc(b)}<small>${(brandCounts.get(b) || 0).toLocaleString()}</small></label>`).join('')}</div>`;
  }
  return `<form class="filter-form" onsubmit="return false">
    <div class="fgroup"><label class="fgroup__title" for="f-q">キーワード</label>
      <input id="f-q" class="text-input" type="search" name="q" value="${esc(st.q)}" placeholder="商品名・メーカー・ブランドなど" autocomplete="off" enterkeyhint="search">
      <p class="hint">ひらがな・カタカナ、全角・半角の違いは区別しません。空白で区切ると、すべての語を含む商品を探します。</p></div>
    <fieldset class="fgroup"><legend>カテゴリー</legend>
      ${lockCats ? `<p class="hint">カテゴリーを変えると、条件検索の画面に移ります。</p>` : ''}
      ${opts('cats', CATEGORY_FILTERS.map((c) => [c, CAT_SHORT[c]]), st.cats, catCounts)}</fieldset>
    <fieldset class="fgroup"><legend>目的・特徴</legend>
      ${opts('stg', Object.entries(TAG_LABELS), st.stg, facetCounts(items, { ...st, stg: [] }, 'stg'))}
      <p class="hint">メーカーや販売元の説明をもとにした、探しやすさのための分類です。1つの商品が複数に入ることがあります。病気の猫への適否や、低リンであることを示すものではありません。</p></fieldset>
    <fieldset class="fgroup"><legend>ドライ・ウェット</legend>
      ${opts('form', [['', 'すべて'], ['dry', 'ドライ'], ['wet', 'ウェット'], ['other', 'その他']], st.form, formCounts, 'radio')}</fieldset>
    <fieldset class="fgroup"><legend>メーカー・販売元</legend>
      <p class="hint">製造者を確認できていない商品は、ブランド名や販売元の名前で載せています。</p>
      <div class="maker-list">${allMakers.map((m) =>
        `<label class="check-row"><input type="checkbox" name="makers" value="${esc(m)}" ${st.makers.includes(m) ? 'checked' : ''}>${esc(m)}<small>${(makerCounts.get(m) || 0).toLocaleString()}</small></label>`).join('')}</div>
      ${brandHtml}</fieldset>
    <fieldset class="fgroup"><legend>メーカーによる腎臓への配慮表示</legend>
      ${opts('kd', [['', 'こだわらない'], ...Object.entries(KIDNEY_FILTERS)], st.kd, null, 'radio')}
      <p class="hint">メーカーが商品に表示している内容に基づきます。編集部が効果や腎臓病への適否を判断したものではありません。おやつなど準療法食に入らない商品も、ここで探せます。</p></fieldset>
    <fieldset class="fgroup"><legend>療法食の用途</legend>
      ${opts('rxp', Object.entries(RX_PURPOSE_LABELS), st.rxp, facetCounts(items, { ...st, rxp: [] }, 'rxp'))}
      <p class="hint">療法食のメーカー表示（商品名・用途）に基づく分類です。療法食は獣医師の指導のもとで与えるフードです。</p></fieldset>
    <fieldset class="fgroup"><legend>リンの数値</legend>
      ${opts('phos', [['', 'こだわらない'], ...Object.entries(PHOS_FILTERS)], st.phos, null, 'radio')}
      <div class="range-row" style="margin-top:8px">
        <select class="select" name="pbasis" aria-label="リンの範囲の基準">
          <option value="af" ${st.pbasis === 'af' ? 'selected' : ''}>製品重量あたり（%）</option>
          <option value="k" ${st.pbasis === 'k' ? 'selected' : ''}>100kcalあたり（mg）</option>
        </select></div>
      <div class="range-row" style="margin-top:6px">
        <input type="number" inputmode="decimal" step="any" min="0" name="pmin" value="${esc(st.pmin)}" aria-label="リンの下限"> 〜
        <input type="number" inputmode="decimal" step="any" min="0" name="pmax" value="${esc(st.pmax)}" aria-label="リンの上限">
      </div>
      <p class="hint">範囲を指定すると、数値のない商品は表示されません。「保証下限（◯%以上）」と種類が不明な値は、範囲に入るか判断できないため、件数を分けてお知らせします。リンの数値の大小は、フードの良し悪しや優先順位を表すものではありません。</p></fieldset>
    <fieldset class="fgroup"><legend>味・主原料</legend>
      ${opts('ing', Object.entries(INGREDIENT_LABELS), st.ing, facetCounts(items, { ...st, ing: [] }, 'ing'))}</fieldset>
    <fieldset class="fgroup"><legend>対象年齢</legend>
      ${opts('age', Object.entries(AGE_LABELS), st.age, facetCounts(items, { ...st, age: [] }, 'age'))}
      <p class="hint">メーカーの表示に基づく目安です（例：「11歳頃から」は11歳以上向けと表示されているもの）。</p></fieldset>
    <fieldset class="fgroup"><legend>食感（ウェット）</legend>
      ${opts('tx', Object.entries(TEXTURE_LABELS), st.tx, facetCounts(items, { ...st, tx: [] }, 'tx'))}
      <p class="hint">メーカー独自の食感の表記は、各商品の詳細ページに載せています。</p></fieldset>
    ${items.some((i) => !VISIBLE_STATUSES.has(i.st)) ? `<fieldset class="fgroup"><legend>掲載区分</legend>
      <label class="check-row"><input type="checkbox" name="all" value="1" ${st.all ? 'checked' : ''}>旧処方・終売・流通で販売終了・猫用か不明の参考品も表示</label></fieldset>` : ''}
    <div class="filter-actions"><button type="button" class="btn btn--ghost btn--small" data-reset>条件をすべてリセット</button></div>
  </form>`;
}

export function readFilterForm(form, base) {
  const fd = new FormData(form);
  const st = { ...base };
  st.q = (fd.get('q') || '').toString();
  for (const k of ['stg', 'cats', 'makers', 'brands', 'rxp', 'ing', 'age', 'tx']) st[k] = fd.getAll(k).map(String);
  st.form = (fd.get('form') || '').toString();
  st.kd = (fd.get('kd') || '').toString();
  st.phos = (fd.get('phos') || '').toString();
  st.pbasis = (fd.get('pbasis') || 'af').toString();
  st.pmin = (fd.get('pmin') || '').toString();
  st.pmax = (fd.get('pmax') || '').toString();
  st.all = fd.get('all') === '1';
  if (!st.makers.length) st.brands = [];
  return st;
}

export function bindFilterPanel(container, items, getState, onChange, opts2 = {}) {
  function render() {
    const keepScroll = container.querySelector('.maker-list')?.scrollTop || 0;
    container.innerHTML = filterPanelHtml(items, getState(), opts2);
    const ml = container.querySelector('.maker-list'); if (ml) ml.scrollTop = keepScroll;
  }
  let qTimer = 0;
  container.addEventListener('input', (e) => {
    const form = container.querySelector('form');
    if (e.target.name === 'q' || e.target.name === 'pmin' || e.target.name === 'pmax') {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => onChange(readFilterForm(form, getState()), { rerenderPanel: false }), 250);
    }
  });
  container.addEventListener('change', (e) => {
    if (['q', 'pmin', 'pmax'].includes(e.target.name)) return;
    const form = container.querySelector('form');
    onChange(readFilterForm(form, getState()), { rerenderPanel: true });
  });
  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-reset]')) {
      const base = emptyState();
      const cur = getState();
      base.sort = cur.sort; base.view = cur.view;
      if (opts2.lockCats) base.cats = cur.cats;
      onChange(base, { rerenderPanel: true });
    }
  });
  render();
  return { render };
}

export function openFilterSheet(items, st, onApply, opts2 = {}) {
  let draft = { ...st };
  const sheet = document.createElement('div');
  sheet.className = 'filter-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', '条件を指定');
  sheet.innerHTML = `<div class="filter-sheet__head"><strong>条件を指定</strong><button type="button" class="icon-btn" data-close aria-label="閉じる">${icons.close}</button></div>
    <div class="filter-sheet__body"><div class="filter-panel"></div></div>
    <div class="filter-sheet__foot"><button type="button" class="btn" data-apply></button></div>`;
  document.body.append(sheet);
  document.body.style.overflow = 'hidden';
  const panel = sheet.querySelector('.filter-panel');
  const applyBtn = sheet.querySelector('[data-apply]');
  const updateCount = () => { applyBtn.textContent = `${applyFilters(items, draft).length.toLocaleString()}件を表示`; };
  const ctl = bindFilterPanel(panel, items, () => draft, (next, { rerenderPanel }) => {
    draft = next; updateCount(); if (rerenderPanel) ctl.render();
  }, opts2);
  updateCount();
  const close = () => { sheet.remove(); document.body.style.overflow = ''; };
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) close();
    if (e.target.closest('[data-apply]')) { draft = readFilterForm(panel.querySelector('form'), draft); close(); onApply(draft); }
  });
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  sheet.querySelector('[data-close]').focus();
}

export function activeChipsHtml(st, { lockCats = false } = {}) {
  const chips = [];
  const add = (key, val, label) => chips.push(`<button type="button" class="chip chip--remove" data-remove="${key}" data-val="${esc(val)}" aria-label="${esc(label)}の条件を外す">${esc(label)}</button>`);
  if (st.q) add('q', '', `「${st.q}」`);
  if (!lockCats) st.cats.forEach((c) => add('cats', c, CAT_SHORT[c] || c));
  (st.stg || []).forEach((x) => add('stg', x, TAG_LABELS[x]));
  if (st.form) add('form', '', FORM_LABELS[st.form]);
  st.makers.forEach((m) => add('makers', m, m));
  st.brands.forEach((b) => add('brands', b, b));
  if (st.kd) add('kd', '', st.kd === 'kidney' ? '腎臓配慮の表示あり' : '腎臓配慮・リン調整の表示あり');
  if (st.phos) add('phos', '', `リン：${PHOS_FILTERS[st.phos]}`);
  if (st.pmin !== '' || st.pmax !== '') add('prange', '', `リン ${st.pmin || ''}〜${st.pmax || ''}${st.pbasis === 'k' ? 'mg/100kcal' : '%'}`);
  (st.rxp || []).forEach((x) => add('rxp', x, `療法食：${RX_PURPOSE_LABELS[x]}`));
  st.ing.forEach((x) => add('ing', x, INGREDIENT_LABELS[x]));
  st.age.forEach((x) => add('age', x, AGE_LABELS[x]));
  st.tx.forEach((x) => add('tx', x, TEXTURE_LABELS[x]));
  if (st.all) add('all', '', '参考品も表示');
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

export function rangeNoteHtml(items, st, href, extra = {}) {
  const u = undecided(items, st);
  if (!u || !(u.min + u.unk)) return '';
  const q = (phos) => href + stateToQuery({ ...st, pmin: '', pmax: '', phos }, extra);
  const row = (n, phos, text) => (n ? `<li>${text} <strong>${n.toLocaleString()}件</strong>　<a href="${esc(q(phos))}">この商品を見る</a></li>` : '');
  return `<div class="notice range-note"><p>リンの値が次の種類の商品は、この範囲に入るか判断できないため、分けています。</p><ul>${row(u.min, 'min', '保証下限だけ（◯%以上。実際の量はこれより多いことがあります）')}${row(u.unk, 'unk', '値の種類が不明')}</ul></div>`;
}

export function removeCondition(st, key, val) {
  const s = { ...st, stg: [...(st.stg || [])], cats: [...st.cats], makers: [...st.makers], brands: [...st.brands], rxp: [...(st.rxp || [])], ing: [...st.ing], age: [...st.age], tx: [...st.tx] };
  if (Array.isArray(s[key])) s[key] = s[key].filter((x) => x !== val);
  else if (key === 'prange') { s.pmin = ''; s.pmax = ''; }
  else if (key === 'all') s.all = false;
  else s[key] = '';
  if (key === 'makers' && !s.makers.length) s.brands = [];
  return s;
}

export { CATEGORY_ORDER };
