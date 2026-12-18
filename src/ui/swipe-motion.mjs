// Horizontal tab motion. Touch handlers write transforms only; they do not call React.

export const TAB_ORDER = ['l', 'i', 'c', 'd'];

export function neighborsOf(key) {
  const i = TAB_ORDER.indexOf(key);
  if (i < 0) return [];
  return [TAB_ORDER[i - 1], TAB_ORDER[i + 1]].filter(Boolean);
}

export function neighborKey(order, current, dx) {
  const i = order.indexOf(current);
  if (i < 0 || !dx) return null;
  return order[i + (dx < 0 ? 1 : -1)] || null;
}

// Same thresholds the calendar has used since the bottom tabs moved under the thumb.
export function shouldCommitSwipe(x, velocity, width) {
  const span = Math.abs(x);
  return (
    span > Math.min(110, width * 0.28) ||
    (span > 30 && Math.abs(velocity) > 0.4 && Math.sign(velocity) === Math.sign(x) && x !== 0)
  );
}

export function settleMs(distance, width) {
  const w = width || 1;
  return Math.round(Math.max(160, Math.min(320, 320 * (1 - Math.min(1, Math.abs(distance) / w)))));
}

export function paintNav(key) {
  const list = document.querySelector('[data-mnav] [data-slide]');
  if (!list || !key) return;
  let changed = false;
  for (const button of list.querySelectorAll('[role=tab]')) {
    const on = !!button.querySelector('[data-mnavic="' + key + '"]');
    const want = on ? 'true' : 'false';
    if (button.getAttribute('aria-selected') !== want) {
      button.setAttribute('aria-selected', want);
      changed = true;
    }
  }
  if (!changed) return;
  const active = list.querySelector('[aria-selected=true]');
  if (!active) return;
  const x = active.offsetLeft + 'px';
  const w = active.offsetWidth + 'px';
  if (list.style.getPropertyValue('--x') !== x) list.style.setProperty('--x', x);
  if (list.style.getPropertyValue('--w') !== w) list.style.setProperty('--w', w);
  const nav = list.closest('[data-mnav]');
  if (nav) nav.style.setProperty('--nav-ms', '0ms');
}

function translateX(el) {
  if (!el) return 0;
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  return new DOMMatrix(t).m41;
}

function writeTransform(el, x, transition) {
  if (!el) return;
  if (el.style.transition !== transition) el.style.transition = transition;
  const next = 'translate3d(' + x + 'px,0,0)';
  if (el.style.transform !== next) el.style.transform = next;
}

/**
 * @param {HTMLElement} zone
 * @param {{
 *   order: () => string[],
 *   current: () => string,
 *   layer: (key: string) => HTMLElement | null,
 *   page: (key: string) => HTMLElement | null,
 *   reduced: () => boolean,
 *   onCommit: (key: string) => void,
 *   onCancel: () => void,
 *   onHighlight: (key: string) => void,
 *   prepare: (key: string) => void,
 * }} host
 */
