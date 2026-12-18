import { esc, valueHtml, kcalLine, fmtKcal, BASES, KIDNEY_TEXT, TYPE_LABELS, fmtG } from '../format.js';
import { icons } from '../icons.js';
import { loadDetail } from '../data.js';
import { chipsHtml, toggleButtons } from '../ui.js';
import { AGE_LABELS, TEXTURE_LABELS, INGREDIENT_LABELS, FORM_LABELS, RX_PURPOSE_LABELS, TAG_LABELS, NOTE_STATUSES } from '../filters.js';
import { reportUrl } from '../site-config.js';

const STATUS_NOTE = {
  current: 'メーカーの現行商品一覧への掲載を確認したものです。店舗の在庫や今後の販売継続を保証するものではありません',
  ending: 'メーカーが終売予定と発表しています。販売店に在庫が残っていることがありますが、販売中かどうかは確認していません',
  official_page: 'メーカー公式の商品ページはありますが、現行商品一覧への掲載と販売継続は確認できていません',
  shop: '公式通販などに載っていることを確認したものです。在庫や今後の販売継続を保証するものではありません',
  wait: '入荷の時期は、公式通販や販売店でご確認ください',
  site: '公式サイトやカタログへの掲載を確認したものです。在庫や今後の販売継続を保証するものではありません',
  vet: 'メーカーが動物病院専用と表示している商品です。取り扱いは動物病院でご確認ください',
  retail: '確認した時点のものです。在庫や今後の販売継続を保証するものではありません',
  listed: '購入の前に、販売店で在庫をご確認ください',
  nocont: '購入の前に、販売店やメーカーでご確認ください',
  dist_only: 'メーカーの現行商品一覧では確認できず、販売店などの流通情報だけがあります',
  unverified: '現在販売されているかは確認できていません',
  dist_ended: '販売店で販売終了と表示されていますが、メーカーの終売発表は確認できていません（メーカーの終売とは区別した参考品）',
  discontinued: 'メーカーの発表に基づく終売です（参考品）',
};

const shown = (v) => (!v || /^(未確認|－|-|—)$/.test(v.trim()) ? '情報なし' : v);

