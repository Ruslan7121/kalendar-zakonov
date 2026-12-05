// Базовые элементы карточек и окон: кольца, плитки, значки, модальное окно (NvModal).
// Вынесено из src/canvas.tsx (рефакторинг 22.11.2026): код не зависит от данных сайта.

import { useEffect } from 'grok/canvas';

export type Fr = { v: number[]; size: number };
export type Vote = {
  id: string;
  doc: string;
  q: string;
  full: string;
  reading: string;
  ok: boolean;
  total: number[];
  fr: Record<string, Fr> | null;
};
export const nums = (s: string) => s.split('/').map(Number);
/* ===== Новый вид (14.11.2026, по сводному макету владельца) =====
   Плитка без рамки, приподнятая тенью; итог — свечение внутрь от краёв (зелёное — принят, красное — отклонен, у органов — цвет органа);
   стадия — рамка своим цветом; карточка открывается отдельным окном со светящейся кромкой. */
export const NV_STG: Record<string, [string, string]> = {
  r1: ['#8A6E00', '#D9BE45'],
  r2: ['#7F5AB5', '#B69CE6'],
  r3: ['#0A66D6', '#5AA2FF'],
  rat: ['#0B7C93', '#4FC3D9'],
  o: ['#5F5F66', '#A5A5AD'],
};
export const nvMix = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
export const nvPill = (c: string): any => ({
  display: 'inline-block',
  fontSize: 11.5,
  fontWeight: 600,
  lineHeight: 1.3,
  padding: '1px 9px',
  borderRadius: 9999,
  border: `1.5px solid ${c}`,
  color: c,
  whiteSpace: 'nowrap',
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});
/* Окно карточки: лист снизу на телефоне, окно по центру на компьютере; кромка светится цветом c. Закрытие: крестик, фон, Escape, «назад». */
/* 14.11.2026 (6А): «уменьшение движения» в системе — окна без анимации */
export const RMO = () => {
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    return false;
  }
};
/* Появление и уход окна карточки на «Пленарных заседаниях» (NvModal). Те же значения у панелей «Фильтры». */
export const CARD_UP = 'gdUp .3s cubic-bezier(.22,.9,.3,1)';
export const CARD_FADE = 'gdFade .3s ease';
/* Пока открыт лист «Фильтры», страница под ним не едет: ни колесом, ни пальцем. */
export function useBgLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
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
      const node = e.target instanceof Element ? e.target : null;
      if (node && node.closest('.gd-sheet')) return;
      if (e.cancelable) e.preventDefault();
    };
    document.addEventListener('touchmove', block, { passive: false });
    document.addEventListener('wheel', block, { passive: false });
    return () => {
      document.removeEventListener('touchmove', block);
      document.removeEventListener('wheel', block);
      html.style.overflow = prev.overflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      window.scrollTo(0, y);
    };
  }, [on]);
}
/* Пока идет CSS-анимация появления, она держит transform и opacity и глушит transition ухода:
   лист доезжал до верха и исчезал скачком. Сначала фиксируем текущий кадр, потом уводим его. */
function holdFrame(el: HTMLElement) {
  const cs = getComputedStyle(el);
  el.style.animation = 'none';
  el.style.transition = 'none';
  if (cs.transform && cs.transform !== 'none') el.style.transform = cs.transform;
  el.style.opacity = cs.opacity;
  void el.offsetWidth;
}
export function playCardOut(f: HTMLElement | null, b: HTMLElement | null, m: boolean, done: () => void) {
  if (!f || RMO()) {
    done();
    return;
  }
  const ms = m ? 220 : 150;
  holdFrame(f);
  if (m) {
    f.style.transition = `transform ${ms}ms cubic-bezier(.4,0,1,1)`;
    f.style.transform = `translate3d(0, ${f.offsetHeight + 40}px, 0)`;
  } else {
    f.style.transition = `opacity ${ms}ms ease, transform ${ms}ms ease`;
    f.style.opacity = '0';
    f.style.transform = 'scale(.98)';
  }
  if (b) {
    holdFrame(b);
    b.style.transition = `opacity ${ms}ms ease`;
    b.style.opacity = '0';
  }
  setTimeout(done, ms);
}
export const OBOX = (t: any, m?: boolean) =>
  ({
    background: t.bg.base,
    border: `1px solid ${t.border.subtle}`,
    borderRadius: 12,
    padding: m ? '10px 10px' : '12px 14px',
    minWidth: 0,
  }) as const;
export const OBODY = (t: any, m?: boolean) =>
  ({
    padding: m ? '10px 10px 12px' : '14px 16px 16px',
    background: t.bg.subtle,
    borderTop: `1px solid ${t.border.subtle}`,
  }) as const;
