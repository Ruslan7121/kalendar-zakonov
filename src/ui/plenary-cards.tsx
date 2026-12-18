import { Recovery } from './recovery';
import { useGrokTheme, DK, nvTile, nvStg } from './appearance';
import { nvPill, nvMix } from './nv';
import { NvRing } from './common-controls';
import { useState, useEffect } from 'grok/canvas';
import { loadPlenaryPilotCopy } from './plenary-pilot';
type BillTileProps = {
  rc?: string;
  za?: number | null;
  ty?: string;
  name: any;
  meta?: any;
  nr?: boolean;
  onClick: () => void;
  title?: string;
  attr?: any;
  star?: boolean;
};
export function BillTile(props: BillTileProps) {
  return (
    <Recovery label="законопроект" reset={props.title}>
      <BillTileBody {...props} />
    </Recovery>
  );
}
function BillTileBody({ rc, za, ty, name, meta, nr, onClick, title, attr, star }: BillTileProps) {
  const t = useGrokTheme();
  const plen = attr?.['data-itile'] === '1';
  const stage = /^1/.test(ty || '') ? 1 : /^2/.test(ty || '') ? 2 : /^3/.test(ty || '') ? 3 : 0;
  const gold = DK || attr?.['data-imtile'] ? '#FFD60A' : '#806400';
  return (
    <div
      {...attr}
      className="gd-rw"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(k: any) => {
        if (k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ')) {
          k.preventDefault();
          onClick();
        }
      }}
      title={meta ? [title, meta].filter(Boolean).join(' · ') : title}
      style={{
        ...nvTile(nr ? undefined : rc, plen),
        ...(nr
          ? {
              border: `var(--pl-rim,1px) dashed ${DK ? t.border.default : 'rgba(0,0,0,.5)'}` /* 18.11.2026: на светлом фоне пунктир темнее — был почти не виден */,
              background: 'transparent',
              boxShadow: 'none',
            }
          : {}),
        position: 'relative',
        height: '100%',
        ...(plen ? { minWidth: 0, boxSizing: 'border-box' } : {}),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        textAlign: 'left',
        gap: 6,
        padding: plen ? '9px 8px' : 12,
        cursor: 'pointer',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        {ty ? (
          <span
            data-sread={attr?.['data-imtile'] && stage ? stage : undefined}
            style={
              plen && stage
                ? {
                    ...nvPill(gold),
                    background: stage === 1 ? 'transparent' : stage === 2 ? nvMix(gold, 25) : gold,
                    border: `1px solid ${gold}`,
                    color: stage === 3 ? (DK ? '#1A1E25' : '#FFFFFF') : gold,
                  }
                : nvPill(nvStg(ty))
            }
          >
            {ty}
          </span>
        ) : nr ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: 22,
              padding: '0 9px',
              borderRadius: 9999,
              border: `1px solid ${t.border.default}`,
              color: t.text.secondary,
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            в повестке
          </span>
        ) : (
          <span />
        )}
        {za != null && rc ? (
          plen ? (
            <span
              style={{
                fontSize: 15,
                lineHeight: 1.15,
                fontWeight: 600,
                color: rc,
                whiteSpace: 'nowrap',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              за <span style={{ fontWeight: 650 }}>{Math.round(za / 4.5)}%</span>
            </span>
          ) : (
            <NvRing n={String(za)} p={za / 4.5} c={rc} size={34} />
          )
        ) : null}
      </span>
      <span
        lang={plen ? 'ru' : undefined}
        style={{
          fontSize: 15,
          lineHeight: 1.4,
          fontWeight: plen ? t.weight.semibold : 600,
          color: nr ? t.text.secondary : t.text.primary,
          overflowWrap: 'anywhere',
          ...(plen
            ? {
                minWidth: 0,
                maxWidth: '100%',
                boxSizing: 'border-box',
                whiteSpace: 'normal',
                wordBreak: 'normal',
                hyphens: 'auto',
                WebkitHyphens: 'auto',
              }
            : {}),
          ...(plen && star ? { paddingBottom: 18 } : {}),
        }}
      >
        {name}
      </span>
      {star && plen ? (
        <span
          data-mystar="1"
          aria-label="В избранном"
          title="В избранном"
          style={{ position: 'absolute', right: 8, bottom: 9, color: gold, lineHeight: 0 }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3.2l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.3l-5.9 3.1 1.13-6.58-4.78-4.66 6.6-.96L12 3.2z" />
          </svg>
        </span>
      ) : star ? (
        <span
          data-mystar="1"
          style={{
            alignSelf: 'flex-start',
            fontSize: 11,
            fontWeight: 700,
            color: t.text.accent,
            background: nvMix(t.text.accent, 16),
            borderRadius: 9999,
            padding: '1px 8px',
          }}
        >
          ★ Для вас
        </span>
      ) : null}
    </div>
  );
}
export function PlenarySummary({
  id,
  no,
  title,
  text,
  audience,
  pairs,
  rejected,
  question,
}: {
  id?: string;
  no?: string;
  title: string;
  text: string[];
  audience?: string;
  pairs?: [string, string][];
  rejected?: boolean;
  question?: string | null;
}) {
  const copy = usePilotCopy(id);
  const paragraphs =
    copy?.sut ||
    (audience && !text.includes(audience)
      ? text.length > 1
        ? text.map((p, i) => (i === 1 ? p + ' ' + audience : p))
        : text.concat(audience)
      : text);
  const columns =
    copy?.comparison ||
    (pairs?.length
      ? [
          ['Что сейчас', pairs.map((x) => x[0]).join('\n')],
          [rejected ? 'Что предлагалось' : 'Что предлагается', pairs.map((x) => x[1]).join('\n')],
        ]
      : []);
  return (
    <>
      <div data-sec="sut" data-p9s="">
        <details>
          <summary>
            {no ? 'Суть законопроекта' : 'Суть'} <b>{no ? '№ ' + no : 'Официальное название'}</b>
          </summary>
          <p>{title}</p>
        </details>
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {question && <p data-voteq="1">{question}</p>}
      </div>
      {columns.length > 0 && (
        <div data-p9c="">
          <div>{copy?.label || 'Что меняется'}</div>
          <section>
            {columns.map(([label, p]) => (
              <div key={label}>
                <div>{label}</div>
                <p>{p}</p>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
export function PilotShort({ id, fallback }: { id: string; fallback: string }) {
  return usePilotCopy(id)?.short || fallback;
}
export function usePilotCopy(id?: string) {
  const [copy, setCopy] = useState<Awaited<ReturnType<typeof loadPlenaryPilotCopy>>>();
  useEffect(() => {
    if (id) loadPlenaryPilotCopy(id).then(setCopy, () => {});
  }, [id]);
  return copy;
}
