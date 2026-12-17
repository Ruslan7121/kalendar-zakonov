import { useState, useEffect, useRef } from 'grok/canvas';
import { TG, tgShare, TG_APP } from './telegram';
import React from 'react';
import { lawId, lawShare } from './laws';
import { CopyTip } from './common-controls';
import { useGrokTheme } from './appearance';
export function LawActionIcon({ path, size = 19 }: { path: string; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size === 22 ? 2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none' }}
    >
      <path d={path} />
    </svg>
  );
}
export function LawCalendar({ x, st }: { x: any; st: any }) {
  const [hint, setHint] = useState(0);
  const apple =
    TG?.platform === 'ios' ||
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setHint((n) => n + 1);
    if (!TG) return;
    // Keep the native link usable if the Telegram bridge is unavailable.
    try {
      TG.openLink(e.currentTarget.href, apple ? { try_browser: 'safari' } : {});
      e.preventDefault();
    } catch {
      /* browser handles the original tap */
    }
  };
  return (
    <span style={{ position: 'relative', display: 'flex' }}>
      <a
        className="gd-lnk"
        data-lawics={lawId(x)}
        href={`ics/law/${lawId(x)}.ics`}
        onClick={open}
        download={apple || TG ? undefined : `law-${x.d}-${lawId(x)}.ics`}
        style={{
          ...st,
          background: 'linear-gradient(110deg,#0875e5,#165bea)',
          border: '1px solid #65b6ff',
          boxShadow: '0 3px 14px #007aff4d',
          fontWeight: 700,
          fontSize: 16,
          color: '#fff',
        }}
      >
        <LawActionIcon
          size={22}
          path="M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"
        />
        Добавить в календарь
      </a>
      {hint > 0 && <CalendarHint key={hint} date={x.d} />}
    </span>
  );
}
export function CalendarHint({ date }: { date: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 5000);
    return () => clearTimeout(timer);
  }, []);
  return show ? <CopyTip s={`Откройте .ics · Событие ${date}`} /> : null;
}
export function LawShare({ x, st }: { x: any; st: any }) {
  const t = useGrokTheme();
  const [ok, setOk] = useState('');
  const tm = useRef<any>(null);
  const go = async (e: any) => {
    e.stopPropagation();
    if (TG) {
      tgShare(lawShare(x), `${TG_APP}?startapp=law_${lawId(x)}`);
      return;
    }
    const u = lawShare(x);
    const nav: any = navigator;
    const m = typeof window !== 'undefined' && window.innerWidth < 760;
    if (m && nav.share) {
      try {
        await nav.share({ title: x.title, url: u });
        return;
      } catch (er: any) {
        if (er && er.name === 'AbortError') return;
      }
    }
    const done = () => {
      setOk('Ссылка на закон скопирована');
      clearTimeout(tm.current);
      tm.current = setTimeout(() => setOk(''), 2200);
    };
    try {
      await nav.clipboard.writeText(u);
      done();
    } catch (er) {
      try {
        const ta = document.createElement('textarea');
        ta.value = u;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch {
        window.open(u, '_self');
      }
    }
  };
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: st.width }}>
      <button type="button" data-lawshare={lawId(x)} onClick={go} className="gd-lnk" style={st}>
        <LawActionIcon path="M12 15V3m-5 5 5-5 5 5M6 11H4v10h16V11h-2" />
        Поделиться
      </button>
      {ok && <CopyTip s={ok} />}
    </span>
  );
}
