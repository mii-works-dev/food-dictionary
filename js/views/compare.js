import { esc, valueHtml, BASES, kcalLine, packLine, KIDNEY_TEXT, fmtKcal } from '../format.js';
import { icons } from '../icons.js';
import { parseState, stateToQuery, applyFilters, sortByNutrient, SPLIT_KEYS, valueTier, FORM_LABELS } from '../filters.js';
import { mountVirtualGrid, openFilterSheet, activeChipsHtml, rangeNoteHtml, removeCondition, chipsHtml, toast } from '../ui.js';
import { compare, favorites, prefs, CMP_MAX } from '../store.js';

const DEFAULT_COLS = ['protein', 'fat', 'moisture', 'phos', 'sodium'];

let colsOpen = null;
function controlsHtml(meta, basis, cols) {
  if (colsOpen === null) colsOpen = window.matchMedia('(min-width: 720px)').matches;
  return `<div class="ctrl">
    <div class="ctrl__row"><span class="ctrl__label">表示の基準</span>
      <div class="seg" role="group" aria-label="表示の基準">${Object.entries(BASES).map(([k, b]) =>
        `<button type="button" data-basis="${k}" aria-pressed="${basis === k}" title="${b.label}">${b.short}</button>`).join('')}</div></div>
    <details class="ctrl__cols" ${colsOpen ? 'open' : ''}><summary>表示する成分を選ぶ（${cols.length}）</summary>
      <div class="opt-list" style="margin-top:6px">${meta.nutrients.map((n) =>
        `<label class="opt"><input type="checkbox" name="cols" value="${n.key}" ${cols.includes(n.key) ? 'checked' : ''}><span>${esc(n.label)}</span></label>`).join('')}</div></details>
  </div>`;
}
document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('ctrl__cols')) colsOpen = e.target.open; }, true);

function unitLabel(n, basis) {
  return basis === 'k' ? `${n.unit}/100kcal` : basis === 'dm' ? '%（乾物）' : '%';
}

const SEP = {
  0: '標準値・分析値・保証上限（この中で並べ替え）', 1: '参考：水分の保証値から計算した値', 2: '種類が不明な値：標準値か保証値かを確認できていません',
  3: '保証下限（この値以上）：実際の量はこれより多いことがあり、値が小さくても少ないとはいえません', 9: '数値のない商品（0ではありません）',
};

const LEGEND = `<p class="small muted">リンとナトリウムの並べ替えでは、「標準値・分析値・保証上限」「種類が不明な値」「保証下限」を分けて並べます。保証下限（この値以上）は、実際の量がこれより多いことがあるため、値が小さくても少ないとはいえません。</p>
<p class="small muted">≥は保証下限（この値以上）、≤は保証上限（この値以下）、記号なしは標準値・分析値です。「公表値なし」「情報なし」「換算不可」などは0ではありません（文字にカーソルを合わせると理由が出ます）。乾物換算の「参考」は水分の保証値などから計算した参考値で、並べ替えでは確定値のあとにまとめて並びます。<strong>数値の大小は、フードの良し悪しや優先順位を表すものではありません。</strong></p>`;

