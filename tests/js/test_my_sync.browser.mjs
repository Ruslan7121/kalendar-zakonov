// 03.12.2026: синхронизация «Моих интересов» из Mini App в воркер: в Chrome подменяется Telegram.WebApp с настоящей подписью initData (HMAC по токену, поле signature, как у Telegram),
// запросы к воркеру перехватываются и обрабатываются настоящим bot/worker.mjs на SQLite. Проверяется: POST /sub уходит сразу после «Сохранить мои интересы» (keepalive), с initData,
// наборы лежат в my_sets под id пользователя, экран бота sum:my их показывает. Без Chrome — SKIP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const WIDTHS = [
  { w: 390, h: 844, mobile: true, dpr: 3, name: 'mobile' },
  { w: 1280, h: 800, mobile: false, dpr: 1, name: 'desktop' },
];
const which = (c) => {
  try {
    return execFileSync('sh', ['-c', `command -v ${c}`])
      .toString()
      .trim();
  } catch {
    return '';
  }
};
const CHROME =
  process.env.CHROME ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
if (!CHROME) {
  if (process.env.GD_REQUIRE_BROWSER === '1') throw new Error('Chrome не найден');
  console.log('SKIP test_my_sync.browser: нет Chrome');
  process.exit(0);
}

const SITE = await siteServer();
const BASE = SITE.BASE;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-chrome-'));
const ch = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${prof}`,
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const wsUrl = await new Promise((ok, no) => {
  let b = '';
  const t = setTimeout(() => no(new Error('Chrome не запустился: ' + b)), 60000);
  ch.stderr.on('data', (x) => {
    b += x;
    const m = b.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) {
      clearTimeout(t);
      ok(m[1]);
    }
  });
});
const ws = new WebSocket(wsUrl);
setTimeout(() => {
  console.error('test_my_sync.browser: завис (>150 с)');
  try {
    ch.kill('SIGKILL');
  } catch {}
  process.exit(1);
}, 150000).unref();
await new Promise((ok, no) => {
  ws.onopen = ok;
  ws.onerror = no;
});
let seq = 0;
const wait = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) {
    const [ok, no] = wait.get(m.id);
    wait.delete(m.id);
    m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result);
  }
};
const cmd = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    const id = ++seq;
    wait.set(id, [ok, no]);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (s, x) => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true }, s)).result.value;
const until = async (s, x, ms = 20000) => {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) {
    v = await ev(s, x);
    if (v) return v;
    await sleep(250);
  }
  return v;
};

import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './load_canvas.mjs';
const W = await import(path.join(ROOT, 'bot', 'worker.mjs'));
const sq = new DatabaseSync(':memory:');
sq.exec(fs.readFileSync(path.join(ROOT, 'bot', 'schema.sql'), 'utf8'));
const conv = (a) => a.map((x) => (typeof x === 'boolean' ? +x : x));
const DB = {
  prepare: (q) => {
    const st = sq.prepare(q);
    const mk = (args) => ({
      first: async () => st.get(...conv(args)) || null,
      run: async () => st.run(...conv(args)),
      all: async () => ({ results: st.all(...conv(args)) }),
    });
    return { bind: (...a) => mk(a), ...mk([]) };
  },
};
const TOKEN = '123456:TEST-token';
const env = { DB, BOT_TOKEN: TOKEN, OWNER_ID: '777' };
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hm = async (k, d) => {
  const key = await crypto.subtle.importKey(
    'raw',
    typeof k === 'string' ? enc.encode(k) : k,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(d)));
};
// initData как у Telegram: query_id, user (с photo_url и косыми чертами), auth_date, signature, hash — hash считается по всем полям, кроме hash
const UID = 424242;
const mkInit = async () => {
  const p = new URLSearchParams({
    query_id: 'AAHdF6IQAAAAAN0XohDhrOrc',
    user: JSON.stringify({
      id: UID,
      first_name: 'Иван',
      last_name: 'Тест',
      username: 'ivan',
      language_code: 'ru',
      allows_write_to_pm: true,
      photo_url: 'https://t.me/i/userpic/320/abc.svg',
    }),
    auth_date: String(Math.floor(Date.now() / 1000)),
    signature: 'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo-abc_def',
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  p.set('hash', hex(await hm(await hm('WebAppData', TOKEN), dcs)));
  return p.toString();
};
const INIT = await mkInit();
const SUMD = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-sum-'));
execFileSync('node', [path.join(ROOT, 'web', 'extras.mjs'), SUMD], { stdio: 'pipe' });
const SUMJ = JSON.parse(fs.readFileSync(path.join(SUMD, 'feed', 'summary.json'), 'utf8'));
const posts = [];
let dropSub = false;
const fails = [];
const rep = [];
const chk = (c, m) => {
  if (!c) fails.push(m);
};
ws.addEventListener('message', async (e) => {
  const m = JSON.parse(e.data);
  if (m.method !== 'Fetch.requestPaused') return;
  const { requestId, request } = m.params;
  const origin = new URL(BASE).origin;
  try {
    if (dropSub && request.method === 'POST' && /\/sub$/.test(request.url)) {
      await cmd('Fetch.failRequest', { requestId, errorReason: 'ConnectionRefused' }, m.sessionId);
      return;
    }
    const r = await W.default.fetch(
      new Request(request.url, {
        method: request.method,
        headers: request.method === 'OPTIONS' ? {} : { 'content-type': 'application/json' },
        body: request.method === 'POST' ? request.postData : undefined,
      }),
      env,
    );
    if (request.method === 'POST' && /\/sub$/.test(request.url))
      posts.push({ t: Date.now(), body: JSON.parse(request.postData), status: r.status });
    const hd = [
      { name: 'access-control-allow-origin', value: origin },
      { name: 'access-control-allow-headers', value: 'content-type' },
      { name: 'access-control-allow-methods', value: 'POST, OPTIONS' },
    ];
    await cmd(
      'Fetch.fulfillRequest',
      { requestId, responseCode: r.status, responseHeaders: hd, body: Buffer.from(await r.text()).toString('base64') },
      m.sessionId,
    );
  } catch (err) {
    fails.push('перехват: ' + err);
  }
});
try {
  const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
  await cmd('Page.enable', {}, s);
  await cmd('Runtime.enable', {}, s);
  await cmd('Network.enable', {}, s);
  await cmd('Network.setCacheDisabled', { cacheDisabled: true }, s);
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, s);
  await cmd('Fetch.enable', { patterns: [{ urlPattern: 'https://kalendar-zakonov-bot.salat-71.workers.dev/*' }] }, s);
  await cmd(
    'Page.addScriptToEvaluateOnNewDocument',
    {
      source: `window.Telegram = { WebApp: { platform: 'android', version: '8.0', initData: ${JSON.stringify(INIT)}, initDataUnsafe: {}, ready() {}, expand() {}, close() {}, openTelegramLink(u) { window.__openTg = u; }, onEvent() {}, offEvent() {}, postEvent() {}, themeParams: {}, colorScheme: 'light', isExpanded: true, CloudStorage: { getItem(k, cb) { cb(null, ''); }, setItem(k, v, cb) { cb && cb(null, true); } } } };`,
    },
    s,
  );
  await cmd('Page.navigate', { url: BASE + '/?tab=i' }, s);
  chk(
    await until(s, `!!document.querySelector('[data-itile]') && !!document.querySelector('[data-myfab]')`, 60000),
    'нет плиток/звёздочки в Telegram-окружении',
  );
  await ev(s, `localStorage.removeItem('kz_my_v1')`);
  await cmd('Page.navigate', { url: BASE + '/?my=1' }, s);
  chk(await until(s, `!!document.querySelector('[data-mysheet]')`, 30000), '?my=1 не открыла настройку');
  const chip = (g, txt) =>
    ev(
      s,
      `(() => { const b = [...document.querySelectorAll('[data-mygrp="${g}"] button')].find((e) => e.textContent.trim() === ${JSON.stringify(txt)}); if (!b) return false; b.click(); return true; })()`,
    );
  const n0 = posts.length;
  chk(await chip('w', 'Семьи с детьми'), 'нет метки «Семьи с детьми»');
  chk(await chip('t', 'Пособия и выплаты'), 'нет метки «Пособия и выплаты»');
  await sleep(200);
  const t0 = Date.now();
  const lbl = await ev(s, `document.querySelector('[data-mysave]').innerText.trim()`);
  chk(lbl === 'Сохранить мои интересы', 'подпись кнопки в Telegram: ' + lbl);
  chk(await ev(s, `!document.querySelector('[data-mysave]').disabled`), 'кнопка неактивна при выбранных метках');
  await ev(s, `document.querySelector('[data-mysave]').click()`);
  chk(await ev(s, `document.querySelector('[data-mysave]').disabled`), 'после нажатия кнопка не стала тусклой');
  chk(
    (await until(s, `true`, 100)) &&
      (await (async () => {
        for (let i = 0; i < 40 && posts.length === n0; i++) await sleep(100);
        return posts.length > n0;
      })()),
    'после «Сохранить мои интересы» POST /sub не ушёл за 4 с',
  );
  const last = posts[posts.length - 1];
  if (last) {
    chk(last.t - t0 < 1500, `POST /sub ушёл слишком поздно: ${last.t - t0} мс`);
    chk(last.status === 200, `воркер ответил ${last.status} на POST /sub (initData не принята?)`);
    chk(last.body.initData === INIT, 'в POST /sub ушла не та initData');
    chk(
      JSON.stringify(last.body.sets) ===
        JSON.stringify([{ w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [], on: true }]),
      'sets: ' + JSON.stringify(last.body.sets),
    );
  }
  chk(
    await until(
      s,
      `document.querySelector('[data-mysave]').innerText.trim() === 'Сохранить мои интересы' && document.querySelector('[data-mysave]').disabled`,
      4000,
    ),
    'после успешного POST кнопка не «Сохранить мои интересы» или не тусклая',
  );
  const row = sq.prepare('SELECT chat_id, typeof(chat_id) AS ty, sets FROM my_sets').get();
  chk(row && row.chat_id === UID && row.ty === 'integer', 'в my_sets нет строки пользователя: ' + JSON.stringify(row));
  // второй набор и удаление: каждое изменение — свой POST
  const n1 = posts.length;
  await chip('w', 'Военнослужащие и участники СВО');
  await sleep(200);
  await ev(s, `document.querySelector('[data-mysave]').click()`);
  for (let i = 0; i < 40 && posts.length === n1; i++) await sleep(100);
  chk(posts.length > n1 && posts[posts.length - 1].body.sets.length === 2, 'второй набор не ушёл в POST /sub');
  // бот: sum:my от этого пользователя показывает оба набора
  const sentMsgs = [];
  globalThis.fetch = async (u, o) => {
    if (/feed\/summary\.json/.test(String(u))) return { ok: true, json: async () => SUMJ };
    if (/version\.json/.test(String(u))) return { ok: false };
    sentMsgs.push({ u: String(u), b: JSON.parse(o.body) });
    return { json: async () => ({ ok: true, result: { message_id: 1 } }) };
  };
  const sec = await W.webhookSecret(TOKEN);
  await W.default.fetch(
    new Request('https://bot.example/tg', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': sec },
      body: JSON.stringify({
        callback_query: {
          id: 'c1',
          data: 'sum:my',
          from: { id: UID },
          message: { chat: { id: UID, type: 'private' }, message_id: 5 },
        },
      }),
    }),
    env,
  );
  const ed = sentMsgs.find((x) => /editMessageText$/.test(x.u));
  chk(
    ed &&
      /<b>\d+<\/b> · Семьи с детьми \+ Пособия и выплаты/.test(ed.b.text) &&
      /<b>\d+<\/b> · Военнослужащие и участники СВО/.test(ed.b.text),
    'бот не показал наборы: ' + (ed && ed.b.text),
  );
  // сетевой сбой POST /sub (как при блокировке workers.dev): удаление помечает сеть недоступной,
  // следующее «Сохранить мои интересы» сразу открывает t.me/...?start=my_… в том же клике
  dropSub = true;
  await ev(s, `window.__openTg = ''`);
  chk(await ev(s, `!!document.querySelector('[data-mydel="1"]')`), 'нет кнопки удаления набора');
  await ev(s, `document.querySelector('[data-mydel="1"]').click()`);
  chk(
    await until(s, `document.querySelector('[data-mysave]').getAttribute('data-mybot') === 'err'`, 4000),
    'после блокировки /sub статус кнопки не стал err',
  );
  chk(
    await ev(s, `!document.querySelector('[data-mybotsend]')`),
    'старая отдельная кнопка «Передать в бот» всё ещё на месте',
  );
  chk(await chip('w', 'Пенсионеры'), 'нет метки «Пенсионеры»');
  await sleep(150);
  const t1 = Date.now();
  await ev(s, `document.querySelector('[data-mysave]').click()`);
  chk(await ev(s, `document.querySelector('[data-mysave]').disabled`), 'после передачи кнопка не тусклая');
  const opened = await ev(s, `window.__openTg || ''`);
  chk(
    /^https:\/\/t\.me\/kalendar_zakonov_bot\?start=my_[A-Za-z0-9_-]+$/.test(opened) &&
      opened.split('start=')[1].length <= 64,
    'openTelegramLink не вызван или ссылка неверна: ' + opened,
  );
  chk(
    Date.now() - t1 < 800,
    'openTelegramLink вызван не сразу: ' + (Date.now() - t1) + ' мс (должен быть в том же клике)',
  );
  const { unpackMyStart } = await import(path.join(ROOT, 'bot', 'my_pack.mjs'));
  const fromLink = unpackMyStart(new URL(opened).searchParams.get('start'));
  chk(
    fromLink && fromLink.some((x) => (x.w || []).includes('Пенсионеры')),
    'в start= нет нового набора: ' + JSON.stringify(fromLink),
  );
  // после передачи busy не должен блокировать следующее сохранение: выбрали новую метку — кнопка снова яркая
  await ev(s, `window.__openTg = ''`);
  chk(await chip('w', 'Студенты и молодежь'), 'нет метки «Студенты и молодежь»');
  await sleep(150);
  chk(
    (await ev(s, `document.querySelector('[data-mysave]').innerText.trim()`)) === 'Сохранить мои интересы',
    'подпись после новой метки: ' + (await ev(s, `document.querySelector('[data-mysave]').innerText`)),
  );
  chk(
    await ev(s, `!document.querySelector('[data-mysave]').disabled`),
    'кнопка тусклая после выбора новой метки (застрял busy?)',
  );
  rep.push(
    `POST /sub ${posts.length} шт., статус ${posts.map((p) => p.status).join(',')}, my_sets chat_id=${row && row.chat_id}`,
  );
} finally {
  try {
    ws.close();
  } catch {}
  ch.kill('SIGKILL');
  SITE.close();
  setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500);
}
assert.deepEqual(fails, [], 'синхронизация:\n  ' + fails.join('\n  '));
console.log('OK test_my_sync.browser: ' + rep.join('; '));
