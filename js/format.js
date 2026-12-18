
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const BASES = {
  af: { label: '製品重量あたり', short: '製品重量', unit: () => '%' },
  k: { label: '100kcalあたり', short: '100kcalあたり', unit: (u) => `${u}/100kcal` },
  dm: { label: '乾物換算', short: '乾物換算', unit: () => '%' },
};

export const TYPE_LABELS = {
  min: '保証下限（この値以上）', max: '保証上限（この値以下）', typ: '標準値', ana: '分析値', unk: '値の種類が不明',
};

export const VALUE_KINDS = { typ: '標準値', ana: '分析値', min: '保証下限', max: '保証上限', unk: '種類不明' };

export const MISSING = {
  nd: { text: '公表値なし', title: 'メーカーの公表資料を確認しましたが、数値が掲載されていません（0ではありません）' },
  uv: { text: '情報なし', title: 'この項目の情報が見つかっていません（0ではありません）' },
  ref: { text: '参考値のみ', title: '流通サイトなどの参考値のみで、公式の根拠を確認できていないため比較に使いません' },
  multi: { text: '要確認', title: '複数の値があり、どれを採用するか確認中です' },
  nc: { text: '換算不可', title: '換算に必要な値（カロリー・水分など）が確認できないため換算していません' },
  na: { text: '—', title: '該当しません' },
  hold: { text: '確認中', title: '現行の処方・表示の数値を確認中のため、表示していません（0ではありません）' },
  cond: { text: '別条件の値のみ', title: '乾物・水分10%換算など、ほかの商品と条件が違う値だけが公表されているため、比較表には入れていません（0ではありません）。内容は商品ページに記載しています' },
  raw: { text: '原表示のみ', title: 'メーカーの表示は1本あたりなどの値だけで、100gあたりに換算できません（0ではありません）。原表示は商品ページに記載しています' },
};

export const DM_REF_TITLE = {
  max: '水分の保証値（最大）から計算した参考値です。公表値・標準値から計算した乾物換算値とは同列に比較できません',
  min: '水分の保証値（最小）から計算した参考値です。公表値・標準値から計算した乾物換算値とは同列に比較できません',
  unk: '種類が不明な水分値から計算した参考値です。公表値・標準値から計算した乾物換算値とは同列に比較できません',
};

export function missingHtml(code) {
  const m = MISSING[code] || MISSING.uv;
  return `<span class="v-missing" title="${esc(m.title)}">${esc(m.text)}</span>`;
}

export function fmtNumber(v, basis, unit) {
  if (unit === 'kcal') return Number(v.toFixed(1)).toLocaleString('ja-JP');
  if (basis === 'k') {
    if (unit === 'mg') return Math.round(v).toLocaleString('ja-JP');
    return v.toFixed(1);
  }
  if (basis === 'dm') return v < 1 ? v.toFixed(2) : v.toFixed(1);
  return String(Number(v.toFixed(3)));
}

export function valueHtml(val, basis, unit, { withUnit = false } = {}) {
  if (!val) return missingHtml('uv');
  if (typeof val.v !== 'number') return missingHtml(val.s);
  const mark = val.t === 'min' ? '≥' : val.t === 'max' ? '≤' : '';
  const markTitle = val.t === 'min' ? '保証下限（この値以上）' : val.t === 'max' ? '保証上限（この値以下）' : '';
  let html = `<span class="v-wrap"><span class="v${val.r ? ' v--ref' : ''}">`;
  if (mark) html += `<span class="v-mark" title="${markTitle}">${mark}</span>`;
  html += fmtNumber(val.v, basis, unit);
  if (withUnit) html += ' ' + BASES[basis].unit(unit);
  html += '</span>';
  if (val.a) html += `<span class="v-tag" title="概算のカロリーを使った目安です">目安</span>`;
  if (val.r) html += `<span class="v-tag v-tag--ref" title="${esc(DM_REF_TITLE[val.r] || DM_REF_TITLE.max)}">参考</span>`;
  if (val.m) html += `<span class="v-tag" title="メーカーが公表している乾物値です">公表</span>`;
  if (val.o) html += `<span class="v-tag" title="メーカーが100kcalあたりで公表している値です（製品重量の値から計算した換算値ではありません）">公式</span>`;
  if (VALUE_KINDS[val.t]) html += `<span class="v-kind">${VALUE_KINDS[val.t]}</span>`;
  return html + '</span>';
}

export function valueText(val, basis, unit) {
  if (!val || typeof val.v !== 'number') return null;
  const n = fmtNumber(val.v, basis, unit) + BASES[basis].unit(unit);
  const suffix = val.t === 'min' ? '以上' : val.t === 'max' ? '以下' : '';
  const kind = VALUE_KINDS[val.t] || '';
  return { n: n + suffix, kind, approx: !!val.a, official: !!val.o };
}

