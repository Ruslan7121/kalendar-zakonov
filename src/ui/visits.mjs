// One anonymous browser, even after a retry or a return from the back/forward cache.
export function trackVisits(base, win = window, doc = document, clock = Date.now) {
  const key = 'kz-vid';
  const tagged = new URLSearchParams(win.location.search).get('ref') === 'owner';
  const url = base + '/visit' + (tagged ? '?ref=owner' : '');
  let id = '',
    pending = false,
    last = -Infinity,
    timer,
    attempts = 0;
  const day = (t) => Math.floor((t + 10800000) / 86400000);
  function browserId() {
    if (id) return id;
    const storage = win.localStorage;
    let value = storage.getItem(key);
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(value || '')) {
      value = [...win.crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
      storage.setItem(key, value);
    }
    return (id = value);
  }
  async function visit() {
    if (doc.visibilityState !== 'visible' || pending || timer || win.navigator.onLine === false) return;
    const now = clock();
    if (day(now) === day(last) && now - last < 300000) return;
    pending = true;
    const abort = new AbortController();
    const timeout = win.setTimeout(() => abort.abort(), 12000);
    try {
      const res = await win.fetch(url, {
        method: 'POST',
        body: browserId(),
        keepalive: true,
        signal: abort.signal,
        referrerPolicy: 'no-referrer',
      });
      if (res.status !== 204) throw Error('visit');
      last = now;
      attempts = 0;
    } catch {
      if (attempts < 3) timer = win.setTimeout(retry, [3000, 15000, 60000][attempts++]);
      else {
        last = now;
        attempts = 0;
      }
    } finally {
      win.clearTimeout(timeout);
      pending = false;
    }
  }
  function retry() {
    win.clearTimeout(timer);
    timer = undefined;
    visit();
  }
  function activity() {
    if (day(clock()) !== day(last)) visit();
  }
  doc.addEventListener('visibilitychange', visit);
  win.addEventListener('pageshow', visit);
  win.addEventListener('online', retry);
  for (const name of ['pointerdown', 'keydown', 'scroll'])
    doc.addEventListener(name, activity, { passive: true, capture: true });
  visit();
}
