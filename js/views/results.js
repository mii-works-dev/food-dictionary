import { esc } from '../format.js';
import { icons, CATEGORY_ICONS } from '../icons.js';
import {
  NOTE_STATUSES, parseState, stateToQuery, applyFilters, sortItems, facetCounts, FORM_LABELS, emptyState,
} from '../filters.js';
import {
  bindFilterPanel, openFilterSheet, activeChipsHtml, removeCondition, rangeNoteHtml, mountCardList, mountVirtualRows, tableCategoryText, CAT_SHORT,
} from '../ui.js';

export const CATEGORY_INFO = {
  kidney: {
    title: '腎臓用療法食',
    lead: 'メーカーが慢性腎臓病などの食事管理を目的として表示している療法食です。腎臓以外を主な用途とする療法食（甲状腺・中高齢猫の健康維持など）は含めず、「療法食（すべて）」や全フード一覧で、用途とあわせて表示しています。',
    note: '療法食は、獣医師の診断と指導のもとで与えるフードです。切り替えや併用は、かかりつけの獣医師にご相談ください。',
  },
  quasi: {
    title: '準療法食',
    lead: 'メーカーが「腎臓の健康維持に配慮」など、腎臓への配慮を商品の特徴として明記しているフードを、この辞典が独自にまとめた分類です（療法食・おやつを除く）。',
    note: '「準療法食」はメーカーの表示に基づくこの辞典独自の分類で、正式な用途区分ではありません。腎臓病の猫に適しているかどうか（適否）を示すものではなく、療法食の代わりにもなりません。腎臓病の猫の食事は、かかりつけの獣医師にご相談ください。複数の健康配慮の一つとして腎臓に触れているだけの商品や、メーカーの公式情報で腎臓への配慮を確認できない商品は含めていません（辞典には掲載しています）。リン・ナトリウムの調整だけを表示している商品は含めていません。腎臓への配慮を表示しているおやつは「おやつ」に入っており、絞り込みの「メーカーによる腎臓への配慮表示」で探せます。各商品のメーカー表示の用途区分（総合栄養食・一般食など）もあわせてご確認ください。',
  },
  complete: {
    title: '総合栄養食',
    lead: 'メーカーが「総合栄養食」と表示しているフードです（そのフードと水で、必要な栄養をとれるように作られたもの）。',
    note: '対象年齢（子猫用・成猫用・高齢猫用など）は商品ごとに異なります。',
  },
  senior: {
    title: '高齢猫用',
    lead: 'メーカーが対象年齢を7歳頃以上としているもの、またはシニア・高齢猫用と表示しているフードです。',
    note: '用途区分（総合栄養食・一般食・おやつなど）は商品ごとに異なります。年齢は表示に基づく目安です。',
  },
  general: {
    title: '一般食・副食',
    lead: '一般食・副食・補完食などと表示されているフードです。',
    note: '一般食・副食は、それだけで必要な栄養をすべてとれるようには作られていないため、総合栄養食と組み合わせて与えるのが一般的です。',
  },
  treat: {
    title: 'おやつ',
    lead: 'おやつ・間食として表示されているものです（総合栄養食タイプのおやつも含みます）。',
    note: '与える量は、商品の表示とかかりつけの獣医師の指示を目安にしてください。メーカーが腎臓への配慮を表示しているおやつには「腎臓配慮の表示あり」の印が付いており、絞り込みで探せます。',
  },
  support: {
    title: '栄養・カロリー補給',
    lead: 'カロリー補給・水分補給・回復期の栄養ケアなどを目的としたフードやサプリメントです。メーカーが「サプリメント」と表示している商品は、全フード一覧のカテゴリー「サプリメント」でまとめて探せます。',
    note: '療法食も含まれます。商品ごとのメーカー表示の用途区分をご確認ください。',
  },
};

const CF_NOTE = '海外メーカーが「コンプリートフード（毎日の主要な食事）」と表示している商品も含みます。国内の「総合栄養食」の表示とは別の表記のため、商品には「コンプリートフード」と表示しています。';
export function categoryNote(cat, items) {
  const info = CATEGORY_INFO[cat];
  return cat === 'complete' && items.some((it) => it.cf) ? `${info.note}${CF_NOTE}` : info.note;
}

