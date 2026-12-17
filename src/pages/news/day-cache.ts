// One cache per mounted feed and data revision. This also keeps empty days cached.
export function cacheByDay<T>(read: (day: string) => T[]) {
  const days = new Map<string, T[]>();
  return (day: string) => {
    const rows = days.get(day);
    if (rows) return rows;
    const next = read(day);
    days.set(day, next);
    return next;
  };
}
