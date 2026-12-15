import { TG } from './telegram';
import React, { useLayoutEffect, useRef } from 'react';

// The two chevrons share one centre, regardless of the surrounding font.
export function DateArrow({ direction }: { direction: 'back' | 'next' | 'jump' }) {
  const double = direction === 'jump';
  return (
    <svg
      data-date-arrow={direction}
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="-12 -12 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={direction === 'back' ? 'scale(-1 1)' : undefined}>
        {(double ? [-4.8, 4.8] : [0]).map((x) => (
          <path key={x} transform={`translate(${x} 0)`} d="M-2.94 -7 L2.94 0 L-2.94 7" />
        ))}
      </g>
    </svg>
  );
}

export function CalendarMark() {
  return (
    <svg data-kzmark="" width="29" height="29" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="kz-paper" x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#edf3ff" />
        </linearGradient>
      </defs>
      <rect x="2" y="5" width="36" height="34" rx="8" fill="#9cb6df" />
      <rect x="2" y="3" width="36" height="33" rx="8" fill="url(#kz-paper)" stroke="#cedcf2" />
      <path d="M3 12h34" stroke="#ccdaf0" />
      <path d="M12 3v5M28 3v5" stroke="#1477e7" strokeWidth="4" strokeLinecap="round" />
      <text x="20" y="30" textAnchor="middle" fill="#116de2" fontFamily="Georgia,serif" fontSize="23" fontWeight="bold">
        §
      </text>
    </svg>
  );
}

// Use actual tab widths, including the narrower news tab.
// Reads are batched before the two writes. Call when the selection or size changes, not on every commit.
export function placeSelection(el: HTMLElement | null) {
  if (typeof window !== 'undefined')
    (window as unknown as { __kzPlace?: number }).__kzPlace =
      ((window as unknown as { __kzPlace?: number }).__kzPlace || 0) + 1;
  const active = el?.querySelector<HTMLElement>('[aria-selected=true]');
  if (!el || !active) return;
  const x = active.offsetLeft + 'px';
  const w = active.offsetWidth + 'px';
  if (el.style.getPropertyValue('--x') !== x) el.style.setProperty('--x', x);
  if (el.style.getPropertyValue('--w') !== w) el.style.setProperty('--w', w);
}
export function useSelection(selected: string) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    placeSelection(el);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => placeSelection(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [selected]);
  return ref;
}
export function topFeedback(e: React.MouseEvent) {
  if (e.currentTarget.hasAttribute('data-gdbar') && (e.target as Element).closest('[data-periodhead]')) return;
  const b = (e.target as Element).closest('button');
  if (!b || !e.currentTarget.contains(b) || !e.isTrusted || !e.detail) return;
  try {
    const tg = (window as any).Telegram?.WebApp;
    if (tg?.HapticFeedback && tg.isVersionAtLeast?.('6.1')) tg.HapticFeedback.impactOccurred('light');
    else navigator.vibrate?.(8);
  } catch {
    /* Device may disable vibration. */
  }
}

// The active laws feed scrolls inside its own viewport. Warm (offscreen) copies are not this element.
export function lawViewport() {
  return document.querySelector<HTMLElement>('[data-law-scroll][data-swipe]');
}
// Mobile tabs scroll inside the active page. Desktop keeps the window.
export function pageScroller() {
  return document.querySelector<HTMLElement>('[data-swscroll][data-swipe]');
}
export function scrollPageTo(top: number, behavior: ScrollBehavior = 'instant') {
  const pane = pageScroller();
  if (pane) {
    pane.scrollTo({ top, behavior });
    return;
  }
  window.scrollTo({ top, behavior });
}
// Move whatever is scrolling — the tab pane on a phone, the window on a computer.
export function scrollByDelta(dy: number, behavior: ScrollBehavior = 'auto') {
  const pane = pageScroller();
  if (pane && pane.scrollHeight > pane.clientHeight + 2) {
    pane.scrollTo({ top: pane.scrollTop + dy, behavior });
    return;
  }
  window.scrollTo({ top: window.scrollY + dy, behavior });
}
// Use the visible feed for both arrow direction and the return target.
export function todayPosition(pane = document.querySelector('[data-swipe]')) {
  const row = pane?.querySelector('[data-ltoday]')?.getBoundingClientRect();
  if (!row) return null;
  const top = boundary() + (pane.querySelector('[data-lmonth]')?.getBoundingClientRect().height ?? 0);
  const bottom = document.querySelector('[data-mnav]')?.getBoundingClientRect().top ?? innerHeight;
  const direction = row.top >= bottom ? 'down' : row.bottom <= top ? 'up' : null;
  return { offset: (row.top + row.bottom - top - bottom) / 2, direction } as const;
}