const rowH = () => (window.matchMedia('(min-width: 720px)').matches ? 48 : 68);

export function renderResults(ctx, mode, cat) {
  const { data, params } = ctx;
  const { items, meta } = data;
  let st = parseState(params);
  if (mode === 'category') st.cats = [cat];
  const defaultView = mode === 'list' ? 'table' : 'cards';
  const info = mode === 'category' ? CATEGORY_INFO[cat] : null;
  const title = mode === 'list' ? '全フード一覧' : mode === 'search' ? '条件を組み合わせて探す' : info.title;
  const base = mode === 'list' ? '#/list' : mode === 'search' ? '#/search' : `#/c/${cat}`;

  if (mode === 'category') {
    const step = params.get('step');
    if (step === 'form' || step === 'maker') {
      renderCategoryStep(ctx, cat, st, step, info);
      return;
    }
  }

  const lead = mode === 'list'
    ? `掲載しているすべてのフードを、表の形で一覧できます。商品名をタップすると詳細を見られます。`
    : mode === 'search' ? 'キーワード・カテゴリー・メーカー・リンの数値・食感などを自由に組み合わせて探せます。' : esc(info.lead);

  ctx.el.innerHTML = `
    <p class="crumbs"><a href="#/">ホーム</a> › ${esc(title)}</p>
    <h1 class="page-title">${esc(title)}</h1>
    <p class="page-lead">${lead}</p>
    ${info ? `<div class="notice"><p>${esc(categoryNote(cat, ctx.data.items))}</p></div>${stepsNav(cat, st)}` : ''}
    <div class="with-filter">
      <aside class="filter-panel" aria-label="条件"></aside>
      <section aria-label="結果">
        <div class="toolbar">
          <span class="toolbar__count" aria-live="polite"></span>
          <span class="toolbar__spacer"></span>
          <button type="button" class="btn btn--ghost btn--small filter-open-btn">${icons.sliders}条件</button>
          <label class="sr-only" for="sort">並べ替え</label>
          <select id="sort" class="select"><option value="maker">メーカー順</option><option value="name">商品名順</option></select>
          <div class="seg" role="group" aria-label="表示の形式">
            <button type="button" data-view="table">一覧表</button><button type="button" data-view="cards">カード</button>
          </div>
        </div>
        <div class="active"></div>
        <div class="results"></div>
      </section>
    </div>`;

  const countEl = ctx.el.querySelector('.toolbar__count');
  const activeEl = ctx.el.querySelector('.active');
  const resultsEl = ctx.el.querySelector('.results');
  const sortEl = ctx.el.querySelector('#sort');
  const panelEl = ctx.el.querySelector('.filter-panel');
  let mounted = null;

  function commit(next, { rerenderPanel = true } = {}) {
    if (mode === 'category' && (next.cats.length !== 1 || next.cats[0] !== cat)) {
      location.hash = '#/search' + stateToQuery(next);
      return;
    }
    st = next;
    const q = stateToQuery(mode === 'category' ? { ...st, cats: [] } : st);
    history.replaceState(null, '', base + q);
    draw();
    if (rerenderPanel) panel.render();
  }

  function draw() {
    const view = st.view || defaultView;
    const sortKey = (st.sort || 'maker').split(':')[0];
    sortEl.value = sortKey;
    ctx.el.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
    const list = sortItems(applyFilters(items, st), st.sort);
    const hidden = st.all ? 0 : applyFilters(items, { ...st, all: true }).length - list.length;
    countEl.innerHTML = `<strong>${list.length.toLocaleString()}</strong> 件${hidden ? `<span class="small muted">（ほかに旧処方・終売などの参考品 ${hidden}件）</span>` : ''}`;
    activeEl.innerHTML = activeChipsHtml(st, { lockCats: mode === 'category' }) + rangeNoteHtml(items, mode === 'category' ? { ...st, cats: [cat] } : st, base);
    if (mounted) mounted.destroy();
    if (view === 'table') {
      const [k, d] = (st.sort || 'maker').split(':');
      const sortAttr = (key) => (k === key ? (d === 'desc' ? 'descending' : 'ascending') : 'none');
      resultsEl.innerHTML = list.length ? `<div class="vtable" role="table" aria-label="${esc(title)}" aria-rowcount="${list.length}">
        <div class="vtable__head" role="row">
          <button type="button" role="columnheader" data-sort="maker" aria-sort="${sortAttr('maker')}">メーカー</button>
          <button type="button" role="columnheader" data-sort="name" aria-sort="${sortAttr('name')}">商品名</button>
          <div role="columnheader">カテゴリー</div>
        </div><div class="vbody" role="rowgroup"></div></div>` : '<p class="empty">条件に合うフードが見つかりませんでした。条件を減らしてお試しください。</p>';
      if (list.length) {
        mounted = mountVirtualRows(resultsEl.querySelector('.vbody'), list, rowH, (it, i, style) =>
          `<div class="vrow${i % 2 ? ' alt' : ''}${NOTE_STATUSES.has(it.st) ? ' is-muted' : ''}" role="row" style="${style}">`
          + `<div class="vrow__maker" role="cell"><span>${esc(it.mk)}</span></div>`
          + `<div class="vrow__name" role="cell"><a href="#/p/${encodeURIComponent(it.id)}">${esc(it.nm)}</a></div>`
          + `<div class="vrow__cat" role="cell">${tableCategoryText(it, meta)}</div></div>`);
      }
    } else {
      mounted = mountCardList(resultsEl, list, meta);
    }
  }

  const panel = bindFilterPanel(panelEl, items, () => st, commit, { lockCats: mode === 'category' });
  sortEl.addEventListener('change', () => commit({ ...st, sort: sortEl.value }, { rerenderPanel: false }));
  ctx.el.addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    if (v) { commit({ ...st, view: v.dataset.view === defaultView ? '' : v.dataset.view }, { rerenderPanel: false }); return; }
    const s = e.target.closest('[data-sort]');
    if (s) {
      const [k, d] = (st.sort || 'maker').split(':');
      const next = s.dataset.sort === k && d !== 'desc' ? `${k}:desc` : s.dataset.sort;
      commit({ ...st, sort: next }, { rerenderPanel: false });
      return;
    }
    const r = e.target.closest('[data-remove]');
    if (r) { commit(removeCondition(st, r.dataset.remove, r.dataset.val)); return; }
    if (e.target.closest('.filter-open-btn')) openFilterSheet(items, st, (next) => commit(next), { lockCats: mode === 'category' });
  });
  draw();
  ctx.onCleanup(() => mounted && mounted.destroy());
}

