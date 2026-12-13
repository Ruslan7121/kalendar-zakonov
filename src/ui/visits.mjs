// One anonymous browser, even after a retry or a return from the back/forward cache.
export function trackVisits(base, win = window, doc = document, clock = Date.now) {
  const key = 'kz-vid';
  if (new URLSearchParams(win.location.search).get('checkvisit') === '1') {
    showVisitStatus(base, win, doc);
    return;
  }
  if (win.navigator.webdriver) return;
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
  let cooldown = 0;
  async function visit() {
    if (doc.visibilityState !== 'visible' || pending || timer || win.navigator.onLine === false) return;
    const now = clock();
    if (now < cooldown) return;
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
        cooldown = now + 60000;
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
  function resume() {
    if (doc.visibilityState !== 'visible') return;
    cooldown = 0;
    retry();
  }
  doc.addEventListener('visibilitychange', resume);
  win.addEventListener('pageshow', resume);
  win.addEventListener('online', resume);
  win.addEventListener('focus', visit);
  for (const name of ['pointerdown', 'keydown', 'scroll'])
    doc.addEventListener(name, activity, { passive: true, capture: true });
  visit();
}

async function showVisitStatus(base, win, doc) {
  const panel = doc.createElement('dialog');
  panel.style.cssText =
    'max-width:min(360px,88vw);border:0;border-radius:16px;padding:20px;font:16px/1.45 system-ui;color:CanvasText;background:Canvas;box-shadow:0 6px 44px #0004';
  const title = doc.createElement('strong'),
    message = doc.createElement('p'),
    close = doc.createElement('button');
  title.textContent = 'Статистика этого браузера';
  message.textContent = 'Проверяю визит…';
  close.textContent = 'Открыть календарь';
  close.style.cssText = 'font:inherit;padding:9px 16px;border:none;border-radius:10px;background:#076ddd;color:white';
  close.onclick = () => panel.close();
  panel.onclose = () => {
    panel.remove();
    const url = new URL(win.location.href);
    url.searchParams.delete('checkvisit');
    win.history.replaceState(win.history.state, '', url);
    trackVisits(base, win, doc);
  };
  panel.append(title, message, close);
  doc.body.append(panel);
  panel.showModal();
  let id;
  try {
    id = win.localStorage.getItem('kz-vid');
  } catch {
    message.textContent = 'Хранилище браузера недоступно.';
    return;
  }
  if (!id) {
    message.textContent =
      'В этом браузере нет сохранённого идентификатора сайта. Проверьте, что открыли тот же браузер и профиль.';
    return;
  }
  const abort = new AbortController();
  const timer = win.setTimeout(() => abort.abort(), 10000);
  try {
    const res = await win.fetch(base + '/visit-status', {
      method: 'POST',
      body: id,
      signal: abort.signal,
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw Error();
    const { status } = await res.json();
    message.textContent =
      {
        unknown: 'Сервер ещё не получал визитов с этим идентификатором.',
        missing: 'Прошлые визиты есть. За сегодня по Москве визит не зарегистрирован.',
        returning: 'Сегодняшний визит учтён. Этот браузер входит в число вернувшихся.',
        new: 'Сегодняшний визит учтён. До сегодняшнего дня по Москве у сервера нет визитов с этим идентификатором.',
      }[status] || 'Не удалось определить статус.';
  } catch {
    message.textContent = 'Не удалось получить ответ сервера статистики. Проверьте подключение и повторите проверку.';
  } finally {
    win.clearTimeout(timer);
  }
}
