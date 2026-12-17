import { enterModal } from './modal-history';
import { useGrokTheme, DK } from './appearance';
import { useRef, useState, useEffect, useLayoutEffect, createPortal } from 'grok/canvas';
import { nvMix, playCardOut, RMO, CARD_FADE, CARD_UP } from './nv';
import { EMI, PHItem, OMF, OMMI, OMWD, useHSlot } from './orgs';
import { useSelection, topFeedback, DateArrow } from './interface';
import { useEscape } from './layers';
import { MON } from './misc';
export function CopyTip({ s }: { s: string }) {
  const t = useGrokTheme();
  const r = useRef<HTMLSpanElement | null>(null);
  const [dx, setDx] = useState<number | null>(null);
  useEffect(() => {
    const el = r.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    const w = el.closest('[data-gdwin]') as HTMLElement | null;
    const c = w ? w.getBoundingClientRect() : { left: 0, right: window.innerWidth };
    const pad = 12;
    let d = 0;
    if (b.right > c.right - pad) d = c.right - pad - b.right;
    if (b.left + d < c.left + pad) d = c.left + pad - b.left;
    setDx(d);
  }, [s]);
  return (
    <span
      ref={r}
      role="status"
      data-copytip="1"
      style={{
        position: 'absolute',
        left: 0,
        bottom: 'calc(100% + 6px)',
        zIndex: 5,
        padding: '5px 10px',
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        background: t.text.primary,
        color: t.bg.base,
        pointerEvents: 'none',
        transform: `translateX(${dx || 0}px)`,
        visibility: dx === null ? 'hidden' : 'visible',
      }}
    >
      {s}
    </span>
  );
}
export function MSBox({ v, set, k, group }: { v: string; set: (s: string) => void; k: string; group?: string }) {
  const t = useGrokTheme();
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        height: 38,
        boxSizing: 'border-box',
        padding: '0 14px',
        borderRadius: 10,
        background: `linear-gradient(${t.bg.subtle}, ${t.bg.subtle}), ${t.bg.base}`,
        border: `1px solid ${t.border.subtle}`,
        cursor: 'text',
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke={t.text.tertiary}
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4.2-4.2" />
      </svg>
      <input
        {...{ ['data-' + k]: '1' }}
        value={v}
        onChange={(e: any) => set(e.target.value)}
        placeholder={group ? 'Поиск по меткам' : 'Поиск'}
        aria-label={group ? `Поиск по меткам: ${group}` : 'Поиск'}
        enterKeyHint="search"
        onKeyDown={(e: any) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          border: 'none',
          outline: 'none',
          background: 'transparent',
          padding: 0,
          fontFamily: t.font.family,
          fontSize: 16,
          color: t.text.primary,
        }}
      />
      {v && (
        <button
          aria-label="Очистить"
          onClick={() => set('')}
          style={{
            flexShrink: 0,
            width: 24,
            height: 24,
            padding: 0,
            border: 'none',
            cursor: 'pointer',
            background: 'transparent',
            color: t.text.tertiary,
            fontSize: 18,
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </label>
  );
}
export function MFBtn({ n, open, onClick, k }: { n: number; open: boolean; onClick: () => void; k: string }) {
  const t = useGrokTheme();
  return (
    <button
      data-filter=""
      type="button"
      {...{ ['data-' + k]: '1' }}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        flexShrink: 0,
        minHeight: k === 'zbar-open' ? 'var(--filter-height,38px)' : 38,
        padding: '0 14px',
        borderRadius: 12,
        border: `1px solid ${n ? t.text.accent : t.border.default}`,
        background: t.bg.base,
        color: n ? t.text.accent : t.text.primary,
        fontFamily: t.font.family,
        fontSize: 14,
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 6h14M5 12h14M5 18h14" />
      </svg>
      Фильтры
      {n ? (
        <span
          style={{
            background: t.text.accent,
            color: t.bg.base,
            borderRadius: 9999,
            fontSize: 11,
            padding: '0 6px',
            lineHeight: '18px',
          }}
        >
          {n}
        </span>
      ) : null}
    </button>
  );
}
export function EmptyState({
  icon,
  title,
  text,
  btn,
  onBtn,
  k,
}: {
  icon: string;
  title: string;
  text: string;
  btn?: string;
  onBtn?: () => void;
  k?: string;
}) {
  const t = useGrokTheme();
  return (
    <div data-empty={k || '1'} role="status" style={{ textAlign: 'center', padding: '26px 14px', margin: '8px 0' }}>
      <span
        aria-hidden
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          margin: '0 auto 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: nvMix(t.text.accent, 14),
          color: t.text.accent,
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={EMI[icon] || EMI.cal} />
        </svg>
      </span>
      <b style={{ display: 'block', fontSize: 17, marginBottom: 6, color: t.text.primary }}>{title}</b>
      <p style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.45, color: t.text.secondary }}>{text}</p>
      {btn && onBtn && (
        <button
          type="button"
          data-emptybtn="1"
          onClick={onBtn}
          style={{
            minHeight: 44,
            padding: '0 20px',
            border: 'none',
            borderRadius: 12,
            background: t.text.accent,
            color: DK ? '#04101F' : '#FFFFFF',
            font: 'inherit',
            fontSize: 15,
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          {btn}
        </button>
      )}
    </div>
  );
}
export function PeriodHead({
  ns,
  m,
  modes,
  mode,
  setMode,
  label,
  step,
  atTarget,
  onJump,
  cap,
  strip,
  anchor,
  today,
  cell,
  items,
  done,
  nextStatus,
}: {
  nextStatus?: string;
  done?: string;
  ns: string;
  m: boolean;
  modes: [string, string][];
  mode: string;
  setMode: (k: string) => void;
  label: string;
  step: (n: number) => void;
  atTarget: boolean;
  onJump: () => void;
  cap?: string;
  strip: { k: string; w: string; n: number; on: boolean; has: boolean; f: () => void }[] | null;
  anchor: Date;
  today: Date;
  cell: (d: Date) => { on: boolean; has: boolean; f: () => void };
  items: PHItem[] | null;
}) {
  const t = useGrokTheme();
  const dk = t.kind === 'dark';
  const [open, setOpen] = useState(false);
  const [vm, setVm] = useState<Date>(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const ac = t.text.accent;
  const on = dk ? 'rgba(64,156,255,.16)' : 'rgba(10,100,214,.1)';
  const isCal = mode === 'day' || mode === 'week';
  const arrow = {
    width: 44,
    height: 44,
    padding: 0,
    border: 'none',
    borderRadius: 12,
    background: 'transparent',
    color: t.text.secondary,
    fontSize: 30,
    lineHeight: 1,
    cursor: 'pointer',
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  } as any;
  const selRef = useSelection(mode);
  const y = vm.getFullYear(),
    mo = vm.getMonth();
  const off = (new Date(y, mo, 1).getDay() + 6) % 7;
  const nd = new Date(y, mo + 1, 0).getDate();
  const cells: any[] = [];
  if (open && isCal) {
    for (let i = 0; i < off; i++) cells.push(<span key={'e' + i} />);
    for (let d = 1; d <= nd; d++) {
      const x = new Date(y, mo, d);
      const c = cell(x);
      const td = x.toDateString() === today.toDateString();
      cells.push(
        <button
          key={d}
          type="button"
          data-cell={OMF(x)}
          {...{ [`data-${ns}cell`]: OMF(x) }}
          aria-pressed={c.on}
          onClick={c.f}
          style={{
            position: 'relative',
            height: 34,
            padding: 0,
            border: `1.5px solid ${c.on ? ac : td ? t.border.default : t.border.subtle}`,
            background: c.on ? on : 'transparent',
            color: c.on ? ac : t.text.primary,
            fontWeight: c.on ? 700 : 400,
            font: 'inherit',
            fontSize: 14,
            borderRadius: 10,
            cursor: 'pointer',
            opacity: c.has || c.on ? 1 : 0.45,
          }}
        >
          {d}
          {c.has && (
            <i
              aria-hidden
              style={{
                position: 'absolute',
                left: '50%',
                bottom: 3,
                width: 4,
                height: 4,
                marginLeft: -2,
                borderRadius: 2,
                background: dk ? '#3CCB7F' : '#1B9E5A',
              }}
            />
          )}
        </button>,
      );
    }
  }
  return (
    <div
      onClickCapture={topFeedback}
      data-periodhead="1"
      style={{
        display: 'flex',
        flexDirection: 'column',
        marginBottom: -6 /* 22.11.2026: ближе к списку под выбором даты */,
      }}
    >
      <div
        role="tablist"
        data-slide=""
        ref={selRef}
        aria-label="Период"
        style={{
          display: 'flex',
          gap: 2,
          padding: 3,
          borderRadius: 12,
          background: t.bg.subtle,
          border: `1px solid ${t.border.default}`,
        }}
      >
        {modes.map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            {...{ [`data-${ns}mode`]: k }}
            aria-selected={mode === k}
            onClick={() => setMode(k)}
            style={{
              flex: 1,
              minWidth: 0,
              height: 34,
              border: 'none',
              borderRadius: 9,
              background: mode === k ? (dk ? '#1C1C1E' : '#FFFFFF') : 'transparent',
              color: mode === k ? ac : t.text.secondary,
              font: 'inherit',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: mode === k ? '0 1px 3px rgba(0,0,0,.3)' : 'none',
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div
        {...{ [`data-${ns}row`]: '1' }}
        style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, height: 44 }}
      >
        <button
          type="button"
          {...{ [`data-${ns}prev`]: '1' }}
          aria-label="Назад"
          onClick={() => step(-1)}
          style={arrow}
        >
          <DateArrow direction="back" />
        </button>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <button
            type="button"
            {...{ [`data-${ns}label`]: '1' }}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setVm(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
            }}
            style={{
              width: '100%',
              minWidth: 0,
              height: 28,
              border: 'none',
              background: 'transparent',
              color: t.text.primary,
              font: 'inherit',
              fontSize: 15.5,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              cursor: 'pointer',
              ...(ns === 'im'
                ? { transform: atTarget ? 'translateY(0)' : 'translateY(-11px)', transition: 'transform .16s ease-out' }
                : {}),
            }}
          >
            <span data-date-change="">{label}</span>{' '}
            <span aria-hidden style={{ fontSize: 11, color: t.text.tertiary }}>
              {open ? '▴' : '▾'}
            </span>
          </button>
          {ns === 'im' ? (
            <button
              type="button"
              data-imjump="1"
              aria-hidden={atTarget}
              tabIndex={atTarget ? -1 : 0}
              disabled={atTarget}
              onClick={() => {
                if (!atTarget) onJump();
              }}
              style={{
                position: 'absolute',
                bottom: 0,
                height: 25,
                opacity: atTarget ? 0 : 1,
                transform: atTarget ? 'translateY(5px)' : 'translateY(0)',
                transition: 'opacity .16s ease-out, transform .16s ease-out',
                pointerEvents: atTarget ? 'none' : 'auto',
                border: '1px solid ' + ac,
                borderRadius: 13,
                padding: '0 10px',
                background: 'transparent',
                color: ac,
                fontFamily: t.font.family,
                fontSize: 12,
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                cursor: atTarget ? 'default' : 'pointer',
              }}
            >
              {cap === 'сегодня' ? 'Сегодня' : 'Крайнее заседание'}
            </button>
          ) : (
            <div
              {...{ [`data-${ns}cap`]: '1' }}
              aria-hidden={cap ? undefined : true}
              style={{
                fontSize: 11.5,
                lineHeight: 1.2,
                minHeight: '1.2em',
                marginTop: -2,
                color: t.text.tertiary,
                whiteSpace: 'nowrap',
                visibility: cap ? 'visible' : 'hidden',
              }}
            >
              {cap || '\u00A0'}
            </div>
          )}
        </div>
        <button
          type="button"
          {...{ [`data-${ns}next`]: '1' }}
          aria-label={nextStatus || 'Вперёд'}
          aria-haspopup={nextStatus ? 'dialog' : undefined}
          onClick={() => step(1)}
          style={arrow}
        >
          <DateArrow direction="next" />
        </button>
        {ns !== 'im' && (
          <button
            type="button"
            {...{ [`data-${ns}jump`]: '1' }}
            aria-label="К крайнему дню"
            disabled={atTarget}
            onClick={() => {
              if (!atTarget) onJump();
            }}
            style={{ ...arrow, color: '#3285DF', cursor: atTarget ? 'default' : 'pointer' }}
          >
            <DateArrow direction="jump" />
          </button>
        )}
      </div>
      {mode === 'day' && strip && (
        <div
          {...{ [`data-${ns}week`]: '1' }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 6 }}
        >
          {strip.map((d) => (
            <button
              key={d.k}
              type="button"
              {...{ [`data-${ns}day`]: d.k }}
              aria-pressed={d.on}
              onClick={d.f}
              style={{
                border: `1.5px solid ${d.on ? ac : 'transparent'}`,
                background: d.on ? on : 'transparent',
                color: d.on ? ac : t.text.primary,
                font: 'inherit',
                borderRadius: 12,
                padding: '4px 0',
                cursor: 'pointer',
                opacity: d.has || d.on ? 1 : 0.4,
              }}
            >
              <span style={{ display: 'block', fontSize: 11, color: d.on ? ac : t.text.tertiary }}>{d.w}</span>
              <b style={{ fontSize: 17 }}>{d.n}</b>
              <i
                aria-hidden
                style={{
                  display: 'block',
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  margin: '2px auto 0',
                  background: d.has ? (dk ? '#3CCB7F' : '#1B9E5A') : 'transparent',
                }}
              />
            </button>
          ))}
        </div>
      )}
      {open && (
        <div
          {...{ [`data-${ns}${isCal ? 'month' : 'list'}`]: '1' }}
          style={{
            marginTop: 8,
            padding: 10,
            borderRadius: 16,
            background: t.bg.base,
            boxShadow: `0 10px 26px rgba(0,0,0,${dk ? 0.55 : 0.15}), inset 0 0 0 1px ${t.border.default}`,
          }}
        >
          {isCal ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <button
                  type="button"
                  aria-label="Предыдущий месяц"
                  onClick={() => setVm(new Date(y, mo - 1, 1))}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    border: `1px solid ${t.border.default}`,
                    background: t.bg.subtle,
                    color: ac,
                    fontSize: 18,
                    lineHeight: 1,
                    cursor: 'pointer',
                  }}
                >
                  <DateArrow direction="back" />
                </button>
                <b style={{ fontSize: 16 }}>
                  {OMMI[mo]} {y}
                </b>
                <button
                  type="button"
                  aria-label="Следующий месяц"
                  onClick={() => setVm(new Date(y, mo + 1, 1))}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    border: `1px solid ${t.border.default}`,
                    background: t.bg.subtle,
                    color: ac,
                    fontSize: 18,
                    lineHeight: 1,
                    cursor: 'pointer',
                  }}
                >
                  <DateArrow direction="next" />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                {OMWD.map((w) => (
                  <small
                    key={w}
                    style={{ textAlign: 'center', fontSize: 12, color: t.text.tertiary, padding: '4px 0' }}
                  >
                    {w}
                  </small>
                ))}
                {cells}
              </div>
              <div data-phhint="1" style={{ fontSize: 12.5, color: t.text.tertiary, margin: '8px 2px 0' }}>
                {mode === 'week'
                  ? 'Нажмите на день: неделя добавится к выбору, повторное нажатие снимет её. Можно выбрать несколько недель: итоги суммируются'
                  : 'Можно выбрать несколько дней: итоги суммируются'}
                . Точка: в этот день есть данные.
              </div>
            </>
          ) : (
            <>
              <div
                role="listbox"
                aria-multiselectable="true"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: 228,
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  borderRadius: 12,
                  border: `1px solid ${t.border.default}`,
                  background: t.bg.base,
                }}
              >
                <div
                  style={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1,
                    padding: '7px 14px',
                    fontSize: 12.5,
                    color: t.text.tertiary,
                    background: t.bg.base,
                    borderBottom: `1px solid ${t.border.subtle}`,
                  }}
                >
                  {mode === 'month' ? 'Месяцы' : 'Годы'} · выбрано: {(items || []).filter((x) => x.on).length}
                </div>
                {(items || []).map((x, i) => (
                  <button
                    key={x.k}
                    type="button"
                    role="option"
                    {...{ [`data-${ns}item`]: x.k }}
                    aria-selected={x.on}
                    aria-pressed={x.on}
                    onClick={x.f}
                    style={{
                      flex: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      minHeight: 44,
                      padding: '0 14px',
                      border: 'none',
                      borderTop: i ? `1px solid ${t.border.subtle}` : 'none',
                      background: x.on ? nvMix(ac, 12) : 'transparent',
                      color: t.text.primary,
                      fontFamily: t.font.family,
                      fontSize: 15,
                      fontWeight: x.on ? 600 : 400,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    {x.l}
                    <span
                      aria-hidden
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        flex: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        fontWeight: 700,
                        color: '#FFFFFF',
                        background: x.on ? ac : 'transparent',
                        border: `1.5px solid ${x.on ? ac : t.border.default}`,
                      }}
                    >
                      {x.on ? '✓' : ''}
                    </span>
                  </button>
                ))}
              </div>
              <div data-phhint="1" style={{ fontSize: 12.5, color: t.text.tertiary, margin: '8px 2px 0' }}>
                Можно выбрать несколько: итоги суммируются
              </div>
            </>
          )}
          <button
            type="button"
            {...{ [`data-${ns}done`]: '1' }}
            onClick={() => setOpen(false)}
            style={{
              width: '100%',
              minHeight: 44,
              marginTop: 10,
              border: 'none',
              borderRadius: 12,
              background: ac,
              color: dk ? '#04101F' : '#FFFFFF',
              font: 'inherit',
              fontSize: 15,
              fontWeight: 650,
              cursor: 'pointer',
            }}
          >
            {done || 'Готово'}
          </button>
        </div>
      )}
    </div>
  );
}
export function SlotGate({ children }: { children: any }) {
  const mark = useRef<HTMLSpanElement | null>(null);
  const [live, setLive] = useState(false);
  useLayoutEffect(() => {
    const el = mark.current;
    const clip = el?.closest('[data-swclip]');
    if (!el || !clip) return;
    const sync = () =>
      setLive((prev) => {
        const next = !!el.closest('[data-swipe]');
        return prev === next ? prev : next;
      });
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(clip, { attributes: true, subtree: true, attributeFilter: ['data-swipe'] });
    return () => obs.disconnect();
  }, []);
  const slot = useHSlot(live);
  return (
    <>
      <span ref={mark} hidden />
      {live && slot ? createPortal(children, slot) : null}
    </>
  );
}
export function NvModal({
  onClose,
  c,
  m,
  k,
  children,
  topTools,
}: {
  onClose: () => void;
  c: string;
  m?: boolean;
  k?: string;
  children: any;
  topTools?: boolean;
}) {
  const t = useGrokTheme();
  const cl = useRef(onClose);
  cl.current = onClose;
  /* 14.11.2026: лист на телефоне тянется вниз за ползунок (и за любое место, пока содержимое прокручено к началу): всё окно плавно уходит вниз
     вслед за пальцем, фон светлеет; отпустил ниже трети высоты или быстрым движением — окно уезжает и закрывается, иначе возвращается.
     Прокручивается только внутренняя часть, поэтому ползунок и рамка со свечением не «съезжают» внутри окна (резиновая прокрутка iOS). */
  const fr = useRef<HTMLDivElement | null>(null);
  const wr = useRef<HTMLDivElement | null>(null);
  const bd = useRef<HTMLDivElement | null>(null);
  /* 14.11.2026: крестик, нажатие на фон и Escape закрывают окно с той же анимацией, что и смахивание: на телефоне лист уезжает вниз, на компьютере окно гаснет */
  const shut = useRef(false);
  const dismiss = () => {
    if (shut.current) return;
    shut.current = true;
    playCardOut(fr.current, bd.current, !!m, () => cl.current());
  };
  useEffect(() => {
    const f0 = fr.current;
    const w0 = wr.current;
    if (!m || !f0 || !w0) return;
    const f: HTMLDivElement = f0;
    const w: HTMLDivElement = w0;
    // Один жест на окно: вниз с ручки или в начале текста; от левого края вправо — назад.
    let drag: {
      x: number;
      y: number;
      id: number;
      at: number;
      grip: boolean;
      down: boolean;
      edge: boolean;
      axis: '' | 'x' | 'y';
      d: number;
      v: number;
      time: number;
    } | null = null;
    let raf = 0,
      timer = 0,
      height = 1;
    const shade = bd.current;
    const paint = (x: number, y: number) => {
      f.style.transform = x || y ? `translate3d(${x}px,${y}px,0)` : '';
      if (shade) shade.style.opacity = y ? String(Math.max(0, 1 - y / height)) : '';
    };
    const clearFrame = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const settle = (d: number, close = false) => {
      clearFrame();
      const ms = RMO() ? 0 : close ? 220 : 180;
      f.style.transition = ms ? `transform ${ms}ms cubic-bezier(.22,.9,.3,1)` : 'none';
      if (shade) shade.style.transition = ms ? `opacity ${ms}ms ease-out` : 'none';
      paint(0, close ? d : 0);
      if (close) {
        shut.current = true;
        if (ms) timer = window.setTimeout(() => cl.current(), ms);
        else cl.current();
      }
    };
    const start = (e: TouchEvent) => {
      if (shut.current || e.touches.length !== 1) {
        if (drag?.axis) settle(0);
        drag = null;
        return;
      }
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest('button,a,input,textarea,select,[role=button],[data-hscroll],.gd-hs')) return;
      const q = e.touches[0],
        grip = !!target.closest('[data-gdgrab]');
      const down = grip || (w.scrollTop <= 1 && !String(window.getSelection() || ''));
      const edge = q.clientX - f.getBoundingClientRect().left < 26;
      if (!down && !edge) return;
      height = Math.max(1, f.offsetHeight);
      drag = {
        x: q.clientX,
        y: q.clientY,
        id: q.identifier,
        at: performance.now(),
        grip,
        down,
        edge,
        axis: '',
        d: 0,
        v: 0,
        time: 0,
      };
    };
    const move = (e: TouchEvent) => {
      const g = drag,
        q = e.touches[0];
      if (!g || !q || q.identifier !== g.id || e.touches.length !== 1) return;
      const x = q.clientX - g.x,
        y = q.clientY - g.y;
      if (!g.axis) {
        if (g.down && y >= 2 && y > Math.abs(x) * 1.15 && (g.grip || (e.cancelable && w.scrollTop <= 1))) g.axis = 'y';
        else if (g.edge && x > 9 && x > Math.abs(y) * 1.5) g.axis = 'x';
        else {
          if (y < -3 || (Math.abs(x) > 10 && !g.edge) || (!e.cancelable && !g.grip && y > 4)) drag = null;
          return;
        }
        f.style.animation = 'none';
        f.style.transition = 'none';
        if (shade) {
          shade.style.animation = 'none';
          shade.style.transition = 'none';
        }
      }
      if (e.cancelable) e.preventDefault();
      const now = performance.now(),
        d = Math.max(0, g.axis === 'y' ? y : x);
      g.v = (d - g.d) / Math.max(8, now - (g.time || g.at));
      g.d = d;
      g.time = now;
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (g.axis === 'y') paint(0, g.d);
          else paint(Math.min(120, g.d), 0);
        });
    };
    const finish = (e: TouchEvent) => {
      const g = drag;
      drag = null;
      if (!g?.axis) return;
      if (e.type === 'touchcancel') {
        settle(0);
        return;
      }
      const traveled =
        g.axis === 'y'
          ? g.d >= Math.min(88, height * 0.2) || (g.d >= 44 && g.v > 0.45 && performance.now() - g.time < 110)
          : g.d > 90;
      // Если Safari объединил несколько движений, последний кадр мог еще не отрисоваться.
      if (g.axis === 'y') paint(0, g.d);
      if (g.axis === 'x' && traveled) {
        clearFrame();
        dismiss();
      } else settle(height + 40, traveled);
    };
    f.addEventListener('touchstart', start, { passive: true });
    f.addEventListener('touchmove', move, { passive: false });
    f.addEventListener('touchend', finish);
    f.addEventListener('touchcancel', finish);
    return () => {
      clearFrame();
      clearTimeout(timer);
      f.removeEventListener('touchstart', start);
      f.removeEventListener('touchmove', move);
      f.removeEventListener('touchend', finish);
      f.removeEventListener('touchcancel', finish);
    };
  }, [m]);
  useEscape(true, () => dismiss());
  useEffect(() => {
    const leaveHistory = enterModal(() => cl.current());
    const po = document.body.style.overflow;
    const de = document.documentElement;
    const pg = de.style.overflowY;
    const pp = document.body.style.paddingRight;
    const sw = Math.max(0, window.innerWidth - de.clientWidth);
    /* 16.11.2026: полоса прокрутки (на компьютере видна всегда, html{overflow-y:scroll}) прячется под окном — отступ того же размера, чтобы страница сзади не сдвигалась */ /* 18.11.2026: на телефоне overflow:hidden на html/body ломает position:sticky в Safari (шапка уезжает вверх, пока открыта карточка) — там страницу удерживает запрет касаний вне карточки (отдельный эффект ниже) */ if (
      !m
    ) {
      de.style.overflowY = 'hidden';
      document.body.style.overflow = 'hidden';
      if (sw) document.body.style.paddingRight = sw + 'px';
    }
    return () => {
      leaveHistory();
      document.body.style.overflow = po;
      document.body.style.paddingRight = pp;
      de.style.overflowY = pg;
    };
  }, []);
  /* 17.11.2026: пока карточка открыта, страница сзади не листается (на iPhone overflow:hidden этого не делает): касание вне прокручиваемой части карточки не двигает страницу */
  useEffect(() => {
    const tm = (e: TouchEvent) => {
      const el = e.target as Element | null;
      if (el && el.closest && el.closest('[data-gdscroll],[data-guide]')) return;
      if (e.cancelable) e.preventDefault();
    };
    document.addEventListener('touchmove', tm, { passive: false });
    return () => document.removeEventListener('touchmove', tm);
  }, []);
  /* 18.11.2026: на телефоне пока открыта карточка, шапка («Календарь законов», поиск, «Фильтры») остается видна: окно начинается под ней */
  // The sheet is portalled to body. Keep the visible header and the rest of the app inactive.
  useLayoutEffect(() => {
    const app = document.getElementById('root');
    if (!app || app.inert) return;
    const previous = document.activeElement;
    let allowed = topTools ? app.querySelector('[data-mtop] [data-guidebtn]')?.parentElement : null;
    const locks: HTMLElement[] = [];
    if (allowed) {
      for (; allowed && allowed !== app; allowed = allowed.parentElement) {
        for (const el of allowed.parentElement?.children || [])
          if (el !== allowed && el instanceof HTMLElement && !el.inert) locks.push(el);
      }
      const nav = document.querySelector<HTMLElement>('[data-mnav]');
      if (nav && !nav.inert) locks.push(nav);
    } else locks.push(app);
    for (const el of locks) el.inert = true;
    return () => {
      for (const el of locks) el.inert = false;
      if (previous instanceof HTMLElement && previous.matches('button,[role=button]') && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  const [hb, setHb] = useState(0);
  useLayoutEffect(() => {
    if (!m) return;
    const h = document.querySelector('[data-gdbar]') as HTMLElement | null;
    if (h) {
      const r = h.getBoundingClientRect();
      if (r.bottom > 40 && r.bottom < window.innerHeight * 0.45) setHb(Math.round(r.bottom));
    }
  }, [m]);
  const pad = m
    ? hb
      ? '8px 10px calc(10px + env(safe-area-inset-bottom, 0px))'
      : 'max(30px, env(safe-area-inset-top, 0px), calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 6px)) 10px calc(10px + env(safe-area-inset-bottom, 0px))'
    : 24;
  return createPortal(
    <div
      data-gdmodal="1"
      onClick={() => dismiss()}
      style={{
        top: m && hb ? hb : 0,
        alignItems: m ? 'flex-end' : 'center',
        padding: pad,
        fontFamily: t.font.family,
        color: t.text.primary,
      }}
    >
      <div ref={bd} data-gdshade="" aria-hidden style={{ animation: m && !RMO() ? CARD_FADE : undefined }} />
      <div
        ref={fr}
        data-gdwin={k || '1'}
        role="dialog"
        aria-modal={!topTools}
        aria-label={topTools ? 'Карточка голосования' : undefined}
        onClick={(e) => e.stopPropagation()}
        className={m ? undefined : 'gd-anim'}
        style={
          {
            animation: m && !RMO() ? CARD_UP : undefined,
            maxWidth: m ? undefined : 920,
            maxHeight: m ? '100%' : 'calc(100vh - 48px)',
            willChange: m ? 'transform' : undefined,
            background: t.bg.base,
            boxShadow: DK ? `0 0 22px 2px ${nvMix(c, 30)}, 0 24px 60px rgba(0,0,0,.35)` : `0 24px 60px rgba(0,0,0,.16)`,
          } as any
        }
      >
        {m && (
          <div data-gdgrab="1" aria-hidden>
            <div style={{ background: t.border.default }} />
          </div>
        )}
        <button
          type="button"
          data-gdclose="1"
          aria-label="Закрыть"
          onClick={() => dismiss()}
          style={{ top: m ? 10 : 12, color: t.text.secondary }}
        >
          ×
        </button>
        <div ref={wr} data-gdscroll="1">
          {children}
        </div>
        {/* 15.11.2026: рамка и свечение — отдельным слоем поверх содержимого: при прокрутке блоки уходят под рамку, а не рисуются поверх нее */}
        <div
          aria-hidden
          data-gdrim="1"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            pointerEvents: 'none',
            zIndex: 1,
            boxShadow: DK
              ? `inset 0 0 9px 0 ${nvMix(c, 45)}, inset 0 0 0 var(--pl-rim,1.5px) ${nvMix(c, 60)}`
              : `inset 0 0 5px 0 ${nvMix(c, 38)}, inset 0 0 0 var(--pl-rim,1.5px) ${nvMix(c, 58)}`,
          }}
        />
      </div>
    </div>,
    document.body,
  );
}
export function NvDate({ d, c, calendar }: { d: Date; c: string; calendar?: boolean }) {
  const mo = MON[d.getMonth()];
  return (
    <span
      aria-hidden
      style={{
        width: 64,
        height: 64,
        borderRadius: calendar ? 14 : '50%',
        flex: 'none',
        boxSizing: 'border-box',
        border: `${calendar ? 2 : 4}px solid ${c}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: DK ? '#20252E' : '#FFFFFF',
        lineHeight: 1,
      }}
    >
      <span style={{ fontSize: 19, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{d.getDate()}</span>
      <span style={{ fontSize: mo.length > 6 ? 9 : 10, fontWeight: 600, marginTop: 2 }}>{mo}</span>
    </span>
  );
}
export function NvBadge({ t, c, size }: { t: string; c: string; size?: number }) {
  const z = size || 46;
  return (
    <span
      aria-hidden
      style={{
        width: z,
        height: z,
        borderRadius: '50%',
        flex: 'none',
        boxSizing: 'border-box',
        border: `4px solid ${c}`,
        display: 'grid',
        placeItems: 'center',
        background: DK ? '#20252E' : '#FFFFFF',
      }}
    >
      <span
        style={{
          fontSize: t.length > 4 ? 8.5 : 11,
          fontWeight: 700,
          lineHeight: 1.05,
          textAlign: 'center',
          maxWidth: z - 12,
          overflowWrap: 'anywhere',
        }}
      >
        {t}
      </span>
    </span>
  );
}
export function NvRing({ n, p, c, size }: { n: string; p: number; c: string; size?: number }) {
  const z = size || 44;
  const sw = z > 50 ? 4 : 3;
  const r = (z - sw) / 2;
  const C = 2 * Math.PI * r;
  const q =
    Math.max(0, Math.min(100, p)) / 100; /* 18.11.2026: кольцо тоньше, с закругленными концами дуги, без острых углов */
  return (
    <span
      aria-hidden
      style={{ position: 'relative', width: z, height: z, flex: 'none', display: 'inline-grid', placeItems: 'center' }}
    >
      <svg width={z} height={z} viewBox={`0 0 ${z} ${z}`} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={z / 2} cy={z / 2} r={r} fill="none" stroke={DK ? '#2C323D' : '#E3E7EE'} strokeWidth={sw} />
        {q > 0 && (
          <circle
            cx={z / 2}
            cy={z / 2}
            r={r}
            fill="none"
            stroke={c}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeDasharray={`${Math.max(0.01, C * q - (q < 1 ? sw * 0.2 : 0))} ${C}`}
            transform={`rotate(-90 ${z / 2} ${z / 2})`}
          />
        )}
      </svg>
      <span
        style={{
          fontSize: z > 50 ? 13 : 10.5,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          position: 'relative',
        }}
      >
        {n}
      </span>
    </span>
  );
}
