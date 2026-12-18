import { esc } from '../format.js';
import { icons } from '../icons.js';
import { favorites, compare, CMP_MAX } from '../store.js';
import { mountCardList, toast } from '../ui.js';
import { CATEGORY_INFO, categoryNote } from './results.js';
import { CATEGORY_ORDER, VISIBLE_STATUSES } from '../filters.js';
import { SITE_CONFIG, reportUrl } from '../site-config.js';

export function renderFavorites(ctx) {
  const { byId, meta } = ctx.data;
  let mounted = null;
  function draw() {
    const ids = favorites.list();
    const list = ids.map((id) => byId.get(id)).filter(Boolean);
    const missing = ids.length - list.length;
    ctx.el.innerHTML = `
      <p class="crumbs"><a href="#/">ホーム</a> › お気に入り</p>
      <h1 class="page-title">お気に入り</h1>
      <p class="page-lead">お気に入りは、この端末のブラウザの中だけに保存されます（会員登録は不要です）。ブラウザの履歴やサイトデータを消すと、お気に入りも消えます。</p>
      ${list.length ? `<div class="toolbar"><span class="toolbar__count"><strong>${list.length}</strong> 商品</span><span class="toolbar__spacer"></span>
        <button type="button" class="btn btn--ghost btn--small" data-addall>すべて比較に追加</button>
        <a class="btn btn--small" href="#/compare">${icons.chart} 比較を見る（${compare.list().length}）</a></div>` : ''}
      ${missing ? `<p class="small muted">お気に入りのうち${missing}商品は、現在のデータに見つかりませんでした（商品IDの変更・掲載終了など）。</p>` : ''}
      <div class="fav-list"></div>`;
    if (mounted) mounted.destroy();
    const host = ctx.el.querySelector('.fav-list');
    if (!list.length) {
      host.innerHTML = `<div class="notice"><p>まだお気に入りはありません。商品カードや詳細ページの「♡ お気に入り」から追加できます。</p></div>
        <p><a class="btn" href="#/list">全フード一覧から探す</a></p>`;
      return;
    }
    mounted = mountCardList(host, list, meta, 40);
  }
  ctx.el.addEventListener('click', (e) => {
    if (e.target.closest('[data-addall]')) {
      const before = compare.list().length;
      const n = compare.addMany(favorites.list());
      toast(n >= CMP_MAX && before + favorites.list().length > CMP_MAX ? `比較できるのは${CMP_MAX}商品までです（${n}商品を選択中）` : `比較に追加しました（${n}商品を選択中）`);
      draw();
    }
  });
  const onStore = (e) => { if (e.detail === 'cfd:fav') setTimeout(draw, 300); };
  window.addEventListener('store-change', onStore);
  ctx.onCleanup(() => { window.removeEventListener('store-change', onStore); if (mounted) mounted.destroy(); });
  draw();
}

