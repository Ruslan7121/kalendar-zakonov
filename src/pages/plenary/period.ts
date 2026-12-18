import { pd } from '../../ui/misc';

export type AgendaDay = { d: string; a?: string[][] };
export function mergedAgenda(calendar: AgendaDay[], hot: AgendaDay[]) {
  if (!hot.length) return calendar;
  const seen = new Set(calendar.map((p) => p.d));
  return calendar.concat(hot.filter((p) => !seen.has(p.d)));
}

export function agendaPeriod(
  calendar: AgendaDay[],
  hot: AgendaDay[],
  all: boolean,
  unit: string,
  start: Date,
  end: Date,
  weekly: (d: Date) => boolean,
  days: string[],
  months: string[],
  years: number[],
) {
  const merged = mergedAgenda(calendar, hot);
  if (all) return merged;
  return merged.filter(({ d }) => {
    const date = pd(d);
    if (date < start || date > end) return false;
    switch (unit) {
      case 'w':
        return weekly(date);
      case 'd':
        return days.includes(d);
      case 'm':
        return months.includes(d.slice(3));
      case 'y':
        return years.includes(+d.slice(6));
      default:
        return true;
    }
  });
}

export function sortFilterGroup(counts: Record<string, number>) {
  return { counts, values: Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, 'ru')) };
}
