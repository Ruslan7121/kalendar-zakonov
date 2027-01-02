// One anonymous browser; count only visible visits with deliberate, trusted input.
export function trackVisits(base, win = window, doc = document, clock = Date.now) {
  const key = 'kz-vid';
  const resultKey = 'kz-visit-result';
  const params = new URLSearchParams(win.location.search);
  if (params.get('noanalytics') === '1' || win.navigator.webdriver) return;
  if (params.get('checkvisit') === '1') {
    showVisitStatus(base, win, doc);
    return;
  }
  const url = base + '/visit-verified' + (params.get('ref') === 'owner' ? '?ref=owner' : '');
  const day = (t) => Math.floor((t + 10800000) / 86400000);
  let engaged = -1,
    accepted = -1,
    pending = false,
    timer,
    attempts = 0,
    retryAt = 0;
  function browserId() {
    const storage = win.localStorage;
    let value = storage.getItem(key);
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(value || '')) {
      value = [...win.crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
      storage.setItem(key, value);
      if (storage.getItem(key) !== value) throw Error('storage');
    }
    return value;
  }
  function result(status) {
    try {
      win.localStorage.setItem(resultKey, JSON.stringify({ day: day(clock()), status }));
    } catch {
      // The diagnostics must never block the visit.
    }
  }
  async function request(path, body) {
    const abort = new AbortController();
    const timeout = win.setTimeout(() => abort.abort(), 12000);
    try {
      return await win.fetch(path, {
        method: 'POST',
        body,
        keepalive: true,
        signal: abort.signal,
        referrerPolicy: 'no-referrer',
      });
    } finally {
      win.clearTimeout(timeout);
    }
  }
  const ready = () =>
    doc.visibilityState === 'visible' &&
    win.navigator.onLine !== false &&
    engaged === day(clock()) &&
    accepted !== engaged &&
    clock() >= retryAt;
  function later(fn, ms) {
    timer = win.setTimeout(() => {
      timer = undefined;
      fn();
    }, ms);
  }
  function retry(status) {
    result(status);
    if (status === 'HTTP 429') {
      retryAt = clock() + 60000;
      attempts = 0;
      return;
    }
    if (attempts < 3) later(visit, [3000, 15000, 60000][attempts++]);
    else {
      retryAt = clock() + 60000;
      attempts = 0;
    }
  }
  async function confirm(ticket, d) {
    if (!ready() || d !== day(clock())) return;
    pending = true;
    try {
      const res = await request(url, browserId() + ' ' + ticket);
      if (res.status === 204) {
        accepted = d;
        attempts = 0;
        result('204');
      } else retry('HTTP ' + res.status);
    } catch {
      retry('network');
    } finally {
      pending = false;
    }
  }
  async function visit() {
    if (!ready() || pending || timer) return;
    pending = true;
    const d = engaged;
    try {
      const id = browserId();
      result('pending');
      const res = await request(base + '/visit-ticket', id);
      if (!res.ok) {
        retry('HTTP ' + res.status);
        return;
      }
      const ticket = await res.text();
      if (ready() && d === day(clock())) later(() => confirm(ticket, d), 4000);
    } catch (e) {
      retry(e?.message === 'storage' ? 'storage' : 'network');
    } finally {
      pending = false;
    }
  }
  function activity(event) {
    if (!event.isTrusted || doc.visibilityState !== 'visible') return;
    if (engaged !== day(clock())) {
      engaged = day(clock());
      attempts = 0;
      retryAt = 0;
    }
    visit();
  }
  function resume() {
    if (!ready()) return;
    attempts = 0;
    visit();
  }
  // No page-load, synthetic scroll, prefetch, or background-only visit.
  for (const name of ['pointerdown', 'touchstart', 'click', 'keydown', 'wheel'])
    doc.addEventListener(name, activity, { passive: true, capture: true });
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible' && timer) {
      win.clearTimeout(timer);
      timer = undefined;
    } else resume();
  });
  win.addEventListener('pageshow', resume);
  win.addEventListener('online', resume);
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
  let id, last;
  try {
    id = win.localStorage.getItem('kz-vid');
    last = JSON.parse(win.localStorage.getItem('kz-visit-result') || 'null');
    if (last?.day !== Math.floor((Date.now() + 10800000) / 86400000)) last = null;
  } catch {
    message.textContent = 'Хранилище браузера недоступно.';
    return;
  }
  if (!id) {
    message.textContent =
      'В этом браузере нет сохранённого идентификатора сайта. Проверьте, что открыли тот же браузер и профиль.';
    return;
  }
  const reason = () => {
    const status = last?.status;
    if (status === 'network') return ' Последняя отправка не дошла до сервера.';
    if (status === 'pending') return ' Последняя попытка не получила подтверждение.';
    if (status === 'storage') return ' Не удалось сохранить идентификатор браузера.';
    if (/^HTTP \d{3}$/.test(status || '')) return ' Последняя отправка: ' + status + '.';
    if (status === '204') return ' Сервер ранее подтвердил запись.';
    return '';
  };
  const abort = new AbortController();
  const timer = win.setTimeout(() => abort.abort(), 10000);
  try {
    const res = await win.fetch(base + '/visit-status-v2', {
      method: 'POST',
      body: id,
      signal: abort.signal,
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw Error();
    const { status } = await res.json();
    message.textContent =
      ({
        unknown: 'У сервера ещё нет проверенных визитов этого браузера.',
        missing: 'Прошлые проверенные визиты есть. Сегодня активность ещё не подтверждена.',
        returning: 'Сегодняшний визит подтверждён. Этот браузер входит в число вернувшихся.',
        new: 'Сегодняшний визит подтверждён. До сегодняшнего дня проверенных визитов этого браузера нет.',
      }[status] || 'Не удалось определить статус.') + (status === 'unknown' || status === 'missing' ? reason() : '');
  } catch {
    message.textContent =
      'Не удалось получить ответ сервера статистики. Проверьте подключение и повторите проверку.' + reason();
  } finally {
    win.clearTimeout(timer);
  }
}