export function renderAbout(ctx) {
  const { meta } = ctx.data;
  const hasRef = ctx.data.items.some((i) => !VISIBLE_STATUSES.has(i.st));
  let dataSource = 'メーカー公式サイト・商品カタログなどの公表情報をもとに、編集部が整理したもの';
  let dataExtra = '';
  let dataKind = '公開用';
  ctx.el.innerHTML = `
    <p class="crumbs"><a href="#/">ホーム</a> › この辞典について</p>
    <h1 class="page-title">この辞典について・表示の見方</h1>
    <section class="panel"><h2>この辞典の目的</h2>
      <p>「シニアねこと、ゆっくり。」の関連コンテンツです。腎臓病の猫や高齢の猫が「食べてくれそうなフード」を探すときに、選択肢を広げられるよう、療法食だけでなく一般食・副食・おやつなども幅広く掲載しています。リンの数値が公表されていない商品も除外していません。</p>
    </section>
    <section class="panel" id="usage"><h2>ご利用にあたって</h2>
      <p>この辞典は、「この子が食べてくれるフードはないかな」と探すときに、選択肢を広げるお手伝いをするための資料です。安心して使っていただけるよう、いくつかお伝えしておきたいことがあります。</p>
      <ul>
        <li><strong>フード選びは、獣医師と一緒に</strong>：この辞典は、特定のフードをおすすめしたり、病気の猫に合うかどうかを判断したりするものではありません。<strong>掲載しているフードが、すべて腎臓病の猫に向いているわけではありません。</strong>療法食は、獣医師の診断と指導のもとで与えるフードです。切り替えや、ほかのフードとの組み合わせは、愛猫を実際に診ている獣医師に相談しながら進めてください。なお、編集部は獣医師ではありません。</li>
        <li><strong>情報は、確認した時点のものです</strong>：商品の情報は、メーカー公式サイトや商品カタログなどで、編集部が確認した時点のものです。確認した日は商品ごとに各商品のページに、辞典全体の更新日はページの下に記載しています。処方や成分、販売状況は変わることがあるので、お手元のパッケージやメーカーの最新の情報もあわせてご覧ください。</li>
        <li><strong>判断の手がかりのひとつとして</strong>：できるかぎりていねいに確認していますが、誤りや古い情報が残っていることもあります。大切なことは、獣医師やメーカーにも確かめていただけると安心です。この辞典はフード選びの参考となる情報を提供するものであり、個々の猫に適した食事を保証するものではありません。愛猫の体調や治療に関わる食事の選択については、かかりつけの獣医師にご相談ください。</li>
        <li><strong>広告・メーカーとの関係について</strong>：この辞典は、飼い主さんのフード選びに役立てていただきたいという思いから、自主制作しています。<br>メーカーや販売店からの制作依頼、報酬、商品提供は受けていません。また、広告やアフィリエイトによる収益もありません。<br>商品の並び順は、名前順・メーカー順など、選んでいただいた条件のとおりです。</li>
        <li><strong>商品名について</strong>：掲載している商品名・ブランド名は、各社の商標または登録商標です。</li>
        ${SITE_CONFIG.reportFormUrl ? `<li><strong>誤りに気づいたときは</strong>：情報の誤りや、商品の変更・終売に気づかれたときは、<a href="${esc(reportUrl())}" target="_blank" rel="noopener">お知らせフォーム</a>から教えていただけるとうれしいです。お名前やメールアドレスの入力は必要ありません。いただいた内容は確認のうえ、辞典の更新に役立てます。個別のお返事や、愛猫の体調についてのご相談にはお答えできないことを、ご了承ください。</li>` : ''}
        ${SITE_CONFIG.privacyUrl ? `<li><strong>アクセス解析とプライバシーについて</strong>：辞典の利用状況を知るために、Google アナリティクスを使っています${SITE_CONFIG.analyticsPausedSince ? `（<strong>現在は一時停止中</strong>で、解析の情報は送っていません）` : ''}。集める情報・送らない情報と、アクセス解析を止める方法は、シニアねこのフード辞典の<a href="${esc(SITE_CONFIG.privacyUrl)}">プライバシーポリシー</a>をご覧ください。</li>` : ''}
      </ul>
    </section>
    <section class="panel"><h2>カテゴリーについて</h2>
      <dl class="kv">${CATEGORY_ORDER.map((c) => `<dt>${esc(CATEGORY_INFO[c].title)}</dt><dd>${esc(CATEGORY_INFO[c].lead)}${c === 'quasi' || (c === 'complete' && ctx.data.items.some((it) => it.cf)) ? `<br><span class="val-note">${esc(categoryNote(c, ctx.data.items))}</span>` : ''}</dd>`).join('')}
      <dt>サプリメント</dt><dd>メーカーが「サプリメント」と表示している商品です。食事のカテゴリーとは別の印として表示し、全フード一覧・検索の「サプリメント」で探せます。</dd>
      <dt>用途情報なし</dt><dd>メーカーの用途区分（総合栄養食・一般食など）の情報がまだない商品です。全フード一覧と検索に表示します。</dd>
      <dt>用途の「確認中」</dt><dd>流通サイトの情報などをもとにした、メーカー公式で確認する前の用途表示です。</dd>
</dl>
      <p class="small muted">分類は、メーカーが表示している用途区分・対象年齢・腎臓に関する表示をもとにしています。メーカー本来の用途区分は、各商品の詳細ページに原文のまま載せています。</p>
    </section>
    <section class="panel"><h2>販売状況（掲載区分）について</h2>
      <p>販売状況は、すべての商品を同じ基準で、確認できた根拠の種類ごとに表示しています。複数に当てはまるときは、下の表の上にあるものを優先します。<strong>どの表示も、店舗の在庫や今後の販売継続を保証するものではありません。</strong>購入の際は販売店やメーカーでご確認ください。</p>
      <dl class="kv">
      <dt>動物病院専用・在庫は未確認</dt><dd>メーカーが動物病院専用と表示している商品です。動物病院でも買える商品や、病院がすすめる商品とは区別しています。</dd>
      <dt>公式通販・公式店で案内</dt><dd>メーカー・ブランド・輸入者・販売元の公式通販や公式店、公式の購入案内に載っている商品です。在庫は変わることがあります。</dd>
      <dt>公式サイトに掲載・公式通販は入荷待ち</dt><dd>メーカーや国内輸入元の公式サイトに載っていて、公式通販では一時的に在庫がない商品です。</dd>
      <dt>公式サイトに掲載・在庫は未確認</dt><dd>メーカーや国内輸入元の公式サイト・公式カタログに載っている商品です。</dd>
      <dt>国内の販売店で販売を確認</dt><dd>公式通販などは確認できていませんが、国内の通販や販売店で販売されていることを確認した商品です。</dd>
      <dt>国内の販売店に掲載・在庫は未確認</dt><dd>国内の通販や販売店に載っていますが、在庫は確認できていない商品です。</dd>
      <dt>流通情報のみ・メーカー未確認</dt><dd>メーカーの現行商品一覧では確認できず、販売店などの流通情報だけがある商品です。</dd>
      <dt>販売継続未確認</dt><dd>商品の情報や取り扱いはありますが、販売が続いているかを確認できていない商品です。</dd>
      <dt>終売予定（メーカー発表：2026年12月頃）・在庫は未確認</dt><dd>メーカーが終売予定と発表している商品です。販売店に在庫が残っていることがありますが、販売中かどうかは確認していません。</dd>
      ${hasRef ? `<dt>終売</dt><dd>メーカーが終売・出荷終了を発表した商品です。参考品として残しています。</dd>
      <dt>流通で販売終了の表示</dt><dd>販売店で販売終了と表示されているものの、メーカーの終売発表は確認できていない商品です。メーカーの終売とは区別し、参考品として残しています。</dd>` : ''}</dl>
      <p class="small muted">${hasRef ? '旧処方・終売・流通で販売終了・猫用か不明の参考品は、一覧では初期状態で表示せず、条件「参考品も表示」で見ることができます。' : '旧処方・終売した商品、流通で販売終了と表示されている商品、猫用か確認できない商品は掲載していません。'}</p>
    </section>
    <section class="panel"><h2>数値の見方</h2>
      <dl class="kv">
        <dt>≥ 30.0</dt><dd>保証下限（この値以上）。たんぱく質・脂質などに多い表示です。</dd>
        <dt>≤ 0.9</dt><dd>保証上限（この値以下）。水分・灰分などに多い表示です。</dd>
        <dt>記号なし</dt><dd>標準値・分析値（メーカーが公表している代表的な値）。</dd>
        <dt>種類不明</dt><dd>標準値・保証値などの種類が確認できない値です。</dd>
        <dt>リン・ナトリウムの保証下限</dt><dd>「0.5%以上」のような保証下限は、実際の量がこれより多いことがあります。値が小さくても少ないとはいえないため、低い順の並べ替えとリンの範囲の絞り込みでは、標準値・分析値などと混ぜずに別の枠で表示します。種類が不明な値も別の枠です。</dd>
        <dt>目安</dt><dd>概算のカロリー（「約400kcal」など）を使って換算した値です。</dd>
        <dt>公式（100kcalあたり）</dt><dd>メーカーが100kcalあたりで公表している値です。製品重量あたりの値から計算した換算値とは区別して表示しています。</dd>
        <dt>参考（乾物換算）</dt><dd>水分が保証値（「水分 10%以下」など）しか確認できない商品について、その保証値から計算した乾物換算の参考値です。保証値は実際の水分とは異なる場合があるため、メーカー公表の乾物値や、標準値・分析値の水分から計算した値とは同列に比較できません。比較表の並べ替えでは、確定値のあとにまとめて並びます。</dd>
        <dt>公表値なし</dt><dd>メーカーの公表資料を確認しましたが、数値が掲載されていません。</dd>
        <dt>情報なし</dt><dd>この項目の情報が見つかっていません。</dd>
        <dt>参考値のみ</dt><dd>流通サイトなどの値しかなく、公式の根拠を確認できていないため、比較や換算には使っていません。</dd>
        <dt>換算不可</dt><dd>換算に必要なカロリーや水分の値が確認できないため、換算していません。</dd>
        <dt>確認中</dt><dd>処方の変更などで、現行の商品の数値を確認しているところです。古い数値は表示していません。</dd>
        <dt>原表示のみ</dt><dd>カロリーが「1本あたり約38kcal」のような表示だけで、100gあたりに換算できない商品です。原表示は商品ページに記載しています。</dd>
      </dl>
      <p><strong>「公表値なし」「情報なし」などは、0（ゼロ）ではありません。</strong>並べ替えでは、数値のない商品は常に最後に表示します。</p>
    </section>
    <section class="panel"><h2>換算の方法</h2>
      <ul>
        <li><strong>製品重量あたり</strong>：メーカーが公表している、そのままの重さあたりの割合（%）です。</li>
        <li><strong>100kcalあたり</strong>：リンなどのmg ＝ 製品重量%の値 × 100,000 ÷ 100gあたりのkcal。たんぱく質などのg ＝ 製品重量%の値 × 100 ÷ 100gあたりのkcal。カロリーは、公式資料で採用できた値だけを使います。メーカーが100kcalあたりで公表している値は、計算せずにそのまま「公式」として表示します。</li>
        <li><strong>乾物換算</strong>：水分を除いた重さあたりの割合 ＝ 製品重量%の値 × 100 ÷（100 − 水分%）。メーカーが乾物値を公表している場合は、その値を使います（「公表」）。</li>
        <li>水分の保証値から計算した乾物換算は「参考」として区別し、計算に使った水分値を詳細ページに記載します。成分の保証値（下限・上限）は、換算後も「≥」「≤」の記号を付けたままにします。根拠が足りない換算（乾物値から製品重量への逆算など）は行いません。</li>
      </ul>
      <p><strong>リンなどの数値の大小は、フードの良し悪しや優先順位を表すものではありません。</strong>同じ成分でも、値の種類（標準値・保証値）が違うものは単純に比べられない場合があります。</p>
    </section>
    <section class="panel"><h2>データについて</h2>
      <dl class="kv">
        <dt>元データ</dt><dd>${dataSource}</dd>
        <dt>辞典の更新日</dt><dd>${esc(meta.updated || meta.sourceChecked)}</dd>
        <dt>確認日の種類</dt><dd>商品ページでは、販売状況の確認日・商品情報の確認日・成分とカロリーの確認日を分けて載せています。</dd>
        <dt>商品情報の確認日</dt><dd>${esc(meta.checkedFrom || meta.sourceChecked)}${meta.checkedTo && meta.checkedTo !== meta.checkedFrom ? `〜${esc(meta.checkedTo)}` : ''}<span class="val-note">（商品ごとの確認日は、各商品のページに記載しています）</span></dd>
        ${dataExtra}
        <dt>掲載商品</dt><dd>${meta.products.toLocaleString()}件${hasRef ? '（旧処方・終売などの参考品を含む）' : ''}・${meta.makers}メーカー</dd>
        <dt>データ生成</dt><dd>${esc(meta.builtAt)}（${dataKind}）</dd>
      </dl>
      <p class="small muted">商品情報はメーカー公式ページ等で確認した時点のものです。処方や規格が変わることがあるため、最新の情報は商品のパッケージやメーカー公式ページでご確認ください。商品写真は、利用許諾を確認できたものだけを掲載します。</p>
    </section>`;
}