function stepsNav(cat, st) {
  const formLabel = st.form ? FORM_LABELS[st.form] : 'すべて';
  const makerLabel = st.makers.length ? st.makers.join('・') : 'すべてのメーカー';
  const q = (extra) => stateToQuery({ ...st, cats: [] }, extra);
  return `<nav class="steps" aria-label="選び方の段階">
    <a href="#/c/${cat}${q({ step: 'form' })}">① ${esc(formLabel)}（変更）</a>
    <a href="#/c/${cat}${q({ step: 'maker' })}">② ${esc(makerLabel)}（変更）</a>
    <span class="is-current">③ 商品一覧</span></nav>`;
}

function earlyChoice(items, st, q) {
  const n = facetCounts(items, { ...st, form: '', stg: [] }, 'stg').get('rke') || 0;
  return `<h2 class="section-title left">目的で絞り込む</h2>
      <div class="choice-grid"><a class="choice" href="#/c/kidney${q({ ...st, form: '', makers: [], brands: [], stg: ['rke'] })}"><strong>早期腎臓ケア</strong><small>${n.toLocaleString()}件</small></a></div>
      <p class="small muted">メーカーが、早期・初期の腎臓病を対象と明示している腎臓用療法食です。辞典が病期への適否を判断するものではありません。療法食は、獣医師の指導のもとでお使いください。</p>`;
}

