import { pd } from '../../ui/misc';

export type AgendaDay = { d: string; a?: string[][] };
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
  const seen = new Set(calendar.map((p) => p.d));
  const merged = hot.length ? calendar.concat(hot.filter((p) => !seen.has(p.d))) : calendar;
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
