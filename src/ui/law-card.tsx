import React from 'react';
import { useGrokTheme, BLUE_, nvBlk, NVH, NVLK, DK, nvTile } from './appearance';
import { normQ, lawNo } from './filters';
import { nvMix, nvPill } from './nv';
import { pd } from './misc';
import { INK } from './theme';
import { lawLinks, lawId } from './laws';
import { LawActionIcon, LawShare, LawCalendar } from './law-actions';
import { NvModal, NvDate } from './common-controls';
export const LawCard = React.memo(function LawCard({
  x,
  on,
  m,
  qn,
  day,
  setOp,
  FavStar,
  ZTags,
}: {
  x: {
    title: string;
    d: string;
    mk: string;
    i: number;
    law?: string;
    tg?: [string[], string[], string[]];
    note?: string;
    sut?: string;
    who?: string;
    was?: string;
    now?: string;
  };
  on: boolean;
  m: boolean;
  qn: string;
  day: number;
  dark: boolean;
  setOp: (id: string | null) => void;
  FavStar: React.ComponentType<{ bill: string }>;
  ZTags: React.ComponentType<{ g: [string[], string[], string[]]; outline: boolean; k: string }>;
}) {
  const t = useGrokTheme();
  const t0 = new Date(day);
  const d = x.d;
  const qw = qn ? qn.split(/\s+/).filter(Boolean) : [];
  const hl = (s0: string) => {
    if (!qw.length || !s0) return s0;
    const low = normQ(s0);
    const out: any[] = [];
    let i = 0;
    while (i < s0.length) {
      let best = -1,
        len = 0;
      for (const w of qw) {
        const j = low.indexOf(w, i);
        if (j >= 0 && (best < 0 || j < best)) {
          best = j;
          len = w.length;
        }
      }
      if (best < 0) {
        out.push(s0.slice(i));
        break;
      }
      if (best > i) out.push(s0.slice(i, best));
      out.push(
        <mark
          key={best}
          style={{ background: nvMix(t.text.accent, 28), color: 'inherit', borderRadius: 3, padding: '0 1px' }}
        >
          {s0.slice(best, best + len)}
        </mark>,
      );
      i = best + len;
    }
    return out;
  };
  const h = {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: BLUE_(),
    marginBottom: 4,
  } as const;
  const dw = (n: number) => {
    const q = n % 10,
      w = n % 100;
    return q === 1 && w !== 11 ? 'день' : q >= 2 && q <= 4 && (w < 12 || w > 14) ? 'дня' : 'дней';
  };
  const blk = { ...nvBlk(), padding: 16, minWidth: 0, overflowWrap: 'anywhere' } as any;
  const p15 = { margin: 0, fontSize: 15, lineHeight: 1.55, color: t.text.primary } as any;
  const hN = NVH();
  const actionStyle = {
    ...NVLK(t),
    width: '100%',
    minHeight: 44,
    height: 'auto',
    justifyContent: 'center',
    whiteSpace: 'normal',
    textAlign: 'center',
    padding: '6px 12px',
    gap: 8,
    boxSizing: 'border-box',
    fontSize: 15,
    fontWeight: 600,
    color: DK ? '#81BFFF' : '#0754A8',
    background: 'transparent',
    border: '1px solid currentColor',
  };
  const id = `${x.mk}#${x.i}`;
  const dt = pd(d);
  const p = dt <= t0;
  const c = p ? INK[0] : DK ? '#409CFF' : '#0A66D6';
  const dd = Math.round((+dt - +t0) / 864e5);
  const st = p ? 'действует' : dd <= 0 ? 'сегодня' : dd === 1 ? 'завтра' : `через ${dd} ${dw(dd)}`;
  const actions = on && (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 8 }}>
      {lawLinks(x).map((l, i) => (
        <a key={i} href={l.u} className="gd-lnk" style={actionStyle}>
          <LawActionIcon path="M14 3h7v7M21 3 10 14M10 5H4v15h15v-6" />
          {l.t}
        </a>
      ))}
      <LawShare x={x} st={actionStyle} />
      <LawCalendar x={x} st={actionStyle} />
    </div>
  );
  return (
    <div data-lo={id}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={on}
        className="gd-row"
        onClick={() => setOp(on ? null : id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOp(on ? null : id);
          }
        }}
        style={{ ...nvTile(c, true), padding: '9px 8px', overflowWrap: 'anywhere' }}
      >
        <span style={{ ...nvPill(c), verticalAlign: 'middle', margin: '0 6px 2px 0' }}>{st}</span>
        <span
          style={{
            verticalAlign: 'middle',
            fontSize: 15,
            lineHeight: 1.4,
            fontWeight: t.weight.semibold,
            color: t.text.primary,
          }}
        >
          {hl(x.title)}
        </span>
      </div>
      {on && (
        <NvModal onClose={() => setOp(null)} c={c} m={m}>
          <div data-lbody="1">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: m ? '10px 48px 8px 14px' : '16px 56px 10px 18px',
              }}
            >
              <NvDate calendar d={dt} c={c} />
              <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                <span style={nvPill(c)}>{st}</span>
                <span style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.25 }}>{x.title}</span>
                <span
                  style={{
                    fontSize: 13,
                    color: t.text.secondary,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  {x.law || 'Номер закона в источнике не указан'}
                  {x.law && lawNo(x.law) && <FavStar bill={lawNo(x.law)!} />}
                </span>
              </div>
            </div>
            {/* 03.12.2026: плашки «Для кого / Тема / Что меняется» — как в карточке законопроекта, под реквизитами, перед «Суть»; без меток блок не выводим */}
            {x.tg && (x.tg[0]?.length || x.tg[1]?.length || x.tg[2]?.length) ? (
              <div
                data-ltags="1"
                style={{ padding: m ? '0 14px 8px' : '0 18px 10px', fontSize: 14, overflowWrap: 'anywhere' } as any}
              >
                <ZTags outline g={x.tg} k={lawNo(x.law) || lawId(x)} />
              </div>
            ) : null}
            <div
              style={{
                padding: m ? '4px 16px 14px' : '4px 16px 18px',
                display: 'grid',
                gridTemplateColumns: m || !(x.was || x.now) ? '1fr' : '1fr 1.2fr',
                gap: 18,
                alignItems: 'start',
              }}
            >
              <div style={{ ...blk, display: 'flex', flexDirection: 'column', gap: 18 }}>
                {x.sut && (
                  <div>
                    <div style={hN}>Суть</div>
                    {String(x.sut)
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((p, i) => (
                        <p key={i} style={{ ...p15, fontSize: 16, lineHeight: 1.65, marginTop: i ? 10 : 0 }}>
                          {p}
                        </p>
                      ))}
                  </div>
                )}
                {x.who && (
                  <div style={{ padding: 10, background: DK ? '#243855' : '#CFE5FF', borderRadius: 10 }}>
                    <div style={DK ? hN : { ...hN, color: '#074D9E' }}>Кого коснётся</div>
                    <p style={p15}>{x.who}</p>
                  </div>
                )}
                {x.note && !/^Дата ориентировочная\s*:/i.test(String(x.note).trim()) && (
                  <div style={{ fontSize: 13, color: t.text.tertiary }}>{x.note}</div>
                )}
                {!(x.was || x.now) && actions}
              </div>
              {(x.was || x.now) && (
                <div style={{ ...blk, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ ...hN, marginBottom: 0 }}>Что изменилось</div>
                  <div style={{ display: 'grid', gridTemplateColumns: x.was && x.now ? '1fr 1fr' : '1fr', gap: 8 }}>
                    {x.was && (
                      <div
                        style={{
                          borderRadius: 10,
                          padding: '8px 10px',
                          border: `1px solid ${DK ? '#ABB3C2' : '#586579'}`,
                        }}
                      >
                        <div style={{ ...h, color: t.text.secondary }}>Было</div>
                        <p style={{ ...p15, fontSize: 14 }}>{x.was}</p>
                      </div>
                    )}
                    {x.now && (
                      <div style={{ borderRadius: 10, padding: '8px 10px', border: '1px solid #36AC66' }}>
                        <div style={{ ...h, color: INK[0] }}>Стало</div>
                        <p style={{ ...p15, fontSize: 14 }}>{x.now}</p>
                      </div>
                    )}
                  </div>
                  {actions}
                </div>
              )}
            </div>
          </div>
        </NvModal>
      )}
    </div>
  );
});
