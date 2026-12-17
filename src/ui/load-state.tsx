import { useState, useEffect } from 'grok/canvas';
import { DK } from './appearance';
export const GDX: any = (globalThis as any).__GDX || null;
export function useGDV(): number {
  const [v, u] = useState(0);
  useEffect(() => (GDX ? GDX.sub(() => u((x: number) => x + 1)) : undefined), []);
  return v;
}
export function gdNeed(need: string[] | null): null | { err: string | null; mk: string[] } {
  if (!GDX) return null;
  const ms = (need || GDX.M.months).filter((k: string) => (GDX.M.file && GDX.M.file[k]) || GDX.M.months.includes(k));
  GDX.need(ms);
  const miss = ms.filter((k: string) => !GDX.has(k));
  if (!miss.length) return null;
  const e = miss.map((k: string) => GDX.err[k]).find(Boolean);
  return { err: e || null, mk: miss };
}
export function GdWait({ st, t }: { st: { err: string | null; mk: string[] }; t: any }) {
  const MN = [
    'январь',
    'февраль',
    'март',
    'апрель',
    'май',
    'июнь',
    'июль',
    'август',
    'сентябрь',
    'октябрь',
    'ноябрь',
    'декабрь',
  ];
  const ml = st.mk
    .map((k) => {
      const z = k.startsWith('v:') ? k.slice(2) : k;
      return `${MN[+z.slice(0, 2) - 1]} ${z.slice(3)}`;
    })
    .join(', ');
  /* 16.11.2026: ожидание месяца — тот же экран загрузки, что при запуске (значок, полоска, подпись), по центру; появляется через 0,4 с — быстрая загрузка не мигает */
  if (!st.err)
    return (
      <div
        role="status"
        aria-live="polite"
        data-gd-load="wait"
        style={
          {
            minHeight: 'calc(100dvh - 220px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            color: t.text.primary,
            opacity: 0,
            animation: 'gdsh .25s ease .4s forwards',
          } as any
        }
      >
        <style>
          {
            '@keyframes gdsh{to{opacity:1}}@keyframes gdl{0%{left:-40%}100%{left:100%}}[data-gd-load=wait] i{position:relative;display:block;width:120px;height:4px;border-radius:2px;overflow:hidden;background:rgba(10,100,214,.18)}[data-gd-load=wait] i:after{content:"";position:absolute;top:0;bottom:0;width:40%;border-radius:2px;background:#0A64D6;animation:gdl 1.1s ease-in-out infinite}@media (prefers-reduced-motion:reduce){[data-gd-load=wait] i:after{animation:none}}'
          }
        </style>
        <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="4" y="8" width="56" height="52" rx="12" fill="#0A64D6" />
          <rect x="4" y="8" width="56" height="14" rx="12" fill="#0850AE" />
          <rect x="16" y="3" width="6" height="12" rx="3" fill="#0850AE" />
          <rect x="42" y="3" width="6" height="12" rx="3" fill="#0850AE" />
          <text
            x="32"
            y="51"
            textAnchor="middle"
            fontFamily="Georgia,serif"
            fontSize="30"
            fontWeight="700"
            fill="#FFFFFF"
          >
            §
          </text>
        </svg>
        <i />
        <span style={{ fontSize: 14, color: t.text.secondary }}>Загружаю данные: {ml}…</span>
      </div>
    );
  return (
    <div
      role={st.err ? 'alert' : 'status'}
      data-gd-load={st.err ? 'err' : 'wait'}
      style={{
        margin: '16px 0',
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${st.err ? (DK ? 'rgba(255,105,97,0.45)' : '#F0ABAB') : t.border.subtle}`,
        background: st.err ? (DK ? 'rgba(255,69,58,0.12)' : '#FDECEC') : t.bg.subtle,
        color: t.text.primary,
        fontSize: 15,
        lineHeight: 1.45,
      }}
    >
      {st.err ? (
        <>
          <b>Не удалось загрузить данные: {ml}.</b>
          <div style={{ color: t.text.secondary, fontSize: 14, marginTop: 4 }}>
            {st.err}. Календарь за этот период не показан, чтобы не выдавать пустые дни за настоящие.
          </div>
          <button
            type="button"
            onClick={() => GDX.retry(st.mk)}
            style={{
              marginTop: 10,
              minHeight: 40,
              padding: '0 16px',
              borderRadius: 10,
              border: `1px solid ${t.border.default}`,
              background: t.bg.base,
              color: t.text.accent,
              fontFamily: t.font.family,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Повторить
          </button>
        </>
      ) : (
        <>Загружаю данные: {ml}…</>
      )}
    </div>
  );
}
export const liveFresh = (): Set<string> => (GDX && GDX.live ? GDX.live.fresh : new Set());
export const liveAll = (): any[] => (GDX && GDX.live ? GDX.live.items : []);