export function renderTable(ctx) {
  const { items, meta } = ctx.data;
  let st = parseState(ctx.params);
  let basis = ctx.params.get('basis') || prefs.get('basis', 'af');
  let cols = prefs.get('cols', DEFAULT_COLS).filter((c) => meta.nutrients.some((n) => n.key === c));
  let sk = ctx.params.get('sk') || '';
  let sd = ctx.params.get('sd') || 'asc';

  ctx.el.innerHTML = `
    <p class="crumbs"><a href="#/">ホーム</a> › フードの成分比較表</p>
    <h1 class="page-title">フードの成分比較表</h1>
    <p class="page-lead">商品を縦に並べて、成分を横断して比べられます。見出しをタップすると数値順に並べ替えます（値のない商品は最後）。</p>
    <p><a href="#/compare">${icons.chart} 選んだ商品を横に並べて比べる（${compare.list().length}商品選択中）</a></p>
    <div class="ctrl-wrap"></div>
    <div class="toolbar">
      <span class="toolbar__count" aria-live="polite"></span><span class="toolbar__spacer"></span>
      <button type="button" class="btn btn--ghost btn--small" data-open-filter>${icons.sliders}条件で絞り込む</button>
    </div>
    <div class="active"></div>
    <div class="grid-host"></div>
    ${LEGEND}`;

  const ctrlEl = ctx.el.querySelector('.ctrl-wrap');
  const host = ctx.el.querySelector('.grid-host');
  let mounted = null;

  function sync() {
    const extra = { basis: basis !== 'af' ? basis : '', sk, sd: sk ? sd : '' };
    history.replaceState(null, '', '#/table' + stateToQuery(st, extra));
  }

  function draw() {
    ctrlEl.innerHTML = controlsHtml(meta, basis, cols);
    const shown = meta.nutrients.filter((n) => cols.includes(n.key));
    let list = applyFilters(items, st);
    list = sk ? sortByNutrient(list, sk, basis, sd) : list.slice().sort((a, b) => a.mk.localeCompare(b.mk, 'ja') || a.nm.localeCompare(b.nm, 'ja'));
    ctx.el.querySelector('.toolbar__count').innerHTML = `<strong>${list.length.toLocaleString()}</strong> 件`;
    ctx.el.querySelector('.active').innerHTML = activeChipsHtml(st) + rangeNoteHtml(items, st, '#/table', { basis: basis !== 'af' ? basis : '', sk, sd: sk ? sd : '' });
    const total = list.length;
    if (SPLIT_KEYS.has(sk)) {
      let prev = -1;
      list = list.flatMap((it) => { const t = valueTier(it, sk, basis); const h = t !== prev ? [{ sep: SEP[t] }] : []; prev = t; return [...h, it]; });
    }
    const narrow = window.matchMedia('(max-width: 719px)').matches;
    const tmpl = `grid-template-columns: ${narrow ? '9.6em' : '16em'} 6.4em ${shown.map(() => '6.6em').join(' ')}`;
    const sortAttr = (k) => (sk === k ? (sd === 'desc' ? 'descending' : 'ascending') : 'none');
    if (mounted) mounted.destroy();
    host.innerHTML = `<div class="grid-scroll" role="table" aria-label="成分比較表" aria-rowcount="${list.length + 1}" data-total="${total}">
      <div class="g-row g-head" role="row" style="${tmpl}">
        <div class="g-name" role="columnheader">商品名<small>メーカー</small></div>
        <div class="g-num" role="columnheader"><button type="button" data-sk="kcal" aria-sort="${sortAttr('kcal')}">カロリー<br><span class="small">kcal/100g</span></button></div>
        ${shown.map((n) => `<div class="g-num" role="columnheader"><button type="button" data-sk="${n.key}" aria-sort="${sortAttr(n.key)}">${esc(n.label)}<br><span class="small">${unitLabel(n, basis)}</span></button></div>`).join('')}
      </div><div class="g-rows" role="rowgroup"></div></div>`;
    if (!list.length) { host.querySelector('.g-rows').innerHTML = '<p class="empty">条件に合うフードがありません。</p>'; return; }
    mounted = mountVirtualGrid(host.querySelector('.grid-scroll'), host.querySelector('.g-rows'), list, 58, (it, i) => it.sep ? `<div class="g-row g-sep" role="row" style="${tmpl};height:58px"><div role="cell" style="grid-column:1/-1"><span>${it.sep}</span></div></div>` :
      `<div class="g-row${i % 2 ? ' alt' : ''}" role="row" style="${tmpl};height:58px">
        <div class="g-name" role="cell"><a href="#/p/${encodeURIComponent(it.id)}">${esc(it.nm)}</a><small>${esc(it.mk)}・${esc(FORM_LABELS[it.fm])}</small></div>
        <div class="g-num" role="cell">${valueHtml(it.kc, 'af', 'kcal')}</div>
        ${shown.map((n) => `<div class="g-num" role="cell">${valueHtml(it.n[n.key][basis], basis, n.unit)}</div>`).join('')}
      </div>`);
  }

  ctx.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-basis]');
    if (b) { basis = b.dataset.basis; prefs.set('basis', basis); sync(); draw(); return; }
    const s = e.target.closest('[data-sk]');
    if (s) {
      if (sk === s.dataset.sk) sd = sd === 'asc' ? 'desc' : 'asc'; else { sk = s.dataset.sk; sd = 'asc'; }
      sync(); draw(); return;
    }
    if (e.target.closest('[data-open-filter]')) openFilterSheet(items, st, (next) => { st = next; sync(); draw(); });
    const r = e.target.closest('[data-remove]');
    if (r) { st = removeCondition(st, r.dataset.remove, r.dataset.val); sync(); draw(); }
  });
  ctx.el.addEventListener('change', (e) => {
    if (e.target.name === 'cols') {
      cols = [...ctx.el.querySelectorAll('input[name="cols"]:checked')].map((x) => x.value);
      prefs.set('cols', cols); draw();
    }
  });
  draw();
  ctx.onCleanup(() => mounted && mounted.destroy());
}

