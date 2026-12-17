import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type SearchGroup<T> = { month: string; events: { event: T; count: number }[] };

// Build the complete match count independently of the rendered portion.
export function groupSearchResults<T>(
  months: string[],
  eventsForMonth: (month: string) => T[],
  matches: (event: T) => boolean,
  countMatches: (event: T) => number,
) {
  const groups: SearchGroup<T>[] = [];
  let total = 0;
  for (const month of months) {
    const events = eventsForMonth(month)
      .filter(matches)
      .map((event) => {
        const count = countMatches(event);
        total += count;
        return { event, count };
      });
    if (events.length) groups.push({ month, events });
  }
  return { groups, total };
}

const initialBudget = 48;
const nextBudget = 48;

// Keep whole event groups: never split a day's agenda or documents from one organ.
export function visibleGroups<T>(groups: SearchGroup<T>[], budget: number) {
  let used = 0;
  const visible: { month: string; events: T[] }[] = [];
  for (const group of groups) {
    const events: T[] = [];
    for (const { event, count } of group.events) {
      if (used >= budget) break;
      events.push(event);
      used += Math.max(1, count);
    }
    if (events.length) visible.push({ month: group.month, events });
    if (used >= budget) break;
  }
  return { visible, used };
}

export function SearchResults<T>({
  groups,
  renderMonth,
  buttonStyle,
}: {
  groups: SearchGroup<T>[];
  renderMonth: (month: string, events: T[]) => ReactNode;
  buttonStyle: CSSProperties;
}) {
  const [budget, setBudget] = useState(initialBudget);
  const end = useRef<HTMLDivElement>(null);
  const { visible, used } = visibleGroups(groups, budget);
  const total = groups.reduce((n, group) => n + group.events.reduce((sum, e) => sum + Math.max(1, e.count), 0), 0);
  const hasMore = used < total;
  const advance = () => setBudget((current) => Math.max(current, used) + nextBudget);

  useEffect(() => {
    const marker = end.current;
    if (!hasMore || !marker || typeof IntersectionObserver === 'undefined') return;
    let active = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!active || !entry.isIntersecting) return;
        active = false;
        observer.disconnect();
        setBudget((current) => Math.max(current, used) + nextBudget);
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(marker);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [hasMore, used]);

  return (
    <>
      {visible.map(({ month, events }) => renderMonth(month, events))}
      {hasMore && (
        <div ref={end} data-agency-more="" style={{ flex: '1 1 100%', display: 'flex', justifyContent: 'center' }}>
          <button type="button" style={buttonStyle} onClick={advance}>
            Показать ещё
          </button>
        </div>
      )}
    </>
  );
}
