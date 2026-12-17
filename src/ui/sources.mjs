// Общие правила для карточек, статических страниц, календарей и проверки данных.
function sourceUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}
export function isOfficialSource(value) {
  const host = sourceUrl(value)?.hostname.replace(/^www\./, '');
  return (
    !!host &&
    (host.endsWith('.gov.ru') || ['kremlin.ru', 'government.ru', 'cbr.ru', 'xn--b1aew.xn--p1ai'].includes(host))
  );
}
export function isOfficialActUrl(value) {
  const url = sourceUrl(value);
  if (!url) return false;
  const host = url.hostname.replace(/^www\./, '');
  return (
    (host === 'kremlin.ru' && /^\/acts\/bank\/\d+\/?$/.test(url.pathname)) ||
    (host === 'publication.pravo.gov.ru' && /^\/document\/\d+\/?$/.test(url.pathname))
  );
}
export function lawSearch(x) {
  const number = /№\s*(\d+-ФЗ)/.exec(x.law || '');
  return number ? 'http://kremlin.ru/acts/bank/search?query=' + encodeURIComponent('№ ' + number[1]) : '';
}

// Один и тот же адрес у карточки, ссылки и календарного события.
export const lawId = (x) => {
  if (x.lid) return String(x.lid);
  /* 17.11.2026: как в canvas — заголовок можно менять без смены адреса */ let h = 0x811c9dc5;
  for (const ch of `${x.d}|${x.law || ''}|${x.title || ''}`) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};
