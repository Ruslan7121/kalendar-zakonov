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
