export type CalendarPlenaryDay = { d: string; s?: string; a?: readonly (readonly string[])[] };

// These indexes depend on the loaded archive, not on the open card or search input.
export function indexCalendarDays<P extends { d: string }, G, O extends { d: string }>(
  plenary: readonly P[],
  government: readonly G[],
  organs: readonly O[],
  governmentDate: (row: G) => string,
  isPublished: (row: O) => boolean,
  isMissingText: (row: O) => boolean,
) {
  const plenaryByDay = Object.fromEntries(plenary.map((row) => [row.d, row]));
  const governmentByDay = Object.fromEntries(government.map((row) => [governmentDate(row), row]));
  const publishedByDay: Record<string, O[]> = {};
  const missingTextByDay: Record<string, O[]> = {};
  for (const row of organs) {
    const target = isPublished(row) ? publishedByDay : isMissingText(row) ? missingTextByDay : null;
    if (target) (target[row.d] ||= []).push(row);
  }
  return { plenaryByDay, governmentByDay, publishedByDay, missingTextByDay };
}

// The owner replaces the function (and its cache) when data, date or organs change.
export function memoizeMonthEvents<T>(build: (month: string) => T[]) {
  const months = new Map<string, T[]>();
  return (month: string) => {
    const found = months.get(month);
    if (found) return found;
    const rows = build(month);
    months.set(month, rows);
    return rows;
  };
}
