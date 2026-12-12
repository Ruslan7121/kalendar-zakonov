export function createLiveNews(base: () => string, notify: () => void) {
  // 16.11.2026: оперативные новости — data/live.json (пишет pipeline/collect/news_live.py по расписанию workflow news, публикует publish.sh --live).
  // Имя постоянное, кэш CDN обходится параметром ?t=. Первый ответ — то, что уже было на момент открытия; всё, что пришло позже,
  // попадает в fresh: экран показывает плашку «N новых» и не вставляет их под палец, пока пользователь не нажмет ее.
  const live: { items: any[]; upd: string; fresh: Set<string>; base: boolean } = {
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
      const items = J.items.filter((x: any) => x && x.u && x.t && x.o && x.d);
      const changed =
        items.length !== live.items.length ||
        items.some((x: any, i: number) => JSON.stringify(x) !== JSON.stringify(live.items[i]));
      live.upd = J.upd || '';
      if (changed) {
        const had = new Set(live.items.map((x) => x.u));
        const current = new Set(items.map((x: any) => x.u));
        for (const url of live.fresh) if (!current.has(url)) live.fresh.delete(url);
        if (live.base) for (const x of items) if (!had.has(x.u)) live.fresh.add(x.u);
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
