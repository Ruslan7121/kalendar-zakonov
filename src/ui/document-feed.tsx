import React, { memo, useEffect, useRef, useState } from 'react';
import { OMD, OMMN, OMWD, orgDayKey, orgCol, omKind, orgNo, omTitle } from './orgs';
import { nvPill } from './nv';

type Entry = { d: string; o: string; u?: string };
type Style = React.CSSProperties;
type Appearance = {
  dark: boolean;
  ink: string;
  secondary: string;
  tertiary: string;
  tile: (color: string) => Style;
  names: Record<string, string>;
  showAgency: boolean;
  open: (item: Entry) => void;
};

// Сортируем даты, сохраняя порядок документов внутри каждого дня.
export function groupFeed(rows: Entry[], kind: string) {
  const byDay = new Map<string, Entry[]>();
  const counts = new Map<string, number>();
  let size = 0;
  for (const row of rows) {
    const label = omKind(row);
    counts.set(label, (counts.get(label) || 0) + 1);
    if (kind !== 'Все' && label !== kind) continue;
    const group = byDay.get(row.d);
    if (group) group.push(row);
    else byDay.set(row.d, [row]);
    size++;
  }
  const days = [...byDay.keys()].sort((a, b) => orgDayKey(b).localeCompare(orgDayKey(a)));
  return {
    size,
    total: rows.length,
    counts,
    kinds: [...counts.keys()],
    groups: days.map((day) => ({ day, rows: byDay.get(day)! })),
  };
}

const DocumentButton = memo(function DocumentButton({
  item,
  dark,
  ink,
  secondary,
  tertiary,
  tile,
  names,
  showAgency,
  open,
}: Appearance & { item: Entry }) {
  const color = orgCol(item.o, dark);
  const no = orgNo(item);
  return (
    <button
      type="button"
      data-omdoc="1"
      onClick={() => open(item)}
      style={{
        ...tile(color),
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: '12px 13px',
        font: 'inherit',
        color: ink,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        <span style={nvPill(color)}>{omKind(item)}</span>
        {no && <span style={{ fontSize: 12.5, color: tertiary }}>{no}</span>}
        {showAgency && (
          <span style={{ marginLeft: 'auto', fontSize: 12.5, color: secondary }}>{names[item.o] || item.o}</span>
        )}
      </span>
      <span data-omtitle="1" style={{ display: 'block', fontSize: 16, fontWeight: 650, lineHeight: 1.3 }}>
        {omTitle(item)}
      </span>
    </button>
  );
});

const DayCards = memo(function DayCards({ rows, limit, ...appearance }: Appearance & { rows: Entry[]; limit: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      {rows.slice(0, limit).map((item, index) => (
        <DocumentButton key={item.o + item.u + item.d + ':' + index} item={item} {...appearance} />
      ))}
    </div>
  );
});

const firstPage = 24;
const batchSize = 48;
export function DocumentFeed({
  feed,
  singleDay,
  heading,
  ...appearance
}: Appearance & { feed: ReturnType<typeof groupFeed>; singleDay: boolean; heading: Style }) {
  const [limit, setLimit] = useState(firstPage);
  const end = useRef<HTMLDivElement>(null);
  // Следующая порция нужна только при приближении к концу списка.
  useEffect(() => {
    const marker = end.current;
    if (!marker) return;
    const advance = () => setLimit(limit + batchSize);
    if (typeof IntersectionObserver === 'undefined') {
      const id = requestAnimationFrame(advance);
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) advance();
      },
      { rootMargin: '900px 0px' },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [limit, feed.size]);
  const sections = [];
  let remaining = limit;
  for (const { day, rows } of feed.groups) {
    if (remaining <= 0) break;
    const dt = OMD(day);
    const cards = <DayCards rows={rows} limit={Math.min(remaining, rows.length)} {...appearance} />;
    if (singleDay) {
      sections.push(<React.Fragment key={day}>{cards}</React.Fragment>);
      break;
    }
    sections.push(
      <div key={day}>
        <div data-omdayhdr={day} style={{ ...heading, margin: '14px 2px 6px' }}>
          {dt.getDate()} {OMMN[dt.getMonth()]}
          <span style={{ fontWeight: 500, color: appearance.tertiary, textTransform: 'none', letterSpacing: 0 }}>
            {' '}
            · {OMWD[(dt.getDay() + 6) % 7].toLowerCase()} · {rows.length}
          </span>
        </div>
        {cards}
      </div>,
    );
    remaining -= rows.length;
  }
  return (
    <>
      {sections}
      {limit < feed.size && <div ref={end} aria-hidden="true" style={{ height: 1 }} />}
    </>
  );
}
