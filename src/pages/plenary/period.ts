import { billNo, pd } from '../../ui/misc';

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

// The filter panel needs unique bill numbers and tags, not hundreds of rendered tiles.
// A bill without a vote counts only on a day present in the voting archive.
export function archiveFilterSummary(
  agenda: AgendaDay[],
  days: string[],
  tags: Record<string, string[][]>,
  hasVote: (number: string, day: string) => boolean,
) {
  const knownDays = new Set(days);
  const seen = new Set<string>();
  const counts: Record<string, number>[] = Array.from({ length: 3 }, () => Object.create(null));
  for (const { d, a } of agenda) {
    for (const [number] of a || []) {
      if (!billNo(number) || seen.has(number) || (!knownDays.has(d) && !hasVote(number, d))) continue;
      seen.add(number);
      counts.forEach((group, i) => {
        for (const tag of tags[number]?.[i] || []) group[tag] = (group[tag] || 0) + 1;
      });
    }
  }
  return { total: seen.size, groups: counts.map(sortFilterGroup) };
}

export function sortFilterGroup(counts: Record<string, number>) {
  return { counts, values: Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, 'ru')) };
}
