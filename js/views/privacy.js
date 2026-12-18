import { esc } from '../format.js';
import { toast } from '../ui.js';
import { SITE_CONFIG } from '../site-config.js';
import { analyticsState, setAnalyticsEnabled } from '../analytics.js';

const LINKS = {
  github: 'https://docs.github.com/ja/site-policy/privacy-policies/github-general-privacy-statement',
  google: 'https://policies.google.com/privacy?hl=ja',
  partner: 'https://policies.google.com/technologies/partner-sites?hl=ja',
  optout: 'https://tools.google.com/dlpage/gaoptout?hl=ja',
};
const ext = (key, label) => `<a href="${LINKS[key]}" target="_blank" rel="noopener">${esc(label)}</a>`;

function pausedHtml() {
  const since = SITE_CONFIG.analyticsPausedSince;
  return `<div class="notice notice--warn" id="ga-paused"><p><strong>現在、アクセス解析（Google アナリティクス）を一時停止しています</strong>（${esc(since)}から）。</p>
    <p>停止中は、どの端末でも、解析のプログラム（Google タグ）を読み込まず、解析の情報を送りません。新しい Cookie も作りません。以前に作られた辞典の解析の Cookie は、辞典を開いたときに消します（同じアドレスのほかのサイトの Cookie には触れません）。</p>
    <p>以下の説明（この 2 の続きと 3）は、アクセス解析を使っているときの内容です。再開する前に、設定と説明を見直し、このページでお知らせします。</p></div>`;
}

function switchHtml() {
  const st = analyticsState();
  if (st.paused) return '<p id="ga-status">現在は、辞典全体でアクセス解析を一時停止しているため、この端末での停止の設定は必要ありません。</p>';
  const status = st.enabled
    ? 'この端末では、アクセス解析は<strong>有効</strong>です。'
    : 'この端末では、アクセス解析を<strong>停止しています</strong>。解析のプログラムを読み込まず、情報も送りません。';
  return `<p id="ga-status" aria-live="polite">${status}</p>
    <p><button type="button" class="btn btn--ghost btn--small" id="ga-toggle">${st.enabled ? 'アクセス解析を停止する' : 'アクセス解析を再開する'}</button></p>
    <p class="small muted">設定は、お使いの端末（ブラウザ）の中に保存され、次に訪れたときも続きます。別の端末やブラウザ、プライベートブラウズでは、それぞれ設定してください。ブラウザの閲覧データを消すと、設定も消えます。${st.production ? '' : '（この画面は確認用の環境のため、もともと解析の情報は送っていません）'}</p>`;
}

