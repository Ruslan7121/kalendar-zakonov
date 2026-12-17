export function groupAgencies<T extends { o: string }>(rows: T[], names: Record<string, string>) {
  const by: Record<string, T[]> = Object.create(null);
  for (const row of rows) (by[row.o] ??= []).push(row);
  const os = Object.keys(by).sort(
    (a, b) => by[b].length - by[a].length || (names[a] || a).localeCompare(names[b] || b),
  );
  return { by, os };
}
