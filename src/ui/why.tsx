// Окно «Сегодня голосований нет» — карточка по центру.
// Кромка как у панели «Фильтры»: синее свечение, без серой рамки.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { useEscape } from './layers';
import { nvMix } from './nv';

const ACCENT = '#0A64D6';

const MON = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const DATE_RE = /(\d{1,2}\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря))/g;

export type WhyPrev = { text?: string; url?: string };
export type WhyInfo = { text?: string; src?: string; url?: string; prev?: WhyPrev; k?: string };

export function waitBody(day: string): string {
  return `Пленарное заседание ${dGen(day)} проходит сегодня.\nРезультаты голосований появятся на сайте после 22:00 по Москве.`;
}

export function dGen(d: string): string {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(d || '')) return d || '';
  return `${+d.slice(0, 2)} ${MON[+d.slice(3, 5) - 1] || ''}`;
}

export function nbDate(d: string): string {
  return dGen(d).replace(' ', '\u00A0');
}

export function WhyNote({ t, lead, rest, onWhy }: { t: any; lead: string; rest: string; onWhy: () => void }) {
  return (
    <div
      data-whynote="1"
      style={{
        flex: '0 0 auto',
        width: 'max-content',
        maxWidth: 208,
        boxSizing: 'border-box',
        height: 44,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontSize: 12,
        lineHeight: 1.35,
        color: t?.text?.secondary || '#6e6e73',
        border: 'none',
        background: t?.bg?.base || '#fff',
        borderRadius: 10,
        padding: '0 9px',
      }}
    >
      <span style={{ display: 'block', whiteSpace: 'nowrap' }}>{lead}</span>
      <span style={{ display: 'block', whiteSpace: 'nowrap' }}>
        {rest}{' '}
        <button
          type="button"
          data-whyopen="1"
          onClick={onWhy}
          style={{
            border: 'none',
            background: 'transparent',
            padding: 0,
            color: t?.text?.accent || ACCENT,
            font: 'inherit',
            fontWeight: 600,
            cursor: 'pointer',
            textDecoration: 'none',
          }}
        >
          Почему?
        </button>
      </span>
    </div>
  );
}

function WithDates({ text, url, linkColor }: { text: string; url?: string; linkColor?: string }) {
  const marks: { i: number; n: number; kind: 'd' | 'u' }[] = [...text.matchAll(DATE_RE)].map((m) => ({
    i: m.index || 0,
    n: m[0].length,
    kind: 'd',
  }));
  const num = url ? text.match(/№\s*\d+-\d+/) : null;
  if (num && num.index != null) marks.push({ i: num.index, n: num[0].length, kind: 'u' });
  marks.sort((a, b) => a.i - b.i);
  const out: (string | ReactNode)[] = [];
  let last = 0;
  for (const m of marks) {
    if (m.i < last) continue;
    if (m.i > last) out.push(text.slice(last, m.i));
    const bit = text.slice(m.i, m.i + m.n);
    out.push(
      m.kind === 'u' ? (
        <a
          key={m.i}
          data-whyprevlink="1"
          href={url}
          target="_blank"
          rel="noopener"
          style={{ color: linkColor || ACCENT, textDecoration: 'underline' }}
        >
          {bit}
        </a>
      ) : (
        <b key={m.i}>{bit}</b>
      ),
    );
    last = m.i + m.n;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export function WhyToday({
  t,
  day,
  why,
  next,
  wait,
  kind,
  off,
  latest,
  compact,
  onClose,
}: {
  t: any;
  day: string;
  why: WhyInfo | null;
  next: string | null;
  wait?: boolean;
  kind?: 'v' | 'o';
  off?: boolean;
  latest?: string;
  compact?: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEscape(true, onClose);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (compact) closeRef.current?.focus({ preventScroll: true });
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
      if (compact) opener?.focus({ preventScroll: true });
    };
  }, [compact]);
  const org = kind === 'o';
  const waiting = !org && !!(wait || (why && why.k === 'w'));
  const text = org
    ? off
      ? `Последние документы: ${dGen(latest || day)}`
      : `Документов госорганов за ${dGen(day)} нет`
    : waiting
      ? why && why.k === 'w' && why.text
        ? why.text
        : waitBody(day)
      : (why && why.text) || `Пленарное заседание на ${dGen(day)} не назначено`;
  const src = org || waiting ? '' : (why && why.src) || '';
  const url = org || waiting ? '' : (why && why.url) || '';
  const prev = !org && !waiting && day === '11.12.2026' && why && why.prev && why.prev.text ? why.prev : null;
  const nextLabel = !org && !waiting && next ? dGen(next) : '';
  const accent = t?.text?.accent || ACCENT;
  const glow = `inset 0 0 9px 0 ${nvMix(accent, 45)}, inset 0 0 0 1.5px ${nvMix(accent, 60)}, 0 0 22px 2px ${nvMix(accent, 30)}, 0 24px 60px rgba(0,0,0,.3)`;
  const title = org
    ? off
      ? 'Сегодня выходной день'
      : 'Сегодня документов ещё нет'
    : waiting
      ? 'Голосования ещё не загружены'
      : 'Сегодня голосований нет';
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
          border: `1px solid ${t?.bg?.base === '#1C1C1E' ? '#409CFF' : '#0A66D6'}`,
          boxShadow: glow,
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
              {title}
            </div>
            <button type="button" ref={closeRef} data-whyclose="1" onClick={onClose} style={ghost}>
              Закрыть
            </button>
          </div>
        </div>
        <div style={{ overflowY: 'auto', padding: '4px 14px 14px', minHeight: 0, flex: '1 1 auto' }}>
          {text.split('\n').map((line, i) => (
            <p
              key={i}
              {...(i === 0 ? { 'data-whytext': '1' } : { 'data-whywait': '1' })}
              style={{ margin: i ? '8px 0 0' : 0 }}
            >
              <WithDates text={line} />
            </p>
          ))}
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
          {prev ? (
            <p data-whyprev="1" style={{ margin: '12px 0 0' }}>
              <WithDates text={prev.text || ''} url={prev.url} linkColor={t?.text?.accent || ACCENT} />
            </p>
          ) : null}
          {nextLabel ? (
            <p data-whynext="1" style={{ margin: '12px 0 0' }}>
              Следующее заседание: <b>{nextLabel}</b>
            </p>
          ) : null}
          {!compact && (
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
          )}
        </div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
