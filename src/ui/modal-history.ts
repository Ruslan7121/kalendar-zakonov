// Closing a card waits for the URL to settle. A new card opened in that
// interval owns the same history entry, so the old timeout must not pop it.
let pending: { id: number; timer: number; url: string } | undefined;
let sequence = 0;

export function enterModal(close: () => void) {
  let pushed = false;
  let returned = false;
  const pop = () => {
    returned = true;
    close();
  };
  window.addEventListener('popstate', pop);
  const id = ++sequence;
  const url = location.href;
  try {
    const state = { ...history.state, gdm: id };
    if (pending && history.state?.gdm === pending.id && pending.url === url) {
      clearTimeout(pending.timer);
      pending = undefined;
      history.replaceState(state, '');
    } else history.pushState(state, '');
    pushed = true;
  } catch {
    /* The card also works without history access. */
  }

  return () => {
    window.removeEventListener('popstate', pop);
    if (!pushed || returned) return;
    const timer = window.setTimeout(() => {
      if (pending?.id === id) pending = undefined;
      try {
        if (history.state?.gdm !== id) return;
        if (location.href !== url) {
          history.replaceState({ ...history.state, gdm: 0 }, '', location.href);
          return;
        }
        const previous = history.scrollRestoration;
        const y = window.scrollY;
        history.scrollRestoration = 'manual';
        try {
          history.back();
        } finally {
          window.setTimeout(() => {
            if (sequence === id && Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
            history.scrollRestoration = previous;
          }, 120);
        }
      } catch {
        /* Some embedded browsers disallow navigating history. */
      }
    }, 200);
    pending = { id, timer, url };
  };
}
