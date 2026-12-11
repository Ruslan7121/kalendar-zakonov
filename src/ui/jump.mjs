// Куда ведёт «»» и какой день нерабочий. Без сети: только список дней с данными и статичные праздники ст. 112 ТК
// (те же даты, что HOLIDAYS в pipeline/merge/cal_merge.py и pipeline/check/gap_check.py). Переносы выходных не входят.

const key = (s) => s.slice(6) + s.slice(3, 5) + s.slice(0, 2);

/** Сегодня, если в этот день есть данные. Иначе последний день не позже сегодня. */
export function targetDay(today, days) {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(today || '')) return '';
  const list = (days || []).filter((d) => /^\d{2}\.\d{2}\.\d{4}$/.test(d));
  if (list.includes(today)) return today;
  const t = key(today);
  let best = '';
  for (const d of list) if (key(d) <= t && (!best || key(d) > key(best))) best = d;
  return best;
}

const HOLIDAY_MD = new Set([
  '01.01',
  '02.01',
  '03.01',
  '04.01',
  '05.01',
  '06.01',
  '07.01',
  '08.01',
  '23.02',
  '08.03',
  '01.05',
  '09.05',
  '12.06',
  '04.11',
]);

/** Суббота, воскресенье или праздник ст. 112. date — локальная Date. */
export function isOffDay(date) {
  const wd = date.getDay();
  if (wd === 0 || wd === 6) return true;
  const md = `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
  return HOLIDAY_MD.has(md);
}
