import type { NItem } from '../../ui/orgs';
import { isOfficialSource } from '../../ui/sources.mjs';

// Only equivalent URL spellings: preserve path case, parameters and fragments.
export function normU(u: string): string {
  const match = (u || '').match(/^https?:\/\/([^/?#]+)([^?#]*)(.*)$/i);
  if (!match) return u || '';
  const [, host, path, suffix] = match;
  return host.toLowerCase().replace(/^www\./, '') + path.replace(/\/+$/, '') + suffix;
}

export function calendarUrlIndex() {
  let key = '';
  let urls = new Set<string>();
  return {
    read(org: readonly { u?: string }[], meetings: readonly unknown[]) {
      const next = org.length + ':' + meetings.length;
      if (next === key) return urls;
      const found = new Set<string>();
      for (const row of org) if (row?.u) found.add(normU(row.u));
      for (const row of meetings)
        if (Array.isArray(row))
          for (const value of row) if (typeof value === 'string' && /^https?:\/\//.test(value)) found.add(normU(value));
      key = next;
      urls = found;
      return urls;
    },
    clear() {
      key = '';
      urls = new Set();
    },
  };
}

export type LiveNewsItem = { u: string; t: string; o: string; d: string; tm?: string; x?: string; b?: string[] };

export function createLiveNewsIndex() {
  let previous: readonly LiveNewsItem[] | undefined;
  let days = new Map<string, LiveNewsItem[]>();
  let bodies = new Map<string, string[]>();
  return (items: readonly LiveNewsItem[]) => {
    if (items !== previous) {
      days = new Map();
      bodies = new Map();
      for (const item of items) {
        if (!days.has(item.d)) days.set(item.d, []);
        days.get(item.d)!.push(item);
        if (item.u && item.b?.length) bodies.set(normU(item.u), item.b);
      }
      previous = items;
    }
    return { days, bodies };
  };
}

export function mergeDayNews(
  day: string,
  published: NItem[],
  index: ReturnType<ReturnType<typeof createLiveNewsIndex>>,
  pending: ReadonlySet<string>,
  calendar: ReadonlySet<string>,
): NItem[] {
  const seen = new Set(published.map((row) => normU(row.u)).filter(Boolean));
  const fresh = new Set(Array.from(pending, normU));
  const live: NItem[] = [];
  for (const item of [...(index.days.get(day) || [])].sort((a, b) => (b.tm || '').localeCompare(a.tm || ''))) {
    const url = normU(item.u);
    if (seen.has(url) || calendar.has(url) || fresh.has(url) || !isOfficialSource(item.u)) continue;
    seen.add(url);
    live.push({
      o: item.o,
      sec: '',
      tag: null,
      text: item.t,
      sub: item.x || '',
      u: item.u,
      tm: item.tm || '',
      live: true,
      b: index.bodies.get(url),
      d: item.d,
    });
  }
  return [
    ...live,
    ...published.map((row) => {
      const b = index.bodies.get(normU(row.u));
      return b ? { ...row, b, d: day } : row;
    }),
  ];
}