const link = (url, label) => (url ? url.split(/\s*;\s*/).filter((u) => /^https?:\/\//.test(u))
  .map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label || u.replace(/^https?:\/\//, '').slice(0, 48))}</a>`).join('<br>') : '');

const isShop = (u) => /^https?:\/\/[^/]*(amazon\.co\.jp|rakuten\.co\.jp)\//.test(u || '');
const saleWhen = (det) => (det.saleDate ? esc(det.saleDate) : `<span class="val-note">個別の記録なし（商品情報は ${esc(det.checked)} に確認）</span>`);
function limitHtml(it, det) {
  const rows = ['phos', 'sodium'].filter((k) => ['min', 'unk'].includes((it.n[k].af || {}).t)).flatMap((k) => {
    const label = k === 'phos' ? 'リン' : 'ナトリウム';
    const kind = it.n[k].af.t === 'min' ? '保証下限（この値以上）' : '値の種類が不明';
    const src = det.nutrients.filter((r) => r.n === label && r.adopt === '採用' && r.basis === '製品重量').slice(0, 1);
    return src.map((r) => `<li>${label}：メーカー・販売元の表示「${esc(r.raw || `${r.v}${r.u}`)}」・${kind}${r.src ? `　${link(r.src, '出典')}` : ''}</li>`);
  });
  if (!rows.length) return '';
  const min = ['phos', 'sodium'].some((k) => (it.n[k].af || {}).t === 'min');
  return `<div class="notice"><ul>${rows.join('')}</ul><p>${min ? '保証下限は、実際の量がこれより多いことがあります。値が小さくても少ないとはいえません。' : ''}低い順の並べ替えや範囲の絞り込みでは、標準値・分析値と分けて表示しています。</p></div>`;
}

export async function renderDetail(ctx, id) {
  const { byId, meta } = ctx.data;
  const it = byId.get(id);
  if (!it) {
    ctx.el.innerHTML = `<p class="crumbs"><a href="#/">ホーム</a></p><h1 class="page-title">商品が見つかりません</h1>
      <p>商品ID「${esc(id)}」は掲載されていないか、IDが変更された可能性があります。</p><p><a href="#/list">全フード一覧へ</a></p>`;
    return;
  }
  ctx.el.innerHTML = '<p class="loading">読み込み中…</p>';
  let det;
  try {
    det = await loadDetail(it);
  } catch (e) {
    ctx.el.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
    return;
  }
  if (!ctx.isCurrent()) return;
  document.title = `${it.nm}｜シニアねこのフード辞典`;

  const edNote = (key) => ((det.edited || []).includes(key) ? '<span class="val-note">（編集部がメーカー公式資料で確認した内容）</span>' : '');
  const isRx = it.cats.includes('rx');
  const rxp = (it.rxp || []).map((x) => RX_PURPOSE_LABELS[x]).filter(Boolean).join('・');
  const mo = it.n.moisture && it.n.moisture.af;
  const moText = mo && typeof mo.v === 'number' ? `${mo.v}%（${TYPE_LABELS[mo.t] || '種類不明'}）` : '';
  const dmVals = meta.nutrients.map((n) => it.n[n.key].dm).filter((v) => v && typeof v.v === 'number');
  const dmNotes = [];
  if (dmVals.some((v) => v.m)) dmNotes.push('「公表」はメーカーが公表している乾物値です。');
  if (dmVals.some((v) => !v.m && !v.r)) dmNotes.push(`乾物換算は、水分 ${moText} から計算しています（成分値 × 100 ÷（100 − 水分））。`);
  const kOfficial = meta.nutrients.some((n) => it.n[n.key].k && it.n[n.key].k.o);
  if (dmVals.some((v) => v.r)) dmNotes.push(`<strong>乾物換算の「参考」</strong>は、水分 ${moText} から計算した<strong>参考値</strong>です。保証値は上限・下限を示す値で実際の水分とは異なる場合があるため、公表値や標準値・分析値から計算した乾物換算値とは同列に比較できません。`);
  const rows = meta.nutrients.map((n) => {
    const v = it.n[n.key];
    return `<tr><th scope="row" class="sticky-col">${esc(n.label)}</th>
      <td class="num">${valueHtml(v.af, 'af', n.unit)}</td><td class="num">${valueHtml(v.k, 'k', n.unit)}${typeof v.k.v === 'number' ? `<span class="val-note k-unit"> ${n.unit}</span>` : ''}</td><td class="num">${valueHtml(v.dm, 'dm', n.unit)}</td></tr>`;
  }).join('');

  const kc = it.kc;
  const energyRows = det.energy.map((e) => `<tr><td>${esc(e.raw)}</td><td>${esc(e.kind)}</td><td class="num">${e.k100 != null ? fmtKcal(e.k100) : '—'}</td>
    <td>${esc(e.adopt === '採用' ? '採用' : e.adopt || '—')}</td><td>${e.src ? link(e.src, '出典') : e.internal ? '編集部調査資料' : ''}</td><td>${esc(e.date)}</td></tr>`).join('');

  const nutRows = det.nutrients.map((r) => `<tr><td>${esc(r.n)}</td><td>${esc(r.raw || (r.v != null ? r.v + r.u : '—'))}</td><td>${esc(r.basis || '—')}</td>
    <td>${esc(r.type || '—')}</td><td>${esc(r.state)}</td><td>${esc(r.adopt || '—')}</td><td>${r.src ? link(r.src, '出典') : r.internal ? '編集部調査資料' : ''}</td><td>${esc(r.date)}</td></tr>`).join('');

  const packs = det.packages.map((p) => `<li>${esc(p.label || (p.g ? fmtG(p.g) : ''))}<span class="val-note">（${esc(p.level)}${p.rec ? '・' + esc(p.rec) : ''}）</span></li>`).join('');

  const ages = it.age.filter((a) => a !== 'unknown').map((a) => AGE_LABELS[a]).join('・');
  const issues = '';

  ctx.el.innerHTML = `
    <p class="crumbs"><a href="#/">ホーム</a> › <a href="#/list">全フード一覧</a> › 商品の詳細</p>
    <section class="detail-head">
      <div class="maker">${esc(it.mk)}${it.br && it.br !== it.mk ? ' ／ ' + esc(it.br) : ''}</div>
      <h1>${esc(it.nm)}</h1>
      ${chipsHtml(it, meta)}
      ${isRx ? `<div class="notice notice--warn"><p>療法食です${rxp ? `（用途：<strong>${esc(rxp)}</strong>）` : ''}。獣医師の診断と指導のもとで与えるフードです。</p></div>` : ''}
      ${NOTE_STATUSES.has(it.st) ? `<div class="notice${['vet', 'wait'].includes(it.st) ? '' : ' notice--warn'}"><p>販売状況：<strong>${esc(det.sale)}</strong></p></div>` : ''}
      ${it.cats.includes('quasi') ? '<p class="small muted">「準療法食」は、メーカーの腎臓への配慮の表示に基づくこの辞典独自の分類です。療法食ではなく、腎臓病の猫に適しているかどうかを示すものでもありません。</p>' : ''}
      ${it.sp ? '<p class="small muted">メーカーが「サプリメント」と表示している商品です。主食・おやつとは目的が異なります。与え方はメーカーの表示をご確認ください。</p>' : ''}
      ${det.note ? `<div class="notice"><p>${esc(det.note)}</p></div>` : ''}
      <div class="detail-actions">${toggleButtons(it)}${det.url ? `<a class="btn btn--ghost btn--small" href="${esc(det.url.split(/\s*;\s*/)[0])}" target="_blank" rel="noopener noreferrer">${isShop(det.url) ? '販売ページ' : 'メーカー公式ページ'}</a>` : ''}</div>
    </section>

    ${det.photos && det.photos.length ? `<section class="panel"><h2>商品写真</h2>${det.photos.map((p) => `<figure><img class="photo" src="${esc(p.file)}" alt="${esc(it.nm)}の写真"><figcaption class="small muted">${esc(p.credit)}（利用許諾確認日 ${esc(p.ok)}）</figcaption></figure>`).join('')}</section>` : ''}

    <section class="panel" aria-labelledby="h-basic">
      <h2 id="h-basic">基本情報</h2>
      <dl class="kv">
        ${det.roles ? det.roles.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') : `<dt>メーカー</dt><dd>${esc(det.makerRaw)}</dd>`}
        <dt>ブランド</dt><dd>${esc(it.br || '—')}</dd>
        <dt>味</dt><dd>${esc(shown(it.fl))}${it.ing.length ? `<span class="val-note">（${it.ing.map((x) => INGREDIENT_LABELS[x]).join('・')}）</span>` : ''}</dd>
        <dt>形状</dt><dd>${esc(shown(det.formRaw))}<span class="val-note">（${esc(FORM_LABELS[it.fm])}）</span></dd>
        <dt>食感</dt><dd>${esc(shown(det.textureRaw))}${it.tx.length ? `<span class="val-note">（辞典の分類：${it.tx.map((t) => TEXTURE_LABELS[t]).join('・')}）</span>` : ''}</dd>
        <dt>用途区分<br><span class="small">（メーカー表示）</span></dt><dd>${esc(shown(det.useRaw))}${edNote('用途区分')}${it.uc ? `<span class="val-note">（${it.ud ? '公式での確認前の表示を含みます' : '用途情報なし'}）</span>` : ''}${it.cf ? '<br><span class="val-note">メーカーの表記です。国内の「総合栄養食」の表示とは別の表記ですが、毎日の主要な食事として表示されているため、この辞典では総合栄養食の一覧・検索に含めています。</span>' : ''}${det.useNote ? `<br><span class="val-note">${esc(det.useNote)}</span>` : ''}</dd>
        ${(it.stg || []).length ? `<dt>目的・特徴</dt><dd>${it.stg.map((x) => esc(TAG_LABELS[x])).join('・')}<span class="val-note">（探しやすさのための辞典の分類）</span></dd>` : ''}
        <dt>対象年齢</dt><dd>${esc(shown(det.ageRaw))}${ages ? `<span class="val-note">（${esc(ages)}）</span>` : ''}</dd>
        ${isRx ? `<dt>療法食の用途</dt><dd>${esc(rxp || '情報なし')}<span class="val-note">（メーカー表示に基づく辞典の分類）</span></dd>` : ''}
        <dt>腎臓に関する<br>メーカー表示</dt><dd>${esc(shown(det.kidneyRaw))}${edNote('腎臓関連表示')}<br><span class="val-note">辞典での区分：${esc(det.kdText || KIDNEY_TEXT[it.kd])}${isRx && !it.cats.includes('kidney') && it.kd === 'yes' ? `。腎臓用療法食には分類していません（主な用途：${esc(rxp || '確認中')}）` : ''}</span></dd>
        <dt>内容量・規格</dt><dd>${packs ? `<ul style="margin:0;padding-left:1.2em">${packs}</ul>` : '情報なし'}</dd>
        <dt>原産国</dt><dd>${esc(shown(det.origin))}</dd>
        <dt>販売状況</dt><dd>${esc(shown(det.sale))}${STATUS_NOTE[it.st] ? `<br><span class="val-note">${STATUS_NOTE[it.st]}</span>` : ''}</dd>
        <dt>販売状況の確認日</dt><dd>${saleWhen(det)}</dd>
        ${det.revision ? `<dt>改訂・発売</dt><dd>${esc(det.revision)}</dd>` : ''}
        <dt>成分・カロリーの確認日</dt><dd>${det.nutDate ? esc(det.nutDate) : '<span class="val-note">比較に使っている値はありません</span>'}</dd>
        <dt>商品情報の確認日</dt><dd>${esc(det.checked)}${det.rechecked ? `<span class="val-note">（${det.rechecked.map((r) => `${esc(r.fields.join('・'))}は ${esc(r.date)}`).join('、')} に再確認）</span>` : ''}</dd>
        <dt>商品ID</dt><dd><span class="small">${esc(it.id)}（改訂版 ${esc(it.r)}）</span></dd>
      </dl>
    </section>

    <section class="panel" aria-labelledby="h-kcal">
      <h2 id="h-kcal">カロリー</h2>
      <p>${kcalLine(it)}${it.fm === 'wet' && typeof kc.v === 'number' ? `<br><span class="val-note">100gあたり ${kc.a ? '約' : ''}${fmtKcal(kc.v)}kcal</span>` : ''}</p>
      ${typeof kc.v === 'number' && kc.k ? `<p class="small muted">カロリーの表示区分：${esc(kc.k)}${kc.a ? '（概算・目安の値を含みます）' : ''}</p>` : ''}
      ${det.energy.length ? `<details class="more-info"><summary>カロリーの原表示と出典</summary><div class="scroll-x"><table class="data">
        <thead><tr><th>原表示</th><th>表示区分</th><th class="num">kcal/100g</th><th>採用</th><th>出典</th><th>確認日</th></tr></thead><tbody>${energyRows}</tbody></table></div></details>` : ''}
    </section>

    <section class="panel" aria-labelledby="h-nut">
      <h2 id="h-nut">主な成分</h2>
      <div class="scroll-x"><table class="data">
        <thead><tr><th class="sticky-col">成分</th><th class="num">製品重量<br><span class="small">%</span></th><th class="num">100kcal<br><span class="small">あたり</span></th><th class="num">乾物換算<br><span class="small">%</span></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <p class="small muted">≥は保証下限（この値以上）、≤は保証上限（この値以下）、記号なしは標準値・分析値です。100kcalあたりのリン・ナトリウム・カルシウム・マグネシウム・カリウムはmg、それ以外はgです。「目安」は概算のカロリーを使った換算です。換算方法は<a href="#/about">表示の見方</a>をご覧ください。</p>
      ${limitHtml(it, det)}
      ${kOfficial ? '<p class="small muted">100kcalあたりの「公式」は、メーカーが100kcalあたりで公表している値です。それ以外の100kcalあたりの値は、製品重量あたりの値とカロリーから計算した換算値です。</p>' : ''}
      ${dmNotes.length ? `<p class="small muted">${dmNotes.join('')}</p>` : ''}
      <p class="small muted">表の値は、編集部が公式資料で確認できた値（製品重量あたりの採用値）です。メーカーの腎臓配慮の表示とは別に確認しています。</p>
      ${det.nutrients.length ? `<details class="more-info"><summary>確認できた成分情報をすべて見る（${det.nutrients.length}件）</summary><div class="scroll-x"><table class="data">
        <thead><tr><th>成分</th><th>原表示</th><th>重量基準</th><th>値の種類</th><th>確認状態</th><th>採用</th><th>出典</th><th>確認日</th></tr></thead><tbody>${nutRows}</tbody></table></div></details>` : ''}
    </section>

    <section class="panel" aria-labelledby="h-src">
      <h2 id="h-src">出典</h2>
      <dl class="kv">
        <dt>${isShop(det.url) ? '販売ページ' : 'メーカー公式'}</dt><dd>${link(det.url) || '—'}</dd>
        ${det.saleSrc ? `<dt>販売状況の資料</dt><dd>${link(det.saleSrc)}</dd>` : ''}
        ${det.url2 ? `<dt>補助資料</dt><dd>${link(det.url2)}</dd>` : ''}
      </dl>
      <p class="small muted">商品情報は確認日時点のものです。最新の情報・現物の表示はメーカー公式ページや商品のパッケージでご確認ください。</p>
      ${reportUrl(it) ? `<p class="small"><a href="${esc(reportUrl(it))}" target="_blank" rel="noopener">この商品の情報の誤り・変更を知らせる</a>（お名前やメールアドレスの入力は不要です）</p>` : ''}
    </section>
    ${issues}
    <p><a href="#/list">${icons.list} 全フード一覧へ戻る</a></p>`;
}

export { TYPE_LABELS, BASES };
