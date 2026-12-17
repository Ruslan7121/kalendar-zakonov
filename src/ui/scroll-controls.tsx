import { useState, useLayoutEffect } from 'grok/canvas';
import { pageScroller, todayPosition, lawViewport, returnToTodayOrTop } from './interface';
import { DK } from './appearance';
import { scrollPar } from './sv';
export function ToTop({ t, cal, my, mode }: { mode: string; t: any; cal?: boolean; my?: boolean }) {
  // Keep the last orientation throughout the fade out.
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const [visible, setVisible] = useState(false);
  const [kb, setKb] = useState(false);
  useLayoutEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const pane = pageScroller();
      const marker = mode === 'l' ? todayPosition(pane || undefined) : null;
      const next = marker
        ? marker.direction
        : (pane?.scrollTop ?? lawViewport()?.scrollTop ?? window.scrollY) > 10
          ? 'up'
          : null;
      if (next) setDirection(next);
      setVisible(next !== null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const focus = (e: FocusEvent) => setKb(/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName));
    const blur = () => setKb(false);
    update();
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    const observer = new ResizeObserver(schedule);
    document.querySelectorAll('[data-swipe],[data-gdbar],[data-mnav]').forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
    };
  }, [mode]);
  const on = visible && !kb;
  const label = direction === 'down' ? 'Вниз к сегодняшнему дню' : 'Наверх';
  return (
    <button
      data-totop="1"
      data-direction={on ? direction : undefined}
      aria-label={label}
      title={label}
      tabIndex={on ? 0 : -1}
      onClick={() => {
        anchorGen++;
        returnToTodayOrTop();
      }}
      style={{
        position: 'fixed',
        right: cal ? 12 : 12,
        bottom: `calc(${cal ? 130 : my ? 142 : 78}px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))` /* 21.11.2026: на страницах со звёздочкой «Мои интересы» кнопка «Наверх» стоит над ней */,
        zIndex: 49,
        width: 44,
        height: 44,
        padding: 2,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        opacity: on ? 1 : 0,
        visibility: on ? 'visible' : 'hidden',
        pointerEvents: on ? 'auto' : 'none',
        transform: on ? 'translateY(0) scale(1)' : 'translateY(6px) scale(0.92)',
        transition: on
          ? 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 0s'
          : 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 280ms',
        willChange: 'opacity, transform',
        WebkitTapHighlightColor: 'transparent',
      }}
      className="gtt"
    >
      <style>
        {'@media (prefers-reduced-motion: reduce){.gtt{transition:none!important;transform:none!important}}'}
      </style>
      <span
        style={
          {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 40,
            height: 40,
            borderRadius: 9999,
            background: DK ? 'rgba(44,44,46,0.88)' : 'rgba(255,255,255,0.9)',
            border: `1px solid ${t.border.default}`,
            boxShadow: DK ? 'none' : '0 2px 8px rgba(0,0,0,0.12)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          } as any
        }
      >
        <svg
          style={{ transform: direction === 'down' ? 'rotate(180deg)' : undefined }}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke={t.text.accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 15l6-6 6 6" />
        </svg>
      </span>
    </button>
  );
}
let anchorGen = 0;
export const anchorTo = (get: () => HTMLElement | null, tgt: number, zoom = 1) => {
  const g = ++anchorGen;
  let user = false;
  const stop = () => {
    user = true;
  };
  window.addEventListener('touchmove', stop, { passive: true, once: true });
  window.addEventListener('wheel', stop, { passive: true, once: true });
  const fix = () => {
    if (g !== anchorGen || user) return;
    const r = get();
    if (!r) return;
    const d = r.getBoundingClientRect().top - tgt;
    if (Math.abs(d) <= 3) return;
    const sp = scrollPar(r);
    if (sp) sp.scrollTop += d / zoom;
    else {
      const se = document.scrollingElement || document.documentElement;
      window.scrollTo({ top: se.scrollTop + d, behavior: 'auto' });
    }
    const d2 = r.getBoundingClientRect().top - tgt;
    if (Math.abs(d2) > 3 && !sp) {
      r.style.scrollMarginTop = tgt + 'px';
      r.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(fix));
  [50, 200, 360, 450, 700].forEach((ms) => setTimeout(fix, ms));
  setTimeout(() => {
    window.removeEventListener('touchmove', stop);
    window.removeEventListener('wheel', stop);
  }, 750);
};
