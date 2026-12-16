// Фильтры и метки: «Для кого / Тема / Что меняется», фильтр органов, «Мои интересы», избранное.
// Вынесено из src/canvas.tsx (рефакторинг 22.11.2026): код не зависит от данных сайта.
import React from 'react';
import { ReactNode, useState } from 'grok/canvas';
import { billNo } from './misc';
import { ORGG } from './orgs';

export function hlq(s: string, q: string): any {
  if (!q || !s) return s;
  const lo = s.toLowerCase().replace(/ё/g, 'е');
  let i = -1,
    L = 0;
  for (const w of q.split(/\s+/)) {
    if (!w) continue;
    const j = lo.indexOf(w);
    if (j >= 0 && (i < 0 || j < i)) {
      i = j;
      L = w.length;
    }
  }
  if (i < 0) return s;
  return (
    <>
      {s.slice(0, i)}
      <mark style={{ background: '#FFE58A', color: 'inherit', borderRadius: 3, padding: '0 1px' }}>
        {s.slice(i, i + L)}
      </mark>
      {hlq(s.slice(i + L), q)}
    </>
  );
}
export const ZL = new Set<() => void>();
export const FAV_KEY = 'gd_favs';
export const FL = new Set<() => void>();
export function lawNo(s: string) {
  if (!s) return null;
  const b = billNo(s);
  if (b) return b;
  const m = s.match(/№\s*(\d+-ФЗ)/i) || s.match(/\b(\d+-ФЗ)\b/i);
  return m ? m[1] : null;
}
export const STAR_Y = '#F5C400';
/* 12.11.2026: сохранение без регистрации не работает — кнопка «Сохраненные» и звездочки скрыты (код оставлен). */
export const NOFAV = true;
export const zKeyR = (n: string) => 'Пост. ' + n;
export const qHit = (txt: string, q: string) => {
  if (!q) return true;
  const s = normQ(txt || '');
  return q.split(/\s+/).every((w) => !w || s.includes(w));
};
export const gaTxt = (x: any) =>
  [x[0], x[1], x[2], ...(Array.isArray(x[3]) ? x[3] : [])].filter((z) => typeof z === 'string').join(' ');
