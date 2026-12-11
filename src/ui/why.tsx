// Окно «Почему сегодня нет голосований» — тот же вид, что у «Предложить идею»:
// карточка по центру, скругление 20, цвета темы, на телефоне не шире экрана.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import { useEscape } from './layers';

const ACCENT = '#0A64D6';

export type WhyInfo = { text?: string; src?: string; url?: string };

export function WhyToday({
  t,
  day,
  why,
  next,
  onClose,
}: {
  t: any;
  day: string;
  why: WhyInfo | null;
  next: string | null;
  onClose: () => void;
}) {
  useEscape(true, onClose);
  useEffect(() => {
    const y = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      overflow: html.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${y}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    const block = (e: Event) => {
      const card = document.querySelector('[data-why]');
      const node = e.target instanceof Node ? e.target : null;
      if (card && node && card.contains(node)) return;
      e.preventDefault();
    };
    document.addEventListener('wheel', block, { passive: false });
    document.addEventListener('touchmove', block, { passive: false });
    return () => {
      document.removeEventListener('wheel', block);
      document.removeEventListener('touchmove', block);
      html.style.overflow = prev.overflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      window.scrollTo(0, y);
    };
  }, []);
  const text = (why && why.text) || 'Пленарное заседание на этот день не назначено';
  const src = (why && why.src) || '';
  const url = (why && why.url) || '';
  const ghost: CSSProperties = {
    border: 'none',
    background: 'transparent',
    color: t?.text?.accent || ACCENT,
    font: 'inherit',
    fontSize: 15,
    fontWeight: 600,
    padding: '8px 4px',
    cursor: 'pointer',
    flex: 'none',
  };
  const node = (
    <div
      data-whyscrim="1"
      className="gd-fade"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px 12px calc(12px + env(safe-area-inset-bottom, 0px))',
        boxSizing: 'border-box',
        background: 'rgba(8,12,18,.55)',
        overscrollBehavior: 'none',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-why="1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="why-title"
        style={{
          width: 'min(440px, 100%)',
          maxHeight: 'min(640px, calc(100dvh - 24px))',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 20,
          background: t?.bg?.base || '#fff',
          color: t?.text?.primary || '#1d1d1f',
          border: `1px solid ${t?.border?.subtle || '#e4e4e7'}`,
          boxShadow: '0 16px 48px rgba(0,0,0,.22)',
          fontFamily: t?.font?.family || 'inherit',
          fontSize: 15,
          lineHeight: 1.45,
        }}
      >
        <div style={{ padding: '12px 12px 8px', flex: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              id="why-title"
              style={{
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
                flex: '1 1 auto',
                minWidth: 0,
              }}
            >
              Почему сегодня нет голосований
            </div>
            <button type="button" data-whyclose="1" onClick={onClose} style={ghost}>
              Закрыть
            </button>
          </div>
        </div>
        <div style={{ overflowY: 'auto', padding: '4px 14px 14px', minHeight: 0, flex: '1 1 auto' }}>
          <p data-whydate="1" style={{ margin: '0 0 8px', color: t?.text?.secondary || '#6e6e73' }}>
            {day}
          </p>
          <p data-whytext="1" style={{ margin: 0 }}>
            {text}
          </p>
          {url ? (
            <p style={{ margin: '10px 0 0' }}>
              <a data-whysrc="1" href={url} target="_blank" rel="noopener" style={{ color: t?.text?.accent || ACCENT }}>
                {src && src !== url && src.length <= 160 ? src : 'Официальный источник'}
              </a>
            </p>
          ) : src ? (
            <p data-whysrc="1" style={{ margin: '10px 0 0', color: t?.text?.secondary || '#6e6e73' }}>
              {src}
            </p>
          ) : null}
          {next ? (
            <p data-whynext="1" style={{ margin: '12px 0 0' }}>
              Следующее заседание: {next}
            </p>
          ) : null}
          <button
            type="button"
            data-whyclose="1"
            onClick={onClose}
            style={{
              width: '100%',
              minHeight: 52,
              marginTop: 16,
              border: 'none',
              borderRadius: 14,
              background: ACCENT,
              color: '#fff',
              font: 'inherit',
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