export function renderCompare(ctx) {
  const { byId, meta } = ctx.data;
  let basis = prefs.get('basis', 'af');
  let cols = prefs.get('cols', DEFAULT_COLS);
  let sk = '';
  let sd = 'asc';

  function draw() {
    const ids = compare.list().filter((id) => byId.has(id));
    let list = ids.map((id) => byId.get(id));
    if (sk) list = sortByNutrient(list, sk, basis, sd);
    const shown = meta.nutrients.filter((n) => cols.includes(n.key));
    const head = `<p class="crumbs"><a href="#/">ホーム</a> › <a href="#/table">成分比較表</a> › 選んだ商品の比較</p>
      <h1 class="page-title">選んだ商品の比較</h1>
      <p class="page-lead">気になる商品を最大${CMP_MAX}件まで横に並べて比べられます。カテゴリーやメーカーが違う商品どうしでも比べられます。</p>`;
    if (!list.length) {
      ctx.el.innerHTML = `${head}<div class="notice"><p>まだ商品が選ばれていません。商品カードや詳細ページの「比較に追加」、またはお気に入りから選べます。</p></div>
        <p><a class="btn" href="#/fav">${icons.heart} お気に入りから選ぶ</a> <a class="btn btn--ghost" href="#/list">全フード一覧へ</a></p>`;
      return;
    }
    const cell = (fn) => list.map((it) => `<td>${fn(it)}</td>`).join('');
    const numCell = (fn) => list.map((it) => `<td class="num">${fn(it)}</td>`).join('');
    ctx.el.innerHTML = `${head}
      ${controlsHtml(meta, basis, cols)}
      <div class="toolbar">
        <label for="cmp-sort" class="small">数値順に並べ替え</label>
        <select id="cmp-sort" class="select"><option value="">選んだ順</option><option value="kcal" ${sk === 'kcal' ? 'selected' : ''}>カロリー</option>${shown.map((n) => `<option value="${n.key}" ${sk === n.key ? 'selected' : ''}>${esc(n.label)}</option>`).join('')}</select>
        <select id="cmp-dir" class="select" aria-label="並べ替えの向き"><option value="asc" ${sd === 'asc' ? 'selected' : ''}>小さい順</option><option value="desc" ${sd === 'desc' ? 'selected' : ''}>大きい順</option></select>
        <span class="toolbar__spacer"></span>
        <button type="button" class="btn btn--ghost btn--small" data-clear>選択をすべて解除</button>
      </div>
      <div class="scroll-x cmp-wrap"><table class="cmp-table">
        <thead><tr><th scope="col">商品</th>${list.map((it) => `<th scope="col"><a class="cmp-name" href="#/p/${encodeURIComponent(it.id)}">${esc(it.nm)}</a><button type="button" class="cmp-remove" data-rm="${esc(it.id)}">比較から外す</button></th>`).join('')}</tr></thead>
        <tbody>
          <tr><th scope="row">メーカー</th>${cell((it) => esc(it.mk))}</tr>
          <tr><th scope="row">分類</th>${cell((it) => chipsHtml(it, meta))}</tr>
          <tr><th scope="row">用途区分<br><span class="small">メーカー表示</span></th>${cell((it) => (it.ud ? esc(it.ud) + (it.uc ? '<br><span class="val-note">（確認中：公式での確認前の表示）</span>' : '') : '用途情報なし'))}</tr>
          <tr><th scope="row">腎臓への配慮表示</th>${cell((it) => esc(KIDNEY_TEXT[it.kd]))}</tr>
          <tr><th scope="row">カロリー</th>${cell((it) => kcalLine(it) + (typeof it.kc.v === 'number' && it.fm === 'wet' ? `<br><span class="val-note">100gあたり ${fmtKcal(it.kc.v)}kcal</span>` : ''))}</tr>
          ${shown.map((n) => `<tr><th scope="row">${esc(n.label)}<br><span class="small">${unitLabel(n, basis)}</span></th>${numCell((it) => valueHtml(it.n[n.key][basis], basis, n.unit))}</tr>`).join('')}
          <tr><th scope="row">内容量</th>${cell((it) => packLine(it))}</tr>
          <tr><th scope="row">お気に入り</th>${cell((it) => `<button type="button" class="toggle-btn fav" data-fav="${esc(it.id)}" aria-pressed="${favorites.has(it.id)}">${icons.heart}<span>${favorites.has(it.id) ? '登録済' : 'お気に入り'}</span></button>`)}</tr>
        </tbody></table></div>
      ${LEGEND}`;
  }

  ctx.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-basis]');
    if (b) { basis = b.dataset.basis; prefs.set('basis', basis); draw(); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { compare.remove(rm.dataset.rm); draw(); return; }
    if (e.target.closest('[data-clear]')) { compare.clear(); toast('比較の選択を解除しました'); draw(); }
  });
  ctx.el.addEventListener('change', (e) => {
    if (e.target.name === 'cols') { cols = [...ctx.el.querySelectorAll('input[name="cols"]:checked')].map((x) => x.value); prefs.set('cols', cols); draw(); }
    if (e.target.id === 'cmp-sort') { sk = e.target.value; draw(); }
    if (e.target.id === 'cmp-dir') { sd = e.target.value; draw(); }
  });
  draw();
}