export type ZTrip = [string[], string[], string[]];
export type ZSel = { [k: string]: string[] };
/* Карточка проходит выбранные метки всех групп, кроме skip (внутри группы — «или», между — «и»). */
export function zMatch(g: ZTrip | undefined, sel: ZSel, skip?: string): boolean {
  return (['w', 't', 'c'] as const).every(
    (k, i) => k === skip || !(sel[k] || []).length || (!!g && (sel[k] || []).some((v) => (g[i] || []).includes(v))),
  );
}
/* Сколько карточек несут метку v группы k при текущем выборе других групп. */
export function zHit(rows: { g?: ZTrip }[], sel: ZSel, k: string, v: string): number {
  const i = k === 't' ? 1 : k === 'c' ? 2 : 0;
  let n = 0;
  for (const r of rows) if (r.g && r.g[i].includes(v) && zMatch(r.g, sel, k)) n++;
  return n;
}
/* Метка недоступна: 0 совпадений и она ещё не выбрана (выбранную всегда можно снять). ready=false — пока данные не загружены, нули не гасим. */
export function zOff(n: number | null | undefined, on: boolean, ready = true): boolean {
  return !!ready && !on && n === 0;
}
export function TagSearch({
  group,
  label,
  value,
  change,
  dark,
}: {
  group: string;
  label: string;
  value: string;
  change: (value: string) => void;
  dark: boolean;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <div
      data-ifind=""
      data-tag-search={group}
      style={{ background: dark ? '#191e27' : '#fff', color: dark ? '#b0b5bf' : '#596274' }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="10.5" cy="10.5" r="7.5" />
        <path d="m16.5 16.5 4.5 4.5" />
      </svg>
      <input
        type="search"
        ref={input}
        placeholder="Найти метку"
        aria-label={'Поиск по меткам «' + label + '»'}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={value}
        onChange={(e) => change(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            e.stopPropagation();
            change('');
          }
        }}
      />
      {value && (
        <button
          type="button"
          aria-label={'Очистить поиск в группе «' + label + '»'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            change('');
            input.current?.focus();
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

function tagLabel(label: string, query: string) {
  const start = normQ(label).indexOf(query);
  if (start < 0) return label;
  const end = start + query.length;
  return (
    <span data-tag-label="">
      {label.slice(0, start)}
      <mark>{label.slice(start, end)}</mark>
      {label.slice(end)}
    </span>
  );
}

export function ZChip({ on, l, onClick, x, t, n, zk, pressed, none, off, query }: any) {
  return (
    <button
      type="button"
      disabled={!!off}
      aria-disabled={off ? true : undefined}
      aria-pressed={pressed == null ? undefined : !!pressed}
      data-cofnone={none ? '1' : undefined}
      data-zk={zk}
      data-chip={on ? 'on' : 'off'}
      data-zv={zk ? l : undefined}
      data-zc={n == null ? undefined : n}
      data-zoff={off ? '1' : undefined}
      onClick={off ? undefined : onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 1,
        maxWidth: '100%',
        minHeight: 34,
        padding: '4px 12px',
        borderRadius: 17,
        border: `1px solid ${on ? t.text.accent : t.border.default}`,
        background: t.bg.base,
        color: on ? t.text.accent : off ? t.text.tertiary : t.text.primary,
        fontFamily: t.font.family,
        fontSize: 14,
        fontWeight: on ? 600 : 400,
        cursor: off ? 'default' : 'pointer',
        opacity: off ? 0.4 : 1,
        whiteSpace: 'normal',
        textAlign: 'left',
        boxSizing: 'border-box',
      }}
    >
      {query ? tagLabel(l, query) : l}
      {n != null && (
        <span
          aria-label={`карточек: ${n}`}
          style={{
            fontSize: 12,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: on ? t.text.accent : n ? t.text.tertiary : t.border.default,
          }}
        >
          {n}
        </span>
      )}
      {x && (
        <span aria-hidden style={{ fontSize: 15, lineHeight: 1 }}>
          ×
        </span>
      )}
    </button>
  );
}
export const COK = ORGG.flatMap((g) => g[2]);
export const COL = new Set<() => void>();
/* 21.11.2026: «Мои интересы» — явный выбор меток «Для кого» и «Тема»: переключатель «Только моё» и звёздочка «Для вас» на карточках, уведомления в Telegram.
   Хранится в localStorage и в Telegram.CloudStorage (у пользователя в Telegram, на всех его устройствах). Обычные «Фильтры» ничего не запоминают. */
export const MYK = 'kz_my_v1';
export type MyN = { vote: boolean; new: boolean; soon: boolean; quiet: boolean; qs: string; qe: string };
// 03.12.2026: наборы «Моих интересов» (до MY_MAX): метки трёх групп «Фильтров» и свой тумблер; старый формат { on, tags } переводится при загрузке
export type MySet = { id: string; w: string[]; t: string[]; c: string[]; on: boolean };
export type MyS = { t: number; sets: MySet[]; n: MyN };
export const MY_MAX = 10;
export const MYL = new Set<() => void>();
export const normQ = (s: string) => s.toLowerCase().replace(/ё/g, 'е');
export function FPill({
  k,
  on,
  c,
  tint,
  set,
  children,
}: {
  k: string;
  on: boolean;
  c: string;
  tint: string;
  set: (k: any) => void;
  children: React.ReactNode;
}) {
  const [h, setH] = useState(false);
  return (
    <button
      data-f={k}
      aria-pressed={on}
      onClick={() => set(k)}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        font: 'inherit',
        color: 'inherit',
        letterSpacing: 'inherit',
        border: 'none',
        margin: '0 1px',
        padding: '1px 7px',
        borderRadius: 9999,
        cursor: 'pointer',
        background: on ? tint : h ? 'rgba(120,120,128,0.12)' : 'transparent',
        boxShadow: on ? `inset 0 0 0 1px ${c}33` : 'none',
        textDecoration: !on && h ? 'underline dotted' : 'none',
        textUnderlineOffset: 3,
        transition: 'background .15s',
      }}
    >
      {children}
    </button>
  );
}

// Счётчик группы учитывает выбор в двух остальных группах.
// Считаем один раз до сортировки и рисования кнопок.
export function countTags(rows: { g?: ZTrip }[], selection: ZSel) {
  const keys = ['w', 't', 'c'];
  const counts: Record<string, Map<string, number>> = { w: new Map(), t: new Map(), c: new Map() };
  const active = keys.filter((k) => selection[k]?.length);
  let total = 0;
  for (const { g } of rows) {
    let failed: string | undefined;
    let multiple = false;
    for (const key of active) {
      const values = g?.[keys.indexOf(key)];
      if (values && selection[key].some((value) => values.includes(value))) continue;
      if (failed) {
        multiple = true;
        break;
      }
      failed = key;
    }
    if (multiple) continue;
    if (!failed) total++;
    if (!g) continue;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (failed && failed !== key) continue;
      const bucket = counts[key];
      const tags = g[i] || [];
      for (let j = 0; j < tags.length; j++) {
        const tag = tags[j];
        if (tags.indexOf(tag) === j) bucket.set(tag, (bucket.get(tag) || 0) + 1);
      }
    }
  }
  return { total, get: (key: string, value: string) => counts[key].get(value) || 0 };
}

export function GroupReset({ label, clear }: { label: string; clear: () => void }) {
  return <button type="button" data-group-reset="" aria-label={'Сбросить группу «' + label + '»'} onClick={clear} />;
}
