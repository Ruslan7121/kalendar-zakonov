import { normU, type LiveNewsItem as NewsItem } from '../src/pages/news/source-index';

function sameItem(a: NewsItem, b: NewsItem) {
  return (
    a.u === b.u &&
    a.t === b.t &&
    a.o === b.o &&
    a.d === b.d &&
    a.tm === b.tm &&
    a.x === b.x &&
    (a.b === b.b ||
      (Array.isArray(a.b) &&
        Array.isArray(b.b) &&
        a.b.length === b.b.length &&
        a.b.every((line, i) => line === b.b?.[i])))
  );
}
function validItem(x: unknown): x is NewsItem {
  if (!x || typeof x !== 'object') return false;
  const item = x as NewsItem;
  return (
    [item.u, item.t, item.o, item.d].every((v) => typeof v === 'string' && v.trim()) &&
    (item.tm == null || typeof item.tm === 'string') &&
    (item.x == null || typeof item.x === 'string') &&
    (item.b == null || (Array.isArray(item.b) && item.b.every((v) => typeof v === 'string')))
  );
}

export function createLiveNews(base: () => string, notify: () => void) {
  // 16.11.2026: оперативные новости — data/live.json (пишет pipeline/collect/news_live.py по расписанию workflow news, публикует publish.sh --live).
  // Имя постоянное, кэш CDN обходится параметром ?t=. Первый ответ — то, что уже было на момент открытия; всё, что пришло позже,
  // попадает в fresh: экран показывает плашку «N новых» и не вставляет их под палец, пока пользователь не нажмет ее.
  const live: { items: NewsItem[]; upd: string; fresh: Set<string>; base: boolean } = {
    items: [],
    upd: '',
    fresh: new Set(),
    base: false,
  };
  let pending: Promise<void> | undefined;
  function pollLive() {
    // Таймер и возврат во вкладку могут совпасть.
    return (pending ??= refresh().finally(() => {
      pending = undefined;
    }));
  }
  async function refresh() {
    try {
      const r = await fetch(base() + 'live.json?t=' + Date.now(), {
        cache: 'no-store',
        signal: typeof AbortSignal !== 'undefined' ? AbortSignal.timeout?.(30000) : undefined,
      });
      if (!r.ok) return;
      const J = await r.json();
      if (!Array.isArray(J?.items)) return;
      // Сбой выгрузки не должен стирать предыдущую ленту.
      if (!J.items.every(validItem)) return;
      const seen = new Set<string>();
      const items: NewsItem[] = J.items.filter((item: NewsItem) => {
        const key = normU(item.u);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const changed = items.length !== live.items.length || items.some((x, i) => !sameItem(x, live.items[i]));
      live.upd = J.upd || '';
      if (changed) {
        const had = new Set(live.items.map((x) => normU(x.u)));
        const fresh = new Set(Array.from(live.fresh, normU));
        // Keep the notification if only the link spelling changed.
        live.fresh.clear();
        if (live.base)
          for (const x of items) {
            const key = normU(x.u);
            if (fresh.has(key) || !had.has(key)) live.fresh.add(x.u);
          }
        live.items = items;
        notify();
      }
      live.base = true;
    } catch (e) {
      /* нет файла или сети — новости остаются как были */
    }
  }
  function startLive() {
    if (
      typeof document === 'undefined' ||
      typeof document.addEventListener !== 'function' ||
      typeof fetch !== 'function'
    )
      return; // без браузера (тесты на Node) — не опрашиваем
    pollLive();
    let t = 0 as unknown as number;
    const arm = () => {
      clearInterval(t);
      if (document.visibilityState === 'visible') t = setInterval(pollLive, 120000) as unknown as number;
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pollLive();
      arm();
    });
    arm();
  }
  return { live, pollLive, startLive };
}