function renderCategoryStep(ctx, cat, st, step, info) {
  const { items } = ctx.data;
  const crumbs = `<p class="crumbs"><a href="#/">ホーム</a> › <a href="#/c/${cat}">${esc(info.title)}</a></p>`;
  const head = `${crumbs}<h1 class="page-title"><span class="cat-card__icon" style="display:inline-flex;vertical-align:middle;margin-right:8px">${icons[CATEGORY_ICONS[cat]]}</span>${esc(info.title)}</h1>
    <p class="page-lead">${esc(info.lead)}</p><div class="notice"><p>${esc(categoryNote(cat, items))}</p></div>`;
  const q = (s, extra) => stateToQuery({ ...s, cats: [] }, extra);
  if (step === 'form') {
    const counts = facetCounts(items, { ...st, form: '' }, 'form');
    const total = applyFilters(items, { ...st, form: '' }).length;
    const choice = (form, label) => {
      const n = form ? counts.get(form) || 0 : total;
      return `<a class="choice" href="#/c/${cat}${q({ ...st, form, makers: [], brands: [] }, { step: 'maker' })}"><strong>${label}</strong><small>${n.toLocaleString()}件</small></a>`;
    };
    ctx.el.innerHTML = `${head}
      <nav class="steps" aria-label="選び方の段階"><span class="is-current">① ドライ・ウェット</span><span>② メーカー</span><span>③ 商品一覧</span></nav>
      <h2 class="section-title left">ドライ・ウェットを選ぶ</h2>
      <div class="choice-grid">${choice('dry', 'ドライ')}${choice('wet', 'ウェット')}${choice('', 'すべて')}</div>
      ${cat === 'kidney' ? earlyChoice(items, st, q) : ''}
      ${counts.get('other') ? `<p class="small muted">「すべて」には、セミモイスト・粉末などの「その他」の形状（${counts.get('other')}件）も含みます。</p>` : ''}
      <p style="margin-top:20px"><a href="#/c/${cat}">選ばずに、すべての商品を見る ${icons.arrow}</a></p>`;
    return;
  }
  const counts = facetCounts(items, { ...st, makers: [], brands: [] }, 'makers');
  const brandsBy = new Map();
  for (const it of applyFilters(items, { ...st, makers: [], brands: [] })) {
    if (!brandsBy.has(it.mk)) brandsBy.set(it.mk, new Map());
    const m = brandsBy.get(it.mk); m.set(it.br, (m.get(it.br) || 0) + 1);
  }
  const makers = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ja'));
  const total = makers.reduce((s, [, n]) => s + n, 0);
  ctx.el.innerHTML = `${head}
    <nav class="steps" aria-label="選び方の段階"><a href="#/c/${cat}${q(st, { step: 'form' })}">① ${esc(st.form ? FORM_LABELS[st.form] : 'すべて')}（変更）</a><span class="is-current">② メーカー</span><span>③ 商品一覧</span></nav>
    <h2 class="section-title left">メーカー・ブランドを選ぶ</h2>
    <div class="maker-choice">
      <a class="is-all" href="#/c/${cat}${q({ ...st, makers: [], brands: [] })}">すべてのメーカー<small>${total.toLocaleString()}件</small></a>
      ${makers.map(([m, n]) => {
        const brands = [...(brandsBy.get(m) || new Map()).entries()].sort((a, b) => b[1] - a[1]);
        return `<a href="#/c/${cat}${q({ ...st, makers: [m], brands: [] })}"><span>${esc(m)}<span class="brands">${brands.slice(0, 4).map(([b]) => esc(b)).join('、')}${brands.length > 4 ? ' ほか' : ''}</span></span><small>${n.toLocaleString()}件</small></a>`;
      }).join('')}
    </div>
    ${makers.length ? '' : '<p class="empty">この条件の商品はありません。</p>'}
    <p class="small muted" style="margin-top:12px">ブランドは、次の画面の「条件」からさらに絞り込めます。</p>`;
}

export { CAT_SHORT, emptyState };