export function phosLine(it) {
  const p = it.n.phos;
  const a = valueText(p.af, 'af', 'mg');
  const ko = valueText(p.k, 'k', 'mg');
  if (!a && ko && ko.official) return `<span class="v">${esc(ko.n)}</span><span class="val-note">（メーカー公表の100kcalあたりの値${ko.kind ? '・' + esc(ko.kind) : ''}）</span>`;
  if (!a) return missingHtml(p.af.s);
  let html = `<span class="v">${esc(a.n)}</span>`;
  if (a.kind) html += `<span class="val-note">（${esc(a.kind)}）</span>`;
  const k = valueText(p.k, 'k', 'mg');
  if (k) html += `<span class="val-note"> ／ ${k.approx ? '約' : ''}${esc(k.n)}</span>`;
  return html;
}

export function kcalLine(it) {
  const kc = it.kc;
  if (!kc || typeof kc.v !== 'number') return missingHtml(kc ? kc.s : 'uv');
  const about = kc.a ? '約' : '';
  if (it.fm === 'wet' && it.pp && it.pp.length) {
    return it.pp.map((p) => `1${esc(it.pu)}（${fmtG(p.g)}）あたり ${about}${fmtKcal(p.kcal)}kcal`).join('<br>');
  }
  return `100gあたり ${about}${fmtKcal(kc.v)}kcal`;
}

export function fmtKcal(v) { return Number(v.toFixed(1)).toLocaleString('ja-JP'); }
export function fmtG(g) { return g >= 1000 ? `${Number((g / 1000).toFixed(2))}kg` : `${Number(g.toFixed(1))}g`; }

export function packLine(it) {
  const wt = it.wt || { s: [], o: [] };
  const grams = wt.s && wt.s.length ? wt.s : wt.o || [];
  const labels = (it.pk || []).filter(Boolean);
  if (!grams.length) {
    if (!labels.length) return '<span class="muted">情報なし</span>';
    const shown = labels.slice(0, 2).map(esc).join('、');
    return labels.length > 2 ? `${shown} ほか` : shown;
  }
  const gTexts = grams.map(fmtG);
  const single = wt.s && wt.s.length;
  let html = `<span class="v">${single && it.fm === 'wet' && it.pu ? `1${esc(it.pu)} ` : ''}${gTexts.join('・')}</span>`;
  const plain = new Set(gTexts.map((g) => g.replace(/\s/g, '')));
  const extra = labels.filter((l) => !plain.has(l.replace(/\s/g, '').replace('㎏', 'kg')) && !/^1\D{0,2}$/.test(l));
  if (extra.length) html += `<span class="val-note">（${esc(extra[0])}${extra.length > 1 ? ' ほか' : ''}）</span>`;
  return html;
}

export function phosFigure(it) {
  const p = it.n.phos;
  const a = valueText(p.af, 'af', 'mg');
  const ko = valueText(p.k, 'k', 'mg');
  if (!a && ko && ko.official) return { main: `<span class="v">${esc(ko.n)}</span>`, sub: `メーカー公表の100kcalあたりの値${ko.kind ? '（' + esc(ko.kind) + '）' : ''}` };
  if (!a) return { main: missingHtml(p.af.s), sub: '製品重量あたり' };
  const k = valueText(p.k, 'k', 'mg');
  const sub = [a.kind, k ? `${k.approx ? '約' : ''}${k.n}` : ''].filter(Boolean).map(esc).join(' ／ ');
  return { main: `<span class="v">${esc(a.n)}</span>`, sub: sub || '製品重量あたり' };
}

export function kcalFigure(it) {
  const kc = it.kc;
  if (!kc || typeof kc.v !== 'number') return { main: missingHtml(kc ? kc.s : 'uv'), sub: '' };
  const about = kc.a ? '約' : '';
  if (it.fm === 'wet' && it.pp && it.pp.length) {
    const p = it.pp[0];
    const more = it.pp.length > 1 ? ` ほか` : '';
    return { main: `<span class="v">${about}${fmtKcal(p.kcal)}kcal</span>`, sub: `1${esc(it.pu)}（${fmtG(p.g)}）あたり${more}` };
  }
  return { main: `<span class="v">${about}${fmtKcal(kc.v)}kcal</span>`, sub: '100gあたり' };
}

export const KIDNEY_TEXT = {
  yes: 'メーカーの腎臓配慮の表示あり',
  min: 'メーカーのリン等の調整の表示あり',
  chk: 'メーカー表示を確認中',
  no: '腎臓配慮の表示なし・情報なし',
};
