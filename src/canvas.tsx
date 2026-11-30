import React from "react";
import { Page, Text, Segmented, Input, Status as Status0, LinkCards, useGrokTheme as useGT0, useState, useMemo, useRef, useEffect, useLayoutEffect, createPortal, flushSync } from 'grok/canvas';
import type { ChangeEvent, CSSProperties, ReactNode, KeyboardEvent as KbEvent } from 'grok/canvas';
import { LIGHT, DARK, SYS_L, SYS_D, INK_L, INK_D, SYS, INK, Exp, DKCSS } from './ui/theme';
import { TG, TG_APP, STATS_URL, NOTIF_UI, tgShare, tgLinkVote, ON_SITE, SITE } from './ui/telegram';
import { THO0, F, DEF, FNAME, gdMk } from './ui/loader';
import { Fr, Vote, nums, NV_STG, nvMix, nvPill, RMO, OBOX, OBODY } from './ui/nv';
import { MON, pendTxt, MONN, dayLabel, FMT, CATS, T300, CATS_S, WORD, pZa, pos, isOff, billNo, normRead, QS, PIN, shareLink, SHARE_PV, qrMatrix, DEP, DEP7, INI_ADD, iniInfo, FT, ftScan, FFULL, rejMot, voteQ, REJ_CATS, REJ_CATS_S, READW, readWord, setOMS, useOMS, TRL, tagSlug, SRCS, pd, fd, calCk, AGSH, VSEL, VSUB, setVsel, useVsel, voteLbl, RD, RSTAT, URLF, stuckFrame, pinCorners, PinSpacer, GEN0, GEN1, GEN2, calGenie } from './ui/misc';
import { ORGI, ORGNM, OMZ, OrgMark, WDN, NEWSU, newsOnly, NSRC, NItem, ORGTY, orgSut, orgWho, orgDayKey, orgIsDoc, orgHasTexts, orgNoText, orgNo, OMD, OMF, OMA, OMMON, OMWD, OMMN, OMMI, OMPL, OMKN, OMKP, omKind, omKP, OMNOM, omCut, omLegal, OMTC, omTitle, omTitle0, OMM, OMS, OML, omMkD, omRng, OMPER, WDF, EMI, WD7, PHItem, KPL, orgKinds, FRO, mqOk, useHSlot, COLS, RES_SKIP, BUDP, ORGK, ORGKG, ORGG, ORGGS, ORGGO, ORGC, ORGGC, grpCol, orgCol, CARDS, WDS, WDL } from './ui/orgs';
import { TRK, readStage, splitTag, Rep, MH, FSub, parseFull, svTop, scrollPar, svScroller, svPin, svBack, useFloat } from './ui/sv';
import { LCUR, lawId, lawSearch, isAct, lawLinks, lawShare, lmname, MPR, plz } from './ui/laws';
import { hlq, ZL, FAV_KEY, FL, lawNo, STAR_Y, NOFAV, zKeyR, qHit, gaTxt, ZChip, COK, COL, MYK, MyN, MyS, MYL, normQ, FPill } from './ui/filters';
import { useEscape } from './ui/layers';
import { useViewport } from './ui/viewport';
import { Guide, GuideBtn } from './ui/guide';
import { DATA, SUM, SHORT_RAW, FULL, TX_RAW, VT, TRACK, BUDGET, DEP_RAW, DEP8, PLAIN, BP, PROC, INFO, LAWS, CAL, RES_T, GOVA, ORG, ORGNEWS, SFM, SFN } from './data';
let DK = false;
function setPal(d: boolean) { DK = d; SYS.splice(0, 4, ...(d ? SYS_D : SYS_L)); INK.splice(0, 4, ...(d ? INK_D : INK_L)); }
const FLASH = () => DK ? 'rgba(64,156,255,0.4)' : 'rgba(10,102,214,0.22)';
function useGrokTheme(): any { const t: any = useGT0(); return { ...t, ...(DK ? DARK : LIGHT), kind: DK ? 'dark' : 'light' }; }
const ADAPT = () => { const P: any = DK ? DARK : LIGHT; const v: any = { base: P.bg.base, subtle: P.bg.subtle, primary: P.text.primary, secondary: P.text.secondary, tertiary: P.text.tertiary }; const r = (a: string, k: string, prop: string, val: string) => `html #root [data-grok-adapt-${a}="${k}"]{${prop}:${val}!important}`; let c = ['base', 'subtle'].map((k) => r('bg', k, 'background-color', v[k])).join('') + ['primary', 'secondary', 'tertiary'].map((k) => r('ink', k, 'color', v[k])).join('') + r('border', 'default', 'border-color', P.border.default) + r('border', 'strong', 'border-color', P.border.default); ['fill', 'stroke', 'stop-color', 'flood-color'].forEach((pr) => { [['paper-base', v.base], ['paper-subtle', v.subtle], ['ink-primary', v.primary], ['ink-secondary', v.secondary], ['ink-tertiary', v.tertiary]].forEach(([k, val]) => { c += r(pr, k, pr, val); }); }); return c; };
 /* 22.11.2026: настройки уведомлений в окне «Мои интересы» скрыты, пока служба уведомлений (bot/worker.mjs) не развернута; включить: NOTIF_UI = true */
if (TG) {
  try { TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes(); } catch (e) {}
  /* 16.11.2026: на телефоне — полноэкранный режим (Bot API 8.0): сверху только кнопки Telegram «Закрыть» и «⋯», как у BotFather;
     шапка сайта опускается на высоту безопасной зоны (--tg-safe-area-inset-top + --tg-content-safe-area-inset-top, их ставит скрипт Telegram) */
  try { if (/^(ios|android)$/.test(TG.platform || '') && TG.isVersionAtLeast && TG.isVersionAtLeast('8.0') && TG.requestFullscreen && !TG.isFullscreen) TG.requestFullscreen(); } catch (e) {}
  try { if (STATS_URL && TG.initData) fetch(`${STATS_URL}/hit`, { method: 'POST', body: TG.initData, keepalive: true }).catch(() => {}); } catch (e) {}
  /* кнопка «Назад» Telegram видна, пока открыто окно карточки, панель фильтров или выбор месяца; нажатие = Escape */
  try {
    let shown = false; const sync = () => { const open = !!document.querySelector('[data-gdwin], [data-zclose], [data-tgback]'); if (open !== shown) { shown = open; try { open ? TG.BackButton.show() : TG.BackButton.hide(); } catch (e) {} } };
    let raf = 0; new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); }).observe(document.body, { childList: true, subtree: true });
    TG.BackButton.onClick(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  } catch (e) {}
  /* внешние ссылки, страницы источников и файлы .ics — во внешнем браузере; t.me — внутри Telegram */
  document.addEventListener('click', (e: any) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') as HTMLAnchorElement | null : null; if (!a) return;
    const href = a.href; if (!/^https?:/.test(href)) return;
    let u: URL; try { u = new URL(href); } catch (er) { return; }
    const ext = u.host !== location.host || a.target === '_blank' || /\.(ics|xml)$/.test(u.pathname);
    if (!ext) return; e.preventDefault(); e.stopPropagation();
    try { u.host === 't.me' ? TG.openTelegramLink(href) : TG.openLink(href); } catch (er) {}
  }, true);
}
function Status({ tone, children, b }: { tone: string; children: React.ReactNode; b?: boolean }) { const ok = tone === 'success'; return <span style={{ border: `1px solid ${DK ? (ok ? 'rgba(48,209,88,0.45)' : 'rgba(255,105,97,0.45)') : (ok ? '#9FD6AE' : '#F0ABAB')}`, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', padding: b ? '2px 8px' : '1px 7px', borderRadius: 9999, fontSize: 12, fontWeight: 600, lineHeight: 1.4, whiteSpace: 'nowrap', background: DK ? (ok ? 'rgba(48,209,88,0.18)' : 'rgba(255,69,58,0.2)') : (ok ? '#E3F4E8' : '#FDE8E8'), color: DK ? (ok ? '#30D158' : '#FF6961') : (ok ? '#1B7A3A' : '#C42B2B') }}>{children}</span>; }

/* 12.11.2026 (п. 10): данные по месяцам. Здесь (канон для конвейера и самодостаточная форма страницы) все данные встроены, GDX = null.
   Сайт собирается из web/gen/app.tsx (pipeline/merge/split_data.mjs): крупные константы данных там берутся из GDX.S — их заполняет
   загрузчик web/gdx.ts из data/*.json (общий core и месяц открытого дня до первой отрисовки, остальные месяцы — когда их открывают). */
const GDX: any = (globalThis as any).__GDX || null;
function useGDV(): number { const [v, u] = useState(0); useEffect(() => (GDX ? GDX.sub(() => u((x: number) => x + 1)) : undefined), []); return v; }
/* need: месяцы ММ.ГГГГ, нужные экрану (null — все). Возвращает null, если всё загружено, иначе { err?, mk[] } для плашки «Загружаю…» / ошибки. */
function gdNeed(need: string[] | null): null | { err: string | null; mk: string[] } { if (!GDX) return null; const ms = (need || GDX.M.months).filter((k: string) => GDX.M.months.includes(k)); GDX.need(ms); const miss = ms.filter((k: string) => !GDX.has(k)); if (!miss.length) return null; const e = miss.map((k: string) => GDX.err[k]).find(Boolean); return { err: e || null, mk: miss }; }
function GdWait({ st, t }: { st: { err: string | null; mk: string[] }; t: any }) { const MN = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']; const ml = st.mk.map((k) => `${MN[+k.slice(0, 2) - 1]} ${k.slice(3)}`).join(', ');
  /* 16.11.2026: ожидание месяца — тот же экран загрузки, что при запуске (значок, полоска, подпись), по центру; появляется через 0,4 с — быстрая загрузка не мигает */
  if (!st.err) return <div role="status" aria-live="polite" data-gd-load="wait" style={{ minHeight: 'calc(100dvh - 220px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, color: t.text.primary, opacity: 0, animation: 'gdsh .25s ease .4s forwards' } as any}>
    <style>{'@keyframes gdsh{to{opacity:1}}@keyframes gdl{0%{left:-40%}100%{left:100%}}[data-gd-load=wait] i{position:relative;display:block;width:120px;height:4px;border-radius:2px;overflow:hidden;background:rgba(10,100,214,.18)}[data-gd-load=wait] i:after{content:"";position:absolute;top:0;bottom:0;width:40%;border-radius:2px;background:#0A64D6;animation:gdl 1.1s ease-in-out infinite}@media (prefers-reduced-motion:reduce){[data-gd-load=wait] i:after{animation:none}}'}</style>
    <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="8" width="56" height="52" rx="12" fill="#0A64D6" /><rect x="4" y="8" width="56" height="14" rx="12" fill="#0850AE" /><rect x="16" y="3" width="6" height="12" rx="3" fill="#0850AE" /><rect x="42" y="3" width="6" height="12" rx="3" fill="#0850AE" /><text x="32" y="51" textAnchor="middle" fontFamily="Georgia,serif" fontSize="30" fontWeight="700" fill="#FFFFFF">§</text></svg>
    <i />
    <span style={{ fontSize: 14, color: t.text.secondary }}>Загружаю данные: {ml}…</span>
  </div>;
  return <div role={st.err ? 'alert' : 'status'} data-gd-load={st.err ? 'err' : 'wait'} style={{ margin: '16px 0', padding: '14px 16px', borderRadius: 12, border: `1px solid ${st.err ? (DK ? 'rgba(255,105,97,0.45)' : '#F0ABAB') : t.border.subtle}`, background: st.err ? (DK ? 'rgba(255,69,58,0.12)' : '#FDECEC') : t.bg.subtle, color: t.text.primary, fontSize: 15, lineHeight: 1.45 }}>
    {st.err ? <><b>Не удалось загрузить данные: {ml}.</b><div style={{ color: t.text.secondary, fontSize: 14, marginTop: 4 }}>{st.err}. Календарь за этот период не показан, чтобы не выдавать пустые дни за настоящие.</div><button type="button" onClick={() => GDX.retry(st.mk)} style={{ marginTop: 10, minHeight: 40, padding: '0 16px', borderRadius: 10, border: `1px solid ${t.border.default}`, background: t.bg.base, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Повторить</button></> : <>Загружаю данные: {ml}…</>}
  </div>; }



const SHORT: Record<string,string> = Object.fromEntries(SHORT_RAW.split('\n').map((l) => l.split('|')));
























































// FULL-END

function parse(raw: string): Vote[] {
  if (!raw) return [];
  return raw.split('\n').map((l) => {
    const p = l.split('|');
    let fr: Record<string, Fr> | null = null;
    if (p[6]) {
      fr = {};
      p[6].split(';').forEach((c, i) => { const [a, s] = c.split(':'); fr![F[i]] = { v: nums(a), size: s ? Number(s) : DEF[F[i]] }; });
    }
    return { id: p[0], doc: p[1], q: SHORT[p[0]] || p[2], full: p[2], reading: p[3], ok: p[4] === '1', total: nums(p[5]), fr };
  });
}
const DAYS = Object.keys(DATA).sort((a, b) => (a.slice(6, 10) + a.slice(3, 5) + a.slice(0, 2)).localeCompare(b.slice(6, 10) + b.slice(3, 5) + b.slice(0, 2)));
/* 14.11.2026 (11Б): будни после последнего собранного дня (последний ключ DATA) и до вчера включительно, не дальше 14 дней — данные за них ещё не пришли.
   В календаре такие дни раньше были обведены пунктиром с подписью «сбор» (с 17.11.2026 без рамки), под календарём — одна строка. Ежедневный прогон дособирает пропуски за 7 дней. */
/* 15.11.2026: день из NV (официально «голосований не было»; в сборке NV влит в SUM с nv: 1) — собран: не «еще собирается», и отсчет идет от него */
/* 16.11.2026: пересчитывается, когда приходит месяц (GDX.onMerge): отметка «голосований не было» лежит в файле месяца — без пересчета день оставался «ещё собирается» */
const calcPend = (): string[] => { const NVD = Object.keys(SUM).filter((k) => (SUM as any)[k] && (SUM as any)[k].nv); const last = [...DAYS, ...NVD].sort((a, b) => (a.slice(6, 10) + a.slice(3, 5) + a.slice(0, 2)).localeCompare(b.slice(6, 10) + b.slice(3, 5) + b.slice(0, 2))).pop(); if (!last) return []; const pd0 = (x: string) => new Date(+x.slice(6, 10), +x.slice(3, 5) - 1, +x.slice(0, 2)); const n0 = new Date(); const t0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate()); const r: string[] = []; for (let d = new Date(pd0(last).getTime() + 864e5); d < t0; d = new Date(d.getTime() + 864e5)) { const ds = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; if (d.getDay() % 6 === 0 || t0.getTime() - d.getTime() > 14 * 864e5 || NVD.includes(ds)) continue; r.push(`${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`); } return r; };
let PEND: string[] = calcPend();
const COUNT: Record<string, number> = Object.fromEntries(DAYS.map((d) => [d, DATA[d] ? DATA[d].split('\n').length : 0]));

const TX: Record<string, { id: string; fmt: string }> = Object.fromEntries(TX_RAW.split('\n').map((l) => { const [b, id, fmt] = l.split('|'); return [b, { id, fmt }]; }));
const card = (t: any) => ({ background: t.bg.base, borderTop: `1px solid ${t.border.subtle}`, borderRight: `1px solid ${t.border.subtle}`, borderBottom: `1px solid ${t.border.subtle}`, borderLeft: `1px solid ${t.border.subtle}`, borderRadius: 16, boxShadow: DK ? 'none' : `0 1px 2px ${t.border.subtle}, 0 8px 24px ${t.border.subtle}` }) as const;
const css = (t: any) => `:root,html,body{color-scheme:${DK ? 'dark' : 'light'}!important;background:${DK ? '#000000' : '#FFFFFF'}!important;color:${DK ? '#F5F5F7' : '#1D1D1F'}}a.gd-lnk{transition:background-color .15s,border-color .15s}a.gd-lnk:hover{background:${t.fill.accentSubtle}!important;border-color:${t.text.accent}!important}a.gd-lnk:focus-visible,button.gd-more:focus-visible{outline:2px solid ${t.text.accent};outline-offset:2px}button.gd-more:hover{border-color:${t.text.accent}!important}@keyframes gdIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}@keyframes gdUp{from{transform:translateY(100%)}to{transform:none}}@keyframes gdPop{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}@keyframes omIn{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}@keyframes omBack{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}@keyframes gdFade{from{opacity:0}to{opacity:1}}.gd-sheet{animation:gdUp .3s cubic-bezier(.2,.8,.2,1)}.gd-pop{animation:gdPop .2s cubic-bezier(.2,.8,.2,1);transform-origin:top left}.gd-fade{animation:gdFade .2s ease}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;transition-duration:1ms!important;scroll-behavior:auto!important}}.gd-anim{animation:gdIn .22s cubic-bezier(.2,.8,.2,1)}[style*="--gd-ga"]{transition:transform .12s ease,box-shadow .12s ease}[style*="--gd-ga"]:active{transform:scale(.97);box-shadow:var(--gd-ga)!important}.gd-row{transition:background-color .15s ease}.gd-chip:hover{filter:brightness(0.95)}.gd-chip:active{transform:scale(0.97)}.gd-row:hover{background-color:${t.bg.subtle}!important}.gd-rw{-webkit-tap-highlight-color:transparent;transition:background-color .15s ease}@media (hover:hover){.gd-rw:hover{background-color:${t.bg.subtle}}.gd-rw:hover .gd-bc{color:${t.text.accent}!important}}.gd-cl2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.gd-cl1{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden}[data-xa] [data-fb],[data-xa] [data-ivs]{position:relative!important;top:auto!important}.gd-bt{-webkit-tap-highlight-color:transparent;transition:background-color .15s ease,border-color .15s ease}.gd-bt:focus-visible{outline:1.5px solid ${t.text.accent}}@media (hover:hover){.gd-bt:hover{background-color:${DK ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.045)'}!important;border-color:${t.border.default}!important}.gd-bt:hover>.gd-bc{color:${t.text.accent}!important}}.gd-tap{transition:background-color .15s ease,opacity .15s}.gd-tap:hover{background-color:${t.bg.subtle}!important}.gd-tap:focus-visible,.gd-row:focus-visible{outline:1.5px solid ${t.text.accent};outline-offset:2px;border-radius:12px}html,body{overflow-anchor:none}[data-mnavbar],[data-myfab],[data-mypop],[data-totop],[data-calfab]{translate:0 var(--gd-kbo,0px)}html[data-kbf] [data-mnavbar],html[data-kbf] [data-myfab],html[data-kbf] [data-mypop],html[data-kbf] [data-totop],html[data-kbf] [data-calfab]{opacity:0!important;transition:none!important;pointer-events:none!important}@media (prefers-reduced-motion: reduce){.gd-anim{animation:none}.gd-row,.gd-tap{transition:none}}`;

const nvStg = (ty: string) => { const k = /^1/.test(ty) ? 'r1' : /^2/.test(ty) ? 'r2' : /^3/.test(ty) ? 'r3' : /ратиф/i.test(ty) ? 'rat' : 'o'; return NV_STG[k][DK ? 1 : 0]; };
const nvSh = () => (DK ? 'rgba(0,0,0,.45)' : 'rgba(20,30,50,.09)');
/* 14.11.2026 (свечение, вариант 2): в светлой теме — узкое (4 px) и средней силы (38%) внутри по всему периметру; в тёмной — как было */
const nvGlow = (c: string) => DK ? `inset 0 0 9px 0 ${nvMix(c, 45)}, inset 0 0 0 1px ${nvMix(c, 45)}, 0 10px 20px ${nvSh()}` : `inset 0 0 4px 0 ${nvMix(c, 38)}, inset 0 0 0 1px ${nvMix(c, 53)}, 0 8px 18px rgba(20,30,50,.08)`;
/* 14.11.2026 (7Б): у плитки при нажатии — вдавливание до 97% и более яркое свечение рамки её цветом (--gd-ga, правило в css) */
const nvGlowA = (c: string) => DK ? `inset 0 0 14px 0 ${nvMix(c, 70)}, inset 0 0 0 2px ${nvMix(c, 80)}, 0 6px 14px ${nvSh()}` : `inset 0 0 7px 0 ${nvMix(c, 55)}, inset 0 0 0 1.5px ${nvMix(c, 75)}, 0 6px 14px rgba(20,30,50,.08)`;
const nvTile = (c?: string): any => ({ ['--gd-ga' as any]: c ? nvGlowA(c) : `0 4px 10px ${nvSh()}`, border: 'none', borderRadius: 18, background: DK ? 'linear-gradient(#262C36,#1A1E25)' : 'linear-gradient(#FFFFFF,#EEF0F4)', boxShadow: c ? nvGlow(c) : `0 10px 20px ${nvSh()}, 0 2px 4px ${nvSh()}`, cursor: 'pointer', WebkitTapHighlightColor: 'transparent', minWidth: 0, boxSizing: 'border-box' });
const nvBlk = (): any => ({ background: DK ? '#262C37' : '#EDF1F7', boxShadow: `inset 0 0 0 1px ${DK ? '#353C49' : '#DCE3EE'}`, border: 'none', borderRadius: 14 });
function NvRing({ n, p, c, size }: { n: string; p: number; c: string; size?: number }) { const z = size || 44; const sw = z > 50 ? 4 : 3; const r = (z - sw) / 2; const C = 2 * Math.PI * r; const q = Math.max(0, Math.min(100, p)) / 100; /* 18.11.2026: кольцо тоньше, с закругленными концами дуги, без острых углов */
  return <span aria-hidden style={{ position: 'relative', width: z, height: z, flex: 'none', display: 'inline-grid', placeItems: 'center' }}><svg width={z} height={z} viewBox={`0 0 ${z} ${z}`} style={{ position: 'absolute', inset: 0 }}><circle cx={z / 2} cy={z / 2} r={r} fill="none" stroke={DK ? '#2C323D' : '#E3E7EE'} strokeWidth={sw} />{q > 0 && <circle cx={z / 2} cy={z / 2} r={r} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${Math.max(0.01, C * q - (q < 1 ? sw * 0.2 : 0))} ${C}`} transform={`rotate(-90 ${z / 2} ${z / 2})`} />}</svg><span style={{ fontSize: z > 50 ? 13 : 10.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums', position: 'relative' }}>{n}</span></span>; }
/* 18.11.2026: общая плитка законопроекта: одна и та же в «Пленарных заседаниях» и в «Работе министерств» (макет 4: этап слева, кольцо справа, название 11,5). nr — вопрос повестки без голосования (пунктир) */
function BillTile({ rc, za, ty, name, meta, nr, onClick, title, attr, star }: { rc?: string; za?: number | null; ty?: string; name: any; meta?: any; nr?: boolean; onClick: () => void; title?: string; attr?: any; star?: boolean }) { const t = useGrokTheme();
  return <div {...attr} className="gd-rw" role="button" tabIndex={0} onClick={onClick} onKeyDown={(k: any) => { if (k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); onClick(); } }} title={title} style={{ ...nvTile(nr ? undefined : rc), ...(nr ? { border: `1px dashed ${DK ? t.border.default : 'rgba(0,0,0,.5)'}` /* 18.11.2026: на светлом фоне пунктир темнее — был почти не виден */, background: 'transparent', boxShadow: 'none' } : {}), position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 6, padding: '10px 10px', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
    <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>{ty ? <span style={nvPill(nvStg(ty))}>{ty}</span> : nr ? <span style={{ display: 'inline-flex', alignItems: 'center', height: 22, padding: '0 9px', borderRadius: 9999, border: `1px solid ${t.border.default}`, color: t.text.secondary, fontSize: 11.5, fontWeight: 600 }}>в повестке</span> : <span />}{za != null && rc ? <NvRing n={String(za)} p={za / 4.5} c={rc} size={34} /> : null}</span>
    <span style={{ fontSize: 12.5, lineHeight: 1.3, fontWeight: 600, color: nr ? t.text.secondary : t.text.primary, overflowWrap: 'anywhere' }}>{name}</span>{meta ? <span style={{ fontSize: 10.5, color: t.text.tertiary }}>{meta}</span> : null}{star ? <span data-mystar="1" style={{ alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, color: t.text.accent, background: nvMix(t.text.accent, 16), borderRadius: 9999, padding: '1px 8px' }}>★ Для вас</span> : null}</div>; }
function NvBadge({ t, c, size }: { t: string; c: string; size?: number }) { const z = size || 46; return <span aria-hidden style={{ width: z, height: z, borderRadius: '50%', flex: 'none', boxSizing: 'border-box', border: `4px solid ${c}`, display: 'grid', placeItems: 'center', background: DK ? '#20252E' : '#FFFFFF' }}><span style={{ fontSize: t.length > 4 ? 8.5 : 11, fontWeight: 700, lineHeight: 1.05, textAlign: 'center', maxWidth: z - 12, overflowWrap: 'anywhere' }}>{t}</span></span>; }
/* 14.11.2026: кружок с датой в окне закона — число и месяц на двух строках («26» / «ноября») */
function NvDate({ d, c }: { d: Date; c: string }) { const mo = MON[d.getMonth()]; return <span aria-hidden style={{ width: 64, height: 64, borderRadius: '50%', flex: 'none', boxSizing: 'border-box', border: `4px solid ${c}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: DK ? '#20252E' : '#FFFFFF', lineHeight: 1 }}><span style={{ fontSize: 19, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{d.getDate()}</span><span style={{ fontSize: mo.length > 6 ? 9 : 10, fontWeight: 600, marginTop: 2 }}>{mo}</span></span>; }
function NvModal({ onClose, c, m, k, children }: { onClose: () => void; c: string; m?: boolean; k?: string; children: any }) {
  const t = useGrokTheme(); const cl = useRef(onClose); cl.current = onClose;
  /* 14.11.2026: лист на телефоне тянется вниз за ползунок (и за любое место, пока содержимое прокручено к началу): всё окно плавно уходит вниз
     вслед за пальцем, фон светлеет; отпустил ниже трети высоты или быстрым движением — окно уезжает и закрывается, иначе возвращается.
     Прокручивается только внутренняя часть, поэтому ползунок и рамка со свечением не «съезжают» внутри окна (резиновая прокрутка iOS). */
  const fr = useRef<HTMLDivElement | null>(null); const wr = useRef<HTMLDivElement | null>(null); const bd = useRef<HTMLDivElement | null>(null);
  /* 14.11.2026: крестик, нажатие на фон и Escape закрывают окно с той же анимацией, что и смахивание: на телефоне лист уезжает вниз, на компьютере окно гаснет */
  const shut = useRef(false); const dismiss = () => { if (shut.current) return; shut.current = true; const f = fr.current; const b = bd.current; const ms = m ? 220 : 150; const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (!f || rm) { cl.current(); return; } if (m) { f.style.transition = `transform ${ms}ms cubic-bezier(.4,0,1,1)`; f.style.transform = `translate3d(0, ${f.offsetHeight + 40}px, 0)`; } else { f.style.transition = `opacity ${ms}ms ease, transform ${ms}ms ease`; f.style.opacity = '0'; f.style.transform = 'scale(.98)'; } if (b) { b.style.transition = `opacity ${ms}ms ease`; b.style.opacity = '0'; } setTimeout(() => cl.current(), ms); };
  useEffect(() => {
    const f0 = fr.current; const w0 = wr.current; if (!m || !f0 || !w0) return; const f: HTMLDivElement = f0; const w: HTMLDivElement = w0;
    /* плавность: положение обновляется раз в кадр (requestAnimationFrame), скорость считается по последним ~80 мс,
       жест из содержимого начинается только если браузер ещё не начал собственную прокрутку (touchmove можно отменить) */
    let st: { y0: number; x0: number; on: boolean; dy: number; pts: [number, number][]; grab: boolean } | null = null; let raf = 0; let want = 0;
    const paint = () => { raf = 0; f.style.transform = want ? `translate3d(0, ${want}px, 0)` : ''; const b = bd.current; if (b) b.style.opacity = String(Math.max(0, 1 - want / Math.max(1, f.offsetHeight))); };
    const put = (dy: number, ms: number) => { if (raf) { cancelAnimationFrame(raf); raf = 0; } const tr = ms ? `transform ${ms}ms cubic-bezier(.22,.9,.3,1)` : 'none'; f.style.transition = tr; const b = bd.current; if (b) b.style.transition = ms ? `opacity ${ms}ms ease-out` : 'none'; want = dy; if (ms) paint(); else raf = requestAnimationFrame(paint); };
    const ts = (e: TouchEvent) => { if (shut.current || e.touches.length !== 1) return; const tg = e.target as HTMLElement; const grab = !!(tg && tg.closest && tg.closest('[data-gdgrab]')); if (!grab && w.scrollTop > 0) return; const sl = window.getSelection && window.getSelection(); if (!grab && sl && String(sl).length) return; const y = e.touches[0].clientY; st = { y0: y, x0: e.touches[0].clientX, on: false, dy: 0, pts: [[Date.now(), y]], grab }; };
    const tm = (e: TouchEvent) => { const d = st; if (!d) return; const y = e.touches[0].clientY; const dy = y - d.y0; const dx = Math.abs(e.touches[0].clientX - d.x0);
      if (!d.on) { if (!e.cancelable) { st = null; return; } if (dy > 4 && dy > dx && (d.grab || w.scrollTop <= 0)) { d.on = true; d.y0 = y - 1; } else if (dy < -3 || dx > 10) { st = null; return; } else { if (d.grab) e.preventDefault(); return; } }
      if (e.cancelable) e.preventDefault(); const now = Date.now(); d.pts.push([now, y]); while (d.pts.length > 2 && now - d.pts[0][0] > 80) d.pts.shift(); d.dy = Math.max(0, y - d.y0); put(d.dy, 0); };
    const te = () => { const d = st; st = null; if (!d || !d.on) return; const h = f.offsetHeight; const p0 = d.pts[0], p1 = d.pts[d.pts.length - 1]; const v = p1 && p0 && p1[0] > p0[0] ? (p1[1] - p0[1]) / (p1[0] - p0[0]) : 0;
      if (d.dy > h * 0.3 || (v > 0.5 && d.dy > 24)) { shut.current = true; const rest = h + 40 - d.dy; const ms = Math.round(Math.min(320, Math.max(160, v > 0.2 ? rest / v : 280))); put(h + 40, ms); setTimeout(() => cl.current(), ms); } else put(0, 260); };
    /* 21.11.2026: «назад» одинаков везде — свайп от левого края окна вправо закрывает окно (как свайп в ленте органа, Esc и «Назад» Telegram) */
    let ex: { x: number; y: number; dx: number } | null = null;
    const es = (e: TouchEvent) => { if (shut.current || e.touches.length !== 1) return; const q = e.touches[0]; const r = f.getBoundingClientRect(); ex = q.clientX - r.left < 26 ? { x: q.clientX, y: q.clientY, dx: 0 } : null; };
    const em = (e: TouchEvent) => { const a = ex; if (!a) return; const q = e.touches[0]; const dx = q.clientX - a.x, dy = q.clientY - a.y; if (dx > 10 && dx > Math.abs(dy) * 1.5) { a.dx = dx; f.style.transition = 'none'; f.style.transform = `translate3d(${Math.min(dx, 120)}px, 0, 0)`; } };
    const ee = () => { const a = ex; ex = null; if (!a) return; if (a.dx > 90 && !shut.current) dismiss(); else if (a.dx) { f.style.transition = 'transform .2s'; f.style.transform = ''; } };
    f.addEventListener('touchstart', es, { passive: true }); f.addEventListener('touchmove', em, { passive: true }); f.addEventListener('touchend', ee); f.addEventListener('touchcancel', ee);
    f.addEventListener('touchstart', ts, { passive: true }); f.addEventListener('touchmove', tm, { passive: false }); f.addEventListener('touchend', te); f.addEventListener('touchcancel', te);
    return () => { if (raf) cancelAnimationFrame(raf); f.removeEventListener('touchstart', ts); f.removeEventListener('touchmove', tm); f.removeEventListener('touchend', te); f.removeEventListener('touchcancel', te); f.removeEventListener('touchstart', es); f.removeEventListener('touchmove', em); f.removeEventListener('touchend', ee); f.removeEventListener('touchcancel', ee); };
  }, [m]);
  useEscape(true, () => dismiss());
  useEffect(() => { const pop = () => cl.current(); window.addEventListener('popstate', pop); const po = document.body.style.overflow; const de = document.documentElement; const pg = de.style.overflowY; const pp = document.body.style.paddingRight; const sw = Math.max(0, window.innerWidth - de.clientWidth); /* 16.11.2026: полоса прокрутки (на компьютере видна всегда, html{overflow-y:scroll}) прячется под окном — отступ того же размера, чтобы страница сзади не сдвигалась */ /* 18.11.2026: на телефоне overflow:hidden на html/body ломает position:sticky в Safari (шапка уезжает вверх, пока открыта карточка) — там страницу удерживает запрет касаний вне карточки (отдельный эффект ниже) */ if (!m) { de.style.overflowY = 'hidden'; document.body.style.overflow = 'hidden'; if (sw) document.body.style.paddingRight = sw + 'px'; } let pushed = false; let pu = ''; try { history.pushState({ ...(history.state || {}), gdm: 1 }, ''); pushed = true; pu = location.href; } catch (e) { /* история недоступна */ } return () => { window.removeEventListener('popstate', pop); document.body.style.overflow = po; document.body.style.paddingRight = pp; de.style.overflowY = pg; /* закрытие окна возвращает историю на шаг назад, только если адрес за время открытия не менялся (иначе фильтры/поиск потеряли бы новый адрес) */ if (pushed) setTimeout(() => { try { if (history.state && history.state.gdm) { if (location.href === pu) { const sr = history.scrollRestoration; const sy = window.scrollY; try { history.scrollRestoration = 'manual'; } catch (e) { /* нет */ } history.back(); setTimeout(() => { if (Math.abs(window.scrollY - sy) > 2) window.scrollTo(0, sy); try { history.scrollRestoration = sr; } catch (e) { /* нет */ } }, 120); } else history.replaceState({ ...history.state, gdm: 0 }, '', location.href); } } catch (e) { /* история недоступна */ } }, 200); /* задержка: сначала успевает обновиться адрес поиска/фильтров */ }; }, []);
  /* 17.11.2026: пока карточка открыта, страница сзади не листается (на iPhone overflow:hidden этого не делает): касание вне прокручиваемой части карточки не двигает страницу */
  useEffect(() => { const tm = (e: TouchEvent) => { const el = e.target as Element | null; if (el && el.closest && el.closest('[data-gdscroll]')) return; if (e.cancelable) e.preventDefault(); }; document.addEventListener('touchmove', tm, { passive: false }); return () => document.removeEventListener('touchmove', tm); }, []);
  /* 18.11.2026: на телефоне пока открыта карточка, шапка («Календарь законов», поиск, «Фильтры») остается видна: окно начинается под ней */
  const [hb, setHb] = useState(0); useLayoutEffect(() => { if (!m) return; const h = document.querySelector('[data-gdbar]') as HTMLElement | null; if (h) { const r = h.getBoundingClientRect(); if (r.bottom > 40 && r.bottom < window.innerHeight * 0.45) setHb(Math.round(r.bottom)); } }, [m]);
  const pad = m ? (hb ? '8px 10px calc(10px + env(safe-area-inset-bottom, 0px))' : 'max(30px, env(safe-area-inset-top, 0px), calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 6px)) 10px calc(10px + env(safe-area-inset-bottom, 0px))') : 24;
  return createPortal(<div data-gdmodal="1" onClick={() => dismiss()} style={{ position: 'fixed', top: m && hb ? hb : 0, left: 0, right: 0, bottom: 0, zIndex: 300, display: 'flex', alignItems: m ? 'flex-end' : 'center', justifyContent: 'center', padding: pad, boxSizing: 'border-box', fontFamily: t.font.family, color: t.text.primary }}>
    <div ref={bd} aria-hidden style={{ position: 'absolute', inset: 0, background: 'rgba(8,12,18,.55)', animation: m && !RMO() ? 'gdFade .3s ease' : undefined }} />
    <div ref={fr} data-gdwin={k || '1'} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className={m ? undefined : 'gd-anim'} style={{ animation: m && !RMO() ? 'gdUp .3s cubic-bezier(.22,.9,.3,1)' : undefined, position: 'relative', width: '100%', maxWidth: m ? undefined : 920, maxHeight: m ? '100%' : 'calc(100vh - 48px)', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: m ? 22 : 20, willChange: m ? 'transform' : undefined, userSelect: 'text', WebkitUserSelect: 'text', WebkitTouchCallout: 'default', background: t.bg.base, boxShadow: DK ? `0 0 22px 2px ${nvMix(c, 30)}, 0 24px 60px rgba(0,0,0,.35)` : `0 24px 60px rgba(0,0,0,.16)` } as any}>
      {m && <div data-gdgrab="1" aria-hidden style={{ flex: '0 0 auto', height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none' } as any}><div style={{ width: 40, height: 5, borderRadius: 3, background: t.border.default }} /></div>}
      <button type="button" data-gdclose="1" aria-label="Закрыть" onClick={() => dismiss()} style={{ position: 'absolute', top: m ? 10 : 12, right: 12, zIndex: 2, width: 32, height: 32, borderRadius: 16, border: 'none', background: 'transparent', color: t.text.secondary, fontSize: 22, lineHeight: 1, cursor: 'pointer' }}>×</button>
      <div ref={wr} data-gdscroll="1" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'none', WebkitOverflowScrolling: 'touch' } as any}>{children}</div>
      {/* 15.11.2026: рамка и свечение — отдельным слоем поверх содержимого: при прокрутке блоки уходят под рамку, а не рисуются поверх нее */}
      <div aria-hidden data-gdrim="1" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none', zIndex: 1, boxShadow: DK ? `inset 0 0 9px 0 ${nvMix(c, 45)}, inset 0 0 0 1.5px ${nvMix(c, 60)}` : `inset 0 0 5px 0 ${nvMix(c, 38)}, inset 0 0 0 1.5px ${nvMix(c, 58)}` }} />
    </div></div>, document.body);
}
function Donut({ v, size, center, sub, nw }: { v: number[]; size: number; center: string; sub?: string; nw?: boolean }) {
  const t = useGrokTheme();
  const d = t.dataviz;
  const colors = SYS; void d;
  const sum = v.reduce((a, b) => a + b, 0) || 1;
  let off = 0;
  const pt = (f: number, rad: number) => { const a = f * 2 * Math.PI - Math.PI / 2; return `${(50 + rad * Math.cos(a)).toFixed(3)} ${(50 + rad * Math.sin(a)).toFixed(3)}`; };
  const arc = (f0: number, f1: number) => { const big = f1 - f0 > 0.5 ? 1 : 0; return `M ${pt(f0, 47)} A 47 47 0 ${big} 1 ${pt(f1, 47)} L ${pt(f1, 33)} A 33 33 0 ${big} 0 ${pt(f0, 33)} Z`; };
  return (
    <svg viewBox="0 0 100 100" style={{ width: '100%', maxWidth: size, display: 'block', margin: '0 auto' }}>
      <title>{CATS.map((name, i) => `${name}: ${v[i]}`).join('\n')}</title>
      <path d={arc(0, 0.99999)} style={{ fill: t.border.subtle }} />
      {v.map((x, i) => {
        if (!x) return null;
        const a0 = off / sum;
        off += x;
        const a1 = Math.min(off / sum, 0.99999);
        return <path key={i} d={arc(a0, a1)} style={{ fill: colors[i] }} />;
      })}
      <text x="50" y={sub ? (nw && sub === 'за' ? 48 : 50) : 55} textAnchor="middle" fontSize="16" fontWeight={600} style={{ fill: t.text.primary, fontFamily: t.font.family }}>{center}</text>
      {sub && <text x="50" y={nw && sub === 'за' ? 64 : 63} textAnchor="middle" fontSize={nw && sub === 'за' ? 11 : 8} fontWeight={nw && sub === 'за' ? 600 : 400} style={{ fill: t.text.secondary, fontFamily: t.font.family }}>{sub}</text>}
    </svg>
  );
}

function Key() {
  const t = useGrokTheme();
  const d = t.dataviz;
  const colors = SYS; void d;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', marginBottom: 8, fontSize: t.font.caption.fontSize, color: t.text.secondary }}>
      {CATS.map((name, i) => (
        <span key={name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9999, background: colors[i], display: 'inline-block' }} />
          {name}
        </span>
      ))}
    </div>
  );
}

function NumRow({ v, m }: { v: number[]; m?: boolean }) {
  const t = useGrokTheme();
  // t315: never wrap digits (iPhone was splitting 324→32/4). nowrap + keep-all; on mobile shrink gap/font and allow row wider than donut, centered.
  const gap = m ? 4 : 6;
  const fs = m ? 9 : t.font.caption.fontSize;
  return (
    <div style={{ display: 'flex', flexWrap: 'nowrap', justifyContent: 'center', alignItems: 'center', gap, fontFamily: t.font.mono, fontSize: fs, fontWeight: 700, marginTop: 6, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', width: 'max-content', maxWidth: 'none', marginLeft: 'auto', marginRight: 'auto', wordBreak: 'keep-all', overflowWrap: 'normal' }}>
      {v.map((x, i) => <span key={i} style={{ color: SYS[i], whiteSpace: 'nowrap', wordBreak: 'keep-all', flex: 'none', display: 'inline-block' }}>{String(x)}</span>)}
    </div>
  );
}

 /* 18.11.2026: мвд.рф — официальный сайт МВД */

function Bar({ v }: { v: number[] }) {
  const t = useGrokTheme();
  const d = t.dataviz;
  const colors = SYS; void d;
  const s = v.reduce((a, b) => a + b, 0) || 1;
  return (
    <div style={{ display: 'flex', height: 8, borderRadius: 9999, overflow: 'hidden', background: t.border.subtle }}>
      {v.map((x, i) => x ? <div key={i} style={{ width: `${(x / s) * 100}%`, background: colors[i] }} /> : null)}
    </div>
  );
}



/* 12.11.2026: путь закона для законопроектов 10–11.11.2026, у которых его не было (история sozd.duma.gov.ru). */

function cardLink(day: string, id: string) { const l = String((DATA as any)[day] || '').split('\n').find((x) => x.split('|')[0] === String(id)); const f = l ? l.split('|') : []; return f.length >= 6 && /^\d+-\d+$/.test(f[1] || '') ? `${SITE}/v/${id}/?p=${SHARE_PV}` : shareLink(day, id); }
let DEEP: string | null = QS ? QS.get('v') : null;
const DLD: string | null = QS && QS.get('d') && QS.get('v') && DATA[QS.get('d')!] ? QS.get('d') : null;
const DLB: string | null = DLD ? ((DATA[DLD].split('\n').find((l) => l.split('|')[0] === PIN) || '').split('|')[1] || null) : null;
const DLK: string | null = DLB && /^\d+-\d+$/.test(DLB) ? DLD! + DLB : null;
/* 12.11.2026, правило 11: ссылка «Поделиться» (?d=&v=) на голосование по законопроекту открывает карточку законопроекта в календаре.
   Раньше выравнивал Panel по DEEP (scrollIntoView блока внутри карточки) — экран оказывался на середине карточки, а для 2-го/3-го голосования того же законопроекта не прокручивал вовсе.
   Теперь DEEP для этого пути гасим, а прокручиваем к началу карточки [data-ivk]: её верх ставим ровно туда, где прилипает её шапка (под шапкой сайта, строкой дня и фильтрами),
   и повторяем выравнивание, пока раскрытие/подгрузка меняют высоту выше карточки; любое действие пользователя (колесо, касание, клавиша) выравнивание останавливает. */
if (DLK) DEEP = null;
let DLA = !!DLK;
/* 22.11.2026: ссылка на карточку (?d=&v= или startapp) используется один раз: когда раздел с карточкой уже открылся, при следующих открытиях разделов (вкладки, возврат) карточка заново не появляется */
let DLU = false; const dlk = (): string | null => (DLU ? null : DLK); const dld = (): string | null => (DLU ? null : DLD); const dlb = (): string | null => (DLU ? null : DLB);
const alignDeep = (k: string) => {
  if (typeof window === 'undefined') return;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  let stop = false; const st = () => { stop = true; }; const evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  evs.forEach((e) => window.addEventListener(e, st, { passive: true }));
  const go = () => {
    if (stop) return; const w = document.querySelector(`[data-ivk="${k}"]`) as HTMLElement | null; if (!w) return;
    const hd = w.querySelector('[data-ivs]') as HTMLElement | null;
    let off = hd ? parseFloat(getComputedStyle(hd).top) : NaN;
    if (isNaN(off)) { const c = w.closest('[id^="ev-"]') as HTMLElement | null; const num = (el: Element, n: string, d: number) => { const q = parseFloat(getComputedStyle(el).getPropertyValue(n)); return isNaN(q) ? d : q; }; off = num(document.documentElement, '--gd-top', 0) + (c ? num(c, '--gd-dh', 45) + num(c, '--gd-fb', 0) : 0) + 5; }
    const dy = w.getBoundingClientRect().top - off * GZ; if (Math.abs(dy) > 2) window.scrollTo(0, Math.max(0, window.scrollY + dy));
  };
  requestAnimationFrame(() => requestAnimationFrame(go)); [120, 300, 600, 1000, 1500, 2200, 3000].forEach((ms) => setTimeout(go, ms));
  setTimeout(() => evs.forEach((e) => window.removeEventListener(e, st)), 3100);
};
// Фракции депутатов VIII созыва (источник: ru.wikipedia «Список депутатов ГД РФ VIII созыва», текущий состав по фракциям; пока только инициаторы 1082581-8)

for (const [f, l] of Object.entries(DEP_RAW)) for (const k of l.split(',')) DEP[k.replace(/ё/g, 'е')] = f;

let GZ = 1;
const revealCard = (id: string, again = true) => {
  if (again) setTimeout(() => revealCard(id, false), 160);
  const wr = document.querySelector(`[data-vid="${id}"]`) as HTMLElement | null; const row = wr && wr.firstElementChild as HTMLElement | null; if (!wr || !row) return;
  let bx = wr.parentElement; while (bx && bx !== document.body) { const o = getComputedStyle(bx).overflowY; if ((o === 'auto' || o === 'scroll') && bx.scrollHeight > bx.clientHeight) break; bx = bx.parentElement; }
  const bar = document.querySelector('[data-gdbar]') as HTMLElement | null; const barB = () => { if (!bar) return 0; const r = bar.getBoundingClientRect(); return r.top <= 1 && r.height > 0 ? r.bottom : 0; };
  if (bx && bx !== document.body) { const d = bx.getBoundingClientRect().top - barB(); if (d < -1) { window.scrollBy(0, d); return; } const hd = bx.querySelector('[data-colhead]') as HTMLElement | null; bx.scrollTop += (wr.getBoundingClientRect().top - Math.max(bx.getBoundingClientRect().top, barB())) / GZ - (hd ? hd.offsetHeight : 0); }
  else { const tp = Math.max(barB(), parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0); window.scrollBy(0, wr.getBoundingClientRect().top - tp); }
};
const iniMixed = (s: string): any => { const rows: any[] = []; s.split(/;\s*/).forEach((seg, k) => { const mm = seg.match(/^(Депутаты Государственной Думы|Депутат Государственной Думы|Сенаторы Российской Федерации|Сенатор Российской Федерации)[\s,:]*/); const body = mm ? seg.slice(mm[0].length) : seg; if (mm && /^Депутат/.test(mm[1])) { const w = withParty(body); rows.push(<span key={k}>{w}</span>); } else rows.push(<span key={k}>{mm && <b style={{ color: (DK ? '#409CFF' : 'rgb(10,100,214)') }}>{mm[1].replace(' Российской Федерации', '')}: </b>}{body}</span>); }); return <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{rows}</span>; };
const withParty = (s?: string, cv?: string): any => { if (!s) return s; const re = /((?:[А-ЯЁ]\.\s?){1,2})([А-ЯЁ][а-яё]+(?:-[А-ЯЁ][а-яё]+)?)/g; const g: Record<string, string[]> = {}; let first = -1, hit = false, mm: RegExpExecArray | null; while ((mm = re.exec(s))) { if (first < 0) first = mm.index; const io = mm[1].replace(/\s/g, ''); const nk = (mm[2] + ' ' + io).replace(/ё/g, 'е'); const p = cv === '7' ? DEP7[nk] || DEP[nk] : DEP[nk] || DEP8[nk]; if (p) hit = true; (g[p || ''] = g[p || ''] || []).push(io + ' ' + mm[2]); } if (!hit) return s; const pre = s.slice(0, first).replace(/[\s,:]+$/, ''); return <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{pre && <span>{pre}</span>}{Object.entries(g).map(([p, l]) => <span key={p}>{p && <b style={{ color: (DK ? '#409CFF' : 'rgb(10,100,214)') }}>{p}: </b>}{l.join(', ')}</span>)}</span>; };
const iniView = (s?: string, b?: string): [string, any] | null => {
  const r = iniInfo(s); if (!r) return null;
  if (r.solo) return [r.label, '\u00a0'];
  const B = (x: string) => <b style={{ color: (DK ? '#409CFF' : 'rgb(10,100,214)') }}>{x}: </b>;
  const rows: any[] = [];
  r.segs.forEach((g, k) => {
    if (g.k === 'dep') rows.push(<span key={k}>{withParty(g.body, (b || '').split('-')[1])}</span>);
    else if (g.k === 'sen') rows.push(<span key={k}>{B(g.pl ? 'Сенаторы' : 'Сенатор')}{g.body}</span>);
    else g.orgs.forEach((o, j) => rows.push(<span key={k + '-' + j}>{o}</span>));
  });
  return [r.label, <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{rows}</span>];
};



/* 12.11.2026: «Суть» и «Кого коснётся» для законопроектов 10–11.11.2026 — по пояснительным запискам и официальным названиям на sozd.duma.gov.ru (ничего не добавлено сверх документов). */



/* 13.11.2026: инициатор и ответственный комитет со страницы законопроекта на sozd.duma.gov.ru (pipeline/collect/track.py) — подставляются, где в INFO их нет */

 let ftDone = false;
function fullT(b: string | null | undefined, ...c: (string | undefined)[]): string { const cs = c.filter(Boolean) as string[]; const ok = cs.find((x) => !/(…|\.\.\.)$/.test(x)); if (ok) return ok; if (!ftDone) { ftDone = true; try { ftScan(CAL); } catch (e) {} } return (b && FT[b]) || cs[0] || ''; }
/* «Суть» / «Кого коснётся» законопроекта из уже имеющихся текстов PLAIN по другим голосованиям того же законопроекта (ничего не дописывается). */
let PLB: Record<string, { sut?: string[]; who?: string }> | null = null;
function plainBill(b: string): { sut?: string[]; who?: string } { if (!PLB) { PLB = {}; for (const d of Object.keys(DATA)) for (const l of (DATA[d] || '').split('\n')) { const p = l.split('|'); const q = PLAIN[p[0]]; const bn = p[1] ? billNo(p[1]) : null; if (!q || !bn || /^Таблица поправок/.test(SHORT[p[0]] || '')) continue; const o = (PLB[bn] = PLB[bn] || {}); if (!o.sut && q.sut && q.sut.length) o.sut = q.sut; if (!o.who && q.who) o.who = q.who; } } return PLB[b] || {}; }
function cardText(v: Vote, day: string) {
  const b = billNo(v.doc);
  const pl = PLAIN[v.id] || {}; const bpx = BP[b || ''] || {}; const inf = INFO[b || ''] || {}; const pr = PROC[v.id];
  const isOrder = !b && /порядка работы/.test(v.full);
  const r = normRead(v.reading);
  const title = fullT(b, pl.title, inf.t, v.full);
  const pb = b ? plainBill(b) : {};
  const sut = pl.sut || bpx.sut || (pr ? [pr[0]] : null) || (isOrder ? [`Депутаты утвердили перечень и очередность вопросов заседания ${day}.`] : null) || (inf.sut && inf.sut.length ? inf.sut : null) || pb.sut || null;
  const who = pl.who || bpx.who || (pr ? pr[1] : null) || (isOrder ? 'Депутатов и авторов законопроектов из повестки.' : null) || pb.who || null;
  let next: string[] = [];
  if (pl.next) next = [pl.next];
  else if (v.ok) {
    if (isOrder) next = [r === 'за основу' ? 'Затем порядок работы голосуется в целом.' : 'Депутаты рассматривают вопросы в утвержденном порядке.'];
    else if (/способ голос/.test(v.reading)) next = ['Затем депутаты голосуют по существу вопроса.'];
    else if (r === '1-е') next = ['Законопроект переходит ко второму чтению.', ...(inf.am ? [`Поправки ко второму чтению принимаются до ${inf.am}.`] : [])];
    else if (r === '2-е') next = ['Законопроект переходит к третьему чтению.'];
    else if (/принятые поправки/.test(v.reading)) next = ['Поправки из этой таблицы включаются в текст законопроекта.'];
    else if (/отклон[её]нные поправки/.test(v.reading)) next = ['Поправки из этой таблицы в законопроект не включаются.'];
    else if (r === '3-е' || (b && /^О ратификации/.test(title))) next = ['Закон направляется в Совет Федерации.'];
    else if (/^1(4664|4596|4329|4577|4590)-9$/.test(b || '')) next = ['Президент подписал указ о назначении — об этом сообщил сайт Государственной Думы.'];
    else if ((!b || /-9$/.test(b)) && (r === '—' || r === 'процедура')) next = ['Постановление Государственной Думы вступает в силу со дня принятия.'];
  } else if (rejMot(v)) {
    const need = /федеральн\S* конституционн/i.test(title) ? 300 : 226;
    const g2: Record<string, string[]> = { za: [], pr: [], ng: [] };
    for (const k of ['ЕР', 'КПРФ', 'ЛДПР', 'НЛ', 'СРЗП']) { const f = (v.fr as any)?.[k]; if (!f || !f.size) continue; const [z, p, , n] = f.v; if (z > f.size / 2) g2.za.push(FFULL[k]); else if (p > f.size / 2) g2.pr.push(FFULL[k]); else if (n >= f.size / 2) g2.ng.push(FFULL[k]); }
    const jn = (a: string[]) => a.length > 1 ? a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1] : a[0];
    const rw = /2/.test(v.reading || '') ? ' во втором чтении' : /1/.test(v.reading || '') ? ' в первом чтении' : '';
    next = [`Госдума проголосовала за отклонение законопроекта${rw}: «за отклонение» — ${v.total[0]}, «против» — ${v.total[1]} (нужно не менее ${need}). Работа над законопроектом прекращается.`,
      [g2.za.length ? `За отклонение — ${g2.za.length > 1 ? 'фракции' : 'фракция'} ${jn(g2.za)}` : '', g2.pr.length ? `против отклонения — ${jn(g2.pr)}` : '', g2.ng.length ? `не голосовали — ${jn(g2.ng)}` : ''].filter(Boolean).join('; ') + '.'].filter((x) => x && x !== '.');
  } else {
    const need = /федеральн\S* конституционн/i.test(title) ? 300 : 226;
    const gs: Record<string, string[]> = { za: [], pr: [], ng: [] };
    for (const k of ['ЕР', 'КПРФ', 'ЛДПР', 'НЛ', 'СРЗП']) { const f = (v.fr as any)?.[k]; if (!f || !f.size) continue; const [z, p, , n] = f.v; if (z > f.size / 2) gs.za.push(FFULL[k]); else if (n >= f.size / 2) gs.ng.push(FFULL[k]); else if (p > f.size / 2) gs.pr.push(FFULL[k]); }
    const jn = (a: string[]) => a.length > 1 ? a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1] : a[0];
    next = [`Для принятия нужно не менее ${need} голосов «за», получено ${v.total[0]}.`, [gs.za.length ? `Поддержали ${gs.za.length > 1 ? 'фракции' : 'фракция'} ${jn(gs.za)}` : '', gs.pr.length ? `против ${gs.pr.length > 1 ? 'голосовали фракции' : 'голосовала фракция'} ${jn(gs.pr)}` : '', gs.ng.length ? `большинство депутатов ${gs.ng.length > 1 ? 'фракций' : 'фракции'} ${jn(gs.ng)} не голосовали` : ''].filter(Boolean).join('; ').replace(/^./, (c) => c.toUpperCase()) + '.'].filter((x) => x !== '.');
  }
  const bs = bpx.bs && bpx.bs.length ? bpx.bs : null;
  return { sut, who, next, bs };
}
function drawCards(v: Vote, day: string): HTMLCanvasElement[] {
  const W = 1080, H = 1920, L = 80, TOP = 290, RFULL = 1000, RLOW = 915, RY = 1200;
  const FF = 'Inter, "Segoe UI", Roboto, "Helvetica Neue", Arial, "DejaVu Sans", sans-serif';
  const BL = 'rgb(10,100,214)', GRB = 'rgb(236,238,242)', TXC = 'rgb(20,20,24)', MU = 'rgb(110,112,120)';
  const COLS4 = ['#34C759', '#FF3B30', '#FF9F0A', '#9A9AA1'];
  const pl = PLAIN[v.id] || {};
  const inf = INFO[billNo(v.doc) || ''] || {};
  const title = fullT(billNo(v.doc), pl.title, inf.t, v.full); const rjm = rejMot(v);
  const rw = readWord(v.reading);
  const bn = billNo(v.doc);
  const dt = new Date(+day.slice(6, 10), +day.slice(3, 5) - 1, +day.slice(0, 2));
  const ds = `${dt.getDate()} ${MON[dt.getMonth()]} ${dt.getFullYear()}`, wd = WDN[dt.getDay()];
  const rlim = (y: number) => (y < RY ? RFULL : RLOW);
  const nw = T300.has(day);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.textBaseline = 'top'; return [c, x] as const; };
  const rr = (x: CanvasRenderingContext2D, a: number, b: number, c: number, d: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); (x as any).roundRect ? (x as any).roundRect(a, b, c - a, d - b, r) : x.rect(a, b, c - a, d - b); x.fill(); };
  const fnt = (x: CanvasRenderingContext2D, s: number, w = 400) => { x.font = `${w} ${s}px ${FF}`; };
  const tx = (x: CanvasRenderingContext2D, s: string, a: number, b: number, sz: number, w: number, col: string) => { fnt(x, sz, w); x.fillStyle = col; x.fillText(s, a, b); return x.measureText(s).width; };
  const ct = (x: CanvasRenderingContext2D, s: string, cx: number, b: number, sz: number, w: number, col: string) => { fnt(x, sz, w); x.fillStyle = col; x.fillText(s, cx - x.measureText(s).width / 2, b); };
  const capMid = (x: CanvasRenderingContext2D, top: number, sz: number, w: number) => { fnt(x, sz, w); const m = x.measureText('Н'); return top + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; };
  const ctMid = (x: CanvasRenderingContext2D, s: string, cx: number, cy: number, sz: number, w: number, col: string) => {
    fnt(x, sz, w);
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    const m = x.measureText(s);
    const asc = m.actualBoundingBoxAscent || sz * 0.8;
    const desc = m.actualBoundingBoxDescent || sz * 0.2;
    const gw = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width);
    // true ink-box centre at (cx, cy)
    x.fillStyle = col;
    x.fillText(s, cx - gw / 2 + (m.actualBoundingBoxLeft || 0), cy + (asc - desc) / 2);
    x.textAlign = 'start';
    x.textBaseline = 'top';
  };
  const frCounts = (x: CanvasRenderingContext2D, vv: number[], cx: number, cy: number, r: number) => { const parts = vv.map(String); fnt(x, 22, 800); const gap = 8; const ws = parts.map((s) => x.measureText(s).width); let xx = cx - (ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1)) / 2; const y = cy + r + 16; parts.forEach((s, j) => { x.fillStyle = COLS4[j]; x.globalAlpha = 1; x.fillText(s, xx, y); xx += ws[j] + gap; }); };
  const pill = (x: CanvasRenderingContext2D, s: string, bx: number, cy: number, h: number, sz: number, padX: number, minW: number, bg: string, col: string) => { fnt(x, sz, 800); const m = x.measureText(s), mc = x.measureText('Н'); const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; const pw = Math.max(minW, Math.round(gw + padX * 2)); rr(x, bx, cy - h / 2, bx + pw, cy + h / 2, h / 2, bg); x.fillStyle = col; x.fillText(s, bx + pw / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy + (mc.actualBoundingBoxAscent - mc.actualBoundingBoxDescent) / 2); return pw; };
  const wrap = (x: CanvasRenderingContext2D, s: string, mw: number) => { const out: string[] = []; let line = ''; for (const w of s.split(' ')) { const t = (line + ' ' + w).trim(); if (x.measureText(t).width <= mw) line = t; else { if (line) out.push(line); line = w; } } out.push(line); return out; };
  const header = (x: CanvasRenderingContext2D) => {
    // title+date LEFT; two QR codes RIGHT, side-by-side, labels under, vertically centered
    rr(x, L, TOP, RFULL, TOP + 230, 30, GRB);
    tx(x, 'РАБОТА ГОСДУМЫ', L + 34, TOP + 30, 40, 800, TXC); tx(x, 'И ПРАВИТЕЛЬСТВА', L + 34, TOP + 78, 40, 800, TXC);
    const dw = tx(x, ds + ' ', L + 34, TOP + 150, 38, 800, TXC); tx(x, wd, L + 34 + dw, TOP + 150, 38, 400, MU);
    const qrs: [string, string][] = [...(bn ? [['Законопроект', `https://sozd.duma.gov.ru/bill/${bn}`] as [string, string]] : []), ['Голосование', `http://vote.duma.gov.ru/vote/${v.id}`]];
    { const box = 166, qr = 140, gap = 24; const block = qrs.length * box + (qrs.length - 1) * gap;
      const right = L + Math.round((RFULL - L) * 0.52); const x0 = right + Math.round((RFULL - 20 - right - block) / 2);
      qrs.forEach(([lab, u], k) => {
        const qx = x0 + k * (box + gap); const pad = (box - qr) / 2;
        rr(x, qx, TOP + 22, qx + box, TOP + 188, 16, '#FFFFFF');
        const M = qrMatrix(u); const n = M.length + 2, s = qr / n; x.fillStyle = BL;
        const ox = qx + pad, oy = TOP + 22 + pad;
        M.forEach((row, r) => row.forEach((on, c) => { if (on) x.fillRect(Math.floor(ox + (c + 1) * s), Math.floor(oy + (r + 1) * s), Math.ceil(s), Math.ceil(s)); }));
        ct(x, lab, qx + box / 2, TOP + 196, 21, 800, BL);
      }); }
    return TOP + 270;
  };
  const pillC = v.ok ? ['rgb(220,245,226)', 'rgb(30,140,60)'] : ['rgb(253,228,228)', 'rgb(200,30,30)'];
  const pillT = v.ok ? 'ПРИНЯТ' : 'ОТКЛОНЕН';
  const donut = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, w: number, vals: number[]) => { const tot = vals.reduce((a, b) => a + b, 0); x.lineWidth = w; const rm = r - w / 2; if (!tot) { x.strokeStyle = COLS4[3]; x.beginPath(); x.arc(cx, cy, rm, 0, Math.PI * 2); x.stroke(); return; } let a = -Math.PI / 2; vals.forEach((n, i) => { if (!n) return; const e = a + (n / tot) * Math.PI * 2; x.strokeStyle = COLS4[i]; x.beginPath(); x.arc(cx, cy, rm, a, e); x.stroke(); a = e; }); };
  // card 1
  const [c1, x1] = mk(); let y = header(x1);
  fnt(x1, 50, 800); const tl = wrap(x1, v.q, RFULL - L - 280);
  tl.forEach((l, i) => { tx(x1, l, L, y, 50, 800, TXC); if (i === tl.length - 1) { fnt(x1, 50, 800); const bx = L + x1.measureText(l).width + 28; pill(x1, pillT, bx, capMid(x1, y, 50, 800), 62, 34, 32, 250, pillC[0], pillC[1]); } y += 64; });
  y += 20;
  fnt(x1, 30, 400); let fl = wrap(x1, title, RFULL - L); if (fl.length > 6) { fl = fl.slice(0, 6); fl[5] = fl[5].replace(/[\s,.;:]*\S*$/, '') + '…'; }   fl.forEach((l) => { tx(x1, l, L, y, 30, 400, MU); y += 40; });
  y += 18; tx(x1, [bn ? `№ ${bn}` : '', rw].filter(Boolean).join(' · '), L, y + 11, 26, 500, MU); y += 90;
  if (nw) {
    const SC = SYS_L;
    const bx0 = L, bx1 = RFULL, by0 = y - 10; rr(x1, bx0, by0, bx1, by0 + (v.fr ? 760 : 380), 28, 'rgb(246,247,249)');
    let yy0 = by0 + 30; tx(x1, 'ИТОГИ И ПО ФРАКЦИЯМ', bx0 + 34, yy0, 26, 800, BL); yy0 += 50;
    { let lx = bx0 + 34; (rjm ? REJ_CATS_S : CATS_S).forEach((n, i) => { x1.fillStyle = COLS4[i]; x1.beginPath(); x1.arc(lx + 10, yy0 + 15, 10, 0, Math.PI * 2); x1.fill(); const w = tx(x1, n, lx + 28, yy0, 28, 400, MU); lx += 28 + w + 34; }); }
    yy0 += 60;
    { const cx = bx0 + 34 + 130, cy = yy0 + 130; donut(x1, cx, cy, 130, 38, v.total); ct(x1, String(v.total[0]), cx, cy - 52, 68, 800, TXC); ct(x1, rjm ? 'за откл.' : 'за', cx, cy + 24, 38, 700, MU);
      const lx = bx0 + 360, rx = bx1 - 40;
      (rjm ? REJ_CATS_S : CATS_S).forEach((n, i) => { const yy = yy0 + 22 + i * 62; x1.fillStyle = COLS4[i]; x1.beginPath(); x1.arc(lx + 11, yy + 21, 11, 0, Math.PI * 2); x1.fill(); tx(x1, n, lx + 40, yy, 36, 400, MU); const s = String(v.total[i]); fnt(x1, 40, 800); tx(x1, s, rx - x1.measureText(s).width, yy - 2, 40, 800, COLS4[i]); }); }
    yy0 += 290;
    if (v.fr) {
      x1.fillStyle = GRB; x1.fillRect(bx0 + 34, yy0, bx1 - bx0 - 68, 2); yy0 += 30;
      const step = (bx1 - bx0 - 40) / 6;
      F.forEach((n, i) => { const f = v.fr![n]; const cx = bx0 + 20 + step * i + step / 2; const vv = f.v; const sz = f.size || vv.reduce((q, w) => q + w, 0) || 1;
        ct(x1, n, cx, yy0, 30, 800, TXC); ct(x1, `(${f.size})`, cx, yy0 + 38, 22, 400, MU);
        const cy = yy0 + 150; donut(x1, cx, cy, 66, 16, vv); let k = 0; vv.forEach((q, j) => { if (q > vv[k]) k = j; });
        ctMid(x1, `${Math.round((100 * vv[k]) / sz)}%`, cx, cy, 32, 800, TXC);
        frCounts(x1, vv, cx, cy, 66);
      });
    }
    y = by0 + (v.fr ? 760 : 380) + 40;
  } else {
  { const cx = L + 130, cy = y + 130; donut(x1, cx, cy, 125, 40, v.total); ct(x1, String(v.total[0]), cx, cy - 46, 66, 800, TXC); ct(x1, rjm ? 'за откл.' : 'за', cx, cy + 30, 26, 400, MU);
    const lx = L + 320, rx = RFULL - 20;
    (rjm ? REJ_CATS : CATS).forEach((n, i) => { const yy = y + 20 + i * 62; x1.fillStyle = COLS4[i]; x1.beginPath(); x1.arc(lx + 11, yy + 23, 11, 0, Math.PI * 2); x1.fill(); tx(x1, n, lx + 40, yy, 34, 400, TXC); const s = String(v.total[i]); fnt(x1, 38, 800); tx(x1, s, rx - x1.measureText(s).width, yy - 2, 38, 800, COLS4[i]); }); }
  y += 290;
  if (v.fr) {
    x1.fillStyle = GRB; x1.fillRect(L, y - 1, RLOW - L, 2); y += 24;
    tx(x1, 'ПО ФРАКЦИЯМ', L, y, 24, 800, MU); y += 50;
    const step = (RLOW - 5 - L) / 6;
    F.forEach((n, i) => { const f = v.fr![n]; const cx = L + step * i + step / 2; const vv = f.v; const sz = f.size || vv.reduce((a, b) => a + b, 0) || 1;
      ct(x1, n, cx, y, 28, 800, TXC); ct(x1, `(${f.size})`, cx, y + 36, 20, 400, MU);
      const cy = y + 140; donut(x1, cx, cy, 66, 16, vv); let k = 0; vv.forEach((q, j) => { if (q > vv[k]) k = j; });
      ctMid(x1, `${Math.round((100 * vv[k]) / sz)}%`, cx, cy, 32, 800, TXC);
      frCounts(x1, vv, cx, cy, 66);
    });
    y += 290;
  }
  }
  y += 50; tx(x1, 'Календарь законов', L, y, 24, 700, BL);
  // card 2
  const [c2, x2] = mk(); y = header(x2);
  fnt(x2, 50, 800); wrap(x2, v.q, RFULL - L).slice(0, 2).forEach((l) => { tx(x2, l, L, y, 50, 800, TXC); y += 62; }); y += 10;
  const pc2 = y + 23; const pw2 = pill(x2, pillT, L, pc2, 46, 26, 24, 200, pillC[0], pillC[1]);
  fnt(x2, 28, 500); { const mm = x2.measureText('Н'); tx(x2, [`${v.total[0]} за из 450`, rw].filter(Boolean).join(' · '), L + pw2 + 20, pc2 - (mm.actualBoundingBoxDescent - mm.actualBoundingBoxAscent) / 2, 28, 500, MU); } y += 80;
  const tot = v.total[0];
  const ctx = cardText(v, day);
  const secs: [string, string[]][] = [
    ...(ctx.sut ? [['СУТЬ', ctx.sut] as [string, string[]]] : []),
    ...(ctx.who ? [[v.ok ? 'КОГО КОСНЕТСЯ' : 'КОГО КОСНУЛОСЬ БЫ', [ctx.who]] as [string, string[]]] : []),
    ...(ctx.next.length ? [[v.ok ? 'ЧТО ДАЛЬШЕ' : 'ПОЧЕМУ ОТКЛОНИЛИ', ctx.next] as [string, string[]]] : []),
  ];
  // t302: whole blocks only; a block that does not fit moves to the next image
  const out = [c1, c2]; let cx: CanvasRenderingContext2D = x2;
  const LIM = 1740; const yo2 = (q: string) => q.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  const page = (sec: string) => { const [c, x] = mk(); out.push(c); cx = x; y = header(x); fnt(x, 44, 800); wrap(x, v.q, RFULL - L).slice(0, 2).forEach((l) => { tx(x, l, L, y, 44, 800, TXC); y += 56; }); y += 6; const pc = y + 23; const pw = pill(x, pillT, L, pc, 46, 26, 24, 200, pillC[0], pillC[1]); fnt(x, 28, 500); { const mm = x.measureText('Н'); tx(x, [bn ? `№ ${bn}` : '', rw].filter(Boolean).join(' · '), L + pw + 20, pc - (mm.actualBoundingBoxDescent - mm.actualBoundingBoxAscent) / 2, 28, 500, MU); } y += 80; if (sec) { tx(x, sec + ' (ПРОДОЛЖЕНИЕ)', L, y, 27, 800, BL); y += 48; } };
  const W2 = RLOW - L;
  for (const [hd, ps] of secs) {
    ps.forEach((p, pi) => { fnt(cx, 37, 400); const ls = wrap(cx, p, W2); const hh = (pi === 0 ? 48 : 0) + ls.length * 50 + 10; if (y + hh > LIM && y > 700) page(pi === 0 ? '' : hd); if (pi === 0) { tx(cx, hd, L, y, 27, 800, BL); y += 48; } for (const ln of ls) { if (y + 50 > LIM) break; tx(cx, ln, L, y, 37, 400, TXC); y += 50; } y += 10; });
    y += 22;
  }
  if (ctx.bs) {
    const HD = 'ЧТО СЕЙЧАС И ЧТО ПРЕДЛАГАЛОСЬ ИЗМЕНИТЬ';
    page(''); tx(cx, HD, L, y, 27, 800, BL); y += 54;
    ctx.bs.forEach(([was, now], k) => {
      fnt(cx, 34, 400); const rows: [string, string][] = [...wrap(cx, yo2(was), RFULL - L - 40).map((l) => ['Что сейчас:', l] as [string, string]), ...wrap(cx, yo2(now), RFULL - L - 40).map((l) => ['Что предлагалось изменить:', l] as [string, string])];
      const need = 38 * 2 + rows.length * 46 + 40;
      if (k > 0 && y + need > LIM) { page(HD); }
      else if (k > 0) { cx.fillStyle = GRB; cx.fillRect(L, y - 14, RFULL - L, 2); y += 10; }
      let last = '';
      for (const [lab, l] of rows) { if (y + 46 > LIM) break; if (lab !== last) { tx(cx, lab, L, y, 26, 800, MU); y += 38; last = lab; } tx(cx, l, L + 20, y, 34, 400, TXC); y += 46; }
      y += 30;
    });
  }
  out.forEach((c, i) => { if (i < 2) return; const x = c.getContext('2d')!; tx(x, 'Календарь законов', L, 1790, 24, 700, BL); });
  return out;
}
if (typeof window !== 'undefined') (window as any).gdVotePng = (d: string, id: string) => { const v = parse(DATA[d]).find((z) => z.id === id); return v ? drawCards(v, d).map((c) => c.toDataURL('image/png')) : null; };
/* 15.11.2026: под картинками больше нет «Скопировать ссылку на голосование» и адреса — ссылку дает «Поделиться» (на компьютере первой в столбике кнопок, на телефоне внизу карточки). Ранее, 12.11.2026 (правило 11, мобильная версия): на телефоне нет «Скопировать ссылку на голосование» и сырого адреса — ссылку передаёт «Поделиться карточкой» внизу карточки ([data-share-bottom]); на широкой версии всё как прежде (кнопка в ряду ссылок, копирование в «Сохранить карточку»). */
function ShareVote({ v, day, m }: { v: Vote; day: string; m?: boolean }) {
  const t = useGrokTheme();
  const [st, setSt] = useState('');
  const [imgs, setImgs] = useState<string[]>([]); const boxR = useRef<HTMLDivElement | null>(null);
  /* 14.11.2026: картинки кодируются в PNG асинхронно (toBlob + FileReader) и после первой отрисовки окна — раньше синхронный toDataURL держал открытие окна на телефоне ~0,4 с */
  useEffect(() => {
    let alive = true; const tip = m ? 'Нажмите на картинку и удерживайте → «Сохранить изображение»' : 'Правый клик по картинке → «Сохранить изображение как…»';
    const enc = (c: HTMLCanvasElement) => new Promise<string>((ok) => { try { c.toBlob((b) => { if (!b) { ok(c.toDataURL('image/png')); return; } const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => ok(c.toDataURL('image/png')); fr.readAsDataURL(b); }, 'image/png'); } catch (e) { ok(c.toDataURL('image/png')); } });
    const go = () => { if (!alive) return; try { Promise.all(drawCards(v, day).map(enc)).then((u) => { if (alive) { setImgs(u); setSt(tip); } }, () => { if (alive) setSt('Не удалось создать картинки'); }); } catch { setSt('Не удалось создать картинки'); } };
    /* рисуем, только когда блок картинок подходит к экрану (он внизу окна) — открытие окна и прокрутка не ждут рисования */
    let h: any = 0; const ric = (window as any).requestIdleCallback; const later = () => { h = ric ? ric(go, { timeout: 500 }) : setTimeout(go, 50); };
    const el = boxR.current; let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io && io.disconnect(); io = null; later(); } }, { rootMargin: '400px 0px' }); io.observe(el); } else later();
    return () => { alive = false; if (io) io.disconnect(); const cic = (window as any).cancelIdleCallback; if (ric && cic && h) cic(h); else clearTimeout(h); };
  }, [v.id, day]);
  return (
    <div ref={boxR} data-shvote="1" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', margin: m ? '10px 0 0' : '6px 0 0', scrollMarginTop: 12 }}>
      {m && <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: (DK ? '#409CFF' : 'rgb(10,100,214)') }}>Сохранить карточку</span>}
      {st && !TG && <span style={{ fontSize: 12, color: t.text.secondary }}>{st}</span>}
      {TG && imgs.length > 0 && <button type="button" data-tgsave="1" onClick={() => { try { TG.openLink(shareLink(day, v.id)); } catch (e) {} }} style={{ border: 'none', borderRadius: 9999, padding: '6px 12px', background: t.fill.accentSubtle, color: t.text.accent, fontFamily: t.font.family, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Открыть в браузере, чтобы сохранить картинки ↗</button>}
      {imgs.length > 0 && <div className={imgs.length > 2 ? 'gd-hs' : undefined} style={{ display: 'flex', flexWrap: 'nowrap', overflowX: imgs.length > 2 && m ? 'auto' : undefined, gap: m ? 8 : 12, width: '100%', marginTop: 6 }}>{imgs.map((u, i) => <figure key={i} style={{ margin: 0, flex: imgs.length > 2 && m ? '0 0 46%' : '1 1 0', maxWidth: m ? undefined : 420, minWidth: 0 }}><img src={u} alt={`Картинка ${i + 1}: ${v.q.slice(0, 80)}`} style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 10, border: `1px solid ${t.border.subtle}`, WebkitTouchCallout: 'default', userSelect: 'auto' } as any} /><figcaption style={{ fontSize: 12, color: t.text.tertiary, marginTop: 4 }}>Картинка {i + 1} из {imgs.length}</figcaption></figure>)}</div>}
    </div>
  );
}

/* 12.11.2026 (п. 2): постановления Государственной Думы — отдельный тип карточки (не законопроект): своя полоса, метка «Постановление», итог «принято/отклонено», итоги голосования из DATA. */
/* 14.11.2026 (9А): процедурные голосования и вопросы повестки без законопроекта — серая строка под плитками, раскрывается списком со ссылками */
function ProcBlk({ p, m }: { p: any; m: boolean }) {
  const t = useGrokTheme(); const [op, setOp] = useState(false);
  const pv: any[] = p.pv || []; const oth: any[] = (p.a || []).filter((x: any) => !billNo(x[0])); const n = pv.length + oth.length; if (!n) return null;
  const ttl = pv.length && oth.length ? 'Процедурные голосования и другие вопросы' : pv.length ? 'Процедурные голосования' : 'Другие вопросы повестки';
  const lk = { color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap' } as any;
  return <div data-proc="1" style={{ margin: m ? '4px 8px 8px' : '4px 14px 10px', borderRadius: 10, background: t.bg.subtle }}>
    <button type="button" aria-expanded={op} onClick={() => setOp(!op)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 40, padding: '8px 12px', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: t.font.family, fontSize: 13.5, color: t.text.secondary, textAlign: 'left' }}><span><b style={{ color: t.text.primary, fontWeight: 600 }}>{ttl}</b> · {n}</span><span aria-hidden="true" style={{ fontSize: 12 }}>{op ? '▴' : '▾'}</span></button>
    {op && <div className="gd-anim" style={{ padding: '0 12px 10px', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, lineHeight: 1.4 }}>
      {pv.map((v: any) => { const z = String(v.tot || '').split('/'); return <div key={v.id}><span style={{ color: t.text.primary }}>{v.t}</span>{v.st && v.st !== '—' ? <span style={{ color: t.text.secondary }}> — {v.st}</span> : null}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', marginTop: 2, fontSize: 12.5, color: t.text.secondary, fontVariantNumeric: 'tabular-nums' }}><span style={{ color: v.ok ? INK[0] : INK[1], fontWeight: 600 }}>{v.ok ? 'принято' : 'не принято'}</span>{z.length >= 3 && <span>за {z[0]} · против {z[1]} · воздерж. {z[2]}</span>}<a className="gd-lnk" href={`http://vote.duma.gov.ru/vote/${v.id}`} style={lk}>голосование ↗</a></div></div>; })}
      {oth.map((x: any, i: number) => <div key={'o' + i}><span style={{ color: t.text.primary }}>{x[1]}</span>{x[3] && <> <a className="gd-lnk" href={x[3]} style={{ ...lk, fontSize: 12.5 }}>источник ↗</a></>}{x[4] && x[4] !== x[1] && <div style={{ fontSize: 12.5, color: t.text.secondary, marginTop: 2 }}>{x[4]}</div>}</div>)}
    </div>}
  </div>;
}
/* 14.11.2026 (10Б): источники дня — одна тихая строка, ссылки названы словами («повестка», «голосования») вместо сырого текста */
function DaySrc({ p }: { p: any }) {
  const t = useGrokTheme(); const src = String(p.src || ''); const L: [string, string][] = [];
  const add = (l: string, u: string) => { if (!L.some((z) => z[0] === l)) L.push([l, u]); };
  ((src.match(/[a-z0-9.-]+\.gov\.ru[^\s;:,)]*/gi) || []) as string[]).forEach((u) => { const h = u.toLowerCase(); const url = (/^vote\./.test(h) ? 'http://' : 'https://') + u; if (/^vote\.duma/.test(h)) add('голосования', url); else if (/duma\.gov\.ru/.test(h)) add('повестка', url); else add(h.split('/')[0], url); });
  if ((DATA[p.d] || p.vx || (p.r || []).length)) add('голосования', 'http://vote.duma.gov.ru/');
  const lk = { color: t.text.accent, textDecoration: 'none' } as any;
  return <div data-daysrc="1" style={{ padding: '6px 14px', fontSize: 12, color: t.text.tertiary, lineHeight: 1.5 }}>{L.length ? <>Источники: {L.map(([l, u], i) => <span key={l}>{i ? ' · ' : ''}<a className="gd-lnk" href={u} style={{ ...lk, display: 'inline-block', padding: '5px 3px', margin: '-5px -3px' }}>{l}</a></span>)}</> : <>Источник: {src}</>}</div>;
}
function ResList({ p, rs, m, ivo, setIvo, qn }: { p: any; rs: any[]; m: boolean; ivo: string | null; setIvo: (k: string | null) => void; qn: string }) {
  const t = useGrokTheme(); const vio = DK ? '#B79CFF' : '#6A3FD1'; const vioB = DK ? 'rgba(160,120,255,0.16)' : 'rgba(106,63,209,0.08)'; const vioL = DK ? 'rgba(160,120,255,0.45)' : 'rgba(106,63,209,0.35)';
  const chip = (txt: string, st?: any) => <span style={{ display: 'inline-flex', alignItems: 'center', height: 22, boxSizing: 'border-box', padding: '0 8px', borderRadius: 6, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', background: vioB, color: vio, border: `1px solid ${vioL}`, ...st }}>{txt}</span>;
  const okP = (ok: boolean) => <span style={{ display: 'inline-flex', alignItems: 'center', height: 22, boxSizing: 'border-box', padding: '0 8px', borderRadius: 9999, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', border: `1px solid ${DK ? (ok ? 'rgba(48,209,88,0.45)' : 'rgba(255,105,97,0.45)') : (ok ? '#9FD6AE' : '#F0ABAB')}`, background: DK ? (ok ? 'rgba(48,209,88,0.18)' : 'rgba(255,69,58,0.2)') : (ok ? '#E3F4E8' : '#FDE8E8'), color: DK ? (ok ? '#30D158' : '#FF6961') : (ok ? '#1B7A3A' : '#C42B2B') }}>{ok ? 'принято' : 'отклонено'}</span>;
  return <div data-reslist="1" style={{ borderTop: `1px solid ${t.border.subtle}` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: m ? '10px 12px 6px' : '10px 14px 6px', fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: vio }}>Постановления Госдумы<span style={{ fontWeight: 600, color: t.text.tertiary, letterSpacing: 0 }}>{rs.length}</span></div>
    {rs.map((g: any) => { const k = p.d + 'R' + g.n; const io = ivo === k; const v = resFin(p.d, g); const sh = (v && SHORT[v.id]) || ''; const pre = parse(DATA[p.d] || '').filter((z) => g.ids.includes(z.id) && (!v || z.id !== v.id));
      const tap = () => { const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length) return; setIvo(io ? null : k); };
      const left = <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, flexShrink: 0, width: m ? 108 : 116 }}>{chip('Постановление')}<span style={{ fontFamily: t.font.mono, fontSize: 12.5, color: t.text.secondary, whiteSpace: 'nowrap' }}>№ {g.n}</span>{v && okP(v.ok)}</span>;
      return <div key={g.n} data-res={g.n} data-iv={io ? '1' : undefined} data-ivk={k} style={{ margin: m ? '0 6px 6px' : '0 10px 8px', borderRadius: 10, background: io ? t.bg.base : vioB, overflow: 'visible', border: io ? `1.5px solid ${vio}` : undefined, borderLeftWidth: 3 } as any}>
        {io ? <div data-ivs="1" role="button" tabIndex={0} aria-label="Свернуть карточку" onKeyDown={(k: any) => { if (k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); setIvo(null); } }} onClick={() => setIvo(null)} title="Свернуть" style={{ cursor: 'pointer', WebkitTapHighlightColor: 'transparent', position: 'sticky', top: 'calc(var(--gd-top, 0px) + var(--gd-dh, 45px) + var(--gd-fb, 0px) + 5px)', zIndex: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '8px 12px', background: `linear-gradient(${vioB}, ${vioB}), ${t.bg.base}`, borderBottom: `1px solid ${t.border.subtle}`, borderRadius: '8px 8px 0 0', boxShadow: '0 4px 6px -4px rgba(0,0,0,.25)', fontSize: 14 }}>{chip('Постановление')}<span style={{ fontFamily: t.font.mono, fontSize: 12.5, color: t.text.secondary }}>№ {g.n}</span>{v && okP(v.ok)}<span style={{ flex: m ? '1 1 0' : '1 1 12rem', minWidth: m ? '60%' : 0, overflowWrap: 'anywhere', fontWeight: t.weight.semibold, color: t.text.primary } as any}>{hlq(sh || g.t, qn)}</span><span aria-hidden="true" style={{ marginLeft: 'auto', fontSize: 12, color: vio }}>▴</span></div>
          : <div className="gd-rw" role="button" tabIndex={0} onKeyDown={(k: any) => { if (k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); tap(); } }} onClick={tap} title={g.t} style={{ display: 'flex', alignItems: 'flex-start', gap: m ? 10 : 14, padding: m ? '12px 10px' : '10px 12px', fontSize: 14, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as any}>{left}<span style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>{sh && <span style={{ fontSize: 15, lineHeight: 1.35, fontWeight: t.weight.semibold, color: t.text.primary }}>{hlq(sh, qn)}</span>}<span className={sh ? 'gd-cl2' : undefined} style={{ fontSize: sh ? 13 : 15, lineHeight: 1.4, color: sh ? t.text.tertiary : t.text.primary, fontWeight: sh ? 400 : t.weight.semibold }}>{hlq(g.t, qn)}</span></span><span className="gd-bc" aria-hidden="true" style={{ flexShrink: 0, alignSelf: 'center', fontSize: 20, lineHeight: 1, color: t.text.tertiary }}>›</span></div>}
        {io && <div onClick={tap} style={{ padding: '8px 12px 10px', fontSize: 14, borderBottom: `1px solid ${t.border.subtle}`, overflowWrap: 'anywhere', color: t.text.secondary, cursor: 'pointer' } as any}>— {hlq(g.t, qn)}<ZTags k={zKeyR(g.n)} />{pre.length > 0 && <div style={{ marginTop: 6, fontSize: 13, color: t.text.tertiary }}>{pre.map((z) => <span key={z.id} style={{ display: 'block' }}>Также голосовали: {RES_SKIP.test(z.reading) ? 'выбор способа голосования' : z.reading === '—' ? 'по проекту' : z.reading} — {z.ok ? 'принято' : 'отклонено'}, «за» {z.total[0]} · <a href={`http://vote.duma.gov.ru/vote/${z.id}`} onClick={(e) => e.stopPropagation()} style={{ color: t.text.accent }}>голосование № {z.id} ↗</a></span>)}</div>}</div>}
        <Exp on={io}>{() => <>{v ? <Panel v={v} m={m} day={p.d} inl /> : <div style={{ padding: '10px 12px', fontSize: 14, color: t.text.secondary }}>Итогов голосования в источнике нет.</div>}<button onClick={() => setIvo(null)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 44, border: 'none', borderRadius: '0 0 8px 8px', background: vioB, color: vio, fontFamily: t.font.family, fontSize: 14, fontWeight: t.weight.semibold, cursor: 'pointer' }}>Свернуть ▴</button></>}</Exp>
      </div>; })}
  </div>;
}

function Panel({ v, m, day, inl }: { v: Vote; m?: boolean; day: string; inl?: boolean }) {
  const t = useGrokTheme();
  const b = billNo(v.doc);
  const tx = b ? TX[b] : undefined;
  const pl = PLAIN[v.id] || {};
  const inf = INFO[billNo(v.doc) || ''] || {};
  const yo = (x: any) => typeof x === 'string' ? x.replace(/ё/g, 'е').replace(/Ё/g, 'Е') : x;
  const title = yo(fullT(b, pl.title, inf.t, v.full));
  const rw = readWord(v.reading);
  const dt = new Date(+day.slice(6, 10), +day.slice(3, 5) - 1, +day.slice(0, 2));
  const tot = v.total[0];
  const ctx = cardText(v, day);
  const secs: [string, string[]][] = [
    ...(ctx.sut ? [['Суть', ctx.sut.map(yo)] as [string, string[]]] : []),
    ...(ctx.who ? [[v.ok ? "Кого коснётся" : "Кого коснулось бы", [yo(ctx.who)]] as [string, string[]]] : []),
    ...(ctx.next.length ? [[v.ok ? 'Что дальше' : 'Почему отклонили', ctx.next.map(yo)] as [string, string[]]] : []),
  ];
  const ini = yo(inf.ini || INI_ADD[b || '']) as string | undefined;
  const iv = iniView(ini, b || undefined);
  const iniM = ini && !ini.includes(';') ? ini.match(/^(Депутаты Государственной Думы|Депутат Государственной Думы|Сенаторы Российской Федерации|Сенатор Российской Федерации)[\s,:]*/) : null;
  const iniL: Record<string, string> = { 'Депутаты Государственной Думы': 'Инициаторы — депутаты Государственной Думы', 'Депутат Государственной Думы': 'Инициатор — депутат Государственной Думы', 'Сенаторы Российской Федерации': 'Инициаторы — сенаторы Российской Федерации', 'Сенатор Российской Федерации': 'Инициатор — сенатор Российской Федерации' };
  const pass: [string, any][] = [...(iv ? [iv] : []), ['Ответственный комитет', yo(inf.com)]];
  const links = [
    ...(b ? [{ title: isResDoc(v.doc) ? 'Проект постановления' : 'Законопроект', href: `https://sozd.duma.gov.ru/bill/${b}` }] : []),
    ...(b && !isResDoc(v.doc) && /^\d+-\d+$/.test(b) ? [{ title: 'Все голосования по законопроекту', href: `${SITE}/bill/${b}/` }] : []),
    ...(b && tx ? [{ title: `Текст (${FMT[tx.fmt] || 'файл'})`, href: `https://sozd.duma.gov.ru/download/${tx.id}` }] : []),
    { title: `Голосование № ${v.id}`, href: `http://vote.duma.gov.ru/vote/${v.id}` },
  ];
  const [shw, setShw] = useState(false);
  const sut0 = (ctx.sut || []).map(yo) as string[]; const sen = (sut0[0] || '').split(/(?<=[.!?])\s+(?=[А-ЯA-Z«"(0-9])/); const sutS = sen.length > 2 || sut0.length > 1 ? [sen.slice(0, 2).join(' ') + (sen.length > 2 ? ' …' : '')] : sut0; const cut = sutS !== sut0;
  const nw = true; const rjm = rejMot(v); const CATn = rjm ? REJ_CATS : CATS;
  const okC = v.ok ? ['rgba(52,199,89,0.16)', INK[0]] : ['rgba(255,59,48,0.13)', INK[1]];
  const box = (inl ? { ...nvBlk(), padding: m ? '10px 12px' : '12px 14px', minWidth: 0 } : { background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, padding: m ? '10px 10px' : '12px 14px', minWidth: 0 }) as any;
  const h = { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: (DK ? '#409CFF' : 'rgb(10,100,214)'), marginBottom: 4 } as const;
  /* Время голосования — сразу под «Итоги голосования», тем же синим, на 1px меньше заголовка; без времени строки нет. */
  const vtime = VT[v.id] ? <span data-vtime="1" style={{ fontSize: h.fontSize - 1, fontWeight: 600, lineHeight: 1.3, color: h.color, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>Время голосования: {VT[v.id]}</span> : null;
  const fcells = v.fr ? F.map((f) => { const fv = v.fr![f].v; const p = pos(fv); let k = 0; fv.forEach((q, j) => { if (q > fv[k]) k = j; }); return (
            <div key={f} style={{ textAlign: 'center', flex: m ? '1 1 calc(33.33% - 8px)' : '1 0 88px', minWidth: m ? 0 : 88, maxWidth: m ? '33.33%' : undefined, scrollSnapAlign: 'start', overflow: 'visible', boxSizing: 'border-box' as const }}>
              <div style={{ fontSize: m ? 11 : 12, fontWeight: 700, color: t.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f}{m ? <div style={{ fontWeight: 400, color: t.text.tertiary, fontSize: 10 }}>({v.fr![f].size})</div> : <span style={{ fontWeight: 400, color: t.text.tertiary }}> ({v.fr![f].size})</span>}</div>
              <div style={{ width: m ? 50 : 80, margin: '2px auto 0' }}><Donut v={fv} size={m ? 50 : 80} center={pZa(fv)} nw={nw} /></div>
              <NumRow v={fv} m={!!m} />
            </div>); }) : null;
  const resD = v.fr && !m ? (
    <div style={{ ...box, minWidth: 0 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 12px', fontSize: 13, color: t.text.secondary, marginBottom: 8 }}><span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ ...h, marginBottom: 0, marginRight: 4 }}>Итоги голосования</span>{vtime}</span></div>
      <div className="gd-hs" style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x proximity', gap: 6, paddingBottom: 4 }}>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, paddingRight: 16, marginRight: 8, borderRight: `1px solid ${t.border.subtle}`, scrollSnapAlign: 'start' }}><div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>{CATn.map((n, i) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, whiteSpace: 'nowrap' }}><span style={{ width: 8, height: 8, borderRadius: 8, background: SYS[i], flexShrink: 0 }} /><span style={{ color: t.text.secondary }}>{n}</span><b style={{ marginLeft: 'auto', paddingLeft: 8, fontVariantNumeric: 'tabular-nums', color: SYS[i] }}>{v.total[i]}</b></div>)}</div><div style={{ width: 104, flexShrink: 0 }}><Donut v={v.total} size={104} center={String(tot)} sub="за" nw={nw} /></div></div>
        {fcells}
      </div>
    </div>) : null;
  const res = resD || (
    <div style={{ display: 'flex', flexDirection: 'column', gap: m ? 10 : 12, minWidth: 0 }}>
      <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}><div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><div style={{ ...h, marginBottom: 0 }}>Итоги голосования</div>{vtime}</div><div style={{ display: 'flex', alignItems: 'center', gap: m ? 12 : 16 }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: m ? 1 : 5 }}>{CATn.map((n, i) => (
          <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: m ? 14 : 14 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: SYS[i], flexShrink: 0 }} />
            <span style={{ flex: 1, color: t.text.secondary }}>{n}</span>
            <b style={{ fontVariantNumeric: 'tabular-nums', color: SYS[i] }}>{v.total[i]}</b>
          </div>))}</div>
        <div style={{ width: m ? 76 : 112, flexShrink: 0 }}><Donut v={v.total} size={m ? 76 : 112} center={String(tot)} sub={rjm ? 'за откл.' : 'за'} nw={nw} /></div>
      </div></div>
      {v.fr ? (
        <div style={box}>
          <div style={{ ...h, marginBottom: 8 }}>По фракциям</div>
          <div className="gd-hs" style={{ display: 'flex', flexWrap: m ? 'wrap' : 'nowrap', overflowX: m ? 'hidden' : 'auto', overflowY: 'hidden', scrollSnapType: m ? undefined : 'x proximity', WebkitOverflowScrolling: m ? undefined : 'touch', gap: m ? '20px 8px' : 6, paddingBottom: 4, justifyContent: m ? 'center' : undefined }}>{fcells}</div>
        </div>
      ) : <div style={{ ...box, fontSize: 13, color: t.text.secondary }}>Разбивки по фракциям в источнике нет — показан только общий итог.</div>}
    </div>);
  const passBox = (!m && pass.some(([, x]) => x) && <div style={{ ...box, display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '4px 12px', fontSize: 14, lineHeight: 1.45 }}>{pass.filter(([, x]) => x).map(([k, x]) => [<span key={k + 'k'} style={{ color: t.text.tertiary, maxWidth: 172 }}>{k}</span>, <span key={k} style={{ color: t.text.primary }}>{x}</span>])}</div>);
  const right = (
    <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: m ? 12 : 16 }}>
      {secs.filter(([hd]) => hd !== 'Суть' && !hd.startsWith('Кого')).map(([hd, ps]) => (
        <div key={hd}><div style={h}>{hd}</div>{ps.map((p, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(p)}</p>)}</div>))}
      {!inl && <div style={{ fontSize: m ? 14 : 15, lineHeight: 1.45, color: t.text.secondary, whiteSpace: 'normal', paddingTop: 8, borderTop: `1px solid ${t.border.subtle}` }}>{title}</div>}
      {pass.some(([, x]) => x) && <div style={{ display: 'grid', gridTemplateColumns: m || inl ? '1fr' : 'auto minmax(0, 1fr)', gap: m || inl ? '2px 0' : '4px 12px', fontSize: 14, lineHeight: 1.45, paddingTop: 8, borderTop: `1px solid ${t.border.subtle}` }}>{pass.filter(([, x]) => x).map(([k, x]) => [<span key={k + 'k'} style={{ color: t.text.tertiary, marginTop: m ? 4 : 0 }}>{k}</span>, <span key={k} style={{ color: t.text.primary }}>{x}</span>])}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>{!m && <button type="button" className="gd-shb" aria-expanded={shw} onClick={(e) => { e.stopPropagation(); setShw(!shw); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 12px', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: t.font.family, fontSize: 13, fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap' }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>Сохранить карточку {shw ? '▴' : '▾'}<style>{`.gd-shb{background:${DK ? '#0A84FF' : '#0A64D6'};transition:background 160ms}.gd-shb:hover{background:${DK ? '#409CFF' : '#0850AE'}}.gd-shb:focus-visible{outline:2px solid ${DK ? '#409CFF' : '#0A64D6'};outline-offset:2px}`}</style></button>}{!m && <ShareBtn day={day} id={v.id} m={false} />}{links.map((l, i) => <a key={i} className="gd-lnk" href={l.href} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', borderRadius: 14, border: `1px solid ${t.border.default}`, fontSize: 13, color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap' }}>{l.title} ↗</a>)}</div>
    </div>);
  /* новый вид (сводный макет): содержимое окна карточки — блоки на серо-голубом фоне, серые заголовки;
     телефон: Суть → Итоги → По фракциям → Путь закона → Инициатор и ссылки; компьютер: Суть | Итоги, По фракциям, Путь закона | Инициатор */
  if (inl) {
    const hG = { ...h, fontSize: 12, marginBottom: 6 } as any; /* 14.11.2026: заголовки блоков — синие и жирные, как было */
    const vtG = VT[v.id] ? <span data-vtime="1" style={{ fontSize: 11.5, color: t.text.tertiary, fontVariantNumeric: 'tabular-nums' }}>Время голосования: {VT[v.id]}</span> : null;
    const vq = !isResDoc(v.doc) ? voteQ(v) : null;
    const sutB = (sut0.length > 0 || ctx.who || vq) ? ((sut0.length > 0 || ctx.who || vq) && <div data-sec="sut" style={{ ...box, display: 'flex', flexDirection: 'column', gap: 12 }}>{sut0.length > 0 && <div><div style={hG}>Суть</div>{sut0.map((p, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{p}</p>)}</div>}{ctx.who && <div><div style={hG}>{v.ok ? "Кого коснётся" : "Кого коснулось бы"}</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(ctx.who)}</p></div>}{ctx.bs && <div><div style={hG}>Что сейчас</div>{ctx.bs.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[0])}</p>)}</div>}{ctx.bs && <div><div style={hG}>Что предлагалось изменить</div>{ctx.bs.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[1])}</p>)}</div>}{vq && <div data-voteq="1"><div style={hG}>Вопрос голосования</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{vq}</p></div>}</div>) : null;
    const totB = <div data-sec="vote" style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}><div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><div style={{ ...hG, marginBottom: 0 }}>Итоги голосования</div>{vtG}</div><div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>{CATn.map((n, i) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}><span style={{ width: 9, height: 9, borderRadius: 9, background: SYS[i], flexShrink: 0 }} /><span style={{ flex: 1, color: i === 3 ? t.text.secondary : t.text.primary }}>{n}</span><b style={{ fontVariantNumeric: 'tabular-nums', color: SYS[i] }}>{v.total[i]}</b></div>)}</div><div style={{ width: m ? 76 : 96, flexShrink: 0 }}><Donut v={v.total} size={m ? 76 : 96} center={String(tot)} sub={rjm ? 'за откл.' : 'за'} nw={nw} /></div></div></div>;
    const frB = v.fr ? <div data-sec="fr" style={box}><div style={{ ...hG, marginBottom: 8 }}>По фракциям</div><div style={{ display: 'grid', gridTemplateColumns: m ? 'repeat(3, minmax(0, 1fr))' : 'repeat(6, minmax(0, 1fr))', gap: m ? '18px 6px' : '12px 6px' }}>{F.map((f) => { const fv = v.fr![f].v; const p = pos(fv); return <div key={f} data-frv={f + ':' + fv.join(',')} style={{ textAlign: 'center', minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 700, color: t.text.primary }}>{f}</div><div style={{ fontSize: 12, color: t.text.tertiary }}>({v.fr![f].size})</div><div style={{ width: 68, margin: '6px auto 0' }}><Donut v={fv} size={68} center={pZa(fv)} nw={nw} /></div><div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 6, fontFamily: t.font.mono, fontSize: 12.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fv.map((x, i) => <span key={i} style={{ color: SYS[i] }}>{x}</span>)}</div></div>; })}</div></div> : <div style={{ ...box, fontSize: 13, color: t.text.secondary }}>Разбивки по фракциям в источнике нет — показан только общий итог.</div>;
    const lkS = { display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 11px', borderRadius: 14, border: 'none', background: DK ? '#2F3642' : '#DFE6F0', fontFamily: t.font.family, fontSize: 13, color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' } as any;
    const passN = pass.filter(([, x]) => x).map(([k, x]) => { const mm = typeof k === 'string' && x === '\u00a0' ? k.match(/^(Инициаторы?)\s+—\s+(.+)$/) : null; return mm ? [mm[1], mm[2].charAt(0).toUpperCase() + mm[2].slice(1)] : [k, x]; }) as [string, any][];
    const docB = <div data-sec="docs" style={{ ...box, display: 'flex', flexDirection: 'column', gap: 4 }}>{passN.map(([k, x], pi) => <div key={k} style={{ marginTop: pi ? 14 : 0 }}><div style={{ ...hG, marginBottom: 2 }}>{k}</div><p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.45, color: t.text.primary }}>{x}</p></div>)}{(() => { /* 15.11.2026: кнопки — столбиком: «Поделиться», «Сохранить карточку», «Законопроект», «Текст», «Голосование № …»; «Сохранить карточку» раскрывает картинки и прокручивает окно к ним */
      const lks = links.filter((l) => l.title !== 'Все голосования по законопроекту').map((l, i) => <a key={i} className="gd-lnk" href={l.href} style={lkS}>{/^Текст/.test(l.title) ? 'Текст' : l.title} ↗</a>);
      const saveB = !m ? <button type="button" data-shimg="1" aria-expanded={shw} onClick={(e) => { e.stopPropagation(); const nx = !shw; setShw(nx); if (nx) { const go = () => { const el = document.querySelector('[data-gdscroll] [data-shvote]') as HTMLElement | null; if (el) el.scrollIntoView({ behavior: RMO() ? 'auto' : 'smooth', block: 'start' }); return el; }; let n = 0; const tick = () => { const el = document.querySelector('[data-gdscroll] [data-shvote]'); if (el && el.querySelector('img')) { go(); return; } if (++n < 30) setTimeout(tick, 100); }; setTimeout(() => { go(); setTimeout(tick, 100); }, 420); } /* после раскрытия (0,32 с) прокручиваем к блоку картинок; когда картинки нарисуются (до 3 с), доводим еще раз */ }} style={lkS}>Сохранить карточку {shw ? '▴' : '▾'}</button> : null;
      return m ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{lks}<ShareBtn day={day} id={v.id} m={!!m} lk={lkS} /></div>
        : <div data-cardbtns="1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, marginTop: 8 }}><ShareBtn day={day} id={v.id} m={!!m} lk={lkS} />{saveB}{lks}</div>; })()}</div>;
    /* 14.11.2026: картинки карточки для соцсетей — как было: на телефоне сразу под карточкой, на компьютере по кнопке «Сохранить карточку» */
    const imgB = m ? <ShareVote v={v} day={day} m /> : <Exp on={shw}>{() => <ShareVote v={v} day={day} />}</Exp>;
    const trB = b && !isResDoc(v.doc) ? <Track b={b} rd={v.reading} m={!!m} ok={v.ok} nv /> : null;
    const g2 = (c: string, x: any, y: any, al = 'start') => x && y ? <div style={{ display: 'grid', gridTemplateColumns: c, gap: 12, alignItems: al }}>{x}{y}</div> : (x || y);
    return (
      <div ref={(el) => { if (el && DEEP === v.id) { DEEP = null; setTimeout(() => { const w = el.parentElement as HTMLElement | null; if (w) { const r = w.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) w.scrollIntoView({ block: 'start' }); } revealCard(v.id); }, 250); } }} data-panel={v.id} className="gd-anim" style={{ padding: m ? '4px 12px 14px' : '4px 18px 18px', background: inl ? 'transparent' : t.bg.subtle, borderBottom: inl ? 'none' : `1px solid ${t.border.subtle}` }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {m ? <>{sutB}{totB}{frB}</> : <>{g2('minmax(0, 1.25fr) minmax(0, 1fr)', sutB, totB, 'stretch')}{frB}</>}
          {b && BUDGET[b] && <Budget b={b} m={!!m} />}
          {m ? <>{trB}{docB}</> : g2('minmax(0, 1.25fr) minmax(0, 1fr)', docB, trB, 'stretch') /* 16.11.2026: «Путь закона» справа — той же ширины, что «Итоги голосования» над ним; блоки ряда одной высоты */}
          {imgB}
        </div>
      </div>
    );
  }
  return (
    <div ref={(el) => { if (el && DEEP === v.id) { DEEP = null; setTimeout(() => { const w = el.parentElement as HTMLElement | null; if (w) { const r = w.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) w.scrollIntoView({ block: 'start' }); } revealCard(v.id); }, 250); } }} data-panel={v.id} className="gd-anim" style={{ padding: m ? '4px 12px 14px' : '4px 18px 18px', background: inl ? 'transparent' : t.bg.subtle, borderBottom: inl ? 'none' : `1px solid ${t.border.subtle}` }}>
      {!inl && <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 8px', marginBottom: 4 }}>
        {!inl && <span style={{ fontSize: m ? 12 : 13, color: t.text.secondary, fontVariantNumeric: 'tabular-nums' }}>{[`${dt.getDate()} ${MON[dt.getMonth()]} ${dt.getFullYear()}, ${WDN[dt.getDay()]}`].filter(Boolean).join(' · ')}</span>}
      </div>}
      {inl ? null : <>{!m && <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3, color: t.text.primary, letterSpacing: '-0.01em', marginBottom: 10 }}>{yo(v.q)}</div>}</>}
      {(sut0.length > 0 || ctx.who) && <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: m ? 12 : 16 }}>{sut0.length > 0 && <div><div style={h}>Суть</div>{sut0.map((p, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{p}</p>)}</div>}{ctx.who && <div><div style={h}>{v.ok ? "Кого коснётся" : "Кого коснулось бы"}</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(ctx.who)}</p></div>}{ctx.bs && <div><div style={h}>Что сейчас</div>{ctx.bs.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[0])}</p>)}</div>}{ctx.bs && <div><div style={h}>Что предлагалось изменить</div>{ctx.bs.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[1])}</p>)}</div>}</div>}
      <div style={{ marginTop: (sut0.length > 0 || ctx.who) ? 12 : 0 }}>{res}</div>
      {b && BUDGET[b] && <Budget b={b} m={!!m} />}
      <div style={!m && inl && b && !isResDoc(v.doc) ? { display: 'grid', gridTemplateColumns: 'minmax(0, .8fr) minmax(0, 1.2fr)', gap: 12, alignItems: 'start' } : undefined}>
      {b && !isResDoc(v.doc) && <Track b={b} rd={v.reading} m={!!m} ok={v.ok} nv={!!inl} />}
      <div style={{ paddingTop: 12 }}>{right}{m ? <ShareVote v={v} day={day} m /> : <Exp on={shw}>{() => <ShareVote v={v} day={day} />}</Exp>}{m && <div data-share-bottom="1" style={{ display: 'flex', marginTop: 12, paddingTop: 12, borderTop: `1px solid ${t.border.subtle}` }}><ShareBtn day={day} id={v.id} m /></div>}</div>
      </div>
    </div>
  );
}

/* 15.11.2026: подсказка «Ссылка … скопирована» над кнопкой «Поделиться» — сдвигается так, чтобы не выходить за рамку окна (или экрана) */
function CopyTip({ s }: { s: string }) {
  const t = useGrokTheme(); const r = useRef<HTMLSpanElement | null>(null); const [dx, setDx] = useState<number | null>(null);
  useEffect(() => { const el = r.current; if (!el) return; const b = el.getBoundingClientRect(); const w = el.closest('[data-gdwin]') as HTMLElement | null; const c = w ? w.getBoundingClientRect() : { left: 0, right: window.innerWidth }; const pad = 12; let d = 0; if (b.right > c.right - pad) d = c.right - pad - b.right; if (b.left + d < c.left + pad) d = c.left + pad - b.left; setDx(d); }, [s]);
  return <span ref={r} role="status" data-copytip="1" style={{ position: 'absolute', left: 0, bottom: 'calc(100% + 6px)', zIndex: 5, padding: '5px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', background: t.text.primary, color: t.bg.base, pointerEvents: 'none', transform: `translateX(${dx || 0}px)`, visibility: dx === null ? 'hidden' : 'visible' }}>{s}</span>;
}
/* 15.11.2026: «Поделиться» у закона — как у карточки календаря: на телефоне системное меню, на компьютере копирование ссылки с подсказкой над кнопкой (вместо окна alert) */
function LawShare({ x, st }: { x: any; st: any }) {
  const t = useGrokTheme(); const [ok, setOk] = useState(''); const tm = useRef<any>(null);
  const go = async (e: any) => { e.stopPropagation(); if (TG) { tgShare(lawShare(x), `${TG_APP}?startapp=law_${lawId(x)}`); return; } const u = lawShare(x); const nav: any = navigator; const m = typeof window !== 'undefined' && window.innerWidth < 760; if (m && nav.share) { try { await nav.share({ title: x.title, url: u }); return; } catch (er: any) { if (er && er.name === 'AbortError') return; } } const done = () => { setOk('Ссылка на закон скопирована'); clearTimeout(tm.current); tm.current = setTimeout(() => setOk(''), 2200); }; try { await nav.clipboard.writeText(u); done(); } catch (er) { try { const ta = document.createElement('textarea'); ta.value = u; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done(); } catch { window.open(u, '_self'); } } };
  return <span style={{ position: 'relative', display: 'inline-flex' }}><button type="button" data-lawshare={lawId(x)} onClick={go} className="gd-lnk" style={{ ...st, border: 'none', cursor: 'pointer', fontFamily: t.font.family }}>Поделиться</button>{ok && <CopyTip s={ok} />}</span>;
}
function ShareBtn({ day, id, m, lk }: { day: string; id: string; m: boolean; lk?: any }) {
  const t = useGrokTheme(); const [ok, setOk] = useState(''); const tm = useRef<any>(null);
  const toast = (s: string) => { setOk(s); clearTimeout(tm.current); tm.current = setTimeout(() => setOk(''), 2200); };
  const go = async (e: any) => { e.stopPropagation(); if (TG) { tgShare(cardLink(day, id), tgLinkVote(day, id)); return; } const u = cardLink(day, id); const nav: any = navigator; if (m && nav.share) { try { await nav.share({ title: 'Календарь законов', url: u }); return; } catch (er: any) { if (er && er.name === 'AbortError') return; } } try { await nav.clipboard.writeText(u); toast('Ссылка на карточку скопирована'); } catch (er) { try { const ta = document.createElement('textarea'); ta.value = u; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Ссылка на карточку скопирована'); } catch (e2) { toast(u); } } };
  if (lk) return <span style={{ position: 'relative', display: 'inline-flex' }}><button type="button" className="gd-lnk" onClick={go} style={lk}>Поделиться</button>{ok && <CopyTip s={ok} />}</span>;
  return <span style={{ position: 'relative', display: 'inline-flex' }}><button type="button" className="gd-lnk" onClick={go} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${t.border.default}`, background: 'transparent', cursor: 'pointer', fontFamily: t.font.family, fontSize: 13, fontWeight: 600, color: t.text.accent, whiteSpace: 'nowrap' }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5" /></svg>Поделиться карточкой</button>{ok && <CopyTip s={ok} />}</span>;
}
function Track({ b, rd, m, ok, plan, nv }: { b: string; rd?: string; m: boolean; ok?: boolean; plan?: { rd?: string; day?: string }; nv?: boolean }) {
  const t = useGrokTheme(); const tr = TRACK[b] || {};
  const ac = DK ? '#409CFF' : 'rgb(10,100,214)';
  const gn = DK ? '#30D158' : '#34C759';
  const rdC = DK ? '#FF453A' : '#FF3B30';
  const mute = DK ? '#636366' : '#C7C7CC';
  const fillEmpty = t.bg.base;
  let known = -1;
  TRK.forEach(([k], i) => { if (tr[k]) known = i; });
  const planned = plan ? readStage(plan.rd || '') : -1;
  const fromRd = readStage(rd || '');
  if (planned < 0 && fromRd > known) known = fromRd;
  const cur = planned >= 0 ? planned - 1 : known;
  const failed = ok === false && cur >= 0;
  const hDash = (col: string) => ({
    flex: 1,
    minWidth: 8,
    height: 0,
    marginLeft: 4,
    flexShrink: 0 as const,
    alignSelf: 'center' as const,
    boxSizing: 'border-box' as const,
    borderTop: `2px dashed ${col}`,
    background: 'transparent',
  });
  const hSolid = (col: string) => ({
    flex: 1,
    minWidth: 8,
    height: 2,
    marginLeft: 4,
    flexShrink: 0 as const,
    alignSelf: 'center' as const,
    boxSizing: 'border-box' as const,
    background: col,
    border: 'none',
  });
  const vDash = (col: string) => ({
    width: 0,
    height: 14,
    margin: '2px 0 2px 7px',
    flexShrink: 0 as const,
    boxSizing: 'border-box' as const,
    borderLeft: `2px dashed ${col}`,
    background: 'transparent',
  });
  const vSolid = (col: string) => ({
    width: 2,
    height: 14,
    margin: '2px 0 2px 7px',
    flexShrink: 0 as const,
    boxSizing: 'border-box' as const,
    background: col,
    border: 'none',
  });
  const hLine = (col: string, solid: boolean) => solid ? hSolid(col) : hDash(col);
  const vLine = (col: string, solid: boolean) => solid ? vSolid(col) : vDash(col);
  const stages = TRK.map(([k, l], i) => {
    const d = tr[k] || (planned >= 0 && i === planned && plan && plan.day ? plan.day : '');
    const isFail = failed && i === cur;
    const done = isFail ? false : (failed ? i < cur : (i <= cur || !!tr[k]));
    const now = !failed && (planned >= 0 ? i === planned : (cur >= 0 && i === cur + 1));
    const col = isFail ? rdC : now ? gn : done ? gn : mute;
    const bg = isFail ? rdC : done ? gn : fillEmpty;
    // Into rejected stage (i === cur-1): GREEN solid (same as passed). Only the circle is red.
    let pathCol = mute;
    let pathSolid = false;
    if (failed) {
      if (i < cur) { pathCol = gn; pathSolid = true; }
    } else {
      if (i < cur) { pathCol = gn; pathSolid = true; }
      else if (i === cur) { pathCol = gn; pathSolid = false; }
    }
    const sz = now || isFail ? 16 : 12;
    return { k, l, d, isFail, done, now, col, bg, pathCol, pathSolid, sz, i };
  });
  // Между двумя пройденными этапами линия всегда сплошная зеленая (в т.ч. если дата одного из этапов в TRACK пропущена).
  stages.forEach((s, i) => { const nx = stages[i + 1]; if (nx && s.done && nx.done && !nx.isFail) { s.pathCol = gn; s.pathSolid = true; } if (nx && s.done && nx.isFail) { s.pathCol = gn; s.pathSolid = true; } });
  const scRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!m) return;
    const root = scRef.current; if (!root) return;
    const focus = stages.findIndex((s) => s.now) >= 0 ? stages.findIndex((s) => s.now) : Math.max(cur, 0);
    const el = root.querySelector(`[data-st="${focus}"]`) as HTMLElement | null;
    if (el) {
      const left = el.offsetLeft - Math.max(0, (root.clientWidth - el.offsetWidth) / 2);
      root.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  }, [m, cur, failed, b]);
  /* новый вид: в окне карточки путь закона — шагами сверху вниз (узкий блок слева на компьютере, во всю ширину на телефоне) */
  if (nv) return <div data-track="1" data-trackv="1" style={{ ...nvBlk(), padding: m ? '10px 12px' : '12px 14px' }}>
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: ac, marginBottom: 6 }}>Путь закона</div>
    <div style={{ display: 'flex', flexDirection: 'column' }}>{stages.map((s) => (
      <div key={s.k} data-st={s.i} style={{ display: 'grid', gridTemplateColumns: '16px minmax(0, 1fr) auto', columnGap: 10, alignItems: 'center', minHeight: 26, position: 'relative' }}>
        {s.i < TRK.length - 1 && <span aria-hidden style={{ position: 'absolute', left: 7, top: '50%', height: '100%', width: 2, background: s.pathSolid ? s.pathCol : t.border.default }} />}
        <span style={{ width: s.now ? 14 : 12, height: s.now ? 14 : 12, borderRadius: 999, justifySelf: 'center', boxSizing: 'border-box', background: s.bg, border: `${s.now ? 3 : 2}px solid ${s.col}`, position: 'relative', zIndex: 1 }} />
        <span style={{ fontSize: 14, lineHeight: 1.3, fontWeight: s.now || s.isFail ? 700 : 400, color: s.isFail ? rdC : s.now || s.done ? t.text.primary : t.text.tertiary }}>{s.l}</span>
        {s.d ? <span style={{ fontSize: 12, color: t.text.secondary, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{s.d}</span> : s.now && !s.done && !s.isFail ? <span style={{ fontSize: 12, color: t.text.secondary }}>далее</span> : <span />}
      </div>))}</div>
    {tr.src && <div style={{ marginTop: 6, fontSize: 11, color: t.text.tertiary }}>Источник: {tr.src}</div>}
  </div>;
  if (m) {
    const SW = 76;
    return <div data-track="1" style={{ marginTop: 12, background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, padding: '10px 12px', overflow: 'hidden' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: ac, marginBottom: 8 }}>Путь закона</div>
      <div ref={scRef} style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'flex-start', overflowX: 'auto', overflowY: 'hidden', WebkitOverflowScrolling: 'touch', gap: 0, paddingBottom: 4, scrollSnapType: 'x proximity' }}>
        {stages.map((s) => (
          <div key={s.k} data-st={s.i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: SW, minWidth: SW, maxWidth: SW, flex: 'none', textAlign: 'center', scrollSnapAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 16 }}>
              {s.i > 0 ? <span aria-hidden data-seg={stages[s.i - 1].pathSolid ? 'solid' : 'dash'} style={{ ...hLine(stages[s.i - 1].pathCol, stages[s.i - 1].pathSolid), flex: 1, minWidth: 6, marginLeft: 0, marginRight: 0 }} /> : <span style={{ flex: 1 }} />}
              <span style={{ width: s.sz, height: s.sz, borderRadius: 999, flex: 'none', boxSizing: 'border-box', background: s.bg, border: `${s.now ? 3 : 2}px solid ${s.col}`, boxShadow: s.now ? `0 0 0 2px ${fillEmpty}` : undefined, position: 'relative', zIndex: 1 }} />
              {s.i < TRK.length - 1 ? <span aria-hidden data-seg={s.pathSolid ? 'solid' : 'dash'} style={{ ...hLine(s.pathCol, s.pathSolid), flex: 1, minWidth: 6, marginLeft: 0 }} /> : <span style={{ flex: 1 }} />}
            </div>
            <div style={{ fontSize: 10, lineHeight: 1.25, fontWeight: s.now || s.isFail ? 700 : 500, color: s.isFail ? rdC : s.now || s.done ? t.text.primary : t.text.tertiary, textAlign: 'center', width: '100%', marginTop: 4, wordBreak: 'break-word' }}>{s.l}</div>
            {s.d ? <div style={{ fontSize: 9, fontWeight: 500, color: t.text.tertiary, fontVariantNumeric: 'tabular-nums', marginTop: 1 }}>{s.d}</div> : null}
          </div>
        ))}
      </div>
      {tr.src && <div style={{ marginTop: 6, fontSize: 11, color: t.text.tertiary }}>Источник: {tr.src}</div>}
    </div>;
  }
  return <div data-track="1" style={{ marginTop: 12, background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, padding: '12px 14px' }}>
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: ac, marginBottom: 8 }}>Путь закона</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, minmax(0, 1fr))', columnGap: 0, rowGap: 4 }}>
      {stages.map((s) => (
        <div key={s.k} data-st={s.i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0, textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 16 }}>
            {s.i > 0 ? <span aria-hidden data-seg={stages[s.i - 1].pathSolid ? 'solid' : 'dash'} style={{ ...hLine(stages[s.i - 1].pathCol, stages[s.i - 1].pathSolid), flex: 1, marginLeft: 0, marginRight: 0 }} /> : <span style={{ flex: 1 }} />}
            <span style={{ width: s.sz, height: s.sz, borderRadius: 999, flex: 'none', boxSizing: 'border-box', background: s.bg, border: `${s.now ? 3 : 2}px solid ${s.col}`, boxShadow: s.now ? `0 0 0 2px ${fillEmpty}` : undefined, position: 'relative', zIndex: 1 }} />
            {s.i < TRK.length - 1 ? <span aria-hidden data-seg={s.pathSolid ? 'solid' : 'dash'} style={{ ...hLine(s.pathCol, s.pathSolid), flex: 1, marginLeft: 0 }} /> : <span style={{ flex: 1 }} />}
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.3, fontWeight: s.now || s.isFail ? 700 : 500, color: s.isFail ? rdC : s.now || s.done ? t.text.primary : t.text.tertiary, textAlign: 'center', width: '100%', padding: '0 2px', boxSizing: 'border-box' }}>{s.l}{s.d ? <div style={{ fontSize: 11, fontWeight: 500, color: t.text.tertiary, fontVariantNumeric: 'tabular-nums' }}>{s.d}</div> : null}</div>
        </div>
      ))}
    </div>
    {tr.src && <div style={{ marginTop: 6, fontSize: 12, color: t.text.tertiary }}>Источник: {tr.src}</div>}
  </div>;
}
function PreVote({ b, rd, day, m, nr }: { b: string; rd?: string; day?: string; m: boolean; nr?: boolean }) { /* 18.11.2026: nr — вопрос повестки, по которому голосования не было: те же блоки, что у принятых и отклоненных (суть, кого коснется, что сейчас / что предлагалось, путь закона, инициатор, комитет, ссылки), вместо итогов — пометка */
  const t = useGrokTheme();
  const yo = (x: any) => typeof x === 'string' ? x.replace(/ё/g, 'е').replace(/Ё/g, 'Е') : x;
  const bp = BP[b] || {};
  const inf = INFO[b] || {}; const pb = plainBill(b);
  const sut = ((bp.sut && bp.sut.length ? bp.sut : inf.sut && inf.sut.length ? inf.sut : pb.sut || []) as any[]).map(yo).filter(Boolean) as string[];
  const who = yo(bp.who || pb.who || '') as string;
  const ini = yo(inf.ini || INI_ADD[b] || '') as string;
  const iv = iniView(ini, b || undefined);
  const iniMeta = ini ? iniInfo(ini) : null;
  const iniSolo = !!(iv && iv[1] === '\u00a0');
  const iniVal = iv ? (iniSolo ? ((iniMeta && iniMeta.label) || '').replace(/^(Инициаторы|Инициатор)\s—\s/, '') || ini : iv[1]) : '';
  const com = yo(inf.com || '') as string;
  const hasTrack = !!(TRACK[b] && Object.keys(TRACK[b]).length);
  const bsr = ((bp as any).bs || []) as [string, string][]; const has = sut.length > 0 || !!who || hasTrack || !!iniVal || !!com || bsr.length > 0;
  const box = { background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, padding: m ? '10px 10px' : '12px 14px', minWidth: 0 } as const;
  const h = { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' as const, color: (DK ? '#409CFF' : 'rgb(10,100,214)'), marginBottom: 4 } as const;
  return (
    <div data-pre-vote="1" className="gd-anim" style={{ padding: m ? '10px 10px 12px' : '14px 16px 16px', background: t.bg.subtle, borderBottom: `1px solid ${t.border.subtle}` }}>
      {(sut.length > 0 || who || bsr.length > 0) && <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: m ? 12 : 16 }}>{sut.length > 0 && <div><div style={h}>Суть</div>{sut.map((p, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{p}</p>)}</div>}{who && <div><div style={h}>Кого коснётся</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{who}</p></div>}{bsr.length > 0 && <div><div style={h}>Что сейчас</div>{bsr.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[0])}</p>)}</div>}{bsr.length > 0 && <div><div style={h}>Что предлагалось изменить</div>{bsr.map((r, i) => <p key={i} style={{ margin: i ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{yo(r[1])}</p>)}</div>}</div>}
      {nr && <div data-pre-vote-nr="1" style={{ ...box, marginTop: 12, display: 'flex', flexDirection: 'column', gap: 2 }}><div style={h}>Итоги голосования</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.secondary }}>Вопрос стоял в повестке{day ? ` ${day.slice(0, 5)}` : ''}, голосования по нему не было.</p></div>}
      {hasTrack && <Track b={b} m={!!m} plan={readStage(rd || '') >= 0 ? { rd, day } : undefined} />}
      {(!!iniVal || !!com) && <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: m ? 12 : 16, marginTop: hasTrack || sut.length > 0 || !!who ? 12 : 0 }}>{!!iniVal && <div data-pre-vote-ini="1"><div style={h}>Инициатор</div><div style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{iniVal}</div></div>}{!!com && <div data-pre-vote-com="1"><div style={h}>Ответственный комитет</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{com}</p></div>}</div>}
      {!has && <div data-pre-vote-empty="1" style={{ fontSize: 14, color: t.text.secondary, marginTop: nr ? 12 : 0 }}>{nr ? 'Описание законопроекта пока не подготовлено.' : 'Информация появится после голосования'}</div>}
      {!!billNo(b) && <div data-pre-vote-sozd="1" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: has || nr ? 12 : 0 }}><a className="gd-lnk" href={`https://sozd.duma.gov.ru/bill/${billNo(b)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', borderRadius: 14, border: `1px solid ${t.border.default}`, fontSize: 13, color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap' }}>Законопроект ↗</a></div>}
    </div>
  );
}
function Budget({ b, m }: { b: string; m: boolean }) {
  const t = useGrokTheme(); const bd = BUDGET[b]; const ac = DK ? '#409CFF' : 'rgb(10,100,214)';
  const cs = (i: number) => ({ textAlign: (i ? 'right' : 'left') as any, padding: '4px 6px', borderBottom: `1px solid ${t.border.subtle}`, fontVariantNumeric: 'tabular-nums' as any, whiteSpace: (i ? 'nowrap' : 'normal') as any });
  /* 20.11.2026: бюджет по годам (таблица 2.2 записки) и «Было → Стало» (закон № 426-ФЗ против законопроекта): блоки в стиле карточки, без горизонтальной прокрутки */
  const bx: any = { ...nvBlk(), marginTop: 12, padding: m ? '10px 10px' : '12px 14px', minWidth: 0 };
  const hh: any = { ...NVH(), marginBottom: 8 };
  const yc: any = { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 2, textAlign: 'right', fontVariantNumeric: 'tabular-nums' };
  const nn = (x: string) => parseFloat(x.replace(/\s/g, '').replace(',', '.'));
  const y = bd.y; const w = bd.w;
  const inc = y ? y.rows[0][1].map(nn) : []; const exp = y ? y.rows[1][1].map(nn) : []; const mx = Math.max(...inc, ...exp, 1);
  const dc = (d: string) => d.startsWith('+') ? INK[1] : INK[0];
  /* 20.11.2026: «Главное в цифрах» — три плитки на 2027 год: сумма, изменение к 2026 и к прежнему плану (цвет: хорошо / плохо для бюджета) */
  const kt = y ? y.rows.slice(0, 3).map(([n, v]) => { const a = nn(v[1]), c = nn(v[2]); const d = (c / a - 1) * 100; const wp = w ? (w.rows.find((r) => r[0] === n) || [])[3] : undefined; const bad = n === 'Доходы' ? d < 0 : d > 0; const wbad = (x: string) => (n === 'Доходы' ? x.startsWith('−') : x.startsWith('+')); return { n, tr: (c / 1000).toFixed(1).replace('.', ','), d: `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1).replace('.', ',')} %`, bad, wp: wp ? wp[0] : '', wbad: wp ? wbad(wp[0]) : false }; }) : [];
  const defl: Record<string, string> = { 'Доходы': 'сколько получит', 'Расходы': 'сколько потратит', 'Дефицит': 'расходы минус доходы' };
  return <div data-budget="1">
    {kt.length > 0 && <div data-budget-k="1" style={bx}>
      <div style={hh}>Главное: 2027 год</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>{kt.map((k) => <div key={k.n} style={{ ...nvTile(), cursor: 'default', padding: m ? '10px 8px' : '12px 12px', textAlign: 'center' }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: t.text.primary }}>{k.n}</div>
        <div style={{ fontSize: 11, color: t.text.tertiary, marginBottom: 4 }}>{defl[k.n]}</div>
        <div style={{ fontSize: m ? 21 : 24, fontWeight: 700, lineHeight: 1.1, color: t.text.primary }}>{k.tr}</div>
        <div style={{ fontSize: 11, color: t.text.tertiary, marginBottom: 6 }}>трлн ₽</div>
        <div style={{ fontSize: 12, color: t.text.tertiary }}>к 2026 году</div>
        <div style={{ fontSize: 14, fontWeight: 700, color: k.bad ? INK[1] : INK[0] }}>{k.d}</div>
        {k.wp && <><div style={{ fontSize: 12, color: t.text.tertiary, marginTop: 4 }}>к плану</div><div style={{ fontSize: 14, fontWeight: 700, color: k.wbad ? INK[1] : INK[0] }}>{k.wp}</div></>}
      </div>)}</div>
      <div style={{ marginTop: 8, fontSize: 12, color: t.text.tertiary }}>Красное — хуже для бюджета (меньше доходов, больше расходов и дефицита), зеленое — лучше. «К плану» — к прежнему плану на 2027 год (закон № 426-ФЗ).</div>
    </div>}
    {(bd.g || []).map((gr, gi) => <div key={'g' + gi} data-budget-g="1" style={bx}>
      <div style={hh}>{gr.h}</div>
      {gr.tiles && <div style={{ display: 'grid', gridTemplateColumns: `repeat(${gr.tiles.length}, minmax(0, 1fr))`, gap: 8 }}>{gr.tiles.map((k, i) => <div key={i} style={{ ...nvTile(), cursor: 'default', padding: m ? '10px 8px' : '12px 12px', textAlign: 'center' }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: t.text.primary, marginBottom: 4 }}>{k.n}</div>
        <div style={{ fontSize: m ? (k.v.length > 5 ? 17 : 21) : 24, fontWeight: 700, lineHeight: 1.1, color: t.text.primary }}>{k.v}</div>
        <div style={{ fontSize: 11, color: t.text.tertiary }}>{k.u}</div>
        {k.s && <div style={{ fontSize: 11.5, color: t.text.secondary, marginTop: 6, lineHeight: 1.3 }}>{k.s}</div>}
      </div>)}</div>}
      {gr.tbl && <div>
        <div style={{ display: 'grid', gridTemplateColumns: `minmax(0, 1.5fr) repeat(${gr.tbl.cols.length}, minmax(0, 1fr))`, gap: 4, fontSize: 11, color: t.text.tertiary, paddingBottom: 4, borderBottom: `1px solid ${t.border.subtle}`, textAlign: 'right' }}><span />{gr.tbl.cols.map((c, i) => <span key={i}>{c}</span>)}</div>
        {gr.tbl.rows.map(([n, v], k) => <div key={k} style={{ display: 'grid', gridTemplateColumns: `minmax(0, 1.5fr) repeat(${gr.tbl!.cols.length}, minmax(0, 1fr))`, gap: 4, padding: '7px 0', borderBottom: k < gr.tbl!.rows.length - 1 ? `1px solid ${t.border.subtle}` : 'none', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: t.text.primary, lineHeight: 1.25 }}>{n}</span>{v.map((x, i) => <span key={i} style={{ textAlign: 'right', fontSize: m ? 12 : 13.5, whiteSpace: 'nowrap', color: t.text.primary }}>{x}</span>)}</div>)}
      </div>}
      {gr.rows && gr.rows.map(([n, v, f], k) => <div key={k} style={{ padding: '7px 0', borderBottom: k < gr.rows!.length - 1 ? `1px solid ${t.border.subtle}` : 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}><span style={{ fontSize: 13, color: t.text.primary, lineHeight: 1.3 }}>{n}</span>{v && <b style={{ fontSize: 13.5, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', color: t.text.primary }}>{v}</b>}</div>
        {f != null && <div style={{ height: 6, borderRadius: 3, background: DK ? '#353C49' : '#DCE3EE', marginTop: 5 }}><div style={{ width: `${Math.max(2, Math.min(100, f * 100))}%`, height: '100%', borderRadius: 3, background: '#409CFF' }} /></div>}
      </div>)}
      {gr.note && <div style={{ marginTop: 8, fontSize: 12, color: t.text.tertiary }}>{gr.note}</div>}
    </div>)}
    {y && <div data-budget-y="1" style={bx}>
      <div style={hh}>Бюджет по годам, млрд ₽</div>
      <div style={{ ...yc, fontSize: 10.5, color: t.text.tertiary, lineHeight: 1.2, paddingBottom: 4, borderBottom: `1px solid ${t.border.subtle}` }}>{y.cols.map((c, i) => <span key={i}>{c.split(' ')[0]}{c.includes(' ') && <><br />{c.split(' ')[1]}</>}</span>)}</div>
      {y.rows.map(([n, v, p], k) => <div key={k} style={{ padding: '8px 0', borderBottom: k < y.rows.length - 1 ? `1px solid ${t.border.subtle}` : 'none' }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 3, color: t.text.primary }}>{n}</div>
        <div style={yc}>{v.map((x, i) => <span key={i} style={{ fontSize: m ? 11.5 : 13, whiteSpace: 'nowrap', letterSpacing: -0.2, color: t.text.primary }}>{x}{p && <small style={{ display: 'block', fontSize: 10.5, color: t.text.tertiary, letterSpacing: 0 }}>{p[i]} % ВВП</small>}</span>)}</div>
      </div>)}
      <div style={{ display: 'flex', height: 90, gap: 4, alignItems: 'flex-end', marginTop: 4 }}>{y.cols.map((c, i) => <div key={i} style={{ flex: 1, display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%' }}><i style={{ flex: 1, background: INK[0], height: `${inc[i] / mx * 100}%`, borderRadius: '3px 3px 0 0' }} /><i style={{ flex: 1, background: INK[1], height: `${exp[i] / mx * 100}%`, borderRadius: '3px 3px 0 0' }} /></div>)}</div>
      <div style={{ display: 'flex', gap: 4, fontSize: 10.5, color: t.text.tertiary, textAlign: 'center' }}>{y.cols.map((c, i) => <span key={i} style={{ flex: 1 }}>{c.split(' ')[0]}</span>)}</div>
      <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: t.text.tertiary }}><span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: INK[0], marginRight: 5 }} />доходы</span><span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: INK[1], marginRight: 5 }} />расходы</span></div>
      <div style={{ marginTop: 8, fontSize: 12, color: t.text.tertiary }}>Дефицит = расходы − доходы. 2025 — отчет об исполнении, 2026 — оценка исполнения, 2027–2029 — по законопроекту.</div>
    </div>}
    {w && <div data-budget-w="1" style={bx}>
      <div style={hh}>Было → Стало</div>
      <div style={{ fontSize: 13, color: t.text.tertiary, marginBottom: 6 }}>Прежний план (закон № 426-ФЗ, на 2029 год — бюджетный прогноз) и законопроект, млрд ₽</div>
      {w.rows.map(([n, was, now, d], k) => <div key={k} style={{ padding: '8px 0', borderBottom: k < w.rows.length - 1 ? `1px solid ${t.border.subtle}` : 'none' }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: t.text.primary }}>{n}</div>
        {[['', w.cols, 0], ['было', was, 1], ['стало', now, 2], ['изм.', d, 3]].map(([l, a, q]: any, r) => <div key={r} style={{ display: 'grid', gridTemplateColumns: '44px repeat(3, 1fr)', gap: 3, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: q ? 12.5 : 11, padding: '2px 0', color: q ? t.text.primary : t.text.tertiary }}><span style={{ textAlign: 'left', color: t.text.tertiary, fontSize: 12 }}>{l}</span>{a.map((x: string, i: number) => <span key={i} style={{ fontWeight: q === 2 ? 700 : 400, color: q === 3 ? dc(x) : undefined }}>{x}</span>)}</div>)}
      </div>)}
      <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.5, color: t.text.secondary }}>Красное — больше прежнего плана, зеленое — меньше. Это цифры внесенного законопроекта: поправки второго чтения могли их уточнить.</div>
    </div>}
    <div style={{ ...bx, marginTop: 12 }}>
    {bd.t.length > 0 && <div style={hh}>Бюджет: основные статьи расходов</div>}
    {bd.t.filter((_, k) => !(y && k === 0)).map((tb, k) => <div key={k} style={{ marginTop: k ? 14 : 0 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: t.text.primary, marginBottom: 4 }}>{tb.title}</div>
      <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', width: '100%', fontSize: m ? 12 : 14, color: t.text.primary }}><thead><tr>{['', ...tb.cols].map((c, i) => <th key={i} style={{ ...cs(i), fontWeight: 600, color: t.text.secondary, whiteSpace: i ? 'normal' : 'normal', verticalAlign: 'bottom', minWidth: i ? 70 : 140 }}>{c}</th>)}</tr></thead>
      <tbody>{tb.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} style={cs(i)}>{c}</td>)}</tr>)}</tbody></table></div>
      {tb.note && <div style={{ marginTop: 6, fontSize: 12, color: t.text.tertiary }}>{tb.note}</div>}
    </div>)}
    <div style={{ marginTop: 8, fontSize: 12, color: t.text.tertiary }}>Источники: {bd.src.map(([n, u], i) => <a key={i} href={u} style={{ color: t.text.secondary, marginRight: 8 }}>{n} ↗</a>)}</div>
    </div>
  </div>;
}
function Item({ tag, text, href, m }: { tag?: string | null; text: React.ReactNode; href?: string; key?: any; m?: boolean }) {
  const t = useGrokTheme();
  const site = (u: string) => u.replace(/^https?:\/\//, '').split('/')[0];
  return (
    <div style={{ margin: m ? '8px 0' : '6px 0', padding: m ? '12px 14px' : '10px 12px', border: `1px solid ${t.border.subtle}`, borderRadius: 12, background: t.bg.subtle, color: t.text.primary, lineHeight: m ? 1.5 : 1.45, fontSize: m ? 16 : undefined, overflowWrap: 'anywhere' }}>
      {tag && <div style={{ marginBottom: 4 }}><span style={{ display: 'inline-block', padding: '1px 8px', borderRadius: 9999, background: t.fill.accentSubtle, color: t.text.accent, fontSize: t.font.caption.fontSize, fontWeight: t.weight.semibold }}>{tag}</span></div>}
      <div>{text}</div>
      {href && <div style={{ textAlign: 'right', marginTop: 2, fontSize: t.font.caption.fontSize }}><a href={href} style={{ color: t.text.secondary, textDecoration: 'none', whiteSpace: 'nowrap' }}>{site(href)} ↗</a></div>}
    </div>
  );
}
function Coll({ title, n, def, children, id, rep, m }: { title: React.ReactNode; n: number; def: boolean; children: React.ReactNode; id: string; rep: Rep; m?: boolean }) {
  const t = useGrokTheme();
  const [o, setO] = useState(def);
  return (
    <div style={{ marginTop: 6 }}>
      <button onClick={() => { setO(!o); rep(id, !o); }} style={m ? MH(t) : { background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontFamily: t.font.family, fontSize: t.font.table.fontSize, fontWeight: t.weight.semibold, color: t.text.primary, textAlign: 'left' }}>
        {m ? <><span style={{ flex: 1, minWidth: 0 }}>{title} <span style={{ color: t.text.tertiary, fontWeight: t.weight.regular }}>{n}</span></span><span aria-hidden style={{ color: t.text.tertiary, transition: 'transform .2s', transform: o ? 'rotate(90deg)' : 'none' }}>›</span></> : <>{o ? '▾' : '▸'} {title} ({n})</>}
      </button>
      {o && <div className="gd-anim" style={{ marginLeft: m ? 0 : 14 }}>{children}</div>}
    </div>
  );
}
function FullSubs({ subs, def, id, rep, m }: { subs: FSub[]; def: boolean; id: string; rep: Rep; m?: boolean }) {
  const t = useGrokTheme();
  const [op, setOp] = useState<Record<number, boolean>>({});
  const site = (u: string) => u.replace(/^https?:\/\//, '').split('/')[0];
  const a = { color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap' } as const;
  return (<>{subs.map(([title, items], k) => {
    const o = op[k] ?? def;
    return (
      <div key={k} style={{ marginTop: 6 }}>
        <button onClick={() => { setOp({ ...op, [k]: !o }); rep(`${id}${k}`, !o); }} style={m ? MH(t) : { background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontFamily: t.font.family, fontSize: t.font.table.fontSize, fontWeight: t.weight.semibold, color: t.text.primary, textAlign: 'left' }}>
          {m ? <><span style={{ flex: 1, minWidth: 0 }}>{title} <span style={{ color: t.text.tertiary, fontWeight: t.weight.regular }}>{items.length}</span></span><span aria-hidden style={{ color: t.text.tertiary, transition: 'transform .2s', transform: o ? 'rotate(90deg)' : 'none' }}>›</span></> : <>{o ? '▾' : '▸'} {title} ({items.length})</>}
        </button>
        {o && <div className="gd-anim" style={{ marginLeft: m ? 0 : 14 }}>{items.map(([x, u], i) => { const [tg, tx] = /Главное|Постановления/.test(title) ? splitTag(x) : [null, x]; return <Item m={m} key={i} tag={tg} text={tx} href={u || undefined} />; })}</div>}
      </div>
    );
  })}</>);
}

const BLUE_ = () => (DK ? '#409CFF' : 'rgb(10,100,214)');
let GDT0 = 0;
const gdTail = (add: number) => { let e = document.getElementById('gd-tail'); if (!e) { e = document.createElement('div'); e.id = 'gd-tail'; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); const f = () => { const x = document.getElementById('gd-tail'); if (!x || Date.now() - GDT0 < 1000) return; const h = parseFloat(x.style.height) || 0; if (!h) return; const nh = Math.max(0, Math.min(h, Math.ceil(window.innerHeight - x.getBoundingClientRect().top))); if (nh !== h) x.style.height = nh + 'px'; }; window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f); } else if (document.body.lastElementChild !== e) document.body.appendChild(e); GDT0 = Date.now(); e.style.height = Math.ceil((parseFloat(e.style.height) || 0) + Math.max(0, add)) + 'px'; };
let anchorGen = 0;
const anchorTo = (get: () => HTMLElement | null, tgt: number, zoom = 1) => {
  const g = ++anchorGen; let user = false; const stop = () => { user = true; };
  window.addEventListener('touchmove', stop, { passive: true, once: true }); window.addEventListener('wheel', stop, { passive: true, once: true });
  const fix = () => { if (g !== anchorGen || user) return; const r = get(); if (!r) return; const d = r.getBoundingClientRect().top - tgt; if (Math.abs(d) <= 3) return;
    const sp = scrollPar(r); if (sp) sp.scrollTop += d / zoom; else { const se = document.scrollingElement || document.documentElement; window.scrollTo({ top: se.scrollTop + d, behavior: 'auto' }); }
    const d2 = r.getBoundingClientRect().top - tgt; if (Math.abs(d2) > 3 && !sp) { r.style.scrollMarginTop = tgt + 'px'; r.scrollIntoView({ block: 'start', behavior: 'auto' }); } };
  requestAnimationFrame(() => requestAnimationFrame(fix)); [50, 200, 360, 450, 700].forEach((ms) => setTimeout(fix, ms));
  setTimeout(() => { window.removeEventListener('touchmove', stop); window.removeEventListener('wheel', stop); }, 750);
};
function SvPill({ n }: { n: number }) { const t = useGrokTheme(); return <span style={{ display: 'inline-block', minWidth: 22, textAlign: 'center', padding: '1px 7px', borderRadius: 9999, background: t.bg.subtle, border: `1px solid ${t.border.subtle}`, color: t.text.secondary, fontSize: t.font.caption.fontSize, fontWeight: t.weight.regular, lineHeight: 1.5 }}>{n}</span>; }
function SvLabel({ children }: { children: React.ReactNode }) { const t = useGrokTheme(); return <div style={{ color: BLUE_(), fontSize: t.font.caption.fontSize, fontWeight: t.weight.semibold, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{children}</div>; }
function SvItems({ title, items, m }: { title: string; items: [string, string][]; m?: boolean }) {
  return <>{items.map(([x, u], i) => { const [tg, tx] = /Главное|Постановления|Законопроекты/.test(title) ? splitTag(x) : [null, x]; return <Item m={m} key={i} tag={tg} text={tx} href={u || undefined} />; })}</>;
}
function SvFold({ onClick }: { onClick: () => void }) {
  const t = useGrokTheme();
  return <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 4px' }}><button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 36, padding: '0 16px', borderRadius: 9999, border: `1px solid ${t.border.subtle}`, background: t.bg.base, color: BLUE_(), fontFamily: t.font.family, fontSize: t.font.table.fontSize, fontWeight: t.weight.semibold, cursor: 'pointer' }}>Свернуть ↑</button></div>;
}
function SvFloat({ title, onClick }: { title: string; onClick: () => void }) {
  const t = useGrokTheme();
  return <button onClick={onClick} style={{ position: 'fixed', left: '50%', bottom: 18, transform: 'translateX(-50%)', zIndex: 50, display: 'inline-flex', alignItems: 'center', gap: 8, maxWidth: typeof window !== 'undefined' && window.innerWidth <= 700 ? 'calc(100vw - 136px)' : 'calc(100vw - 32px)', minHeight: 40, padding: '0 18px', borderRadius: 9999, border: `1px solid ${t.border.subtle}`, background: t.bg.base, boxShadow: `0 4px 16px ${t.border.subtle}, 0 1px 3px ${t.border.subtle}`, color: BLUE_(), fontFamily: t.font.family, fontSize: t.font.table.fontSize, fontWeight: t.weight.semibold, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Свернуть ↑ <span style={{ color: t.text.secondary, fontWeight: t.weight.regular, overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span></button>;
}
function SvAcc({ sub, open, set, m, last }: { sub: FSub; open: boolean; set: (o: boolean) => void; m?: boolean; last?: boolean }) {
  const t = useGrokTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [title, items] = sub;
  const close = () => { set(false); svBack(ref.current); };
  const fl = useFloat(ref, open);
  return (
    <div ref={ref} style={{ borderBottom: last && !open ? 'none' : `1px solid ${t.border.subtle}` }}>
      <button aria-expanded={open} onClick={() => { if (open) { close(); return; } const tg = ref.current ? Math.max(ref.current.getBoundingClientRect().top, svPin()) : 0; set(true); anchorTo(() => ref.current, tg, GZ); }} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: m ? 48 : 42, padding: m ? '10px 2px' : '8px 2px', position: 'static', top: 'var(--gd-top, 0px)', zIndex: 4, background: t.bg.base, border: 'none', boxShadow: 'none', cursor: 'pointer', fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize, fontWeight: t.weight.semibold, color: open ? BLUE_() : t.text.primary, textAlign: 'left' }}>
        <span style={{ flex: 1, minWidth: 0 }}>{title}</span>
        <SvPill n={items.length} />
        <span aria-hidden style={{ color: t.text.tertiary, width: 14, textAlign: 'center', transition: 'transform .2s', transform: open ? 'rotate(90deg)' : 'none' }}>›</span>
      </button>
      {open && <div className="gd-anim" style={{ paddingBottom: 6 }}><SvItems title={title} items={items} m={m} /><SvFold onClick={close} /></div>}
      {fl && <SvFloat title={title} onClick={close} />}
    </div>
  );
}
function SvSection({ subs, m, idp, cur, setCur }: { subs: FSub[]; m?: boolean; idp: string; cur: string | null; setCur: (k: string | null) => void }) {
  return <div>{subs.map((s, k) => <SvAcc key={idp + k} sub={s} m={m} last={k === subs.length - 1} open={cur === idp + '#' + k} set={(o) => setCur(o ? idp + '#' + k : null)} />)}</div>;
}
function buildFS(day: string, votes: Vote[]): Record<string, FSub[]> { return newsOnly(buildFS0(day, votes)); }
function buildFS0(day: string, votes: Vote[]): Record<string, FSub[]> {
  if (FULL[day]) return parseFull(FULL[day]);
  const S = SUM[day] || {};
  const laws: Record<string, Vote[]> = {};
  const dec: Vote[] = [];
  votes.forEach((v) => {
    if (!v.ok) return;
    const r = normRead(v.reading);
    if (/^\d+-\d+$/.test(v.doc) && ['1-е', '2-е', '3-е'].includes(r)) { if (!(laws[r] || []).some((x) => x.doc === v.doc)) (laws[r] = laws[r] || []).push(v); }
    else if (r === '—' && (v.doc === '—' || v.doc.startsWith('Пост'))) dec.push(v);
  });
  const word: Record<string, string> = { '1-е': 'первом', '2-е': 'втором', '3-е': 'третьем' };
  const D: FSub[] = [];
  if (S.nv && (S.d || []).length) D.push(['Главное за день', (S.d as string[][]).map((g) => [`${g[0]}: ${g[1]}`, g[2]] as [string, string])]);
  if (!S.nv) ['3-е', '2-е', '1-е'].filter((r) => laws[r]).forEach((r) => D.push([`Законопроекты, принятые ${r === '2-е' ? 'во' : 'в'} ${word[r]} чтении`, laws[r].map((v) => [`${v.doc}: ${v.q} (${v.total[0]} за)`, `http://vote.duma.gov.ru/vote/${v.id}`] as [string, string])]));
  if (!S.nv && dec.length) D.push(['Постановления и организационные решения', dec.map((v) => [`${v.doc !== '—' ? v.doc + ': ' : ''}${v.q}`, `http://vote.duma.gov.ru/vote/${v.id}`] as [string, string])]);
  const gov: string[][] = S.g || [];
  const G: FSub[] = gov.length ? [['Главное за день', gov.map((g) => [`${g[0]}: ${g[1]}`, S.nv ? g[2] : `http://government.ru/news/${g[2]}/`] as [string, string])]] : [];
  return { 'Госдума': D, 'Правительство': G };
}
/* 16.11.2026: оперативные новости (data/live.json, GDX.live) — заголовок и ссылка с официального сайта, время публикации; приходят в течение дня.
   Новость, уже собранная в данные дня (та же ссылка), второй раз не показывается; пришедшие после открытия (fresh) ждут нажатия плашки. */
const liveAll = (): any[] => (GDX && GDX.live ? GDX.live.items : []);
const liveFresh = (): Set<string> => (GDX && GDX.live ? GDX.live.fresh : new Set());
/* 26.11.2026: акт или заседание, которые уже стоят в календаре (документ органа в ORG, заседание Правительства в CAL.g), не повторяются
   оперативной новостью с той же ссылкой (http/https и «www.» не различаем): в календаре остается карточка, из новостей повтор убран. */
const normU = (u: string) => (u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
let calUK = ''; let calUS = new Set<string>();
function calUrls(): Set<string> {
  const k = ORG.length + ':' + CAL.g.length; if (k === calUK) return calUS;
  const s = new Set<string>(); ORG.forEach((x: any) => { if (x && x.u) s.add(normU(x.u)); });
  CAL.g.forEach((g: any) => (Array.isArray(g) ? g : []).forEach((v: any) => { if (typeof v === 'string' && /^https?:\/\//.test(v)) s.add(normU(v)); }));
  calUK = k; calUS = s; return s;
}
function newsItems(d: string): NItem[] {
  const out: NItem[] = []; const fs = buildFS(d, DATA[d] ? parse(DATA[d]) : []);
  ([['gd', fs['Госдума'] || []], ['gov', fs['Правительство'] || []]] as [string, FSub[]][]).forEach(([o, subs]) => subs.forEach(([h, it]) => it.forEach(([x, u]) => {
    const [tg, tx] = /Главное|Постановления|Законопроекты/.test(h) ? splitTag(x) : [null, x];
    out.push({ o, sec: /^Главное/.test(h) ? '' : h, tag: tg, text: tx, sub: '', u: u || '' }); })));
  ORGK.forEach((o) => newsOrg(o, d).forEach((x: any) => out.push({ o, sec: '', tag: null, text: x.st || x.t || '', sub: orgSut(x)[0] || x.x || '', u: x.u && isOff(x.u) ? x.u : '' })));
  const have = new Set(out.map((x) => x.u).filter(Boolean)); const fr = liveFresh(); const inCal = calUrls();
  const lv = liveAll().filter((x: any) => x.d === d && !have.has(x.u) && !inCal.has(normU(x.u)) && !fr.has(x.u) && isOff(x.u)).sort((a: any, b: any) => (b.tm || '').localeCompare(a.tm || ''));
  /* 18.11.2026: текст новости (b) приходит из live.json; новость, уже попавшая в данные дня (та же ссылка), тоже получает его — нажатие открывает карточку */
  const lb = new Map<string, string[]>(); liveAll().forEach((x: any) => { if (x.u && Array.isArray(x.b) && x.b.length) lb.set(x.u, x.b); });
  return [...lv.map((x: any) => ({ o: x.o, sec: '', tag: null, text: x.t, sub: x.x || '', u: x.u, tm: x.tm || '', live: true, b: lb.get(x.u), d: x.d })), ...out.map((x) => (x.u && lb.has(x.u) ? { ...x, b: lb.get(x.u), d } : x))];
}
/* 16.11.2026: лента для календаря — orgs: выбранные в «Фильтрах» органы, новости и документы всех дней подряд (без нажатия на день);
   only: один день (новости под событиями выбранного дня — так и в понедельник, когда у Госдумы и Правительства заседаний нет, видно, что было) */
const orgDocs = (d: string, orgs: string[]): NItem[] => ORG.filter((x: any) => orgPub(x) && x.d === d && orgs.includes(x.o)).map((x: any) => ({ o: x.o, sec: '', tag: x.k || x.ty || null, text: x.st || x.t || '', sub: orgSut(x)[0] || x.x || '', u: x.u && isOff(x.u) ? x.u : '' }));
function NewsFeed({ m, peek, months, more, focus, orgs, only }: { m: boolean; peek?: boolean; months: string[]; more: null | (() => void); focus?: string; orgs?: string[]; only?: string }) {
  const t = useGrokTheme(); useGDV(); const dk = t.kind === 'dark'; const nslot = useHSlot(m && !peek && !orgs && !only); if (orgs && !only) gdNeed(months);
  const dayItems = (d: string): NItem[] => (orgs ? [...newsItems(d), ...orgDocs(d, orgs)].filter((x) => orgs.includes(x.o)) : newsItems(d));
  /* 12.11.2026: день выбирается переключателем «‹ 11 ноября ›» (как месяц во «Вступают в силу»); показаны новости одного дня.
     Дальше самого раннего загруженного дня стрелка «‹» подгружает предыдущий месяц и переходит на его последний день. */
  const [sel, setSel] = useState<string | null>(focus && /^\d\d\.\d\d\.\d{4}$/.test(focus) ? focus : null);
  const [wantOlder, setWantOlder] = useState<string | null>(null);
  const [src, setSrc] = useState<string>('all'); const [nq, setNq] = useState(''); useEffect(() => { const h = () => setNq(''); window.addEventListener('gd-search-reset', h); return () => window.removeEventListener('gd-search-reset', h); }, []); const [fo, setFo] = useState(false); const [nop, setNop] = useState<NItem | null>(null);
  useEscape(!!(fo), () => setFo(false));
  const col = (o: string) => (o === 'gd' ? t.text.accent : o === 'gov' ? (dk ? '#3CCB9C' : '#009E73') : orgCol(o, dk));
  const name = (o: string) => (NSRC.find((x) => x[0] === o) || [o, ORGN[o] || o])[1];
  const sAllN = !!nq.trim(); if (sAllN) gdNeed(null); /* 22.11.2026: поиск идет по всем дням, а не только по загруженным месяцам */
  const keys = new Set<string>([...Object.keys(FULL), ...Object.keys(SUM), ...Object.keys(SFN), ...ORGNEWS.map((x: any) => x.d), ...liveAll().filter((x: any) => !liveFresh().has(x.u)).map((x: any) => x.d), ...(orgs ? ORG.map((x: any) => x.d) : [])]);
  const days = [...keys].filter((d) => /^\d\d\.\d\d\.\d{4}$/.test(d) && (months.includes(d.slice(3)) || sAllN || liveAll().some((x: any) => x.d === d) || d === only) && (!only || d === only) && dayItems(d).length > 0).sort((a, b) => +pd(b) - +pd(a));
  useEffect(() => { if (!wantOlder) return; const o = days.find((d) => pd(d) < pd(wantOlder)); if (o) { setSel(o); setWantOlder(null); } else if (!more) setWantOlder(null); });
  const cur = sel && days.includes(sel) ? sel : days[0] || null;
  const ix = cur ? days.indexOf(cur) : -1;
  const older = ix >= 0 && ix < days.length - 1 ? days[ix + 1] : null; const newer = ix > 0 ? days[ix - 1] : null;
  const goOlder = () => { if (older) setSel(older); else if (more && cur) { setWantOlder(cur); more(); } };
  const items = cur ? newsItems(cur) : [];
  const cnt: Record<string, number> = {}; items.forEach((x) => { cnt[x.o] = (cnt[x.o] || 0) + 1; });
  const shown = src === 'all' ? items : items.filter((x) => x.o === src);
  const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'источник'; } };
  const nb = (dis: boolean) => ({ width: 34, height: 34, padding: 0, border: 'none', borderRadius: 9, background: 'transparent', color: t.text.secondary, fontSize: 20, lineHeight: 1, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.3 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } as any);
  const chip = (k: string, l: string, n: number) => { const on = src === k; return <button key={k} data-nsrc={k} aria-pressed={on} onClick={(e: any) => { setSrc(k); try { e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (x) {} }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, minHeight: 30, padding: '0 11px', borderRadius: 9999, border: 'none', background: on ? t.fill.accentSubtle : t.bg.subtle, color: on ? t.text.accent : t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>{l}<span style={{ fontSize: 12, color: on ? t.text.accent : t.text.tertiary, fontVariantNumeric: 'tabular-nums' }}>{n}</span></button>; };
  const dd = cur ? pd(cur) : null;
  /* 16.11.2026: на телефоне выбранный орган или поиск показывают новости за все загруженные дни (по дням, от новых к старым) */
  const allM = !!orgs || (m && (src !== 'all' || !!nq.trim()));
  const nok = (x: NItem) => !nq.trim() || mqOk(nq, `${x.tag || ''} ${x.text} ${x.sub} ${name(x.o)}`);
  const allD: [string, NItem[]][] = allM || fo ? days.map((d) => [d, dayItems(d).filter(nok)] as [string, NItem[]]) : [];
  const acnt: Record<string, number> = {}; allD.forEach(([, a]) => a.forEach((x) => { acnt[x.o] = (acnt[x.o] || 0) + 1; })); const atot = allD.reduce((n, [, a]) => n + a.length, 0);
  const allS = allD.map(([d, a]) => [d, src === 'all' || orgs ? a : a.filter((x) => x.o === src)] as [string, NItem[]]).filter(([, a]) => a.length > 0); const allN = allS.reduce((n, [, a]) => n + a.length, 0);
  const tile = (x: NItem, i: number) => { const hb = !!(x.b && x.b.length); const Tg: any = hb ? 'div' : x.u ? 'a' : 'article'; const c = col(x.o); return <Tg key={i} data-newsitem={x.o} {...(hb ? { 'data-ntext': '1', role: 'button', tabIndex: 0, onClick: () => setNop(x), onKeyDown: (k: any) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); setNop(x); } } } : {})} className="gd-rw" {...(!hb && x.u ? { href: x.u, title: `Открыть на ${host(x.u)}` } : {})} style={{ ...nvTile(c), display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', textDecoration: 'none', color: 'inherit', cursor: x.u || hb ? 'pointer' : 'default' }}>
        <OrgMark o={x.o} c={c} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><span style={nvPill(c)}>{x.tag || name(x.o)}</span>{x.tm ? <span data-ntm="1" style={{ fontSize: 12, color: t.text.tertiary, fontVariantNumeric: 'tabular-nums' }}>{x.tm}</span> : null}</span>
          <div style={{ fontSize: m ? 14.5 : 14, lineHeight: 1.4, color: t.text.primary, overflowWrap: 'anywhere' }}>{x.text}</div>
          {x.sub ? <div className="gd-cl2" style={{ fontSize: 13, lineHeight: 1.4, color: t.text.secondary }}>{x.sub}</div> : null}
        </div>
        {hb ? <span aria-hidden style={{ flex: 'none', color: t.text.tertiary }}>›</span> : x.u && <span aria-hidden style={{ flex: 'none', color: t.text.tertiary }}>↗</span>}
      </Tg>; };
  const fN = src !== 'all' ? 1 : 0;
  const nNew = [...liveFresh()].length; const ackNew = () => { if (GDX) GDX.ackLive(); setSel(null); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } };
  const newBar = nNew > 0 && !peek ? <button type="button" data-nnew={nNew} onClick={ackNew} style={{ alignSelf: 'center', display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 36, padding: '0 16px', borderRadius: 9999, border: 'none', background: t.text.accent, color: '#fff', fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 14px rgba(10,100,214,.35)' }}>↑ {nNew} {nNew % 10 === 1 && nNew % 100 !== 11 ? 'новая новость' : nNew % 10 >= 2 && nNew % 10 <= 4 && (nNew % 100 < 10 || nNew % 100 >= 20) ? 'новые новости' : 'новых новостей'}</button> : null;
  const mrow = m && !peek && nslot && !orgs ? createPortal(<div data-nprow="1" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: '1 1 0', minWidth: 0 }}><MSBox v={nq} set={setNq} k="nq" /></div><MFBtn k="nfopen" n={fN} open={fo} onClick={() => setFo(true)} /></div>, nslot) : null;
  if (allM) return <>{mrow}<div data-newsfeed="1" data-nall="1" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 0 }}>{newBar}
    {only ? null : <div data-nact="1" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>{orgs ? <span data-norgs="1" style={{ fontSize: 13, color: t.text.tertiary }}>{orgs.length <= 3 ? orgs.map((o) => name(o)).join(', ') : `Органов: ${orgs.length}`} — новости и документы: <b style={{ color: t.text.primary }}>{allN}</b></span> : null}{!orgs && src !== 'all' && <ZChip t={t} on l={name(src)} x onClick={() => setSrc('all')} />}{!orgs && <span style={{ fontSize: 13, color: t.text.tertiary }}>{nq.trim() ? 'Найдено' : 'Новостей'}: <b style={{ color: t.text.primary }}>{allN}</b> за {days.length ? `${days.length} ${days.length % 10 === 1 && days.length % 100 !== 11 ? 'день' : days.length % 10 >= 2 && days.length % 10 <= 4 && (days.length % 100 < 10 || days.length % 100 >= 20) ? 'дня' : 'дней'}` : '—'}</span>}</div>}
    {!allN && !only && (nq.trim() ? <EmptyState k="news" icon="find" title="Ничего не найдено" text={`По запросу «${nq.trim()}» новостей нет. Попробуйте другие слова.`} btn="Очистить поиск" onBtn={() => setNq('')} /> : orgs ? <EmptyState k="news" icon="news" title="Новостей нет" text="У выбранных органов за загруженные дни новостей нет." /> : <EmptyState k="news" icon="news" title="Новостей нет" text="У этого источника за загруженные дни новостей нет. Попробуйте другой источник." btn={src !== 'all' ? 'Показать все источники' : undefined} onBtn={() => setSrc('all')} />)}
    {allS.map(([d, a]) => { const z = pd(d); return <section key={d} data-newsday={d} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{only ? null : <div data-ndayh="1" style={{ position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 5, background: DK ? '#000000' : t.bg.base, padding: '4px 2px', fontSize: 15, fontWeight: 700, color: t.text.primary }}>{z.getDate()} {MON[z.getMonth()]}<span style={{ fontSize: 12.5, fontWeight: 400, color: t.text.tertiary, marginLeft: 6 }}>{WDL[z.getDay()]}</span></div>}{a.map(tile)}</section>; })}
    {more && !only && !sAllN && <button type="button" data-nmore="1" onClick={more} style={{ minHeight: 42, borderRadius: 12, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Показать более ранние дни</button>}
    {fo && nSheet()}
    {nop && newsCard(nop)}
  </div></>;
  /* 18.11.2026: нажатие на заголовок новости открывает карточку с текстом с официального сайта (поле b — абзацы; пока для новостей Правительства) */
  function newsCard(x: NItem) { const c = col(x.o); const dd = x.d ? pd(x.d) : null;
    return <NvModal onClose={() => setNop(null)} c={c} m={m} k="news"><div data-ncard="1" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: m ? '10px 16px 18px' : '14px 20px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingRight: 36 }}><OrgMark o={x.o} c={c} /><span style={nvPill(c)}>{name(x.o)}</span><span style={{ fontSize: 13, color: t.text.tertiary, fontVariantNumeric: 'tabular-nums' }}>{dd ? `${dd.getDate()} ${MON[dd.getMonth()]}` : ''}{x.tm && x.tm !== '00:00' ? ` · ${x.tm}` : ''}</span></div>
      <div data-ncardh="1" style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.3, color: t.text.primary, overflowWrap: 'anywhere' }}>{x.text}</div>
      <div data-ncardb="1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{(x.b || []).map((p, i) => <p key={i} style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary, overflowWrap: 'anywhere' }}>{p}</p>)}</div>
      {x.u && <a href={x.u} data-ncardsrc="1" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 12, border: `1px solid ${t.text.accent}`, color: t.text.accent, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>Открыть на {host(x.u)} ↗</a>}
      <div style={{ fontSize: 12, color: t.text.tertiary }}>Текст с официального сайта, без изменений.</div>
    </div></NvModal>; }
  function nSheet() { return createPortal(<><div className="gd-fade" onClick={() => setFo(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(8,12,18,.5)', zIndex: 60 }} />
      <div className="gd-sheet" role="dialog" aria-label="Фильтры новостей" style={{ position: 'fixed', left: 10, right: 10, bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))', maxHeight: 'calc(82vh - 10px)', borderRadius: 22, overflow: 'hidden', zIndex: 61, display: 'flex', flexDirection: 'column', background: t.bg.base, boxShadow: `inset 0 0 9px 0 ${nvMix(t.text.accent, 45)}, inset 0 0 0 1.5px ${nvMix(t.text.accent, 60)}, 0 0 22px 2px ${nvMix(t.text.accent, 30)}, 0 24px 60px rgba(0,0,0,.3)`, fontFamily: t.font.family }}>
        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, padding: '14px 16px 6px' }}><b style={{ fontSize: 17, color: t.text.primary }}>Фильтры</b><span style={{ flex: 1 }} /><button type="button" onClick={() => setSrc('all')} style={{ border: 'none', background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, cursor: 'pointer' }}>Сбросить</button><button type="button" data-zclose="1" aria-label="Закрыть" onClick={() => setFo(false)} style={{ marginLeft: 6, width: 32, height: 32, border: 'none', borderRadius: 16, background: 'transparent', color: t.text.secondary, fontSize: 22, lineHeight: 1, cursor: 'pointer' }}>×</button></div>
        <div style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0, padding: '0 16px 4px' }}><div data-nsrcs="1" style={{ ...nvBlk(), padding: '10px 12px' }}><div style={{ fontSize: 13, fontWeight: 600, color: t.text.secondary, marginBottom: 8 }}>Орган — новости за все загруженные дни</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <ZChip t={t} on={src === 'all'} pressed={src === 'all'} l="Все" n={atot} onClick={() => setSrc('all')} />{NSRC.filter(([k]) => acnt[k] || src === k).map(([k, l]) => <ZChip key={k} t={t} zk="nsrc" on={src === k} pressed={src === k} l={l} n={acnt[k] || 0} onClick={() => setSrc(k)} />)}</div></div></div>
        <div style={{ padding: 12, flexShrink: 0, borderTop: `1px solid ${t.border.subtle}` }}><button type="button" onClick={() => setFo(false)} style={{ width: '100%', minHeight: 46, border: 'none', borderRadius: 12, background: t.text.accent, color: '#fff', fontFamily: t.font.family, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>{src === 'all' && !nq.trim() ? 'Готово' : (() => { const q = src === 'all' ? atot : acnt[src] || 0, a = q % 10, b2 = q % 100; return `Показать ${q} ${a === 1 && b2 !== 11 ? 'новость' : a >= 2 && a <= 4 && (b2 < 12 || b2 > 14) ? 'новости' : 'новостей'}`; })()}</button></div>
      </div></>, document.body); }
  return <>{mrow}<div data-newsfeed="1" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 0 }}>
    <div data-nchips="1" style={{ position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 6, background: DK ? '#000000' : t.bg.base, margin: m ? '0 -14px' : 0, padding: m ? '2px 14px 2px' : '6px 0 8px' }}>
      {<div data-nday="1" style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: m ? 0 : 6 }}>
        <button aria-label="Предыдущий день" disabled={!older && !more} onClick={goOlder} style={nb(!older && !more)}>‹</button>
        <span style={{ flex: 1, textAlign: 'center', whiteSpace: 'nowrap' }}><span style={{ fontSize: 15, fontWeight: 700, color: t.text.primary }}>{dd ? `${dd.getDate()} ${MON[dd.getMonth()]}` : 'Новости'}</span>{dd && <span style={{ fontSize: 12.5, color: t.text.tertiary, marginLeft: 6 }}>{WDL[dd.getDay()]}</span>}</span>
        <button aria-label="Следующий день" disabled={!newer} onClick={() => newer && setSel(newer)} style={nb(!newer)}>›</button>
        {ix > 0 && <button onClick={() => setSel(days[0])} style={{ height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>Последние</button>}
      </div>}
      {!m && <div data-nchiprow="1" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' } as any}>{/* 14.11.2026 (12Б): все органы видны сразу, ряд переносится */}
        {chip('all', 'Все', items.length)}{NSRC.filter(([k]) => cnt[k]).map(([k, l]) => chip(k, l, cnt[k]))}
      </div>}
      {newBar && <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}>{newBar}</div>}
    </div>
    {!cur && <div style={{ ...card(t), padding: '14px 16px', color: t.text.secondary }}>{wantOlder ? 'Загружаю…' : 'Загружаю новости…'}</div>}
    {cur && !shown.length && <div style={{ ...card(t), padding: '14px 16px', color: t.text.secondary }}>У этого источника новостей в этот день нет</div>}
    {cur && shown.length > 0 && <section key={cur} data-newsday={cur} className={m ? undefined : 'gd-anim'} /* 16.11.2026: на телефоне без проявления — новости не моргают */ style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: m ? 10 : 12 }}>
      {/* новый вид, экран 6: широкие плитки — значок органа, рубрика в рамке, текст; нажатие открывает источник */}
      {shown.map((x, i) => tile(x, i))}
    </section>}
    {fo && nSheet()}
    {nop && newsCard(nop)}
  </div></>;
}

function Summary({ day, votes, m }: { day: string; votes: Vote[]; m?: boolean }) {
  const t = useGrokTheme();
  const FS = buildFS(day, votes);
  const D = FS['Госдума'] || [], G = FS['Правительство'] || [];
  const cnt = (x: FSub[]) => x.reduce((a, s) => a + s[1].length, 0);
  const [so, setSo] = useState<string | null>(null);
  useEffect(() => { setSo(null); }, [day]);
  return (
    <div data-svroot="1" style={{ marginBottom: 12 }}>
      <div style={{ ...card(t), marginBottom: 8, padding: m ? '14px 14px' : '14px 18px', letterSpacing: '-0.01em', fontFamily: t.font.family, fontSize: t.font.body1.fontSize, color: t.text.primary, fontWeight: t.weight.semibold }}>Сводка дня {day}</div>
      <div style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : '1fr 1fr', gap: 12, alignItems: so ? 'start' : 'stretch' }}>
        {([['Госдума', D], ['Правительство', G]] as const).map(([n, s]) => <div key={n} data-newsorg={n} style={{ ...card(t), minWidth: 0, padding: m ? '12px 14px 6px' : '12px 16px 6px', fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 6, borderBottom: `1px solid ${t.border.subtle}` }}><span style={{ flex: 1, color: BLUE_(), fontWeight: t.weight.semibold, fontSize: t.font.body1.fontSize }}>{n}</span><SvPill n={cnt(s as FSub[])} /></div>
          {(s as FSub[]).length ? <SvSection key={day + n} subs={s as FSub[]} m={m} idp={n} cur={so} setCur={setSo} /> : <div style={{ padding: '10px 2px', color: t.text.secondary }}>Подробности не раскрыты.</div>}
        </div>)}
        {ORGK.filter((o) => newsOrg(o, day).length > 0).map((o) => <OrgNews key={o} o={o} items={newsOrg(o, day)} m={m} cur={so} setCur={setSo} />)}
      </div>
    </div>);
}
function OrgNews({ o, items, m, cur, setCur }: { o: string; items: any[]; m?: boolean; cur: string | null; setCur: (k: string | null) => void }) {
  const t = useGrokTheme();
  const secs: [string, any[]][] = [...ORGTY.map(([k, l]) => [l, items.filter((x: any) => x.ty === k)] as [string, any[]]), ['Другое', items.filter((x: any) => !ORGTY.some(([k]) => k === x.ty))] as [string, any[]]].filter(([, a]) => a.length > 0);
  return <div data-newsorg={o} style={{ ...card(t), minWidth: 0, padding: m ? '12px 14px 6px' : '12px 16px 6px', fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 6, borderBottom: `1px solid ${t.border.subtle}` }}><span style={{ flex: 1, color: BLUE_(), fontWeight: t.weight.semibold, fontSize: t.font.body1.fontSize }}>{ORGN[o]}</span><SvPill n={items.length} /></div>
    {secs.map(([l, a], k) => { const id = o + '#' + k; const op = cur === id; return <div key={id} style={{ borderBottom: k === secs.length - 1 && !op ? 'none' : `1px solid ${t.border.subtle}` }}>
      <button aria-expanded={op} onClick={() => setCur(op ? null : id)} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: m ? 48 : 42, padding: m ? '10px 2px' : '8px 2px', background: t.bg.base, border: 'none', cursor: 'pointer', fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize, fontWeight: t.weight.semibold, color: op ? BLUE_() : t.text.primary, textAlign: 'left' }}>
        <span style={{ flex: 1, minWidth: 0 }}>{l}</span><SvPill n={a.length} /><span aria-hidden style={{ color: t.text.tertiary, width: 14, textAlign: 'center', transition: 'transform .2s', transform: op ? 'rotate(90deg)' : 'none' }}>›</span>
      </button>
      {op && <div className="gd-anim" style={{ paddingBottom: 6 }}>{a.map((x: any, i: number) => <OrgItem key={x.u + i} x={x} m={m} />)}<SvFold onClick={() => setCur(null)} /></div>}
    </div>; })}
  </div>;
}
/* 14.11.2026: единый вид окон по образцу окна законопроекта — заголовки 12px синие жирные, ссылки-пилюли без рамки */
const NVH = () => ({ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' as const, color: (DK ? '#409CFF' : 'rgb(10,100,214)'), marginBottom: 6 }) as const;
const NVLK = (t: any) => ({ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 11px', borderRadius: 14, border: 'none', background: DK ? '#2F3642' : '#DFE6F0', fontFamily: t.font.family, fontSize: 13, color: t.text.accent, textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' }) as any;
const OH = () => ({ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' as const, color: (DK ? '#409CFF' : 'rgb(10,100,214)'), marginBottom: 4 }) as const;
/* 19.11.2026 (правило 15): плитки документов без «Сути» и «Кого коснётся» скрываются только с ORG_HIDE_FROM; более ранние дни видны как раньше (пустые блоки «Суть»/«Кого коснётся» не показываются). Заседания и новости — как раньше. Документ без официального текста (поле nt) — строкой «Также опубликовано без текста» в блоке «Документ и даты» дня. Та же дата — pipeline/lib/common.py. */
const ORG_HIDE_FROM = '19.11.2026';
const orgHideFrom = (d: string) => orgDayKey(d) >= orgDayKey(ORG_HIDE_FROM);
const orgPub = (x: any) => !orgIsDoc(x) || orgHasTexts(x) || (!orgNoText(x) && !orgHideFrom(x.d));
function OrgItem({ x, m, noOrg }: { x: any; m?: boolean; noOrg?: boolean }) { /* 19.11.2026: noOrg — плитка под капсулой органа: орган не повторяется справа от плашки вида (в окне документа — остаётся) */
  const t = useGrokTheme(); const [op, setOp] = useState(false);
  const dl: string[][] = x.dl || []; const no = orgNo(x); const kind = x.sfi ? '' : x.kind || x.k || x.ty; const sutP = orgSut(x); const sutO = sutP.length > 0; /* 19.11.2026: «Суть» — только по тексту документа (абзацы через пустую строку); служебная строка о регистрации и опубликовании (x.x) — в блок «Документ и даты» */
  const p15 = { margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary } as const; const h = NVH(); const box = OBOX(t, m);
  const cw = m ? 108 : 116; const cb = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, width: cw, minHeight: 24, boxSizing: 'border-box', padding: '3px 6px', borderRadius: 12, fontSize: 12, fontWeight: 600, lineHeight: 1.25, textAlign: 'center', whiteSpace: 'normal', overflowWrap: 'anywhere', background: t.bg.subtle, color: t.text.secondary, border: `1px solid ${t.border.subtle}` } as any;
  const tog = () => { const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length) return; setOp(!op); };
  const host = x.u.replace(/^https?:\/\//, '').split('/')[0];
  /* новый вид: широкая плитка (значок с номером в цвете органа, вид документа в рамке, название); карточка — окном */
  const oc = orgCol(x.o, DK); const good = /одобр|принят|поддерж|назнач|избран|утвержд/i.test(x.stt || ''); const bad = /отклон|не принят|не одобр/i.test(x.stt || ''); const gl = x.o === 'sf' && (good || bad) ? (bad ? INK[1] : INK[0]) : oc;
  const pl = x.o === 'sf' ? (x.stt || kind) : (kind || x.stt); const bt = no ? String(no).replace(/^№\s*/, '№ ') : (x.o === 'sf' ? 'СФ' : (ORGN[x.o] || '').slice(0, 2));
  const hdr = (big?: boolean) => <><OrgMark o={x.o} c={oc} />{void bt}<span style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}><span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}>{pl && <span data-orgkind="1" style={nvPill(oc)}>{pl}</span>}{ORGN[x.o] && (big || !noOrg) && <span data-orgname="1" style={{ fontSize: big ? 13.5 : 12.5, lineHeight: 1.2, fontWeight: 600, color: t.text.secondary }}>{ORGN[x.o]}</span>}</span><span style={{ fontSize: big ? (m ? 17 : 19) : 14, lineHeight: 1.3, fontWeight: big ? 700 : t.weight.semibold, color: t.text.primary, textAlign: 'left' }}>{big ? x.st || x.tf || x.t : x.st || x.t}</span></span></>; /* 19.11.2026: в раскрытой карточке — полное название (tf), без обрезки */
  const blk = { ...nvBlk(), padding: m ? '10px 12px' : '12px 14px' } as any;
  return (
    <div data-orgitem="1" data-orgopen={op ? '1' : undefined} style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      <div data-orgrow="1" className="gd-rw" role="button" tabIndex={0} aria-expanded={op} onClick={tog} onKeyDown={(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); setOp(!op); } }} style={{ ...nvTile(gl), height: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px' }}>{hdr()}</div>
      {op && <NvModal onClose={() => setOp(false)} c={gl} m={m}><div data-orgbody="1">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}>{hdr(true)}</div>
        <div style={{ padding: m ? '4px 12px 14px' : '4px 18px 18px', display: 'grid', gridTemplateColumns: m || !((sutO || x.who) && (x.no || x.full || dl.length || x.nb)) ? '1fr' : '1fr 1fr', gap: 12, alignItems: 'start' }}>
        {(!!sutO || !!x.who) && <div style={{ ...blk, display: 'flex', flexDirection: 'column', gap: 14 }}>{sutO && <div data-orgsut="1"><div style={h}>Суть</div>{sutP.map((q, i) => <p key={i} style={{ ...p15, marginTop: i ? 10 : 0 }}>{q}</p>)}</div>}{x.who && <div data-orgwho="1"><div style={h}>Кого коснётся</div><p style={p15}>{x.who}</p></div>}</div>}
        <div data-orgdoc="1" style={blk}><div style={h}>Документ и даты</div>
          <p style={{ ...p15, fontSize: 13, color: t.text.secondary }}>{ORGN[x.o]}{x.stt ? ` · ${x.stt}` : ''}</p>
          {x.no && <p style={{ ...p15, marginTop: 4, fontWeight: t.weight.semibold }}>{x.no}</p>}
          {x.full && <p style={{ ...p15, marginTop: x.no ? 4 : 0, fontSize: 14, color: t.text.secondary }}>{x.full}</p>}
          {dl.length > 0 && <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>{dl.map(([a, b2], i) => <div key={i} style={{ display: 'flex', flexWrap: 'wrap', gap: '0 8px', fontSize: 14 }}><span style={{ color: t.text.secondary }}>{a}:</span><span style={{ color: t.text.primary, fontVariantNumeric: 'tabular-nums' }}>{b2}</span></div>)}</div>}
          {!dl.length && <p style={{ ...p15, marginTop: 6, fontSize: 14, color: t.text.secondary, fontVariantNumeric: 'tabular-nums' }}>{x.ty === 'заседание' ? 'Заседание' : 'Опубликовано'}: {x.d}</p>}
          {!dl.length && x.x && x.x !== sutP.join(' ') && <p data-orgx="1" style={{ ...p15, marginTop: 4, fontSize: 14, color: t.text.secondary }}>{x.x}</p>}
          {x.nb && <p style={{ ...p15, marginTop: 8, fontSize: 13, color: t.text.tertiary }}>{x.nb}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}><a className="gd-lnk" href={x.u} onClick={(k) => k.stopPropagation()} style={NVLK(t)}>Источник: {host} ↗</a></div>
        </div>
        </div>
      </div></NvModal>}
    </div>);
}
 /* короткие названия считаются один раз на документ: регулярные выражения не гоняются при каждом открытии ленты */
 /* ds/ms/ys — несколько выбранных дней (ДД.ММ.ГГГГ), месяцев (ММ.ГГГГ) и лет, как в «Итогах голосований»; пусто — один период от cur */ /* mode/cur — период карты и панели «Фильтры» (общий) */
let OMDC: { n: number; v: any[] } | null = null; /* список документов пересчитывается только когда в ORG добавились записи (подгрузили месяц) */
const omDocs = (): any[] => { if (!OMDC || OMDC.n !== ORG.length) OMDC = { n: ORG.length, v: ORG.filter((x: any) => orgPub(x) && orgIsDoc(x) && x.ty !== 'заседание') }; return OMDC.v; };

const omC0 = (): Date => { if (OMS.cur) return OMS.cur; const all = omDocs(); const l = all.reduce((a: string, x: any) => (!a || orgDayKey(x.d) > orgDayKey(a) ? x.d : a), ''); return l ? OMD(l) : new Date(); };
/* период карты и панели «Фильтры»: ok(дата) — попадает ли день, need — месяцы для подгрузки, label — подпись «Выбрано: …» */
/* «Сегодня» на карте: документы выходят по будням, поэтому в выходной (если в этот день документов нет) — последний день с документами, а при их отсутствии — предыдущая пятница */
const omToday = (): Date => { const t = new Date(); const has = new Set(omDocs().map((x: any) => x.d)); if (has.has(OMF(t))) return t; let best: Date | null = null; for (const k of has) { const d = OMD(k as string); if (d <= t && (!best || d > best)) best = d; } return best || t; }; /* 22.11.2026: «сегодня» — последний день с документами (в день без документов, например утром или в выходной, пустой день не показывается) */
const omPeriod = (): { ok: (d: Date) => boolean; label: string; need: string[]; days: string[]; mks: string[]; yrs: number[] } => {
  const mode = OMS.mode, c0 = omC0(); const sortD = (a: string[]) => [...a].sort((x, y) => +OMD(x) - +OMD(y)); const sortM = (a: string[]) => [...a].sort((x, y) => (x.slice(3) + x.slice(0, 2)).localeCompare(y.slice(3) + y.slice(0, 2)));
  const days = sortD(OMS.ds.length ? OMS.ds : [OMF(c0)]); const mks = sortM(OMS.ms.length ? OMS.ms : [omMkD(c0)]); const yrs = [...(OMS.ys.length ? OMS.ys : [c0.getFullYear()])].sort((a, b) => a - b);
  if (mode === 'day') return { ok: (d) => days.includes(OMF(d)), label: [...new Set(days.map((k) => k.slice(3)))].map((mk) => days.filter((k) => k.slice(3) === mk).map((k) => +k.slice(0, 2)).join(', ') + ' ' + OMMN[+mk.slice(0, 2) - 1]).join('; '), need: [...new Set(days.map((k) => k.slice(3)))], days, mks, yrs };
  if (mode === 'week') { const ws = sortD(OMS.ws.length ? OMS.ws : [OMF(OMMON(c0))]); const rs = ws.map((w) => { const a = OMD(w); return [a, OMA(a, 6)] as [Date, Date]; });
    const one = (a: Date, b: Date) => a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${OMMN[b.getMonth()]}` : `${a.getDate()} ${OMMN[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${OMMN[b.getMonth()].slice(0, 3)}`;
    const adj = rs.every((r, i) => i === 0 || +r[0] - +rs[i - 1][0] === 7 * 864e5);
    return { ok: (d) => rs.some(([a, b]) => d >= a && d <= b), label: rs.length === 1 ? one(rs[0][0], rs[0][1]) : `${OMPL(rs.length, ['неделя', 'недели', 'недель'])}${adj ? ': ' + one(rs[0][0], rs[rs.length - 1][1]) : ''}`, need: [...new Set(rs.flatMap(([a, b]) => [omMkD(a), omMkD(b)]))], days, mks, yrs }; }
  if (mode === 'month') return { ok: (d) => mks.includes(omMkD(d)), label: [...new Set(mks.map((k) => k.slice(3)))].map((y) => mks.filter((k) => k.slice(3) === y).map((k, i) => (i ? OMMI[+k.slice(0, 2) - 1].toLowerCase() : OMMI[+k.slice(0, 2) - 1])).join(', ') + ' ' + y).join('; '), need: mks, days, mks, yrs };
  return { ok: (d) => yrs.includes(d.getFullYear()), label: yrs.length > 1 ? `${yrs.join(', ')} годы` : `${yrs[0]} год`, need: yrs.flatMap((y) => Array.from({ length: 12 }, (_, i) => `${String(i + 1).padStart(2, '0')}.${y}`)), days, mks, yrs };
};
/* 22.11.2026: стрелки «‹ ›» в режиме «День» переходят к ближайшему дню с документами, пропущенные даты не показываются */
const omStep = (n: number) => { const c0 = omC0(), mode = OMS.mode; let dayTo: Date | null = null; if (mode === 'day') { const cur = orgDayKey(OMF(c0)); const ks = [...new Set(omDocs().map((x: any) => x.d as string))].sort((x, y) => orgDayKey(x).localeCompare(orgDayKey(y))); const t = n > 0 ? ks.find((k) => orgDayKey(k) > cur) : [...ks].reverse().find((k) => orgDayKey(k) < cur); if (!t) return; dayTo = OMD(t); } setOMS({ ds: [], ms: [], ys: [], ws: [], cur: mode === 'day' ? dayTo! : mode === 'week' ? OMA(c0, 7 * n) : mode === 'month' ? new Date(c0.getFullYear(), c0.getMonth() + n, 1) : new Date(c0.getFullYear() + n, 0, 1) }); };
function OrgDocWin({ x, m, onClose }: { x: any; m?: boolean; onClose: () => void }) {
  const t = useGrokTheme(); const oc = orgCol(x.o, DK); const sutP = orgSut(x); const who = orgWho(x); const no = orgNo(x); const kind = omKind(x);
  const h = NVH(); const blk = { ...nvBlk(), padding: m ? '10px 12px' : '12px 14px' } as any; const p15 = { margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary } as const; const host = String(x.u || '').replace(/^https?:\/\//, '').split('/')[0];
  return <NvModal onClose={onClose} c={oc} m={m} k="orgdoc"><div data-orgdocwin="1">
    <div style={{ padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}><span style={nvPill(oc)}>{kind}</span><span style={{ fontSize: 13, color: t.text.secondary }}>{ORGN[x.o] || ''}{no ? ` · ${no}` : ''} · {String(x.d).slice(0, 5)}</span></div>
      <div data-orgdoctitle="1" style={{ fontSize: m ? 19 : 21, lineHeight: 1.3, fontWeight: 700, color: t.text.primary, marginTop: 8 }}>{omTitle(x)}</div>
    </div>
    <div style={{ padding: m ? '4px 12px 14px' : '4px 18px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {sutP.length > 0 && <div style={blk}><div style={h}>Суть</div>{sutP.map((q, i) => <p key={i} style={{ ...p15, marginTop: i ? 10 : 0 }}>{q}</p>)}</div>}
      {!!who && <div style={blk}><div style={h}>Кого коснётся</div><p style={p15}>{who}</p></div>}
      <div style={blk}><div style={h}>Полное название</div><p style={{ ...p15, fontSize: 14, color: t.text.secondary }}>{x.tf || x.t}</p></div>
      {!!x.u && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}><a className="gd-lnk" href={x.u} style={NVLK(t)}>Официальный текст: {host} ↗</a></div>}
    </div></div></NvModal>;
}
function EmptyState({ icon, title, text, btn, onBtn, k }: { icon: string; title: string; text: string; btn?: string; onBtn?: () => void; k?: string }) {
  const t = useGrokTheme();
  return <div data-empty={k || '1'} role="status" style={{ textAlign: 'center', padding: '26px 14px', margin: '8px 0' }}>
    <span aria-hidden style={{ width: 64, height: 64, borderRadius: 32, margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: nvMix(t.text.accent, 14), color: t.text.accent }}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={EMI[icon] || EMI.cal} /></svg></span>
    <b style={{ display: 'block', fontSize: 17, marginBottom: 6, color: t.text.primary }}>{title}</b>
    <p style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.45, color: t.text.secondary }}>{text}</p>
    {btn && onBtn && <button type="button" data-emptybtn="1" onClick={onBtn} style={{ minHeight: 44, padding: '0 20px', border: 'none', borderRadius: 12, background: t.text.accent, color: DK ? '#04101F' : '#FFFFFF', font: 'inherit', fontSize: 15, fontWeight: 650, cursor: 'pointer' }}>{btn}</button>}
  </div>;
}
function PeriodHead({ ns, m, modes, mode, setMode, label, step, showToday, goToday, strip, anchor, today, cell, items, done }: { done?: string; ns: string; m: boolean; modes: [string, string][]; mode: string; setMode: (k: string) => void; label: string; step: (n: number) => void; showToday: boolean; goToday: () => void; strip: { k: string; w: string; n: number; on: boolean; has: boolean; f: () => void }[] | null; anchor: Date; today: Date; cell: (d: Date) => { on: boolean; has: boolean; f: () => void }; items: PHItem[] | null }) {
  const t = useGrokTheme(); const dk = t.kind === 'dark'; const [open, setOpen] = useState(false); const [vm, setVm] = useState<Date>(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const ac = t.text.accent; const on = dk ? 'rgba(64,156,255,.16)' : 'rgba(10,100,214,.1)'; const isCal = mode === 'day' || mode === 'week';
  const arrow = { width: 36, height: 28, padding: 0, border: 'none', borderRadius: 10, background: 'transparent', color: t.text.secondary, fontSize: 22, lineHeight: 1, cursor: 'pointer', flex: 'none' } as any;
  const y = vm.getFullYear(), mo = vm.getMonth(); const off = (new Date(y, mo, 1).getDay() + 6) % 7; const nd = new Date(y, mo + 1, 0).getDate();
  const cells: any[] = []; if (open && isCal) { for (let i = 0; i < off; i++) cells.push(<span key={'e' + i} />); for (let d = 1; d <= nd; d++) { const x = new Date(y, mo, d); const c = cell(x); const td = x.toDateString() === today.toDateString();
    cells.push(<button key={d} type="button" data-cell={OMF(x)} {...{ [`data-${ns}cell`]: OMF(x) }} aria-pressed={c.on} onClick={c.f} style={{ position: 'relative', height: 34, padding: 0, border: `1.5px solid ${c.on ? ac : td ? t.border.default : t.border.subtle}`, background: c.on ? on : 'transparent', color: c.on ? ac : t.text.primary, fontWeight: c.on ? 700 : 400, font: 'inherit', fontSize: 14, borderRadius: 10, cursor: 'pointer', opacity: c.has || c.on ? 1 : 0.45 }}>{d}{c.has && <i aria-hidden style={{ position: 'absolute', left: '50%', bottom: 3, width: 4, height: 4, marginLeft: -2, borderRadius: 2, background: dk ? '#3CCB7F' : '#1B9E5A' }} />}</button>); } }
  return <div data-periodhead="1" style={{ display: 'flex', flexDirection: 'column', marginBottom: -6 /* 22.11.2026: ближе к списку под выбором даты */ }}>
    <div role="tablist" aria-label="Период" style={{ display: 'flex', gap: 2, padding: 3, borderRadius: 12, background: t.bg.subtle, border: `1px solid ${t.border.default}` }}>{modes.map(([k, l]) => <button key={k} type="button" role="tab" {...{ [`data-${ns}mode`]: k }} aria-selected={mode === k} onClick={() => setMode(k)} style={{ flex: 1, minWidth: 0, height: 34, border: 'none', borderRadius: 9, background: mode === k ? (dk ? '#1C1C1E' : '#FFFFFF') : 'transparent', color: mode === k ? ac : t.text.secondary, font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', boxShadow: mode === k ? '0 1px 3px rgba(0,0,0,.3)' : 'none' }}>{l}</button>)}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 2 }}>
      <button type="button" {...{ [`data-${ns}prev`]: '1' }} aria-label="Назад" onClick={() => step(-1)} style={arrow}>‹</button>
      <button type="button" {...{ [`data-${ns}label`]: '1' }} aria-expanded={open} onClick={() => { setOpen(!open); setVm(new Date(anchor.getFullYear(), anchor.getMonth(), 1)); }} style={{ flex: 1, minWidth: 0, height: 28, border: 'none', background: 'transparent', color: t.text.primary, font: 'inherit', fontSize: 15.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}>{label} <span aria-hidden style={{ fontSize: 11, color: t.text.tertiary }}>{open ? '▴' : '▾'}</span></button>
      <button type="button" {...{ [`data-${ns}next`]: '1' }} aria-label="Вперёд" onClick={() => step(1)} style={arrow}>›</button>
      {showToday && <button type="button" {...{ [`data-${ns}today`]: '1' }} onClick={goToday} style={{ flex: 'none', height: 30, padding: '0 11px', borderRadius: 9999, border: `1.5px solid ${ac}`, background: on, color: ac, font: 'inherit', fontSize: 13, fontWeight: 650, cursor: 'pointer' }}>Сегодня</button>}
    </div>
    {mode === 'day' && strip && <div {...{ [`data-${ns}week`]: '1' }} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 6 }}>{strip.map((d) => <button key={d.k} type="button" {...{ [`data-${ns}day`]: d.k }} aria-pressed={d.on} onClick={d.f} style={{ border: `1.5px solid ${d.on ? ac : 'transparent'}`, background: d.on ? on : 'transparent', color: d.on ? ac : t.text.primary, font: 'inherit', borderRadius: 12, padding: '4px 0', cursor: 'pointer', opacity: d.has || d.on ? 1 : 0.4 }}><span style={{ display: 'block', fontSize: 11, color: d.on ? ac : t.text.tertiary }}>{d.w}</span><b style={{ fontSize: 17 }}>{d.n}</b><i aria-hidden style={{ display: 'block', width: 5, height: 5, borderRadius: 3, margin: '2px auto 0', background: d.has ? (dk ? '#3CCB7F' : '#1B9E5A') : 'transparent' }} /></button>)}</div>}
    {open && <div {...{ [`data-${ns}${isCal ? 'month' : 'list'}`]: '1' }} style={{ marginTop: 8, padding: 10, borderRadius: 16, background: t.bg.base, boxShadow: `0 10px 26px rgba(0,0,0,${dk ? 0.55 : 0.15}), inset 0 0 0 1px ${t.border.default}` }}>
      {isCal ? <><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}><button type="button" aria-label="Предыдущий месяц" onClick={() => setVm(new Date(y, mo - 1, 1))} style={{ width: 30, height: 30, borderRadius: 15, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: ac, fontSize: 18, lineHeight: 1, cursor: 'pointer' }}>‹</button><b style={{ fontSize: 16 }}>{OMMI[mo]} {y}</b><button type="button" aria-label="Следующий месяц" onClick={() => setVm(new Date(y, mo + 1, 1))} style={{ width: 30, height: 30, borderRadius: 15, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: ac, fontSize: 18, lineHeight: 1, cursor: 'pointer' }}>›</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>{OMWD.map((w) => <small key={w} style={{ textAlign: 'center', fontSize: 12, color: t.text.tertiary, padding: '4px 0' }}>{w}</small>)}{cells}</div>
        <div data-phhint="1" style={{ fontSize: 12.5, color: t.text.tertiary, margin: '8px 2px 0' }}>{mode === 'week' ? 'Нажмите на день: неделя добавится к выбору, повторное нажатие снимет её. Можно выбрать несколько недель: итоги суммируются' : 'Можно выбрать несколько дней: итоги суммируются'}. Точка: в этот день есть данные.</div></>
      : <><div role="listbox" aria-multiselectable="true" style={{ display: 'flex', flexDirection: 'column', maxHeight: 228, overflowY: 'auto', overscrollBehavior: 'contain', borderRadius: 12, border: `1px solid ${t.border.default}`, background: t.bg.base }}>
        <div style={{ position: 'sticky', top: 0, zIndex: 1, padding: '7px 14px', fontSize: 12.5, color: t.text.tertiary, background: t.bg.base, borderBottom: `1px solid ${t.border.subtle}` }}>{mode === 'month' ? 'Месяцы' : 'Годы'} · выбрано: {(items || []).filter((x) => x.on).length}</div>
        {(items || []).map((x, i) => <button key={x.k} type="button" role="option" {...{ [`data-${ns}item`]: x.k }} aria-selected={x.on} aria-pressed={x.on} onClick={x.f} style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44, padding: '0 14px', border: 'none', borderTop: i ? `1px solid ${t.border.subtle}` : 'none', background: x.on ? nvMix(ac, 12) : 'transparent', color: t.text.primary, fontFamily: t.font.family, fontSize: 15, fontWeight: x.on ? 600 : 400, textAlign: 'left', cursor: 'pointer' }}>{x.l}<span aria-hidden style={{ width: 22, height: 22, borderRadius: 6, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#FFFFFF', background: x.on ? ac : 'transparent', border: `1.5px solid ${x.on ? ac : t.border.default}` }}>{x.on ? '✓' : ''}</span></button>)}</div>
        <div data-phhint="1" style={{ fontSize: 12.5, color: t.text.tertiary, margin: '8px 2px 0' }}>Можно выбрать несколько: итоги суммируются</div></>}
      <button type="button" {...{ [`data-${ns}done`]: '1' }} onClick={() => setOpen(false)} style={{ width: '100%', minHeight: 44, marginTop: 10, border: 'none', borderRadius: 12, background: ac, color: dk ? '#04101F' : '#FFFFFF', font: 'inherit', fontSize: 15, fontWeight: 650, cursor: 'pointer' }}>{done || 'Готово'}</button>
    </div>}
  </div>;
}
function OrgMap({ m }: { m: boolean }) {
  const t = useGrokTheme(); useGDV(); useCOF(); const oms = useOMS();
  const fall = oms.feed && COF.length > 0 && COF.length < COK.length; /* лента выбранных органов за все дни (после «Показать N карточек») */
  const mode = oms.mode; const setMode = (k: OMM) => setOMS({ mode: k, ds: [], ms: [], ys: [], ws: [] }); const cur = oms.cur; const setCur = (d: Date) => setOMS({ cur: d, ds: [], ms: [], ys: [], ws: [] });
  const [org, setOrg] = useState<string | null>(null); const [kind, setKind] = useState('Все');  const [doc, setDoc] = useState<any>(null);
  const all = omDocs(); const has = new Set(all.map((x: any) => x.d));
  const last = all.reduce((a: string, x: any) => (!a || orgDayKey(x.d) > orgDayKey(a) ? x.d : a), '');
  const today = new Date(); const c0 = cur || (last ? OMD(last) : today);
  const per = omPeriod(); const wt = gdNeed(per.need); /* месяцы периода подгружаются; пока их нет — плашка «Загружаю…» */
  const inR = all.filter((x: any) => { return per.ok(OMD(x.d)) && cof(x.o); }); /* фильтр органов действует и на карту */
  const step = omStep; const label = per.label;
  const by: Record<string, any[]> = {}; inR.forEach((x: any) => { (by[x.o] = by[x.o] || []).push(x); });
  const os = Object.keys(by).sort((a, b) => by[b].length - by[a].length || (ORGN[a] || a).localeCompare(ORGN[b] || b));
  const ink = t.text.primary; const sec = t.text.secondary; const ter = t.text.tertiary; const ac = t.text.accent;
  const btn = (on: boolean) => ({ border: 'none', background: on ? (DK ? '#1C1C1E' : '#FFFFFF') : 'transparent', color: on ? ac : sec, font: 'inherit', fontSize: 14, fontWeight: 600, height: 30, borderRadius: 9, cursor: 'pointer', flex: 1, boxShadow: on ? '0 1px 3px rgba(0,0,0,.3)' : 'none' }) as any;
  const nbS = { width: 34, height: 34, padding: 0, border: 'none', borderRadius: 9, background: 'transparent', color: t.text.secondary, fontSize: 20, lineHeight: 1, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } as any; /* как стрелки месяца в «Вступают в силу» */
  const rb3 = { width: 30, height: 30, borderRadius: 15, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: ac, fontSize: 18, lineHeight: 1, cursor: 'pointer', flex: 'none' } as any;
  const rb2 = { width: 36, height: 36, borderRadius: 18, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: ac, fontSize: 20, lineHeight: 1, cursor: 'pointer', flex: 'none' } as any;
  const openOrg = (o: string) => { go(o); setKind('Все'); window.scrollTo(0, 0); };
  const MKS = (GDX ? ([...GDX.M.months] as string[]) : []).sort((a, b) => (b.slice(3) + b.slice(0, 2)).localeCompare(a.slice(3) + a.slice(0, 2))); const YRS = [...new Set(MKS.map((k) => +k.slice(3)))].sort((a, b) => b - a);
  const phItems: PHItem[] | null = mode === 'month' ? MKS.map((k) => ({ k, l: `${OMMI[+k.slice(0, 2) - 1]} ${k.slice(3)}`, on: per.mks.includes(k), f: () => { const nx = per.mks.includes(k) ? per.mks.filter((z) => z !== k) : [...per.mks, k]; if (nx.length) setOMS({ ms: nx, cur: new Date(+nx[nx.length - 1].slice(3), +nx[nx.length - 1].slice(0, 2) - 1, 1) }); } }))
    : mode === 'year' ? YRS.map((yy) => ({ k: String(yy), l: String(yy), on: per.yrs.includes(yy), f: () => { const nx = per.yrs.includes(yy) ? per.yrs.filter((z) => z !== yy) : [...per.yrs, yy]; if (nx.length) setOMS({ ys: nx, cur: new Date(nx[nx.length - 1], 0, 1) }); } })) : null;
  const hdrBlock = <div data-orgmaphead="1"><PeriodHead ns="om" m={m} modes={OMPER as any} mode={mode} setMode={(k) => setMode(k as OMM)} label={label} step={step} showToday={!(mode === 'day' && per.days.length === 1 && OMF(c0) === OMF(omToday()))} goToday={() => setOMS({ mode: 'day', ds: [], ms: [], ys: [], ws: [], cur: omToday() })}
    strip={null /* 21.11.2026: полоса дней убрана по решению владельца: период выбирается стрелками и календарём */} anchor={c0} today={today}
    done={inR.length ? `Показать ${OMPL(inR.length, ['документ', 'документа', 'документов'])}` : 'Готово'} cell={(d) => ({ on: per.ok(d), has: has.has(OMF(d)), f: () => { if (mode === 'day' && !has.has(OMF(d))) return; if (mode === 'week') { const w = OMF(OMMON(d)); const c1 = OMS.ws.length ? OMS.ws : [OMF(OMMON(c0))]; const nx = c1.includes(w) ? c1.filter((z) => z !== w) : [...c1, w]; if (nx.length) setOMS({ ws: nx, cur: d }); return; } const f = OMF(d); const nx = per.days.includes(f) ? per.days.filter((z) => z !== f) : [...per.days, f]; if (nx.length) setOMS({ ds: nx, cur: d }); } })} items={phItems} /></div>;
  const wait = wt ? <GdWait st={wt} t={t} /> : null;
  /* лента одного органа */
  const sw = useRef<{ x: number; y: number } | null>(null);
  /* при смене «карта ↔ лента органа» страница встает в начало: лента не открывается «внизу», кнопка «назад» на виду */
  const first = useRef(true); const dirR = useRef(''); const pf = useRef(false); if (pf.current !== fall) { pf.current = fall; dirR.current = fall ? 'omIn' : 'omBack'; }
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo(0, 0); }, [org, fall]);
  /* длинная лента отрисовывается по частям: сначала первые карточки (переход плавный), остальные сразу после анимации */
  const lkey = `${org}|${fall}|${mode}|${+c0}|${kind}`; const [fullK, setFullK] = useState(''); useEffect(() => { const id = setTimeout(() => setFullK(lkey), 380); return () => clearTimeout(id); }, [lkey]); const lim = fullK === lkey ? 1e9 : 24;
  const feedOpen = !!(org || fall); const docOpen = !!doc; const toMapR = useRef<() => void>(() => {});
  useEscape(!!(feedOpen && !docOpen), () => toMapR.current()); /* Esc и «Назад» Telegram возвращают из ленты на карту */
  /* 21.11.2026: свайп слева направо возвращает из ленты органа на карту с любого места экрана (раньше — только по самой ленте: в коротком списке пустая область ниже не ловила жест) */
  useEffect(() => { if (!feedOpen || docOpen) return; let a: { x: number; y: number } | null = null;
    const ts = (e: TouchEvent) => { const q = e.touches[0]; const tg = e.target as HTMLElement | null; a = e.touches.length === 1 && q && !(tg && tg.closest && tg.closest('[role=group], input, textarea, [data-gdwin]')) ? { x: q.clientX, y: q.clientY } : null; };
    const te = (e: TouchEvent) => { const s0 = a; a = null; const q = e.changedTouches[0]; if (!s0 || !q) return; const dx = q.clientX - s0.x, dy = q.clientY - s0.y; if (dx > 60 && dx > Math.abs(dy) * 1.5) toMapR.current(); };
    const tc = () => { a = null; };
    window.addEventListener('touchstart', ts, { passive: true }); window.addEventListener('touchend', te, { passive: true }); window.addEventListener('touchcancel', tc, { passive: true });
    return () => { window.removeEventListener('touchstart', ts); window.removeEventListener('touchend', te); window.removeEventListener('touchcancel', tc); }; }, [feedOpen, docOpen]);
  const toMap = () => { if (fall) { setOMS({ feed: false }); setCOF(COK); } go(null); }; toMapR.current = toMap;
  const rmO = (k: string) => { const n = COF.filter((x) => x !== k); if (!n.length) { setOMS({ feed: false }); setCOF(COK); } else setCOF(n); };
  const go = (o: string | null) => { dirR.current = o ? 'omIn' : 'omBack'; setOrg(o); }; /* куда идём — задаёт анимацию: в ленту справа, назад слева */
  const anim = dirR.current && !RMO() ? `${dirR.current} .28s cubic-bezier(.2,.8,.2,1)` : undefined;
  if (org || fall) {
    const L = fall ? inR : inR.filter((x: any) => x.o === org); const ks = [...new Set(L.map(omKind))]; const oc = orgCol(org || COF[0], DK);
    const list = L.filter((x: any) => kind === 'Все' || omKind(x) === kind).sort((a: any, b: any) => Number(orgDayKey(b.d)) - Number(orgDayKey(a.d)));
    const card = (x: any) => { const c = orgCol(x.o, DK); const no = orgNo(x); return <button key={x.o + x.u + x.d} type="button" data-omdoc="1" onClick={() => setDoc(x)} style={{ ...nvTile(c), display: 'block', width: '100%', textAlign: 'left', padding: '12px 13px', font: 'inherit', color: ink }}><span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}><span style={nvPill(c)}>{omKind(x)}</span>{no && <span style={{ fontSize: 12.5, color: ter }}>{no}</span>}{fall && COF.length > 1 && <span style={{ marginLeft: 'auto', fontSize: 12.5, color: sec }}>{ORGN[x.o] || x.o}</span>}</span><span data-omtitle="1" style={{ display: 'block', fontSize: 16, fontWeight: 650, lineHeight: 1.3 }}>{omTitle(x)}</span></button>; };
    const dayN: Record<string, number> = {}; list.forEach((x: any) => { dayN[x.d] = (dayN[x.d] || 0) + 1; }); const groups: Record<string, any[]> = {}; list.slice(0, lim).forEach((x: any) => { (groups[x.d] = groups[x.d] || []).push(x); }); const days = Object.keys(groups).sort((a, b) => orgDayKey(b) > orgDayKey(a) ? 1 : -1);
    return <div key="feed" data-orgmap="feed" data-tgback={doc ? undefined : '1'} data-noswipe="1" style={{ paddingBottom: 90, minHeight: '60vh', animation: anim }}>
      <div data-ombar="1" style={{ position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 6, background: DK ? '#000000' : t.bg.base, display: 'flex', alignItems: 'center', gap: 4, padding: '6px 0' }}><button type="button" data-omback="1" aria-label="К карте органов" onClick={toMap} style={{ ...nbS, width: 40, height: 40, fontSize: 26 }}>‹</button><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 14px', borderRadius: 9999, fontWeight: 700, fontSize: 16, color: ink, background: nvMix(oc, 16), border: `1px solid ${nvMix(oc, 50)}` }}>{fall ? (COF.length === 1 ? ORGN[COF[0]] || COF[0] : OMPL(COF.length, ['орган', 'органа', 'органов'])) : ORGN[org!] || org} <span style={{ color: ter, fontWeight: 600 }}>{L.length}</span></span><span style={{ marginLeft: 'auto', fontSize: 13, color: ter }}>{label}</span></div>
      {fall && <div data-omfc="1" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '2px 0 4px 4px' }}>{COF.map((k) => <button key={k} type="button" data-omfo={k} aria-label={`Убрать ${ORGN[k] || k}`} onClick={() => rmO(k)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 10px 0 12px', borderRadius: 9999, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: ink, font: 'inherit', fontSize: 14, cursor: 'pointer' }}><i aria-hidden style={{ width: 9, height: 9, borderRadius: 3, background: orgCol(k, DK) }} />{ORGN[k] || k}<span aria-hidden style={{ color: ter, fontSize: 16 }}>×</span></button>)}</div>}
      {ks.length > 1 && <div role="group" aria-label="Вид документа" style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '4px 0 8px' }}>{['Все', ...ks].map((k) => <button key={k} type="button" data-omkind={k} aria-pressed={kind === k} onClick={() => setKind(k)} style={{ flex: 'none', font: 'inherit', fontSize: 14, padding: '4px 12px', borderRadius: 9999, border: `1.5px solid ${kind === k ? ac : t.border.default}`, background: kind === k ? (DK ? 'rgba(64,156,255,.14)' : 'rgba(10,100,214,.1)') : 'transparent', color: kind === k ? ac : sec, cursor: 'pointer' }}>{k} {k === 'Все' ? L.length : L.filter((x: any) => omKind(x) === k).length}</button>)}</div>}
      {mode === 'day' && per.days.length < 2 ? <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{list.slice(0, lim).map(card)}</div> : days.map((d) => <div key={d}><div data-omdayhdr={d} style={{ ...NVH(), margin: '14px 2px 6px' }}>{OMD(d).getDate()} {OMMN[OMD(d).getMonth()]}<span style={{ fontWeight: 500, color: ter, textTransform: 'none', letterSpacing: 0 }}> · {OMWD[(OMD(d).getDay() + 6) % 7].toLowerCase()} · {dayN[d]}</span></div><div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{groups[d].map(card)}</div></div>)}
      {!list.length && (kind !== 'Все' ? <EmptyState k="feed" icon="find" title="Нет документов этого вида" text="За выбранный период у этого органа есть документы других видов." btn="Все виды" onBtn={() => setKind('Все')} /> : <EmptyState k="feed" icon="cal" title="Документов нет" text="За выбранный период у выбранных органов документов нет." btn="К карте органов" onBtn={toMap} />)}
      {doc && <OrgDocWin x={doc} m={m} onClose={() => setDoc(null)} />}
    </div>;
  }
  const cols = m ? 2 : 3;
  const tiles = os.map((o, i) => { const l = by[o]; const ks: Record<string, number> = {}; l.forEach((x: any) => { const k = omKind(x); ks[k] = (ks[k] || 0) + 1; }); const kk = Object.keys(ks); const kd = kk.length === 1 ? omKP(kk[0], ks[kk[0]]).replace(/^\d+ /, '') : kk.map((k) => OMKN[k] || k.toLowerCase()).join(' · '); /* число крупно, рядом слово мелко: «2 указания»; при нескольких видах — их названия */ const c = orgCol(o, DK);
    return i === 0 ? <button key={o} type="button" data-omtile={o} onClick={() => openOrg(o)} style={{ ...nvTile(c), gridColumn: `span ${cols}`, display: 'flex', alignItems: 'center', gap: 12, padding: '12px', textAlign: 'left', font: 'inherit', color: ink }}><OrgMark o={o} c={c} /><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>{ORGN[o] || o}</span><span style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}><span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>{l.length}</span><span style={{ fontSize: 13, color: ter, lineHeight: 1.3 }}>{kd}</span></span></span></button>
      : <button key={o} type="button" data-omtile={o} onClick={() => openOrg(o)} style={{ ...nvTile(c), display: 'flex', flexDirection: 'column', minHeight: 132, padding: '12px', textAlign: 'left', font: 'inherit', color: ink }}><OrgMark o={o} c={c} /><span style={{ fontSize: 15, fontWeight: 700, marginTop: 8, lineHeight: 1.2 }}>{ORGN[o] || o}</span><span style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 'auto', paddingTop: 6, flexWrap: 'wrap' }}><span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>{l.length}</span><span style={{ fontSize: 13, color: ter, lineHeight: 1.3 }}>{kd}</span></span></button>; });
  const gdC = orgCol('gd', DK);
  const nearD: Date | null = (() => { let b: Date | null = null; [...new Set(all.filter((x: any) => cof(x.o)).map((x: any) => x.d as string))].forEach((k) => { const d = OMD(k); if (!per.ok(d) && (!b || Math.abs(+d - +c0) < Math.abs(+b - +c0))) b = d; }); return b; })();
  const emptyMap = (() => { const any = all.some((x: any) => per.ok(OMD(x.d))); const dl = (d: Date) => `${d.getDate()} ${OMMN[d.getMonth()]}`;
    if (any && COF.length < COK.length) return <EmptyState k="map" icon="find" title="По выбранным органам ничего нет" text="За этот период документы есть у других органов." btn="Показать все органы" onBtn={() => setCOF(COK)} />;
    if (mode === 'day' && per.days.length === 1) { const wk = (c0.getDay() + 6) % 7; const tt = wk === 5 ? 'В субботу документов нет' : wk === 6 ? 'В воскресенье документов нет' : 'В этот день документов нет'; return <EmptyState k="map" icon="cal" title={tt} text={nearD ? `Ведомства выпускают документы по будням. Ближайший день с данными: ${WDF[nearD.getDay()]}, ${dl(nearD)}.` : 'Данных за этот день пока нет.'} btn={nearD ? `Открыть ${dl(nearD)}` : undefined} onBtn={() => nearD && setCur(nearD)} />; }
    return <EmptyState k="map" icon="cal" title="За этот период документов нет" text="Выберите другой период или вернитесь к последнему дню с данными." btn="К последнему дню" onBtn={() => setOMS({ mode: 'day', ds: [], ms: [], ys: [], ws: [], cur: omToday() })} />; })();
  return <div key="map" data-orgmap="map" style={{ paddingBottom: 90, animation: anim }}>
    {hdrBlock}
    {wait || <><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '12px 2px 8px', color: ter, fontSize: 13 }}><span><b style={{ color: ink, fontSize: 15 }}>{OMPL(inR.length, ['документ', 'документа', 'документов'])}</b> · {OMPL(os.length, ['орган', 'органа', 'органов'])}</span><span>{inR.length && mode !== 'day' ? (mode === 'week' ? 'за неделю' : mode === 'month' ? 'за месяц' : 'за год') : ''}</span></div>
      <div data-omgrid="1" style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 10 }}>{tiles}{!os.length && <div style={{ gridColumn: `span ${cols}` }}>{emptyMap}</div>}</div>
</>}
  </div>;
}
/* вкладка «Работа госорганов»: переключатель «Карта органов» / «По дням». Ссылки на карточки (?d=, ?v=), поиск и ?view=days открывают «По дням». */
function CPane({ m, cq, days, v, setV }: { m: boolean; cq: string; days: any; v: 'map' | 'days'; setV: (x: 'map' | 'days') => void }) {
  const t = useGrokTheme(); const qq = (cq || '').trim(); const vv = qq ? 'days' : v;
  useEffect(() => { setOMS({ map: vv === 'map' }); return () => setOMS({ map: false, feed: false }); }, [vv]);
  return <div data-cpane={vv} style={vv === 'map' ? { maxWidth: 860, margin: '0 auto' } : undefined}>
    {vv === 'map' ? <OrgMap m={m} /> : <>{!qq && <button type="button" data-cview="map" onClick={() => setV('map')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px 0 8px', margin: '2px 0 8px', borderRadius: 17, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: t.text.accent, font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}><span aria-hidden style={{ fontSize: 20, lineHeight: 1 }}>‹</span>Карта органов</button>}{days}</>}
  </div>;
}
function OrgFeed({ m }: { m?: boolean }) {
  const t = useGrokTheme(); const dk = t.kind ? t.kind === 'dark' : DK; const oc = ORGC(dk);
  const [f, setF] = useState<string>('all'); const [more, setMore] = useState(false);
  const ks = ORGK.filter((k) => ORG.some((x: any) => orgPub(x) && x.o === k));
  if (!ORG.some(orgPub)) return null;
  const L = ORG.filter((x: any) => orgPub(x) && (f === 'all' || x.o === f)); const S = more ? L : L.slice(0, 12);
  const chip = (k: string, l: string, n: number) => <button key={k} aria-pressed={f === k} onClick={() => { setF(k); setMore(false); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: m ? 36 : 30, padding: '0 11px', borderRadius: 9999, border: `1px solid ${f === k ? oc : t.border.subtle}`, background: f === k ? (dk ? 'rgba(79,195,217,0.14)' : 'rgba(11,124,147,0.08)') : t.bg.base, color: f === k ? oc : t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: f === k ? t.weight.semibold : t.weight.regular, cursor: 'pointer', whiteSpace: 'nowrap' }}>{l}<span style={{ color: t.text.tertiary, fontWeight: t.weight.regular }}>{n}</span></button>;
  return (
    <div data-orgfeed="1" style={{ ...card(t), marginTop: 12, minWidth: 0, padding: m ? '12px 14px 8px' : '12px 16px 8px', fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 6, borderBottom: `1px solid ${t.border.subtle}` }}><span style={{ flex: 1, color: BLUE_(), fontWeight: t.weight.semibold, fontSize: t.font.body1.fontSize }}>Органы власти и Банк России</span><SvPill n={L.length} /></div>
      <div role="group" aria-label="Фильтр по органу" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '10px 0 4px' }}>{chip('all', 'Все', ORG.filter(orgPub).length)}{ks.map((k) => chip(k, ORGN[k], ORG.filter((x: any) => orgPub(x) && x.o === k).length))}</div>
      {S.map((x: any, i: number) => <OrgItem key={x.u + x.d + i} x={x} m={m} />)}
      {L.length > 12 && <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0 6px' }}><button onClick={() => setMore(!more)} style={{ minHeight: 36, padding: '0 16px', borderRadius: 9999, border: `1px solid ${t.border.subtle}`, background: t.bg.base, color: BLUE_(), fontFamily: t.font.family, fontSize: t.font.table.fontSize, fontWeight: t.weight.semibold, cursor: 'pointer' }}>{more ? 'Свернуть ↑' : `Показать все (${L.length})`}</button></div>}
    </div>);
}




const LKEYS = Object.keys(LAWS.months).sort((a, b) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2)));
 /* 15.11.2026: страница закона с превью; открывшего переводит в карточку закона */
const LAWQ: { mk: string; i: number } | null = (() => { const q = QS && QS.get('law'); if (!q) return null; for (const mk of LKEYS) { const i = (LAWS.months[mk] || []).findIndex((x: any) => lawId(x) === q); if (i >= 0) return { mk, i }; } return null; })();
const LMK0 = (() => { if (LAWQ) return LAWQ.mk; const q = QS && QS.get('lm'); return q && LKEYS.includes(q) ? q : LKEYS.includes(LCUR) ? LCUR : LKEYS[0]; })();
function LawsSw({ m, mk, setMk, ks, cnt }: { m: boolean; mk: string; setMk: (k: string) => void; ks?: string[]; cnt?: (k: string) => number }) {
  const t = useGrokTheme(); useCOF(); const keys = ks || LKEYS; const cur = LCUR; const mname = lmname; const mi = keys.indexOf(mk);
  const [pk, setPk] = useState(false);
  useEscape(!!(pk), () => setPk(false));
  const nav = (dis: boolean) => ({ width: m ? 44 : 36, height: m ? 44 : 36, padding: 0, borderRadius: 9, border: 'none', background: 'transparent', fontSize: 18, cursor: dis ? 'default' : 'pointer', color: dis ? t.text.tertiary : t.text.primary, opacity: dis ? 0.5 : 1 }) as const;
  return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 2, padding: 3, height: m ? 50 : 44, boxSizing: 'border-box', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>
        <button aria-label="Предыдущий месяц" disabled={mi <= 0} onClick={() => setMk(keys[mi - 1])} style={nav(mi <= 0)}>‹</button>
        <div style={{ position: 'relative', flex: m ? 1 : undefined, width: m ? undefined : 196 }}>
        <button aria-haspopup="listbox" aria-expanded={pk} onClick={() => setPk(!pk)} style={{ width: '100%', height: m ? 44 : 36, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 9, border: 'none', cursor: 'pointer', background: t.bg.base, boxShadow: `0 1px 3px ${t.border.default}`, fontSize: m ? 16 : t.font.table.fontSize, fontWeight: t.weight.semibold, color: t.text.primary, padding: m ? '0 12px' : '0 8px', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>{mname(mk)}<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ flex: 'none', display: 'block', color: t.text.secondary, transition: 'transform .2s', transform: pk ? 'rotate(180deg)' : 'none' }}><path d="M3 5.25 7 9.25l4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        {pk && <><div onClick={() => setPk(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
        <div role="listbox" className="gd-anim" style={{ position: 'absolute', top: m ? 50 : 42, left: 0, right: 0, zIndex: 41, background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {keys.map((k) => { const sel = k === mk; return <button key={k} role="option" aria-selected={sel} onClick={() => { setMk(k); setPk(false); }} style={{ display: 'grid', gridTemplateColumns: '1fr 20px', alignItems: 'center', columnGap: 8, height: m ? 44 : 38, padding: '0 10px', borderRadius: 9, border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', fontSize: m ? 16 : 14, background: sel ? t.fill.accentSubtle : 'transparent', color: sel ? t.text.accent : t.text.primary, fontWeight: sel ? t.weight.semibold : t.weight.regular }}><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mname(k)}{k === cur && <span title="сейчас" aria-label="сейчас" style={{ display: 'inline-block', width: 6, height: 6, borderRadius: 3, background: t.text.accent, marginLeft: 6, verticalAlign: 'middle' }} />}</span><span style={{ fontSize: 12, color: t.text.tertiary, fontWeight: 400, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{(cnt ? cnt(k) : (LAWS.months[k] || []).length)}</span></button>; })}
        </div></>}
        </div>
        <button aria-label="Следующий месяц" disabled={mi >= keys.length - 1} onClick={() => setMk(keys[mi + 1])} style={nav(mi >= keys.length - 1)}>›</button>
      </div>
  );
}
const lwTop = () => { const bs = Array.from(document.querySelectorAll('[data-lcnt]')).map((e) => e.getBoundingClientRect().bottom).filter((b) => b > 0); return bs.length ? Math.min(...bs) : svTop() * GZ; };
function Laws({ m, mk, setMk, lq = '', setLq = () => {}, peek }: { m: boolean; mk: string; setMk?: (k: string) => void; lq?: string; setLq?: (s: string) => void; peek?: boolean }) {
  const t = useGrokTheme(); useZS(); useMY(); const myA = MY.on; const zn = zN(); /* 15.11.2026: поиск и «Фильтры» — в верхней строке, как в календаре (App хранит строку поиска) */
  const now = new Date();
  const [op, setOp0] = useState<string | null>(LAWQ && LAWQ.mk === mk ? `${mk}#${LAWQ.i}` : QS && QS.get('lo') ? `${mk}#${QS.get('lo')}` : null);
  /* 14.11.2026: карточка закона открывается окном — страницу под ним не подкручиваем (раньше anchorTo делал до 6 поправок прокрутки — отсюда подтормаживание); после закрытия строка коротко подсвечивается */
  const setOp = (nx: string | null) => { if (nx) setLst(nx); setOp0(nx); if (op && !nx) requestAnimationFrame(() => { const w = document.querySelector(`[data-lo="${op}"]`) as HTMLElement | null; const r = w && w.querySelector('[role=button]') as HTMLElement | null; if (r && r.animate) r.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); }); };
  const [lst, setLst] = useState<string | null>(op);
  /* 15.11.2026: поиск по «Вступают в силу» — по названию, «Сути», «Кого коснется» и реквизитам, по всем месяцам сразу */
  const qn = normQ(lq.trim()); useEffect(() => { if (qn) setOp0(null); }, [qn]); const qw = qn ? qn.split(/\s+/).filter(Boolean) : [];
  const lawTxt = (x: any) => normQ([x.title, x.sut, x.who, x.law].filter((z) => typeof z === 'string').join(' '));
  const items: any[] = qn || zn || myA ? LKEYS.flatMap((k) => (LAWS.months[k] || []).map((x: any, i: number) => ({ ...x, _i: i, mk: k }))).filter((x: any) => { if (zn && !zOkG(x.tg)) return false; if (myA && !myOk(x.tg)) return false; const tx = lawTxt(x); return qw.every((w) => tx.includes(w)); })
    : (LAWS.months[mk] || []).map((x: any, i: number) => ({ ...x, _i: i, mk }));
  const hl = (s0: string) => { if (!qw.length || !s0) return s0; const low = normQ(s0); const out: any[] = []; let i = 0; while (i < s0.length) { let best = -1, len = 0; for (const w of qw) { const j = low.indexOf(w, i); if (j >= 0 && (best < 0 || j < best)) { best = j; len = w.length; } } if (best < 0) { out.push(s0.slice(i)); break; } if (best > i) out.push(s0.slice(i, best)); out.push(<mark key={best} style={{ background: nvMix(t.text.accent, 28), color: 'inherit', borderRadius: 3, padding: '0 1px' }}>{s0.slice(best, best + len)}</mark>); i = best + len; } return out; };
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const byD: Record<string, any[]> = {}; items.forEach((x) => { (byD[x.d] = byD[x.d] || []).push({ ...x, i: x._i }); });
  const ds = Object.keys(byD).sort((a, b) => +pd(a) - +pd(b));
  const past = (d: string) => pd(d) <= today;
  const nPast = items.filter((x) => past(x.d)).length;
  const h = { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: BLUE_(), marginBottom: 4 } as const;
  const box = { background: t.bg.base, border: `1px solid ${t.border.subtle}`, borderRadius: 12, padding: m ? '10px 10px' : '12px 14px', minWidth: 0 } as const;
  const tag = (p: boolean) => <span style={{ padding: '2px 9px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', background: p ? (DK ? 'rgba(48,209,88,0.2)' : 'rgba(52,199,89,0.16)') : t.fill.accentSubtle, color: p ? INK[0] : t.text.accent }}>{p ? 'вступил в силу' : 'вступит в силу'}</span>;
  const mp = mk.split('.'); const mpr = MPR[+mp[0] - 1] ? `${MPR[+mp[0] - 1]} ${mp[1]}` : lmname(mk); const nI = items.length;
  /* 12.11.2026: переключатель месяца — в самом разделе, как в карточке календаря («‹ Ноябрь 2026 ›»), а не в верхней строке */
  const li = LKEYS.indexOf(mk); const lpv = li > 0 ? LKEYS[li - 1] : null; const lnx = li >= 0 && li < LKEYS.length - 1 ? LKEYS[li + 1] : null; const lcur = LKEYS.includes(LCUR) ? LCUR : null;
  const lnb = (dis: boolean) => ({ width: 34, height: 34, padding: 0, border: 'none', borderRadius: 9, background: 'transparent', color: t.text.secondary, fontSize: 20, lineHeight: 1, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.3 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } as any);
  return <div style={{ marginTop: 0, ['--gd-lt' as any]: m ? '0px' : 'var(--gd-top, 0px)' }}>
    <MyFab m={m} peek={peek} />
    {/* 15.11.2026: на телефоне поиск и «Фильтры» законов — в закрепленной верхней строке (CalendarApp, data-msearch) */}
    {(qn || zn > 0 || myA) && <div data-lfound="1" style={{ fontSize: 13.5, color: t.text.secondary, margin: m ? '0 2px 10px' : '14px 2px 10px' }}>{items.length ? `Найдено: ${items.length} · по всем месяцам` : 'Ничего не найдено'}</div>}
    {setMk && !qn && !zn && !myA && <div data-lmonth="1" style={{ display: 'flex', alignItems: 'center', gap: 4, margin: m ? '2px 0 4px' : '14px 0 10px' }}><button aria-label="Предыдущий месяц" disabled={!lpv} onClick={() => lpv && setMk(lpv)} style={lnb(!lpv)}>‹</button><span style={{ flex: 1, textAlign: 'center', fontSize: 15, fontWeight: 700, color: t.text.primary, whiteSpace: 'nowrap' }}>{lmname(mk)}</span><button aria-label="Следующий месяц" disabled={!lnx} onClick={() => lnx && setMk(lnx)} style={lnb(!lnx)}>›</button>{lcur && mk !== lcur && <button onClick={() => setMk(lcur)} style={{ height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Текущий месяц</button>}</div>}

    {!items.length && !qn && !zn && !myA && <div style={{ ...card(t), padding: '16px 18px', color: t.text.secondary }}>Данных пока нет</div>}{!items.length && myA && !qn && !zn && <EmptyState k="laws" icon="find" title="По вашим меткам законов нет" text="Отметьте другие метки или выключите «Только моё»." btn="Выключить «Только моё»" onBtn={() => setMY({ on: false })} />}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {false && items.length > 0 && <div data-lcnt="1" style={{ fontSize: m ? 14 : 15, color: t.text.secondary, padding: '2px 2px 4px' }}>Уже действуют: <b style={{ color: INK[0] }}>{nPast}</b> · вступят в силу: <b style={{ color: t.text.accent }}>{nI - nPast}</b></div>}
    {(() => { /* новый вид, экран 5: лента времени — выше будущие (синие, с отсчётом), отметка «сегодня», ниже уже действующие (зелёные) */
      const byDt = (x: string, y: string) => +pd(y) - +pd(x); const fut = ds.filter((d) => !past(d)).sort(byDt); const pst = ds.filter((d) => past(d)).sort(byDt);
      const n0 = new Date(); const t0 = new Date(n0.getFullYear(), n0.getMonth(), n0.getDate()); const isNow = mk === `${String(n0.getMonth() + 1).padStart(2, '0')}.${n0.getFullYear()}`;
      const dw = (n: number) => { const q = n % 10, w = n % 100; return q === 1 && w !== 11 ? 'день' : q >= 2 && q <= 4 && (w < 12 || w > 14) ? 'дня' : 'дней'; };
      const g3 = { display: 'grid', gridTemplateColumns: `${m ? 46 : 58}px 12px minmax(0, 1fr)`, columnGap: 8, alignItems: 'center', position: 'relative' } as any;
      const blk = { ...nvBlk(), padding: m ? '10px 12px' : '12px 14px' } as any; const p15 = { margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary } as any; const hN = NVH(); const lkN = NVLK(t);
      const rows = (d: string) => byD[d].map((x, j) => { const id = `${x.mk}#${x.i}`; const on = op === id; const p = past(d); const dt = pd(d); const c = p ? INK[0] : t.text.accent; const dd = Math.round((+dt - +t0) / 864e5); const st = p ? 'действует' : dd <= 0 ? 'сегодня' : dd === 1 ? 'завтра' : `через ${dd} ${dw(dd)}`;
        return <div key={id} data-lo={id} style={g3}>
          <span style={{ fontSize: 12, color: t.text.secondary, fontVariantNumeric: 'tabular-nums', textAlign: 'right', whiteSpace: 'nowrap' }}>{void j}{`${dt.getDate()} ${MON[dt.getMonth()].slice(0, 3)}`}</span>
          <span aria-hidden style={{ width: 10, height: 10, borderRadius: 5, background: c, justifySelf: 'center', position: 'relative', zIndex: 1 }} />
          <div role="button" tabIndex={0} aria-expanded={on} className="gd-row" onClick={() => setOp(on ? null : id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOp(on ? null : id); } }} style={{ ...nvTile(c), borderRadius: 14, padding: '9px 12px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}><span style={nvPill(c)}>{st}</span><span style={{ fontSize: m ? 15 : 15, lineHeight: 1.3, fontWeight: t.weight.semibold, color: t.text.primary }}>{hl(x.title)}</span>{qn && !qw.every((w) => normQ(x.title || '').includes(w)) && <span style={{ fontSize: 12.5, color: t.text.secondary }}>совпадение в «Сути» или «Кого коснется»</span>}</div>
          {on && <NvModal onClose={() => setOp(null)} c={c} m={m}><div data-lbody="1">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}><NvDate d={dt} c={c} /><div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}><span style={nvPill(c)}>{st}</span><span style={{ fontSize: m ? 17 : 19, fontWeight: 700, lineHeight: 1.25 }}>{x.title}</span><span style={{ fontSize: 13, color: t.text.secondary, display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>{x.law || 'Номер закона в источнике не указан'}{x.law && lawNo(x.law) && <FavStar bill={lawNo(x.law)!} />}</span></div></div>
            <div style={{ padding: m ? '4px 12px 14px' : '4px 18px 18px', display: 'grid', gridTemplateColumns: m || !(x.was || x.now) ? '1fr' : '1fr 1.2fr', gap: 12, alignItems: 'start' }}>
              <div style={{ ...blk, display: 'flex', flexDirection: 'column', gap: 14 }}>{x.sut && <div><div style={hN}>Суть</div><p style={p15}>{x.sut}</p></div>}{x.who && <div><div style={hN}>Кого коснётся</div><p style={p15}>{x.who}</p></div>}{x.note && <div style={{ fontSize: 13, color: t.text.tertiary }}>{x.note}</div>}{!(x.was || x.now) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{lawLinks(x).map((l: any, i: number) => <a key={i} href={l.u} className="gd-lnk" style={lkN}>{l.t} ↗</a>)}<LawShare x={x} st={lkN} /><a className="gd-lnk" data-lawics={lawId(x)} href={`ics/law/${lawId(x)}.ics`} style={{ ...lkN, background: t.fill.accentSubtle, fontWeight: 600 }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>Добавить в календарь</a></div>}</div>
              {(x.was || x.now) && <div style={{ ...blk, display: 'flex', flexDirection: 'column', gap: 8 }}><div style={{ ...hN, marginBottom: 0 }}>Что изменилось</div><div style={{ display: 'grid', gridTemplateColumns: x.was && x.now ? '1fr 1fr' : '1fr', gap: 8 }}>{x.was && <div style={{ borderRadius: 10, padding: '8px 10px', background: t.bg.base }}><div style={{ ...h, color: t.text.secondary }}>Было</div><p style={{ ...p15, fontSize: 14 }}>{x.was}</p></div>}{x.now && <div style={{ borderRadius: 10, padding: '8px 10px', background: DK ? 'rgba(48,209,88,0.16)' : '#E2F4E8' }}><div style={{ ...h, color: INK[0] }}>Стало</div><p style={{ ...p15, fontSize: 14 }}>{x.now}</p></div>}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{lawLinks(x).map((l: any, i: number) => <a key={i} href={l.u} className="gd-lnk" style={lkN}>{l.t} ↗</a>)}<LawShare x={x} st={lkN} /><a className="gd-lnk" data-lawics={lawId(x)} href={`ics/law/${lawId(x)}.ics`} style={{ ...lkN, background: t.fill.accentSubtle, fontWeight: 600 }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>Добавить в календарь</a></div></div>}
            </div></div></NvModal>}
        </div>; });
      const todayRow = isNow && !qn ? <div key="today" data-ltoday="1" style={g3}><span style={{ fontSize: 12, color: t.text.accent, fontVariantNumeric: 'tabular-nums', textAlign: 'right', whiteSpace: 'nowrap' }}>{`${t0.getDate()} ${MON[t0.getMonth()].slice(0, 3)}`}</span><span aria-hidden style={{ width: 10, height: 10, borderRadius: 5, background: t.text.accent, boxShadow: `0 0 0 3px ${t.fill.accentSubtle}`, justifySelf: 'center', position: 'relative', zIndex: 1 }} /><span style={{ fontSize: 14, fontWeight: t.weight.semibold, color: t.text.accent }}>сегодня</span></div> : null;
      return <div data-ltl="1" style={{ display: 'flex', flexDirection: 'column', gap: 10, position: 'relative' }}><span aria-hidden style={{ position: 'absolute', left: (m ? 46 : 58) + 8 + 5, top: 8, bottom: 8, width: 2, background: t.border.default }} />{fut.flatMap(rows)}{todayRow}{pst.flatMap(rows)}</div>; })()}
    {(op || lst) && <PinSpacer q={`[data-lo="${op || lst}"]`} />}
    </div>
  </div>;
}

/* 16.11.2026: строка раздела в закрепленной шапке телефона (data-hslot): у «Итогов» — период и «Фильтры», у «Новостей» — выбор дня.
   Шапка на всех вкладках одной высоты — при листании верх не дергается. Соседняя страница при свайпе (peek) строку не показывает. */
/* 16.11.2026: на телефоне на каждой вкладке одна строка — поиск и «Фильтры» (как в «Календаре» и «Вступают в силу») */
function MSBox({ v, set, k }: { v: string; set: (s: string) => void; k: string }) { const t = useGrokTheme();
  return <label style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: 38, boxSizing: 'border-box', padding: '0 14px', borderRadius: 10, background: `linear-gradient(${t.bg.subtle}, ${t.bg.subtle}), ${t.bg.base}`, border: `1px solid ${t.border.subtle}`, cursor: 'text' }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={t.text.tertiary} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4.2-4.2" /></svg>
    <input {...{ ['data-' + k]: '1' }} value={v} onChange={(e: any) => set(e.target.value)} placeholder="Поиск" aria-label="Поиск" enterKeyHint="search" onKeyDown={(e: any) => { if (e.key === 'Enter') e.currentTarget.blur(); }} style={{ flex: 1, minWidth: 0, height: '100%', border: 'none', outline: 'none', background: 'transparent', padding: 0, fontFamily: t.font.family, fontSize: 16, color: t.text.primary }} />
    {v && <button aria-label="Очистить" onClick={() => set('')} style={{ flexShrink: 0, width: 24, height: 24, padding: 0, border: 'none', cursor: 'pointer', background: 'transparent', color: t.text.tertiary, fontSize: 18, lineHeight: 1 }}>×</button>}
  </label>; }
function MFBtn({ n, open, onClick, k }: { n: number; open: boolean; onClick: () => void; k: string }) { const t = useGrokTheme();
  return <button type="button" {...{ ['data-' + k]: '1' }} aria-haspopup="dialog" aria-expanded={open} onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0, minHeight: 38, padding: '0 14px', borderRadius: 10, border: `1px solid ${n ? t.text.accent : t.border.default}`, background: n ? t.fill.accentSubtle : t.bg.base, color: n ? t.text.accent : t.text.primary, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}><span aria-hidden>☰</span>Фильтры{n ? <span style={{ background: t.text.accent, color: t.bg.base, borderRadius: 9999, fontSize: 11, padding: '0 6px', lineHeight: '18px' }}>{n}</span> : null}</button>; }
function Itogi({ m, peek }: { m: boolean; peek?: boolean }) {
  const t = useGrokTheme(); useGDV(); useMY(); gdNeed(null); const ld0 = zLoaded(); const [op, setOp] = useState<string | null>(dlk() ? dlb() : null); useEffect(() => { if (DLK && !peek) DLU = true; }, []); useVsel(); /* 18.11.2026 (решение владельца): ссылка «Поделиться» на голосование по законопроекту открывает «Пленарные заседания» на дне голосования с карточкой поверх; закрыл карточку — экран «Итогов» за этот день */
  /* 16.11.2026: на телефоне фильтры «Итогов» — кнопка «Фильтры» рядом с периодом и окно снизу (как в «Календаре»), вариант Б владельца */
  const [fo, setFo] = useState(false); const [fxp, setFxp] = useState<Record<number, boolean>>({}); const slot = useHSlot(m && !peek);
  useEffect(() => { if (fo) setPOpen(false); }, [fo]); useEscape(!!(fo), () => setFo(false));
  const [pOpen, setPOpen] = useState(false); /* 17.11.2026: списки дней, месяцев и лет свернуты, пока не нажать на период; повторное нажатие сворачивает */ const [per, setPer] = useState<'d' | 'w' | 'm' | 'y'>('d' /* 17.11.2026: при открытии «Пленарных заседаний» — последний день с голосованиями, а не неделя */); const [pmk, setPmk] = useState<string[]>([]); const [pyr, setPyr] = useState<number[]>([]); const [pdy, setPdy] = useState<string[] | null>(dlk() ? [dld()!] : null); const [pws, setPws] = useState<number[]>([0]) /* 21.11.2026: смещение недели в неделях (0 — последняя неделя с голосованиями) */; const [iq, setIq] = useState(''); useEffect(() => { const h = () => setIq(''); window.addEventListener('gd-search-reset', h); return () => window.removeEventListener('gd-search-reset', h); }, []); /* 22.11.2026: при переходе на другую вкладку поиск сбрасывается */ const [g, setG] = useState(0); const [zs, setZs] = useState<string[][]>([[], [], []]); const [all, setAll] = useState(false); const [rf, setRf] = useState<'all' | 'ok' | 'no' | 'nr'>('all');
  /* 15.11.2026: несколько меток — внутри группы «или», между группами «и» (как «Фильтры»); ничего не выбрано — все законопроекты периода */
  const nSel = zs[0].length + zs[1].length + zs[2].length; const tog = (i: number, v: string) => { setZs(zs.map((a, j) => (j !== i ? a : a.includes(v) ? a.filter((z) => z !== v) : [...a, v]))); setAll(false); setRf('all'); };
  const last = DAYS[DAYS.length - 1];
  if (!last) return <div style={{ ...card(t), padding: '16px 18px', color: t.text.secondary }}>Данных пока нет</div>;
  const ld = pd(last); const mon0 = new Date(ld.getFullYear(), ld.getMonth(), ld.getDate() - ((ld.getDay() + 6) % 7)); const wOff = [...(pws.length ? pws : [0])].sort((a, b) => a - b); const wStart = (o: number) => new Date(mon0.getFullYear(), mon0.getMonth(), mon0.getDate() + 7 * o); const wEnd = (o: number) => new Date(mon0.getFullYear(), mon0.getMonth(), mon0.getDate() + 7 * o + 6);
  const wkOk = (d: Date) => wOff.some((o) => d >= wStart(o) && d <= wEnd(o)); const mon = wStart(wOff[0]); const sun = wEnd(wOff[wOff.length - 1]); /* 21.11.2026: недель можно выбрать несколько, итоги суммируются */
  /* 15.11.2026: «Месяц» и «Год» раскрываются строкой выбора — месяцы и годы, за которые есть заседания (CAL.p) */
  const MK = [...new Set(CAL.p.map((p: any) => p.d.slice(3)))].sort((a: any, b: any) => (b.slice(3) + b.slice(0, 2)).localeCompare(a.slice(3) + a.slice(0, 2))) as string[];
  const YR = [...new Set(MK.map((k) => +k.slice(3)))].sort((a, b) => b - a);
  /* 16.11.2026: месяцы и годы выбираются по нескольку — итоги суммируются за все выбранные */
  const mkD = `${String(ld.getMonth() + 1).padStart(2, '0')}.${ld.getFullYear()}`; const mkV = pmk.filter((k) => MK.includes(k)); const mkS = mkV.length ? mkV : [mkD];
  const yV = pyr.filter((y) => YR.includes(y)); const yS = yV.length ? yV : [ld.getFullYear()];
  const mkA = [...mkS].sort((a, b) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2))); const yA = [...yS].sort((a, b) => a - b);
  const m0 = mkA[0], m1 = mkA[mkA.length - 1]; const mkY = [...new Set(mkA.map((k) => k.slice(3)))];
  const mLab = mkY.map((y) => mkA.filter((k) => k.slice(3) === y).map((k, i) => { const n = MONN[+k.slice(0, 2) - 1]; return i ? n.toLowerCase() : n; }).join(', ') + ' ' + y).join('; ');
  /* 16.11.2026: «День» раскрывается строкой выбора — дни с голосованиями по законопроектам (DAYS, из загруженных месяцев); по умолчанию последний */
  const DL = [...new Set((CAL.p as any[]).filter((p) => DAYS.includes(p.d) && (p.a || []).some((x: any) => billNo(x[0]) && (billVote(x[0], p.d) || pd(p.d) >= new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())))).map((p) => p.d as string))].sort((a, b) => +pd(b) - +pd(a));
  /* 16.11.2026: дней можно выбрать несколько — итоги суммируются; повторное нажатие снимает день, в том числе последний (тогда «день не выбран») */
  const dS = pdy ? pdy.filter((k) => DL.includes(k)) : [DL.includes(last) ? last : DL[0] || last]; const dA = [...dS].sort((a, b) => +pd(a) - +pd(b)); const dd0 = pd(dA[0] || last), dd1 = pd(dA[dA.length - 1] || last);
  const dLab = [...new Set(dA.map((k) => k.slice(3)))].map((mk) => dA.filter((k) => k.slice(3) === mk).map((k) => +k.slice(0, 2)).join(', ') + ' ' + MON[+mk.slice(0, 2) - 1]).join('; ') || 'день не выбран';
  const P: [string, string, Date, Date, string][] = [['d', 'День', dd0, dd1, dLab], ['w', 'Неделя', mon, sun, `${wOff.length > 1 ? `${OMPL(wOff.length, ['неделя', 'недели', 'недель'])}: ` : ''}${wOff.length > 1 && !wOff.every((o, i) => i === 0 || o - wOff[i - 1] === 1) ? '' : `${mon.getDate()} ${MON[mon.getMonth()]} — ${sun.getDate()} ${MON[sun.getMonth()]}`}`],
    ['m', 'Месяц', new Date(+m0.slice(3), +m0.slice(0, 2) - 1, 1), new Date(+m1.slice(3), +m1.slice(0, 2), 0), mLab], ['y', 'Год', new Date(yA[0], 0, 1), new Date(yA[yA.length - 1], 11, 31), yA.length > 1 ? `${yA.join(', ')} годы` : `${yA[0]} год`]];
  const pp = P.find((x) => x[0] === per)!;
  /* 22.11.2026: поиск ищет по всему периоду (по всем загруженным дням), а не только по выбранному */
  const sAll = !!iq.trim(); if (sAll) gdNeed(null);
  const byNo: Record<string, any> = {};
  for (const p of CAL.p) { const dd = pd(p.d); if (!sAll) { if (dd < pp[2] || dd > pp[3]) continue; if (per === 'w' && !wkOk(dd)) continue; if (per === 'd' && !dS.includes(p.d)) continue; if (per === 'm' && !mkS.includes(p.d.slice(3))) continue; if (per === 'y' && !yS.includes(+p.d.slice(6))) continue; }
    for (const x of p.a || []) { if (!billNo(x[0])) continue; const bv = billVote(x[0], p.d); if (!bv) continue; const v = parse(DATA[bv[0]] || '').find((z) => z.id === bv[1]); if (!v) continue;
      byNo[x[0]] = { x, d: p.d, bv, v, g: ZTAG[x[0]] || [[], [], []], ty: billType(x[0], p.d, x[2] || '', x[4] || x[1] || '') }; } }
  const L0 = Object.values(byNo).filter((b: any) => !MY.on || myOk(b.g)); const L = iq.trim() ? L0.filter((b: any) => mqOk(iq, `${b.x[0]} ${b.x[1]} ${b.x[4] || ''} ${agShort(b.x[0], b.x[1])}`)) : L0; const okG = (b: any, skip: number) => [0, 1, 2].every((i) => i === skip || !zs[i].length || zs[i].some((v) => (b.g[i] || []).includes(v)));
  const cnt: Record<string, number> = {}; L.filter((b: any) => okG(b, g)).forEach((b: any) => (b.g[g] || []).forEach((v: string) => { cnt[v] = (cnt[v] || 0) + 1; })); zs[g].forEach((v) => { cnt[v] = cnt[v] || 0; });
  const cntG = (gi: number) => { const c: Record<string, number> = {}; L.filter((b: any) => okG(b, gi)).forEach((b: any) => (b.g[gi] || []).forEach((v: string) => { c[v] = (c[v] || 0) + 1; })); zs[gi].forEach((v) => { c[v] = c[v] || 0; }); return c; };
  const tags = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b)); const tg = nSel ? zs.map((a) => a.join(' или ')).filter(Boolean).join(' · ') : 'Законопроекты';
  const sel = L.filter((b: any) => okG(b, -1)); const okL = sel.filter((b: any) => b.v.ok), noL = sel.filter((b: any) => !b.v.ok);
  /* 18.11.2026: вопросы повестки дней периода, по которым голосования не было («Не рассматривались») */
  const nrRaw: any[] = []; { const seenN: Record<string, boolean> = {}; for (const p of CAL.p) { const dd = pd(p.d); if (!DAYS.includes(p.d)) continue; if (!sAll) { if (dd < pp[2] || dd > pp[3]) continue; if (per === 'w' && !wkOk(dd)) continue; if (per === 'd' && !dS.includes(p.d)) continue; if (per === 'm' && !mkS.includes(p.d.slice(3))) continue; if (per === 'y' && !yS.includes(+p.d.slice(6))) continue; }
    for (const x of p.a || []) { if (!billNo(x[0]) || seenN[x[0]] || byNo[x[0]] || billVote(x[0], p.d)) continue; seenN[x[0]] = true; nrRaw.push({ x, d: p.d, nr: true, g: ZTAG[x[0]] || [[], [], []], ty: billType(x[0], p.d, x[2] || '', x[4] || x[1] || '') }); } } }
  const nrL = (iq.trim() ? nrRaw.filter((b: any) => mqOk(iq, `${b.x[0]} ${b.x[1]} ${b.x[4] || ''} ${agShort(b.x[0], b.x[1])}`)) : nrRaw).filter((b: any) => okG(b, -1) && (!MY.on || myOk(b.g)));
  const list = rf === 'ok' ? okL : rf === 'no' ? noL : rf === 'nr' ? nrL : [...okL, ...noL, ...nrL]; const anyZ = zs.some((x: string[]) => x.length > 0); /* 15.11.2026: при выбранных метках показываем все законопроекты сразу, без «Показать все» */ const shown = list; /* 16.11.2026: все законопроекты периода сразу, без «Показать все» (решение владельца) */ void all; void anyZ;
  const seg = (items: [string, string][], cur: string, set: (k: string) => void) => <div role="tablist" style={{ display: 'flex', padding: 3, gap: 2, borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}`, maxWidth: m ? undefined : 560 }}>{items.map(([k, l]) => <button key={k} role="tab" aria-selected={cur === k} onClick={() => set(k)} style={{ flex: 1, minWidth: 0, minHeight: 38, border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: m ? 13.5 : 14, whiteSpace: 'nowrap', padding: m ? '0 2px' : undefined, letterSpacing: m ? '-0.01em' : undefined, fontWeight: cur === k ? t.weight.semibold : t.weight.regular, background: cur === k ? t.bg.base : 'transparent', color: t.text.primary, boxShadow: cur === k ? `0 1px 3px ${t.border.default}` : 'none' }}>{l}</button>)}</div>;
  const hh = { fontSize: 13, fontWeight: 700, color: t.text.secondary, margin: '6px 2px 0' } as any;
  /* 15.11.2026: «всего / принято / отклонено» — кнопки-фильтр списка (как вкладки дня); выбранная светится своим цветом, нажатие — вдавливание, как у плиток */
  const box = (n: number, l: string, c: string, k: 'all' | 'ok' | 'no' | 'nr') => <button type="button" data-irf={k} aria-pressed={rf === k} onClick={() => { setRf(k); setAll(false); }} style={{ ...nvTile(rf === k ? (k === 'all' || k === 'nr' ? t.text.accent : c) : undefined), flex: 1, padding: '10px 6px', textAlign: 'center', fontFamily: t.font.family, color: t.text.primary }}><b style={{ display: 'block', fontSize: 22, color: c, fontVariantNumeric: 'tabular-nums' }}>{n}</b><span style={{ fontSize: 13, color: c }}>{l}</span></button>;
  const perSeg = seg(P.map((x) => [x[0], x[0] === 'm' ? `Месяц ${per === 'm' && pOpen ? '▴' : '▾'}` : x[0] === 'y' ? `Год ${per === 'y' && pOpen ? '▴' : '▾'}` : x[0] === 'd' ? `День ${per === 'd' && pOpen ? '▴' : '▾'}` : x[1]] as [string, string]), per, (k) => { if (m && k === per && k !== 'w') setPOpen(!pOpen); else { setPer(k as any); setPOpen(m && k !== 'w'); } setAll(false); setRf('all'); });
  /* 16.11.2026 (решение владельца): на телефоне «День», «Месяц», «Год» раскрываются списком — в нем отмечают сколько угодно дней, месяцев или лет; на компьютере — прежние чипы */
  const pItems: { k: string; l: string; on: boolean; f: () => void }[] = per === 'd' ? DL.map((k) => { const x = pd(k); return { k, l: `${x.getDate()} ${MON[x.getMonth()]} ${x.getFullYear()}`, on: dS.includes(k), f: () => { setPdy(dS.includes(k) ? dS.filter((z) => z !== k) : [...dS, k]); } }; })
    : per === 'm' ? MK.map((k) => ({ k, l: `${MONN[+k.slice(0, 2) - 1]} ${k.slice(3)}`, on: mkS.includes(k), f: () => { const nx = mkS.includes(k) ? mkS.filter((z) => z !== k) : [...mkS, k]; if (nx.length) setPmk(nx); } }))
    : per === 'y' ? YR.map((y) => ({ k: String(y), l: String(y), on: yS.includes(y), f: () => { const nx = yS.includes(y) ? yS.filter((z) => z !== y) : [...yS, y]; if (nx.length) setPyr(nx); } })) : [];
  const pAttr = per === 'd' ? { 'data-iday': '1' } : { 'data-iper': '1' }; const pTap = (f: () => void) => () => { f(); setAll(false); setRf('all'); };
  const perPick = !pItems.length || (m && !pOpen) ? null : m ? <div {...pAttr} data-ilist="1" role="listbox" aria-multiselectable="true" style={{ display: 'flex', flexDirection: 'column', maxHeight: 228, overflowY: 'auto', overscrollBehavior: 'contain', borderRadius: 12, border: `1px solid ${t.border.default}`, background: t.bg.base }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 1, padding: '7px 14px', fontSize: 12.5, color: t.text.tertiary, background: t.bg.base, borderBottom: `1px solid ${t.border.subtle}` }}>{per === 'd' ? 'Дни' : per === 'm' ? 'Месяцы' : 'Годы'} · выбрано: {pItems.filter((x) => x.on).length}</div>
      {pItems.map((x, i) => <button key={x.k} type="button" role="option" aria-selected={x.on} aria-pressed={x.on} onClick={pTap(x.f)} style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44, padding: '0 14px', border: 'none', borderTop: i ? `1px solid ${t.border.subtle}` : 'none', background: x.on ? nvMix(t.text.accent, 12) : 'transparent', color: t.text.primary, fontFamily: t.font.family, fontSize: 15, fontWeight: x.on ? 600 : 400, textAlign: 'left', cursor: 'pointer' }}>{x.l}<span aria-hidden style={{ width: 22, height: 22, borderRadius: 6, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#FFFFFF', background: x.on ? t.text.accent : 'transparent', border: `1.5px solid ${x.on ? t.text.accent : t.border.default}` }}>{x.on ? '✓' : ''}</span></button>)}</div>
    : <div {...pAttr} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{pItems.map((x) => <ZChip key={x.k} t={t} on={x.on} pressed={x.on} l={per === 'd' ? x.l.replace(/ \d{4}$/, '') : x.l} onClick={pTap(x.f)} />)}</div>;
  /* 21.11.2026: единый выбор периода (PeriodHead) — тот же, что на «Работе госорганов»; в «Фильтрах» периода больше нет */
  const PMI: Record<string, 'd' | 'w' | 'm' | 'y'> = { day: 'd', week: 'w', month: 'm', year: 'y' }; const PMK: Record<string, string> = { d: 'day', w: 'week', m: 'month', y: 'year' };
  const dDef = DL.includes(last) ? last : DL[0] || last; const phToday = !(per === 'd' && dS.length === 1 && dS[0] === dDef) || !(wOff.length === 1 && wOff[0] === 0);
  const phReset = () => { setAll(false); setRf('all'); };
  const phGoToday = () => { setPer('d'); setPdy(null); setPmk([]); setPyr([]); setPws([0]); phReset(); };
  const phStep = (n: number) => { phReset();
    if (per === 'd') { const base = n > 0 ? dA[dA.length - 1] : dA[0]; const i = DL.indexOf(base); const tg = i < 0 ? undefined : DL[i - n]; if (tg) setPdy([tg]); }
    else if (per === 'w') setPws([Math.min(0, (n > 0 ? wOff[wOff.length - 1] : wOff[0]) + n)]);
    else if (per === 'm') { const base = n > 0 ? mkA[mkA.length - 1] : mkA[0]; const i = MK.indexOf(base); const tg = i < 0 ? undefined : MK[i - n]; if (tg) setPmk([tg]); }
    else { const base = n > 0 ? yA[yA.length - 1] : yA[0]; const i = YR.indexOf(base); const tg = i < 0 ? undefined : YR[i - n]; if (tg) setPyr([tg]); } };
  const phAnchor = per === 'w' ? mon : per === 'd' ? dd0 : per === 'm' ? new Date(+m0.slice(3), +m0.slice(0, 2) - 1, 1) : new Date(yA[0], 0, 1);
  const phStrip = per === 'd' ? WD7.map((w, i) => { const d = new Date(dd0.getFullYear(), dd0.getMonth(), dd0.getDate() - ((dd0.getDay() + 6) % 7) + i); const k = OMF(d); return { k, w, n: d.getDate(), on: dS.includes(k), has: DL.includes(k), f: () => { if (DL.includes(k)) { setPdy([k]); phReset(); } } }; }) : null;
  const phCell = (d: Date) => { const k = OMF(d); const has = DL.includes(k); if (per === 'w') return { on: wkOk(d), has, f: () => { const mm = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); const o = Math.round((+mm - +mon0) / (7 * 864e5)); if (o > 0) return; const nx = wOff.includes(o) ? wOff.filter((z) => z !== o) : [...wOff, o]; if (nx.length) { setPws(nx); phReset(); } } }; return { on: dS.includes(k), has, f: () => { if (!has) return; const nx = dS.includes(k) ? dS.filter((z) => z !== k) : [...dS, k]; if (nx.length) { setPdy(nx); phReset(); } } }; };
  const phHead = <PeriodHead ns="im" m={m} modes={[['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['year', 'Год']]} mode={PMK[per]} setMode={(k) => { setPer(PMI[k]); phReset(); }} label={pp[4]} step={phStep} showToday={phToday} goToday={phGoToday} strip={null} anchor={phAnchor} today={new Date()} done={sel.length ? `Показать ${OMPL(sel.length, ['законопроект', 'законопроекта', 'законопроектов'])}` : 'Готово'} cell={phCell} items={per === 'm' || per === 'y' ? pItems.map((x) => ({ k: x.k, l: x.l, on: x.on, f: pTap(x.f) })) : null} />;
  /* 21.11.2026: пустые состояния «Пленарных заседаний»: причина и действие (ближайший день с голосованиями, очистка поиска, сброс меток) */
  const nearV = (() => { let b: string | null = null; DL.forEach((k) => { const d = pd(k); if (!(d >= pp[2] && d <= pp[3]) && (!b || Math.abs(+d - +pp[2]) < Math.abs(+pd(b) - +pp[2]))) b = k; }); return b as string | null; })();
  const dlab = (k: string) => { const d = pd(k); return `${d.getDate()} ${MON[d.getMonth()]}`; };
  const emptyI = (tags: boolean) => iq.trim() ? <EmptyState k="plen" icon="find" title="Ничего не найдено" text={`По запросу «${iq.trim()}» законопроектов за этот период нет. Попробуйте другие слова.`} btn="Очистить поиск" onBtn={() => setIq('')} />
    : tags ? <EmptyState k="plen" icon="find" title="По выбранным меткам ничего нет" text="За этот период законопроектов с такими метками нет." btn="Сбросить метки" onBtn={() => { setZs([[], [], []]); phReset(); }} />
    : per === 'd' && dS.length === 1 ? <EmptyState k="plen" icon="bars" title="В этот день голосований нет" text={nearV ? `Госдума голосует не каждый день. Ближайший день с голосованиями: ${WDF[pd(nearV).getDay()]}, ${dlab(nearV)}.` : 'Голосований пока нет.'} btn={nearV ? `Открыть ${dlab(nearV)}` : undefined} onBtn={() => { if (nearV) { setPdy([nearV]); phReset(); } }} />
    : <EmptyState k="plen" icon="bars" title="За этот период голосований нет" text="Выберите другой период или вернитесь к последнему дню с голосованиями." btn="К последнему дню" onBtn={phGoToday} />;
  const perInfo = <div style={{ fontSize: 13, color: t.text.tertiary, margin: '0 2px' }}>{pp[4]} · законопроектов: {sel.length}{nrL.length ? ` · не рассматривались: ${nrL.length}` : ''}{!ld0 ? ' · данные догружаются…' : ''}</div>;
  const resetB = (per !== 'd' || g !== 0 || nSel > 0 || all || !!iq) ? <button data-ireset="1" type="button" onClick={() => { setPer('d'); setPmk([]); setPyr([]); setPdy(null); setIq(''); setG(0); setZs([[], [], []]); setAll(false); setRf('all'); }} style={{ minHeight: 32, padding: '0 10px', border: 'none', borderRadius: 8, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, cursor: 'pointer' }}>Сбросить</button> : null;
  const selRow = nSel > 0 ? <div data-isel="1" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><span style={{ fontSize: 12.5, color: t.text.tertiary }}>Выбрано:</span>{zs.flatMap((a, i) => a.map((v) => <ZChip key={i + v} t={t} on l={v} x onClick={() => tog(i, v)} />))}</div> : null;
  const title = <><div style={{ ...hh, color: t.text.primary, fontSize: m ? 15 : 20, margin: m ? hh.margin : 0 }}>{tg}</div>{nSel > 1 && <div style={{ fontSize: 12.5, color: t.text.tertiary, margin: m ? '-6px 2px 0' : '-6px 0 0' }}>{zs.filter((a) => a.length).length > 1 ? 'законопроекты, у которых есть метки из каждой выбранной группы' : 'законопроекты хотя бы с одной из выбранных меток'}</div>}</>;
  const frBlock = sel.length > 0 ? <div data-ifr="1" style={{ ...nvBlk(), padding: '8px 12px', maxWidth: m ? undefined : 560, boxSizing: 'border-box' }}><div style={{ display: 'grid', gridTemplateColumns: '70px 76px minmax(0, 1fr)', gap: '8px 10px', alignItems: 'center', fontSize: 14 }}>
        <span style={{ fontSize: 12, color: t.text.tertiary }}>Фракция</span><span style={{ fontSize: 12, color: t.text.tertiary }}>Поддержала</span><span />
        {FRO.map((f) => { const n = sel.filter((b: any) => b.v.fr && b.v.fr[f]).length; if (!n) return null; const s = sel.filter((b: any) => { const z = b.v.fr[f]; return z && z.v[0] > z.size / 2; }).length;
          return [<b key={f + 'a'}>{f}</b>, <span key={f + 'b'} style={{ fontVariantNumeric: 'tabular-nums' }}>{s} из {n}</span>, <span key={f + 'c'} style={{ height: 8, borderRadius: 4, background: nvMix(INK[1], 22), overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${Math.round((100 * s) / n)}%`, background: INK[0] }} /></span>]; })}
      </div></div> : <div style={{ ...card(t), padding: '14px 16px', color: t.text.secondary }}>Нет законопроектов с выбранными метками за этот период</div>;
  /* компьютер: таблица всегда из шести фракций и итог всегда на месте — высота не меняется */
  const frFix = <div data-ifr="1" style={{ ...nvBlk(), padding: '8px 12px', boxSizing: 'border-box' }}><div style={{ display: 'grid', gridTemplateColumns: '60px 100px minmax(0, 1fr)', gap: '8px 10px', alignItems: 'center', fontSize: 14 }}>
        <span style={{ fontSize: 12, color: t.text.tertiary }}>Фракция</span><span style={{ fontSize: 12, color: t.text.tertiary }}>Поддержала</span><span />
        {FRO.map((f) => { const n = sel.filter((b: any) => b.v.fr && b.v.fr[f]).length; const s0 = sel.filter((b: any) => { const z = b.v.fr && b.v.fr[f]; return z && z.v[0] > z.size / 2; }).length;
          return [<b key={f + 'a'}>{f}</b>, <span key={f + 'b'} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: n ? undefined : t.text.tertiary }}>{s0} из {n}</span>, <span key={f + 'c'} style={{ height: 8, borderRadius: 4, background: n ? nvMix(INK[1], 22) : t.bg.subtle, overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: n ? `${Math.round((100 * s0) / n)}%` : 0, background: INK[0] }} /></span>]; })}
      </div></div>;
  const totFix = <div data-itot="1" style={{ display: 'flex', gap: 8 }}>{box(sel.length + nrL.length, 'всего', t.text.primary, 'all')}{box(okL.length, 'принято', INK[0], 'ok')}{box(noL.length, 'отклонено', INK[1], 'no')}{nrL.length > 0 && box(nrL.length, 'не рассм.', t.text.secondary, 'nr')}</div>;
  const totRow = sel.length + nrL.length > 0 ? <div data-itot="1" style={{ display: 'flex', gap: 8, maxWidth: m ? undefined : 560 }}>{box(sel.length + nrL.length, 'всего', t.text.primary, 'all')}{box(okL.length, 'принято', INK[0], 'ok')}{box(noL.length, 'отклонено', INK[1], 'no')}{nrL.length > 0 && box(nrL.length, 'не рассм.', t.text.secondary, 'nr')}</div> : null;
  const tilesB = <><div style={{ display: 'grid', gridTemplateColumns: `repeat(${m ? 2 : 4}, minmax(0, 1fr))`, gap: 10 }}>{shown.map((b: any) => { const go = () => setOp(b.x[0]);
        if (b.nr) return <BillTile key={b.x[0]} attr={{ 'data-itile': '1', 'data-inr': '1' }} nr ty={b.ty || undefined} onClick={go} title={agFull(b.x)} name={agShort(b.x[0], b.x[1], b.d)} meta={`${b.d.slice(0, 5)} · голосования не было`} star={myOk(b.g)} />;
        const rc = b.v.ok ? INK[0] : INK[1]; const za = b.v.total[0] || 0;
        return <BillTile key={b.x[0]} attr={{ 'data-itile': '1' }} rc={rc} za={za} ty={b.ty || undefined} onClick={go} title={agFull(b.x)} star={myOk(b.g)} name={agShort(b.x[0], b.x[1], b.d)} meta={`${b.d.slice(0, 5)} · за: ${FRO.filter((f) => { const z = b.v.fr && b.v.fr[f]; return z && z.v[0] > z.size / 2; }).join(', ') || '—'}`} />; })}</div>
      {false ? <button onClick={() => setAll(!all)} style={{ minHeight: 42, borderRadius: 12, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>{all ? 'Свернуть' : `Показать все (${list.length})`}</button> : null}</>;
  const modal = (() => { const b: any = op && byNo[op]; if (!b) { const nb: any = op && nrRaw.find((z: any) => z.x[0] === op); if (!nb) return null; const nx = nb.x; const ntags = ZTAG[nx[0]] ? <ZTags k={nx[0]} /> : null;
      return <NvModal onClose={() => setOp(null)} c={t.text.tertiary} m={m} k={nx[0]}><div data-iv="1" data-ivk={nb.d + nx[0]}><div data-ivs="1" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}><NvBadge t="—" c={t.text.tertiary} size={56} /><div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><span style={{ fontFamily: t.font.mono, fontSize: 13, color: t.text.accent }}>{nx[0]}</span>{billNo(nx[0]) && <FavStar bill={billNo(nx[0])!} />}{nb.ty && <span style={nvPill(nvStg(nb.ty))}>{nb.ty}</span>}</div><span style={{ fontSize: m ? 17 : 19, fontWeight: 700, lineHeight: 1.25, color: t.text.primary, overflowWrap: 'anywhere' }}>{agShort(nx[0], nx[1], nb.d)}</span></div></div>{(nx[4] || ZTAG[nx[0]]) && <div style={{ padding: m ? '0 14px 8px' : '0 18px 10px', fontSize: 14, overflowWrap: 'anywhere' } as any}>{nx[4] && <span style={{ color: t.text.secondary }}>{agFull(nx)}</span>}{ntags}</div>}<PreVote b={billNo(nx[0]) || nx[0]} rd={nx[2] || undefined} day={nb.d} m={m} nr /></div></NvModal>; } const x = b.x, v2 = b.v, rc2 = v2.ok ? INK[0] : INK[1]; /* то же окно карточки, что в календаре */
      return <NvModal onClose={() => setOp(null)} c={rc2} m={m} k={x[0]}><div data-iv="1" data-ivk={b.d + x[0]}><div data-ivs="1" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}><NvRing n={String(v2.total[0] || 0)} p={(v2.total[0] || 0) / 4.5} c={rc2} size={56} /><div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><span style={{ fontFamily: t.font.mono, fontSize: 13, color: t.text.accent }}>{x[0]}</span>{billNo(x[0]) && <FavStar bill={billNo(x[0])!} />}{b.ty && <span data-ivty="1" style={nvPill(nvStg(b.ty))}>{b.ty}</span>}{/* 18.11.2026 (решение владельца): справа от чтения — зеленая «принят» или красная «отклонен» */ v2 && <span data-ivres={v2.ok ? 'ok' : 'no'} style={nvPill(rc2)}>{v2.ok ? 'принят' : 'отклонен'}</span>}</div><span style={{ fontSize: m ? 17 : 19, fontWeight: 700, lineHeight: 1.25, color: t.text.primary, overflowWrap: 'anywhere' }}>{agShort(x[0], x[1], b.d)}</span></div></div>{(x[4] || ZTAG[x[0]]) && <div style={{ padding: m ? '0 14px 8px' : '0 18px 10px', fontSize: 14, overflowWrap: 'anywhere' } as any}>{x[4] && <span style={{ color: t.text.secondary }}>{agFull(x)}</span>}{ZTAG[x[0]] ? <ZTags k={x[0]} /> : null}</div>}<VoteSw bn={x[0]} d={b.bv[0]} m={m} /><Panel v={v2} m={m} day={b.bv[0]} inl /></div></NvModal>; })();
  /* 15.11.2026 (макет владельца, вариант 2): на компьютере фильтры — три столбика справа от фракций и итога; в столбике все метки, список прокручивается внутри, высота — как у блока слева */
  if (!m) {
    const cntG = (i: number) => { const c: Record<string, number> = {}; L.filter((b: any) => okG(b, i)).forEach((b: any) => (b.g[i] || []).forEach((v: string) => { c[v] = (c[v] || 0) + 1; })); zs[i].forEach((v) => { c[v] = c[v] || 0; }); return c; };
    const col = (i: number, name: string) => { const c = cntG(i); const vs = Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b));
      return <div key={i} data-icol={i} style={{ ...nvBlk(), flex: '1 1 0', minWidth: 0, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7, boxSizing: 'border-box', minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 13, fontWeight: 700, color: t.text.secondary }}>{name}<span style={{ flex: 1 }} /><span style={{ fontWeight: 400, fontSize: 12, color: t.text.tertiary }}>{vs.length}</span></div>
        <div data-iscroll={i} style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, paddingBottom: 14, WebkitMaskImage: 'linear-gradient(#000 calc(100% - 22px), transparent)', maskImage: 'linear-gradient(#000 calc(100% - 22px), transparent)', scrollbarWidth: 'thin' } as any}>{vs.map((v) => <ZChip key={v} t={t} on={zs[i].includes(v)} pressed={zs[i].includes(v)} l={v} n={c[v]} onClick={() => tog(i, v)} />)}</div>
        
      </div>; };
    return <div data-itogi="1" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
      {/* 15.11.2026: раскладка не прыгает при выборе фильтров — строки постоянной высоты: период (месяцы и годы в той же строке) и «Сбросить» на месте; ниже всегда строка «Выбрано» */}
      <div data-itop="1" style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}><div style={{ width: 380, flex: 'none' }}>{phHead}</div><div style={{ flex: 1, minWidth: 0, paddingTop: 10 }}>{perInfo}</div><span style={{ flex: 'none', visibility: resetB ? 'visible' : 'hidden', paddingTop: 8 }}>{resetB || <button type="button" tabIndex={-1} aria-hidden style={{ minHeight: 32, padding: '0 10px', border: 'none', background: 'transparent', fontSize: 14 }}>Сбросить</button>}</span></div>
      <MyFab m={m} peek={peek} />
      <div data-iselrow="1" style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 34, overflow: 'hidden', flexWrap: 'nowrap' }}>{nSel ? <><span style={{ fontSize: 12.5, color: t.text.tertiary, flex: 'none' }}>Выбрано:</span><div style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', minWidth: 0 } as any}>{zs.flatMap((a, i) => a.map((v) => <ZChip key={i + v} t={t} on l={v} x onClick={() => tog(i, v)} />))}</div></> : <span style={{ fontSize: 13, color: t.text.tertiary }}>Метки не выбраны — показаны все законопроекты периода. Выберите метки в столбиках справа.</span>}</div>
      {L.length ? <><div style={{ display: 'grid', gridTemplateColumns: '440px minmax(0, 1fr)', gap: 20, alignItems: 'stretch' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}><div style={{ minWidth: 0 }}><div title={tg} style={{ fontSize: 20, fontWeight: 700, color: t.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.3 }}>{tg}</div><div style={{ fontSize: 12.5, color: t.text.tertiary, height: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nSel > 1 ? (zs.filter((a) => a.length).length > 1 ? 'законопроекты, у которых есть метки из каждой выбранной группы' : 'законопроекты хотя бы с одной из выбранных меток') : `${pp[4]} · законопроектов: ${sel.length}`}</div></div>{frFix}{totFix}</div>
        <div style={{ position: 'relative', alignSelf: 'stretch', minHeight: 240 }}><div data-icols="1" style={{ position: 'absolute', inset: 0, display: 'flex', gap: 12, alignItems: 'stretch' }}>{col(0, 'Для кого')}{col(1, 'Тема')}{col(2, 'Что меняется')}</div></div>
      </div>{list.length > 0 ? tilesB : emptyI(true)}</> : emptyI(false)}
      {modal}
    </div>;
  }
  return <div data-itogi="1" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 0 }}>
    {peek ? null : slot ? createPortal(<div data-iprow="1" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: '1 1 0', minWidth: 0 }}><MSBox v={iq} set={setIq} k="iq" /></div><MFBtn k="ifopen" n={nSel} open={fo} onClick={() => setFo(true)} /></div>, slot) : null}
    {phHead}
    <MyFab m={m} peek={peek} />
    {(nSel > 0 || resetB) && <div data-isel="1" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>{zs.flatMap((a, i) => a.map((v) => <ZChip key={i + v} t={t} on l={v} x onClick={() => tog(i, v)} />))}{resetB}</div>}
    {/* 22.11.2026: строка «19 ноября · законопроектов: 7» убрана (владелец); остается только пометка о догрузке данных */}
    {!ld0 && <div style={{ fontSize: 13, color: t.text.tertiary, margin: '0 2px' }}>Данные догружаются…</div>}
    {fo && createPortal(<><div className="gd-fade" onClick={() => setFo(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(8,12,18,.5)', zIndex: 60 }} />
      <div className="gd-sheet" role="dialog" aria-label="Фильтры итогов" style={{ position: 'fixed', left: 10, right: 10, bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))', maxHeight: 'calc(82vh - 10px)', borderRadius: 22, overflow: 'hidden', zIndex: 61, display: 'flex', flexDirection: 'column', background: t.bg.base, boxShadow: `inset 0 0 9px 0 ${nvMix(t.text.accent, 45)}, inset 0 0 0 1.5px ${nvMix(t.text.accent, 60)}, 0 0 22px 2px ${nvMix(t.text.accent, 30)}, 0 24px 60px rgba(0,0,0,.3)`, fontFamily: t.font.family }}>
        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, padding: '14px 16px 6px' }}><b style={{ fontSize: 17, color: t.text.primary }}>Фильтры</b><span style={{ flex: 1 }} /><button type="button" onClick={() => { setZs([[], [], []]); setPer('d'); setPmk([]); setPyr([]); setAll(false); setRf('all'); }} style={{ border: 'none', background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, cursor: 'pointer' }}>Сбросить</button><button type="button" data-zclose="1" aria-label="Закрыть" onClick={() => setFo(false)} style={{ marginLeft: 6, width: 32, height: 32, border: 'none', borderRadius: 16, background: 'transparent', color: t.text.secondary, fontSize: 22, lineHeight: 1, cursor: 'pointer' }}>×</button></div>
        <div style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0, padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>{([[0, 'Для кого'], [1, 'Тема'], [2, 'Что меняется']] as [number, string][]).map(([gi, gl]) => { const c = cntG(gi); const vs = Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)); const top = vs.slice(0, 8); const shownT = fxp[gi] ? vs : vs.filter((v) => top.includes(v) || zs[gi].includes(v));
          return <div key={gi} data-igroup={gi} style={{ ...nvBlk(), padding: '10px 12px' }}><div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: t.text.secondary }}>{gl}</span>{vs.length > shownT.length || fxp[gi] ? <button type="button" onClick={() => setFxp({ ...fxp, [gi]: !fxp[gi] })} style={{ border: 'none', background: 'transparent', padding: 0, color: t.text.accent, fontFamily: t.font.family, fontSize: 13, cursor: 'pointer' }}>{fxp[gi] ? 'свернуть' : `все ${vs.length}`}</button> : null}</div>
            <div data-itags="1" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{shownT.length ? shownT.map((v) => <ZChip key={v} t={t} on={zs[gi].includes(v)} pressed={zs[gi].includes(v)} l={v} n={c[v]} onClick={() => tog(gi, v)} />) : <span style={{ fontSize: 13, color: t.text.tertiary }}>Нет меток за период</span>}</div></div>; })}<div style={{ height: 4 }} /></div>
        <div style={{ padding: 12, flexShrink: 0, borderTop: `1px solid ${t.border.subtle}` }}><button type="button" onClick={() => setFo(false)} style={{ width: '100%', minHeight: 46, border: 'none', borderRadius: 12, background: t.text.accent, color: '#fff', fontFamily: t.font.family, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>{(() => { const q = sel.length + nrL.length, a = q % 10, b2 = q % 100; return `Показать ${q} ${a === 1 && b2 !== 11 ? 'вопрос' : a >= 2 && a <= 4 && (b2 < 12 || b2 > 14) ? 'вопроса' : 'вопросов'}`; })()}</button></div>
      </div></>, document.body)}
    {L.length ? <>
      {title}
      {frBlock}
      {totRow}
      {list.length > 0 && tilesB}
    </> : emptyI(false)}
    {modal}
  </div>;
}



/* 12.11.2026 (п. 2): список дня Госдумы = опубликованная повестка (CAL.p[].a) ∪ фактические голосования (DATA).
   Законопроект, по которому голосовали, но которого нет в повестке, добавляется строкой дня (x[5] = 'v') в порядке голосований;
   несколько голосований по одному законопроекту остаются одной строкой (billVote). Постановления ГД («Пост. N») —
   отдельный тип карточки p.r, в список законопроектов не попадают. Названия постановлений — из СОЗД / vote.duma.gov.ru (RES_T). */

const isResDoc = (doc: string) => /^Пост\.\s*\d+-\d+$/.test(doc || '');
(() => { const byD: Record<string, any> = Object.fromEntries(CAL.p.map((p: any) => [p.d, p])); const yo0 = (x: string) => (x || '').replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  for (const d of Object.keys(DATA)) { const raw = DATA[d]; if (!raw) continue; const rows = raw.split('\n').map((l) => l.split('|'));
    let p = byD[d]; if (!p) { p = { d, s: 'held', t: null, src: 'vote.duma.gov.ru', a: [] }; CAL.p.push(p); byD[d] = p; } if (!p.a) p.a = [];
    const have = new Set<string>(p.a.map((x: any) => x[0])); const seq: string[] = []; rows.forEach((r) => { if (/^\d+-\d+$/.test(r[1] || '') && !seq.includes(r[1])) seq.push(r[1]); });
    let vx = 0; seq.forEach((b, i) => { if (have.has(b)) return; const r = rows.find((z) => z[1] === b)!; const inf: any = INFO[b] || {}; const e = [b, SHORT[r[0]] || r[2], '', 'https://sozd.duma.gov.ru/bill/' + b, yo0(inf.t || r[2]), 'v'];
      let at = -1; for (let k = i - 1; k >= 0 && at < 0; k--) if (have.has(seq[k])) at = p.a.findIndex((x: any) => x[0] === seq[k]); p.a.splice(at + 1, 0, e); have.add(b); vx++; });
    p.vx = vx; const R: any[] = []; rows.forEach((r) => { if (!isResDoc(r[1])) return; const n = r[1].replace(/^Пост\.\s*/, ''); let g = R.find((z) => z.n === n); if (!g) { g = { n, t: yo0(RES_T[n] || r[2]), ids: [] as string[] }; R.push(g); } g.ids.push(r[0]); });
    p.r = R; p.pv = rows.filter((r) => r[1] === '—').map((r) => ({ id: r[0], t: yo0(r[2]), st: r[3], ok: r[4] === '1', tot: r[5] })); }
  CAL.p.sort((x: any, y: any) => (x.d.slice(6, 10) + x.d.slice(3, 5) + x.d.slice(0, 2)).localeCompare(y.d.slice(6, 10) + y.d.slice(3, 5) + y.d.slice(0, 2))); })();

const resFin = (d: string, g: any): Vote | null => { const vs = parse(DATA[d] || '').filter((z) => g.ids.includes(z.id)); return vs.filter((z) => !RES_SKIP.test(z.reading)).pop() || vs.pop() || null; };




/* 12.11.2026: календарь = акты и заседания; новости = материалы официальных лент новостей. Новости органов (ty «новость») уходят из календаря в вкладку «Новости». */
 
/* 12.11.2026: Совет Федерации — прошедшие заседания: заголовок блока = заголовок итогов заседания, каждый рассмотренный вопрос — отдельная карточка (council.gov.ru). */




/* Новости: Совет Федерации за выбранный день — из ленты council.gov.ru/events/news/?date=ДД.ММ.ГГГГ. */

const newsOrg = (o: string, day: string): any[] => (o === 'sf' ? SFN[day] || [] : ORGNEWS.filter((x: any) => x.o === o && x.d === day));
const ORGN: Record<string, string> = { sf: 'Совет Федерации', pres: 'Президент', minfin: 'Минфин', mintrud: 'Минтруд', minjust: 'Минюст', cbr: 'Банк России', gov: 'Правительство', economy: 'Минэкономразвития', promtorg: 'Минпромторг', minzdrav: 'Минздрав', mintrans: 'Минтранс', digital: 'Минцифры', mvd: 'МВД', mnr: 'Минприроды', minstroy: 'Минстрой' };
 
 ORGG.forEach(([g, , os]) => os.forEach((o) => { ORGGO[o] = g; }));
 /* цвет органа — цвет его группы */

function calCks(): string[] { const n = new Date(); const st = new Set<string>([0, 1].map((k) => calCk(new Date(n.getFullYear(), n.getMonth() + k, 1)))); [...CAL.p.map((x: any) => x.d), ...CAL.g.map((x: any) => x[0]), ...ORG.map((x: any) => x.d), ...CAL.w.flatMap((x: any) => [x[0], x[1]]), ...(GDX ? GDX.M.months.map((k: string) => '01.' + k) : [])].forEach((d: string) => { if (d) st.add(calCk(pd(d))); }); return [...st].sort((a, b) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2))); }
const calCnt = (k: string) => GDX && GDX.M.cnt[k] && !GDX.has(k) ? (() => { const c = GDX.M.cnt[k]; return (cof('gd') ? c.p : 0) + (cof('gov') ? c.g : 0) + new Set(Object.keys(c.o).filter(cof).flatMap((o) => c.o[o])).size; })() : (cof('gd') ? CAL.p.filter((x: any) => calCk(pd(x.d)) === k).length : 0) + (cof('gov') ? CAL.g.filter((x: any) => calCk(pd(x[0])) === k).length : 0) + new Set(ORG.filter((x: any) => (orgPub(x) || orgNoText(x)) && cof(x.o) && calCk(pd(x.d)) === k).map((x: any) => x.d)).size;
let SHB: Record<string, string> | null = null;
function agShort(bn: string, raw: string, day?: string): string { if (!billNo(bn)) return raw; /* 19.11.2026: в карточке дня — короткое название голосования этого же дня; если тексты дня еще не написаны, полное название из СОЗД, а не SHORT другого дня (так на 18.11 показывалось название из октября) */ if (day && DATA[day]) { const ls = DATA[day].split('\n').map((l) => l.split('|')).filter((z) => z[1] === bn); if (ls.length) { const o = ls.find((z) => SHORT[z[0]] && !/таб\./.test(z[3] || '')) || ls.find((z) => SHORT[z[0]]); if (o) return SHORT[o[0]]; const b = billNo(bn)!; return fullT(b, (INFO[b] || {}).t) || raw; } } /* 14.11.2026: у пункта без номера законопроекта нет своего короткого названия (раньше подставлялось «Порядок работы» от процедурного голосования) */ if (!SHB) { SHB = {}; for (const d of Object.keys(DATA)) for (const l of DATA[d].split('\n')) { const p = l.split('|'); if (p[1] && SHORT[p[0]] && !SHB[p[1]] && !/таб\./.test(p[3] || '')) SHB[p[1]] = SHORT[p[0]]; /* 17.11.2026: название законопроекта не берется от голосования по таблице поправок */ } } return SHB[bn] || AGSH[bn] || raw; }
/* 19.11.2026: полное официальное название пункта целиком — без многоточия vote.duma.gov.ru, если в INFO (СОЗД) или повестке есть полное */
const agFull = (x: any): string => { const f = (x && x[4]) || ''; const b = x ? billNo(x[0]) : null; return b ? fullT(b, f, (INFO[b] || {}).t) || f : f; };
 
function dayBillLines(bn: string, d: string): string[][] { return (DATA[d] || '').split('\n').map((x) => x.split('|')).filter((z) => z[1] === bn); }
function billVote(bn: string, pref?: string): [string, string] | null { if (!billNo(bn)) return null; const f = (d: string) => { const ls = dayBillLines(bn, d); if (!ls.length) return null; const pin = VSEL[d + '|' + bn] || (PIN && DLD === d ? PIN : ''); const l = (pin && ls.find((z) => z[0] === pin)) || [...ls].reverse().find((z) => !/таб\./.test(z[3] || '')) || ls[ls.length - 1]; return [d, l[0]] as [string, string]; }; if (pref) return f(pref); for (const d of [...DAYS].reverse()) { const r = f(d); if (r) return r; } return null; }
function VoteSw({ bn, d, m }: { bn: string; d: string; m?: boolean }) {
  const t = useGrokTheme(); useVsel(); const vs = parse(DATA[d] || '').filter((z) => z.doc === bn && !/таб\./.test(z.reading || '')); /* 20.11.2026 (владелец): в переключателе только чтения (1-е, 2-е, 3-е), без голосований по таблицам поправок */ if (vs.length < 2) return null; const cur = billVote(bn, d); const sel = cur ? cur[1] : '';
  return <div data-vsw={d + '|' + bn} onClick={(e: any) => e.stopPropagation()} style={{ padding: m ? '8px 14px 10px' : '10px 18px 12px' }}><div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: t.text.tertiary, marginBottom: 6 }}>Голосования за день: {vs.length}</div>
    <div role="tablist" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{vs.map((z) => { const on = z.id === sel; return <button key={z.id} type="button" role="tab" aria-selected={on} data-vid={z.id} onClick={(e: any) => { e.stopPropagation(); setVsel(d, bn, z.id); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 30, padding: '0 10px', borderRadius: 9999, border: `1px solid ${on ? t.text.accent : t.border.default}`, background: on ? t.fill.accentSubtle : t.bg.base, color: on ? t.text.accent : t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: on ? 600 : 500, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as any}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 9999, flexShrink: 0, background: z.ok ? INK[0] : INK[1] }} />{voteLbl(z.reading)}{VT[z.id] ? <span style={{ color: t.text.tertiary, fontWeight: 400 }}>{VT[z.id].slice(0, 5)}</span> : null}</button>; })}</div></div>;
}
function billType(bn: string, d: string, ag: string, full: string): string { const ls = (DATA[d] || '').split('\n').map((l) => l.split('|')).filter((z) => z[1] === bn); { const sv = billVote(bn, d); const z = sv ? ls.find((y) => y[0] === sv[1]) : null; const r = z ? RD[normRead(z[3] || '')] : ''; if (r && r !== 'ратификация') { RSTAT[bn + d] = 1; return r; } } for (const z of ls) { const r = RD[normRead(z[3] || '')]; if (r) { RSTAT[bn + d] = 1; return r; } } { const tr = TRACK[bn] || {}; const k = tr.r3 === d ? '3-е' : tr.r2 === d ? '2-е' : tr.r1 === d ? '1-е' : ''; if (k) { RSTAT[bn + d] = 4; return RD[k]; } } if (RD[ag] && RD[ag] !== 'ратификация') { RSTAT[bn + d] = 2; return RD[ag]; } if (/^О ратификации/.test(full || '')) { RSTAT[bn + d] = 3; return ''; } RSTAT[bn + d] = 0; return ''; }
if (typeof window !== 'undefined') (window as any).gdRStat = RSTAT;
const ZW = ['Семьи с детьми', 'Пенсионеры', 'Военнослужащие и участники СВО', 'Студенты и молодежь', 'Работники', 'Предприниматели и самозанятые', 'Автомобилисты', 'Владельцы жилья и арендаторы', 'Люди с инвалидностью', 'Сельские жители', 'Избиратели', 'Иностранные граждане', 'Нотариусы и адвокаты', 'Подозреваемые и осужденные', 'Пациенты', 'Пассажиры', 'Малоимущие', 'Пострадавшие от терактов и ЧС', 'Органы власти и госкомпании', 'Садоводы', 'Фермеры и аграрии', 'Заемщики и должники', 'Владельцы оружия', 'Владельцы животных', 'Инвесторы', 'Клиенты банков', 'Банки и финансовые организации', 'Коренные малочисленные народы', 'Все граждане', 'Участники судебных дел', 'Депутаты Госдумы'];
const ZT = ['Налоги', 'Пособия и выплаты', 'Жилье и ЖКХ', 'Работа и зарплата', 'Здравоохранение', 'Образование', 'Транспорт и ПДД', 'Интернет и связь', 'Штрафы и уголовная ответственность', 'Финансы и банки', 'Миграция', 'Выборы', 'Нотариат и юридическая помощь', 'Земля и сельское хозяйство', 'Госуправление и местная власть', 'Оружие', 'Бизнес и инвестиции', 'Алкоголь, табак и азартные игры', 'Бюджет', 'Безопасность и оборона', 'Суды и правосудие', 'Международные отношения', 'Природа и экология', 'Наука и космос', 'Культура и спорт', 'Животные', 'Цены и торговля'];
const ZC = ['Новая выплата или льгота', 'Новый запрет или штраф', 'Рост или снижение платежей', 'Новые права', 'Новые обязанности или документы', 'Изменение порядка и процедур', 'Новые полномочия госорганов', 'Смягчение наказания', 'Международный договор', 'Утверждение бюджета или отчета', 'Назначение на должность', 'Обращение или поручение'];
/* 12.11.2026: фильтры законопроектов — кнопка «Фильтры», группы «Для кого» / «Тема» / «Что меняется», чипы на карточках. Постоянное правило: при обновлениях не снимать. */
const ZG: [string, string, string[]][] = [['w', 'Для кого', ZW], ['t', 'Тема', ZT], ['c', 'Что меняется', ZC]];
const ZTAG: Record<string, [string[], string[], string[]]> = {"1240316-8": [["Клиенты банков"], ["Финансы и банки"], ["Новые права"]], "1286415-8": [["Предприниматели и самозанятые"], ["Здравоохранение", "Алкоголь, табак и азартные игры"], ["Новые обязанности или документы"]], "1309737-8": [["Органы власти и госкомпании"], ["Финансы и банки"], ["Международный договор"]], "1298017-8": [["Предприниматели и самозанятые", "Пациенты"], ["Здравоохранение"], ["Международный договор"]], "1298120-8": [["Работники", "Иностранные граждане"], ["Миграция", "Работа и зарплата"], ["Международный договор"]], "1337089-8": [["Работники"], ["Пособия и выплаты", "Жилье и ЖКХ"], ["Новая выплата или льгота"]], "1298021-8": [["Работники"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1327032-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1301493-8": [["Органы власти и госкомпании", "Работники"], ["Работа и зарплата", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1173687-8": [["Автомобилисты"], ["Транспорт и ПДД"], ["Новый запрет или штраф"]], "1236829-8": [["Банки и финансовые организации"], ["Финансы и банки", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1235614-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "992065-7": [["Клиенты банков", "Заемщики и должники"], ["Финансы и банки"], ["Новый запрет или штраф"]], "893174-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "540241-8": [["Банки и финансовые организации"], ["Финансы и банки", "Международные отношения"], ["Изменение порядка и процедур"]], "540256-8": [["Инвесторы", "Банки и финансовые организации"], ["Финансы и банки"], ["Новые права"]], "1127800-8": [["Студенты и молодежь"], ["Образование", "Транспорт и ПДД"], ["Новая выплата или льгота"]], "1264919-8": [["Люди с инвалидностью"], ["Налоги"], ["Новая выплата или льгота"]], "1205970-8": [["Клиенты банков"], ["Финансы и банки"], ["Изменение порядка и процедур"]], "1291817-8": [["Работники"], ["Работа и зарплата"], ["Новые обязанности или документы"]], "1150237-8": [["Фермеры и аграрии", "Заемщики и должники"], ["Земля и сельское хозяйство", "Финансы и банки"], ["Новый запрет или штраф"]], "1193725-8": [["Семьи с детьми"], ["Жилье и ЖКХ"], ["Новые права"]], "1078594-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "1240464-8": [["Предприниматели и самозанятые"], ["Жилье и ЖКХ"], ["Новые права"]], "1200749-8": [["Предприниматели и самозанятые", "Все граждане"], ["Бизнес и инвестиции"], ["Новые права"]], "1134890-8": [["Пассажиры", "Семьи с детьми"], ["Транспорт и ПДД"], ["Новые права"]], "1205389-8": [["Пассажиры"], ["Транспорт и ПДД"], ["Рост или снижение платежей"]], "1123676-8": [["Работники"], ["Образование", "Работа и зарплата"], ["Новая выплата или льгота"]], "1144739-8": [["Работники"], ["Образование", "Работа и зарплата"], ["Новая выплата или льгота"]], "1131748-8": [["Студенты и молодежь"], ["Образование", "Пособия и выплаты"], ["Новая выплата или льгота"]], "1212352-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "1269756-8": [["Банки и финансовые организации", "Предприниматели и самозанятые"], ["Финансы и банки"], ["Новые права"]], "1323727-8": [["Предприниматели и самозанятые", "Семьи с детьми"], ["Бизнес и инвестиции"], ["Новая выплата или льгота"]], "677659-8": [["Семьи с детьми"], ["Суды и правосудие"], ["Новые права"]], "1238113-8": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "949841-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "1161551-8": [["Заемщики и должники"], ["Финансы и банки"], ["Рост или снижение платежей", "Новый запрет или штраф"]], "1060753-8": [["Семьи с детьми", "Заемщики и должники"], ["Финансы и банки"], ["Новый запрет или штраф"]], "1152303-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "961506-8": [["Предприниматели и самозанятые"], ["Здравоохранение", "Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "1205305-8": [["Все граждане"], ["Госуправление и местная власть"], ["Новые права"]], "1170412-8": [["Военнослужащие и участники СВО"], ["Безопасность и оборона", "Суды и правосудие"], ["Изменение порядка и процедур"]], "344276-8": [["Военнослужащие и участники СВО"], ["Безопасность и оборона", "Суды и правосудие"], ["Изменение порядка и процедур"]], "1139628-8": [["Военнослужащие и участники СВО", "Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1008098-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1082581-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1169168-8": [["Семьи с детьми"], ["Суды и правосудие"], ["Новые права"]], "823651-8": [["Семьи с детьми", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "1168428-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1035032-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1068218-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1104080-8": [["Автомобилисты", "Люди с инвалидностью"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новые полномочия госорганов"]], "1146853-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "851582-8": [["Предприниматели и самозанятые", "Все граждане"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1217418-8": [["Все граждане", "Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность", "Жилье и ЖКХ"], ["Новый запрет или штраф"]], "781363-8": [["Иностранные граждане", "Органы власти и госкомпании"], ["Миграция"], ["Новые полномочия госорганов"]], "927877-8": [["Предприниматели и самозанятые"], ["Миграция", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1021630-8": [["Иностранные граждане"], ["Миграция", "Здравоохранение"], ["Новые обязанности или документы"]], "728600-8": [["Подозреваемые и осужденные"], ["Миграция", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "950407-8": [["Иностранные граждане", "Работники"], ["Миграция", "Работа и зарплата"], ["Новый запрет или штраф"]], "1213102-8": [["Военнослужащие и участники СВО", "Семьи с детьми"], ["Безопасность и оборона"], ["Новая выплата или льгота"]], "1220160-8": [["Военнослужащие и участники СВО", "Коренные малочисленные народы"], ["Безопасность и оборона"], ["Новая выплата или льгота"]], "597316-8": [["Военнослужащие и участники СВО"], ["Земля и сельское хозяйство"], ["Новая выплата или льгота"]], "856533-8": [["Военнослужащие и участники СВО", "Семьи с детьми"], ["Земля и сельское хозяйство"], ["Новая выплата или льгота"]], "1244161-8": [["Предприниматели и самозанятые"], ["Финансы и банки"], ["Новая выплата или льгота"]], "1322096-8": [["Все граждане", "Органы власти и госкомпании"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1264920-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность", "Суды и правосудие"], ["Изменение порядка и процедур"]], "1342684-8": [["Работники", "Органы власти и госкомпании"], ["Жилье и ЖКХ"], ["Новая выплата или льгота"]], "1336436-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые права"]], "1327132-8": [["Пациенты"], ["Здравоохранение", "Интернет и связь"], ["Новые права"]], "1124149-8": [["Все граждане"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1236742-8": [["Пациенты", "Предприниматели и самозанятые"], ["Здравоохранение"], ["Новые права"]], "1147004-8": [["Владельцы жилья и арендаторы"], ["Финансы и банки", "Жилье и ЖКХ"], ["Рост или снижение платежей"]], "329003-8": [["Военнослужащие и участники СВО", "Банки и финансовые организации"], ["Финансы и банки"], ["Новые права"]], "1106746-8": [["Заемщики и должники"], ["Финансы и банки"], ["Рост или снижение платежей"]], "1010711-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "1159354-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "1143864-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новые обязанности или документы"]], "1196598-8": [["Предприниматели и самозанятые"], ["Налоги"], ["Рост или снижение платежей"]], "1246152-8": [["Пациенты", "Предприниматели и самозанятые"], ["Здравоохранение"], ["Изменение порядка и процедур"]], "1234105-8": [["Предприниматели и самозанятые", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "1224453-8": [["Владельцы жилья и арендаторы", "Органы власти и госкомпании"], ["Жилье и ЖКХ"], ["Новые полномочия госорганов"]], "1242811-8": [["Владельцы жилья и арендаторы", "Автомобилисты"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "1166047-8": [["Владельцы жилья и арендаторы", "Заемщики и должники"], ["Жилье и ЖКХ"], ["Новый запрет или штраф"]], "1192673-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "1156874-8": [["Семьи с детьми", "Студенты и молодежь", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новая выплата или льгота"]], "1127129-8": [["Пациенты"], ["Здравоохранение"], ["Новые права"]], "1188788-8": [["Пациенты"], ["Здравоохранение"], ["Новые права"]], "1129912-8": [["Предприниматели и самозанятые", "Все граждане"], ["Интернет и связь"], ["Новые обязанности или документы"]], "1125581-8": [["Все граждане", "Предприниматели и самозанятые"], ["Интернет и связь"], ["Новые обязанности или документы"]], "400016-8": [["Семьи с детьми", "Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "795133-8": [["Пенсионеры", "Работники"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "836771-8": [["Пенсионеры", "Работники"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1051949-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "977715-8": [["Работники"], ["Работа и зарплата"], ["Новый запрет или штраф"]], "1238382-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "834873-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1192856-8": [["Пенсионеры", "Работники"], ["Пособия и выплаты"], ["Изменение порядка и процедур"]], "1218243-8": [["Работники"], ["Работа и зарплата", "Финансы и банки"], ["Новые обязанности или документы"]], "993233-8": [["Военнослужащие и участники СВО"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новая выплата или льгота"]], "221487-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1022420-8": [["Военнослужащие и участники СВО", "Люди с инвалидностью"], ["Здравоохранение"], ["Новая выплата или льгота"]], "1125106-8": [["Семьи с детьми"], ["Здравоохранение"], ["Изменение порядка и процедур"]], "1219352-8": [["Семьи с детьми", "Заемщики и должники"], ["Суды и правосудие"], ["Новые права"]], "1049974-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1119727-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1194943-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Финансы и банки"], ["Новые обязанности или документы"]], "1264887-8": [["Работники", "Органы власти и госкомпании"], ["Работа и зарплата", "Суды и правосудие"], ["Изменение порядка и процедур"]], "8112-9": [["Предприниматели и самозанятые"], ["Налоги"], ["Международный договор"]], "1180448-7": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "1297721-8": [["Все граждане", "Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Новые права"]], "332027-8": [["Предприниматели и самозанятые"], ["Интернет и связь", "Алкоголь, табак и азартные игры"], ["Новые права"]], "332033-8": [["Предприниматели и самозанятые"], ["Интернет и связь", "Алкоголь, табак и азартные игры"], ["Новые права"]], "1327029-8": [["Военнослужащие и участники СВО", "Семьи с детьми"], ["Нотариат и юридическая помощь"], ["Новые права"]], "1327147-8": [["Работники"], ["Работа и зарплата"], ["Международный договор"]], "617-9": [["Работники", "Предприниматели и самозанятые"], ["Налоги"], ["Рост или снижение платежей"]], "618-9": [["Предприниматели и самозанятые"], ["Налоги"], ["Рост или снижение платежей"]], "1249111-8": [["Владельцы жилья и арендаторы", "Органы власти и госкомпании"], ["Жилье и ЖКХ", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1291843-8": [["Работники", "Иностранные граждане"], ["Миграция", "Пособия и выплаты"], ["Новые обязанности или документы"]], "1342004-8": [["Студенты и молодежь", "Органы власти и госкомпании"], ["Образование", "Работа и зарплата"], ["Новые обязанности или документы"]], "1246334-8": [["Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "1229291-8": [["Органы власти и госкомпании"], ["Транспорт и ПДД"], ["Новые полномочия госорганов"]], "1322095-8": [["Пациенты"], ["Здравоохранение"], ["Международный договор"]], "1322075-8": [["Органы власти и госкомпании"], ["Наука и космос"], ["Международный договор"]], "1260086-8": [["Все граждане"], ["Бюджет"], ["Утверждение бюджета или отчета"]], "1260115-8": [["Пенсионеры"], ["Бюджет", "Пособия и выплаты"], ["Утверждение бюджета или отчета"]], "1260136-8": [["Пациенты"], ["Бюджет", "Здравоохранение"], ["Утверждение бюджета или отчета"]], "1324049-8": [["Органы власти и госкомпании"], ["Безопасность и оборона"], ["Международный договор"]], "1164495-8": [["Органы власти и госкомпании"], ["Бюджет"], ["Изменение порядка и процедур"]], "404786-8": [["Банки и финансовые организации"], ["Финансы и банки", "Интернет и связь"], ["Новые права"]], "1292298-8": [["Все граждане"], ["Безопасность и оборона", "Интернет и связь"], ["Изменение порядка и процедур"]], "1293179-8": [["Органы власти и госкомпании"], ["Транспорт и ПДД", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1213097-8": [["Органы власти и госкомпании"], ["Безопасность и оборона"], ["Новые полномочия госорганов"]], "1285748-8": [["Органы власти и госкомпании"], ["Налоги"], ["Рост или снижение платежей"]], "1276697-8": [["Фермеры и аграрии"], ["Земля и сельское хозяйство"], ["Новые полномочия госорганов"]], "1136619-8": [["Фермеры и аграрии", "Сельские жители"], ["Земля и сельское хозяйство"], ["Новые обязанности или документы"]], "1208198-8": [["Банки и финансовые организации"], ["Финансы и банки"], ["Новые полномочия госорганов"]], "1196918-8": [["Банки и финансовые организации"], ["Финансы и банки"], ["Изменение порядка и процедур"]], "1346900-8": [["Органы власти и госкомпании"], ["Транспорт и ПДД", "Международные отношения"], ["Международный договор"]], "1264891-8": [["Органы власти и госкомпании"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1322090-8": [["Все граждане"], ["Налоги"], ["Изменение порядка и процедур"]], "1248391-8": [["Предприниматели и самозанятые"], ["Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "1246473-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1272484-8": [["Органы власти и госкомпании"], ["Бюджет", "Госуправление и местная власть"], ["Новые полномочия госорганов"]], "1336416-8": [["Органы власти и госкомпании"], ["Безопасность и оборона"], ["Новые полномочия госорганов"]], "1253570-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новые права"]], "1236943-8": [["Клиенты банков", "Банки и финансовые организации"], ["Финансы и банки", "Интернет и связь"], ["Изменение порядка и процедур"]], "1219079-8": [["Предприниматели и самозанятые"], ["Природа и экология"], ["Изменение порядка и процедур"]], "1280126-8": [["Органы власти и госкомпании", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Госуправление и местная власть"], ["Новые полномочия госорганов"]], "1144249-8": [["Предприниматели и самозанятые"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "1259582-8": [["Органы власти и госкомпании"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1038821-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1227636-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1071863-8": [["Пациенты", "Предприниматели и самозанятые"], ["Здравоохранение", "Наука и космос"], ["Новые права"]], "1081963-8": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1244811-8": [["Все граждане"], ["Культура и спорт"], ["Изменение порядка и процедур"]], "780807-8": [["Владельцы животных", "Органы власти и госкомпании"], ["Животные"], ["Изменение порядка и процедур"]], "1208483-8": [["Все граждане", "Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1154079-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Интернет и связь"], ["Новые полномочия госорганов"]], "443614-8": [["Предприниматели и самозанятые", "Все граждане"], ["Безопасность и оборона", "Бизнес и инвестиции"], ["Новые обязанности или документы"]], "1187129-8": [["Предприниматели и самозанятые"], ["Культура и спорт"], ["Изменение порядка и процедур"]], "869204-8": [["Органы власти и госкомпании"], ["Суды и правосудие", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1061034-8": [["Все граждане"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "396121-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "996774-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1069366-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1217426-8": [["Банки и финансовые организации"], ["Финансы и банки"], ["Новые полномочия госорганов"]], "1215377-8": [["Предприниматели и самозанятые"], ["Здравоохранение"], ["Изменение порядка и процедур"]], "333901-8": [["Подозреваемые и осужденные", "Студенты и молодежь"], ["Штрафы и уголовная ответственность"], ["Новые полномочия госорганов"]], "1264906-8": [["Подозреваемые и осужденные"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1336427-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Безопасность и оборона", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1298223-8": [["Предприниматели и самозанятые"], ["Природа и экология"], ["Новые обязанности или документы"]], "615-9": [["Все граждане"], ["Бюджет"], ["Утверждение бюджета или отчета"]], "620-9": [["Пенсионеры", "Семьи с детьми"], ["Бюджет", "Пособия и выплаты"], ["Утверждение бюджета или отчета"]], "621-9": [["Пациенты"], ["Бюджет", "Здравоохранение"], ["Утверждение бюджета или отчета"]], "616-9": [["Органы власти и госкомпании"], ["Бюджет"], ["Изменение порядка и процедур"]], "619-9": [["Органы власти и госкомпании", "Работники"], ["Бюджет"], ["Изменение порядка и процедур"]], "1327114-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1240307-8": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Новые права"]], "1182700-8": [["Органы власти и госкомпании"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "12387-9": [["Студенты и молодежь"], ["Образование"], ["Международный договор"]], "155842-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "827872-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новые права"]], "1265998-8": [["Предприниматели и самозанятые", "Инвесторы"], ["Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1238813-8": [["Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "1293142-8": [["Автомобилисты"], ["Транспорт и ПДД"], ["Новые права"]], "1270300-8": [["Фермеры и аграрии", "Предприниматели и самозанятые"], ["Земля и сельское хозяйство"], ["Новые права"]], "802324-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Новые обязанности или документы"]], "386704-8": [["Малоимущие", "Заемщики и должники"], ["Пособия и выплаты"], ["Новые права"]], "644297-8": [["Автомобилисты"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "346930-7": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые права"]], "1201396-8": [["Нотариусы и адвокаты"], ["Нотариат и юридическая помощь"], ["Изменение порядка и процедур"]], "1138192-8": [["Нотариусы и адвокаты", "Владельцы жилья и арендаторы"], ["Нотариат и юридическая помощь"], ["Новые обязанности или документы"]], "301714-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "301780-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "667159-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "546827-8": [["Избиратели"], ["Выборы"], ["Новый запрет или штраф"]], "1149511-8": [["Нотариусы и адвокаты"], ["Нотариат и юридическая помощь"], ["Новые права"]], "725635-8": [["Семьи с детьми"], ["Пособия и выплаты", "Жилье и ЖКХ"], ["Новая выплата или льгота"]], "809829-8": [["Военнослужащие и участники СВО", "Студенты и молодежь"], ["Образование"], ["Новая выплата или льгота"]], "1275886-8": [["Владельцы оружия"], ["Оружие"], ["Новый запрет или штраф"]], "1086546-8": [["Предприниматели и самозанятые", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "645714-8": [["Студенты и молодежь"], ["Образование", "Налоги"], ["Новые права", "Новая выплата или льгота"]], "640770-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1123717-8": [["Владельцы животных"], ["Штрафы и уголовная ответственность"], ["Новые полномочия госорганов"]], "884791-8": [["Семьи с детьми", "Студенты и молодежь"], ["Образование"], ["Новая выплата или льгота"]], "1249894-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые права"]], "1272398-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "576323-7": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "712846-8": [["Студенты и молодежь", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1131746-8": [["Студенты и молодежь"], ["Образование"], ["Рост или снижение платежей"]], "1077407-8": [["Иностранные граждане"], ["Миграция", "Оружие"], ["Новый запрет или штраф"]], "154609-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1207484-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1116772-8": [["Семьи с детьми"], ["Земля и сельское хозяйство"], ["Новая выплата или льгота"]], "990638-8": [["Работники"], ["Образование", "Работа и зарплата"], ["Новый запрет или штраф"]], "917534-8": [["Военнослужащие и участники СВО"], ["Работа и зарплата"], ["Новые права", "Новые обязанности или документы"]], "1257307-8": [["Заемщики и должники"], ["Финансы и банки"], ["Новые полномочия госорганов"]], "912124-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1024261-8": [["Семьи с детьми"], ["Земля и сельское хозяйство"], ["Новая выплата или льгота"]], "1085777-8": [["Иностранные граждане"], ["Миграция", "Оружие"], ["Новый запрет или штраф"]], "193504-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1003940-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "867505-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1208253-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "25978-9": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новые права", "Международный договор"]], "25979-9": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новые права", "Международный договор"]], "21049-9": [["Военнослужащие и участники СВО", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1278814-8": [["Заемщики и должники"], ["Финансы и банки"], ["Новые права"]], "1336438-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Новые обязанности или документы"]], "1208451-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Бизнес и инвестиции", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1059864-7": [["Предприниматели и самозанятые", "Работники"], ["Пособия и выплаты", "Работа и зарплата"], ["Новая выплата или льгота"]], "1231059-8": [["Предприниматели и самозанятые", "Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новые права"]], "909648-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "635551-8": [["Пострадавшие от терактов и ЧС"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1062674-8": [["Пострадавшие от терактов и ЧС"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "564208-7": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1025004-8": [["Семьи с детьми"], ["Образование"], ["Новая выплата или льгота"]], "1186017-8": [["Органы власти и госкомпании"], ["Финансы и банки", "Госуправление и местная власть"], ["Новые полномочия госорганов"]], "992203-8": [["Военнослужащие и участники СВО", "Семьи с детьми", "Автомобилисты"], ["Транспорт и ПДД"], ["Новая выплата или льгота"]], "1246854-8": [["Пенсионеры", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новая выплата или льгота"]], "1125149-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "1231152-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1262373-8": [["Студенты и молодежь", "Пострадавшие от терактов и ЧС"], ["Образование"], ["Новая выплата или льгота"]], "619425-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1212357-8": [["Все граждане"], ["Земля и сельское хозяйство", "Госуправление и местная власть"], ["Новые права"]], "1123705-8": [["Семьи с детьми", "Автомобилисты"], ["Транспорт и ПДД"], ["Новая выплата или льгота"]], "1219137-8": [["Люди с инвалидностью", "Семьи с детьми"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новая выплата или льгота"]], "1235029-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "731276-8": [["Работники"], ["Образование"], ["Новые права"]], "1219255-8": [["Семьи с детьми"], ["Образование"], ["Новая выплата или льгота"]], "1116745-8": [["Предприниматели и самозанятые", "Заемщики и должники"], ["Финансы и банки"], ["Новые права"]], "732180-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые права"]], "1205311-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "571170-8": [["Избиратели"], ["Выборы"], ["Новый запрет или штраф"]], "1087365-8": [["Инвесторы"], ["Финансы и банки"], ["Новые обязанности или документы"]], "1173283-8": [["Студенты и молодежь", "Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "1188246-8": [["Работники", "Предприниматели и самозанятые"], ["Работа и зарплата", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1155209-8": [["Предприниматели и самозанятые"], ["Финансы и банки", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1134416-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1184861-8": [["Владельцы жилья и арендаторы"], ["Штрафы и уголовная ответственность"], ["Смягчение наказания"]], "941255-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность"], ["Смягчение наказания"]], "1185523-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность", "Здравоохранение"], ["Новые права"]], "976700-8": [["Органы власти и госкомпании"], ["Штрафы и уголовная ответственность", "Госуправление и местная власть"], ["Новый запрет или штраф"]], "718538-8": [["Все граждане"], ["Штрафы и уголовная ответственность", "Интернет и связь"], ["Новый запрет или штраф"]], "835835-8": [["Семьи с детьми"], ["Нотариат и юридическая помощь"], ["Новые права"]], "875232-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1159193-8": [["Все граждане"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1243437-8": [["Автомобилисты"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1234040-8": [["Семьи с детьми", "Заемщики и должники"], ["Финансы и банки", "Жилье и ЖКХ"], ["Новые права"]], "1106697-8": [["Работники"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1135826-8": [["Работники"], ["Работа и зарплата"], ["Новые права"]], "788780-8": [["Фермеры и аграрии"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "1185897-8": [["Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "1082329-8": [["Работники"], ["Работа и зарплата"], ["Новые права"]], "1101102-8": [["Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "950309-8": [["Работники", "Предприниматели и самозанятые"], ["Транспорт и ПДД"], ["Новый запрет или штраф"]], "1120812-8": [["Пассажиры"], ["Транспорт и ПДД"], ["Новые права"]], "1283945-8": [["Садоводы"], ["Земля и сельское хозяйство"], ["Новые права"]], "1141606-8": [["Работники"], ["Работа и зарплата", "Здравоохранение"], ["Новые права"]], "1028160-8": [["Семьи с детьми"], ["Образование"], ["Изменение порядка и процедур"]], "1166815-8": [["Фермеры и аграрии"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "1349624-8": [["Органы власти и госкомпании"], ["Международные отношения"], ["Международный договор"]], "5131-9": [["Заемщики и должники"], ["Суды и правосудие"], ["Международный договор"]], "1047794-8": [["Клиенты банков", "Владельцы жилья и арендаторы"], ["Финансы и банки", "Жилье и ЖКХ"], ["Новые права"]], "1272209-8": [["Владельцы жилья и арендаторы"], ["Налоги"], ["Изменение порядка и процедур"]], "1257954-8": [["Фермеры и аграрии"], ["Земля и сельское хозяйство", "Интернет и связь"], ["Изменение порядка и процедур"]], "1265989-8": [["Предприниматели и самозанятые"], ["Земля и сельское хозяйство", "Бизнес и инвестиции"], ["Новая выплата или льгота"]], "1275935-8": [["Органы власти и госкомпании"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1272483-8": [["Предприниматели и самозанятые", "Все граждане"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1279471-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1205301-8": [["Автомобилисты", "Предприниматели и самозанятые"], ["Транспорт и ПДД", "Интернет и связь"], ["Новые обязанности или документы"]], "1238120-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Жилье и ЖКХ"], ["Новые полномочия госорганов"]], "1185112-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Здравоохранение"], ["Изменение порядка и процедур"]], "1099170-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новая выплата или льгота"]], "1085672-8": [["Все граждане"], ["Жилье и ЖКХ", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1107747-8": [["Семьи с детьми", "Студенты и молодежь"], ["Здравоохранение", "Образование"], ["Новый запрет или штраф"]], "807966-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "638047-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "949201-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "1081693-8": [["Пациенты"], ["Здравоохранение"], ["Новый запрет или штраф"]], "1077389-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "1121001-8": [["Избиратели"], ["Выборы", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1202388-8": [["Все граждане"], ["Интернет и связь", "Госуправление и местная власть"], ["Новые права"]], "1272874-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "949035-8": [["Подозреваемые и осужденные", "Владельцы жилья и арендаторы"], ["Штрафы и уголовная ответственность", "Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "1088715-8": [["Автомобилисты"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1091179-8": [["Иностранные граждане", "Работники"], ["Миграция", "Работа и зарплата"], ["Новые обязанности или документы"]], "1092748-8": [["Иностранные граждане"], ["Миграция"], ["Новый запрет или штраф"]], "795722-8": [["Иностранные граждане", "Военнослужащие и участники СВО"], ["Миграция"], ["Новые права"]], "996974-8": [["Иностранные граждане", "Семьи с детьми"], ["Миграция"], ["Новый запрет или штраф"]], "515004-8": [["Иностранные граждане"], ["Миграция"], ["Новые права"]], "1170178-8": [["Заемщики и должники", "Предприниматели и самозанятые"], ["Финансы и банки", "Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "1170220-8": [["Подозреваемые и осужденные", "Заемщики и должники"], ["Финансы и банки", "Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "17969-9": [["Подозреваемые и осужденные", "Органы власти и госкомпании"], ["Суды и правосудие"], ["Международный договор"]], "17978-9": [["Все граждане"], ["Суды и правосудие"], ["Международный договор"]], "17972-9": [["Подозреваемые и осужденные"], ["Суды и правосудие"], ["Международный договор"]], "17983-9": [["Подозреваемые и осужденные"], ["Суды и правосудие"], ["Международный договор"]], "1306034-8": [["Все граждане", "Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "Пост. 14664-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Назначение на должность"]], "Пост. 14596-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Назначение на должность"]], "Пост. 14329-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Назначение на должность"]], "Пост. 14577-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Бюджет"], ["Назначение на должность"]], "Пост. 14590-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Транспорт и ПДД"], ["Назначение на должность"]], "Пост. 16574-9": [["Банки и финансовые организации", "Органы власти и госкомпании"], ["Финансы и банки"], ["Обращение или поручение"]], "Пост. 28821-9": [["Органы власти и госкомпании"], ["Международные отношения"], ["Обращение или поручение"]], "1240323-8": [["Органы власти и госкомпании"], ["Штрафы и уголовная ответственность", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1155849-8": [["Банки и финансовые организации"], ["Штрафы и уголовная ответственность", "Финансы и банки"], ["Новый запрет или штраф"]], "1285685-8": [["Предприниматели и самозанятые", "Участники судебных дел"], ["Суды и правосудие", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1285676-8": [["Предприниматели и самозанятые", "Участники судебных дел"], ["Суды и правосудие", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1244384-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1523-9": [["Владельцы жилья и арендаторы"], ["Налоги", "Жилье и ЖКХ"], ["Рост или снижение платежей"]], "30162-9": [["Все граждане"], ["Международные отношения", "Суды и правосудие"], ["Международный договор"]], "1069534-8": [["Предприниматели и самозанятые", "Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1052814-8": [["Военнослужащие и участники СВО", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ", "Безопасность и оборона"], ["Изменение порядка и процедур"]], "789089-8": [["Владельцы жилья и арендаторы"], ["Земля и сельское хозяйство", "Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "1128097-8": [["Органы власти и госкомпании"], ["Суды и правосудие", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1291625-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "665-9": [["Все граждане"], ["Штрафы и уголовная ответственность", "Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "8103-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Здравоохранение"], ["Новые обязанности или документы"]], "1342002-8": [["Заемщики и должники", "Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "460-9": [["Подозреваемые и осужденные"], ["Суды и правосудие", "Безопасность и оборона"], ["Новые полномочия госорганов"]], "1336581-8": [["Органы власти и госкомпании"], ["Бюджет"], ["Изменение порядка и процедур"]], "1346902-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Безопасность и оборона", "Налоги"], ["Новые обязанности или документы"]], "1324174-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Транспорт и ПДД", "Бизнес и инвестиции"], ["Новые полномочия госорганов", "Новые обязанности или документы"]], "12840-9": [["Работники", "Органы власти и госкомпании"], ["Работа и зарплата", "Госуправление и местная власть"], ["Новые полномочия госорганов"]], "12837-9": [["Пациенты"], ["Здравоохранение"], ["Изменение порядка и процедур"]], "1342000-8": [["Предприниматели и самозанятые"], ["Природа и экология", "Бизнес и инвестиции"], ["Новые обязанности или документы"]], "1324597-8": [["Фермеры и аграрии", "Сельские жители"], ["Земля и сельское хозяйство"], ["Новые права"]], "1341065-8": [["Фермеры и аграрии", "Предприниматели и самозанятые"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "32167-9": [["Органы власти и госкомпании", "Предприниматели и самозанятые"], ["Бизнес и инвестиции", "Госуправление и местная власть"], ["Изменение порядка и процедур", "Новые полномочия госорганов"]], "1348416-8": [["Все граждане"], ["Госуправление и местная власть", "Работа и зарплата", "Пособия и выплаты"], ["Изменение порядка и процедур"]], "6477-9": [["Пенсионеры", "Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Изменение порядка и процедур"]], "6478-9": [["Работники", "Предприниматели и самозанятые"], ["Здравоохранение", "Работа и зарплата"], ["Изменение порядка и процедур", "Новые полномочия госорганов"]], "6473-9": [["Военнослужащие и участники СВО", "Пенсионеры"], ["Пособия и выплаты", "Безопасность и оборона"], ["Новые права"]], "8108-9": [["Военнослужащие и участники СВО"], ["Безопасность и оборона"], ["Новые права"]], "8090-9": [["Работники", "Органы власти и госкомпании"], ["Работа и зарплата", "Здравоохранение"], ["Новые обязанности или документы"]], "6476-9": [["Семьи с детьми", "Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Новые обязанности или документы"]], "1280069-8": [["Органы власти и госкомпании", "Предприниматели и самозанятые"], ["Культура и спорт", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1346901-8": [["Органы власти и госкомпании"], ["Наука и космос"], ["Изменение порядка и процедур"]], "652070-8": [["Малоимущие", "Семьи с детьми"], ["Нотариат и юридическая помощь", "Госуправление и местная власть"], ["Новые полномочия госорганов"]], "1005070-8": [["Семьи с детьми", "Люди с инвалидностью"], ["Нотариат и юридическая помощь"], ["Новые полномочия госорганов"]], "957350-8": [["Пассажиры", "Предприниматели и самозанятые"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1252052-8": [["Семьи с детьми", "Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1221805-8": [["Все граждане"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1272779-8": [["Владельцы животных"], ["Штрафы и уголовная ответственность", "Животные"], ["Новый запрет или штраф"]], "1261472-8": [["Подозреваемые и осужденные"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "980875-8": [["Иностранные граждане", "Избиратели"], ["Выборы", "Штрафы и уголовная ответственность", "Миграция"], ["Новый запрет или штраф"]], "856255-8": [["Владельцы жилья и арендаторы", "Иностранные граждане"], ["Штрафы и уголовная ответственность", "Миграция", "Жилье и ЖКХ"], ["Новый запрет или штраф"]], "879295-8": [["Иностранные граждане"], ["Миграция", "Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "1180161-8": [["Иностранные граждане"], ["Миграция", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "641658-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "1016359-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "1034862-8": [["Избиратели"], ["Выборы"], ["Новый запрет или штраф"]], "993193-8": [["Избиратели"], ["Выборы", "Интернет и связь"], ["Новые обязанности или документы"]], "1173417-8": [["Работники"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1168833-8": [["Работники", "Семьи с детьми"], ["Образование", "Здравоохранение"], ["Новые права"]], "1172396-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть", "Безопасность и оборона"], ["Новые полномочия госорганов"]], "1107236-8": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Новый запрет или штраф"]], "1128972-8": [["Заемщики и должники"], ["Суды и правосудие", "Финансы и банки"], ["Изменение порядка и процедур", "Новые права"]], "1040369-8": [["Органы власти и госкомпании", "Инвесторы"], ["Бизнес и инвестиции", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1238726-8": [["Клиенты банков", "Банки и финансовые организации"], ["Финансы и банки"], ["Изменение порядка и процедур"]], "1173416-8": [["Владельцы жилья и арендаторы", "Банки и финансовые организации"], ["Жилье и ЖКХ", "Финансы и банки"], ["Новые права", "Изменение порядка и процедур"]], "581104-8": [["Заемщики и должники", "Банки и финансовые организации"], ["Финансы и банки"], ["Новый запрет или штраф"]], "969711-8": [["Военнослужащие и участники СВО", "Семьи с детьми"], ["Жилье и ЖКХ"], ["Новые права"]], "1272473-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "1271176-8": [["Заемщики и должники", "Предприниматели и самозанятые"], ["Бизнес и инвестиции", "Суды и правосудие"], ["Изменение порядка и процедур"]], "1013677-8": [["Пенсионеры", "Люди с инвалидностью"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1050712-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1291541-8": [["Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1215364-8": [["Пострадавшие от терактов и ЧС"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1234743-8": [["Работники", "Предприниматели и самозанятые"], ["Работа и зарплата"], ["Новые обязанности или документы"]], "1235026-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "875729-8": [["Малоимущие"], ["Нотариат и юридическая помощь", "Жилье и ЖКХ"], ["Новые права"]], "548043-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "884609-8": [["Малоимущие", "Студенты и молодежь", "Семьи с детьми"], ["Пособия и выплаты", "Образование"], ["Новые права"]], "1283105-8": [["Семьи с детьми"], ["Пособия и выплаты", "Жилье и ЖКХ"], ["Новые права"]], "1079883-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новые права"]], "818602-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "960784-8": [["Семьи с детьми", "Малоимущие"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1071890-8": [["Пациенты"], ["Здравоохранение", "Наука и космос"], ["Изменение порядка и процедур"]], "1188714-8": [["Пациенты"], ["Здравоохранение"], ["Рост или снижение платежей"]], "1251624-8": [["Пенсионеры", "Малоимущие"], ["Здравоохранение"], ["Новая выплата или льгота"]], "1245142-8": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции"], ["Новые права"]], "1221581-8": [["Автомобилисты"], ["Транспорт и ПДД"], ["Рост или снижение платежей"]], "1211219-8": [["Автомобилисты"], ["Транспорт и ПДД"], ["Рост или снижение платежей"]], "1165791-8": [["Пассажиры"], ["Транспорт и ПДД"], ["Рост или снижение платежей"]], "978982-8": [["Органы власти и госкомпании"], ["Культура и спорт"], ["Изменение порядка и процедур"]], "1156949-8": [["Все граждане"], ["Природа и экология"], ["Новый запрет или штраф"]], "1035023-8": [["Все граждане"], ["Интернет и связь", "Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "705555-8": [["Иностранные граждане", "Подозреваемые и осужденные"], ["Миграция"], ["Новый запрет или штраф"]], "685603-8": [["Иностранные граждане"], ["Миграция"], ["Изменение порядка и процедур"]], "966300-8": [["Иностранные граждане"], ["Миграция"], ["Новые обязанности или документы"]], "1012282-8": [["Иностранные граждане", "Работники"], ["Миграция", "Работа и зарплата"], ["Изменение порядка и процедур"]], "944410-8": [["Иностранные граждане"], ["Миграция"], ["Новый запрет или штраф"]], "486510-8": [["Иностранные граждане", "Работники"], ["Миграция", "Работа и зарплата"], ["Изменение порядка и процедур"]], "1101893-8": [["Предприниматели и самозанятые"], ["Интернет и связь", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "584955-8": [["Все граждане"], ["Культура и спорт"], ["Новый запрет или штраф"]], "1342678-8": [["Предприниматели и самозанятые"], ["Налоги", "Культура и спорт"], ["Рост или снижение платежей"]], "818891-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "884922-8": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "1342664-8": [["Автомобилисты", "Предприниматели и самозанятые"], ["Транспорт и ПДД"], ["Изменение порядка и процедур"]], "59-9": [["Органы власти и госкомпании"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "54-9": [["Органы власти и госкомпании"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "55-9": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1261475-8": [["Предприниматели и самозанятые", "Все граждане"], ["Интернет и связь", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "471-9": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Безопасность и оборона"], ["Новые обязанности или документы", "Изменение порядка и процедур"]], "1327122-8": [["Органы власти и госкомпании"], ["Транспорт и ПДД", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "64-9": [["Работники"], ["Работа и зарплата", "Суды и правосудие", "Бюджет"], ["Новая выплата или льгота"]], "70-9": [["Органы власти и госкомпании"], ["Бюджет", "Суды и правосудие"], ["Изменение порядка и процедур"]], "1261454-8": [["Заемщики и должники"], ["Бизнес и инвестиции", "Суды и правосудие"], ["Изменение порядка и процедур"]], "Пост. 37520-9": [["Депутаты Госдумы"], ["Госуправление и местная власть"], ["Назначение на должность"]], "Пост. 37528-9": [["Депутаты Госдумы"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "Пост. 37542-9": [["Депутаты Госдумы"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "Пост. 37554-9": [["Депутаты Госдумы"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1215337-8": [["Банки и финансовые организации", "Органы власти и госкомпании"], ["Финансы и банки", "Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "1184879-8": [["Владельцы жилья и арендаторы", "Предприниматели и самозанятые"], ["Налоги", "Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "475-9": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Безопасность и оборона", "Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "680-9": [["Предприниматели и самозанятые", "Работники"], ["Налоги", "Штрафы и уголовная ответственность"], ["Изменение порядка и процедур", "Новые полномочия госорганов"]], "33897-9": [["Предприниматели и самозанятые", "Органы власти и госкомпании"], ["Бизнес и инвестиции", "Налоги"], ["Новые полномочия госорганов"]], "36184-9": [["Военнослужащие и участники СВО", "Заемщики и должники"], ["Финансы и банки"], ["Новые права"]], "952998-8": [["Владельцы жилья и арендаторы", "Садоводы"], ["Жилье и ЖКХ", "Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "934923-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "515804-8": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции", "Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1264907-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1283118-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "19046-9": [["Предприниматели и самозанятые", "Инвесторы"], ["Бизнес и инвестиции", "Финансы и банки"], ["Изменение порядка и процедур"]], "1324180-8": [["Органы власти и госкомпании"], ["Земля и сельское хозяйство", "Безопасность и оборона"], ["Изменение порядка и процедур"]], "1203157-8": [["Фермеры и аграрии"], ["Природа и экология", "Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "5261-9": [["Предприниматели и самозанятые", "Заемщики и должники"], ["Бизнес и инвестиции", "Суды и правосудие"], ["Изменение порядка и процедур"]], "1239235-8": [["Инвесторы", "Органы власти и госкомпании"], ["Транспорт и ПДД", "Бизнес и инвестиции"], ["Новые полномочия госорганов"]], "1264909-8": [["Подозреваемые и осужденные", "Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1327108-8": [["Заемщики и должники", "Органы власти и госкомпании"], ["Штрафы и уголовная ответственность", "Суды и правосудие"], ["Новые полномочия госорганов"]], "12326-9": [["Предприниматели и самозанятые"], ["Бизнес и инвестиции", "Бюджет"], ["Рост или снижение платежей"]], "684882-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность", "Бизнес и инвестиции"], ["Новый запрет или штраф"]], "799285-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность", "Алкоголь, табак и азартные игры"], ["Новый запрет или штраф"]], "899967-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1167793-8": [["Все граждане", "Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Новые права"]], "28928-9": [["Работники", "Банки и финансовые организации"], ["Финансы и банки"], ["Изменение порядка и процедур", "Новые права"]], "1087178-8": [["Семьи с детьми"], ["Образование"], ["Новые обязанности или документы"]], "1244361-8": [["Семьи с детьми"], ["Образование"], ["Новые обязанности или документы"]], "1263591-8": [["Нотариусы и адвокаты", "Все граждане"], ["Нотариат и юридическая помощь"], ["Изменение порядка и процедур"]], "822883-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "850929-8": [["Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "679381-8": [["Предприниматели и самозанятые", "Участники судебных дел"], ["Суды и правосудие", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1298975-8": [["Участники судебных дел", "Нотариусы и адвокаты"], ["Суды и правосудие", "Нотариат и юридическая помощь"], ["Изменение порядка и процедур"]], "1289313-8": [["Нотариусы и адвокаты", "Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "1109616-8": [["Депутаты Госдумы", "Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1260346-8": [["Депутаты Госдумы", "Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Новый запрет или штраф"]], "395557-8": [["Военнослужащие и участники СВО"], ["Госуправление и местная власть"], ["Новые права"]], "1150525-8": [["Избиратели"], ["Выборы"], ["Изменение порядка и процедур"]], "1145511-8": [["Все граждане"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "1080538-8": [["Предприниматели и самозанятые"], ["Штрафы и уголовная ответственность", "Бизнес и инвестиции"], ["Изменение порядка и процедур"]], "1261466-8": [["Владельцы жилья и арендаторы", "Автомобилисты"], ["Транспорт и ПДД", "Штрафы и уголовная ответственность"], ["Смягчение наказания"]], "1066913-8": [["Подозреваемые и осужденные"], ["Штрафы и уголовная ответственность", "Суды и правосудие"], ["Смягчение наказания"]], "1057571-8": [["Подозреваемые и осужденные", "Семьи с детьми"], ["Штрафы и уголовная ответственность"], ["Изменение порядка и процедур"]], "1237278-8": [["Работники"], ["Нотариат и юридическая помощь", "Образование"], ["Новые права"]], "1089575-8": [["Студенты и молодежь", "Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры", "Работа и зарплата"], ["Новый запрет или штраф"]], "1106401-8": [["Предприниматели и самозанятые"], ["Алкоголь, табак и азартные игры"], ["Новые полномочия госорганов"]], "983368-8": [["Иностранные граждане"], ["Миграция"], ["Новый запрет или штраф"]], "1102122-8": [["Иностранные граждане", "Предприниматели и самозанятые"], ["Миграция", "Работа и зарплата"], ["Новый запрет или штраф"]], "502425-8": [["Иностранные граждане"], ["Миграция", "Международные отношения"], ["Изменение порядка и процедур"]], "657651-8": [["Иностранные граждане"], ["Миграция"], ["Новые права"]], "1177841-8": [["Пациенты"], ["Здравоохранение"], ["Новый запрет или штраф"]], "846497-8": [["Работники", "Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "1159202-8": [["Работники", "Пациенты"], ["Здравоохранение"], ["Новые обязанности или документы"]], "1108497-8": [["Работники"], ["Работа и зарплата"], ["Рост или снижение платежей"]], "1108427-8": [["Работники", "Клиенты банков"], ["Работа и зарплата", "Финансы и банки"], ["Новые права"]], "1192581-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1187499-8": [["Семьи с детьми", "Работники"], ["Работа и зарплата"], ["Новые права"]], "1071824-8": [["Семьи с детьми", "Пенсионеры"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1229032-8": [["Люди с инвалидностью", "Автомобилисты"], ["Транспорт и ПДД"], ["Новые права"]], "1236136-8": [["Малоимущие", "Заемщики и должники"], ["Пособия и выплаты"], ["Изменение порядка и процедур"]], "886069-8": [["Владельцы оружия", "Студенты и молодежь"], ["Оружие"], ["Новый запрет или штраф"]], "1159259-8": [["Заемщики и должники"], ["Пособия и выплаты"], ["Новые права"]], "1127744-8": [["Заемщики и должники", "Участники судебных дел"], ["Суды и правосудие"], ["Изменение порядка и процедур"]], "557706-8": [["Все граждане"], ["Штрафы и уголовная ответственность"], ["Новый запрет или штраф"]], "1046888-8": [["Пенсионеры", "Органы власти и госкомпании"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новая выплата или льгота"]], "1284404-8": [["Иностранные граждане", "Работники"], ["Безопасность и оборона", "Миграция"], ["Новый запрет или штраф"]], "831051-8": [["Органы власти и госкомпании"], ["Жилье и ЖКХ", "Безопасность и оборона"], ["Новая выплата или льгота"]], "1174181-8": [["Все граждане", "Предприниматели и самозанятые"], ["Цены и торговля"], ["Новые права"]], "1232540-8": [["Все граждане", "Предприниматели и самозанятые"], ["Цены и торговля"], ["Новые полномочия госорганов"]], "1187519-8": [["Все граждане", "Предприниматели и самозанятые"], ["Цены и торговля"], ["Новый запрет или штраф"]], "1061600-8": [["Все граждане", "Предприниматели и самозанятые", "Фермеры и аграрии"], ["Цены и торговля"], ["Новый запрет или штраф"]], "619719-8": [["Органы власти и госкомпании"], ["Культура и спорт"], ["Изменение порядка и процедур"]], "622588-8": [["Органы власти и госкомпании"], ["Культура и спорт"], ["Изменение порядка и процедур"]], "1173329-8": [["Предприниматели и самозанятые"], ["Культура и спорт"], ["Новый запрет или штраф"]], "1288688-8": [["Пассажиры", "Сельские жители"], ["Транспорт и ПДД"], ["Изменение порядка и процедур", "Рост или снижение платежей"]], "1207549-8": [["Пассажиры", "Предприниматели и самозанятые"], ["Транспорт и ПДД"], ["Изменение порядка и процедур"]], "1084604-8": [["Автомобилисты", "Владельцы жилья и арендаторы"], ["Транспорт и ПДД"], ["Новые права"]], "1139727-8": [["Владельцы жилья и арендаторы", "Органы власти и госкомпании"], ["Жилье и ЖКХ"], ["Новые полномочия госорганов"]], "1056857-8": [["Фермеры и аграрии"], ["Земля и сельское хозяйство"], ["Изменение порядка и процедур"]], "840513-8": [["Семьи с детьми", "Военнослужащие и участники СВО", "Студенты и молодежь"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новая выплата или льгота"]], "1176979-8": [["Семьи с детьми"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Новые обязанности или документы"]], "1257270-8": [["Студенты и молодежь", "Малоимущие"], ["Жилье и ЖКХ", "Пособия и выплаты"], ["Рост или снижение платежей"]], "914897-8": [["Военнослужащие и участники СВО"], ["Пособия и выплаты"], ["Новые права"]], "1283992-8": [["Семьи с детьми"], ["Пособия и выплаты"], ["Рост или снижение платежей"]], "1302582-8": [["Семьи с детьми", "Сельские жители"], ["Пособия и выплаты"], ["Новая выплата или льгота"]], "1194396-8": [["Все граждане"], ["Интернет и связь"], ["Изменение порядка и процедур"]], "1138637-8": [["Все граждане"], ["Интернет и связь"], ["Новые права"]], "1268779-8": [["Заемщики и должники", "Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новые обязанности или документы"]], "935125-8": [["Владельцы жилья и арендаторы", "Предприниматели и самозанятые"], ["Интернет и связь", "Жилье и ЖКХ"], ["Изменение порядка и процедур"]], "967896-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Новый запрет или штраф"]], "1315893-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "1335443-8": [["Владельцы жилья и арендаторы"], ["Жилье и ЖКХ"], ["Рост или снижение платежей"]], "916097-8": [["Люди с инвалидностью", "Семьи с детьми"], ["Образование"], ["Изменение порядка и процедур"]], "1054110-8": [["Иностранные граждане", "Семьи с детьми"], ["Образование", "Миграция"], ["Новые права"]], "1112247-8": [["Работники"], ["Работа и зарплата", "Образование"], ["Рост или снижение платежей"]], "1117947-8": [["Работники"], ["Образование"], ["Новые права"]], "1254535-8": [["Работники"], ["Образование", "Работа и зарплата"], ["Изменение порядка и процедур"]], "1101844-8": [["Семьи с детьми"], ["Пособия и выплаты", "Образование"], ["Новая выплата или льгота"]], "1271350-8": [["Студенты и молодежь", "Военнослужащие и участники СВО"], ["Образование"], ["Изменение порядка и процедур"]], "232894-8": [["Все граждане"], ["Природа и экология", "Культура и спорт"], ["Изменение порядка и процедур"]], "557966-8": [["Коренные малочисленные народы"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "Пост. 41889-9": [["Органы власти и госкомпании", "Банки и финансовые организации"], ["Финансы и банки"], ["Назначение на должность"]], "Пост. 43426-9": [["Органы власти и госкомпании"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]], "Пост. 42273-9": [["Депутаты Госдумы"], ["Госуправление и местная власть"], ["Изменение порядка и процедур"]]};
/* 15.11.2026: законопроекты с временными метками (pipeline/merge/auto_ztag.py) — бот уточняет метки и убирает номер */
const ZAUTO: string[] = [];
let ZS: Record<string, string[]> = { w: [], t: [], c: [] };
if (URLF && QS) { const n: Record<string, string[]> = { w: [], t: [], c: [] }; ZG.forEach(([k, , vs]) => { n[k] = QS.getAll(k).filter((v, i, a) => vs.includes(v) && a.indexOf(v) === i); }); ZS = n; }
function useZS() { const [, u] = useState(0); useEffect(() => { const f = () => u((x: number) => x + 1); ZL.add(f); return () => { ZL.delete(f); }; }, []); return ZS; }
const setZS = (n: Record<string, string[]>) => { ZS = n; ZL.forEach((f) => f()); };
let FAV_STORE: 'ls' | 'mem' = 'mem';
let FAVS: Set<string> = (() => { try { const raw = localStorage.getItem(FAV_KEY); if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) { FAV_STORE = 'ls'; return new Set(a.filter((x: any) => typeof x === 'string')); } } localStorage.setItem(FAV_KEY, '[]'); FAV_STORE = 'ls'; return new Set(); } catch { FAV_STORE = 'mem'; return new Set(); } })();
function useFavs() { const [, u] = useState(0); useEffect(() => { const f = () => u((x: number) => x + 1); FL.add(f); return () => { FL.delete(f); }; }, []); return FAVS; }
function persistFavs() { try { localStorage.setItem(FAV_KEY, JSON.stringify([...FAVS])); FAV_STORE = 'ls'; } catch { FAV_STORE = 'mem'; } FL.forEach((f) => f()); }
function togFav(b: string) { if (!b) return; if (FAVS.has(b)) FAVS.delete(b); else FAVS.add(b); FAVS = new Set(FAVS); persistFavs(); }
let FAV_ONLY = false;
let onFavNav: ((on: boolean) => void) | null = null;
function setFavOnly(v: boolean) { FAV_ONLY = v; FL.forEach((f) => f()); try { onFavNav?.(v); } catch {} }
function FavStar({ bill, big }: { bill: string; big?: boolean }) {
  if (NOFAV) return null;
  useFavs();
  if (!bill) return null;
  const on = FAVS.has(bill);
  const s = big ? 18 : 15;
  return (
    <button type="button" data-fav-store={FAV_STORE} aria-label={on ? 'Убрать из сохраненных' : 'Сохранить'} aria-pressed={on}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); togFav(bill); }}
      onMouseDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: big ? 32 : 26, height: big ? 32 : 26, padding: 0, margin: 0, border: 'none', background: 'transparent', cursor: 'pointer', flex: 'none', lineHeight: 0, verticalAlign: 'middle', pointerEvents: 'auto', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent', position: 'relative', zIndex: 2 }}>
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden fill={on ? STAR_Y : 'none'} stroke={STAR_Y} strokeWidth="2" strokeLinejoin="round"><path d="M12 3.2l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.3 6.1 21.38l1.13-6.58L2.45 10.14l6.6-.96L12 3.2z" /></svg>
    </button>
  );
}
function FavBtn() {
  if (NOFAV) return null;
  useFavs();
  const t = useGrokTheme();
  const n = FAVS.size;
  const on = FAV_ONLY;
  return (
    <button type="button" data-fav-btn="1" aria-pressed={on} onClick={() => setFavOnly(!FAV_ONLY)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, minHeight: 38, padding: '0 12px', borderRadius: 10, border: `1px solid ${on ? STAR_Y : t.border.default}`, background: on ? (DK ? 'rgba(245,196,0,0.18)' : 'rgba(245,196,0,0.14)') : t.bg.base, color: t.text.primary, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill={STAR_Y} stroke={STAR_Y} strokeWidth="1.5" strokeLinejoin="round"><path d="M12 3.2l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.3 6.1 21.38l1.13-6.58L2.45 10.14l6.6-.96L12 3.2z" /></svg>
      Сохраненные{n ? <span style={{ background: STAR_Y, color: '#1a1a1a', borderRadius: 9999, fontSize: 11, padding: '0 6px', lineHeight: '18px', fontWeight: 700 }}>{n}</span> : null}
    </button>
  );
}
const zN = () => ZS.w.length + ZS.t.length + ZS.c.length;
const zOk = (id: string) => { if (!zN()) return true; const g = ZTAG[id]; if (!g) return false; return (['w', 't', 'c'] as const).every((k, i) => !ZS[k].length || ZS[k].some((v) => g[i].includes(v))); };
let zClrQ: () => void = () => {}; const zTog = (k: string, v: string) => { if (!ZS[k].includes(v)) zClrQ(); setZS({ ...ZS, [k]: ZS[k].includes(v) ? ZS[k].filter((z) => z !== v) : [...ZS[k], v] }); };
/* 12.11.2026 (пункт 11): поиск по всем органам и «Сути», счетчики меток.
   Строка поиска делится на слова; карточка находится, если в ее тексте есть все слова (регистр и ё/е не важны).
   Законопроект: номер, короткое и официальное название, «Суть» и «Кого коснётся» (PLAIN, BP, INFO — только официальные пояснения);
   постановление: номер и название; документы органов: номер, вид, название, «Суть», описание, «Кого коснётся»; Правительство: вопросы повестки и решения. */
let CQ = ''; // нормализованная строка поиска календаря, ее ставит CalendarApp при каждой отрисовке
 // метки постановления Госдумы в ZTAG: ключ «Пост. номер» (номера постановлений и законопроектов могут совпадать)
function bSut(bn: string): string { const pl = plainBill(bn); const bp = BP[bn] || {}; const inf = INFO[bn] || {}; return [...(pl.sut || []), pl.who || '', ...(bp.sut || []), bp.who || '', ...(inf.sut || [])].join(' '); }
const bTxt = (x: any) => [x[0], agShort(x[0], x[1]), x[1], x[4] || '', bSut(x[0])].join(' ');
const rTxt = (g: any) => [g.n, g.t, SHORT[g.ids[g.ids.length - 1]] || ''].join(' ');
const oTxt = (x: any) => [x.t, x.st, x.no, x.full, x.sut, x.x, x.who, x.kind, x.k, x.stt, CON[x.o] || ''].filter((z) => typeof z === 'string').join(' ');
/* выбранные метки групп, кроме skip, выполняются (внутри группы — «или», между группами — «и») */
const zOkG = (g: [string[], string[], string[]] | undefined, skip?: string) => (['w', 't', 'c'] as const).every((k, i) => k === skip || !ZS[k].length || (!!g && ZS[k].some((v) => g[i].includes(v))));
/* Строки списка дня Госдумы во всем календаре (как их показывает Calendar: законопроекты дня и постановления, дни не позже «сегодня + 2 рабочих»),
   с учетом фильтра органов и строки поиска. По ним считаются «Найдено» и счетчики меток. */
/* 12.11.2026: метки для документов и событий других органов (СФ, Правительство, министерства, ЦБ) — по словам в их официальном
   названии и описании; у законопроектов Госдумы метки по-прежнему ставятся вручную (ZTAG). Группы: 0 «Для кого», 1 «Тема», 2 «Что меняется». */
const AUTOZ: [number, string, RegExp][] = [
  [0, 'Семьи с детьми', /семь[яиейю]|дет(и|ей|ям|ск)|материнск|многодетн|ребен/], [0, 'Пенсионеры', /пенси|пожил/], [0, 'Военнослужащие и участники СВО', /военнослужащ|СВО|ветеран|мобилиз|Вооруженн/],
  [0, 'Студенты и молодежь', /студент|молод[её]ж|школьн|обучающ/], [0, 'Работники', /работник|трудов|занятост|работодател/], [0, 'Предприниматели и самозанятые', /предприниматель|самозанят|бизнес|МСП|малого и среднего/],
  [0, 'Автомобилисты', /автомоб|водител|ОСАГО|дорожн/], [0, 'Владельцы жилья и арендаторы', /жиль|жилищ|ЖКХ|ипотек|квартир|многоквартирн/], [0, 'Люди с инвалидностью', /инвалид/],
  [0, 'Сельские жители', /сельск|село|деревн/], [0, 'Избиратели', /выбор|избират|голосовани(е|я) граждан/], [0, 'Иностранные граждане', /иностран|мигрант|мигра/], [0, 'Пациенты', /пациент|медицин|лекарств|здравоохран|больниц/],
  [0, 'Пассажиры', /пассажир|авиа|железнодорож/], [0, 'Малоимущие', /малоимущ|нуждающ|социальн(ой|ая) поддержк/], [0, 'Пострадавшие от терактов и ЧС', /чрезвычайн|террорист|пострадавш|пожар/],
  [0, 'Органы власти и госкомпании', /федеральн(ый|ого|ым) орган|министерств|казначейств|госкорпорац|государственн(ых|ые) компан|органов власти|Правительств|губернатор|регион/],
  [0, 'Фермеры и аграрии', /сельскохозяйств|аграр|фермер|агропромышл|урожа/], [0, 'Заемщики и должники', /заемщик|должник|взыскан|кредит(ов|ы|ная) истори|просроч/], [0, 'Инвесторы', /инвестор|ценн(ых|ые) бумаг|бирж|криптовалют|цифров(ых|ые) валют/],
  [0, 'Клиенты банков', /клиент|вкладчик|потребител(ей|и) финансов|банковск(их|ие) карт/], [0, 'Банки и финансовые организации', /банк|кредитн(ых|ые) организац|финансов(ых|ые) организац|страховщ|микрофинанс|некредитн/],
  [1, 'Налоги', /налог|НДС|НДПИ|пошлин|сбор(ов|а|ы)? /], [1, 'Пособия и выплаты', /пособи|выплат|компенсац|материнск(ого|ий) капитал/], [1, 'Жилье и ЖКХ', /жиль|жилищ|ЖКХ|коммунальн|ипотек|строительств/],
  [1, 'Работа и зарплата', /зарплат|заработн|трудов|занятост|МРОТ|профстандарт|профессиональн(ый|ого) стандарт/], [1, 'Здравоохранение', /здравоохран|медицин|лекарств|пациент|больниц|санитарн/],
  [1, 'Образование', /образован|школ|студент|учебн|университет|ВУЗ|вуз/], [1, 'Транспорт и ПДД', /транспорт|автомоб|дорог|авиа|железнодорож|судоходств|морск/], [1, 'Интернет и связь', /интернет|связи|цифров|информационн|электронн|Госуслуг/],
  [1, 'Штрафы и уголовная ответственность', /штраф|уголовн|административн(ой|ая|ую) ответственн|наказан/], [1, 'Финансы и банки', /банк|финанс|кредит|валют|ценн(ых|ые) бумаг|казначейств|платеж|расчет/],
  [1, 'Миграция', /мигра|иностранн(ых|ые) граждан/], [1, 'Выборы', /выбор(ы|ов)|избиратель|референдум/], [1, 'Земля и сельское хозяйство', /земел|сельскохозяйств|аграр|агропромышл|лесн|Рослесхоз/],
  [1, 'Госуправление и местная власть', /государственн(ого|ой) управлен|местного самоуправлен|орган(ов|ы) власти|министерств|госслужб|полномоч|губернатор|регион/],
  [1, 'Бизнес и инвестиции', /бизнес|предприниматель|инвестиц|инвестор|промышленн|экономик/], [1, 'Алкоголь, табак и азартные игры', /алкогол|табак|никотин|азартн|спирт/], [1, 'Бюджет', /бюджет/],
  [1, 'Безопасность и оборона', /оборон|безопасност|военн|террор/], [1, 'Суды и правосудие', /суд(ов|ы|ебн)|правосуди|прокурат/], [1, 'Международные отношения', /международн|соглашени(е|я) между|ратификац|сотрудничеств(а|о) с|Беларус|СНГ|ЕАЭС/],
  [1, 'Природа и экология', /эколог|природ|отход|климат|лес(а|ов|ной)|водн(ых|ые) объект/], [1, 'Наука и космос', /наук|научн|космос|космическ/], [1, 'Культура и спорт', /культур|спорт|туризм|музе|театр/], [1, 'Животные', /животн|ветеринар/],
  [2, 'Новая выплата или льгота', /льгот|выплат|пособи|компенсац|субсиди/], [2, 'Новый запрет или штраф', /запрет|штраф|ограничени/], [2, 'Рост или снижение платежей', /тариф|ставк|размер(а|ы)? (платы|пошлин)|индексац|повышени(е|я) (налог|пошлин)/],
  [2, 'Новые права', /вправе|право на|получ(ат|ить) возможност|смогут/], [2, 'Новые обязанности или документы', /обязан|требовани|отчетност|порядок представлени|форм(а|ы) (отчет|документ)/],
  [2, 'Изменение порядка и процедур', /порядок|порядка|правил|положени|изменени/], [2, 'Новые полномочия госорганов', /полномоч|наделени/], [2, 'Международный договор', /ратификац|соглашени(е|я) между|международн(ого|ый) договор/],
  [2, 'Утверждение бюджета или отчета', /утвержд(ени|ен).{0,30}(бюджет|отчет)|исполнени(е|и) бюджет/], [2, 'Назначение на должность', /назначени|кандидатур|освобождени(е|и) от должност/], [2, 'Обращение или поручение', /поручени|обращени|рекомендаци/],
];
const AUTOZC = new Map<string, [string[], string[], string[]]>();
function autoTags(txt: string): [string[], string[], string[]] { const c = AUTOZC.get(txt); if (c) return c; const g: [string[], string[], string[]] = [[], [], []]; for (const [i, v, re] of AUTOZ) if (re.test(txt) && !g[i].includes(v)) g[i].push(v); if (!g[0].length) g[0].push('Все граждане'); AUTOZC.set(txt, g); return g; }
const otg = (x: any) => autoTags(oTxt(x)); const gtg = (x: any) => autoTags(gaTxt(x));
function zRows(): { k: string; g: [string[], string[], string[]] | undefined }[] {
  const now = new Date(); const lim = new Date(now.getFullYear(), now.getMonth(), now.getDate()); let n = 0; while (n < 2) { lim.setDate(lim.getDate() + 1); if (lim.getDay() % 6 !== 0) n++; }
  const out: { k: string; g: [string[], string[], string[]] | undefined }[] = [];
  for (const x of ORG) if (orgPub(x) && cof(x.o) && pd(x.d) <= lim && qHit(oTxt(x), CQ)) out.push({ k: 'o:' + x.u, g: otg(x) });
  if (cof('gov')) for (const d of Object.keys(GOVA)) if (pd(d) <= lim) for (const x of GOVA[d] || []) if (qHit(gaTxt(x), CQ)) out.push({ k: 'g:' + d + x[0], g: gtg(x) });
  if (cof('gd')) for (const p of CAL.p) { if (pd(p.d) > lim) continue;
    for (const x of p.a || []) if (qHit(bTxt(x), CQ)) out.push({ k: x[0], g: ZTAG[x[0]] });
    for (const g of p.r || []) if (qHit(rTxt(g), CQ)) out.push({ k: zKeyR(g.n), g: ZTAG[zKeyR(g.n)] }); }
  return out;
}
const zLoaded = () => !GDX || GDX.M.months.every((k: string) => GDX.has(k)); // счетчики только по полностью загруженным данным — без ложных нулей
const zCnt = () => zRows().filter((r) => zOkG(r.g)).length;
/* П10 (12.11.2026): max — сколько меток показать в свернутой строке (выбранные в фильтре — первыми), остальные — «+N» */
function ZTags({ k, max }: { k: string; max?: number }) { const t = useGrokTheme(); const g = ZTAG[k]; if (!g) return null; const all = [...g[0], ...g[1], ...g[2]]; const isH = (v: string) => ZS.w.includes(v) || ZS.t.includes(v) || ZS.c.includes(v); const vs = max ? [...all.filter(isH), ...all.filter((v) => !isH(v))] : all; const sh = max ? vs.slice(0, Math.max(max, all.filter(isH).length)) : vs; const more = vs.length - sh.length; return <span data-ztags={k} style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: max ? 2 : 6 }}>{more > 0 && <span data-zmore="1" style={{ order: 99, fontSize: 12, lineHeight: 1.4, padding: '1px 6px', color: t.text.tertiary }}>+{more}</span>}{sh.map((v) => { const hit = ZS.w.includes(v) || ZS.t.includes(v) || ZS.c.includes(v); return <span key={v} style={{ fontSize: 12, lineHeight: 1.4, padding: '1px 8px', borderRadius: 9999, border: `1px solid ${hit ? t.text.accent : t.border.subtle}`, background: hit ? t.fill.accentSubtle : 'transparent', color: hit ? t.text.accent : t.text.tertiary, fontWeight: hit ? 600 : 400 }}>{v}</span>; })}</span>; }
function ZRes({ t }: any) { if (!zN() || !zLoaded()) return null; const n = zCnt(); return <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 14, color: t.text.secondary }}><span>Найдено: <b style={{ color: t.text.primary }}>{n}</b> {n % 10 === 1 && n % 100 !== 11 ? 'карточка' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'карточки' : 'карточек'}</span><button onClick={() => setZS({ w: [], t: [], c: [] })} style={{ border: 'none', background: 'transparent', padding: 0, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, cursor: 'pointer' }}>Сбросить</button></div>; }
const lawRows = () => LKEYS.flatMap((k) => (LAWS.months[k] || []).map((x: any) => ({ g: x.tg as any })));
/* inline — только кнопка «Фильтры» (в верхней строке компьютерной версии); chipsOnly — выбранные метки и «Найдено» под ней */
/* 15.11.2026: laws — те же «Фильтры» на странице «Вступают в силу»: без группы «Органы», счетчики и итог — по законам (LAWS, все месяцы) */
function ZBar({ m, inline, chipsOnly, laws }: { m: boolean; inline?: boolean; chipsOnly?: boolean; laws?: boolean }) {
  const t = useGrokTheme(); useZS(); useCOF(); useGDV(); const [op, setOp] = useState<string | null>(null); const [zall, setZall] = useState<Record<string, boolean>>({}); const pr = useRef<any>(null); const [mh, setMh] = useState<number | null>(null);
  useEscape(!!(op), () => setOp(null)); /* П15: Escape закрывает панель */
  useEffect(() => { if (!op) return; const f = () => { const el = pr.current; if (!el) return; const r = el.getBoundingClientRect(); const z = el.offsetHeight ? r.height / el.offsetHeight : 1; setMh(Math.max(220, m ? (window.innerHeight / z) * 0.85 : (window.innerHeight - r.top) / z - 16)); }; f(); const id = setTimeout(f, 50); window.addEventListener('resize', f); window.addEventListener('scroll', f, true); return () => { clearTimeout(id); window.removeEventListener('resize', f); window.removeEventListener('scroll', f, true); }; }, [op, m]);
  const sel = ZG.flatMap(([k]) => ZS[k].map((v) => [k, v]));
  /* П9 (12.11.2026): органы — первая группа общей панели «Фильтры»; отдельной кнопки «Фильтр все ▾» больше нет */
  const oAll = COF.length === COK.length, oNone = !COF.length; const dk = t.kind === 'dark';
  const oms = useOMS(); const omm = oms.map && !laws; /* на карте органов в панели только органы */
  const n = omm ? (oAll ? 0 : 1) : zN() + (oAll || laws ? 0 : 1);
  /* п. 11: счетчик метки = сколько строк списка дня Госдумы во всем календаре (законопроекты и постановления, с учетом поиска и фильтра органов
     и выбранных меток двух других групп) несут эту метку. Пока загружены не все месяцы, числа не показываются. */
  const omP = omm ? omPeriod() : null; const omW = omm && op ? gdNeed(omP!.need) : null; /* на карте органов в панели нужны только месяцы выбранного периода, не все */
  const omIn = omm ? omDocs().filter((x: any) => omP!.ok(OMD(x.d))) : [];
  const ld = laws ? true : omm ? !omW : op ? (gdNeed(null), zLoaded()) : false; const R = laws ? (op ? lawRows() : null) : op && ld && !omm ? zRows() : null;
  const zc = (k: string, i: number, v: string) => (R ? R.filter((r) => !!r.g && r.g[i].includes(v) && zOkG(r.g, k)).length : null);
  if (chipsOnly && m && !sel.length && (laws || !zN() || !zLoaded())) return null; /* 16.11.2026: пустая строка не добавляет лишний отступ под поиском */
  if (chipsOnly) return <div data-zchips="1" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{sel.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{sel.map(([k, v]) => <ZChip key={k + v} t={t} on l={v} x onClick={() => zTog(k, v)} />)}</div>}{!laws && <ZRes t={t} />}</div>;
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: inline ? 0 : m ? 8 : 10, position: 'relative' }}>
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', overflowX: 'auto', scrollbarWidth: 'none' } as any}><button data-zbar-open="1" aria-haspopup="dialog" aria-expanded={!!op} onClick={() => setOp('p')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0, minHeight: m ? 38 : 44, /* 15.11.2026: на компьютере — одной высоты со строкой поиска и вкладками (44), на телефоне — 38 */ padding: '0 14px', borderRadius: 10, border: `1px solid ${n ? t.text.accent : t.border.default}`, background: n ? t.fill.accentSubtle : t.bg.base, color: n ? t.text.accent : t.text.primary, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}><span aria-hidden>☰</span>Фильтры{n ? <span style={{ background: t.text.accent, color: t.bg.base, borderRadius: 9999, fontSize: 11, padding: '0 6px', lineHeight: '18px' }}>{n}</span> : null}</button><FavBtn /><span style={{ display: 'none' }} />{!inline && sel.map(([k, v]) => <ZChip key={k + v} t={t} on l={v} x onClick={() => zTog(k, v)} />)}</div>
    {!inline && !laws && <ZRes t={t} />}
    {op && createPortal(<><div className="gd-fade" onClick={() => setOp(null)} style={{ position: 'fixed', inset: 0, background: m ? 'rgba(8,12,18,.5)' : 'rgba(8,12,18,.35)', zIndex: 60 }} />
      <div ref={pr} className={m ? 'gd-sheet' : 'gd-pop'} style={{ ...(m ? { position: 'fixed', left: 10, right: 10, bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))', maxHeight: 'calc(82vh - 10px)' /* 17.11.2026: тот же размер окна, что у фильтров «Пленарных заседаний»: в Telegram верх не уходит под его кнопки, внизу нет пустой полосы */, borderRadius: 22 /* 15.11.2026: окно не касается краев экрана — как карточка (NvModal) */ } : { position: 'fixed', top: 0, bottom: 0, left: 0, right: 0, margin: 'auto', height: 'fit-content', width: 820, maxWidth: 'calc(100vw - 48px)', maxHeight: mh || 'calc(100dvh - 80px)', borderRadius: 20 }), fontFamily: t.font.family /* 17.11.2026: лист вынесен в body — шрифт страницы сам не наследуется */, overflow: 'hidden', zIndex: 61, display: 'flex', flexDirection: 'column', background: t.bg.base, border: 'none', boxShadow: `inset 0 0 9px 0 ${nvMix(t.text.accent, 45)}, inset 0 0 0 1.5px ${nvMix(t.text.accent, 60)}, 0 0 22px 2px ${nvMix(t.text.accent, 30)}, 0 24px 60px rgba(0,0,0,.3)` }}>
        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, padding: '14px 16px 6px' }}><b style={{ fontSize: 17, color: t.text.primary }}>Фильтры</b><span style={{ flex: 1 }} /><button onClick={() => { setZS({ w: [], t: [], c: [] }); if (!laws) setCOF(COK); }} style={{ border: 'none', background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 14, cursor: 'pointer' }}>Сбросить</button><button type="button" data-zclose="1" aria-label="Закрыть" onClick={() => setOp(null)} style={{ marginLeft: 6, width: 32, height: 32, border: 'none', borderRadius: 16, background: 'transparent', color: t.text.secondary, fontSize: 22, lineHeight: 1, cursor: 'pointer' }}>×</button></div>
        <div style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0, padding: '0 16px' }}>{!laws && <><div data-calorg="1" style={{ ...nvBlk(), padding: '10px 12px', marginBottom: 10 }}><div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}><span style={{ fontSize: 13, fontWeight: 600, color: t.text.secondary }}>Органы</span><span data-cofsum="1" style={{ fontSize: 12, color: t.text.tertiary }}>{oAll ? 'все' : oNone ? 'не выбрано' : `выбрано: ${COF.filter((k) => k !== 'gd').length}`}</span></div><div role="group" aria-label="Органы в календаре" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}><ZChip t={t} on={oAll} l="Все" onClick={() => setCOF(COK)} pressed={oAll} /><ZChip t={t} on={oNone} l="Убрать все" onClick={() => setCOF([])} pressed={oNone} none />{COK.filter((k) => k !== 'gd' && (k === 'gov' ? ((CAL as any).g || []).length > 0 : k !== 'pres' && (ORG.some((o: any) => o.o === k && (orgPub(o) || orgNoText(o))) || ORGNEWS.some((o: any) => o.o === k)))).map((k) => { const on = COF.includes(k); /* 15.11.2026: орган с одними новостями (Минюст) тоже в фильтре */ const c = k === 'gov' ? (dk ? '#3CCB9C' : '#009E73') : k === 'pres' ? t.text.tertiary : orgCol(k, dk); return <label key={k} data-cof={k} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, minHeight: 34, padding: '0 12px', borderRadius: 9999, border: `1px solid ${on ? t.text.accent : t.border.default}`, background: on ? t.fill.accentSubtle : t.bg.base, color: on ? t.text.accent : t.text.primary, fontFamily: t.font.family, fontSize: 14, fontWeight: on ? 600 : 400, cursor: 'pointer', whiteSpace: 'nowrap' }}><input type="checkbox" checked={on} onChange={() => togCOF(k)} style={{ position: 'absolute', opacity: 0, width: 1, height: 1, margin: 0, pointerEvents: 'none' }} /><i aria-hidden style={{ width: 10, height: 10, borderRadius: 3, background: c, flex: 'none' }} />{CON[k]}{omm && <span style={{ fontSize: 12, color: t.text.tertiary }}>{omW ? '' : omIn.filter((x: any) => x.o === k).length}</span>}</label>; })}</div></div></>}<div data-zgroups="1" hidden={omm} style={{ display: omm ? 'none' : 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: 10, alignItems: 'start', paddingBottom: 10 }}>{ZG.map(([k, l, vs]) => { /* новый вид, экран 7: в группе — выбранные и самые частые метки, остальные по «все N» */ const gi = ZG.findIndex((z) => z[0] === k); const cnt = (v: string) => zc(k, gi, v) || 0; const all = zall[k]; const top = [...vs].sort((a, b) => cnt(b) - cnt(a)).slice(0, m ? 6 : 8); const show = all ? vs : vs.filter((v) => top.includes(v) || ZS[k].includes(v)); return <div key={k} data-zgroup={k} style={{ ...nvBlk(), padding: '10px 12px', minWidth: 0 }}><div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: t.text.secondary }}>{l}</span>{vs.length > show.length || all ? <button type="button" data-zall={k} onClick={() => setZall({ ...zall, [k]: !all })} style={{ border: 'none', background: 'transparent', padding: 0, color: t.text.accent, fontFamily: t.font.family, fontSize: 13, cursor: 'pointer' }}>{all ? 'свернуть' : `все ${vs.length}`}</button> : null}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{show.map((v) => <ZChip key={v} t={t} zk={k} n={zc(k, gi, v)} on={ZS[k].includes(v)} l={v} onClick={() => zTog(k, v)} />)}</div></div>; })}</div></div>
        {/* 15.11.2026: кнопка «Подписаться на мою ленту» (OPML) убрана по решению владельца; RSS по меткам — на странице «Подписки» (feed/). */}
        <div style={{ padding: 12, flexShrink: 0, borderTop: `1px solid ${t.border.subtle}` }}><button data-zapply="1" onClick={() => { if (omm) { setOMS({ feed: !oAll && !oNone }); setOp(null); return; } if (n && !laws) zClrQ(); setOp(null); }} style={{ width: '100%', minHeight: 46, border: 'none', borderRadius: 12, background: t.text.accent, color: '#fff', fontFamily: t.font.family, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>{omm ? (oNone ? 'Орган не выбран' : oAll ? 'Показать карту' : omW ? 'Показать' : `Показать ${OMPL(omIn.filter((x: any) => cof(x.o)).length, ['карточку', 'карточки', 'карточек'])}`) : n ? (ld ? (() => { const q = R!.filter((r) => zOkG(r.g)).length; const a = q % 10, b = q % 100; return `Показать ${q} ${laws ? (a === 1 && b !== 11 ? 'закон' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'закона' : 'законов') : a === 1 && b !== 11 ? 'карточку' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'карточки' : 'карточек'}`; })() : 'Показать') : 'Показать все'}</button></div>
      </div></>, document.body)}
  </div>;
}

let CSNAP: null | { ex: string | null; inf: boolean; y: number; d: string; cm: string } = null;
const CON: Record<string, string> = { gd: 'Госдума', ...ORGN };
// Фильтр органов календаря: только в памяти текущего открытия страницы (без localStorage/sessionStorage). По умолчанию — Госдума.
// Пустой список = «Все» (без ограничений); выбор всех 8 тоже приводится к пустому списку; снятие последней галочки = «Все».
// 12.11.2026 (правило 12): в списке — «Все» (отметить все органы) и «Убрать все» (снять все галочки разом, setCOF([])), на телефоне и на широкой версии.
let COF: string[] = COK.slice(); 
function useCOF() { const [, u] = useState(0); useEffect(() => { const f = () => u((x: number) => x + 1); COL.add(f); return () => { COL.delete(f); }; }, []); return COF; }
const setCOF = (n: string[]) => { COF = COK.filter((k) => n.includes(k)); COL.forEach((f) => f()); };
if (URLF && QS && QS.has('org')) { const o = (QS.get('org') || '').split(','); COF = o.includes('none') ? [] : COK.filter((k) => o.includes(k)); }
const cof = (k: string) => COF.includes(k);
const togCOF = (k: string) => setCOF(COF.includes(k) ? COF.filter((x) => x !== k) : [...COF, k]);
let MY: MyS = { t: 0, on: false, tags: [], n: { vote: true, new: true, soon: true, quiet: true, qs: '22:00', qe: '08:00' } };
 let MYST: 'idle' | 'ok' | 'err' = 'idle';
function useMY() { const [, u] = useState(0); useEffect(() => { const f = () => u((x: number) => x + 1); MYL.add(f); return () => { MYL.delete(f); }; }, []); return MY; }
const myAllTags = () => ZG.filter(([k]) => k === 'w' || k === 't').flatMap(([, , vs]) => vs);
const myParse = (raw: any): MyS | null => { try { const o = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!o || typeof o !== 'object') return null; const al = myAllTags(); const n = o.n || {};
  return { t: +o.t || 0, on: !!o.on, tags: Array.isArray(o.tags) ? o.tags.filter((v: any, i: number, a: any[]) => al.includes(v) && a.indexOf(v) === i) : [], n: { vote: n.vote !== undefined ? !!n.vote : n.law !== false, new: n.new !== false, soon: n.soon !== false, quiet: n.quiet !== false, qs: /^\d\d:\d\d$/.test(n.qs) ? n.qs : '22:00', qe: /^\d\d:\d\d$/.test(n.qe) ? n.qe : '08:00' } }; } catch (e) { return null; } };
const myW = () => MY.tags.filter((v) => ZW.includes(v)); const myT = () => MY.tags.filter((v) => ZT.includes(v));
/* 21.11.2026: «Для кого» и «Тема» работают вместе, как в «Фильтрах»: внутри группы достаточно любой метки, между группами нужны обе (семья + выплаты — законы о выплатах семьям, а не о выплатах военным) */
const myOk = (g: any) => { if (!g) return false; const w = myW(), t = myT(); if (!w.length && !t.length) return false; return (!w.length || w.some((v) => (g[0] || []).includes(v))) && (!t.length || t.some((v) => (g[1] || []).includes(v))); };
let mySyncTm: any = 0;
function mySync() { clearTimeout(mySyncTm); mySyncTm = setTimeout(async () => { try { if (!TG || !TG.initData || !STATS_URL) return; const any = MY.tags.length > 0 && (MY.n.vote || MY.n.new || MY.n.soon);
  const r = await fetch(`${STATS_URL}/sub`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: TG.initData, w: any ? myW() : [], t: any ? myT() : [], prefs: { ...MY.n, tz: -new Date().getTimezoneOffset() } }) }); MYST = r.ok ? 'ok' : 'err'; } catch (e) { MYST = 'err'; } MYL.forEach((f) => f()); }, 800); }
function setMY(p: Partial<MyS>) { MY = { ...MY, ...p, n: { ...MY.n, ...(p.n || {}) }, t: Date.now() }; MYL.forEach((f) => f()); const j = JSON.stringify(MY); try { localStorage.setItem(MYK, j); } catch (e) {} try { if (TG && TG.CloudStorage) TG.CloudStorage.setItem(MYK, j, () => {}); } catch (e) {} mySync(); }
(() => { try { const o = myParse(localStorage.getItem(MYK)); if (o) MY = o; } catch (e) {}
  try { if (TG && TG.CloudStorage) TG.CloudStorage.getItem(MYK, (er: any, v: any) => { const o = !er && v ? myParse(v) : null; if (o && o.t > MY.t) { MY = o; try { localStorage.setItem(MYK, JSON.stringify(o)); } catch (e) {} MYL.forEach((f) => f()); } }); } catch (e) {} })();
function MySheet({ m, onClose }: { m: boolean; onClose: () => void }) {
  const t = useGrokTheme(); const my = useMY(); const dk = t.kind === 'dark';
  const grp = (k: string, l: string) => { const vs = (ZG.find((z) => z[0] === k) || ['', '', []])[2] as string[]; return <div style={{ ...nvBlk(), padding: '10px 12px', marginBottom: 10 }}><div style={{ fontSize: 13, fontWeight: 600, color: t.text.secondary, marginBottom: 8 }}>{l}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{vs.map((v) => <ZChip key={v} t={t} on={my.tags.includes(v)} pressed={my.tags.includes(v)} l={v} onClick={() => setMY({ tags: my.tags.includes(v) ? my.tags.filter((x) => x !== v) : [...my.tags, v] })} />)}</div></div>; };
  const sw = (k: 'vote' | 'new' | 'soon' | 'quiet', l: string, sub?: string) => <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: `1px solid ${t.border.subtle}` }}><span style={{ flex: 1, fontSize: 14.5, lineHeight: 1.35, color: t.text.primary }}>{l}{sub && <span style={{ display: 'block', fontSize: 12.5, color: t.text.tertiary }}>{sub}</span>}</span><button type="button" role="switch" aria-checked={my.n[k]} data-mynot={k} onClick={() => setMY({ n: { [k]: !my.n[k] } as any })} style={{ flex: 'none', width: 46, height: 28, borderRadius: 14, border: 'none', background: my.n[k] ? t.text.accent : t.border.default, position: 'relative', cursor: 'pointer' }}><span style={{ position: 'absolute', top: 3, left: my.n[k] ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: '#fff', transition: 'left .18s' }} /></button></div>;
  const tin = (k: 'qs' | 'qe') => <input type="time" data-myq={k} aria-label={k === 'qs' ? 'Тихие часы: с' : 'Тихие часы: до'} value={my.n[k]} onChange={(e) => { const v = e.target.value; if (/^\d\d:\d\d$/.test(v)) setMY({ n: { [k]: v } as any }); }} style={{ height: 36, padding: '0 8px', borderRadius: 10, border: `1px solid ${t.border.default}`, background: t.bg.base, color: t.text.primary, font: 'inherit', fontSize: 15, colorScheme: dk ? 'dark' : 'light' } as any} />;
  return <NvModal onClose={onClose} c={t.text.accent} m={m} k="my"><div data-mysheet="1" style={{ padding: m ? '4px 14px 16px' : '16px 18px 18px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 40px 10px 2px' }}><b style={{ fontSize: 19, color: t.text.primary }}>★ Мои интересы</b><span style={{ flex: 1 }} /><button type="button" data-myreset="1" onClick={() => setMY({ tags: [], on: false })} style={{ border: 'none', background: 'transparent', color: t.text.accent, font: 'inherit', fontSize: 14, cursor: 'pointer' }}>Сбросить</button></div>
    {grp('w', 'Для кого')}{grp('t', 'Тема')}
    {NOTIF_UI && <div style={{ ...nvBlk(), padding: '10px 12px', marginBottom: 10 }} data-mynotif="1"><div style={{ fontSize: 13, fontWeight: 600, color: t.text.secondary, marginBottom: 4 }}>Уведомления в Telegram</div>
      {!TG ? <div style={{ fontSize: 14, lineHeight: 1.45, color: t.text.secondary, padding: '4px 0 6px' }}>Сообщения приходят в Telegram. Откройте приложение в боте и включите их здесь.<div style={{ marginTop: 8 }}><a href={TG_APP} target="_blank" rel="noopener" style={{ color: t.text.accent, fontWeight: 600 }}>Открыть в Telegram ↗</a></div></div>
      : <>{sw('vote', 'Результат рассмотрения законопроекта', 'В каком чтении рассматривали, о чём он и итог: карточка законопроекта приходит в бот')}{sw('new', 'Новый закон в «Вступают в силу»', 'Когда закон с вашими метками добавлен в ленту: дата вступления в силу и суть')}{sw('soon', 'Закон вступает в силу завтра')}{sw('quiet', 'Тихие часы', 'В это время сообщения не приходят')}{my.n.quiet && <div data-myqrow="1" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0 8px', fontSize: 14, color: t.text.secondary }}>с {tin('qs')} до {tin('qe')}<span style={{ fontSize: 12.5, color: t.text.tertiary }}>по вашему времени</span></div>}
        <div data-mystatus="1" style={{ fontSize: 12.5, color: t.text.tertiary, paddingTop: 6, lineHeight: 1.4 }}>{!STATS_URL ? 'Служба уведомлений ещё не подключена: настройки сохранены и заработают после подключения.' : !my.tags.length ? 'Отметьте хотя бы одну метку выше.' : MYST === 'err' ? 'Не удалось сохранить настройки. Попробуйте позже.' : MYST === 'ok' ? 'Настройки сохранены. Сообщения приходят по выбранным меткам.' : 'Сообщения приходят по выбранным меткам.'}</div></>}
    </div>}
    <div style={{ fontSize: 12.5, color: t.text.tertiary, margin: '0 2px 12px', lineHeight: 1.45 }}>«Для кого» и «Тема» работают вместе: внутри группы достаточно любой метки, между группами нужны обе. Выбор хранится в приложении и в вашем Telegram; обычные «Фильтры» он не меняет.</div>
    <button type="button" data-mydone="1" onClick={onClose} style={{ width: '100%', minHeight: 46, border: 'none', borderRadius: 12, background: t.text.accent, color: dk ? '#04101F' : '#FFFFFF', font: 'inherit', fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>Готово</button>
  </div></NvModal>;
}
/* 21.11.2026 (вариант A макета): «Мои интересы» — круглая звёздочка справа внизу на страницах «Вступают в силу» и «Пленарные заседания». Нажатие: маленькое окно
   с переключателем «Только моё» и кнопкой «Изменить метки» (без меток сразу открывается выбор). Счётчик — число выбранных меток. */
function MyFab({ m, peek }: { m: boolean; peek?: boolean }) {
  const t = useGrokTheme(); const my = useMY(); const dk = t.kind === 'dark'; const [pop, setPop] = useState(false); const [sh, setSh] = useState(false); /* 21.11.2026: положение — как у кнопки «Наверх» (CSS, а не замер панели): в Telegram безопасная зона снизу задаётся своей переменной, замер ставил звёздочку на панель вкладок */ const safe = 'max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px))'; const bt0 = m ? `calc(78px + ${safe})` : '24px'; const bt1 = m ? `calc(144px + ${safe})` : '90px';
  useEscape(!!(pop), () => setPop(false));
  if (peek || typeof document === 'undefined') return null;
  const act = my.on && my.tags.length > 0; const sum = my.tags.length ? [myW().join(', '), myT().join(', ')].filter(Boolean).join(' + ') : 'Метки не выбраны';
  return createPortal(<>
    {pop && <div aria-hidden onClick={() => setPop(false)} style={{ position: 'fixed', inset: 0, zIndex: 48 }} />}
    {pop && <div data-mypop="1" role="dialog" aria-label="Мои интересы" style={{ position: 'fixed', right: 16, bottom: bt1, zIndex: 51, width: 'min(268px, calc(100vw - 32px))', boxSizing: 'border-box', background: t.bg.base, borderRadius: 18, padding: '12px 14px', fontFamily: t.font.family, color: t.text.primary, boxShadow: dk ? `inset 0 0 9px 0 ${nvMix(t.text.accent, 45)}, inset 0 0 0 1.5px ${nvMix(t.text.accent, 60)}, 0 16px 40px rgba(0,0,0,.45)` : `inset 0 0 5px 0 ${nvMix(t.text.accent, 38)}, inset 0 0 0 1.5px ${nvMix(t.text.accent, 55)}, 0 16px 40px rgba(20,30,50,.18)` }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}><b style={{ flex: 1, fontSize: 15.5 }}>★ Мои интересы</b><button type="button" aria-label="Закрыть" onClick={() => setPop(false)} style={{ border: 'none', background: 'transparent', color: t.text.secondary, fontSize: 20, width: 30, height: 30, cursor: 'pointer' }}>×</button></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}><span style={{ flex: 1, minWidth: 0, fontSize: 14.5, lineHeight: 1.3 }}>Только моё<span data-mysum="1" style={{ display: 'block', fontSize: 12.5, color: t.text.tertiary }}>{sum}</span></span>
        <button type="button" data-myon="1" role="switch" aria-checked={my.on} aria-label="Только моё" onClick={() => setMY({ on: !my.on })} style={{ flex: 'none', width: 46, height: 28, borderRadius: 14, border: 'none', background: my.on ? t.text.accent : t.border.default, position: 'relative', cursor: 'pointer' }}><span style={{ position: 'absolute', top: 3, left: my.on ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: '#fff', transition: 'left .18s' }} /></button></div>
      <button type="button" data-myedit="1" onClick={() => { setPop(false); setSh(true); }} style={{ width: '100%', minHeight: 44, marginTop: 6, border: `1.5px solid ${t.text.accent}`, borderRadius: 12, background: 'transparent', color: t.text.accent, font: 'inherit', fontSize: 15, fontWeight: 650, cursor: 'pointer' }}>Изменить метки</button>
    </div>}
    <button type="button" data-myfab="1" aria-label="Мои интересы" aria-expanded={pop} onClick={() => { if (!my.tags.length) { setSh(true); return; } setPop(!pop); }} style={{ position: 'fixed', right: 16, bottom: bt0, zIndex: 50, width: 54, height: 54, borderRadius: 27, border: act ? `1px solid ${t.text.accent}` : `1px solid ${t.border.default}`, background: act ? t.fill.accentSubtle : t.bg.base, color: act ? t.text.accent : t.text.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, boxShadow: act ? (dk ? `inset 0 0 9px 0 ${nvMix(t.text.accent, 45)}, 0 10px 22px rgba(0,0,0,.45)` : `inset 0 0 5px 0 ${nvMix(t.text.accent, 38)}, 0 10px 22px rgba(20,30,50,.15)`) : (dk ? '0 10px 22px rgba(0,0,0,.45), 0 2px 4px rgba(0,0,0,.45)' : '0 10px 22px rgba(20,30,50,.12), 0 2px 4px rgba(20,30,50,.09)') }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill={act ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5z" /></svg>
      {my.tags.length > 0 && <span data-mycount="1" style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, background: t.text.accent, color: dk ? '#04101F' : '#FFFFFF', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px' }}>{my.tags.length}</span>}
    </button>
    {sh && <MySheet m={m} onClose={() => setSh(false)} />}
  </>, document.body);
}
function CalOrgFilter({ m }: { m: boolean }) {
  const t = useGrokTheme(); const sel = useCOF(); const [o, setO] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!o) return; const f = (e: any) => { if (ref.current && !ref.current.contains(e.target)) setO(false); }; const k = (e: any) => { if (e.key === 'Escape') setO(false); }; document.addEventListener('mousedown', f); document.addEventListener('touchstart', f); document.addEventListener('keydown', k); return () => { document.removeEventListener('mousedown', f); document.removeEventListener('touchstart', f); document.removeEventListener('keydown', k); }; }, [o]);
  const all = sel.length === COK.length; const none = !sel.length; const on = (k: string) => sel.includes(k);
  return (
    <div ref={ref} data-calorg="1" style={{ position: 'relative', marginLeft: 'auto', flex: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
      <button data-cofreset="1" disabled={all} aria-label="Сбросить фильтр органов: выбрать все" title="Включить все органы" onClick={() => setCOF(COK)} style={{ display: 'inline-flex', alignItems: 'center', minHeight: m ? 36 : 30, padding: '0 12px', borderRadius: 9999, border: `1px solid ${t.border.default}`, background: t.bg.base, color: all ? t.text.tertiary : t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: t.weight.medium, cursor: all ? 'default' : 'pointer', opacity: all ? 0.6 : 1, whiteSpace: 'nowrap' }}>Сбросить</button>
      <button aria-haspopup="true" aria-expanded={o} onClick={() => setO(!o)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: m ? 36 : 30, padding: '0 12px', borderRadius: 9999, border: `1px solid ${o || !all ? t.text.accent : t.border.default}`, background: o ? t.fill.accentSubtle : t.bg.base, color: o || !all ? t.text.accent : t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: t.weight.semibold, cursor: 'pointer', whiteSpace: 'nowrap' }}>Фильтр<span style={{ fontWeight: t.weight.regular, color: t.text.tertiary }}>{all ? 'все' : none ? 'не выбрано' : sel.length === 1 ? CON[sel[0]] : sel.length}</span><span aria-hidden style={{ fontSize: 11 }}>{o ? '▴' : '▾'}</span></button>
      {o && <div role="group" aria-label="Органы в календаре" style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 40, width: m ? 'min(300px, calc(100vw - 24px))' : 260, boxSizing: 'border-box', padding: 6, borderRadius: 12, border: `1px solid ${t.border.default}`, background: t.bg.base, boxShadow: '0 8px 24px rgba(0,0,0,0.18)' }}>
        <button aria-pressed={all} onClick={() => setCOF(COK)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', minHeight: m ? 44 : 34, padding: '0 10px', marginBottom: 4, borderRadius: 8, border: 'none', background: all ? t.fill.accentSubtle : t.bg.subtle, color: all ? t.text.accent : t.text.primary, fontFamily: t.font.family, fontSize: m ? 16 : 14, fontWeight: t.weight.semibold, cursor: 'pointer' }}>Все<span style={{ fontSize: 12, fontWeight: t.weight.regular, color: t.text.tertiary }}>{all ? 'выбраны все' : 'выбрать все'}</span></button>
        <button data-cofnone="1" aria-pressed={none} onClick={() => setCOF([])} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', minHeight: m ? 44 : 34, padding: '0 10px', marginBottom: 4, borderRadius: 8, border: 'none', background: none ? t.fill.accentSubtle : t.bg.subtle, color: none ? t.text.accent : t.text.primary, fontFamily: t.font.family, fontSize: m ? 16 : 14, fontWeight: t.weight.semibold, cursor: 'pointer' }}>Убрать все<span style={{ fontSize: 12, fontWeight: t.weight.regular, color: t.text.tertiary }}>{none ? 'сняты все' : 'снять все галочки'}</span></button>
        {COK.map((k) => <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: m ? 44 : 34, padding: '0 10px', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: m ? 16 : 14, color: t.text.primary }}><input type="checkbox" checked={on(k)} onChange={() => togCOF(k)} style={{ width: 18, height: 18, margin: 0, flex: 'none', accentColor: t.text.accent }} />{CON[k]}</label>)}
      </div>}
    </div>);
}
function Calendar({ m, openDay: openDay0, openVote, cm, setCm, day, cq }: { cq?: string; m: boolean; openDay: (d: string) => void; openVote?: (d: string, id: string) => void; cm: string; setCm: (k: string) => void; day?: string }) {
  const t = useGrokTheme();
  const rs = useRef(CSNAP && CSNAP.d === day && CSNAP.cm === cm ? CSNAP : null);
  const [gai, setGai] = useState<any>(null);
  const [ex, setEx] = useState<string | null>(rs.current ? rs.current.ex : dlk() ? dld() : null);
  useEffect(() => { if (DLA && DLK) { DLA = false; alignDeep(DLK); } if (DLK) DLU = true; }, []);
  const [ivo, setIvo0] = useState<string | null>(dlk()); useVsel(); const setIvo = (nx: string | null) => { const pv = ivo; setIvo0(nx); /* 14.11.2026: карточка открывается окном — страницу под ним больше не подкручиваем (это давало прыжки при открытии и закрытии) */ if (pv && pv !== nx) requestAnimationFrame(() => requestAnimationFrame(() => { const w = document.querySelector(`[data-ivk="${pv}"]`) as HTMLElement | null; const r = w && w.firstElementChild as HTMLElement | null; if (r && r.animate) r.animate([{ backgroundColor: FLASH() }, { backgroundColor: 'rgba(10,102,214,0)' }], { duration: 1800, easing: 'ease-out' }); })); };
  const dayGo = (el: HTMLElement | null, op: boolean) => { if (!el) return; if (!op) gdTail(el.getBoundingClientRect().height); if (!m) { const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; anchorTo(() => (el.isConnected ? el : null), Math.max(off, el.getBoundingClientRect().top)); return; } /* 14.11.2026: на телефоне при раскрытии дня страница стоит на месте (раньше подкручивалась на ~350 px и поправлялась ещё трижды — выглядело как прыжок); при сворачивании плавно подводим к шапке дня, только если она ушла вверх за экран */ if (op) return; const pin = () => { if (!el.isConnected) return; const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const dy = el.getBoundingClientRect().top - off; if (dy >= -3) return; const y = Math.max(0, window.scrollY + dy); if ('scrollBehavior' in document.documentElement.style) window.scrollTo({ top: y, behavior: 'smooth' }); else window.scrollTo(0, y); }; requestAnimationFrame(() => requestAnimationFrame(pin)); }; const [df, setDf] = useState<'all' | 'acc' | 'rej' | 'nr'>('all'); useEffect(() => setDf('all'), [ex]);
  const plv = (n: number) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'голосование' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'голосования' : 'голосований'}`; };
  /* П3 (12.11.2026): единые подписи чисел дня — законопроекты, постановления, голосования */
  const wN = (n: number, f: [string, string, string]) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? f[1] : f[2]}`; };
  const ZPW: [string, string, string] = ['законопроект', 'законопроекта', 'законопроектов'], PSW: [string, string, string] = ['постановление', 'постановления', 'постановлений'];
  const qn = normQ((cq || '').trim()); useZS(); useCOF(); const fon = zN() > 0;
  /* 16.11.2026: в «Фильтрах» выбраны не все органы — под календарем все их заседания, приказы и указания по всем месяцам, дни раскрыты (без нажатия на день) */
  const osub = COF.length > 0 && COF.length < COK.length && !qn && !fon; if (osub) gdNeed(null);
  const lv = (bn: string, d: string) => { const bv = billVote(bn, d); return bv ? parse(DATA[bv[0]]).find((z) => z.id === bv[1]) || null : null; };
  const mq = (x: any) => !qn || qHit(bTxt(x), qn);
  const rq = (g: any) => !qn || qHit(rTxt(g), qn);
  const oq = (x: any) => !qn || qHit(oTxt(x), qn); const gHead = (e: any) => !!qn && qHit(e.g[1] || '', qn);
  const gaL = (e: any): any[] => (!qn || (gHead(e) && !fon) ? GOVA[e.d] || [] : (GOVA[e.d] || []).filter((x: any) => qHit(gaTxt(x), qn))).filter((x: any) => !fon || zOkG(gtg(x)));
  const rsL = (p: any): any[] => (p.r || []).filter(rq).filter((g: any) => !fon || zOk(zKeyR(g.n)));
  const evN = (e: any): number => (e.k === 'p' ? (e.p.a || []).filter(mq).filter((x: any) => zOk(x[0])).length + rsL(e.p).length : e.k === 'o' ? e.o.filter(oq).filter((x: any) => !fon || zOkG(otg(x))).length : e.k === 'g' ? gaL(e).length : 0);
  const evHit = (e: any) => (!qn && !fon) || (e.k === 'g' ? (gHead(e) && !fon) || gaL(e).length > 0 : e.k !== 'r' && evN(e) > 0);
  const [noV, setNoV] = useState<string | null>(null); const noT = useRef<any>(null);
  const [sd, setSd] = useState<string | null>(null); useEffect(() => setSd(null), [cm, qn, fon]);
  const [dyo, setDyo] = useState<Record<string, boolean>>(() => (dlk() && dld() ? { [dld()!]: true } : {})); const [tro, setTro] = useState<Record<string, boolean>>(() => (dlk() && dld() ? { [dld()! + '|g:par']: true } : {})); const swGR = useRef<Record<string, boolean>>({}); const trF = useRef(true); useEffect(() => { if (trF.current) { trF.current = false; return; } setDyo({}); setTro({}); }, [sd, cm]);
  const [oop, setOop] = useState<Record<string, boolean>>({}); useEffect(() => setOop({}), [cm]);
  /* 12.11.2026: «Госдума» раскрывается одним нажатием — «Пленарное заседание Госдумы» внутри органа открыт сразу; pcl — дни, где пользователь сам свернул пленарное */
  const [pcl, setPcl] = useState<Record<string, boolean>>({}); useEffect(() => setPcl({}), [sd, cm]);
  useEffect(() => { const s = rs.current; CSNAP = null; if (!s) return; let n = 0; const f = () => { window.scrollTo(0, s.y); if (Math.abs(window.scrollY - s.y) > 2 && n++ < 30) requestAnimationFrame(f); }; requestAnimationFrame(f); }, []);
  const now = new Date(); const today = fd(now);
  /* П12 (12.11.2026): на широком экране (от 1200 px) открытая карточка законопроекта показывается справа, рядом со списком;
     календарь на это время скрывается (CSS :has), строка в списке подсвечена. Карточка переносится через портал, код тот же. */
  const [wideP, setWideP] = useState(false); useEffect(() => { const f = () => setWideP(false); /* 12.11.2026: по решению владельца карточка снова раскрывается в списке — без панели справа и прыжков */ f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [m]);
  const [paneEl, setPaneEl] = useState<HTMLDivElement | null>(null); const sp = wideP && !!paneEl;
  /* П2 (12.11.2026): плановое событие — день сегодня или впереди, голосований/повестки еще нет; показывается пунктиром «ожидается» */
  const plan = (x: any) => !!x && !(DATA[x.d] || '').trim() && pd(x.d) >= pd(today);
  const gPlan = (x: any) => !!x && pd(x[0]) >= pd(today) && !(GOVA[x[0]] || []).length;
  const P: Record<string, any> = Object.fromEntries(CAL.p.map((x: any) => [x.d, x]));
  const G: Record<string, any> = Object.fromEntries(CAL.g.map((x: any) => [x[0], x]));
  const OG: Record<string, any[]> = {}; const OGNT: Record<string, any[]> = {}; ORG.forEach((x: any) => { if (orgPub(x)) (OG[x.d] = OG[x.d] || []).push(x); else if (orgNoText(x)) (OGNT[x.d] = OGNT[x.d] || []).push(x); });
  const wk = (d: Date) => { const x = CAL.w.find((w: any) => pd(w[0]) <= d && d <= pd(w[1])); return x ? x[2] : null; };
  const dk = t.kind ? t.kind === 'dark' : DK;
  const blue = t.text.accent, green = dk ? '#3CCB9C' : '#009E73', amber = dk ? '#F2B53A' : '#E69F00'; const SELC = dk ? '#C4A5FF' : '#6A3FD1', SELB = dk ? 'rgba(160,120,255,0.24)' : 'rgba(110,60,220,0.13)'; const neu = 'rgba(120,120,128,0.10)', reg = neu, regD = dk ? '#E58BC2' : '#CC5A9E', comD = dk ? '#9AA7C7' : '#6B7A99', grey = t.text.tertiary;
  const [inf, setInf] = useState(rs.current ? rs.current.inf : false); const orgC = ORGC(dk);
  const openDay = (d: string) => { CSNAP = { ex, inf, y: window.scrollY, d, cm }; try { history.pushState({ gdc: 1 }, ''); } catch (e) {} openDay0(d); };
  const jumpVote = (d: string, id: string) => { CSNAP = { ex, inf, y: window.scrollY, d, cm }; try { history.pushState({ gdc: 1 }, ''); } catch (e) {} openVote && openVote(d, id); };
  const ck = calCk;
  const cks = useMemo(() => calCks(), []);
  const cell = (d: Date, inM: boolean, wl?: boolean) => {
    const s = fd(d); const gdOn = cof('gd'); const p = P[s]; const g = cof('gov') ? G[s] : undefined; const og0 = (OG[s] || []).filter((x: any) => cof(x.o)); const og = og0.length ? og0 : undefined; const has = DAYS.includes(s); const w = wk(d); const isT = s === today;
    const isS = sd === s; const click: (() => void) | undefined = () => { setSd(isS ? null : s); setEx(null); if (!isS) requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector('[data-evh]') as HTMLElement | null; if (!el) return; const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const dy = el.getBoundingClientRect().top - off - 8; if (dy > 0 || (!m && dy < -3)) window.scrollTo({ top: window.scrollY + dy, behavior: 'smooth' }); })); };
    const bud = p && (!!BUDP[s] || (p.a || []).some((a: any) => /^Федеральный бюджет/.test(a[1] || '')));
    /* П12 (12.11.2026): насыщенность дня — голосования, документы органов, заседания; чем больше, тем плотнее подсветка клетки */
    const nEv = (DATA[s] ? DATA[s].split('\n').filter(Boolean).length : 0) + (og0.length) + (g ? 3 : 0); const heat = inM && nEv ? Math.min(1, Math.log2(1 + nEv) / 6.2) : 0;
    const exp = p && p.s === 'expected'; const wd = d.getDay() % 6 !== 0; const com = wd && (!p || exp) && w !== 'regional'; const pend = inM && PEND.includes(s); const mks = !!((gdOn && ((p && (!exp || plan(p))) || bud)) || g || og);
    /* есть ли у дня отметка выбранной в легенде позиции */ const mkO = (k: string) => ({ opacity: lgk && lgk !== (k === 'govx' ? 'gov' : k) ? 0.12 : 1, transition: 'opacity .2s' } as const); /* 17.11.2026: выбран цвет в легенде — горят только его отметки */ const lgHas = (k: string) => k === 'pl' ? !!(gdOn && p && (!exp || plan(p)) && !plan(p)) : k === 'plx' ? !!(gdOn && p && (!exp || plan(p)) && plan(p)) : k === 'bud' ? !!(gdOn && bud) : k === 'gov' ? !!g : !!(og && (ORGG.find((q) => q[0] === k)?.[2] || [k]).some((o: string) => o !== 'gd' && og.some((x: any) => x.o === o)));
    return (
      <div key={s} role="button" tabIndex={0} onClick={click} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(); } }}
        aria-pressed={isS} data-heat={heat ? heat.toFixed(2) : undefined} title={[pend ? 'Данные за этот день ещё собираются' : '', nEv ? `Событий: ${nEv}` : '', gdOn && p && !exp ? (plan(p) ? 'Пленарное заседание Госдумы (ожидается)' : 'Пленарное заседание Госдумы') : '', gdOn && bud ? 'Рассмотрение бюджета' : '', g ? 'Заседание Правительства РФ' : '', og ? [...new Set(og.map((x: any) => x.o))].map((o: any) => ORGN[o] || o).join(' · ') : '', isS ? 'Снять выбор' : 'Показать события дня'].filter(Boolean).join(' · ')}
        style={{ position: 'relative', minWidth: 0, height: m ? (wl ? 54 : lgo ? lgCell : 44) : 42, transition: m ? 'opacity .25s' : undefined /* 17.11.2026: высота клеток не анимируется (перестройка 42 клеток каждый кадр давала лаги); легенда проявляется плавно */, borderRadius: 8, cursor: 'pointer', opacity: inM ? (lgk && !lgHas(lgk) ? 0.22 : 1) : 0 /* 14.11.2026: ниже клетки на телефоне — блок компактнее; 17.11.2026: выбрана отметка легенды — дни без нее бледнеют */, pointerEvents: inM ? 'auto' : 'none',
          /* новый вид: фон у всех дней одинаковый; выделяются только выбранный день и сегодняшний */ background: isS ? SELB : inM ? neu : 'transparent', /* 17.11.2026: желтая пунктирная рамка и подпись «сбор» у дней, которые еще собираются, убраны (решение владельца) */

          boxShadow: isS ? `inset 0 0 0 2px ${SELC}${isT ? `, inset 0 0 0 3.5px ${blue}` : ''}` : isT ? `inset 0 0 0 1.5px ${blue}` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {wl && <span aria-hidden style={{ position: 'absolute', top: 5, left: 0, right: 0, textAlign: 'center', fontSize: 10.5, color: t.text.tertiary }}>{WDS[(d.getDay() + 6) % 7]}</span>}
        <span style={{ marginBottom: wl ? 0 : m ? (lgo ? Math.round(lgCell * 0.38) : 9) : 12, marginTop: wl ? 6 : 0, fontSize: m ? (lgo ? 13 : 14) : 15, fontWeight: isT ? t.weight.semibold : t.weight.regular, color: isS ? SELC : wd ? t.text.primary : t.text.tertiary, ...(isS ? { fontWeight: 700 } : {}), fontVariantNumeric: 'tabular-nums' }}>{d.getDate()}</span>
        {mks && <span data-mks="1" style={{ position: 'absolute', bottom: m && lgo ? 2 : 4, left: 2, right: 2, display: 'flex', flexWrap: 'wrap-reverse', justifyContent: 'center', gap: 2 }}>
          {/* 15.11.2026: ожидаемое по распорядку заседание (CAL.p s:'expected') тоже отмечается в сетке — пунктиром, как в легенде «Ожидается» */}{gdOn && p && (!exp || plan(p)) && (plan(p) ? <i data-mk="plx" style={{ ...mkO('plx'), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', boxSizing: 'border-box', border: `1.5px solid ${blue}`, background: 'transparent' }} /> : <i data-mk="pl" style={{ ...mkO('pl'), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', background: blue }} />)}
          {og && ORGG.filter(([, , os]) => os.some((o) => o !== 'gd' && og.some((x: any) => x.o === o))).map(([gid]) => <i key={gid} data-mk={gid} style={{ ...mkO(gid), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', background: grpCol(gid, dk) }} />)}
          {g && (gPlan(g) ? <i data-mk="govx" style={{ ...mkO('govx'), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', boxSizing: 'border-box', border: `1.5px solid ${green}`, background: 'transparent' }} /> : <i data-mk="gov" style={{ ...mkO('gov'), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', background: green }} />)}
          {gdOn && bud && <i data-mk="bud" style={{ ...mkO('bud'), width: mkw, height: m && lgo ? 4 : 5, borderRadius: 1.5, flex: 'none', background: amber }} />}
        </span>}
      </div>);
  };
  const wb = (mm: boolean) => <button aria-expanded={inf} aria-label="Что означают отметки" onClick={() => setInf(!inf)} style={{ flex: 'none', minWidth: mm ? 44 : 0, minHeight: mm ? 44 : 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 26, padding: '0 10px', borderRadius: 13, border: `1px solid ${inf ? blue : t.border.default}`, color: inf ? blue : t.text.secondary, background: inf ? t.fill.accentSubtle : t.bg.base, fontFamily: t.font.family, fontSize: 12, fontWeight: t.weight.semibold, whiteSpace: 'nowrap', transition: 'all .2s ease' }}>Что это?<span style={{ display: 'inline-block', transition: 'transform .25s ease', transform: inf ? 'rotate(180deg)' : 'none' }}>▾</span></span>
        </button>;
  const [cwk, setCwk] = useState(false); /* 16.11.2026: на телефоне сетка — всегда целый месяц, в окне у кнопки (CalFab) */ void setCwk;
  const [lgo, setLgo] = useState(false); const [lgk, setLgk] = useState<string | null>(null); const [lgH, setLgH] = useState(212); const [lgAv, setLgAv] = useState(500); const [lgX, setLgX] = useState(0); const [lgCm, setLgCm] = useState(false); /* поправка высоты клеток: если окно с легендой все же не помещается и прокручивается, клетки уменьшаются, пока не поместится */ const lgIn = useRef<HTMLDivElement | null>(null); /* 17.11.2026: легенда «Что значат цвета?» в окне календаря на телефоне */
  const [co, setCo] = useState(false); const colR = useRef<HTMLDivElement | null>(null); const coR = useRef(false); const coB = useRef(false);
  const calGo = (open: boolean) => { const c = colR.current; if (!c || coB.current || coR.current === open) return; coB.current = true; coR.current = open;
    if (open) { c.style.visibility = 'visible'; setCo(true); calGenie(c, false, () => { coB.current = false; }); } else calGenie(c, true, () => { setLgo(false); setLgk(null); c.style.visibility = 'hidden'; /* сразу, до отмены анимации: иначе окно на кадр вспыхивает целиком */ coB.current = false; setCo(false); }); };
  useEffect(() => { if (!m) return; const f = () => calGo(!coR.current); window.addEventListener('gd-calfab', f); return () => window.removeEventListener('gd-calfab', f); }, [m]);
  /* 17.11.2026: окно календаря с открытой легендой всегда помещается в видимую часть экрана: высота клеток считается от свободного места (экран − отступ снизу − шапка) и от настоящей высоты легенды */
  useLayoutEffect(() => { if (!m) return; const f = () => { const c = colR.current; const b = c ? parseFloat(getComputedStyle(c).bottom) || 150 : 150; const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight; const mh = c ? parseFloat(getComputedStyle(c).maxHeight) : NaN; /* 18.11.2026: свободное место — не больше настоящего max-height окна (100svh: на iPhone в Safari он меньше visualViewport) */ setLgAv(Math.max(240, Math.min(vh - b - 92, isFinite(mh) ? mh - 2 : 1e9))); if (lgIn.current) setLgH(42 + lgIn.current.offsetHeight); };
    f(); window.addEventListener('resize', f); const vv = window.visualViewport; if (vv) vv.addEventListener('resize', f); return () => { window.removeEventListener('resize', f); if (vv) vv.removeEventListener('resize', f); }; }, [m, lgo, lgCm]);
  /* окно все равно прокручивается: сначала сжимается легенда (пункты мельче), потом уменьшаются клетки (не меньше 18 px) — цвета видны без прокрутки */
  useLayoutEffect(() => { if (!m) return; if (!lgo) { if (lgX) setLgX(0); if (lgCm) setLgCm(false); return; } const c = colR.current; if (!c) return; const over = c.scrollHeight - c.clientHeight; if (over > 1) { if (!lgCm) setLgCm(true); else if (lgCell > 18 && lgX < 30) setLgX(lgX + Math.ceil(over / 6)); } });
  /* 17.11.2026: плавное раскрытие легенды без анимации высоты (она лагала): раскладка меняется сразу, а старое положение сетки и карточки легенды
     «проигрывается» назад только преобразованиями (transform, clip-path), их считает видеокарта */
  const lgToggle = () => { const cr = colR.current; const gr = cr ? (cr.querySelector('[data-calgrid]') as HTMLElement | null) : null; const lc = cr ? (cr.querySelector('[data-lgcard]') as HTMLElement | null) : null; const b0 = gr ? gr.getBoundingClientRect() : null; const l0 = lc ? lc.getBoundingClientRect() : null; const op = !lgo;
    flushSync(() => { if (!op) setLgk(null); setLgo(op); }); if (cr) cr.scrollTop = 0;
    if (!gr || !lc || !b0 || !l0 || RMO() || !gr.animate) return; const b1 = gr.getBoundingClientRect(); const l1 = lc.getBoundingClientRect(); const o = { duration: op ? 360 : 280, easing: 'cubic-bezier(.3,.9,.3,1)' };
    gr.style.transformOrigin = 'top center'; gr.animate([{ transform: `translateY(${b0.top - b1.top}px) scaleY(${b1.height ? b0.height / b1.height : 1})` }, { transform: 'none' }], o);
    lc.animate(op ? [{ transform: `translateY(${l0.top - l1.top}px)`, clipPath: `inset(0 0 ${Math.max(0, l1.height - l0.height)}px 0 round 14px)` }, { transform: 'none', clipPath: 'inset(0 0 0 0 round 14px)' }] : [{ transform: `translateY(${l0.top - l1.top}px)` }, { transform: 'none' }], o); };
  const lgCell = Math.max(18, Math.min(34, Math.floor((lgAv - 12 - 6 - lgH - 72) / 6) - 3 - lgX)); /* Новый вид, экран 1: на телефоне календарь свернут до недели с сегодняшним (или выбранным) днем; «Весь месяц» раскрывает сетку и легенду */
  const mkw = m ? 9 : 8; // отметки органов: на десктопе 8px, переносятся во второй ряд внутри ячейки
  const grid = (first: Date) => {
    const off = (first.getDay() + 6) % 7; const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const ds: [Date, boolean][] = [];
    for (let i = 0; i < off; i++) ds.push([new Date(first.getFullYear(), first.getMonth(), i - off + 1), false]);
    for (let i = 1; i <= n; i++) ds.push([new Date(first.getFullYear(), first.getMonth(), i), true]);
    return (
      <div key={first.getMonth()} data-calgrid="1" style={{ ...card(t), boxSizing: 'border-box', padding: m ? (lgo ? '8px 8px' : '12px 8px') : '12px 10px', flex: m ? '1 1 100%' : '0 0 auto', width: '100%', maxWidth: m ? undefined : 360, minWidth: 0 }}>
        {<div data-calnav="1" style={{ display: 'flex', alignItems: 'center', gap: m ? 4 : 8, marginBottom: m && lgo ? 2 : 6 }}>{(() => { const ix = cks.indexOf(cm); const pv = ix > 0 ? cks[ix - 1] : null; const nx = ix >= 0 && ix < cks.length - 1 ? cks[ix + 1] : null; return <><button aria-label="Предыдущий месяц" disabled={!pv} onClick={() => pv && setCm(pv)} style={{ ...{ width: 30, height: 30, padding: 0, border: 'none', borderRadius: 8, background: 'transparent', color: t.text.secondary, fontSize: 18, lineHeight: 1, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, opacity: pv ? 1 : 0.3 }}>‹</button><span data-calmonth="1" style={{ minWidth: 0, fontWeight: t.weight.semibold, fontSize: 15, color: t.text.primary, whiteSpace: 'nowrap', ...(m ? { order: 0, flex: 1, textAlign: 'center' } : {}) }}>{MONN[first.getMonth()]} {first.getFullYear()}</span><button aria-label="Следующий месяц" disabled={!nx} onClick={() => nx && setCm(nx)} style={{ ...{ width: 30, height: 30, padding: 0, border: 'none', borderRadius: 8, background: 'transparent', color: t.text.secondary, fontSize: 18, lineHeight: 1, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, opacity: nx ? 1 : 0.3 }}>›</button>{!m && <span style={{ flex: 1 }} />}{!m && (!isCur || sd) ? <button data-caltoday="1" onClick={() => { setCm(ck(now)); setSd(null); }} style={{ height: 26, padding: '0 10px', borderRadius: 13, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Сегодня</button> : null}{!m && wb(false)}</>; })()}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3 }}>
          {(() => { const an = sd ? pd(sd) : now; const inMo = an.getFullYear() === first.getFullYear() && an.getMonth() === first.getMonth(); const wkm = m && cwk && inMo; const row = Math.floor((off + an.getDate() - 1) / 7); return <>{!wkm && WDS.map((x, i) => <span key={x} style={{ fontSize: 12, textAlign: 'center', color: i > 4 ? t.text.tertiary : t.text.secondary, paddingBottom: 2 }}>{x}</span>)}{(wkm ? ds.slice(row * 7, row * 7 + 7) : ds).map(([d, inM]) => cell(d, inM, wkm))}</>; })()}
        </div>
        {false && m && (() => { const an = sd ? pd(sd) : now; return an.getFullYear() === first.getFullYear() && an.getMonth() === first.getMonth(); })() && <button type="button" data-calwk={cwk ? '1' : '0'} aria-expanded={!cwk} onClick={() => setCwk(!cwk)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', minHeight: 40, marginTop: 6, border: 'none', borderTop: `1px solid ${t.border.subtle}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 13, fontWeight: t.weight.semibold, cursor: 'pointer' }}>{cwk ? 'Весь месяц' : 'Свернуть до недели'}<span aria-hidden style={{ display: 'inline-block', transition: 'transform .2s', transform: cwk ? 'none' : 'rotate(180deg)' }}>▾</span></button>}
      </div>);
  };
  const lg = (c: React.ReactNode, l: string) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>{c}{l}</span>;
  const sq = (st: any) => <i style={{ width: 12, height: 12, borderRadius: 3, display: 'inline-block', ...st }} />;
  const isCur = cm === ck(now); const inM = (d: string, e?: string) => ck(pd(d)) === cm || (!!e && ck(pd(e)) === cm);
  const nk = (k: string) => ck(new Date(+k.slice(3), +k.slice(0, 2), 1));
  const lim = (() => { const x = new Date(now.getFullYear(), now.getMonth(), now.getDate()); let n = 0; while (n < 2) { x.setDate(x.getDate() + 1); if (x.getDay() % 6 !== 0) n++; } return x; })();
  const evOf = (mk: string): any[] => { const cur = mk === ck(now); const okD = (d: string, e?: string) => { const a = pd(d); if (a > lim) return false; return ck(a) === mk || (!!e && ck(pd(e)) === mk) || (cur && a > now); }; return [
    ...CAL.p.filter((p: any) => cof('gd') && okD(p.d)).map((p: any) => ({ d: p.d, k: 'p', p })),
    ...CAL.g.filter((g: any) => cof('gov') && okD(g[0])).map((g: any) => ({ d: g[0], k: 'g', g })),
    ...Object.keys(OG).filter((d) => okD(d)).flatMap((d) => ORGKG.map((og) => ({ d, k: 'o', og, o: OG[d].filter((x: any) => x.o === og && cof(og)) }))).filter((e: any) => e.o.length),
  ].filter((e: any) => mk === ck(now) || ck(pd(e.d)) === mk || e.k === 'r').sort((a, b) => +pd(b.d) - +pd(a.d) || (a.k === 'r' ? -1 : b.k === 'r' ? 1 : 0)); };
  const tchip = (ty: string) => ty ? <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 9999, fontSize: 12, fontWeight: 600, lineHeight: 1.4, whiteSpace: 'nowrap', background: t.bg.subtle, color: t.text.secondary, border: `1px solid ${t.border.subtle}` }}>{ty}</span> : null;
  const pill = (txt: string, c: string, dashed?: boolean) => <span style={{ fontSize: 12, padding: '1px 8px', borderRadius: 10, border: `1px ${dashed ? 'dashed' : 'solid'} ${c}`, color: c, whiteSpace: 'nowrap' }}>{txt}</span>;
  const evList = (mk: string, dv?: boolean, om?: boolean) => { const ev = evOf(mk).filter(evHit).filter((e: any) => dv || !sd || (e.k === 'r' ? pd(e.w[0]) <= pd(sd) && pd(sd) <= pd(e.w[1]) : e.d === sd)).map((e: any) => (e.k === 'o' && (qn || fon) ? { ...e, o: e.o.filter(oq).filter((x: any) => !fon || zOkG(otg(x))) } : e)); if ((dv || om) && !ev.length) return null; return <div key={'e' + mk + (dv ? '' : om ? '|om' : '|' + (sd || ''))} /* 16.11.2026: без анимации появления — список дней не «опускается» при открытии календаря */ style={{ flex: m ? '1 1 100%' : '1 1 22rem', minWidth: 0 }}>
      {dv || om ? <div style={{ fontSize: 13, fontWeight: t.weight.semibold, color: t.text.secondary, margin: '6px 2px 8px' }}>{`${MONN[+mk.slice(0, 2) - 1]} ${mk.slice(3)}`}</div> : <div data-evh="1" style={{ display: sd || qn || fon ? 'flex' : 'none', alignItems: 'center', flexWrap: 'wrap', gap: '6px 12px', marginBottom: 8 }}><span style={{ fontWeight: t.weight.semibold, fontSize: 17, color: t.text.primary }}>{sd ? `События ${pd(sd).getDate()} ${MON[pd(sd).getMonth()]}, ${WDL[pd(sd).getDay()]}` : `События ${MON[+mk.slice(0, 2) - 1]}`}</span>{!sd && (() => { const dd = [...new Set(ev.filter((e: any) => e.k !== 'r').map((e: any) => e.d))]; const nv = dd.reduce((a: number, d: any) => a + (DATA[d] ? DATA[d].split('\n').filter(Boolean).length : 0), 0); return dd.length ? <span data-evsum="1" style={{ fontSize: 13, color: t.text.tertiary }}>{wN(dd.length, ['день', 'дня', 'дней'])} с событиями{nv ? ` · ${plv(nv)}` : ''}</span> : null; })()}{sd && <button className="gd-tap" onClick={() => setSd(null)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 24, boxSizing: 'border-box', padding: '0 8px 0 10px', borderRadius: 9999, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: t.text.secondary, fontFamily: t.font.family, fontSize: 13, fontWeight: t.weight.medium, lineHeight: 1, cursor: 'pointer', alignSelf: 'center' }}>Сбросить<span aria-hidden style={{ fontSize: 12, lineHeight: 1, opacity: 0.7 }}>×</span></button>}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {!ev.length && <div data-cofempty={COF.length ? undefined : '1'} style={{ ...card(t), padding: '14px 16px', color: t.text.secondary }}>{!COF.length ? 'Выберите хотя бы один орган' : qn || fon ? 'Ничего не найдено' : sd ? 'В этот день событий нет' : 'Событий нет'}</div>}
        {(() => { let dayClose: (s: string) => void = () => {}; const one = (e: any, gin?: boolean, tr?: boolean, nd?: boolean) => <div key={e.k + e.d + (e.og || '')}>{(() => {
          const d = pd(e.d); const head = `${d.getDate()} ${MON[d.getMonth()]}, ${WDL[d.getDay()]}`;
          if (e.k === 'r') return <div key={'r' + e.d} style={{ ...card(t), padding: '10px 14px', display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline' }}><span style={{ fontSize: 15, fontWeight: t.weight.semibold }}>{e.w[0].slice(0, 5)}–{e.w[1].slice(0, 5)}</span><span style={{ fontSize: 15 }}>Работа в регионах (встречи с избирателями)</span>{pill('по распорядку', regD, true)}</div>;
          if (e.k === 'o' && tr) return <div key={'o' + e.d + e.og} data-orgworks={e.og}>{false && e.og === 'sf' && SFM[e.d] && <div data-sfmeet="1" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline', padding: '2px 4px 4px', fontSize: 14, color: t.text.secondary }}><span>{SFM[e.d].lead}.</span><a href={SFM[e.d].u} style={{ color: t.text.accent, textDecoration: 'none' }}>Итоги заседания на council.gov.ru ↗</a></div>}<div data-orggrid="1" style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: m ? 10 : 12, padding: m ? '6px 2px' : '8px 4px' }}>{e.o.map((x: any, i: number) => <OrgItem key={x.u + i} x={x} m={m} noOrg />)}</div></div>;
          if (e.k === 'o') { const okk = e.og + '#' + e.d; const oon = !!gin || (okk in oop ? !!oop[okk] : !!qn); const tg = () => setOop({ ...oop, [okk]: !oon }); return <div key={'o' + e.d + e.og} data-orgblk={okk} style={{ ...card(t), padding: gin ? '10px 14px 4px' : oon ? '0 14px 4px' : '0 14px' }}>
            {gin ? (e.og === 'sf' && SFM[e.d] ? <div data-sfmeet="1" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline', fontSize: 14, color: t.text.secondary }}><span>{SFM[e.d].lead}.</span><a href={SFM[e.d].u} style={{ color: t.text.accent, textDecoration: 'none' }}>Итоги заседания ↗</a></div> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'baseline' }}><span style={{ fontSize: 15, fontWeight: t.weight.semibold }}>{head}</span><span style={{ fontSize: 15 }}>{ORGN[e.og]}</span><SvPill n={e.o.length} /></div>)
            : <div role="button" tabIndex={0} aria-expanded={oon} onClick={tg} onKeyDown={(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); tg(); } }} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'center', minHeight: 44, padding: '10px 0', boxSizing: 'border-box', cursor: 'pointer' }}><span style={{ fontSize: 15, fontWeight: t.weight.semibold }}>{head}</span><span style={{ fontSize: 15 }}>{ORGN[e.og]}</span><SvPill n={e.o.length} /><span style={{ flex: '1 1 auto' }} /><span aria-hidden style={{ fontSize: 13, color: t.text.accent }}>{oon ? '▾' : '▸'}</span></div>}
            {oon && <div data-orggrid="1" style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: m ? 10 : 12, padding: '6px 0 10px' }}>{e.o.map((x: any, i: number) => <OrgItem key={x.u + i} x={x} m={m} />)}</div>}
          </div>; }
          if (e.k === 'g') { const ga = gaL(e); const gk = 'g' + e.d; const gon = !!tr || ex === gk; return (
            <div key={gk} style={{ ...card(t), overflow: gon ? 'clip' : 'hidden', ...(fon && !gaL(e).length ? { opacity: 0.4 } : {}) }}>
              {!tr && <div role={ga.length ? 'button' : undefined} tabIndex={ga.length ? 0 : undefined} aria-expanded={ga.length ? gon : undefined} onClick={(ev0: any) => { if (ga.length) { dayGo((ev0.currentTarget as HTMLElement).parentElement, !gon); setGai(null); setEx(gon ? null : gk); } }} onKeyDown={(k) => { if (ga.length && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); setGai(null); setEx(gon ? null : gk); } }}
                style={{ padding: '10px 14px', minHeight: 44, cursor: ga.length ? 'pointer' : 'default', display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'center', background: gon ? `linear-gradient(${dk ? 'rgba(60,203,156,0.10)' : 'rgba(0,158,115,0.08)'}, ${dk ? 'rgba(60,203,156,0.10)' : 'rgba(0,158,115,0.08)'}), ${t.bg.base}` : 'transparent', ...(gon ? { position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 4, borderBottom: `1px solid ${t.border.subtle}`, boxShadow: `-3px -10px 0 0 ${t.bg.base}` } : {}) }}>
                <span style={{ fontSize: 15, fontWeight: t.weight.semibold }}>{head}</span>
                <span style={{ fontSize: 15 }}>Заседание Правительства РФ</span>
                <span style={{ ...(m ? { order: 3 } : {}) }}>{pill(e.g[1].replace(/^Заседание Правительства \(2026 год, (№\d+)\).*$/, '$1'), green)}</span>
                <span style={m ? { flexBasis: '100%', height: 0 } : { flex: '1 1 auto' }} />
                <span style={{ ...(m ? { order: 2 } : {}), fontSize: 13, color: ga.length ? t.text.accent : t.text.tertiary }}>{ga.length ? `Повестка: ${ga.length} ${gon ? '▾' : '▸'}` : fon ? 'нет совпадений' : (pd(e.d) < pd(today) ? 'повестка недоступна' : 'повестка еще не опубликована')}</span>
              </div>}
              {tr && !ga.length && <div style={{ padding: '10px 14px', fontSize: 14, color: t.text.secondary }}>{fon ? 'нет совпадений' : (pd(e.d) < pd(today) ? 'Повестка недоступна' : 'Повестка еще не опубликована')}</div>}
              {gon && <div>
                {ga.map((x: any, i: number) => {
                  const open = gai === gk + ':' + i;
                  const presented = x[2] || '';
                  const decisions: string[] = x[3] || [];
                  return (
                    <div key={i} style={{ borderBottom: `1px solid ${t.border.subtle}` }}>
                      <div role="button" tabIndex={0} aria-expanded={open}
                        onClick={(ev: any) => { ev.stopPropagation(); const row = ev.currentTarget.parentElement as HTMLElement; dayGo(row, !open); setGai(open ? null : gk + ':' + i); }}
                        onKeyDown={(k: any) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); k.stopPropagation(); setGai(open ? null : gk + ':' + i); } }}
                        style={{ display: 'flex', flexWrap: 'nowrap', gap: '2px 10px', padding: '8px 14px', fontSize: 14, alignItems: 'baseline', cursor: 'pointer', background: open ? (dk ? 'rgba(60,203,127,0.08)' : 'rgba(16,128,72,0.06)') : undefined }}>
                        <span style={{ fontFamily: t.font.mono, color: t.text.accent, flexShrink: 0, minWidth: '2rem' }}>{i + 1}.</span>
                        <span style={{ flex: '1 1 12rem', minWidth: 0, color: t.text.primary, overflowWrap: 'anywhere' }}>{x[0]}{x[1] ? <span style={{ color: t.text.tertiary }}> — {x[1]}</span> : null}</span>
                        <span style={{ color: t.text.tertiary, flexShrink: 0 }}>{open ? '▾' : '▸'}</span>
                      </div>
                      {open && <div data-gov-body="1" style={OBODY(t, m)}><div style={OBOX(t, m)}>
                        {presented ? <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.55, color: t.text.primary }}>{presented}</p> : null}
                        <div style={OH()}>Решения Правительства</div>
                        {decisions.map((d: string, di: number) => (
                          <p key={di} style={{ margin: di ? '6px 0 0' : 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{d}</p>
                        ))}
                      </div></div>}
                    </div>
                  );
                })}
                <div style={{ padding: '8px 14px', fontSize: 13 }}><a href={e.g[2]} style={{ color: t.text.accent, display: 'inline-block', padding: '6px 0' }}>Материалы заседания на government.ru ↗</a></div>
              </div>}
            </div>); }
          const p = e.p; const cOpen = !!ivo && ivo.startsWith(p.d); /* П4: открыта карточка — шапка заседания не закрепляется */ const a0 = (p.a || []).filter((x: any) => !!billNo(x[0])).filter(mq).filter((x: any) => zOk(x[0])); const rs0 = rsL(p); const xo = nd ? true : ex === p.d; const on = !!tr || xo || ((!!qn || fon) && a0.length + rs0.length > 0); const tgP = () => { if (nd) setPcl({ ...pcl, [p.d]: on }); else setEx(on ? null : p.d); }; const dv = DATA[p.d] ? parse(DATA[p.d]) : []; const aV = a0.map((x: any) => lv(x[0], p.d)); const dAcc = aV.filter((z: any) => z && z.ok).length; const dRej = aV.filter((z: any) => z && !z.ok).length; const dNr = dAcc + dRej > 0 ? aV.filter((z: any) => !z).length : 0; /* 18.11.2026: не рассмотрено — вопросы повестки состоявшегося дня без голосования */ const a = df === 'all' || (!tr && !xo) || fon ? a0 : df === 'nr' ? a0.filter((x: any) => !lv(x[0], p.d)) : a0.filter((x: any) => { const vv = lv(x[0], p.d); return vv && (df === 'acc') === vv.ok; }); const rs = df === 'all' || (!tr && !xo) ? rs0 : []; const nA = a.length + rs.length;
          return (
            <div key={'p' + p.d} id={'ev-' + p.d} style={{ ...(nd ? { background: t.bg.base, borderRadius: 10, border: 'none', boxShadow: 'none' } : { ...card(t) } /* 14.11.2026: без синей полосы слева — как в макете (в т.ч. в поиске) */), overflow: on ? 'visible' : 'hidden', ...(fon && !a0.length ? { opacity: 0.4 } : {}), ...(dAcc + dRej > 0 && !qn && !fon ? {} : { '--gd-fb': '0px' }), ...(tr ? { '--gd-dh': 'var(--gd-dho, 0px)' } : {}) } as any}>
              {!tr && !(nd && nA) && <div role={nA ? 'button' : undefined} tabIndex={nA ? 0 : undefined} aria-expanded={nA ? on : undefined} ref={(el: any) => { if (el && on && el.parentElement) el.parentElement.style.setProperty('--gd-dh', (cOpen ? 0 : el.offsetHeight) + 'px'); }} onClick={(ev0: any) => { if (nA) { dayGo((ev0.currentTarget as HTMLElement).parentElement, !on); tgP(); } }} onKeyDown={(k) => { if (nA && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); tgP(); } }}
                style={{ padding: nd ? '6px 12px' : '10px 14px', minHeight: nd ? 34 : 44, cursor: nA ? 'pointer' : 'default', display: 'flex', flexWrap: 'wrap', gap: '4px 10px', alignItems: 'center', background: on ? `linear-gradient(${t.fill.accentSubtle}, ${t.fill.accentSubtle}), ${t.bg.base}` : 'transparent', ...(on && !cOpen ? { position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 4, borderBottom: `1px solid ${t.border.subtle}`, boxShadow: `0 -10px 0 0 ${t.bg.base}, 0 4px 6px -4px rgba(0,0,0,.25)` } : {}) }}>{on && !cOpen && stuckFrame(t.bg.base, t.border.subtle, 16, 1, 1, t.border.subtle)}
                {!nd && <span style={{ fontSize: 15, fontWeight: t.weight.semibold }}>{head}</span>}
                <span data-plen="1" style={{ fontSize: 15, fontWeight: nd ? t.weight.semibold : undefined }}>{nd ? 'Пленарное заседание' : 'Пленарное заседание Госдумы'}</span>
                {p.s !== 'expected' && p.d === today ? pill('сегодня', blue) : null}
                {plan(p) ? <span data-plan="1">{pill('ожидается', t.text.secondary, true)}</span> : null}
                {BUDP[p.d] && (isOff(BUDP[p.d][1]) ? <a href={BUDP[p.d][1]} onClick={(k) => k.stopPropagation()} style={{ textDecoration: 'none' }}>{pill(BUDP[p.d][0], amber)}</a> : pill(BUDP[p.d][0], amber))}
                <span style={{ flex: '1 1 auto' }} />
                <span style={{ fontSize: 13, color: nA ? t.text.accent : t.text.tertiary }}>{nA ? (nd ? (on ? '▾' : '▸') : `${a.length ? `${nd ? '' : 'Повестка: '}${wN(a.length, ZPW)}` : ''}${a.length && rs.length ? ' · ' : ''}${rs.length ? wN(rs.length, PSW) : ''}${!qn && !fon && !m && DATA[p.d] ? ` · ${plv(DATA[p.d].split('\n').filter(Boolean).length)}` : ''} ${on ? '▾' : '▸'}`) : fon && (p.a || []).length ? 'нет совпадений' : (pd(p.d) < pd(today) ? 'повестка недоступна' : 'повестка еще не опубликована')}</span>
                {!nA && pd(p.d) < pd(today) && DAYS.includes(p.d) && <button onClick={(k) => { k.stopPropagation(); openDay(p.d); }} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontSize: 13, color: t.text.accent, fontFamily: t.font.family }}>Сводка дня ›</button>}
              </div>}
              {tr && !nA && !(p.a || []).length && !(fon ? 0 : (p.r || []).length) && <div data-gdnoag="1" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px', padding: '10px 14px', fontSize: 14, color: t.text.secondary }}><span>{pd(p.d) < pd(today) ? 'Повестка недоступна' : 'Повестка еще не опубликована'}</span>{pd(p.d) < pd(today) && DAYS.includes(p.d) && <button onClick={(k) => { k.stopPropagation(); openDay(p.d); }} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontSize: 13, color: t.text.accent, fontFamily: t.font.family }}>Сводка дня ›</button>}</div>}
              <Exp on={on && (!tr || (p.a || []).length > 0 || rs.length > 0)}>{() => <div style={{ borderTop: tr ? 'none' : `1px solid ${t.border.subtle}` }}>
                {dAcc + dRej + dNr > 0 && !qn && !fon && <div data-fb="1" ref={(el: any) => { const c = el && el.closest('[id^="ev-"]'); if (c) c.style.setProperty('--gd-fb', el.offsetHeight + 'px'); }} style={{ position: 'sticky', top: 'calc(var(--gd-top, 0px) + var(--gd-dh, 45px) - 1px)', zIndex: 4, background: t.bg.base, padding: m ? '8px 4px 6px' : '10px 8px 8px' }}><div style={{ display: 'flex', gap: m ? 6 : 8, alignItems: 'stretch' }}><div role="tablist" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', margin: 0, padding: 3, gap: 2, height: m ? 40 : 44, boxSizing: 'border-box', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{([['acc', dAcc, 'принято', INK[0]], ['rej', dRej, 'отклонено', dRej ? INK[1] : t.text.primary], ...(dNr > 0 ? [['nr', dNr, 'не рассм.', t.text.secondary]] : [])] as const).map(([k, n, l, c]) => <button key={k} data-df={k} role="tab" aria-selected={df === k} onClick={() => setDf(df === k ? 'all' : (k as any))} style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', minHeight: m ? 34 : 36, padding: m ? '0 4px' : '0 8px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: m ? 13.5 : 15, fontWeight: df === k ? t.weight.semibold : t.weight.regular, background: df === k ? t.bg.base : 'transparent', boxShadow: df === k ? `0 1px 3px ${t.border.default}` : 'none', color: t.text.primary }}><><b style={{ color: c }}>{n}</b> {l}</></button>)}</div></div></div>}
                {!a.length && df !== 'all' && <div style={{ padding: '10px 14px', fontSize: 14, color: t.text.secondary }}>{df === 'acc' ? 'Принятых законопроектов в повестке нет' : df === 'nr' ? 'Нерассмотренных законопроектов в повестке нет' : 'Отклоненных законопроектов в повестке нет'}</div>}
                <div data-tiles="1" style={{ display: a.length ? 'grid' : 'none', gridTemplateColumns: m ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(190px, 1fr))', gap: m ? 12 : 14, padding: m ? '12px 8px' : '14px' }}>{a.map((x: any) => { const io0 = ivo === p.d + x[0]; const io = false as boolean; /* новый вид: карточка открывается окном (NvModal), а не внутри списка */ const tapRow = () => { const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length) return; setIvo(io0 ? null : p.d + x[0]); }; const tags = ZTAG[x[0]] ? <ZTags k={x[0]} /> : null; const hv = io0 ? billVote(x[0], p.d) : null; const v = hv ? parse(DATA[hv[0]]).find((z) => z.id === hv[1]) : null; return (<div key={x[0] + x[1]} data-ivt={p.d + x[0]} style={{ minWidth: 0 }}>
                  {io && <div data-ivs="1" role="button" tabIndex={0} aria-label="Свернуть карточку" onKeyDown={(k: any) => { if (k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); setIvo(null); } }} onClick={() => setIvo(null)} title="Свернуть" style={{ cursor: 'pointer', WebkitTapHighlightColor: 'transparent', position: 'sticky', top: 'calc(var(--gd-top, 0px) + var(--gd-dh, 45px) + var(--gd-fb, 0px) + 5px)', zIndex: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '8px 12px', minWidth: 0, background: `linear-gradient(${t.fill.accentSubtle}, ${t.fill.accentSubtle}), ${t.bg.base}`, borderBottom: `1px solid ${t.border.subtle}`, boxShadow: '0 4px 6px -4px rgba(0,0,0,.25)', fontSize: 14 }}>{stuckFrame(t.bg.base, t.text.accent, 12, 1.5, 1.5, t.text.accent, m ? 6 : 10)}
                    <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, height: 24, boxSizing: 'border-box', padding: '0 8px', borderRadius: 9999, border: `1px solid ${t.border.subtle}`, background: t.bg.subtle, color: t.text.accent, fontFamily: t.font.mono, fontSize: 12.5, whiteSpace: 'nowrap' }}>{x[0]}</span>
                    {billNo(x[0]) && <span onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'inline-flex' }}><FavStar bill={billNo(x[0])!} /></span>}
                    {tchip(billType(x[0], p.d, x[2] || '', x[4] || x[1] || ''))}
                    {v && <Status b tone={v.ok ? 'success' : 'danger'}>{v.ok ? 'принят' : 'отклонен'}</Status>}
                    <span style={{ flex: m ? '1 1 0' : '1 1 12rem', minWidth: m ? '60%' : 0, overflowWrap: 'anywhere', fontWeight: t.weight.semibold, color: t.text.primary } as any}>{hlq(agShort(x[0], x[1], p.d), qn)}</span><span aria-hidden="true" style={{ marginLeft: 'auto', flexShrink: 0, alignSelf: 'center', fontSize: 12, color: t.text.accent }}>▴</span>
                  </div>}
                  {io && (x[4] || ZTAG[x[0]]) && <div onClick={tapRow} style={{ padding: '8px 12px 10px', fontSize: 14, borderBottom: `1px solid ${t.border.subtle}`, overflowWrap: 'anywhere', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as any}>{x[4] && <span style={{ color: t.text.tertiary }}>— {hlq(agFull(x), qn)}</span>}{tags}</div>}
                  {!io && (() => { const bv = billVote(x[0], p.d); const vv = bv ? parse(DATA[bv[0]]).find((z) => z.id === bv[1]) : null; const ty = billType(x[0], p.d, x[2] || '', x[4] || x[1] || ''); const sc = vv ? (vv.ok ? INK[0] : INK[1]) : t.text.tertiary; const nov = noV === p.d + x[0] ? <span style={{ fontSize: 12, padding: '1px 6px', borderRadius: 6, background: t.bg.subtle, color: t.text.secondary, whiteSpace: 'nowrap' }}>Голосования еще не было</span> : null; const chev = <span className="gd-bc" aria-hidden="true" style={{ flexShrink: 0, alignSelf: 'center', fontSize: 20, lineHeight: 1, color: t.text.tertiary, transition: 'color .15s' }}>›</span>; const num = (st: any) => <button className="gd-chip" onClick={(e) => { e.stopPropagation(); tapRow(); }} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontFamily: t.font.mono, fontSize: 13, color: bv ? t.text.accent : t.text.tertiary, whiteSpace: 'nowrap', ...st }}>{x[0]}</button>; const name = <span style={{ fontWeight: t.weight.semibold, color: t.text.primary }}>{hlq(agShort(x[0], x[1], p.d), qn)}</span>; const row = { display: 'flex', alignItems: 'flex-start', gap: m ? 10 : 14, padding: m ? '12px 12px' : '10px 14px', borderBottom: `1px solid ${t.border.subtle}`, fontSize: 14, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as any; const cw = m ? 108 : 116; const cb = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, width: cw, height: 24, boxSizing: 'border-box', padding: '0 6px', borderRadius: 9999, fontSize: 12, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as any; const left = <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, flexShrink: 0, width: cw }}><span style={{ ...cb, fontFamily: t.font.mono, fontSize: 12.5, fontWeight: 400, border: `1px solid ${t.border.subtle}`, background: t.bg.subtle, color: bv ? t.text.accent : t.text.tertiary }}>{x[0]}</span>{ty && <span style={{ ...cb, background: t.bg.subtle, color: t.text.secondary, border: `1px solid ${t.border.subtle}` }}>{ty}</span>}{vv && <span style={{ ...cb, border: `1px solid ${DK ? (vv.ok ? 'rgba(48,209,88,0.45)' : 'rgba(255,105,97,0.45)') : (vv.ok ? '#9FD6AE' : '#F0ABAB')}`, background: DK ? (vv.ok ? 'rgba(48,209,88,0.18)' : 'rgba(255,69,58,0.2)') : (vv.ok ? '#E3F4E8' : '#FDE8E8'), color: DK ? (vv.ok ? '#30D158' : '#FF6961') : (vv.ok ? '#1B7A3A' : '#C42B2B') }}>{vv.ok ? 'принят' : 'отклонен'}</span>}{nov && <span style={{ fontSize: 12, color: t.text.tertiary, lineHeight: 1.3, whiteSpace: 'normal' }}>Голосования еще не было</span>}</span>; const fav = billNo(x[0]) ? <span onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} style={{ flexShrink: 0, alignSelf: 'flex-start', marginTop: 0, display: 'inline-flex' }}><FavStar bill={billNo(x[0])!} /></span> : null; void row; void left; void chev; void num; void name; void sc; const za = vv ? (vv.total[0] || 0) : 0; const rc = vv ? (vv.ok ? INK[0] : INK[1]) : ''; const held = dAcc + dRej > 0; void nov; void fav; return (<BillTile attr={{ 'data-tile': '1', 'data-res': vv ? (vv.ok ? 'ok' : 'rej') : undefined }} rc={rc || undefined} za={vv ? za : null} ty={ty || undefined} nr={!vv && held} onClick={tapRow} title={agFull(x)} name={hlq(agShort(x[0], x[1], p.d), qn)} meta={vv ? `за: ${FRO.filter((f) => { const z = vv.fr && vv.fr[f]; return z && z.v[0] > z.size / 2; }).join(', ') || '—'}` : held ? 'голосования не было' : undefined} />);})()}
                  {(() => { const body = (mm: boolean = m) => <>{v ? <><VoteSw bn={x[0]} d={hv![0]} m={mm} /><Panel v={v!} m={mm} day={hv![0]} inl /></> : <PreVote b={billNo(x[0]) || x[0]} rd={x[2] || undefined} day={p.d} m={mm} />}<button onClick={() => setIvo(null)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 44, border: 'none', borderRadius: '0 0 10.5px 10.5px', background: t.fill.accentSubtle, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: t.weight.semibold, cursor: 'pointer' }}>Свернуть ▴</button></>; void body; const hv2 = billVote(x[0], p.d); const v2 = hv2 ? parse(DATA[hv2[0]]).find((z) => z.id === hv2[1]) : null; const ty2 = billType(x[0], p.d, x[2] || '', x[4] || x[1] || ''); const rc2 = v2 ? (v2.ok ? INK[0] : INK[1]) : t.text.accent; return <>{io0 && <NvModal onClose={() => setIvo(null)} c={rc2} m={m} k={x[0]}><div data-iv="1" data-ivk={p.d + x[0]}><div data-ivs="1" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px' }}>{v2 ? <NvRing n={String(v2.total[0] || 0)} p={(v2.total[0] || 0) / 4.5} c={rc2} size={56} /> : <NvBadge t="—" c={t.text.tertiary} size={56} />}<div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><span style={{ fontFamily: t.font.mono, fontSize: 13, color: t.text.accent }}>{x[0]}</span>{billNo(x[0]) && <FavStar bill={billNo(x[0])!} />}{ty2 && <span style={nvPill(nvStg(ty2))}>{ty2}</span>}</div><span style={{ fontSize: m ? 17 : 19, fontWeight: 700, lineHeight: 1.25, color: t.text.primary, overflowWrap: 'anywhere' }}>{agShort(x[0], x[1], p.d)}</span></div></div>{(x[4] || ZTAG[x[0]]) && <div style={{ padding: m ? '0 14px 8px' : '0 18px 10px', fontSize: 14, overflowWrap: 'anywhere' } as any}>{x[4] && <span style={{ color: t.text.secondary }}>{agFull(x)}</span>}{tags}</div>}{v2 ? <><VoteSw bn={x[0]} d={hv2![0]} m={m} /><Panel v={v2} m={m} day={hv2![0]} inl /></> : <PreVote b={billNo(x[0]) || x[0]} rd={x[2] || undefined} day={p.d} m={m} nr={dAcc + dRej > 0} />}</div></NvModal>}{false && io0 && sp && paneEl ? createPortal(<div data-panecard={x[0]}><div style={{ position: 'sticky', top: 0, zIndex: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '10px 14px', background: `linear-gradient(${t.fill.accentSubtle}, ${t.fill.accentSubtle}), ${t.bg.base}`, borderBottom: `1px solid ${t.border.subtle}` }}><span style={{ fontFamily: t.font.mono, fontSize: 13, color: t.text.accent }}>{x[0]}</span>{billNo(x[0]) && <FavStar bill={billNo(x[0])!} />}{tchip(billType(x[0], p.d, x[2] || '', x[4] || x[1] || ''))}{v && <Status b tone={v.ok ? 'success' : 'danger'}>{v.ok ? 'принят' : 'отклонен'}</Status>}<span style={{ flex: '1 1 100%', order: 9, fontSize: 17, fontWeight: t.weight.semibold, color: t.text.primary, lineHeight: 1.3 }}>{agShort(x[0], x[1], p.d)}</span><button aria-label="Закрыть карточку" title="Закрыть" onClick={() => setIvo(null)} style={{ marginLeft: 'auto', width: 32, height: 32, borderRadius: 9999, border: `1px solid ${t.border.default}`, background: t.bg.base, color: t.text.secondary, fontSize: 18, lineHeight: 1, cursor: 'pointer' }}>×</button></div>{(x[4] || ZTAG[x[0]]) && <div style={{ padding: '8px 14px 10px', fontSize: 14, borderBottom: `1px solid ${t.border.subtle}`, overflowWrap: 'anywhere' }}>{x[4] && <span style={{ color: t.text.tertiary }}>{agFull(x)}</span>}{tags}</div>}{body()}</div>, paneEl) : null}</>; })()}
                </div>); })}</div>
                {!qn && !fon && <ProcBlk p={p} m={m} />}
                {rs.length > 0 && <ResList p={p} rs={rs} m={m} ivo={ivo} setIvo={setIvo} qn={qn} />}
                <DaySrc p={p} />
              </div>}</Exp>
            </div>);
        })()}</div>; if (dv) return ev.map((e: any) => one(e));
          const gk = (e: any) => (e.k === 'p' ? 'gd' : e.k === 'g' ? 'gov' : e.k === 'o' ? e.og : '');
          const cn = evN;
          const auto = !!qn || fon || osub; /* 16.11.2026: выбран не каждый орган — дни раскрыты, все подряд */
          const svc = (s: string): [string, string, string][] => []; /* 12.11.2026: блоки «Работа в комитетах» / «Работа в регионах» убраны */
          const real = ev.filter((e: any) => e.k !== 'r' && !(e.k === 'p' && plan(e.p)) && !(e.k === 'g' && gPlan(e.g))); /* 16.11.2026: строки «ожидается» в списке не нужны (решение владельца) — запланированное видно только отметкой в сетке */
          const ntOf = (s: string) => (OGNT[s] || []).filter((x: any) => cof(x.o));
          const ds: string[] = sd ? [sd] : Array.from(new Set<string>([...real.map((e: any) => e.d), ...Object.keys(OGNT).filter((d) => ntOf(d).length)])).sort((a, b) => +pd(b) - +pd(a));
          const days = ds.map((s) => ({ s, es: real.filter((e: any) => e.d === s), sv: svc(s) })).filter((x) => x.es.length > 0 || ntOf(x.s).length > 0 || (!!sd && x.sv.length > 0));
          if (!days.length) return ev.length ? <div style={{ ...card(t), padding: '14px 16px', color: t.text.secondary }}>{auto ? 'Ничего не найдено' : sd ? 'В этот день событий нет' : 'Событий нет'}</div> : null;
          const dOn = (s: string) => (s in dyo ? dyo[s] : auto || !!sd); /* 14.11.2026: выбранный в календаре день открыт сразу, со всеми органами */
          /* 18.11.2026 (решение владельца, «вариант 2»): в дне органы собраны в группы; открыта одна — первая непустая, нажатие на другую открывает ее и закрывает прежнюю; в поиске и при фильтре органов открыты все */
          const swG = swGR; const gOn = (s: string, gid: string, first: string) => (s + '|g:' + gid in tro ? tro[s + '|g:' + gid] : auto && !!first); /* 18.11.2026 (замечание владельца): день открывается закрытыми группами, сам ничего не разворачивается; в поиске и при фильтре органов открыты все */
          const clr = (s: string, k?: string) => { if ((!k || k === 'gd') && ivo && ivo.startsWith(s)) setIvo0(null); if ((!k || k === 'gov') && typeof gai === 'string' && gai.startsWith('g' + s + ':')) setGai(null); setDf('all'); };
          const tgD = (s: string) => { const o = dOn(s); if (o) { const n: Record<string, boolean> = {}; Object.keys(tro).forEach((q) => { if (!q.startsWith(s + '|')) n[q] = tro[q]; }); setTro(n); clr(s); if (pcl[s]) { const c = { ...pcl }; delete c[s]; setPcl(c); } } /* 14.11.2026: открыт один день — при открытии другого прежний сворачивается (кроме поиска и фильтров, где дни открыты все) */
            if (!o && !auto) { const cl: string[] = days.map((x: any) => x.s).filter((d: string) => d !== s && dOn(d)); if (cl.length) { const n: Record<string, boolean> = { ...dyo }; cl.forEach((d) => { n[d] = false; }); n[s] = true; setDyo(n); const tr: Record<string, boolean> = {}; Object.keys(tro).forEach((q) => { if (!cl.some((d) => q.startsWith(d + '|'))) tr[q] = tro[q]; }); setTro(tr); softTo(`[data-day="${s}"]`); return; } }
            setDyo({ ...dyo, [s]: !o }); if (!o) softTo(`[data-day="${s}"]`); };
          /* «Свернуть день» из закреплённой шапки: день закрывается, экран плавно возвращается к его заголовку */
          /* свернуть орган из закреплённой строки: если его заголовок ушёл вверх, экран плавно возвращается к нему */
          const dayClose0 = (s: string, k: string) => { const go = () => { const el = document.querySelector(`[data-day="${s}"] [data-daygrp="${k}"]`) as HTMLElement | null; if (!el) return; const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const r = el.getBoundingClientRect(); if (r.top < top) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - top - 8), behavior: 'smooth' }); }; requestAnimationFrame(go); };
          dayClose = (s: string) => { if (dOn(s)) tgD(s); const go = () => { const el = document.querySelector(`[data-day="${s}"]`) as HTMLElement | null; if (!el) return; const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const r = el.getBoundingClientRect(); if (r.top < top) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - top - 8), behavior: 'smooth' }); }; requestAnimationFrame(go); }; /* 14.11.2026: при сворачивании дня подводим к нему только если шапка ушла вверх, один раз */
          const tgG = (s: string, gid: string, gs: { gid: string; ks: string[] }[]) => { const first = gs[0].gid; const o = gOn(s, gid, first); const kk = (g: string) => (gs.find((x) => x.gid === g) || { ks: [] as string[] }).ks;
            const dropP = (ks2: string[]) => { if (ks2.includes('gd') && pcl[s]) { const c = { ...pcl }; delete c[s]; setPcl(c); } };
            if (o) { delete swG.current[s + '|g:' + gid]; kk(gid).forEach((k) => clr(s, k)); dropP(kk(gid)); setTro({ ...tro, [s + '|g:' + gid]: false }); dayClose0(s, gid); return; }
            const n: Record<string, boolean> = { ...tro, [s + '|g:' + gid]: true }; const sw = !auto && gs.some((x) => x.gid !== gid && gOn(s, x.gid, first));
            delete swG.current[s + '|g:' + gid];
            if (!auto) gs.filter((x) => x.gid !== gid && gOn(s, x.gid, first)).forEach((x) => { n[s + '|g:' + x.gid] = false; swG.current[s + '|g:' + x.gid] = true; x.ks.forEach((k) => clr(s, k)); dropP(x.ks); }); /* прежняя группа убирается сразу, без анимации: иначе заголовок новой уезжает во время сворачивания и экран «прыгает» */
            setTro(n); requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector(`[data-day="${s}"] [data-daygrp="${gid}"]`) as HTMLElement | null; if (!el) return; const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const r = el.getBoundingClientRect(); if (Math.abs(r.top - top - 8) > 2 && (sw || r.top > window.innerHeight * 0.62 || r.top < top)) window.scrollTo({ top: window.scrollY + r.top - top - 8, behavior: 'auto' }); })); };
          /* 12.11.2026: открытый день/орган, если его шапка в нижней половине экрана, плавно поднимается под закреплённую панель */
          const softTo = (sel: string) => requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector(sel) as HTMLElement | null; if (!el) return; const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gd-top')) || 0) * GZ; const r = el.getBoundingClientRect(); if (r.top > window.innerHeight * 0.62 || r.top < top) window.scrollTo({ top: window.scrollY + r.top - top - 8, behavior: 'smooth' }); })); /* 14.11.2026: день раскрывается на месте; плавный подвод — только если он у самого низа экрана или ушёл вверх */
          const kd = (f: () => void) => (k: any) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); f(); } };
          return days.map(({ s, es, sv }) => { const d = pd(s); const dO = dOn(s); const ks = COK.filter((k) => es.some((e: any) => gk(e) === k) || (k === 'gd' && sv.length > 0)); const gs = ORGG.map(([gid, gn, os]) => { const kk = os.filter((o) => ks.includes(o)); return { gid, gn, ks: kk, n: kk.reduce((q: number, k: string) => q + es.filter((e: any) => gk(e) === k).reduce((a: number, e: any) => a + cn(e), 0) + (k === 'gd' ? sv.length : 0), 0) }; }).filter((x) => x.ks.length); return <div key={'day' + s} data-day={s} data-dayopen={dO ? '1' : undefined} style={{ ...card(t), padding: 0, overflow: 'visible', ...(!dO && es.some((e: any) => (e.k === 'p' && plan(e.p)) || (e.k === 'g' && gPlan(e.g))) ? { borderStyle: 'dashed', borderColor: t.text.tertiary, boxShadow: 'none' } : {}) }}>
            <div data-dayhdr="1" role="button" tabIndex={0} aria-expanded={dO} onClick={() => tgD(s)} onKeyDown={kd(() => tgD(s))} style={{ display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: '4px 10px', minHeight: m ? 52 : 46, padding: '8px 14px', boxSizing: 'border-box', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as any}>
              <span data-dayhl="1" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', flex: '1 1 0', minWidth: 0 }}>
              <span style={{ fontSize: m ? 16 : 15, fontWeight: t.weight.semibold, color: dO ? t.text.accent : t.text.primary }}>{`${d.getDate()} ${MON[d.getMonth()]}, ${WDL[d.getDay()]}`}</span>
              {s === today && pill('сегодня', blue)}
              {es.some((e: any) => (e.k === 'p' && plan(e.p)) || (e.k === 'g' && gPlan(e.g))) && <span data-plan="1">{pill('ожидается', t.text.secondary, true)}</span>}
              <span data-dayorgs="1" data-dayorgs-hidden={dO ? '1' : undefined} aria-hidden={dO || undefined} style={{ flex: '1 0 100%', minWidth: 0, display: 'grid', gridTemplateRows: dO ? '0fr' : '1fr', opacity: dO ? 0 : 1, marginTop: dO ? -4 : 0, transition: 'grid-template-rows .28s ease, opacity .22s ease, margin-top .28s ease', fontSize: m ? 14 : 13, color: t.text.tertiary /* 15.11.2026: органы — всегда второй строкой под датой; 19.11.2026: у раскрытого дня строка плавно уходит (ниже — те же группы списком) и плавно возвращается при сворачивании */ }}><span style={{ overflow: 'hidden', minHeight: 0 }}>{gs.map((x) => ORGGS[x.gid]).join(' · ')}</span></span>
              </span>
              <span aria-hidden style={{ flex: 'none', fontSize: 20, lineHeight: 1, color: dO ? t.text.accent : t.text.tertiary, transition: 'transform .2s', transform: dO ? 'rotate(90deg)' : 'none' }}>›</span>
            </div>
            <Exp on={dO}>{() => <div data-daybody="1" style={{ display: 'flex', flexDirection: 'column', gap: 0 /* 19.11.2026: строки групп плотнее */, padding: m ? '0 6px 6px' : '0 8px 6px' }}>
              {gs.map(({ gid, gn, ks: gks, n: gn0 }) => { const op = gOn(s, gid, gs[0].gid); const gcl = grpCol(gid, dk); return <div key={gid} data-daygrp={gid} style={{ background: 'transparent', overflow: 'visible' }}>
                <div data-grphdr="1" role="button" tabIndex={0} aria-expanded={op} onClick={() => tgG(s, gid, gs)} onKeyDown={kd(() => tgG(s, gid, gs))} ref={(el: any) => { /* высота закреплённой строки группы — для вкладок и шапки карточки ниже */ if (el && el.parentElement) { el.parentElement.style.setProperty('--gd-dh', (op ? el.offsetHeight : 0) + 'px'); el.parentElement.style.setProperty('--gd-gh', (op ? el.offsetHeight : 0) + 'px'); } }} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px', minHeight: m ? 36 : 32, padding: '2px 6px', boxSizing: 'border-box', cursor: 'pointer', fontSize: m ? 16 : 15, fontWeight: t.weight.semibold, color: op ? t.text.accent : t.text.primary, WebkitTapHighlightColor: 'transparent', ...(op ? { position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 5, background: t.bg.base, boxShadow: `0 -4px 0 0 ${t.bg.base}` } : {}) } as any}>
                  <i aria-hidden data-grpmark={gid} style={{ width: 9, height: 9, borderRadius: 2, flex: 'none', background: gcl }} />
                  <span style={{ flex: '1 1 10rem', minWidth: 0 }}>{ORGGS[gid]}</span>
                  {gn0 > 0 && <SvPill n={gn0} />}
                  <span aria-hidden style={{ flex: 'none', fontSize: 20, lineHeight: 1, fontWeight: 400, color: op ? t.text.accent : t.text.tertiary, transition: 'transform .2s', transform: op ? 'rotate(90deg)' : 'none' }}>›</span>
                </div>
                {!op && swG.current[s + '|g:' + gid] ? null : <Exp on={op}>{() => <div data-grpbody={gid} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: m ? '0 4px 6px' : '0 8px 8px' }}>
                  {gks.map((k) => { const ek = es.filter((e: any) => gk(e) === k); const n = ek.reduce((q: number, e: any) => q + cn(e), 0) + (k === 'gd' ? sv.length : 0); const ge = k === 'gov' ? ek.find((e: any) => e.k === 'g') || null : null;
                    const sub = k === 'sf' && SFM[s] ? ((String(SFM[s].t).match(/(\d+)-е заседание/) || [])[1] ? `${String(SFM[s].t).match(/(\d+)-е заседание/)![1]}-е заседание` : '') : k === 'gov' ? [ek.some((e: any) => e.k === 'g') ? 'заседание' : '', orgKinds(ek.filter((e: any) => e.k === 'o'))].filter(Boolean).join(' · ') : orgKinds(ek);
                    return <div key={k} data-dayorg={k} style={{ display: 'flex', flexDirection: 'column', gap: 8, '--gd-dh': 'calc(var(--gd-gh, 0px) + var(--gd-ol, 0px))', '--gd-dho': 'calc(var(--gd-gh, 0px) + var(--gd-ol, 0px))' } as any /* 19.11.2026: всё закреплённое внутри органа (вкладки, шапки) — ниже строки группы и капсулы органа */}>
                      {/* 19.11.2026: подпись органа — всегда, у каждого органа группы (и у Госдумы в «Парламенте», и у единственного органа группы, например Минтранс) */ <div data-orglbl={k} ref={(el: any) => { if (el && el.parentElement) el.parentElement.style.setProperty('--gd-ol', el.offsetHeight + 'px'); }} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 2px 2px', position: 'sticky', top: 'calc(var(--gd-top, 0px) + var(--gd-gh, 0px) - 1px)', zIndex: 4, background: t.bg.base, boxShadow: `0 -6px 0 0 ${t.bg.base}` } as any /* 19.11.2026: капсула органа прилипает под строкой группы, пока на экране его карточки; следующая сменяет её */}><span aria-hidden style={{ flex: 1, height: 1, background: t.border.default }} /><span data-orgcap="1" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 14px', borderRadius: 9999, fontSize: m ? 15 : 14, fontWeight: t.weight.semibold, color: t.text.primary, background: nvMix(orgCol(k, dk), 16), border: `1px solid ${nvMix(orgCol(k, dk), 50)}` }}>{k === 'sf' && SFM[s] && !sub ? SFM[s].t : CON[k]}{sub && k === 'sf' ? <span data-orgsub="1" style={{ fontWeight: 400, color: t.text.secondary }}>· {sub}</span> : null}{ge && pill(ge.g[1].replace(/^Заседание Правительства \(2026 год, (№\d+)\).*$/, '$1'), green)}</span><span aria-hidden style={{ flex: 1, height: 1, background: t.border.default }} /></div>}
                      {k === 'gd' && BUDP[s] && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginLeft: 4 }}>{pill(BUDP[s][0], amber)}{isOff(BUDP[s][1]) && <a href={BUDP[s][1]} style={{ textDecoration: 'none' }}>{pill(BUDP[s][0] + ' ↗', amber)}</a>}</div>}
                      {k === 'gd' ? <>{ek.map((e: any) => one(e, true, false, true))}{sv.map(([c, l, r]) => <div key={c} data-daysvc={c} style={{ ...card(t), boxShadow: 'none', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', minHeight: 44, padding: '10px 14px', boxSizing: 'border-box', fontSize: 15, color: t.text.primary }}><span style={{ fontWeight: t.weight.semibold }}>{l}</span>{r && <span style={{ fontVariantNumeric: 'tabular-nums', color: t.text.secondary }}>{r}</span>}<span style={{ flex: '1 1 auto' }} />{pill('по распорядку', c === 'r' ? regD : comD, true)}</div>)}</> : ek.map((e: any) => one(e, true, true))}
                    </div>; })}
                </div>}</Exp>}
              </div>; })}
              {ntOf(s).length > 0 && <div data-orgnotext="1" data-orgdoc="1" style={{ ...card(t), boxShadow: 'none', padding: m ? '10px 12px' : '12px 14px', margin: m ? '6px 4px 4px' : '8px 8px 4px' }}><div style={NVH()}>Документ и даты</div><p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.secondary }}>Также опубликовано без текста: {ntOf(s).map((x: any) => orgNo(x) || [x.k || x.kind, x.st || x.t].filter(Boolean).join(' ')).filter(Boolean).join(', ')}</p></div>}
            </div>}</Exp>
          </div>; }); })()}
      </div>
      </div>; };
  return (
    <div>
      {/* по макету: на телефоне месяц переключается стрелками внутри карточки календаря */}
      <style>{'.gd-pane:empty{display:none}' + (m ? '' : '[data-calwrap]:has(.gd-pane:not(:empty)) [data-calcol]{display:none!important}')}</style>
      {/* 16.11.2026: на телефоне над списком дней — строка месяца, как во «Вступают в силу»; сетка — в окне у кнопки */}
      {m && !fon && !qn && (() => { const ix = cks.indexOf(cm); const pv = ix > 0 ? cks[ix - 1] : null; const nx = ix >= 0 && ix < cks.length - 1 ? cks[ix + 1] : null; const nb = (dis: boolean) => ({ width: 34, height: 34, padding: 0, border: 'none', borderRadius: 9, background: 'transparent', color: t.text.secondary, fontSize: 20, lineHeight: 1, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.3 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: t.font.family }) as const;
        return <div data-calmrow="1" style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '2px 0 10px' }}><button aria-label="Предыдущий месяц" disabled={!pv} onClick={() => pv && setCm(pv)} style={nb(!pv)}>‹</button><span style={{ flex: 1, textAlign: 'center', fontSize: 15, fontWeight: 700, color: t.text.primary, whiteSpace: 'nowrap' }}>{lmname(cm)}</span><button aria-label="Следующий месяц" disabled={!nx} onClick={() => nx && setCm(nx)} style={nb(!nx)}>›</button>{cm !== ck(now) && <button onClick={() => { setCm(ck(now)); setSd(null); }} style={{ height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${t.text.accent}`, background: 'transparent', color: t.text.accent, fontFamily: t.font.family, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Текущий месяц</button>}</div>; })()}
      {m && co && <div data-calback="1" onClick={() => calGo(false)} style={{ position: 'fixed', inset: 0, zIndex: 50 }} />}
      <div data-calwrap="1" style={!m ? { display: 'flex', gap: 20, alignItems: 'flex-start' } : undefined}>
      <div data-calcol="1" ref={colR} onClickCapture={m ? (e: any) => { if (coR.current && e.target && e.target.closest && e.target.closest('[data-calgrid] [role=button]')) { if (lgk) { /* 17.11.2026: выбран цвет в легенде и нажат день — в списке остается только этот орган (обычный фильтр органов, сбрасывается как и он) */ setCOF(lgk === 'pl' || lgk === 'plx' || lgk === 'bud' ? ['gd'] : lgk === 'gov' ? ['gov'] : (ORGG.find((q) => q[0] === lgk)?.[2] || [lgk]).filter((o) => o !== 'gd')); } setTimeout(() => calGo(false), 140); } } : undefined} style={m ? { position: 'fixed', right: 12, bottom: 'calc(140px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))', width: 'min(344px, calc(100vw - 24px))', maxHeight: 'calc(100svh - 150px - 100px - max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))', overflowY: 'auto', overscrollBehavior: 'contain', zIndex: 51, visibility: co ? 'visible' : 'hidden', pointerEvents: co ? 'auto' : 'none', transformOrigin: 'calc(100% - 26px) calc(100% + 44px)', filter: DK ? 'drop-shadow(0 14px 30px rgba(0,0,0,.7))' : 'drop-shadow(0 14px 30px rgba(0,0,0,.24))' } : fon || !!qn ? { display: 'none' } : { flex: '0 0 360px', maxWidth: 360, minWidth: 0, overflowX: 'hidden', position: 'sticky', top: 'calc(var(--gd-top, 0px) + 8px)', maxHeight: 'calc(100vh - var(--gd-top, 0px) - 16px)', overflowY: 'auto', alignSelf: 'flex-start' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: m ? 0 : 6 }}>{[cm].map((k) => grid(new Date(+k.slice(3), +k.slice(0, 2) - 1, 1)))}</div>
      {m && (() => { /* 17.11.2026 (макет владельца): кнопка «Что значат цвета?» в окне календаря: раскрывается легенда, нажатие на позицию подсвечивает дни с такой отметкой; календарь сверху сужается */
        const sw = (k: string): React.CSSProperties => k === 'plx' ? { boxSizing: 'border-box', border: `1.5px solid ${blue}` } : { background: k === 'pl' ? blue : k === 'bud' ? amber : k === 'gov' ? green : grpCol(k, dk) };
        const G1: [string, string][] = [['pl', 'Пленарное заседание'], ['plx', 'Ожидается'], ['bud', 'Рассмотрение бюджета']]; const G2: [string, string][] = [['gov', 'Заседание Правительства'], ...ORGG.map(([g]) => [g, ORGGS[g]] as [string, string])];
        let n = 0; const chip = ([k, l]: [string, string]) => { const on = lgk === k; const i = n++; return <button key={k} type="button" data-lgi={k} aria-pressed={on} onClick={() => setLgk(on ? null : k)} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minHeight: lgCm ? 20 : 24, padding: lgCm ? '0 8px 0 6px' : '0 10px 0 8px', border: `1px solid ${on ? blue : 'transparent'}`, borderRadius: 999, background: on ? nvMix(blue, 14) : t.bg.subtle, color: t.text.primary, fontFamily: t.font.family, fontSize: lgCm ? 11.5 : 12.5, fontWeight: on ? 600 : 400, lineHeight: 1.2, whiteSpace: 'nowrap', cursor: 'pointer', WebkitTapHighlightColor: 'transparent', transition: 'background .15s, border-color .15s' }}><i style={{ flex: 'none', width: 16, height: 6, borderRadius: 2, display: 'block', ...sw(k) }} />{l}</button>; };
        const gt = { fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: t.text.tertiary } as const;
        return <div data-lgcard="1" style={{ ...card(t), boxSizing: 'border-box', margin: '8px 0 0', overflow: 'hidden', width: '100%' }}>
          <button type="button" data-lgbar="1" aria-expanded={lgo} onClick={() => lgToggle()} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 34, padding: '0 12px', border: 'none', background: 'transparent', color: t.text.primary, fontFamily: t.font.family, fontSize: 14.5, fontWeight: 600, textAlign: 'left', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
            <span aria-hidden style={{ display: 'inline-flex', gap: 3, flex: 'none' }}>{['pl', 'bud', 'gov', 'par', 'pg', 'eco'].map((k) => <i key={k} style={{ width: 14, height: 6, borderRadius: 2, display: 'block', ...sw(k) }} />)}</span>
            <span>Что значат цвета?</span><span aria-hidden style={{ marginLeft: 'auto', color: blue, fontSize: 12, transition: 'transform .28s cubic-bezier(.3,1.2,.4,1)', transform: lgo ? 'rotate(180deg)' : 'none' }}>▾</span></button>
          <div style={{ display: 'grid', gridTemplateRows: lgo ? '1fr' : '0fr' }}><div style={{ overflow: 'hidden', minHeight: 0 }}><div ref={lgIn} style={{ padding: '0 12px 6px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: lgCm ? 2 : 4 }}>
            <span style={{ ...gt, marginRight: 2 }}>Госдума</span>{G1.map(chip)}<span aria-hidden style={{ flexBasis: '100%', height: 0 }} />
            <span style={{ ...gt, marginRight: 2 }}>Другие органы</span>{G2.map(chip)}</div></div></div></div>; })()}
      {!m && PEND.length > 0 && <div data-pendline="1" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: t.text.secondary, margin: m ? '-2px 4px 10px' : '0 2px 8px' }}><span aria-hidden style={{ width: 7, height: 7, borderRadius: 4, flex: 'none', background: DK ? '#FFD60A' : '#E0A100' }} />{pendTxt(PEND)}</div>}
      <div style={{ display: m ? 'none' : 'flex', alignItems: 'flex-start', gap: 8, marginBottom: inf ? 8 : m ? 16 : 4, transition: 'margin .25s ease' }}>
        <div data-legend="1" style={{ flex: 1, minWidth: 0, display: m ? 'flex' : 'grid', ...(m ? { flexDirection: 'column', alignItems: 'flex-start' } : { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', columnGap: 10, alignItems: 'start' }), gap: m ? 8 : 4, fontSize: m ? 12.5 : 12, lineHeight: '16px', color: t.text.secondary, paddingTop: m ? 6 : 4 }}>
        {/* 14.11.2026: на телефоне пункты легенды идут в строку с переносом, а не столбиком — блок занимает 3–4 строки вместо 12 */}
        <div style={{ display: 'flex', flexDirection: m ? 'row' : 'column', flexWrap: m ? 'wrap' : undefined, alignItems: m ? 'center' : 'flex-start', gap: m ? '4px 12px' : 4, minWidth: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: t.text.tertiary, ...(m ? { flex: '0 0 100%' } : {}) }}>Госдума</span>
        {lg(<i data-lg="pl" style={{ width: 14, height: 6, borderRadius: 1.5, display: 'inline-block', background: blue }} />, 'Пленарное заседание')}
        {lg(<i data-lg="bud" style={{ width: 14, height: 6, borderRadius: 1.5, display: 'inline-block', background: amber }} />, 'Рассмотрение бюджета')}
        {lg(<i data-lg="plx" style={{ width: 14, height: 6, borderRadius: 1.5, display: 'inline-block', boxSizing: 'border-box', border: `1.5px solid ${blue}` }} />, 'Ожидается')}
        </div>
        <div style={{ display: 'flex', flexDirection: m ? 'row' : 'column', flexWrap: m ? 'wrap' : undefined, alignItems: m ? 'center' : 'flex-start', gap: m ? '4px 12px' : 4, minWidth: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: t.text.tertiary, ...(m ? { flex: '0 0 100%' } : {}) }}>Другие органы</span>
        {lg(<i data-lg="gov" style={{ width: 14, height: 6, borderRadius: 1.5, display: 'inline-block', background: green }} />, 'Заседание Правительства')}
        {ORGG.map(([g, n]) => <span key={g} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><i data-lg={g} style={{ width: 14, height: 6, borderRadius: 1.5, display: 'inline-block', background: grpCol(g, dk) }} />{ORGGS[g]}</span>)}
        </div>
        </div>
        {m && wb(true)}
      </div>
      <div style={{ display: 'grid', gridTemplateRows: inf ? '1fr' : '0fr', opacity: inf ? 1 : 0, transition: 'grid-template-rows .3s ease, opacity .3s ease, margin .3s ease', marginBottom: inf ? 16 : 0 }}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div style={{ padding: '10px 14px', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}`, fontSize: 13, lineHeight: 1.5, color: t.text.secondary, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div>Рассмотрение бюджета: дни, когда в повестке федеральный бюджет.</div>
            <div>Правительство РФ: на заседании принимают постановления и распоряжения.</div>
            <div>Пленарное заседание: депутаты голосуют в зале.</div>
            <div>Контурная отметка и «ожидается»: заседание запланировано, итогов еще нет.</div>
            <div>Цвет клетки: чем он плотнее, тем больше в этот день голосований и документов.</div>
            {ORG.length > 0 && <div>Совет Федерации, Минфин, Минтруд, Минюст, Банк России: у каждого органа свой цвет — заседания, приказы, указания и разъяснения.</div>}
          </div>
        </div>
      </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', flex: '1 1 0', minWidth: 0 }}>{fon || !!qn ? (() => { const L = [...cks].reverse().map((k) => evList(k, true)).filter(Boolean); const nQ = qn ? [...cks].reduce((s: number, k: string) => s + evOf(k).filter(evHit).reduce((a: number, e: any) => a + evN(e), 0), 0) : 0; return <>{qn && !fon && <div style={{ flex: '1 1 100%', fontSize: 14, color: t.text.secondary }}>Найдено по запросу: <b style={{ color: t.text.primary }}>{nQ}</b></div>}{L.length ? L : <div style={{ flex: '1 1 100%', ...card(t), padding: '14px 16px', color: t.text.secondary }}>Ничего не найдено</div>}</>; })() : osub && !sd ? <div data-orgfeed="1" style={{ flex: '1 1 100%', minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 12 }}>{(() => { const L = [...cks].reverse().map((k) => evList(k, false, true)).filter(Boolean); return L.length ? L : <div style={{ flex: '1 1 100%', ...card(t), padding: '14px 16px', color: t.text.secondary }}>У выбранных органов событий нет</div>; })()}</div> : [cm].map((k) => evList(k))}</div>
      {wideP && <div ref={setPaneEl} className="gd-pane" data-cardpane="1" style={{ flex: '0 0 58%', maxWidth: 860, minWidth: 0, position: 'sticky', top: 'calc(var(--gd-top, 0px) + 8px)', maxHeight: 'calc(100vh - var(--gd-top, 0px) - 16px)', overflowY: 'auto', alignSelf: 'flex-start', ...card(t), border: `1.5px solid ${t.text.accent}`, padding: 0 } as any} />}
      </div>
    </div>);
}

function CalFab({ t, on }: { t: any; on: boolean }) {
  /* 17.11.2026: появляется и исчезает так же плавно, как кнопка «Наверх» */
  return <button type="button" data-calfab="1" aria-label="Календарь" title="Календарь" tabIndex={on ? 0 : -1} aria-hidden={!on} onClick={() => window.dispatchEvent(new Event('gd-calfab'))} style={{ position: 'fixed', right: 12, bottom: 'calc(78px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))', zIndex: 52, width: 44, height: 44, padding: 0, borderRadius: 9999, opacity: on ? 1 : 0, visibility: on ? 'visible' : 'hidden', pointerEvents: on ? 'auto' : 'none', transform: on ? 'translateY(0) scale(1)' : 'translateY(6px) scale(0.92)', transition: on ? 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 0s' : 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 280ms', willChange: 'opacity, transform', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: DK ? 'rgba(44,44,46,0.88)' : 'rgba(255,255,255,0.9)', border: `1px solid ${t.border.default}`, boxShadow: DK ? '0 4px 14px rgba(0,0,0,0.55)' : '0 4px 14px rgba(0,0,0,0.14)', WebkitTapHighlightColor: 'transparent' } as any}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={t.text.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17h.01M12 17h.01" /></svg></button>;
}
function ToTop({ t, cal, my }: { t: any; cal?: boolean; my?: boolean }) {
  const [sh, setSh] = useState(false); const [kb, setKb] = useState(false);
  useEffect(() => { const se = () => document.scrollingElement || document.documentElement; const f = () => { setSh(Math.max(se().scrollTop, window.scrollY || 0) > 10); }; const fi = (e: any) => { const g = e.target as HTMLElement; if (g && (g.tagName === 'INPUT' || g.tagName === 'TEXTAREA')) setKb(true); }; const fo = () => setKb(false); f(); window.addEventListener('scroll', f, { passive: true }); const fc = () => setTimeout(f, 120); document.addEventListener('click', fc); document.addEventListener('focusin', fi); document.addEventListener('focusout', fo); return () => { window.removeEventListener('scroll', f); document.removeEventListener('click', fc); document.removeEventListener('focusin', fi); document.removeEventListener('focusout', fo); }; }, []);
  const on = sh && !kb;
  return <button data-totop="1" aria-label="Наверх" title="Наверх" tabIndex={on ? 0 : -1} onClick={() => { anchorGen++; window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ position: 'fixed', right: cal ? 12 : 12, bottom: `calc(${cal ? 130 : my ? 142 : 78}px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))` /* 21.11.2026: на страницах со звёздочкой «Мои интересы» кнопка «Наверх» стоит над ней */, zIndex: 49, width: 44, height: 44, padding: 2, border: 'none', background: 'transparent', cursor: 'pointer', opacity: on ? 1 : 0, visibility: on ? 'visible' : 'hidden', pointerEvents: on ? 'auto' : 'none', transform: on ? 'translateY(0) scale(1)' : 'translateY(6px) scale(0.92)', transition: on ? 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 0s' : 'opacity 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1), visibility 0s linear 280ms', willChange: 'opacity, transform', WebkitTapHighlightColor: 'transparent' }} className="gtt"><style>{'@media (prefers-reduced-motion: reduce){.gtt{transition:none!important;transform:none!important}}'}</style>
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 9999, background: DK ? 'rgba(44,44,46,0.88)' : 'rgba(255,255,255,0.9)', border: `1px solid ${t.border.default}`, boxShadow: DK ? '0 2px 8px rgba(0,0,0,0.5)' : '0 2px 8px rgba(0,0,0,0.12)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as any}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.text.accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
    </span></button>;
}
/* Кэши по всем дням (agShort, plainBill, fullT) пересчитываются после подгрузки месяца. */
if (GDX) GDX.onMerge = () => { SHB = null; PLB = null; ftDone = false; PEND = calcPend(); };
function CalendarApp() {
  const gk: any = useGT0();
  const [tho, setTho] = useState<string | null>(THO0);
  useEffect(() => { if (!TG) return; const f = () => { let own = null; try { own = sessionStorage.getItem('gd_theme'); } catch (e) {} if (!own) setTho(TG.colorScheme === 'dark' ? 'dark' : 'light'); }; try { TG.onEvent('themeChanged', f); } catch (e) {} return () => { try { TG.offEvent('themeChanged', f); } catch (e) {} }; }, []);
  useEffect(() => { if (TG) return; const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null; if (!mq) return; const f = () => { setTho(null); try { sessionStorage.removeItem('gd_theme'); } catch (e) {} }; mq.addEventListener ? mq.addEventListener('change', f) : (mq as any).addListener(f); return () => { mq.removeEventListener ? mq.removeEventListener('change', f) : (mq as any).removeListener(f); }; }, []);
  setPal(tho ? tho === 'dark' : !!gk && gk.kind === 'dark');
  useEffect(() => { if (!TG) return; const c = DK ? '#000000' : '#FFFFFF'; try { TG.setHeaderColor(c); TG.setBackgroundColor(c); if (TG.setBottomBarColor) TG.setBottomBarColor(c); } catch (e) {} });
  const t = useGrokTheme(); useZS(); const dv = useGDV();
  const [filter, setFilter] = useState<'all' | 'acc' | 'rej'>('all');
  const [q, setQ] = useState(''); const [cq, setCq] = useState(URLF && QS ? QS.get('q') || '' : ''); /* 14.11.2026: поле поиска печатает сразу, а список фильтруется после паузы 180 мс — набор не подтормаживает */ const [cqIn, setCqIn] = useState(cq); const cqT = useRef<any>(null); const typeQ = (v: string) => { setCqIn(v); clearTimeout(cqT.current); if (!v) { setCq(''); return; } cqT.current = setTimeout(() => setCq(v), 180); }; useEffect(() => () => clearTimeout(cqT.current), []); zClrQ = () => {}; CQ = normQ(cq.trim()); useCOF();
  /* п. 11: поиск, метки и органы — в адресе (history.replaceState); при изменении убираются d и v старой ссылки «Поделиться». */
  const urlW = useRef(false); const zsK = JSON.stringify(ZS) + '|' + COF.join(',');
  useEffect(() => { if (!urlW.current) { urlW.current = true; return; } try { const u = new URL(window.location.href); const sp = u.searchParams; ['q', 'w', 't', 'c', 'org', 'd', 'v'].forEach((k) => sp.delete(k)); if (cq.trim()) sp.set('q', cq.trim()); ZG.forEach(([k]) => ZS[k].forEach((v) => sp.append(k, v))); if (COF.length !== COK.length) sp.set('org', COF.length ? COF.join(',') : 'none'); u.search = sp.toString(); if (/(^#|&)(d|v)=/.test(u.hash)) u.hash = ''; history.replaceState(history.state, '', u.toString()); } catch (e) {} }, [cq, zsK]);
  const setQ2 = (v: string) => { if (v) setFavOnly(false); setQ(v); };
  const [day, setDay] = useState(QS && QS.get('d') && DAYS.includes(QS.get('d')!) ? QS.get('d')! : DAYS[DAYS.length - 1]);
  const [open, setOpen] = useState<string | null>(QS ? QS.get('v') : null);
  const [dd, setDd] = useState(false);
  const [sOpen, setSOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const ro = useRef<any>(null);
  const measure = (el: HTMLDivElement | null) => {
    if (!el || ro.current || typeof ResizeObserver === 'undefined') return;
    ro.current = new ResizeObserver((e) => { const x = Math.round(e[0].contentRect.width); setW((p) => (p === x ? p : x)); });
    ro.current.observe(el);
  };
  const m = w <= 700;
  const Z = 1; GZ = Z;
  /* 15.11.2026: при запуске без параметров открывается «Вступают в силу» (решение владельца); ?tab=c — календарь */
  const [mode, setMode] = useState<'d' | 'c' | 'l' | 'i'>(QS && QS.get('tab') === 'l' ? 'l' : QS && QS.get('tab') === 'i' ? 'i' : QS && QS.get('tab') === 'c' ? 'c' : DLK ? 'i' : QS && (QS.get('tab') === 'd' || (QS.get('v') && QS.get('d') && DAYS.includes(QS.get('d')!))) ? 'd' : (QS && ['q', 'w', 't', 'c', 'org', 'd'].some((k) => QS.has(k))) ? 'c' : 'l');
  /* 21.11.2026: «Работа госорганов» — карта органов (по умолчанию) или «По дням»; ссылки ?d=, ?v=, ?view=days открывают «По дням» */
  const [cview, setCview] = useState<'map' | 'days'>(() => (QS && (QS.get('view') === 'days' || QS.get('d') || QS.get('v') || QS.get('w') || QS.get('t') || QS.get('c')) || DLK ? 'days' : 'map'));
  const [lmk, setLmk] = useState(LMK0); const [lq, setLq] = useState('');
  const [cmk, setCmk] = useState(() => calCk(DLK ? new Date(+DLD!.slice(6), +DLD!.slice(3, 5) - 1, +DLD!.slice(0, 2)) : new Date()));
  /* 22.11.2026: поиск не переходит с вкладки на вкладку: при смене раздела строка поиска очищается везде */
  /* 22.11.2026: нижняя панель, «Наверх», звёздочка и кнопка календаря скрыты, пока набирается текст или «съехала» видимая область экрана (src/ui/viewport.ts) */
  useViewport(m);
  const pm = useRef(mode); useEffect(() => { if (pm.current === mode) return; pm.current = mode; setQ(''); setLq(''); setCq(''); setCqIn(''); clearTimeout(cqT.current); try { window.dispatchEvent(new Event('gd-search-reset')); } catch (e) {} }, [mode]);
  useEffect(() => { const h = () => { if (CSNAP) setMode('c'); }; window.addEventListener('popstate', h); return () => window.removeEventListener('popstate', h); }, []);
  const [view, setView] = useState<'v' | 's'>(PIN && QS && QS.get('d') === day ? 'v' : COUNT[day] ? 'v' : 's');
  const [topH, setTopH] = useState(0);
  const [hid, setHid] = useState(true); /* 16.11.2026: свой заголовок сразу, общий h1 скрыт стилем ниже — при открытии ничего не подпрыгивает */
  useMemo(() => setTimeout(() => { const h = Array.from(document.querySelectorAll('h1')).find((e) => (e.textContent || '').trim() === 'Календарь законов') as HTMLElement | undefined; if (!h) { setHid(false); return; } h.style.display = 'none'; setHid(true); }, 0), [m]);
  const ro2 = useRef<any>(null);
  /* П4 (12.11.2026): верхняя панель (вкладки, поиск, фильтры) уходит вверх при прокрутке пальцем/колесом вниз и возвращается при
     прокрутке вверх; пока она скрыта, --gd-top = 0 и шапки заседания и карточки закрепляются у самого верха. Программная прокрутка
     (ссылка «Поделиться», переход к карточке) панель не прячет. */
  const [bhid, setBhid] = useState(false); const bhidR = useRef(false); const barH = useRef(0);
  const modeR = useRef<string>('c'); modeR.current = mode; useEffect(() => { setTop(); }, [mode]);
  const setTop = () => document.documentElement.style.setProperty('--gd-top', (bhidR.current && modeR.current === 'c' ? 0 : barH.current) + 'px');
  useEffect(() => { let ly = window.scrollY, ut = 0; const u = () => { ut = Date.now(); };
    const f = () => { const y = window.scrollY, dy = y - ly; ly = y; const user = Date.now() - ut < 400; let nx = bhidR.current;
      nx = false; void user; void dy; /* 12.11.2026: по решению владельца верхняя строка всегда видна — не прячется при прокрутке */
      if (nx !== bhidR.current) { bhidR.current = nx; setBhid(nx); setTop(); } };
    const ks = (k: KeyboardEvent) => { if (/^(ArrowDown|ArrowUp|PageDown|PageUp|Space| |End|Home)$/.test(k.key)) u(); };
    window.addEventListener('wheel', u, { passive: true }); window.addEventListener('touchmove', u, { passive: true }); window.addEventListener('keydown', ks); window.addEventListener('scroll', f, { passive: true });
    return () => { window.removeEventListener('wheel', u); window.removeEventListener('touchmove', u); window.removeEventListener('keydown', ks); window.removeEventListener('scroll', f); }; }, []);
  const bar = (el: HTMLDivElement | null) => {
    if (!el || ro2.current || typeof ResizeObserver === 'undefined') return;
    ro2.current = new ResizeObserver(() => { const h = Math.round(el.offsetHeight); barH.current = h; setTopH((p) => (p === h ? p : h)); setTop(); });
    ro2.current.observe(el);
  };
  const ph = useRef<HTMLDivElement>(null);
  /* 16.11.2026: верхний отступ страницы на телефоне; шапка поднимается на него, чтобы при прокрутке не уезжать вверх */
  /* 12 — верхний отступ main на телефоне (web/index.html); сразу, чтобы при открытии страница не подпрыгивала */ const [poM, setPo] = useState(12); const po = m ? poM : 0; useLayoutEffect(() => { const b = barEl.current; const mn = b && b.closest('main'); if (!m || !mn) return; const v = parseFloat(getComputedStyle(mn).paddingTop) || 0; setPo((o) => (o === v ? o : v)); });
  /* 16.11.2026: клавиатура прячется, когда список листают пальцем вверх или вниз */
  useEffect(() => { if (!m) return; let x0 = 0, y0 = 0; const ts = (e: TouchEvent) => { const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; };
    const tm = (e: TouchEvent) => { const a = document.activeElement as HTMLElement | null; if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) return; const p = e.touches[0]; const dy = Math.abs(p.clientY - y0); const tg = e.target as any; if (dy > 10 && dy > Math.abs(p.clientX - x0) && !(tg && tg.closest && tg.closest('input, textarea'))) a.blur(); };
    window.addEventListener('touchstart', ts, { passive: true }); window.addEventListener('touchmove', tm, { passive: true });
    return () => { window.removeEventListener('touchstart', ts); window.removeEventListener('touchmove', tm); }; }, [m]);
  const barEl = useRef<HTMLDivElement | null>(null);
  const [fx, setFx] = useState<null | { l: number; w: number }>(null);
  useEffect(() => {
    let broken = false;
    const on = () => {
      const p = ph.current; if (!p || broken) return;
      const r = p.getBoundingClientRect();
      if (r.top < 0) setFx((o) => (o && o.l === r.left && o.w === r.width ? o : { l: r.left, w: r.width }));
      else setFx((o) => (o ? null : o));
      requestAnimationFrame(() => { const b = barEl.current; if (b && b.style.position === 'fixed' && Math.abs(b.getBoundingClientRect().top) > 2) { broken = true; setFx(null); } });
    };
    window.addEventListener('scroll', on, true); window.addEventListener('resize', on); on();
    return () => { window.removeEventListener('scroll', on, true); window.removeEventListener('resize', on); };
  }, []);
  const votes = useMemo(() => { const a = parse(DATA[day]); const i = PIN ? a.findIndex((z) => z.id === PIN) : -1; return i > 0 ? [a[i], ...a.slice(0, i), ...a.slice(i + 1)] : a; }, [day, dv]);
  const list = useMemo(() => votes.filter((v) =>
    (filter === 'all' || (filter === 'acc') === v.ok) &&
    true), [votes, filter]);
  const nAcc = votes.filter((v) => v.ok).length;
  useFavs();
  onFavNav = (on) => { if (on) { (window as any).__gdFavBack = mode; setMode('d'); setQ(''); setView('v'); setOpen(null); } else { setOpen(null); const b = (window as any).__gdFavBack as 'd' | 'c' | 'l' | undefined; (window as any).__gdFavBack = null; if (b === 'd' || b === 'c' || b === 'l') setMode(b); } };
  const qq = normQ(q.trim());
  /* п. 10: месяцы, нужные экрану; поиск, «Избранное» и фильтры законопроектов в календаре идут по всем месяцам. */
  const NMS = useMemo(() => [...new Set<string>((GDX ? GDX.M.DAYS : Object.keys(DATA)).map((d: string) => d.slice(3)))].sort((a, b) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2))), []);
  const NDQ = QS ? QS.get('d') || '' : ''; /* ссылка ?d= — лента сразу подгружает месяц этого дня и прокручивается к нему */
  const [nmk, setNmk] = useState(() => { const i = NMS.indexOf(NDQ.slice(3)); return i >= 0 ? NMS.length - i : 1; }); const nms = NMS.slice(Math.max(0, NMS.length - nmk));
  const gdSt = gdNeed(qq || FAV_ONLY || (mode === 'c' && (!!cq.trim() || zN() > 0)) ? null : mode === 'c' ? [cmk] : mode === 'd' ? nms : []); void dv;
  const hits = useMemo(() => { if (!qq) return []; const out: { d: string; v: Vote[] }[] = []; for (const d of [...DAYS].reverse()) { const vs = parse(DATA[d]).filter((v) => normQ([v.id, v.doc, v.q, v.full, (PLAIN[v.id] || {}).title || ''].join(' ')).includes(qq)); if (vs.length) out.push({ d, v: vs }); } return out; }, [qq, dv]);
  const favHits = useMemo(() => { if (!FAV_ONLY || !FAVS.size) return [] as { d: string; v: Vote[] }[]; const out: { d: string; v: Vote[] }[] = []; const seen = new Set<string>(); for (const d of [...DAYS].reverse()) { const vs = parse(DATA[d]).filter((v) => { const b = billNo(v.doc); if (!b || !FAVS.has(b) || seen.has(b + '@' + v.id)) return false; seen.add(b + '@' + v.id); return true; }); if (vs.length) out.push({ d, v: vs }); } return out; }, [FAV_ONLY, FAVS.size, dv]);
  const favLaws = useMemo(() => { if (!FAV_ONLY || !FAVS.size) return [] as { mk: string; law: string; title: string; d: string }[]; const out: { mk: string; law: string; title: string; d: string }[] = []; try { for (const mk of Object.keys(LAWS.months || {})) { for (const x of (LAWS.months[mk] || [])) { const k = lawNo(x.law || ''); if (k && FAVS.has(k)) out.push({ mk, law: x.law, title: x.title, d: x.d }); } } } catch {} return out; }, [FAV_ONLY, FAVS.size, dv]);
  const listHits = qq ? hits : favHits;
  const nHits = listHits.reduce((a, h) => a + h.v.length, 0) + (qq ? 0 : favLaws.length);
  const showHits = !!qq || FAV_ONLY;
  const openHit = (d: string, id: string) => { if (FAV_ONLY && !qq) { setOpen(open === id ? null : id); return; } const hv = parse(DATA[d]).find((x) => x.id === id); if (filter !== 'all' && (!hv || (filter === 'acc') !== hv.ok)) setFilter('all'); setQ(''); setFavOnly(false); setMode('d'); go(d, true); setView('v'); setOpen(id); if (m) { const ae = document.activeElement as HTMLElement | null; if (ae && ae.blur) ae.blur(); const vv = (window as any).visualViewport; let done = false, tries = 0; const q = () => document.querySelector(`[data-vid="${id}"]`) as HTMLElement | null; const go2 = () => { if (done) return; done = true; if (vv) vv.removeEventListener('resize', onR); const run = () => { const el = q(); if (!el) { if (++tries < 20) setTimeout(run, 60); return; } anchorTo(q, svTop()); }; run(); }; let rt: any = 0; const onR = () => { clearTimeout(rt); rt = setTimeout(go2, 120); }; if (vv) vv.addEventListener('resize', onR); setTimeout(go2, 320); return; } let tries = 0; const seek = () => { const el = document.querySelector(`[data-vid="${id}"]`) as HTMLElement | null; if (el) { el.scrollIntoView({ block: 'start' }); revealCard(id); } else if (++tries < 20) setTimeout(seek, 60); }; setTimeout(seek, 60); };
  const toggle = (id: string, idx: number) => {
    const el = box.current; const q = () => document.querySelector(`[data-vid="${id}"]`) as HTMLElement | null;
    const pin = () => { if (m || !el) return svTop(); const hd = el.querySelector('[data-colhead]') as HTMLElement | null; return Math.max(el.getBoundingClientRect().top, svTop()) + (hd ? hd.getBoundingClientRect().height : 0); };
    const r0 = q(); const y0 = r0 ? r0.getBoundingClientRect().top : 0; const tgt = r0 ? (open !== id ? pin() : Math.max(y0, pin())) : null;
    setOpen(open === id ? null : id);
    if (open) requestAnimationFrame(() => { const w = document.querySelector(`[data-vid="${open}"]`) as HTMLElement | null; const r = w && w.firstElementChild as HTMLElement | null; if (r && r.animate) r.animate([{ backgroundColor: FLASH() }, { backgroundColor: 'rgba(10,102,214,0)' }], { duration: 1800, easing: 'ease-out' }); });
    if (tgt != null) anchorTo(q, tgt, m ? 1 : GZ);
  };
  const fold = (id: string, idx: number) => toggle(id, idx);
  const foldBtn = (id: string, idx: number) => <button className="gd-tap" onClick={() => fold(id, idx)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 44, border: 'none', borderTop: `1px solid ${t.border.subtle}`, background: t.fill.accentSubtle, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: t.weight.semibold, cursor: 'pointer', position: 'sticky', left: 0 }}>Свернуть ↑</button>;
  const ring = <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: '0 0 12px 12px', border: `2px solid ${t.text.accent}`, borderTop: 'none', zIndex: 4, pointerEvents: 'none' }} data-ring="1" />;
  const ringD = <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: '0 0 12px 12px', border: `2.5px solid ${t.text.accent}`, borderTop: 'none', zIndex: 4, pointerEvents: 'none' }} data-ring="1" />;
  const strip = <div aria-hidden style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: t.text.accent, zIndex: 3, pointerEvents: 'none' }} />;
  useEffect(() => {
    const mk = (z: number) => { const w = document.createElement('div'); w.setAttribute('data-gdpin', '1'); w.style.cssText = `position:fixed;overflow:hidden;z-index:${z};display:none;pointer-events:auto;`; document.body.appendChild(w); return w; };
    const ph = mk(60), pr = mk(59); let src: Element | null = null, srcH: Element | null = null, raf = 0;
    const put = (w: HTMLDivElement, el: HTMLElement | null, top: number, clipL: number, clipW: number, key: 'r' | 'h') => {
      if (!el) { w.style.display = 'none'; return; }
      const r = el.getBoundingClientRect();
      if ((key === 'r' ? src : srcH) !== el || !w.firstChild) { w.replaceChildren(); const c = el.cloneNode(true) as HTMLElement; c.style.position = 'static'; c.style.margin = '0'; c.style.boxSizing = 'border-box'; c.style.boxShadow = '0 4px 6px -4px rgba(0,0,0,.25)'; w.appendChild(c); if (key === 'r') src = el; else srcH = el; }
      const cs = getComputedStyle(el); Object.assign(w.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color, letterSpacing: cs.letterSpacing }); const c = w.firstChild as HTMLElement; c.style.zoom = String(GZ); c.style.width = r.width / GZ + 'px'; c.style.transform = `translateX(${(r.left - clipL) / GZ}px)`;
      Object.assign(w.style, { display: 'block', top: top + 'px', left: clipL + 'px', width: clipW + 'px', height: r.height + 'px' });
    };
    const tick = () => { raf = 0; if (m) { ph.style.display = 'none'; pr.style.display = 'none'; return; }
      const b = barEl.current as HTMLElement | null; let top = 0;
      if (b) { const br = b.getBoundingClientRect(); if (br.top <= 1 && br.bottom > 0) top = br.bottom; }
      const bx = box.current as HTMLElement | null; const bxr = bx ? bx.getBoundingClientRect() : null;
      const cl = bxr ? Math.max(0, bxr.left) : 0, cw = bxr ? Math.min(window.innerWidth, bxr.right) - cl : window.innerWidth;
      const hd = bx ? bx.querySelector('[data-colhead]') as HTMLElement | null : null;
      if (hd && bxr) { const hr = hd.getBoundingClientRect(); if (hr.top < top - 1 && bxr.bottom > top + hr.height * 2) { put(ph, hd, top, cl, cw, 'h'); top += hr.height; } else { ph.style.display = 'none'; if (hr.bottom > top && hr.top <= top + 1 && bxr.top < top) top = hr.bottom; } } else ph.style.display = 'none';
      const wr = open ? document.querySelector(`[data-vid="${open}"]`) as HTMLElement | null : null; const row = wr ? wr.firstElementChild as HTMLElement | null : null;
      if (wr && row) { const rr = row.getBoundingClientRect(), wrr = wr.getBoundingClientRect(); if (rr.top < top - 1 && wrr.bottom > top + rr.height) put(pr, row, top, cl, cw, 'r'); else pr.style.display = 'none'; } else pr.style.display = 'none';
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    pr.onclick = () => { if (src) (src as HTMLElement).click(); pr.style.display = 'none'; };
    window.addEventListener('scroll', on, true); window.addEventListener('resize', on); on();
    return () => { window.removeEventListener('scroll', on, true); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); ph.remove(); pr.remove(); };
  }, [open, day, filter, view, m]);
  const pick = (k: 'all' | 'acc' | 'rej') => { setFilter(k); setOpen(null); requestAnimationFrame(() => { const el = box.current; if (!el) return; window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - topH - 8), behavior: 'smooth' }); }); };
  const [sc, setSc] = useState(false);
  useEffect(() => { const f = () => setSc(window.scrollY > 4); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  const setF = (k: any) => { setFilter(k); setOpen(null); };
  const plv = (n: number) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'голосование' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'голосования' : 'голосований'}`; };
  const badge = (n: number, full?: boolean) => n ? <span title={plv(n)} aria-label={plv(n)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 22, padding: '1px 8px', borderRadius: 999, fontSize: 12, fontWeight: t.weight.semibold, lineHeight: '18px', whiteSpace: 'nowrap', background: t.fill.accentSubtle, color: t.text.accent, fontVariantNumeric: 'tabular-nums' }}>{full ? plv(n) : n}</span> : null;
  const go = (d: string, keep?: boolean) => { if (!keep) { CSNAP = null; setCmk(calCk(new Date())); } setDay(d); setOpen(null); setDd(false); setView(COUNT[d] ? 'v' : 's'); if (box.current) box.current.scrollTop = 0; if (m && box.current && box.current.getBoundingClientRect().top < 0) window.scrollTo(0, 0); };
  const di = DAYS.indexOf(day);
  const cap = { fontSize: t.font.caption.fontSize, color: t.text.secondary } as const;
  const btn = (dis: boolean) => ({ width: 36, height: 32, padding: 0, borderRadius: 9, cursor: dis ? 'default' : 'pointer', fontFamily: t.font.family, fontSize: 18, lineHeight: 1, border: 'none', background: 'transparent', color: dis ? t.text.tertiary : t.text.primary, opacity: dis ? 0.5 : 1 }) as const;
  const stat = (n: number, label: string, c?: string) => (<div style={{ minWidth: m ? 0 : '5.5rem' }}><div style={{ fontSize: m ? 22 : 24, fontWeight: t.weight.semibold, letterSpacing: '-0.02em', lineHeight: 1.1, color: c || t.text.primary, fontVariantNumeric: 'tabular-nums' }}>{n}</div><div style={{ ...cap, marginTop: 2 }}>{label}</div></div>);
  const months = Array.from(new Set([...DAYS].reverse().map((d) => d.slice(3))));
  const mt = (st: boolean) => ({ flex: '0 0 auto', minWidth: 'max-content', whiteSpace: 'nowrap', minHeight: m ? 40 : 36, padding: '0 14px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, ${t.font.family}`, lineHeight: '20px', fontSize: 15, fontWeight: st ? t.weight.semibold : t.weight.regular, background: st ? t.bg.base : 'transparent', boxShadow: st ? `0 1px 3px ${t.border.default}` : 'none', color: t.text.primary });
  const sbox = (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: 44, boxSizing: 'border-box', padding: '0 14px', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}`, cursor: 'text' }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={t.text.tertiary} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4.2-4.2" /></svg>
      <input value={q} onChange={(e: any) => setQ2(e.target.value)} placeholder="Поиск" aria-label="Поиск" style={{ flex: 1, minWidth: 0, height: '100%', border: 'none', outline: 'none', background: 'transparent', padding: 0, fontFamily: t.font.family, fontSize: 16, color: t.text.primary }} />
      {q && <button aria-label="Очистить" onClick={() => setQ('')} style={{ flexShrink: 0, width: 24, height: 24, padding: 0, border: 'none', cursor: 'pointer', background: 'transparent', color: t.text.tertiary, fontSize: 18, lineHeight: 1 }}>×</button>}
    </label>);
  const cbox = (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: m ? 38 : 44, boxSizing: 'border-box', padding: '0 14px', borderRadius: 10, background: `linear-gradient(${t.bg.subtle}, ${t.bg.subtle}), ${t.bg.base}`, border: `1px solid ${t.border.subtle}`, cursor: 'text' }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={t.text.tertiary} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4.2-4.2" /></svg>
      <input data-cq="1" value={cqIn} onChange={(e: any) => typeQ(e.target.value)} placeholder="Поиск" aria-label="Поиск" style={{ flex: 1, minWidth: 0, height: '100%', border: 'none', outline: 'none', background: 'transparent', padding: 0, fontFamily: t.font.family, fontSize: 16, color: t.text.primary }} />
      {cqIn && <button aria-label="Очистить" onClick={() => typeQ('')} style={{ flexShrink: 0, width: 24, height: 24, padding: 0, border: 'none', cursor: 'pointer', background: 'transparent', color: t.text.tertiary, fontSize: 18, lineHeight: 1 }}>×</button>}
    </label>);
  /* 15.11.2026: поиск «Вступают в силу» в верхней строке — как поиск календаря */
  const lbox = (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: m ? 38 : 44, boxSizing: 'border-box', padding: '0 14px', borderRadius: 10, background: `linear-gradient(${t.bg.subtle}, ${t.bg.subtle}), ${t.bg.base}`, border: `1px solid ${t.border.subtle}`, cursor: 'text' }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={t.text.tertiary} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4.2-4.2" /></svg>
      <input data-lq="1" value={lq} onChange={(e: any) => setLq(e.target.value)} placeholder="Поиск" aria-label="Поиск" style={{ flex: 1, minWidth: 0, height: '100%', border: 'none', outline: 'none', background: 'transparent', padding: 0, fontFamily: t.font.family, fontSize: 16, color: t.text.primary }} />
      {lq && <button aria-label="Очистить" onClick={() => setLq('')} style={{ flexShrink: 0, width: 24, height: 24, padding: 0, border: 'none', cursor: 'pointer', background: 'transparent', color: t.text.tertiary, fontSize: 18, lineHeight: 1 }}>×</button>}
    </label>);
  const mt2 = (x: boolean) => ({ ...mt(x), flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' as const });
  const dateSw = (
      <div data-datesw="1" style={{ display: 'flex', flex: 1, verticalAlign: 'middle', flexWrap: 'nowrap', gap: 2, alignItems: 'center', marginBottom: 0, padding: 3, height: m ? 50 : 44, boxSizing: 'border-box', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}`, maxWidth: '100%' }}>
        <button className="gd-tap" aria-label="Предыдущий день" disabled={di <= 0} onClick={() => go(DAYS[di - 1])} style={{ ...btn(di <= 0), ...(m ? { width: 44, height: 42 } : { height: 36 }) }}>‹</button>
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          <button aria-label="Дата" aria-haspopup="listbox" aria-expanded={dd} onClick={() => setDd(!dd)} style={{ width: '100%', minWidth: m ? 0 : 168, height: m ? 42 : 36, padding: '0 12px', borderRadius: 9, fontFamily: t.font.family, fontSize: m ? 16 : t.font.table.fontSize, fontWeight: t.weight.semibold, border: 'none', background: t.bg.base, boxShadow: `0 1px 3px ${t.border.default}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: t.text.primary, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            <span>{dayLabel(day)}</span>{badge(COUNT[day], true)}
          </button>
          {dd && <>
            <div onClick={() => setDd(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
            <div role="listbox" style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: 6, zIndex: 41, width: m ? 'min(300px, calc(100vw - 24px))' : 260, maxHeight: '60vh', overflowY: 'auto', padding: 6, borderRadius: 12, background: t.bg.base, boxShadow: '0 8px 28px rgba(0,0,0,0.18)', border: `1px solid ${t.border.subtle}` }}>
              {months.map((mm) => (
                <div key={mm}>
                  <div style={{ fontSize: 12, fontWeight: t.weight.semibold, color: t.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.04em', padding: '8px 10px 4px' }}>{MONN[Number(mm.slice(0, 2)) - 1]} {mm.slice(3)}</div>
                  {[...DAYS].reverse().filter((d) => d.slice(3) === mm).map((d) => <button key={d} role="option" aria-selected={d === day} onClick={() => go(d)} style={{ width: '100%', minHeight: 40, padding: '0 10px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: 15, fontWeight: d === day ? t.weight.semibold : t.weight.regular, background: d === day ? t.bg.subtle : 'transparent', color: t.text.primary, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span>{dayLabel(d)}</span>{badge(COUNT[d], true)}</button>)}
                </div>
              ))}
            </div>
          </>}
        </div>
        <button className="gd-tap" aria-label="Следующий день" disabled={di >= DAYS.length - 1} onClick={() => go(DAYS[di + 1])} style={{ ...btn(di >= DAYS.length - 1), ...(m ? { width: 44, height: 42 } : { height: 36 }) }}>›</button>
      </div>);
  /* 12.11.2026: цвет строки состояния и панелей браузера на телефоне — как фон страницы в выбранной теме (раньше был синий) */
  useEffect(() => { try { const c = DK ? '#000000' : '#FFFFFF'; const ms = document.querySelectorAll('meta[name="theme-color"]'); if (!ms.length) { const x = document.createElement('meta'); x.name = 'theme-color'; document.head.appendChild(x); } document.querySelectorAll('meta[name="theme-color"]').forEach((x: any) => { x.removeAttribute('media'); x.content = c; }); document.documentElement.style.background = c; } catch (e) {} }, [DK]);
  /* 15.11.2026: порядок вкладок — «Вступают в силу», «Календарь», «Итоги», «Новости» (решение владельца); на телефоне — свайп влево/вправо */
  const TABS = [['l', 'Вступают в силу'], ['i', 'Пленарные заседания'], ['c', 'Работа госорганов'], ['d', 'Новости']] as const; /* 21.11.2026: «Пленарные заседания» и «Работа госорганов» поменяны местами */ /* 16.11.2026: «Итоги» → «Итоги голосований» (решение владельца) */
  const goTab = (k: any) => { if (k === 'l') { CSNAP = null; setCmk(calCk(new Date())); } setMode(k); setView('v'); window.scrollTo(0, 0); };
  /* 15.11.2026: листание вкладок на телефоне как страниц: шапка (вкладки, поиск, «Фильтры») неподвижна; под пальцем едет текущая
     страница, рядом сразу видна соседняя (paneFor), без затухания. Отпустили дальше порога или быстрым жестом — страницы доезжают,
     иначе возвращаются. Пока жест горизонтальный, вертикальная прокрутка не идет. Нажатие на вкладку — то же листание. */
  const paneFor = (k: string, pk = false) => (k === 'l' ? <Laws m={m} mk={lmk} setMk={setLmk} lq={lq} setLq={setLq} peek={pk} /> : k === 'i' ? <Itogi m={m} peek={pk} /> : k === 'c' ? <CPane m={m} cq={cq} v={cview} setV={setCview} days={<Calendar cq={cq} m={m} day={day} openVote={openHit} cm={cmk} setCm={setCmk} openDay={(d) => { setMode('d'); go(d, true); window.scrollTo(0, 0); }} />} /> : <>{false && <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 16px', alignItems: 'stretch', marginBottom: !m && !votes.length ? 12 : 0 }}>
        {true ? false && <div style={{ flex: '1 1 100%', fontSize: 14, color: t.text.secondary, padding: '0 2px', fontVariantNumeric: 'tabular-nums' }}>{votes.length ? <><b style={{ color: t.text.primary }}>{votes.length}</b> {plv(votes.length).replace(/^\d+ /, '')} · <b style={{ color: INK[0] }}>{nAcc}</b> принято · <b style={{ color: votes.length - nAcc ? INK[1] : t.text.primary }}>{votes.length - nAcc}</b> отклонено</> : 'Пленарного заседания не было'}</div> :
        <div style={{ ...card(t), padding: m ? '12px 14px' : '14px 18px', color: t.text.primary, lineHeight: 1.45, flex: m ? '1 1 100%' : '0 1 auto' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px', alignItems: 'center', justifyContent: 'space-between', marginBottom: votes.length ? 10 : 2 }}><span style={{ fontWeight: t.weight.semibold, letterSpacing: '-0.01em' }}>{votes.length ? `Пленарное заседание ${day}` : day}</span></div>
          {votes.length ? (<>
          <div style={m ? { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 } : { display: 'flex', flexWrap: 'wrap', gap: '8px 20px' }}>{stat(votes.length, 'Голосований')}{stat(nAcc, 'Принятых решений', INK[0])}{stat(votes.length - nAcc, 'Отклонено', votes.length - nAcc ? INK[1] : undefined)}</div>
          {!m && <div style={{ ...cap, marginTop: 10 }}>Нажмите на строку, чтобы увидеть результаты</div>}</>) : <div style={{ color: t.text.secondary }}>Пленарного заседания не было</div>}
        </div>}
        {false && <div style={{ flex: m ? '1 1 100%' : '1 1 24rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            {m ? <div style={{ display: 'flex', width: '100%', flexDirection: 'column', gap: 8 }}><div role="tablist" style={{ display: 'flex', flex: 1, minWidth: 0, padding: 2, gap: 2, borderRadius: 10, background: t.bg.subtle }}>{([['all', 'Все', votes.length], ['acc', 'Принятые', nAcc], ['rej', 'Отклоненные', votes.length - nAcc]] as const).map(([k, l, c]) => <button key={k} role="tab" aria-selected={filter === k} onClick={() => pick(k)} style={{ flex: 1, minWidth: 0, minHeight: 38, padding: '0 2px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: w < 380 ? 13 : 14, letterSpacing: '-0.02em', fontWeight: filter === k ? t.weight.semibold : t.weight.regular, background: filter === k ? t.bg.base : 'transparent', boxShadow: filter === k ? `0 1px 3px ${t.border.default}` : 'none', color: t.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l} <span style={{ color: t.text.tertiary }}>{c}</span></button>)}</div>{sbox}</div>
            : <Segmented value={filter} onChange={(x) => setFilter(x as any)} options={[{ value: 'all', label: 'Все', count: votes.length }, { value: 'acc', label: 'Принятые', count: nAcc }, { value: 'rej', label: 'Отклоненные', count: votes.length - nAcc }]} />}
            {!m && <div style={{ flex: m ? '1 1 100%' : '1 1 14rem', fontSize: m ? 16 : undefined }}><Input value={q} onChange={setQ2} placeholder="Поиск" /></div>}
          </div>
        </div>}
      </div>
      </>}
      {showHits ? <div data-fav-view="1" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 14, color: t.text.secondary, padding: '0 2px', fontVariantNumeric: 'tabular-nums' }}>{FAV_ONLY && !qq ? 'Сохраненные: ' : 'Найдено: '}<b style={{ color: t.text.primary }}>{nHits}</b> {plv(nHits).replace(/^\d+ /, '')}{qq ? ' за все дни' : ''}</div>
        {listHits.map((h) => <div key={h.d} style={{ ...card(t), padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '10px 14px', fontSize: 13, fontWeight: t.weight.semibold, color: t.text.secondary, background: t.bg.subtle, borderBottom: `1px solid ${t.border.subtle}` }}>{dayLabel(h.d)}</div>
          {h.v.map((v) => { const on = FAV_ONLY && !qq && open === v.id; return (
          <div key={v.id} data-vid={v.id} style={{ borderBottom: on ? 'none' : `1px solid ${t.border.subtle}` }}>
            <div role="button" tabIndex={0} className="gd-row" aria-expanded={on} onClick={() => openHit(h.d, v.id)} onKeyDown={(e) => { if (e.key === 'Enter') openHit(h.d, v.id); }} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 14px', minHeight: 44, cursor: 'pointer', background: on ? t.fill.accentSubtle : 'transparent', borderBottom: on ? `1px solid ${t.border.subtle}` : 'none' }}>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: m ? 16 : 15, color: t.text.primary, overflowWrap: 'anywhere' }}>{v.q}</div><div style={{ marginTop: 3, fontSize: 13, color: t.text.secondary, overflowWrap: 'anywhere' }}>{v.doc !== '—' && <span style={{ fontFamily: t.font.mono, color: t.text.accent, display: 'inline-flex', alignItems: 'center', gap: 4 }}>{v.doc}{billNo(v.doc) && <span onClick={(e) => e.stopPropagation()}><FavStar bill={billNo(v.doc)!} /></span>}</span>}{normRead(v.reading) !== '—' && <> · {normRead(v.reading)}</>} · за {v.total[0]}{v.full !== v.q && <span style={{ color: t.text.tertiary }}> — {v.full}</span>}</div></div>
              <div style={{ flexShrink: 0 }}><Status tone={v.ok ? 'success' : 'danger'}>{v.ok ? 'принят' : 'отклонен'}</Status></div>
            </div>
            {on && <><Panel v={v} m={m} day={h.d} /><button type="button" className="gd-tap" onClick={() => setOpen(null)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 44, border: 'none', borderTop: `1px solid ${t.border.subtle}`, background: t.fill.accentSubtle, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Свернуть</button></>}
          </div>); })}
        </div>)}
        {FAV_ONLY && !qq && !!favLaws.length && <div style={{ ...card(t), padding: 0, overflow: 'hidden' }}><div style={{ padding: '10px 14px', fontSize: 13, fontWeight: t.weight.semibold, color: t.text.secondary, background: t.bg.subtle, borderBottom: `1px solid ${t.border.subtle}` }}>Вступают в силу</div>{favLaws.map((x, i) => <div key={x.law + i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 14px', borderBottom: `1px solid ${t.border.subtle}` }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: m ? 16 : 15, color: t.text.primary }}>{x.title}</div><div style={{ marginTop: 3, fontSize: 13, fontFamily: t.font.mono, color: t.text.accent, display: 'inline-flex', alignItems: 'center', gap: 6 }}>{x.law}<span onClick={(e) => e.stopPropagation()}><FavStar bill={lawNo(x.law)!} /></span></div></div></div>)}</div>}
        {FAV_ONLY && !qq && !listHits.length && !favLaws.length && <div data-fav-empty="1" style={{ ...card(t), padding: 14, color: t.text.secondary }}>Нажмите ☆ у законопроекта, чтобы сохранить</div>}
        {!FAV_ONLY && !listHits.length && <div style={{ ...card(t), padding: 14, color: t.text.secondary }}>Ничего не найдено</div>}
      </div> : <>
      {<NewsFeed m={m} peek={pk} months={nms} focus={NDQ} more={nmk < NMS.length ? () => setNmk(nmk + 1) : null} />}
      {open && (() => { const v = votes.find((x) => x.id === open); if (!v) return null; return <div ref={box} data-vid={v.id} style={{ ...card(t), padding: 0, overflow: 'hidden', marginBottom: 8 }}><div style={{ padding: '12px 14px', borderBottom: `1px solid ${t.border.subtle}` }}><div style={{ fontSize: m ? 16 : 15, color: t.text.primary }}>{v.q}</div><div style={{ marginTop: 4, fontSize: 13, fontFamily: t.font.mono, color: t.text.accent }}>{v.doc}</div></div><Panel v={v} m={m} day={day} /><button type="button" className="gd-tap" onClick={() => setOpen(null)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 44, border: 'none', borderTop: `1px solid ${t.border.subtle}`, background: t.fill.accentSubtle, color: t.text.accent, fontFamily: t.font.family, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Свернуть</button></div>; })()}
      {false && (!votes.length ? <div style={{ ...card(t), padding: '16px 18px', color: t.text.secondary }}>Голосований не было</div> : m ? <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowAnchor: 'none' }}>
        {list.map((v, idx) => {
          const on = open === v.id;
          return (
            <div key={v.id} data-vid={v.id} style={{ borderRadius: 12, overflow: 'clip', background: t.bg.subtle, position: 'relative' }}>{on && ring}
              <div role="button" tabIndex={0} aria-expanded={on} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(v.id, idx); } }} onClick={() => toggle(v.id, idx)} style={{ padding: '12px 14px', minHeight: 44, cursor: 'pointer', background: on ? `linear-gradient(${t.fill.accentSubtle}, ${t.fill.accentSubtle}), ${t.bg.subtle}` : 'transparent', ...(on ? { position: 'sticky', top: 'var(--gd-top, 0px)', zIndex: 4, borderRadius: '12px 12px 0 0', boxShadow: `inset 0 2px 0 0 ${t.text.accent}, inset 2px 0 0 ${t.text.accent}, inset -2px 0 0 ${t.text.accent}, 0 4px 6px -4px rgba(0,0,0,.25)` } : {}), WebkitTapHighlightColor: 'transparent' }}>{on && pinCorners(t.bg.base)}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                  {v.doc !== '—' && <span style={{ fontFamily: t.font.mono, color: t.text.accent, fontSize: 13, fontWeight: 600 }}>{v.doc}</span>}
                  {billNo(v.doc) && <span onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'inline-flex' }}><FavStar bill={billNo(v.doc)!} big /></span>}
                  {normRead(v.reading) !== '—' && <span style={{ fontSize: 13, color: t.text.secondary }}>· {normRead(v.reading)}</span>}
                  <span style={{ flexShrink: 0 }}><Status tone={v.ok ? 'success' : 'danger'}>{v.ok ? 'принят' : 'отклонен'}</Status></span>
                </div>
                <div style={{ fontSize: 16, lineHeight: 1.35, fontWeight: on ? t.weight.semibold : t.weight.regular, color: t.text.primary, ...(on ? { overflowWrap: 'anywhere' } : {}) }} title={v.full}>{v.q}</div>
                <div style={{ display: on ? 'block' : 'none', marginTop: 4, fontSize: 13, color: t.text.secondary, overflowWrap: 'anywhere' }}><span style={{ fontFamily: t.font.mono }}>№ {v.id}</span></div>
                <div style={{ marginTop: 8 }}><Bar v={v.total} /></div>
                <div style={{ marginTop: 6, display: 'flex', overflow: 'hidden', gap: w < 380 ? 6 : 8, fontSize: w < 380 ? 11 : 12, letterSpacing: '-0.01em', whiteSpace: 'nowrap', flexWrap: 'nowrap' }}>{v.total.map((x, i) => <span key={i} style={{ color: SYS[i], fontWeight: i === 0 ? t.weight.semibold : t.weight.regular }}>{['за', 'против', 'воздержались', 'не голосовали'][i]} <b style={{ fontVariantNumeric: 'tabular-nums' }}>{x}</b></span>)}</div>
              </div>
              {on && <><Panel v={v} m day={day} />{foldBtn(v.id, idx)}</>}
            </div>
          );
        })}
        {!list.length && <div style={{ ...card(t), padding: 14, color: t.text.secondary }}>Ничего не найдено</div>}
        {open && <PinSpacer q={`[data-vid="${open}"]`} />}
      </div> : <div ref={box} style={{ ...card(t), maxHeight: `calc(${100 / Z}vh - 11.5rem)`, minHeight: '18rem', overflowY: 'auto', overflowX: 'auto', overflowAnchor: 'none', position: 'relative' }}>
        <div data-colhead="1" ref={(el) => { if (el && el.parentElement) el.parentElement.style.setProperty('--gd-th', el.offsetHeight + 'px'); }} style={{ display: 'grid', gridTemplateColumns: COLS, gap: '0 8px', alignItems: 'center', padding: '10px 16px', minWidth: '60rem', position: 'sticky', top: 0, zIndex: 5, background: t.bg.base, borderBottom: `1px solid ${t.border.default}`, fontSize: 11, fontWeight: t.weight.semibold, letterSpacing: 0, whiteSpace: 'nowrap', textTransform: 'uppercase', color: t.text.secondary }}>
          <span /><span>№</span><span>Законопроект</span><span style={{ textAlign: 'center' }}>Краткое название</span><span>Чтение</span><span style={{ textAlign: 'center' }}>Итог</span><span style={{ textAlign: 'center' }}>Распределение</span><span style={{ textAlign: 'center' }}>За</span><span style={{ textAlign: 'center' }}>Против</span><span style={{ textAlign: 'center' }}>Воздержались</span><span style={{ textAlign: 'center' }}>Не голосовали</span>
        </div>
        {list.map((v, idx) => {
          const on = open === v.id;
          return (
            <div key={v.id} data-vid={v.id} style={{ position: 'relative', ...(on ? { borderRadius: 12, overflow: 'clip', margin: '4px 0' } : {}) }}>{on && ringD}
              <div className="gd-row" role="button" tabIndex={0} aria-expanded={on} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(v.id, idx); } }} onClick={() => toggle(v.id, idx)} title={v.full} style={{ display: 'grid', gridTemplateColumns: COLS, gap: '0 8px', alignItems: 'center', padding: '0 16px', minWidth: '60rem', height: 46, boxSizing: 'border-box', whiteSpace: 'nowrap', cursor: 'pointer', borderBottom: `1px solid ${t.border.subtle}`, background: on ? `linear-gradient(${t.fill.accentSubtle}, ${t.fill.accentSubtle}), ${t.bg.base}` : 'transparent', ...(on ? { position: 'sticky', top: 'var(--gd-th, 37px)', zIndex: 4, borderRadius: '12px 12px 0 0', boxShadow: `inset 0 2.5px 0 0 ${t.text.accent}, inset 2.5px 0 0 ${t.text.accent}, inset -2.5px 0 0 ${t.text.accent}` } : {}), fontSize: t.font.table.fontSize, color: t.text.primary }}>{on && pinCorners(t.bg.base, 3)}
                <span style={{ color: t.text.tertiary, display: 'inline-block', transition: 'transform .2s ease', transform: on ? 'rotate(90deg)' : 'none' }}>▸</span>
                <span style={{ fontFamily: t.font.mono, color: t.text.secondary }}>{v.id}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}><span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: t.font.mono, color: t.text.accent }}>{v.doc}</span>{billNo(v.doc) && <span onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'inline-flex' }}><FavStar bill={billNo(v.doc)!} /></span>}</span>
                <span style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: on ? t.weight.semibold : t.weight.regular }}>{v.q}</span>
                <span title={normRead(v.reading)} style={{ minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: t.text.secondary }}>{normRead(v.reading)}</span>
                <span style={{ display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap' }}><Status tone={v.ok ? 'success' : 'danger'}>{v.ok ? 'принят' : 'отклонен'}</Status></span>
                <Bar v={v.total} />
                {v.total.map((x, i) => <span key={i} style={{ fontFamily: t.font.mono, textAlign: 'center', color: SYS[i], fontWeight: x ? t.weight.semibold : t.weight.regular }}>{x}</span>)}
              </div>
              {on && <div style={{ position: 'relative' }}><Panel v={v} day={day} />{foldBtn(v.id, idx)}</div>}
            </div>
          );
        })}
        {!list.length && <div style={{ padding: 12, color: t.text.secondary }}>Ничего не найдено</div>}
      </div>)}
      </>}
      </>);
  const swR = useRef<HTMLDivElement | null>(null); const pkR = useRef<HTMLDivElement | null>(null); const clipR = useRef<HTMLDivElement | null>(null);
  const [hl, setHl] = useState<string | null>(null); /* 16.11.2026: подсветка вкладки переключается сразу, как только решено листать */
  const [peek, setPeek] = useState<null | { k: string; dir: number; top: number }>(null); const peekR = useRef(peek); peekR.current = peek;
  const ORD = TABS.map((x) => x[0]) as string[];
  const peekTop = () => { const c = clipR.current; const b = document.querySelector('[data-gdbar]') as HTMLElement | null; if (!c) return 0; const ct = c.getBoundingClientRect().top; const bb = b ? b.getBoundingClientRect().bottom : 0; return Math.max(0, bb - ct); };
  const setX = (x: number, dir: number, tr: string) => { const a = swR.current, p = pkR.current; const W = window.innerWidth;
    if (a) { a.style.transition = tr; a.style.transform = x ? `translateX(${x}px)` : ''; } if (p) { p.style.transition = tr; p.style.transform = `translateX(${dir * W + x}px)`; } };
  const finish = (k: string | null, dir: number, x0: number) => { const W = window.innerWidth; const ms = Math.round(Math.max(160, Math.min(320, 320 * (1 - Math.abs(x0) / W))));
    const tr = `transform ${ms}ms cubic-bezier(.25,.8,.25,1)`;
    /* 16.11.2026: новая страница фиксируется синхронно (flushSync) до сброса сдвига — старая не мелькает на месте; на время смены у вставших на место
       элементов нет анимации проявления (data-swnew) — страница не моргает */
    const tok = swTok.current; const swap = () => { if (tok !== swTok.current) return; swBusy.current = false; const c = clipR.current; if (k && c) { c.setAttribute('data-swnew', '1'); setTimeout(() => c.removeAttribute('data-swnew'), 600); } flushSync(() => { if (k) goTab(k); setPeek(null); setHl(null); }); setX(0, dir, 'none'); };
    if (RMO()) { swap(); return; }
    if (k) setHl(k); setX(k ? -dir * W : 0, dir, tr);
    setTimeout(swap, ms + 20); };
  /* 22.11.2026: быстрые нажатия на вкладки не накладывают страницы: новый переход отменяет прежний, а если прежний ещё идёт — страница меняется сразу */
  const swTok = useRef(0); const swBusy = useRef(false);
  const goTabA = (k: any) => { const a = ORD.indexOf(modeR.current), b = ORD.indexOf(k); const tk = ++swTok.current; if (swBusy.current) { swBusy.current = false; flushSync(() => { setPeek(null); setHl(null); goTab(k); }); setX(0, 0, 'none'); return; }
    if (!m || a < 0 || b < 0 || a === b || RMO()) { goTab(k); return; }
    const dir = b > a ? 1 : -1; swBusy.current = true; setTimeout(() => { if (tk === swTok.current) swBusy.current = false; }, 700); setPeek({ k, dir, top: peekTop() }); requestAnimationFrame(() => requestAnimationFrame(() => { if (tk !== swTok.current) return; setX(0, dir, 'none'); requestAnimationFrame(() => { if (tk !== swTok.current) return; finish(k, dir, 0); }); })); };
  const goTabR = useRef(goTab); goTabR.current = goTab; const finR = useRef(finish); finR.current = finish; const setXR = useRef(setX); setXR.current = setX; const ptR = useRef(peekTop); ptR.current = peekTop;
  useEffect(() => { if (!m) return; let sx = 0, sy = 0, ok = false, drag = false, lx = 0, lt = 0, vx = 0, dir = 0, nk: string | null = null;
    const hs = (el: any) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) return true; } return false; };
    const nb = (dx: number) => { const i = ORD.indexOf(modeR.current); return ORD[i + (dx < 0 ? 1 : -1)] || null; };
    const ts = (e: TouchEvent) => { const p = e.touches[0]; sx = lx = p.clientX; sy = p.clientY; lt = Date.now(); vx = 0; drag = false; const tg = e.target as any;
      ok = e.touches.length === 1 && sx > 20 && sx < window.innerWidth - 20 && !peekR.current && !document.querySelector('[data-gdwin], [data-zclose], [data-gdpk], [data-orgmap="feed"]') && !(tg && tg.closest && tg.closest('input, textarea, [data-noswipe], [data-gdbar], [data-mnav]')) /* 16.11.2026: свайп в любом месте под шапкой, и в пустой части экрана под коротким разделом */ && !hs(tg); };
    const tm = (e: TouchEvent) => { if (!ok) return; const p = e.touches[0]; const dx = p.clientX - sx, dy = p.clientY - sy; const now = Date.now();
      if (now > lt) { vx = (p.clientX - lx) / (now - lt); lx = p.clientX; lt = now; }
      if (!drag) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { ok = false; return; } if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { drag = true; } else return; }
      if (e.cancelable) e.preventDefault();
      const d = dx < 0 ? 1 : -1; const k = nb(dx);
      if (d !== dir || k !== nk) { dir = d; nk = k; flushSync(() => setPeek(k ? { k, dir: d, top: ptR.current() } : null)); }
      setXR.current(k ? dx : dx * 0.22, d, 'none'); };
    const te = () => { if (!ok) return; ok = false; if (!drag) return; drag = false; const x = lx - sx;
      const go = !!nk && (Math.abs(x) > Math.min(110, window.innerWidth * 0.28) || (Math.abs(x) > 30 && Math.abs(vx) > 0.4 && Math.sign(vx) === Math.sign(x)));
      finR.current(go ? nk : null, dir, x); dir = 0; nk = null; };
    const tc = () => { if (drag) finR.current(null, dir, lx - sx); ok = false; drag = false; dir = 0; nk = null; };
    window.addEventListener('touchstart', ts, { passive: true }); window.addEventListener('touchmove', tm, { passive: false }); window.addEventListener('touchend', te, { passive: true }); window.addEventListener('touchcancel', tc, { passive: true });
    return () => { window.removeEventListener('touchstart', ts); window.removeEventListener('touchmove', tm); window.removeEventListener('touchend', te); window.removeEventListener('touchcancel', tc); }; }, [m]);
  /* 30.11.2026: «?» открывает справку по готовым кадрам (src/ui/guide.tsx), живая страница не листается */
  const [gdOpen, setGdOpen] = useState(false);
  const thBtn = <button aria-label={DK ? 'Светлая тема' : 'Темная тема'} title={DK ? 'Светлая тема' : 'Темная тема'} onClick={() => { const n = DK ? 'light' : 'dark'; const sys = TG ? (TG.colorScheme === 'dark' ? 'dark' : 'light') : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; if (n === sys) { setTho(TG ? sys : null); try { sessionStorage.removeItem('gd_theme'); } catch (e) {} } else { setTho(n); try { sessionStorage.setItem('gd_theme', n); } catch (e) {} } }} style={{ flexShrink: 0, width: m ? 32 : 44, height: m ? 32 : 44, padding: 0, borderRadius: 9999, border: `1px solid ${t.border.default}`, background: t.bg.subtle, color: t.text.primary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>{DK ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>}</button>;
  return (
    <Page title="Календарь законов" width="wide">
      <style>{css(t) + `main>h1{display:none!important}[data-swnew] *,[data-swpeek] *{animation:none!important}#root,#root>div{background:${DK ? '#000000' : '#FFFFFF'}!important;color:${DK ? '#F5F5F7' : '#1D1D1F'}!important}#root>div{min-height:100vh}` + ADAPT() + (DK ? DKCSS : '')}</style>
      <div ref={measure} style={{ width: '100%', height: 0 }} />
      <div style={{ zoom: String(Z), color: t.text.primary }}>
      {/* 16.11.2026: на телефоне название и кнопка темы — в закрепленной шапке вместе с вкладками (data-mtop) */}
      <div ref={ph} style={{ width: '100%', height: fx ? topH / Z + (m ? -po : 14) : 0 }} />
      <div data-gdbar="1" ref={(el) => { barEl.current = el; bar(el); }} style={{ ...(m ? { position: 'sticky', top: 0, zIndex: 20, margin: 0, marginTop: fx ? 0 : -po, padding: `calc(${6 + po}px + var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px)) 0 8px` /* 16.11.2026: в Telegram на весь экран — ниже его кнопок; шапка начинается у самого верха — при прокрутке не сдвигается; отступы между строками одинаковые (8) */, background: DK ? '#000000' : t.bg.base } : { position: 'sticky', top: 0, zIndex: 20, margin: 0, padding: '14px 0 12px', background: DK ? '#000000' : t.bg.base, boxShadow: sc ? '0 6px 8px -8px rgba(0,0,0,0.25)' : 'none', transition: 'box-shadow .15s' }), ...(fx ? { position: 'fixed', top: 0, left: fx.l / Z, width: fx.w / Z, margin: 0, boxSizing: 'border-box' } : {}), transition: 'transform .2s ease, box-shadow .15s', ...(bhid && mode === 'c' ? { transform: 'translateY(-110%)', pointerEvents: 'none' } : {}) } as any} data-gdbar-hidden={bhid && mode === 'c' ? '1' : undefined}>
      {false && m && mode === 'd' && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{mode === 'd' && votes.length > 0 && <div role="tablist" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 3, gap: 2, height: 50, boxSizing: 'border-box', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{([['all', votes.length, plv(votes.length).replace(/^\d+ /, ''), t.text.primary], ['acc', nAcc, 'принято', INK[0]], ['rej', votes.length - nAcc, 'отклонено', votes.length - nAcc ? INK[1] : t.text.primary]] as const).map(([k, n, l, c]) => <button key={k} data-f={k} role="tab" aria-selected={filter === k} onClick={() => setF(k)} style={{ ...mt2(filter === k), minWidth: 0, minHeight: 44, padding: '0 2px', fontSize: w < 370 ? 13 : 14, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis' }}><b style={{ color: c }}>{n}</b> {l}</button>)}</div>}{mode === 'd' && <div style={{ height: 44, display: 'flex' }}>{sbox}</div>}{mode === 'd' && (showHits || !votes.length) && <div style={{ fontSize: 14, color: t.text.secondary, padding: '0 2px', fontVariantNumeric: 'tabular-nums' }}>{showHits ? <>{FAV_ONLY && !qq ? 'Сохраненные: ' : 'Найдено: '}<b style={{ color: t.text.primary }}>{nHits}</b> {plv(nHits).replace(/^\d+ /, '')}{qq ? ' за все дни' : ''}</> : 'Пленарного заседания не было'}</div>}</div>}
      
      {/* 12.11.2026: компоновка по макету владельца — на компьютере одна строка: название, вкладки, поиск, «Фильтры», тема; месяц — в колонке календаря */}
      {!m && <div data-gdtop="1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'nowrap' /* 16.11.2026: в одну строку — поиск сужается, «Фильтры» и кнопка темы не переносятся */ }}>
        {hid && <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none', marginRight: 6 }}><svg width="26" height="26" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="8" width="56" height="52" rx="10" fill={t.text.accent} /><rect x="16" y="2" width="6" height="14" rx="3" fill={t.text.accent} /><rect x="42" y="2" width="6" height="14" rx="3" fill={t.text.accent} /><text x="32" y="50" fontFamily="Georgia,serif" fontSize="30" fontWeight="700" textAnchor="middle" fill="#fff">§</text></svg><div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, color: t.text.primary, whiteSpace: 'nowrap' }}>Календарь законов</div></div>}
        <div role="tablist" style={{ display: 'flex', flex: 'none', padding: 3, height: 44, boxSizing: 'border-box', gap: 2, borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{(TABS).map(([k, l]) => <button key={k} role="tab" aria-selected={mode === k} onClick={() => { if (k === 'l') { CSNAP = null; setCmk(calCk(new Date())); } setMode(k); window.scrollTo(0, 0); }} style={mt2(mode === k)}><span style={{ display: 'inline-grid' }} /* 16.11.2026: ширина кнопки — по жирному тексту, при переключении вкладки не сдвигаются */><span aria-hidden="true" style={{ gridArea: '1 / 1', visibility: 'hidden', fontWeight: t.weight.semibold }}>{l}</span><span style={{ gridArea: '1 / 1' }}>{l}</span></span></button>)}</div>
        
        
        <span style={{ flex: '1 1 0' }} />
        {mode === 'c' && <div style={{ flex: '0 1 380px', minWidth: 72 }}>{cbox}</div>}
        {mode === 'c' && <div style={{ flex: 'none' }}><ZBar m={m} inline /></div>}
        {mode === 'l' && <div style={{ flex: '0 1 380px', minWidth: 72 }}>{lbox}</div>}
        {mode === 'l' && <div style={{ flex: 'none' }} /* 16.11.2026: «Фильтры» не сжимаются — поиск не наезжает на кнопку */><ZBar m={m} inline laws /></div>}
        {hid && <span style={{ display: 'inline-flex', gap: 8, flex: 'none' }}><GuideBtn t={t} m={m} onClick={() => setGdOpen(!gdOpen)} />{thBtn}</span>}
      </div>{mode === 'c' && <ZBar m={m} chipsOnly />}{mode === 'l' && <ZBar m={m} chipsOnly laws />}{false && votes.length > 0 && <div role="tablist" style={{ display: 'flex', padding: 3, gap: 2, height: 44, boxSizing: 'border-box', borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{([['all', votes.length, plv(votes.length).replace(/^\d+ /, ''), t.text.primary], ['acc', nAcc, 'принято', INK[0]], ['rej', votes.length - nAcc, 'отклонено', votes.length - nAcc ? INK[1] : t.text.primary]] as const).map(([k, n, l, c]) => <button key={k} data-f={k} role="tab" aria-selected={filter === k} onClick={() => setF(k)} style={mt2(filter === k)}><b style={{ color: c }}>{n}</b> {l}</button>)}</div>}</div>}
      
      {m && <div data-mtop="1" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{hid && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, margin: '2px 2px 0' }}><div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, color: t.text.primary }}>Календарь законов</div><span style={{ display: 'inline-flex', gap: 8, flex: 'none' }}><GuideBtn t={t} m={m} onClick={() => setGdOpen(!gdOpen)} />{thBtn}</span></div>}{/* 16.11.2026: разделы — внизу экрана, под большим пальцем (решение владельца); вид кнопок тот же, что был в шапке */}{/* панель — прямо в body (portal), не внутри закрепленной шапки, и непрозрачная: без размытия и без просвечивающего текста — прокрутка у нижнего края не тормозит */}{createPortal(<div data-mnav="1" data-mnavbar="1" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 48, boxSizing: 'border-box', padding: '5px 14px calc(5px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))', background: DK ? '#000000' : '#FFFFFF', borderTop: `1px solid ${t.border.subtle}`, fontFamily: t.font.family, color: t.text.primary } as any}><div role="tablist" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 3, gap: 2, height: 56, boxSizing: 'border-box', borderRadius: 12, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{(TABS).map(([k, l]) => <button key={k} role="tab" aria-selected={(hl || mode) === k} onClick={() => goTabA(k)} style={{ ...mt2((hl || mode) === k), transition: 'background-color .18s, color .18s, box-shadow .18s', minWidth: 0, minHeight: 50, padding: '0 2px', fontSize: 11, letterSpacing: '-0.01em', display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center', whiteSpace: 'normal', lineHeight: 1.12, borderRadius: 9, flex: k === 'd' ? '0.8 1 0' : k === 'l' ? '0.95 1 0' : '1.15 1 0' /* 15.11.2026: четыре вкладки — «Вступают в силу» в две строки */ }}><svg data-mnavic={k} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={(hl || mode) === k ? t.text.accent : 'currentColor'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block', opacity: (hl || mode) === k ? 1 : 0.7 }}>{k === 'l' ? <path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 006 0zM17 7l-3 7a3 3 0 006 0zM8 21h8" /> : k === 'c' ? <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></> : k === 'i' ? <path d="M5 20V11M12 20V4M19 20v-6" /> : <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M8 10h8M8 14h5" /></>}</svg><span style={{ display: 'flex', alignItems: 'center', minHeight: 25 }}><span>{k === 'l' ? <>Вступают<br />в силу</> : k === 'c' ? <>Работа<br />госорганов</> : k === 'i' ? <>Пленарные<br />заседания</> : l}</span></span></button>)}</div></div>, document.body)}
        {(mode === 'i' || mode === 'd') && <div data-hslot="1" style={{ height: 38, display: 'flex', flexDirection: 'column', justifyContent: 'center' }} />}
        {(mode === 'c' || mode === 'l') && <div data-msearch="1" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: '1 1 0', minWidth: 0 }}>{mode === 'l' ? lbox : cbox}</div>{mode === 'l' ? <ZBar m={m} inline laws /> : <ZBar m={m} inline />}</div>}
        {mode === 'c' && <ZBar m={m} chipsOnly />}{mode === 'l' && <ZBar m={m} chipsOnly laws />}</div>}
      {mode === 'd' && <>
      {false && (!!qq || !votes.length) && <div style={{ marginTop: 12, fontSize: 14, color: t.text.secondary, fontVariantNumeric: 'tabular-nums' }}>{qq ? <>Найдено: <b style={{ color: t.text.primary }}>{nHits}</b> {plv(nHits).replace(/^\d+ /, '')} за все дни</> : votes.length ? null : 'Пленарного заседания не было'}</div>}
      {false && <div role="tablist" style={{ display: 'flex', marginTop: 8, padding: 3, gap: 2, borderRadius: 10, background: t.bg.subtle, border: `1px solid ${t.border.subtle}` }}>{([['v', 'Голосования', votes.length], ['s', 'Сводка', null]] as const).map(([k, l, c]) => <button key={k} role="tab" aria-selected={view === k} onClick={() => { setView(k); window.scrollTo(0, 0); }} style={{ flex: 1, minWidth: 0, minHeight: 40, border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: t.font.family, fontSize: 15, fontWeight: view === k ? t.weight.semibold : t.weight.regular, background: view === k ? t.bg.base : 'transparent', boxShadow: view === k ? `0 1px 3px ${t.border.default}` : 'none', color: t.text.primary }}>{l}{c != null && <span style={{ color: t.text.tertiary }}> {c}</span>}</button>)}</div>}
      </>}
      </div>
      {gdOpen && <Guide t={t} m={m} go={(k: string) => { if (modeR.current !== k) goTab(k); }} onClose={() => setGdOpen(false)} />}{gdSt && <GdWait st={gdSt} t={t} />}<div data-swclip="1" ref={clipR} style={{ display: gdSt ? 'none' : m ? 'block' : 'contents', position: 'relative', overflowX: 'clip', touchAction: m ? 'pan-y' : undefined, minHeight: m ? 'calc(100svh - 345px)' /* 16.11.2026: короткий раздел — подвал сразу под ним, без пустого экрана; svh — высота не скачет вместе с панелью браузера */ : undefined } as any}><div data-swipe="1" ref={swR} style={{ display: m ? 'flow-root' : 'contents' } /* 16.11.2026: отступ первого элемента страницы не выходит наружу — страницы начинаются на одной высоте, календарь не подпрыгивает */}>{paneFor(mode)}</div>{m && peek && <div data-swpeek="1" ref={pkR} aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: peek.top, transform: `translateX(${peek.dir * 100}%)`, pointerEvents: 'none' }}>{paneFor(peek.k, true)}</div>}</div>
      <div style={{ height: 8 }} />
      <p style={{ fontSize: 14, color: t.text.secondary, lineHeight: 1.5, visibility: m && peek ? 'hidden' : undefined /* 16.11.2026: при перелистывании разделов въезжающая страница не накладывается на подвал */ }}>Источники: {SRCS.map(([s, u], i) => <span key={s}>{i ? ', ' : ''}<a href={u} style={{ color: 'inherit' }}>{s}</a></span>)}</p>
      <p data-subs="1" style={{ fontSize: 14, color: t.text.secondary, lineHeight: 1.5, marginTop: -6, visibility: m && peek ? 'hidden' : undefined }}><a href={`${SITE}/bill/`} style={{ color: t.text.accent }}>Все законопроекты</a> · <a href={`${SITE}/feed/`} style={{ color: t.text.accent }}>Подписки: RSS и календарь .ics</a></p>
      {m && <div data-mnavsp="1" style={{ height: 'calc(42px + max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)))' }} />}
      </div>
      {m && <ToTop t={t} my={mode === 'l' || mode === 'i'} cal={mode === 'c' && (cview === 'days' || !!(cq || '').trim())} />}{m && <CalFab t={t} on={mode === 'c' && !peek && (cview === 'days' || !!(cq || '').trim())} />}
    </Page>
  );
}

/* Приостановленный «Новый вид» (ShablonApp / MaketApp / buildMkD / ViewToggle) вынесен в maket/maket.tsx и в сборку сайта не входит. На сайте — CalendarApp. */
export default function App() {
  return <CalendarApp />;
}