export function attachTabSwipe(zone, host) {
  let sx = 0;
  let sy = 0;
  let lx = 0;
  let lt = 0;
  let vx = 0;
  let armed = false;
  let drag = false;
  let width = 0;
  let origin = 0;
  let lockX = 0;
  let raf = 0;
  let pendingX = 0;
  let pendingKey = null;
  let animating = false;
  let token = 0;
  let fallbackTimer;
  let queued = null;
  let peekPage = null;
  const html = document.documentElement;

  const swiping = (on) => html.toggleAttribute('data-swiping', on);

  const markPeek = (key) => {
    const page = key ? host.page(key) : null;
    const next = page && !page.hasAttribute('data-swipe') ? page : null;
    // Не переключаем CSS-состояние соседнего слоя на каждом кадре движения.
    if (next === peekPage) return;
    if (peekPage) {
      peekPage.removeAttribute('data-swpeek');
      if (!peekPage.hasAttribute('data-swipe')) {
        peekPage.setAttribute('data-swwarm', '1');
        peekPage.style.visibility = '';
      }
    }
    peekPage = next;
    if (peekPage) {
      peekPage.style.visibility = 'visible';
      peekPage.removeAttribute('data-swwarm');
      peekPage.setAttribute('data-swpeek', '1');
    }
  };

  const apply = (x, incoming, transition) => {
    const order = host.order();
    const cur = host.current();
    const ci = order.indexOf(cur);
    for (const key of order) {
      const el = host.layer(key);
      if (!el) continue;
      if (key === cur) writeTransform(el, x, transition);
      else if (key === incoming) {
        const side = order.indexOf(key) > ci ? 1 : -1;
        writeTransform(el, side * width + x, transition);
      } else {
        const side = order.indexOf(key) > ci ? 1 : -1;
        writeTransform(el, side * width, 'none');
      }
    }
    markPeek(incoming);
  };

  const paint = () => {
    raf = 0;
    apply(pendingX, pendingKey, 'none');
  };

  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(paint);
  };

  const finish = (commitKey, dir, x, incomingKey = commitKey, tap = false) => {
    clearTimeout(fallbackTimer);
    const id = ++token;
    const cur = host.current();
    const reduced = host.reduced();
    const ms = reduced ? 0 : tap ? 190 : settleMs(x, width);
    animating = !reduced && !!host.layer(cur);
    const done = () => {
      if (id !== token) return;
      animating = false;
      swiping(false);
      delete html.dataset.navtarget;
      const prevPeek = peekPage;
      peekPage = null;
      prevPeek?.removeAttribute('data-swpeek');
      if (prevPeek && !prevPeek.hasAttribute('data-swipe')) prevPeek.setAttribute('data-swwarm', '1');
      const keep = commitKey || cur;
      zone.querySelectorAll('[data-swscroll]').forEach((el) => {
        const tab = el.closest('[data-tab]')?.getAttribute('data-tab');
        if (tab !== keep) el.style.visibility = '';
      });
      const next = queued;
      queued = null;
      // The host commits synchronously after motion ends, before replaying a rapid tap.
      if (commitKey && commitKey !== cur) host.onCommit(commitKey);
      else {
        host.onHighlight(cur);
        host.onCancel();
      }
      if (next && next !== (commitKey || cur)) go(next);
    };
    if (!animating) {
      done();
      return;
    }
    swiping(true);
    const active = host.layer(cur);
    const incoming = incomingKey ? host.layer(incomingKey) : null;
    const order = host.order();
    const side = incomingKey && order.indexOf(incomingKey) > order.indexOf(cur) ? 1 : -1;
    const tr = 'transform ' + ms + 'ms cubic-bezier(.25,.8,.25,1)';
    document.querySelector('[data-mnav]')?.style.setProperty('--nav-ms', ms + 'ms');
    host.onHighlight(commitKey || cur);
    writeTransform(active, commitKey ? -dir * width : 0, tr);
    if (incoming) writeTransform(incoming, commitKey ? 0 : side * width, tr);
    const moving = incoming || active;
    const anim = moving?.getAnimations?.().find((item) => item.transitionProperty === 'transform');
    if (anim) anim.finished.then(done, done);
    else fallbackTimer = setTimeout(done, ms + 40);
  };

  const go = (key) => {
    const cur = host.current();
    if (!key) return;
    if (drag || animating) {
      queued = key;
      return;
    }
    if (key === cur) return;
    const cold = !host.layer(key);
    host.prepare(key);
    const order = host.order();
    const dir = order.indexOf(key) > order.indexOf(host.current()) ? 1 : -1;
    if (host.reduced() || !host.layer(key)) {
      host.onCommit(key);
      return;
    }
    width = zone.clientWidth || window.innerWidth;
    swiping(true);
    html.dataset.navtarget = key;
    host.onHighlight(key);
    apply(0, key, 'none');
    // A newly mounted list may take longer to lay out than the transition itself.
    // Give WebKit the starting position before starting the animation clock.
    if (cold) {
      animating = true;
      const id = token;
      requestAnimationFrame(() => {
        if (id === token) finish(key, dir, 0, key, true);
      });
      return;
    }
    // Read the starting transform before applying the transition in the same frame.
    translateX(host.layer(key));
    finish(key, dir, 0, key, true);
  };

  const blocked = (target) => {
    if (document.querySelector('[data-gdwin], [data-zclose], [data-gdpk]')) return true;
    return !!(
      target &&
      target.closest &&
      target.closest('input, textarea, [data-noswipe], [data-hscroll], .gd-hs, [data-gdwin], [data-orgmap="feed"]')
    );
  };

  const onStart = (e) => {
    if (e.touches.length !== 1) return;
    const p = e.touches[0];
    const target = e.target;
    if (p.clientX <= 20 || p.clientX >= window.innerWidth - 20 || blocked(target)) return;
    sx = lx = p.clientX;
    sy = p.clientY;
    lt = performance.now();
    vx = 0;
    armed = true;
    drag = false;
    width = zone.clientWidth || window.innerWidth;
    origin = 0;
    lockX = sx;
  };

  const onMove = (e) => {
    if (!armed) return;
    const p = e.touches[0];
    if (!p) return;
    const now = performance.now();
    const dx = p.clientX - sx;
    const dy = p.clientY - sy;
    if (now > lt) {
      vx = (p.clientX - lx) / (now - lt);
      lx = p.clientX;
      lt = now;
    }
    if (!drag) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        armed = false;
        return;
      }
      if (!(Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2)) return;
      drag = true;
      if (animating) {
        animating = false;
        token++;
        origin = translateX(host.layer(host.current()));
      } else origin = 0;
      lockX = p.clientX;
      width = zone.clientWidth || width;
      swiping(true);
    }
    if (e.cancelable) e.preventDefault();
    const x = origin + (p.clientX - lockX);
    const key = neighborKey(host.order(), host.current(), x);
    const shown = key && host.layer(key) ? x : x * 0.22;
    const nextKey = key && host.layer(key) ? key : null;
    if (nextKey !== pendingKey) {
      pendingKey = nextKey;
      html.dataset.navtarget = nextKey || host.current();
      host.onHighlight(nextKey || host.current());
    }
    pendingX = shown;
    pendingKey = nextKey;
    schedule();
  };

  const endDrag = (cancel) => {
    if (!armed) return;
    const was = drag;
    armed = false;
    drag = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (!was) return;
    paint();
    const x = pendingX;
    const key = pendingKey;
    const dir = x < 0 ? 1 : -1;
    const goNext = !cancel && !!key && shouldCommitSwipe(x, vx, width);
    pendingKey = null;
    finish(goNext ? key : null, dir, x, key);
  };

  const onEnd = () => endDrag(false);
  const onCancel = () => endDrag(true);
  const onResize = () => {
    width = zone.clientWidth || window.innerWidth;
    if (!drag && !animating) apply(0, null, 'none');
  };

  zone.addEventListener('touchstart', onStart, { passive: true, capture: true });
  zone.addEventListener('touchmove', onMove, { passive: false, capture: true });
  zone.addEventListener('touchend', onEnd, { passive: true, capture: true });
  zone.addEventListener('touchcancel', onCancel, { passive: true, capture: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  return {
    go,
    destroy() {
      clearTimeout(fallbackTimer);
      token++;
      if (raf) cancelAnimationFrame(raf);
      swiping(false);
      markPeek(null);
      zone.removeEventListener('touchstart', onStart, true);
      zone.removeEventListener('touchmove', onMove, true);
      zone.removeEventListener('touchend', onEnd, true);
      zone.removeEventListener('touchcancel', onCancel, true);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    },
  };
}