export function renderPrivacy(ctx) {
  document.title = 'プライバシーポリシー｜シニアねこのフード辞典';
  const date = SITE_CONFIG.privacyEffectiveDate;
  const paused = !!SITE_CONFIG.analyticsPausedSince;
  ctx.el.innerHTML = `
    <p class="crumbs"><a href="#/">ホーム</a> › プライバシーポリシー</p>
    <h1 class="page-title">プライバシーポリシー</h1>
    <p class="page-lead">「シニアねこのフード辞典」（以下「辞典」）で、どのような情報を、何のために扱っているかをまとめています。辞典では、会員登録や、お名前・メールアドレスなどの入力をお願いすることはありません。</p>
    <p class="small muted">辞典は「シニアねこと、ゆっくり。」の関連コンテンツで、本体のサイトとは別のアドレス（https://mii-works-dev.github.io/food-dictionary/）で公開しています。このページは辞典についての説明です。</p>

    <section class="panel"><h2>1. サイトの配信（GitHub Pages）について</h2>
      <p>辞典は、GitHub, Inc. のサービス「GitHub Pages」で配信しています。GitHub Pages では、サービスの安全を守るために、閲覧した方の IP アドレスが GitHub によって記録・保存されます（GitHub のアカウントをお持ちでない方も含みます）。詳しくは、GitHub の${ext('github', '「GitHub 一般プライバシーステートメント」')}をご覧ください。</p>
    </section>

    <section class="panel"><h2>2. アクセス解析（Google アナリティクス）について</h2>
      ${paused ? pausedHtml() : ''}
      <p>辞典では、利用者数・閲覧数・どこから来たか・どんな端末で見られているかといった、基本的な利用状況を知るために、Google LLC のアクセス解析ツール「Google アナリティクス」を使っています。辞典専用の設定で、本体のサイトの解析とは分けています。</p>
      <p><strong>集める情報</strong>：Google アナリティクスは、Cookie（クッキー）を使って、次のような情報を集めます。</p>
      <ul>
        <li>閲覧した画面と、その題名（商品の詳細では商品名）</li>
        <li>閲覧した日時・時間、初めての訪問かどうか</li>
        <li>どのサイトから来たか（前のサイトの元のドメインだけ。例：google.com）</li>
        <li>お使いのブラウザ・端末・画面の大きさ・言語、おおよその地域</li>
      </ul>
      <p>Cookie には、同じブラウザからの閲覧であることを見分けるための番号（ランダムな値）が保存されます。これらは、お名前やメールアドレスなど、あなたを直接特定する情報ではありません。Google によると、Google アナリティクス 4 では IP アドレスは記録・保存されません（おおよその地域の推定に使われます）。</p>
      <p>辞典の解析の Cookie は、辞典のアドレス（https://mii-works-dev.github.io/food-dictionary/）の中だけで使う、辞典専用のものです。同じアドレス（mii-works-dev.github.io）にあるほかのサイトの Cookie とは分けていて、ほかのサイトの Cookie の番号を解析に使ったり、ほかのサイトの Cookie を変えたり消したりすることはありません。</p>
      <p><strong>送らない情報</strong>：次の情報は、辞典から Google アナリティクスに送りません。</p>
      <ul>
        <li>検索欄に入力した言葉、絞り込みの条件</li>
        <li>お気に入り・比較に入れた商品</li>
        <li>誤りのお知らせフォームに書いた内容</li>
      </ul>
      <p>閲覧した画面は「商品の詳細」「検索」などの画面の種類として送ります。画面のアドレスの「?」以降（検索の言葉や条件、比較の商品など）は送りません。商品の詳細の画面では、どの商品のページかが分かる商品の番号も送ります。</p>
      <p>辞典へのリンクに付いている流入元の目印（utm_source・utm_medium・utm_campaign）は、辞典があらかじめ決めた値（例：「シニアねこと、ゆっくり。」からのリンクに付ける値）と同じときだけ、どこから来たかを知るために送ります。それ以外の値や、ほかの目印は送りません。</p>
      <p>どのサイトから来たかは、前のサイトの元のドメイン（例：google.com）だけを送り、そのサイトのページのアドレスや「?」以降は送りません。ブログなどのサービスで、ドメインの前の部分に利用者の名前などが入る場合（例：○○.github.io）も、前の部分は送らず、サービスのドメイン（例：github.io）だけを送ります。「シニアねこと、ゆっくり。」から来た場合は、そのアドレス（senior-neko-yukkuri.netlify.app）を送ります。IP アドレスや、社内向けなどの公開されていないアドレスから来た場合は、送りません。</p>
      <p>Google アナリティクスが自動で記録する「初めての訪問」「訪問の開始」「閲覧していた時間」も、同じ範囲の情報だけで記録されます。画面を開いたときや切り替えたときの記録は、1つの画面につき1回だけです。</p>
      <p><strong>広告には使いません</strong>：辞典では、Google アナリティクスの広告向けの機能を使っていません。広告のパーソナライズと、Google シグナル（Google アカウントの情報と結び付ける機能）を無効にし、広告用の Cookie を使わない設定にしています。</p>
      <p>集められた情報は、${ext('google', 'Google のプライバシーポリシー')}にもとづいて Google が管理します。詳しくは、Google の${ext('partner', '「Google のサービスを使用するサイトやアプリから収集した情報の Google による使用」')}をご覧ください。</p>
    </section>

    <section class="panel" id="analytics-optout"><h2>3. Cookie の利用と、アクセス解析を止める方法</h2>
      <p>辞典そのものは Cookie を使っていません。Cookie を使うのは、上の Google アナリティクスだけです。解析のための情報を送りたくない場合は、次の方法で止められます。止めても、辞典はこれまでどおり使えます。</p>
      <ul>
        <li><strong>辞典の「アクセス解析の停止」</strong>（このすぐ下。パソコン・スマートフォンのどちらでも使えます）：停止中は、解析のプログラム（Google タグ）を読み込まず、解析の情報を送りません。停止したときに、辞典の解析の Cookie も消します（ほかのサイトの Cookie には触れません）。</li>
        <li><strong>Google アナリティクス オプトアウト アドオン</strong>（パソコンのブラウザ向け）：辞典を含め、Google アナリティクスを使うサイトへの送信を止められます。${ext('optout', 'Google アナリティクス オプトアウト アドオン')}</li>
      </ul>
      <p>なお、ブラウザの設定で Cookie を無効にしたり消したりすると、同じブラウザからの閲覧を見分けにくくなりますが、<strong>それだけでは解析の情報の送信が止まるとは限りません</strong>。確実に止めたい場合は、上のどちらかの方法をお使いください。</p>
      <div class="notice">${switchHtml()}</div>
    </section>

    <section class="panel"><h2>4. お気に入り・比較など、端末の中への保存について</h2>
      <p>辞典で保存したお気に入り・比較の商品・表示の設定・アクセス解析の停止の設定は、お使いの端末（ブラウザ）の中にだけ保存されます。辞典のサーバーや Google アナリティクスなど、ほかの場所に送られることはありません。ブラウザの閲覧データを消すと、保存した内容も消えます。辞典をスマートフォンのホーム画面に追加して使う場合も、同じです。</p>
    </section>

    <section class="panel"><h2>5. 誤りのお知らせフォーム（Google フォーム）について</h2>
      <p>辞典の情報の誤りをお知らせいただくフォームは、Google LLC の「Google フォーム」を使っています。</p>
      <ul>
        <li>Google へのログインは必要ありません。お名前・メールアドレスもお聞きしていません。</li>
        <li>商品の詳細のページからフォームを開くと、どの商品についてのお知らせかが分かるように、商品名・メーカー名・商品の番号があらかじめ入力されます。そのため、フォームを開いたときに、これらが Google に送られます。</li>
        <li>入力していただいた内容は、辞典の確認・更新のためだけに使います。個別のお返事はしていません。</li>
        <li>入力欄には、お名前やご住所など、個人が分かる情報を書かないようお願いします。</li>
        <li>フォームに入力した内容は Google のサーバーに送られ、${ext('google', 'Google のプライバシーポリシー')}にもとづいて扱われます。</li>
      </ul>
    </section>

    <section class="panel"><h2>6. 外部のサービスへの情報の送信について</h2>
      <p>辞典を表示・利用するときに、次の外部のサービスに情報が送られます。</p>
      <dl class="kv">
        <dt>GitHub Pages<br><span class="small">GitHub, Inc.</span></dt><dd>辞典を開いたとき：IP アドレス、閲覧したファイル、ブラウザの情報（辞典の配信・安全の確保のため）</dd>
        <dt>Google アナリティクス<br><span class="small">Google LLC</span></dt><dd>${paused ? '<strong>現在は一時停止中のため、送っていません。</strong>' : ''}辞典の画面を見たとき（停止していない場合）：2 の情報（利用状況の把握のため）。あわせて、解析のプログラム（Google タグ）を Google から読み込むときに、IP アドレス・ブラウザの情報が Google に送られます</dd>
        <dt>Google Fonts<br><span class="small">Google LLC</span></dt><dd>辞典を開いたとき：IP アドレス、ブラウザの情報（読みやすい文字で表示するため）</dd>
        <dt>Google フォーム<br><span class="small">Google LLC</span></dt><dd>誤りのお知らせフォームを開いた・送信したとき：5 の情報（誤りのお知らせの受付のため）</dd>
      </dl>
      <p>メーカーの公式ページや「シニアねこと、ゆっくり。」などへのリンクを開いたときは、そのサイトの方針にもとづいて情報が扱われます。</p>
    </section>

    <section class="panel"><h2>7. 広告・アフィリエイトについて</h2>
      <p>辞典には、広告やアフィリエイト（商品の紹介による報酬）はありません。メーカーや販売店からの制作依頼・報酬・商品提供も受けていません。</p>
    </section>

    <section class="panel"><h2>8. このページの見直し</h2>
      <p>使うサービスや設定が変わったときなどには、このページの内容を見直し、ここでお知らせします。</p>
      <p>制定日：${date ? esc(date) : '<span class="muted">（正式公開時に記載します）</span>'}</p>
      ${paused ? `<p>お知らせ：${esc(SITE_CONFIG.analyticsPausedSince)}から、アクセス解析を一時停止しています（2 を参照）。</p>` : ''}
      ${!paused && SITE_CONFIG.privacyRevisedDate ? `<p>改定日：${esc(SITE_CONFIG.privacyRevisedDate)}（アクセス解析の設定と、2・3・6 の説明を見直しました。2026年12月14日から見直しが終わるまで、アクセス解析を一時停止していました）</p>` : ''}
    </section>`;

  const box = ctx.el.querySelector('#analytics-optout .notice');
  box.addEventListener('click', (e) => {
    if (!e.target.closest('#ga-toggle') || analyticsState().paused) return;
    const next = !analyticsState().enabled;
    if (!setAnalyticsEnabled(next)) { toast('この端末では設定を保存できませんでした'); return; }
    box.innerHTML = switchHtml();
    box.querySelector('#ga-toggle').focus();
    toast(next ? 'アクセス解析を再開しました' : 'アクセス解析を停止しました');
  });
}
