export const SITE_CONFIG = {
  reportFormUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSf82Rsh1AZ71G82MEIJCNyh8wT6SH_peZG3kiwdfopaTRUjzg/viewform',
  reportFormProductField: 'entry.1850371040',
  privacyUrl: '#/privacy',
  privacyEffectiveDate: '2026年12月14日',
  analyticsId: 'G-PJH099QJLL',
  analyticsHost: 'mii-works-dev.github.io',
  analyticsBasePath: '/food-dictionary/',
  analyticsUtm: {
    utm_source: ['senior-neko-yukkuri', 'instagram', 'x', 'line', 'bluesky', 'threads'],
    utm_medium: ['referral', 'social'],
    utm_campaign: ['food-dictionary'],
  },
  analyticsReferrerHosts: ['senior-neko-yukkuri.netlify.app'],
  analyticsPausedSince: '',
  privacyRevisedDate: '2026年12月14日',
};

export function reportProductText(item) {
  return `${item.nm}（${item.mk}）［商品ID：${item.id}］`;
}

export function reportUrl(item) {
  const c = SITE_CONFIG;
  if (!c.reportFormUrl) return '';
  if (!item || !c.reportFormProductField) return c.reportFormUrl;
  const sep = c.reportFormUrl.includes('?') ? '&' : '?';
  return `${c.reportFormUrl}${sep}usp=pp_url&${encodeURIComponent(c.reportFormProductField)}=${encodeURIComponent(reportProductText(item))}`;
}
