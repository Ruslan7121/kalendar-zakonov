import { FAV_KEY, FL, NOFAV, STAR_Y } from './filters';
import { useState, useEffect } from 'grok/canvas';
let FAV_STORE: 'ls' | 'mem' = 'mem';
export let FAVS: Set<string> = (() => {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const a = raw ? JSON.parse(raw) : [];
    FAV_STORE = 'ls';
    return new Set<string>(Array.isArray(a) ? a.filter((x: unknown) => typeof x === 'string') : []);
  } catch {
    return new Set<string>();
  }
})();
export function useFavs() {
  const [, u] = useState(0);
  useEffect(() => {
    const f = () => u((x: number) => x + 1);
    FL.add(f);
    return () => {
      FL.delete(f);
    };
  }, []);
  return FAVS;
}
function persistFavs() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...FAVS]));
    FAV_STORE = 'ls';
  } catch {
    FAV_STORE = 'mem';
  }
  FL.forEach((f) => f());
}
function togFav(b: string) {
  if (!b) return;
  if (FAVS.has(b)) FAVS.delete(b);
  else FAVS.add(b);
  FAVS = new Set(FAVS);
  persistFavs();
}
export function FavStar({ bill, big }: { bill: string; big?: boolean }) {
  if (NOFAV) return null;
  useFavs();
  if (!bill) return null;
  const on = FAVS.has(bill);
  const s = big ? 18 : 15;
  return (
    <button
      type="button"
      data-fav-store={FAV_STORE}
      aria-label={on ? 'Убрать из сохраненных' : 'Сохранить'}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        togFav(bill);
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: big ? 32 : 26,
        height: big ? 32 : 26,
        padding: 0,
        margin: 0,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        flex: 'none',
        lineHeight: 0,
        verticalAlign: 'middle',
        pointerEvents: 'auto',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <svg
        width={s}
        height={s}
        viewBox="0 0 24 24"
        aria-hidden
        fill={on ? STAR_Y : 'none'}
        stroke={STAR_Y}
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M12 3.2l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.3 6.1 21.38l1.13-6.58L2.45 10.14l6.6-.96L12 3.2z" />
      </svg>
    </button>
  );
}
