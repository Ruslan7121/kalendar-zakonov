type Dated = { d: string; title: string };

// Keep the original index for deep links even when search hides earlier entries.
export function lawArchive<T extends Dated>(months: Record<string, T[]>, keys: string[]) {
  return keys.flatMap((mk) => (months[mk] || []).map((entry, i) => ({ ...entry, mk, i })));
}

export function groupLaws<T extends Dated>(items: T[]) {
  const byD: Record<string, T[]> = Object.create(null);
  for (const item of items) (byD[item.d] ??= []).push(item);
  const key = (d: string) => d.slice(6) + d.slice(3, 5) + d.slice(0, 2);
  const ds = Object.keys(byD).sort((a, b) => key(b).localeCompare(key(a)));
  return { byD, ds };
}

// Raw records are already shared with search and favourites. Only cache the
// indexed rows for the selected month and its immediate neighbours.
export function lawMonthWindow<T extends Dated>(months: Record<string, T[]>, keys: string[]) {
  const build = (key: string) => {
    const rows = lawArchive(months, [key]);
    return { rows, groups: groupLaws(rows) };
  };
  const cache = new Map<string, ReturnType<typeof build>>();
  function read(key: string) {
    const hit = cache.get(key);
    if (hit) return hit;
    const page = build(key);
    cache.set(key, page);
    return page;
  }
  return (key: string) => {
    const i = keys.indexOf(key);
    const previous = keys[i - 1];
    const next = keys[i + 1];
    for (const k of cache.keys()) if (k !== key && k !== previous && k !== next) cache.delete(k);
    return {
      ...read(key),
      previous,
      next,
      warm() {
        if (previous) read(previous);
        if (next) read(next);
      },
    };
  };
}