export function todayOffset(pane = document.querySelector('[data-swipe]')) {
  return todayPosition(pane)?.offset ?? null;
}

export function returnToTodayOrTop() {
  const scroller = lawViewport() ?? pageScroller() ?? window;
  const distance = todayOffset(lawViewport() ?? document.querySelector('[data-swipe]'));
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  if (distance === null) scroller.scrollTo({ top: 0, behavior });
  else scroller.scrollBy({ top: distance, behavior });
}

function boundary() {
  return document.querySelector('[data-gdbar]')?.getBoundingClientRect().bottom || 0;
}
function readingLine() {
  const top = boundary() + 50;
  return top + Math.max(0, innerHeight - top - (document.querySelector('[data-mnav]')?.clientHeight || 0)) * 0.25;
}
// Keep short months reachable even when several separators fit above the reading line.
// Each end of the feed gradually shifts the line to the corresponding viewport edge.
function monthPosition(marker: Element) {
  const top = boundary() + 50;
  const pane = (marker.closest('[data-law-scroll]') as HTMLElement | null) || lawViewport();
  const offset = marker.getBoundingClientRect().top + (pane?.scrollTop ?? window.scrollY) - top;
  const end = pane ? pane.scrollHeight - pane.clientHeight : document.documentElement.scrollHeight - innerHeight;
  const bottom = innerHeight - top - (document.querySelector('[data-mnav]')?.clientHeight || 0);
  return Math.max(offset / 2, Math.min(offset - (readingLine() - top), (end + offset - bottom) / 2));
}
export function moveToLawMonth(month: string, animate = true) {
  const target = document.querySelector('[data-lmon="' + month + '"]');
  if (!target) return;
  const scroller = (target.closest('[data-law-scroll]') as HTMLElement | null) || lawViewport() || window;
  scroller.scrollTo({
    top: monthPosition(target),
    behavior: animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
  });
}
export function useChronology(enabled: boolean, select: (key: string) => void, initial: string) {
  const first = useRef(initial);
  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.querySelector('[data-law-scroll] [data-ltl], [data-swipe] [data-ltl]');
    if (!root) return;
    const pane = (root.closest('[data-law-scroll]') as HTMLElement | null) || lawViewport();
    const scroller = pane ?? window;
    const markers = Array.from(root.querySelectorAll<HTMLElement>('[data-lmon]'));
    let last = '',
      frame = 0;
    function update() {
      frame = 0;
      const y = (pane?.scrollTop ?? window.scrollY) + 1;
      let lo = 0,
        hi = markers.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (monthPosition(markers[mid]) <= y) lo = mid + 1;
        else hi = mid;
      }
      const key = markers[Math.max(0, lo - 1)]?.dataset.lmon;
      if (key && last !== key) {
        last = key;
        select(key);
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    let alignFrame = 0;
    // WebKit can reflow all preceding cards as Telegram expands the window.
    // Follow that layout only until the reader takes control.
    let anchored = false;
    const stop = () => {
      anchored = false;
      cancelAnimationFrame(alignFrame);
    };
    const center = () => {
      if (
        !anchored ||
        document.hidden ||
        document.querySelector('[role=dialog],[data-guide],input:focus,textarea:focus')
      )
        return;
      const row = root?.querySelector<HTMLElement>('[data-ltoday]');
      if (pane && row) {
        // Use layout coordinates, independent of WebKit's asynchronous visual scroll offset.
        const bottom = document.querySelector('[data-mnav]')?.getBoundingClientRect().top ?? innerHeight;
        let y =
          (row.offsetHeight +
            pane.getBoundingClientRect().top -
            bottom -
            (pane.querySelector('[data-lmonth]')?.clientHeight ?? 0)) /
          2;
        let el: HTMLElement | null = row;
        while (el && el !== pane) {
          y += el.offsetTop;
          const next = el.offsetParent as HTMLElement | null;
          if (!next || (next !== pane && !pane.contains(next))) break;
          el = next;
        }
        if (Math.abs(pane.scrollTop - y) >= 1) pane.scrollTop = y;
      } else {
        const distance = todayOffset();
        if (distance !== null && Math.abs(distance) >= 1) scroller.scrollBy({ top: distance, behavior: 'instant' });
      }
      update();
    };
    const align = () => {
      cancelAnimationFrame(alignFrame);
      if (anchored) alignFrame = requestAnimationFrame(center);
    };
    // Ignore the initial observer delivery and equal sizes after the guide closes.
    const size = () => [root.clientWidth, root.clientHeight, pane?.clientHeight].join('/');
    let measured = size();
    const observer = new ResizeObserver(() => {
      const next = size();
      if (next !== measured) center();
      measured = next;
    });
    observer.observe(root);
    if (pane) observer.observe(pane);
    const restore = () => {
      anchored = !document.hidden;
      cancelAnimationFrame(alignFrame);
      center();
    };
    const pageshow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // A cached page may restore its scroll offset after pageshow.
      anchored = true;
      align();
    };
    if (first.current) {
      moveToLawMonth(first.current, false);
      first.current = '';
      update();
    } else restore();
    const inputs = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
    inputs.forEach((name) => window.addEventListener(name, stop, { passive: true, capture: true }));
    TG?.onEvent?.('viewportChanged', align);
    TG?.onEvent?.('activated', restore);
    window.addEventListener('pageshow', pageshow);
    document.addEventListener('visibilitychange', restore);
    // Telegram may restore a saved scroll offset after reporting its final size.
    const onScroll = () => {
      if (TG && anchored) align();
      else schedule();
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      stop();
      observer.disconnect();
      TG?.offEvent?.('viewportChanged', align);
      TG?.offEvent?.('activated', restore);
      history.scrollRestoration = previous;
      inputs.forEach((name) => window.removeEventListener(name, stop, true));
      window.removeEventListener('pageshow', pageshow);
      document.removeEventListener('visibilitychange', restore);
      cancelAnimationFrame(frame);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
    };
  }, [enabled, select]);
}

export const releaseStyle = (dark: boolean, base: string, accent: string) =>
  `:root{--kz-glass:${dark ? 'rgba(0,0,0,.87)' : 'rgba(255,255,255,.88)'};--kz-shadow:${dark ? 0.38 : 0.11};--kz-base:${base};--kz-page:${dark ? '#000' : '#fff'};--kz-selected:${dark ? '#36363b' : base};--kz-tab-shadow:${dark ? 'none' : '0 1px 3px #0002'};--kz-subtle:${dark ? '#555' : '#ced4dc'};--kz-accent:${accent};--kz-edge:${dark ? '#ffffff38' : '#20355336'};}`;

// Crossfade two rendered states once instead of interpolating every visible card.
export function themeChange(change: () => void) {
  const doc = document as Document & { startViewTransition?: (fn: () => void) => unknown };
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change();
    return;
  }
  doc.startViewTransition(change);
}
