import { OMD, OMF, OMA, OMMON, OMMN, OMMI, OMPL, OMS, omMkD } from './orgs';
import { onDocumentMap, orgDayKey } from './documents.mjs';

type DocumentRow = { d: string; o: string; [key: string]: any };
type Catalog = Record<string, { documentDays: string[] }>;

// Индекс пересобирается при слиянии месяца. Повторная отрисовка не разбирает даты всех документов.
export function indexDocuments(rows: DocumentRow[], catalog?: Catalog, loaded?: (month: string) => boolean) {
  const all = rows.filter(onDocumentMap);
  const byDay = new Map<string, DocumentRow[]>();
  for (const item of all) {
    const bucket = byDay.get(item.d);
    if (bucket) bucket.push(item);
    else byDay.set(item.d, [item]);
  }
  const days = new Set(byDay.keys());
  for (const [month, entry] of Object.entries(catalog || {})) {
    if (!loaded?.(month)) for (const day of entry.documentDays) days.add(day);
  }
  const dates = [...days].sort((a, b) => orgDayKey(a).localeCompare(orgDayKey(b)));
  function select(period: ReturnType<typeof documentPeriod>) {
    if (period.days.length === 1 && OMS.mode === 'day') return byDay.get(period.days[0]) || [];
    const selected = new Set([...byDay.keys()].filter((day) => period.ok(OMD(day))));
    return all.filter((item) => selected.has(item.d));
  }
  return { all, byDay, dates, select };
}

export function adjacentDay(dates: string[], date: Date, step: number) {
  const key = orgDayKey(OMF(date));
  const next = step > 0 ? dates.find((d) => orgDayKey(d) > key) : [...dates].reverse().find((d) => orgDayKey(d) < key);
  return next ? OMD(next) : null;
}

export const documentPeriod = (
  c0: Date,
): { ok: (d: Date) => boolean; label: string; need: string[]; days: string[]; mks: string[]; yrs: number[] } => {
  const mode = OMS.mode;
  const sortD = (a: string[]) => [...a].sort((x, y) => +OMD(x) - +OMD(y));
  const sortM = (a: string[]) =>
    [...a].sort((x, y) => (x.slice(3) + x.slice(0, 2)).localeCompare(y.slice(3) + y.slice(0, 2)));
  const days = sortD(OMS.ds.length ? OMS.ds : [OMF(c0)]);
  const mks = sortM(OMS.ms.length ? OMS.ms : [omMkD(c0)]);
  const yrs = [...(OMS.ys.length ? OMS.ys : [c0.getFullYear()])].sort((a, b) => a - b);
  if (mode === 'day')
    return {
      ok: (d) => days.includes(OMF(d)),
      label: [...new Set(days.map((k) => k.slice(3)))]
        .map(
          (mk) =>
            days
              .filter((k) => k.slice(3) === mk)
              .map((k) => +k.slice(0, 2))
              .join(', ') +
            ' ' +
            OMMN[+mk.slice(0, 2) - 1],
        )
        .join('; '),
      need: [...new Set(days.map((k) => k.slice(3)))],
      days,
      mks,
      yrs,
    };
  if (mode === 'week') {
    const ws = sortD(OMS.ws.length ? OMS.ws : [OMF(OMMON(c0))]);
    const rs = ws.map((w) => {
      const a = OMD(w);
      return [a, OMA(a, 6)] as [Date, Date];
    });
    const one = (a: Date, b: Date) =>
      a.getMonth() === b.getMonth()
        ? `${a.getDate()}–${b.getDate()} ${OMMN[b.getMonth()]}`
        : `${a.getDate()} ${OMMN[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${OMMN[b.getMonth()].slice(0, 3)}`;
    const adj = rs.every((r, i) => i === 0 || +r[0] - +rs[i - 1][0] === 7 * 864e5);
    return {
      ok: (d) => rs.some(([a, b]) => d >= a && d <= b),
      label:
        rs.length === 1
          ? one(rs[0][0], rs[0][1])
          : `${OMPL(rs.length, ['неделя', 'недели', 'недель'])}${adj ? ': ' + one(rs[0][0], rs[rs.length - 1][1]) : ''}`,
      need: [...new Set(rs.flatMap(([a, b]) => [omMkD(a), omMkD(b)]))],
      days,
      mks,
      yrs,
    };
  }
  if (mode === 'month')
    return {
      ok: (d) => mks.includes(omMkD(d)),
      label: [...new Set(mks.map((k) => k.slice(3)))]
        .map(
          (y) =>
            mks
              .filter((k) => k.slice(3) === y)
              .map((k, i) => (i ? OMMI[+k.slice(0, 2) - 1].toLowerCase() : OMMI[+k.slice(0, 2) - 1]))
              .join(', ') +
            ' ' +
            y,
        )
        .join('; '),
      need: mks,
      days,
      mks,
      yrs,
    };
  return {
    ok: (d) => yrs.includes(d.getFullYear()),
    label: yrs.length > 1 ? `${yrs.join(', ')} годы` : `${yrs[0]} год`,
    need: yrs.flatMap((y) => Array.from({ length: 12 }, (_, i) => `${String(i + 1).padStart(2, '0')}.${y}`)),
    days,
    mks,
    yrs,
  };
};
