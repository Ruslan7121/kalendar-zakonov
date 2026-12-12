// Один план для предварительной загрузки в HTML и запуска приложения.
export function initialMonths(
  M: { DAYS: readonly string[]; file: Record<string, string> },
  loc: { search: string; hash: string },
  now = new Date(),
): string[] {
  const q = new URLSearchParams(loc.search);
  try {
    new URLSearchParams((loc.hash || '').replace(/^#/, '')).forEach((v, k) => {
      if (!q.has(k)) q.set(k, v);
    });
  } catch (e) {
    /* как в canvas */
  }
  /* 16.11.2026: без ссылки сайт открывается на «Вступают в силу» (данные — в core), месяцы календаря грузятся уже после первой отрисовки.
     До отрисовки месяц нужен только ссылкам в календарь: ?d=, поиск/фильтры (q, w, t, c, org), ?tab=c|d|i, startapp Telegram d…_v… / itogi / news. */
  const sp = q.get('tgWebAppStartParam') || '';
  const spm = sp.match(/^d(\d{2})(\d{2})(\d{4})_v\d+$/);
  const d = q.get('d') || (spm ? `${spm[1]}.${spm[2]}.${spm[3]}` : null);
  const ms: string[] = [];
  const ym = /^(\d{4})-(\d{2})$/.exec(q.get('ym') || '');
  const hasFilters = ['q', 'w', 't', 'c', 'org'].some((k) => q.has(k));
  const cal =
    !!d || !!ym || hasFilters || ['c', 'd', 'i'].includes(q.get('tab') || '') || sp === 'itogi' || sp === 'news';
  if (!cal) return [];
  if (d && M.DAYS.includes(d)) ms.push(d.slice(3));
  if (ym && +ym[2] >= 1 && +ym[2] <= 12) ms.push(`${ym[2]}.${ym[1]}`);
  if (M.DAYS.length) ms.push(M.DAYS[M.DAYS.length - 1].slice(3));
  ms.push(`${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`);
  const months = [...new Set(ms)].filter((k) => M.file[k]);
  const lite = (q.get('tab') === 'i' || sp === 'itogi') && !['c', 'd'].includes(q.get('tab') || '') && !hasFilters;
  return months.map((k) => (lite && M.file['v:' + k] ? 'v:' + k : k));
}
