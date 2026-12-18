import { esc } from '../format.js';
import { icons, CATEGORY_ICONS } from '../icons.js';
import { CATEGORY_ORDER, VISIBLE_STATUSES } from '../filters.js';
import { CATEGORY_INFO } from './results.js';
import { favorites } from '../store.js';

export function renderHome(ctx) {
  const { items, meta } = ctx.data;
  const visible = items.filter((i) => VISIBLE_STATUSES.has(i.st));
  const makers = new Set(visible.map((i) => i.mk)).size;
  const reference = items.length - visible.length;
  const catCount = (c) => visible.filter((i) => i.cats.includes(c)).length;
  const favN = favorites.list().length;

  ctx.el.innerHTML = `
    <section class="hero">
      <h1 class="hero__title">シニアねこのフード辞典</h1>
      <p class="hero__lead">うちの子の「食べられる」を探す場所。</p>
      <img class="hero__img" src="assets/hero-icon.jpg" width="132" height="132" alt="">
      <p class="hero__stats">いま掲載しているフード <strong>${visible.length.toLocaleString()}</strong>商品・<strong>${makers}</strong>メーカー</p>
    </section>

    <form class="searchbar" role="search" action="#/search">
      ${icons.search}
      <label class="sr-only" for="home-q">キーワードで探す</label>
      <input id="home-q" type="search" name="q" placeholder="商品名・メーカー・キーワード" autocomplete="off" enterkeyhint="search">
      <button class="btn" type="submit">検索</button>
    </form>

    <a class="feature-card" href="#/list">
      <span class="feature-card__icon">${icons.list}</span>
      <span><span class="feature-card__title">全フード一覧</span>
      <span class="feature-card__sub">${visible.length.toLocaleString()}商品を表で見わたす。メーカー順・商品名順に並べ替えも</span></span>
      <span class="feature-card__arrow">${icons.arrow}</span>
    </a>

    <h2 class="section-title">カテゴリーから探す</h2>
    <div class="cat-grid">
      ${CATEGORY_ORDER.map((c) => `<a class="cat-card" href="#/c/${c}?step=form">
        <span class="cat-card__icon">${icons[CATEGORY_ICONS[c]]}</span>
        <span><span class="cat-card__name">${esc(CATEGORY_INFO[c].title)}</span><span class="cat-card__count">${catCount(c).toLocaleString()}商品</span></span></a>`).join('')}
    </div>
    <p class="small muted" style="margin:8px 2px 0">1つの商品が複数のカテゴリーに入ることがあります（例：総合栄養食で高齢猫用）。「準療法食」はメーカーの表示に基づくこの辞典独自の分類で、腎臓病への適否を示すものではありません。</p>

    <div class="link-rows" style="margin-top:14px">
      <a class="row-link" href="#/search"><span class="row-link__icon">${icons.sliders}</span>
        <span><span class="row-link__title">条件を組み合わせて探す</span><span class="row-link__sub">リン・食感・味・年齢・腎臓への配慮など</span></span><span class="row-link__arrow">${icons.arrow}</span></a>
      <a class="row-link" href="#/table"><span class="row-link__icon">${icons.chart}</span>
        <span><span class="row-link__title">フードの成分比較表</span><span class="row-link__sub">成分を一覧で横断比較・選んだ商品を並べて比較</span></span><span class="row-link__arrow">${icons.arrow}</span></a>
      <a class="row-link" href="#/fav"><span class="row-link__icon">${icons.heart}</span>
        <span><span class="row-link__title">お気に入り</span><span class="row-link__sub">${favN ? `${favN}商品を保存中（この端末内）` : 'この端末に保存。会員登録は不要です'}</span></span><span class="row-link__arrow">${icons.arrow}</span></a>
    </div>

    <div class="notice">
      <p><strong>この辞典について</strong></p>
      <ul>
        <li>たくさんのフードの選択肢を知っていただくための資料です。特定の商品をおすすめしたり、病気の猫に合うかどうかを判断したりするものではありません。</li>
        <li>療法食は、獣医師の診断と指導のもとで与えるフードです。フードの切り替えは、かかりつけの獣医師にご相談ください。</li>
        <li>リンなどの数値の大小は、フードの良し悪しや優先順位を表すものではありません。</li>
      </ul>
      <p><a href="#/about">表示の見方・データについて ${icons.arrow}</a></p>
    </div>
    ${reference ? `<p class="small muted">このほか、旧処方・終売・流通で販売終了・猫用か不明などの参考品 ${reference}件を、条件「参考品も表示」で見ることができます。</p>` : ''}
    <p class="small muted">辞典の更新日：${esc(meta.updated || meta.sourceChecked)}（商品ごとの確認日は、各商品のページに記載しています）</p>`;

  ctx.el.querySelector('.searchbar').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    location.hash = '#/search' + (q ? '?q=' + encodeURIComponent(q) : '');
  });
}
