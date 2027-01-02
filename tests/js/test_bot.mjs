// 15.11.2026: бот @kalendar_zakonov_bot (bot/worker.mjs) — проверка без сети: подпись initData мини-приложения, учет пользователей
// (только хэш id), счетчики «новые / сегодня / 7 дней / 30 дней / всего», /stats только владельцу, /start с кнопкой приложения,
// webhook без секрета отклоняется. D1 подменяется встроенной SQLite (node:sqlite), Telegram API — заглушкой fetch.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './load_canvas.mjs';
const W = await import(path.join(ROOT, 'bot', 'worker.mjs'));
const sq = new DatabaseSync(':memory:');
sq.exec(fs.readFileSync(path.join(ROOT, 'bot', 'schema.sql'), 'utf8'));
const conv = (a) => a.map((x) => (typeof x === 'boolean' ? +x : x));
const DB = {
  prepare: (q) => {
    const st = sq.prepare(q.replace(/\?(\d)/g, '?$1'));
    const mk = (args) => ({
      first: async () => st.get(...conv(args)) || null,
      run: async () => st.run(...conv(args)),
      all: async () => ({ results: st.all(...conv(args)) }),
    });
    return { bind: (...a) => mk(a), ...mk([]) };
  },
};
const TOKEN = '123456:TEST-token';
const OWNER = '777';
const env = { DB, BOT_TOKEN: TOKEN, OWNER_ID: OWNER };
const sent = [];
// 03.12.2026: feed/summary.json (данные виджета «Сводка») подменяется образцом SUMMARY_JSON (null — сайт недоступен); failMethods — методы Telegram, которые «падают»
let SUMMARY_JSON = null;
let MID = 1000;
const failMethods = new Set();
globalThis.fetch = async (u, o) => {
  if (/feed\/summary\.json/.test(String(u)))
    return SUMMARY_JSON ? { ok: true, json: async () => SUMMARY_JSON } : { ok: false };
  if (/version\.json/.test(String(u))) return { ok: false };
  if (/feed\/events\.json/.test(String(u))) return { ok: true, json: async () => ({ ev: [] }) };
  sent.push({ u: String(u), b: JSON.parse(o.body) });
  const m = /\/bot[^/]+\/(\w+)/.exec(String(u));
  if (m && failMethods.has(m[1]))
    return { json: async () => ({ ok: false, error_code: 400, description: 'Bad Request: method is not available' }) };
  return { json: async () => ({ ok: true, result: { message_id: ++MID } }) };
};
// подпись initData так, как ее делает Telegram
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hm = async (k, d) =>
  new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      await crypto.subtle.importKey(
        'raw',
        typeof k === 'string' ? enc.encode(k) : k,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      ),
      enc.encode(d),
    ),
  );
const init = async (id, auth = Math.floor(Date.now() / 1000), token = TOKEN) => {
  const p = new URLSearchParams({
    auth_date: String(auth),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'Тест' }),
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  p.set('hash', hex(await hm(await hm('WebAppData', token), dcs)));
  return p.toString();
};
const hit = async (body) => W.default.fetch(new Request('https://bot.example/hit', { method: 'POST', body }), env);

// подпись
assert.equal((await W.checkInit(await init(1), TOKEN)).id, 1, 'верная подпись initData не принята');
assert.equal(await W.checkInit(await init(1, undefined, '999:other'), TOKEN), null, 'чужая подпись принята');
assert.equal(
  await W.checkInit((await init(1)).replace('%22id%22%3A1', '%22id%22%3A2'), TOKEN),
  null,
  'подмененный id принят',
);
assert.equal(
  await W.checkInit(await init(1, Math.floor(Date.now() / 1000) - 2 * 86400), TOKEN),
  null,
  'просроченная (2 суток) initData принята',
);

// учет: 3 человека, один дважды, плюс поддельный
for (const id of [11, 12, 13, 11]) assert.equal((await hit(await init(id))).status, 204);
await hit('user=%7B%22id%22%3A99%7D&hash=deadbeef');
let s = await W.stats(DB);
const z = { total: 0, new_today: 0, day: 0, week: 0, month: 0 };
const asBot = (b) => ({ site: { ...z, latest: null }, link: { ...z }, verified: { ...z }, legacyToday: 0, bot: b });
assert.deepEqual(s, asBot({ total: 3, new_today: 3, day: 3, week: 3, month: 3 }), JSON.stringify(s));
assert.ok(
  !sq
    .prepare('SELECT uid FROM users')
    .all()
    .some((r) => /^(11|12|13)$/.test(r.uid)),
  'в базе хранится id, а не хэш',
);
// давние пользователи: был 10 дней назад, был 40 дней назад
const now = Math.floor(Date.now() / 1000);
await W.record(DB, '21', 'app', now - 10 * 86400);
await W.record(DB, '22', 'app', now - 40 * 86400);
s = await W.stats(DB, now);
assert.deepEqual(s, asBot({ total: 5, new_today: 3, day: 3, week: 3, month: 4 }), JSON.stringify(s));
// старый пользователь вернулся сегодня — активен, но не новый
await W.record(DB, '22', 'app', now);
s = await W.stats(DB, now);
assert.deepEqual(s, asBot({ total: 5, new_today: 3, day: 4, week: 4, month: 5 }), JSON.stringify(s));
assert.match(
  W.statsText(s),
  /Бот\nНовые за сегодня: 3\nАктивные за сегодня: 4\nАктивные за 7 дней: 4\nАктивные за 30 дней: 5\nВсего пользователей: 5/,
);
// Архив старой статистики сохраняется, но его больше нельзя пополнить через старый endpoint.
const visit = (id) => W.default.fetch(new Request('https://bot.example/visit', { method: 'POST', body: id }), env);
assert.equal((await visit('short')).status, 400);
await W.record(DB, 'web:' + 'a'.repeat(32), 'web', now - 86400);
await W.record(DB, 'web:' + 'b'.repeat(32), 'web', now);
assert.equal((await visit('c'.repeat(32))).status, 204);
assert.equal((await W.stats(DB)).site.total, 2);
assert.equal((await W.stats(DB)).verified.total, 0);
assert.match(W.statsText(await W.stats(DB)), /Пока нет подтверждённых визитов/);
const actualNow = Date.now;
let ts = (Math.floor((now + 10800) / 86400) * 86400 - 10800 + 3600) * 1000;
Date.now = () => ts;
try {
  const head = {
    origin: 'https://ruslan7121.github.io',
    'cf-connecting-ip': '192.0.2.1',
    'user-agent': 'Mozilla/5.0 Safari/605.1',
    'sec-fetch-mode': 'cors',
  };
  const req = (path, body, headers = head) =>
    W.default.fetch(new Request('https://bot.example/' + path, { method: 'POST', body, headers }), env);
  const id = (ch) => ch.repeat(32);
  const ticket = async (v, headers = head) => {
    const r = await req('visit-ticket', v, headers);
    assert.equal(r.status, 200);
    return r.text();
  };
  const check = (v, t, headers = head) => req('visit-verified', v + ' ' + t, headers);
  assert.equal((await req('visit-ticket', id('x'), { ...head, origin: 'https://unrelated.invalid' })).status, 403);
  assert.equal((await req('visit-ticket', id('x'), { ...head, 'user-agent': 'HeadlessChrome' })).status, 403);
  assert.equal((await req('visit-ticket', id('x'), {})).status, 403);
  const first = await ticket(id('a'));
  const fresh = await ticket(id('c'));
  assert.equal((await check(id('a'), first)).status, 403, 'без серверного ожидания');
  ts += 4000;
  assert.equal((await check(id('d'), fresh)).status, 403, 'билет не переносится на другой ID');
  assert.equal(
    (await check(id('a'), first, { ...head, 'cf-connecting-ip': '192.0.2.2' })).status,
    403,
    'билет не переносится на другую сеть',
  );
  assert.equal((await check(id('a'), first)).status, 204);
  assert.equal((await check(id('a'), first)).status, 204);
  assert.equal((await check(id('c'), fresh)).status, 204);
  s = await W.stats(DB, Math.floor(ts / 1000));
  assert.equal(s.verified.day, 2);
  assert.equal(s.legacyToday, 1);
  assert.match(
    W.statsText(s),
    /Новые за сегодня: 1\n {2}• Вернулись с прошлых дней: 0\n {2}• Ранее учтены, впервые проверены: 1/,
  );
  const checkStatus = async (v) => (await req('visit-status-v2', v)).json();
  assert.deepEqual(await checkStatus(id('a')), { status: 'new' });
  assert.deepEqual(await checkStatus(id('b')), { status: 'unknown' });
  // Flood from one network: first two accepted, ten more accepted, remaining blocked, also under parallel requests.
  const extra = Array.from({ length: 15 }, (_, i) => 'extra_' + String(i).padStart(26, '0'));
  const tickets = await Promise.all(extra.map((v) => ticket(v)));
  ts += 4000;
  const results = await Promise.all(extra.map((v, i) => check(v, tickets[i])));
  assert.equal(results.filter((r) => r.status === 204).length, 10);
  assert.equal(results.filter((r) => r.status === 429).length, 5);
  assert.equal((await W.stats(DB, Math.floor(ts / 1000))).verified.total, 12);
  // A different network is not penalized.
  const other = { ...head, 'cf-connecting-ip': '192.0.2.2' };
  const otherTicket = await ticket(id('z'), other);
  ts += 4000;
  assert.equal((await check(id('z'), otherTicket, other)).status, 204);
  // Following day: same verified device counts as returning, not new, even if its network changes.
  ts += 86400000;
  assert.equal((await check(id('a'), first)).status, 403, 'истекший билет');
  let t = await ticket(id('a'), other);
  ts += 4000;
  assert.equal((await check(id('a'), t, other)).status, 204);
  assert.deepEqual(await checkStatus(id('a')), { status: 'returning' });
  s = await W.stats(DB, Math.floor(ts / 1000));
  assert.equal(s.verified.day, 1);
  assert.equal(s.verified.new_today, 0);
  assert.equal(s.verified.total, 13);
  const salt = sq.prepare("SELECT v FROM meta WHERE k='salt'").get().v;
  const hash = createHash('sha256')
    .update(`${salt}:web:${id('a')}`)
    .digest('hex');
  assert.ok(sq.prepare('SELECT uid FROM verified_visits WHERE uid=?').get(hash));
  const own = await ticket(id('a'), other);
  ts += 4000;
  assert.equal((await req('visit-verified?ref=owner', id('a') + ' ' + own, other)).status, 204);
  assert.equal((await W.stats(DB, Math.floor(ts / 1000))).link.day, 1);
  assert.equal(s.site.total, 2, 'история не меняется');
  assert.match(W.statsText(s), /Новые за сегодня: 0\n {2}• Вернулись с прошлых дней: 1/);
  assert.ok(
    sq
      .prepare('SELECT uid,first_net FROM verified_visits')
      .all()
      .every((r) => /^[a-f0-9]{64}$/.test(r.uid) && /^[a-f0-9]{64}$/.test(r.first_net)),
  );
} finally {
  Date.now = actualNow;
}

// webhook
const sec = await W.webhookSecret(TOKEN);
const upd = (from, text, secret = sec) =>
  W.default.fetch(
    new Request('https://bot.example/tg', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': secret },
      body: JSON.stringify({
        message: { message_id: ++MID, from: { id: from, is_bot: false }, chat: { id: from, type: 'private' }, text },
      }),
    }),
    env,
  );
assert.equal((await upd(1, '/stats', 'wrong')).status, 403, 'webhook без секрета принят');
sent.length = 0;
await upd(5, '/stats');
assert.equal(sent.length, 0, '/stats ответил не владельцу');
await upd(+OWNER, '/stats');
const statsMsg = sent.find((x) => /sendMessage$/.test(x.u));
assert.ok(statsMsg, '/stats без ответа');
assert.match(statsMsg.b.text, /Всего пользователей: 7/, 'в /stats нет пользователей бота (5 и владельца)');
assert.deepEqual(
  statsMsg.b.reply_markup.inline_keyboard[0].map((b) => [b.text, b.callback_data]),
  [
    ['Обновить', 'st:r'],
    ['Сводка дня', 'st:s'],
  ],
  'под /stats нет кнопок',
);
const tapStats = (data, from = +OWNER) =>
  W.default.fetch(
    new Request('https://bot.example/tg', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': sec },
      body: JSON.stringify({
        callback_query: {
          id: 'st' + ++MID,
          data,
          from: { id: from, is_bot: false },
          message: { message_id: 4242, chat: { id: from, type: 'private' } },
        },
      }),
    }),
    env,
  );
sent.length = 0;
await tapStats('st:r');
const statsEdit = sent.find((x) => /editMessageText$/.test(x.u));
assert.ok(statsEdit && statsEdit.b.message_id === 4242, '«Обновить» не правит то же сообщение');
assert.match(statsEdit.b.text, /Всего пользователей/);
assert.equal(statsEdit.b.reply_markup.inline_keyboard[0][0].callback_data, 'st:r');
sent.length = 0;
await tapStats('st:r', 5);
assert.ok(!sent.some((x) => /editMessageText$/.test(x.u)), '«Обновить» сработал не у владельца');
sent.length = 0;
await tapStats('st:s');
assert.match(
  sent.find((x) => /editMessageText$/.test(x.u)).b.text,
  /Сводка|недоступна/,
  '«Сводка дня» не открыла сводку',
);
sent.length = 0;
sent.length = 0;
await upd(8, '/start');
assert.equal(
  sent.find((x) => /sendMessage/.test(x.u)).b.reply_markup.inline_keyboard[0][0].web_app.url,
  'https://ruslan7121.github.io/kalendar-zakonov/',
  '/start без кнопки приложения',
);
// /setup: /stats в меню только у владельца
sent.length = 0;
const r = await W.default.fetch(new Request(`https://bot.example/setup?key=${sec}`), env);
assert.equal(r.status, 200);
const own = sent.find((x) => x.b.scope);
assert.equal(own.b.scope.chat_id, 777);
assert.ok(own.b.commands.some((c) => c.command === 'stats'));
assert.ok(
  !sent.find((x) => /setMyCommands/.test(x.u) && !x.b.scope).b.commands.some((c) => c.command === 'stats'),
  '/stats видна всем',
);
assert.equal(
  (await W.default.fetch(new Request('https://bot.example/setup?key=x'), env)).status,
  404,
  '/setup без ключа',
);
// ---- уведомления (21.11.2026) ----
const T0 = Date.UTC(2026, 10, 20, 9, 0, 0); // 20.11.2026 12:00 МСК — день, не тихие часы
assert.equal(W.quietNow(Date.UTC(2026, 10, 20, 19, 30)), true, '22:30 МСК — тихие часы');
assert.equal(W.quietNow(Date.UTC(2026, 10, 20, 4, 59)), true, '07:59 МСК — тихие часы');
assert.equal(W.quietNow(T0), false, '12:00 МСК — не тихие часы');
// настраиваемые тихие часы и часовой пояс
assert.equal(W.quietNow(T0, { qs: '11:00', qe: '13:00', tz: 180 }), true, 'тихие часы 11–13 МСК: 12:00 тихо');
assert.equal(W.quietNow(T0, { qs: '11:00', qe: '13:00', tz: 0 }), false, 'у пользователя UTC сейчас 09:00 — не тихо');
assert.equal(W.quietNow(T0, { qs: '08:00', qe: '08:00' }), false, 'начало = конец: тихих часов нет');
assert.equal(
  W.quietNow(Date.UTC(2026, 10, 20, 23, 30), { qs: '23:00', qe: '06:00', tz: 0 }),
  true,
  'через полночь: 23:30',
);
assert.equal(
  W.quietNow(Date.UTC(2026, 10, 20, 7, 0), { qs: '23:00', qe: '06:00', tz: 0 }),
  false,
  'через полночь: 07:00',
);
const U = 'https://ruslan7121.github.io/kalendar-zakonov/';
const EV = [
  {
    id: 'v:1',
    k: 'vote',
    ts: T0 - 3600e3,
    t: 'Страховые пенсии',
    x: 'Индексация пенсий',
    r: '2-е чтение',
    ok: true,
    z: [372, 40, 3],
    u: `${U}?d=19.11.2026&v=1`,
    tg: ['Пенсионеры', 'Бюджет'],
    tw: ['Пенсионеры'],
    tt: ['Бюджет'],
  },
  {
    id: 'v:2',
    k: 'vote',
    ts: T0 - 3600e3,
    t: 'Курьеры',
    x: '',
    r: '1-е чтение',
    ok: false,
    z: [121, 200, 0],
    u: `${U}?d=19.11.2026&v=2`,
    tg: ['Работники'],
    tw: ['Работники'],
    tt: [],
  },
  {
    id: 's:1',
    k: 'soon',
    ts: T0 - 1800e3,
    t: 'Приставы',
    x: 'Кредитная история',
    u: `${U}law/a/`,
    tg: ['Все граждане', 'Пенсионеры'],
    tw: ['Все граждане', 'Пенсионеры'],
    tt: [],
  },
  {
    id: 'n:1',
    k: 'new',
    ts: T0 - 1200e3,
    t: 'Новый закон',
    x: 'Суть закона',
    due: '1 января 2027',
    u: `${U}law/b/`,
    tg: ['Пенсионеры'],
    tw: ['Пенсионеры'],
    tt: [],
  },
  {
    id: 'f:1',
    k: 'vote',
    ts: T0 + 3600e3,
    t: 'Будущее',
    x: '',
    r: '3-е чтение',
    ok: true,
    z: [1, 1, 1],
    u: '',
    tg: ['Пенсионеры'],
    tw: ['Пенсионеры'],
    tt: [],
  },
  {
    id: 'o:1',
    k: 'vote',
    ts: T0 - 9 * 86400e3,
    t: 'Старое',
    x: '',
    r: '3-е чтение',
    ok: true,
    z: [1, 1, 1],
    u: '',
    tg: ['Пенсионеры'],
    tw: ['Пенсионеры'],
    tt: [],
  },
  {
    id: 'x:1',
    k: 'docs',
    ts: T0 - 600e3,
    t: 'Документ органа',
    x: '',
    u: '',
    tg: ['Пенсионеры'],
    tw: ['Пенсионеры'],
    tt: [],
  },
];
const sub = {
  w: ['Пенсионеры'],
  t: [],
  prefs: { vote: true, new: true, soon: true, quiet: true, qs: '22:00', qe: '08:00', tz: 180 },
  since: T0 - 86400e3,
};
let pk = W.pickEvents(EV, sub, T0).map((e) => e.id);
assert.deepEqual(
  pk,
  ['v:1', 's:1', 'n:1'],
  'пересечение меток, вид, время, подписка: ' + pk + ' (документы органов не отправляются)',
);
assert.deepEqual(
  W.pickEvents(EV, { ...sub, prefs: { ...sub.prefs, vote: false } }, T0).map((e) => e.id),
  ['s:1', 'n:1'],
  'выключенный вид отправлен',
);
assert.deepEqual(
  W.pickEvents(EV, sub, T0, new Set(['v:1'])).map((e) => e.id),
  ['s:1', 'n:1'],
  'уже отправленное отправлено снова',
);
assert.deepEqual(W.pickEvents(EV, sub, Date.UTC(2026, 10, 20, 20, 0)), [], 'в тихие часы отправлено');
assert.equal(
  W.pickEvents(EV, { ...sub, prefs: { ...sub.prefs, quiet: false } }, Date.UTC(2026, 10, 20, 20, 0)).length >= 1,
  true,
  'без тихих часов не отправлено',
);
assert.deepEqual(
  W.pickEvents(EV, { ...sub, prefs: { ...sub.prefs, qs: '12:00', qe: '13:00' } }, T0),
  [],
  'свои тихие часы 12–13 МСК не учтены',
);
assert.deepEqual(W.pickEvents(EV, { ...sub, w: [] }, T0), [], 'без меток отправлено');
// «Для кого» и «Тема» работают вместе
const E2 = [
  {
    id: 'a',
    k: 'vote',
    ts: T0 - 1000,
    t: 'A',
    x: '',
    r: '1-е чтение',
    ok: true,
    u: '',
    tg: [],
    tw: ['Семьи с детьми'],
    tt: ['Выплаты'],
  },
  {
    id: 'b',
    k: 'vote',
    ts: T0 - 1000,
    t: 'B',
    x: '',
    r: '1-е чтение',
    ok: true,
    u: '',
    tg: [],
    tw: ['Военнослужащие'],
    tt: ['Выплаты'],
  },
  {
    id: 'c',
    k: 'vote',
    ts: T0 - 1000,
    t: 'C',
    x: '',
    r: '1-е чтение',
    ok: true,
    u: '',
    tg: [],
    tw: ['Семьи с детьми'],
    tt: ['Налоги'],
  },
];
assert.deepEqual(
  W.pickEvents(E2, { ...sub, w: ['Семьи с детьми'], t: ['Выплаты'] }, T0).map((e) => e.id),
  ['a'],
  'метки двух групп должны работать вместе',
);
assert.deepEqual(
  W.pickEvents(E2, { ...sub, w: [], t: ['Выплаты'] }, T0).map((e) => e.id),
  ['a', 'b'],
  'одна группа: подходит любое «Для кого»',
);
assert.deepEqual(
  W.pickEvents(E2, { ...sub, w: ['Семьи с детьми'], t: ['Выплаты', 'Налоги'] }, T0).map((e) => e.id),
  ['a', 'c'],
  'внутри группы достаточно любой метки',
);
// карточка законопроекта в сообщении: чтение, итог, голоса, суть, метки
const txt = W.eventText(EV[0], sub);
assert.match(
  txt,
  /Рассмотрение законопроекта\n\n<b>Страховые пенсии<\/b>\n2-е чтение: ✅ принят\nЗа 372, против 40, воздержались 3\n\nИндексация пенсий\n\n★ Пенсионеры/,
  txt,
);
assert.match(W.eventText(EV[1], sub), /1-е чтение: ❌ отклонён/, 'отклонённый законопроект без статуса');
assert.match(W.eventText(EV[2], sub), /Завтра вступает в силу\n\n<b>Приставы<\/b>\nКредитная история/);
assert.match(
  W.eventText(EV[3], sub),
  /Новый закон в «Вступают в силу»\n\n<b>Новый закон<\/b>\nВступает в силу: 1 января 2027\n\nСуть закона\n\n★ Пенсионеры/,
  W.eventText(EV[3], sub),
);
assert.deepEqual(
  W.pickEvents(EV, { ...sub, prefs: { ...sub.prefs, new: false } }, T0).map((e) => e.id),
  ['v:1', 's:1'],
  'выключенный «новый закон» отправлен',
);
assert.ok(!/<script/.test(W.eventText({ ...EV[0], t: '<script>x</script>' }, sub)), 'html не экранирован');
// /sub: подписка только с подписанной initData; отключение удаляет запись
const subReq = async (body) =>
  W.default.fetch(new Request('https://bot.example/sub', { method: 'POST', body: JSON.stringify(body) }), env);
assert.equal(
  (await subReq({ initData: 'user=%7B%22id%22%3A1%7D&hash=bad', w: ['Пенсионеры'], prefs: { vote: true } })).status,
  403,
  'подписка с поддельной initData принята',
);
assert.equal(
  (
    await subReq({
      initData: await init(501),
      w: ['Пенсионеры'],
      t: ['Налоги'],
      prefs: { vote: true, new: false, soon: true, quiet: true, qs: '23:00', qe: '07:30', tz: 300 },
    })
  ).status,
  200,
);
let row = sq.prepare('SELECT * FROM subs WHERE chat_id = 501').get();
assert.deepEqual(JSON.parse(row.tags), { w: ['Пенсионеры'], t: ['Налоги'] });
assert.deepEqual(
  JSON.parse(row.prefs),
  { vote: true, new: false, soon: true, quiet: true, qs: '23:00', qe: '07:30', tz: 300 },
  'настройки тихих часов не сохранились: ' + row.prefs,
);
const since0 = row.since;
await subReq({
  initData: await init(501),
  t: ['Налоги'],
  prefs: { vote: true, soon: false, quiet: false, qs: 'bad', qe: '99:99', tz: 9999 },
});
row = sq.prepare('SELECT * FROM subs WHERE chat_id = 501').get();
assert.deepEqual(JSON.parse(row.tags), { w: [], t: ['Налоги'] });
assert.equal(row.since, since0, 'повторная настройка сдвинула «с какого момента»');
assert.deepEqual(
  JSON.parse(row.prefs),
  { vote: true, new: false, soon: false, quiet: false, qs: '22:00', qe: '08:00', tz: 840 },
  'некорректное время/пояс не заменены: ' + row.prefs,
);
// рассылка: сообщение уходит один раз, повтор того же события не отправляется
await subReq({
  initData: await init(502),
  w: ['Пенсионеры'],
  prefs: { vote: true, new: true, soon: true, quiet: false },
});
sq.exec(`UPDATE subs SET since = ${Math.floor(T0 / 1000) - 86400}`);
const out = [];
const send = async (b) => {
  out.push(b);
  return { ok: true };
};
assert.equal(
  await W.notify(env, EV, T0, send),
  3,
  'рассылка: ждали 3 сообщения (v:1, s:1 и n:1 для 502; у 501 метка «Налоги» без событий)',
);
const to502 = out.filter((b) => b.chat_id === 502);
assert.equal(to502.length, 3);
assert.ok(
  to502.some((b) => /Рассмотрение законопроекта/.test(b.text)) && to502.some((b) => /Завтра вступает/.test(b.text)),
  'не те сообщения у 502',
);
assert.equal(
  to502.find((b) => /Рассмотрение/.test(b.text)).reply_markup.inline_keyboard[0][0].text,
  'Открыть карточку',
);
assert.equal(
  to502[0].reply_markup.inline_keyboard[0][0].web_app.url.startsWith('https://ruslan7121.github.io/'),
  true,
  'кнопка законопроекта не открывает мини-приложение',
);
out.length = 0;
assert.equal(await W.notify(env, EV, T0, send), 0, 'повторная рассылка отправила уже отправленное');
// бот заблокирован — подписка удаляется
sq.exec('DELETE FROM sent');
const blocked = async () => ({ ok: false, error_code: 403 });
await W.notify(env, EV, T0, blocked);
assert.equal(
  sq.prepare('SELECT COUNT(*) AS n FROM subs WHERE chat_id = 502').get().n,
  0,
  'подписка заблокировавшего бота не удалена',
);
assert.equal(
  sq.prepare('SELECT COUNT(*) AS n FROM subs WHERE chat_id = 501').get().n,
  1,
  'удалена подписка, которой ничего не отправляли',
);

// ---- виджет «Сводка» (03.12.2026, Bot API 10.4: sendWidget, widget_query, answerWidgetQuery) ----
{
  const { execFileSync } = await import('node:child_process');
  const os = await import('node:os');
  const zlib = await import('node:zlib');
  const WG = await import(path.join(ROOT, 'bot', 'widget.mjs'));
  const u8 = (x) => Buffer.byteLength(x, 'utf8');
  // 1) образец (только для проверки логики): 3.12.2026 13:00 МСК, четверг
  const NOW = Date.UTC(2026, 11, 3, 10, 0, 0);
  const SUM = {
    v: 1,
    u: '2026-12-03T09:40:00.000Z',
    cal: ['03.12.2026', '08.12.2026'],
    laws: [
      {
        id: 'aaaaaaa1',
        d: '03.12.2026',
        n: 'Федеральный закон от 01.01.2026 № 1-ФЗ',
        t: 'Закон сегодня',
        s: 'Суть сегодня',
        w: 'Все',
      },
      {
        id: 'aaaaaaa2',
        d: '04.12.2026',
        n: 'Федеральный закон от 01.01.2026 № 2-ФЗ',
        t: 'Закон завтра',
        s: 'Суть завтра',
        w: 'Все',
      },
      {
        id: 'aaaaaaa3',
        d: '07.12.2026',
        n: 'Федеральный закон от 01.01.2026 № 3-ФЗ',
        t: 'Закон на неделе',
        s: 'Суть неделя',
        w: 'Все',
      },
      {
        id: 'aaaaaaa4',
        d: '11.12.2026',
        n: 'Федеральный закон от 01.01.2026 № 4-ФЗ',
        t: 'Закон позже',
        s: 'Суть позже',
        w: 'Все',
      },
    ],
    pl: {
      d: '02.12.2026',
      items: [
        { id: '101', no: '1-8', t: 'Принятый законопроект', r: '3-е чтение', ok: 1, s: 'Суть П', w: 'Кого П' },
        { id: '102', no: '2-8', t: 'Отклонённый законопроект', r: '1-е чтение', ok: 0, s: 'Суть О', w: 'Кого О' },
      ],
    },
    og: {
      d: '02.12.2026',
      items: [
        {
          o: 'minfin',
          on: 'Минфин',
          k: 'Приказ',
          n: '1н',
          t: 'Документ Минфина',
          s: 'Суть М',
          w: 'Кого М',
          u: 'https://minfin.gov.ru/x',
        },
        {
          o: 'minfin',
          on: 'Минфин',
          k: 'Письмо',
          n: '2',
          t: 'Письмо Минфина',
          s: 'Суть Л',
          w: 'Кого Л',
          u: 'http://minfin.gov.ru/y',
        },
        { o: 'cbr', on: 'Банк России', k: 'Указание', n: '7-У', t: 'Указание ЦБ', s: 'Суть Ц', w: 'Кого Ц', u: '' },
      ],
    },
  };
  // группы по МСК-дате, без выдумок: 0 / 1 / 1 (07.12 — в пределах 7 дней, 11.12 — нет)
  const g = WG.lawGroups(SUM, NOW);
  assert.deepEqual([g.today.length, g.tomorrow.length, g.week.length], [1, 1, 1], 'группы «сегодня / завтра / 7 дней»');
  const men = WG.menuScreen(SUM, NOW);
  assert.equal(men.h, 'Сводка дня', 'после 12:00 МСК — «Сводка дня»');
  assert.equal(
    WG.menuScreen(SUM, Date.UTC(2026, 11, 3, 8, 59)).h,
    'Утренняя сводка',
    'до 12:00 МСК — «Утренняя сводка»',
  );
  assert.match(men.s, /^3 декабря · обновлено в 12:40$/, 'подзаголовок: дата и время данных по МСК');
  assert.match(
    men.i[1][1],
    /^Итоги голосований · 2 декабря\nРезультаты за 3 декабря появятся после 20:00$/,
    'заметка пленарного дня',
  );
  assert.match(
    men.i[2][1],
    /Свежие документы за 3 декабря появятся в течение дня/,
    'заметка органов (и без опечатки «в течении»)',
  );
  assert.ok(!/в течении/.test(JSON.stringify(men)) && !/в течении/.test(WG.WIDGET_HTML));
  assert.equal(WG.notes(SUM, Date.UTC(2026, 11, 3, 8, 0)).pl, '', 'утром заметок нет');
  assert.equal(WG.notes({ ...SUM, cal: ['08.12.2026'] }, NOW).pl, '', 'не пленарный день по CAL.p — без заметки');
  assert.equal(
    WG.notes({ ...SUM, pl: { ...SUM.pl, d: '03.12.2026' } }, NOW).pl,
    '',
    'итоги за сегодня уже есть — без заметки',
  );
  assert.equal(WG.notes(SUM, Date.UTC(2026, 11, 5, 10, 0)).og, '', 'суббота — без заметки про документы органов');
  const ls = WG.lawsScreen(SUM, NOW, 0);
  assert.deepEqual(
    ls.i.filter((x) => typeof x === 'string' && x[0] === '#'),
    ['#Сегодня', '#Завтра', '#Ближайшие 7 дней'],
  );
  assert.ok(!JSON.stringify(ls).includes('Закон позже'), '11.12 не входит в 7 дней');
  const empty = WG.lawsScreen({ ...SUM, laws: [] }, NOW, 0);
  assert.equal(empty.i.filter((x) => x === '-Законов нет').length, 3, 'пустые группы — аккуратное пустое состояние');
  const lc = WG.answerFor('l:aaaaaaa3:0', SUM, NOW).c;
  assert.equal(lc.a, 'law_aaaaaaa3');
  assert.equal(lc.b[1], 'вступает 7 декабря');
  assert.equal(
    WG.answerFor('c:101:y:0', SUM, NOW).c.a,
    'd02122026_v101',
    'ссылка в приложение на карточку голосования',
  );
  assert.equal(WG.answerFor('P:y:0', SUM, NOW).i.length, 1, 'фильтр «принято»');
  assert.deepEqual(
    WG.answerFor('P:a:0', SUM, NOW).f.map((f) => f[0]),
    ['2', '1', '1'],
  );
  assert.equal(WG.answerFor('d:minfin:0:0', SUM, NOW).c.l, 'https://minfin.gov.ru/x', 'официальная https-ссылка');
  assert.equal(
    WG.answerFor('d:minfin:1:0', SUM, NOW).c.l,
    undefined,
    'http-ссылку виджет открыть не может — кнопки нет',
  );
  assert.equal(WG.answerFor('d:minfin:0:0', SUM, NOW).c.a, 'c02122026');
  assert.equal(WG.answerFor('zz:1', SUM, NOW), null);
  assert.match(JSON.parse(WG.answerData('zz:1', SUM, NOW)).x, /устарел/);
  assert.match(JSON.parse(WG.answerData('M', null, NOW)).x, /недоступны/);
  // 2) виджет укладывается в лимиты Telegram
  const html = WG.WIDGET_HTML;
  assert.ok(u8(html) <= 32768, 'HTML больше 32768 байт');
  const z = zlib.deflateSync(Buffer.from(html), { level: 9 }).length;
  assert.ok(z <= 3900, `HTML после zlib ${z} байт — близко к лимиту 4096`);
  assert.ok(
    !html.includes('\0') && !/<script[^>]+src=|fetch\(|XMLHttpRequest|<input|<select|<textarea|<iframe/.test(html),
    'в виджете запрещённое',
  );
  // 3) реальные данные: все экраны, достижимые из меню, ≤ 1024 байт и без ошибок
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kz-sum-'));
  execFileSync('node', [path.join(ROOT, 'web', 'extras.mjs'), tmp], { stdio: 'pipe' });
  const REAL = JSON.parse(fs.readFileSync(path.join(tmp, 'feed', 'summary.json'), 'utf8'));
  assert.equal(REAL.v, 1);
  assert.ok(
    REAL.pl && REAL.pl.items.length > 0 && REAL.og && REAL.og.items.length > 0,
    'в summary.json нет пленарного дня или документов органов',
  );
  const NOWR = Date.now();
  const seen = new Set();
  const queue = ['M'];
  let maxB = 0;
  while (queue.length) {
    const code = queue.shift();
    if (seen.has(code)) continue;
    seen.add(code);
    assert.ok(u8(code) <= 64, `код запроса длиннее 64 байт: ${code}`);
    const d = WG.answerData(code, REAL, NOWR);
    const sc = JSON.parse(d);
    assert.ok(!sc.x, `экран ${code}: ${sc.x}`);
    maxB = Math.max(maxB, u8(d));
    assert.ok(u8(d) <= 1024, `экран ${code}: ${u8(d)} байт`);
    for (const it of sc.i || []) if (Array.isArray(it)) queue.push(it[2]);
    for (const f of sc.f || []) queue.push(f[3]);
    if (sc.pg) for (const q of sc.pg.slice(0, 2)) if (q) queue.push(q);
    if (sc.bk) queue.push(sc.bk);
    if (sc.c && sc.c.a)
      assert.ok(u8(sc.c.a) <= 64 && /^(law_[0-9a-f]{8}|d\d{8}_v\d+|c\d{8})$/.test(sc.c.a), `startapp ${sc.c.a}`);
    if (sc.c && sc.c.l) assert.ok(/^https:\/\//.test(sc.c.l) && sc.c.l.length <= 256);
  }
  console.log(
    `widget: экранов на реальных данных ${seen.size}, максимум ${maxB} байт, HTML ${u8(html)} байт / zlib ${z}`,
  );
  // 4) /summary и «Сводка» → sendWidget с живыми данными; параметры строго по Bot API 10.4
  // Образец SUM завязан на 03.12.2026 13:00 МСК. Без подмены часов 07.12 выпадает из «7 дней»,
  // и запасная сводка перестает содержать «Закон на неделе — 07.12» (так прогон встал 08.12.2026).
  SUMMARY_JSON = SUM;
  const clock = Date.now;
  Date.now = () => NOW;
  try {
    env.WIDGET_ENABLED = '1'; // sendWidget включается флагом; по умолчанию выключен
    sent.length = 0;
    await upd(31, '/summary');
    const sw = sent.find((x) => /\/sendWidget$/.test(x.u));
    assert.ok(sw, '/summary не вызвал sendWidget');
    assert.equal(sw.b.chat_id, 31);
    assert.equal(sw.b.html, WG.WIDGET_HTML);
    assert.equal(sw.b.allow_queries, true);
    assert.ok(u8(sw.b.chat_data) <= 1024 && JSON.parse(sw.b.chat_data).h === WG.menuScreen(SUM, Date.now()).h);
    assert.deepEqual(Object.keys(sw.b).sort(), [
      'allow_queries',
      'chat_data',
      'chat_id',
      'disable_notification',
      'html',
    ]);
    assert.ok(!sent.some((x) => /sendMessage/.test(x.u)), 'при успехе sendWidget текст не шлется');
    sent.length = 0;
    await upd(32, 'Сводка');
    assert.ok(
      sent.some((x) => /\/sendWidget$/.test(x.u)),
      '«Сводка» не вызвала sendWidget',
    );
    sent.length = 0;
    await W.default.fetch(
      new Request('https://bot.example/tg', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': sec },
        body: JSON.stringify({ callback_query: { id: 'cb1', data: 'sum:menu', message: { chat: { id: 33 } } } }),
      }),
      env,
    );
    assert.ok(
      sent.some((x) => /\/sendWidget$/.test(x.u)),
      'кнопка «📋 Сводка» не вызвала sendWidget',
    );
    // 5) widget_query → answerWidgetQuery с экраном ≤ 1024 байт
    const wq = (data) =>
      W.default.fetch(
        new Request('https://bot.example/tg', {
          method: 'POST',
          headers: { 'x-telegram-bot-api-secret-token': sec },
          body: JSON.stringify({
            widget_query: {
              id: 'wq1',
              from: { id: 31, is_bot: false },
              chat: { id: 31, type: 'private' },
              message_id: 5,
              data,
            },
          }),
        }),
        env,
      );
    sent.length = 0;
    assert.equal((await wq('L:0')).status, 200);
    const an = sent.find((x) => /\/answerWidgetQuery$/.test(x.u));
    assert.equal(an.b.widget_query_id, 'wq1');
    assert.ok(u8(an.b.data) <= 1024 && JSON.parse(an.b.data).h === 'Законы вступают в силу');
    sent.length = 0;
    await wq('нет такого');
    assert.match(
      JSON.parse(sent.find((x) => /\/answerWidgetQuery$/.test(x.u)).b.data).x,
      /устарел/,
      'на неизвестный запрос нет ответа',
    );
    // 6) sendWidget отклонён (старый клиент / не личный чат) → лог без токена и текстовая сводка с теми же данными
    const errs = [];
    const ce = console.error;
    console.error = (...a) => errs.push(a.join(' '));
    failMethods.add('sendWidget');
    sent.length = 0;
    await upd(34, '/summary');
    console.error = ce;
    failMethods.delete('sendWidget');
    delete env.WIDGET_ENABLED;
    const tx = sent.find((x) => /\/sendMessage$/.test(x.u));
    assert.ok(tx, 'нет запасной текстовой сводки');
    assert.match(tx.b.text, /Закон на неделе — 07\.12/);
    assert.match(tx.b.text, /Всего: 2 · принято: 1 · отклонено: 1/);
    assert.match(tx.b.text, /Минфин — 2 документа/);
    assert.equal(tx.b.reply_markup.inline_keyboard[0][0].web_app.url, 'https://ruslan7121.github.io/kalendar-zakonov/');
    assert.ok(!/sendWidget:/.test(tx.b.text), 'в сводке осталась отладочная строка sendWidget');
    assert.ok(
      errs.some((e) => /sendWidget failed/.test(e)) && !errs.join('').includes(TOKEN),
      'ошибка sendWidget не залогирована или в логе токен',
    );
  } finally {
    Date.now = clock;
  }
  // 7) данные сайта недоступны — честное сообщение, без заглушек и без sendWidget
  SUMMARY_JSON = null;
  sent.length = 0;
  await upd(35, '/summary');
  assert.ok(!sent.some((x) => /sendWidget/.test(x.u)));
  assert.match(sent.find((x) => /sendMessage/.test(x.u)).b.text, /недоступна/);
  // 8) /setup: бот принимает widget_query
  sent.length = 0;
  await W.default.fetch(new Request(`https://bot.example/setup?key=${sec}`), env);
  assert.ok(
    sent.find((x) => /setWebhook/.test(x.u)).b.allowed_updates.includes('widget_query'),
    'webhook не принимает widget_query',
  );

  // ---- 9) короткая «Сводка» на inline-кнопках (03.12.2026): обложка без «Главного», WebApp-кнопки, один editMessageText ----
  const SV = await import(path.join(ROOT, 'bot', 'summary.mjs'));
  SUMMARY_JSON = REAL;
  const BASE = 'https://ruslan7121.github.io/kalendar-zakonov/';
  SV.setSiteJsVer('abc123def0');
  assert.equal(new URL(SV.siteUrl('?my=1')).searchParams.get('kz'), 'abc123def0');
  assert.equal(new URL(SV.siteUrl('?my=1')).searchParams.get('my'), '1');
  SV.setSiteJsVer('');
  assert.equal(SV.siteUrl('?my=1'), BASE + '?my=1');
  const NOWL = Date.UTC(2026, 11, 7, 6, 0); // 07.12.2026 09:00 МСК: сегодня 1 закон, ближайшие 7 дней — 4
  const post = (up) =>
    W.default.fetch(
      new Request('https://bot.example/tg', {
        method: 'POST',
        headers: { 'x-telegram-bot-api-secret-token': sec },
        body: JSON.stringify(up),
      }),
      env,
    );
  const tap = (chat, mid, data) =>
    post({
      callback_query: { id: 'c' + ++MID, data, message: { chat: { id: chat, type: 'private' }, message_id: mid } },
    });
  // feed/summary.json: время обновления u и ближайшее пленарное заседание np (первая дата cal не раньше сегодня)
  assert.ok(!Number.isNaN(Date.parse(REAL.u)), 'в summary.json нет времени обновления u');
  assert.ok(Array.isArray(REAL.cal) && REAL.cal.length > 0);
  if (REAL.np) assert.ok(REAL.cal.includes(REAL.np), 'np не из cal');
  // обложка на «7 декабря» с образцом данных: фиксированная дата, чтобы проверка не зависела от дня запуска
  const FX = {
    v: 1,
    u: '2026-12-03T08:39:15.540Z',
    cal: ['26.11.2026', '08.12.2026', '09.12.2026'],
    laws: [
      { id: 'a0000001', d: '07.12.2026', n: 'ФЗ № 1', t: 'Закон А', s: '', w: '', u: '' },
      { id: 'a0000002', d: '08.12.2026', n: 'ФЗ № 2', t: 'Закон Б', s: '', w: '', u: '' },
      { id: 'a0000003', d: '11.12.2026', n: 'ФЗ № 3', t: 'Закон В', s: '', w: '', u: '' },
      { id: 'a0000004', d: '11.12.2026', n: 'ФЗ № 4', t: 'Закон Г', s: '', w: '', u: '' },
    ],
    pl: {
      d: '26.11.2026',
      items: [
        { id: '1', no: '1-8', t: 'А', r: '3-е чтение', ok: 1, s: '', w: '' },
        { id: '2', no: '2-8', t: 'Б', r: '1-е чтение', ok: 0, s: '', w: '' },
        { id: '3', no: '3-8', t: 'В', r: '1-е чтение', ok: 0, s: '', w: '' },
      ],
    },
    og: {
      d: '02.12.2026',
      items: [
        { o: 'pres', on: 'Президент', k: 'Указ', n: '1', t: 'Д', s: '', w: '', u: '' },
        { o: 'pres', on: 'Президент', k: 'Указ', n: '2', t: 'Е', s: '', w: '', u: '' },
        { o: 'minfin', on: 'Минфин', k: 'Приказ', n: '3', t: 'Ж', s: '', w: '', u: '' },
      ],
    },
  };
  const NOWM = Date.UTC(2026, 11, 7, 6, 0); // 7 декабря 09:00 МСК
  const home = SV.menuView(FX, NOWM);
  assert.equal(
    home.text,
    [
      '<b>Утренняя сводка · 7 декабря</b>',
      '<i>Обновлено 3 декабря в 11:39 МСК</i>',
      '',
      '⚖️ <b>Законы вступают в силу</b>',
      'Сегодня: 1',
      'Завтра: 1',
      'В ближайшие 7 дней: 2',
      '',
      '🏛 <b>Пленарное заседание</b> (26 ноября)',
      'Всего 3 · принято 1 · отклонено 2',
      '<i>Ближайшее заседание — 7 декабря</i>'.replace('7 декабря', '8 декабря'),
      '',
      '📋 <b>Работа госорганов</b> (2 декабря)',
      '3 документа',
      '<i>Новых документов за сегодня пока нет</i>',
    ].join('\n'),
  );
  // обновлено сегодня: «Обновлено сегодня в 11:39 МСК»
  assert.match(SV.menuView(FX, Date.UTC(2026, 11, 3, 9, 0)).text, /<i>Обновлено сегодня в 11:39 МСК<\/i>/);
  // после 12:00 МСК в блоке органов — «Свежие документы за … появятся в течение дня» (будний день, документов за сегодня нет)
  assert.match(
    SV.menuView(FX, Date.UTC(2026, 11, 3, 10, 0)).text,
    /<i>Свежие документы за 3 декабря появятся в течение дня<\/i>$/,
  );
  // «Главного» и номерных кнопок нет, «За 7 дней» заменено
  for (const txt of [home.text, REAL && SV.menuView(REAL, NOWL).text]) {
    assert.ok(!/Главное/.test(txt) && !/За 7 дней/.test(txt) && /В ближайшие 7 дней: \d+/.test(txt));
  }
  assert.ok(!home.kb.flat().some((b) => /^\s*[123]\s*$/.test(b.text)), 'на обложке остались кнопки 1 2 3');
  // нет cal на будущее → строки про ближайшее заседание нет, ничего не выдумывается
  assert.ok(!/Ближайшее заседание/.test(SV.menuView({ ...FX, cal: ['26.11.2026'] }, NOWM).text));
  // кнопки обложки
  const hb = home.kb.flat();
  assert.deepEqual(
    hb.map((b) => b.text),
    [
      '⚖️ Законы вступают в силу',
      '🏛 Пленарное заседание',
      '📋 Работа госорганов',
      '⭐️ Мои интересы',
      '📱 Открыть календарь',
    ],
  );
  assert.equal(hb[0].web_app.url, BASE + '?tab=l&view=active');
  assert.equal(hb[1].callback_data, 'sum:plenary');
  assert.equal(hb[2].callback_data, 'sum:organs');
  assert.equal(hb[3].callback_data, 'sum:my', 'кнопка «⭐️ Мои интересы» не sum:my');
  assert.equal(hb[4].web_app.url, BASE);
  // экран «Пленарное заседание»: 3 WebApp-кнопки в столбец + «← Назад»
  const pv = SV.viewFor('sum:plenary', FX, NOWM);
  assert.match(pv.text, /Всего 3 · принято 1 · отклонено 2\n<i>Ближайшее заседание — 8 декабря<\/i>/);
  assert.deepEqual(
    pv.kb.map((r) => r.length),
    [1, 1, 1, 1],
  );
  assert.deepEqual(
    pv.kb.flat().map((b) => [b.text, b.web_app && b.web_app.url, b.callback_data]),
    [
      ['📄 Все · 3', BASE + '?d=26.11.2026&filter=all', undefined],
      ['✅ Принято · 1', BASE + '?d=26.11.2026&filter=passed', undefined],
      ['❌ Отклонено · 2', BASE + '?d=26.11.2026&filter=rejected', undefined],
      ['← Назад', undefined, 'sum:home'],
    ],
  );
  // экран «Работа госорганов»: кнопка на орган со счётчиком, ключи органов — те, что понимает сайт (ORGG в src/ui/filters.tsx)
  const ov = SV.viewFor('sum:organs', FX, NOWM);
  assert.deepEqual(
    ov.kb.flat().map((b) => [b.text, b.web_app && b.web_app.url, b.callback_data]),
    [
      ['🦅 Президент · 2', BASE + '?tab=c&d=02.12.2026&org=pres', undefined],
      ['💰 Минфин · 1', BASE + '?tab=c&d=02.12.2026&org=minfin', undefined],
      ['← Назад', undefined, 'sum:home'],
    ],
  );
  assert.deepEqual(
    [
      ['pres'],
      ['gov'],
      ['sf'],
      ['cbr'],
      ['minjust'],
      ['minfin'],
      ['digital'],
      ['mintsifry'],
      ['minzdrav'],
      ['mvd'],
      ['mintrans'],
      ['mintrud'],
      ['economy'],
      ['mnr'],
      ['minobrnauki'],
      ['minpros'],
      ['minstroy'],
      ['minenergo'],
      ['minselhoz'],
      ['promtorg'],
      ['unknown', 'Новый орган'],
    ].map(([o, on]) => [o, SV.orgEmoji(o, on)]),
    [
      ['pres', '🦅'],
      ['gov', '🏢'],
      ['sf', '🏛'],
      ['cbr', '🏦'],
      ['minjust', '⚖️'],
      ['minfin', '💰'],
      ['digital', '💻'],
      ['mintsifry', '💻'],
      ['minzdrav', '🩺'],
      ['mvd', '🛡'],
      ['mintrans', '🚆'],
      ['mintrud', '👷'],
      ['economy', '📊'],
      ['mnr', '🌿'],
      ['minobrnauki', '🎓'],
      ['minpros', '📚'],
      ['minstroy', '🏗'],
      ['minenergo', '⚡️'],
      ['minselhoz', '🌾'],
      ['promtorg', '🏭'],
      ['unknown', '📄'],
    ],
  );
  assert.equal(SV.orgEmoji('x', 'Президент'), '🦅');
  const orgsSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'orgs.tsx'), 'utf8');
  const realOv = SV.viewFor('sum:organs', REAL, NOWL);
  const orgKeys = new Set(REAL.og.items.map((x) => x.o));
  assert.equal(realOv.kb.length, orgKeys.size + 1, 'не по кнопке на орган');
  for (const k of orgKeys) assert.ok(orgsSrc.includes(`'${k}'`), `сайт не знает орган ${k}`);
  for (const b of realOv.kb.flat().slice(0, -1)) {
    const m = b.text.match(/^(\S+) (.+) · (\d+)$/);
    assert.ok(m, `кнопка органа без эмодзи: «${b.text}»`);
    const key = new URL(b.web_app.url).searchParams.get('org');
    assert.equal(m[1], SV.orgEmoji(key, m[2]), `эмодзи органа ${key}`);
  }
  // реальные данные: лимиты Telegram и корректные кнопки на всех трёх экранах
  // ---- «⭐️ Мои интересы» (03.12.2026): пустое состояние, период День/Неделя/Месяц, WebApp-кнопки 1, 2, … ----
  {
    assert.equal(
      new URL(
        SV.setQuery({ w: ['Пенсионеры'] }, Date.parse('2027-01-01T00:01:00+03:00')),
        SV.SITE_URL,
      ).searchParams.get('ym'),
      '2027-01',
      'боевой период должен переходить в новый месяц',
    );
    SV.setTestMonth(null); // основные проверки — по текущему месяцу; тестовый ноябрь (временный) проверяется ниже
    const empty = SV.viewFor('sum:my', FX, NOWM, { sets: [] });
    assert.equal(
      empty.text,
      '⭐️ <b>Мои интересы</b>\n\nУ вас пока нет сохранённых интересов. Выберите темы в приложении — они появятся здесь.',
    );
    assert.deepEqual(
      empty.kb.flat().map((b) => [b.text, b.web_app && b.web_app.url, b.callback_data]),
      [
        ['⚙️ Настроить в приложении', BASE + '?my=1', undefined],
        ['🔄 Обновить', undefined, 'sum:my'],
        ['← Назад', undefined, 'sum:home'],
      ],
    );
    // образец mp: 7.12.2026 — понедельник (NOWM 09:00 МСК); неделя 07–13.12, день — 07.12, месяц — декабрь
    const FM = {
      ...FX,
      mp: [
        [
          '07.12.2026',
          1,
          ['Семьи с детьми'],
          ['Пособия и выплаты'],
          ['Новые права'],
          'Пособия <семьям> & выплаты',
          '1-8',
        ],
        ['03.12.2026', 0, ['Семьи с детьми', 'Пенсионеры'], ['Пособия и выплаты'], ['Новые права']],
        ['02.12.2026', 1, ['Семьи с детьми'], ['Налоги'], ['Новые права']],
        ['26.11.2026', 0, ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Ноябрьский законопроект', '2-8'],
        ['01.12.2026', 1, ['Пенсионеры'], ['Пособия и выплаты'], ['Новая выплата или льгота']],
      ],
      // ml: [дата вступления в силу, w, t, c, название]
      ml: [
        ['12.11.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Ноябрьский закон'],
        ['12.11.2026', ['Пенсионеры'], ['Налоги'], ['Новые права'], 'Ноябрьский закон для пенсионеров'],
        ['07.12.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Закон вчерашнего дня'],
        ['08.12.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Выплата <семьям> & детям'],
        ['09.12.2026', ['Семьи с детьми', 'Пенсионеры'], ['Пособия и выплаты'], ['Новые права'], 'Пособие на детей'],
        ['09.12.2026', ['Пенсионеры'], ['Пособия и выплаты'], ['Новые права'], 'Только пенсионерам'],
        ['20.12.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Декабрьский закон'],
      ],
    };
    const SETS = [
      { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: ['Новые права'], on: true },
      { w: ['Пенсионеры'], t: [], c: [], on: false },
      { w: [], t: ['Оружие'], c: [], on: false },
    ];
    const NOWW = Date.UTC(2026, 11, 10, 6, 0); // четверг 10.12: неделя 07–10.12
    const txt = (code, now) => SV.viewFor(code, FM, now, { sets: SETS }).text;
    assert.equal(
      txt('sum:my', NOWM),
      [
        '⭐️ <b>Мои интересы</b>',
        '',
        '1. <b>2</b> · Семьи с детьми + Пособия и выплаты + Новые права',
        '2. <b>2</b> · Пенсионеры',
        '3. <b>0</b> · Оружие',
        '',
        'Всего <b>4</b> за декабрь',
      ].join('\n'),
    );
    assert.match(
      txt('sum:my:d', NOWM),
      /⭐️ <b>Мои интересы<\/b>\n\n1\. <b>1<\/b> · Семьи с детьми[\s\S]*2\. <b>0<\/b> · Пенсионеры[\s\S]*Всего <b>1<\/b> за сегодня/,
    );
    assert.match(
      txt('sum:my:w', NOWW),
      /⭐️ <b>Мои интересы<\/b>\n\n1\. <b>1<\/b> · Семьи с детьми[\s\S]*2\. <b>0<\/b> · Пенсионеры[\s\S]*Всего <b>1<\/b> за эту неделю/,
    );
    assert.match(txt('sum:my:m', NOWW), /1\. <b>2<\/b> · Семьи с детьми[\s\S]*Всего <b>\d+<\/b> за декабрь/);
    const mv = SV.viewFor('sum:my:w', FM, NOWM, { sets: SETS, period: 'm' });
    assert.deepEqual(
      mv.kb.map((r) => r.map((b) => b.text)),
      [['Эта неделя · Законопроекты ▾'], ['1', '2', '3'], ['Увед. вкл', 'Настроить', '← Назад']],
    );
    assert.equal(mv.kb[0][0].callback_data, 'sum:my:f');
    const fv = SV.viewFor('sum:my:f', FM, NOWM, { sets: SETS, period: 'w' });
    assert.match(fv.text, /Что показать[\s\S]*Сейчас: законопроекты за эту неделю/);
    assert.deepEqual(
      fv.kb.map((r) => r.map((b) => b.text)),
      [['✓ Законопроекты', 'Законы'], ['День', '✓ Неделя', 'Декабрь'], ['← Готово']],
    );
    assert.deepEqual(
      fv.kb[0].map((b) => b.callback_data),
      ['sum:my:kb', 'sum:my:kl'],
    );
    assert.deepEqual(
      fv.kb[1].map((b) => b.callback_data),
      ['sum:my:d', 'sum:my:w', 'sum:my:m'],
    );
    assert.equal(fv.kb[2][0].callback_data, 'sum:my');
    const u1 = new URL(mv.kb[1][0].web_app.url);
    assert.equal(u1.origin + u1.pathname, BASE);
    assert.deepEqual(
      [u1.searchParams.get('tab'), u1.searchParams.get('ym'), u1.searchParams.get('per'), u1.searchParams.has('dd')],
      ['i', '2026-12', 'w', false],
    );
    assert.deepEqual(u1.searchParams.getAll('fw'), ['Семьи с детьми']);
    assert.deepEqual(u1.searchParams.getAll('ft'), ['Пособия и выплаты']);
    assert.deepEqual(u1.searchParams.getAll('fc'), ['Новые права']);
    const ud = new URL(SV.viewFor('sum:my:d', FM, NOWM, { sets: SETS }).kb[1][1].web_app.url);
    assert.deepEqual(
      [ud.searchParams.get('per'), ud.searchParams.get('dd'), ud.searchParams.getAll('fw')],
      ['d', '07.12.2026', ['Пенсионеры']],
    );
    assert.equal(mv.kb[2][0].callback_data, 'sum:my:ntf');
    assert.equal(mv.kb[2][1].web_app.url, BASE + '?my=1');
    assert.equal(SV.viewFor('sum:my', FM, NOWM, { sets: SETS, notify: 0 }).kb[2][0].text, 'Увед. выкл');
    // кнопка на обложке: уникальные законопроекты по всем наборам за период; нет наборов — без числа
    const mb = (ctx, now = NOWM) =>
      SV.menuView(FM, now, ctx)
        .kb.flat()
        .find((b) => b.callback_data === 'sum:my').text;
    assert.equal(mb({ sets: [] }), '⭐️ Мои интересы');
    assert.equal(mb(undefined), '⭐️ Мои интересы');
    assert.equal(mb({ sets: SETS }), '⭐️ Мои интересы (3 за месяц)'); // уникальные: 07.12, 03.12 (набор 1) + 03.12, 01.12 (набор 2)
    assert.equal(mb({ sets: SETS, period: 'd' }), '⭐️ Мои интересы (1 за день)');
    assert.equal(mb({ sets: SETS, period: 'w' }, NOWW), '⭐️ Мои интересы (1 за неделю)');
    assert.equal(mb({ sets: SETS, period: 'x' }), '⭐️ Мои интересы (3 за месяц)', 'неизвестный период → месяц');
    assert.ok(Array.isArray(REAL.mp) && REAL.mp.length > 0, 'в summary.json нет индекса mp');
    assert.ok(Array.isArray(REAL.ml) && REAL.ml.length > 0, 'в summary.json нет индекса законов ml');
    for (const x of REAL.ml) {
      assert.ok(
        /^\d\d\.\d\d\.\d{4}$/.test(x[0]) && [x[1], x[2], x[3]].every(Array.isArray),
        'ml: дата и три группы меток',
      );
      assert.ok(typeof x[4] === 'string' && x[4].length > 0, 'ml: короткое название');
    }
    for (const x of REAL.mp) {
      assert.ok(/^\d\d\.\d\d\.\d{4}$/.test(x[0]) && (x[1] === 0 || x[1] === 1), 'mp: дата/итог');
      assert.ok([x[2], x[3], x[4]].every(Array.isArray), 'mp: три группы меток');
    }
    const many = Array.from({ length: 7 }, (_, i) => ({
      w: [],
      t: [['Налоги', 'Оружие', 'Бюджет', 'Выборы', 'Миграция', 'Образование', 'Транспорт и ПДД'][i]],
      c: [],
    }));
    assert.deepEqual(
      SV.viewFor('sum:my', REAL, NOWL, { sets: many }).kb.map((r) => r.length),
      [1, 3, 3, 1, 3],
    );
    const RN = Date.UTC(+REAL.mp[0][0].slice(6), +REAL.mp[0][0].slice(3, 5) - 1, +REAL.mp[0][0].slice(0, 2), 9);
    const tagR = REAL.mp.find((x) => x[3].length)[3][0];
    const mk = REAL.mp[0][0].slice(3);
    // Сводка может содержать один законопроект в нескольких днях месяца.
    // Счётчик интересов показывает уникальные законопроекты, а не строки mp.
    const matchingRows = REAL.mp.filter((x) => x[0].slice(3) === mk && x[3].includes(tagR));
    const distinctBills = new Set(matchingRows.map((x, i) => x[6] || `row:${i}`));
    assert.equal(SV.setCount(REAL, { w: [], t: [tagR], c: [] }, RN, 'm'), distinctBills.size);
    for (const s of [...SETS, ...many])
      for (const b of SV.viewFor('sum:my', REAL, NOWL, { sets: [s] }).kb.flat()) assert.ok(u8(b.text) <= 64);
    // законы: день — сегодня, неделя — сегодня и ближайшие 6 дней, месяц — месяц по дате вступления в силу; нет ml — null
    assert.deepEqual(
      ['d', 'w', 'm'].map((p) => SV.lawCount(FM, SETS[0], NOWM, p)),
      [1, 3, 4],
    );
    assert.equal(SV.lawCount({ mp: [] }, SETS[0], NOWM, 'm'), null);
    assert.match(
      SV.viewFor('sum:my:kl', FM, NOWM, { sets: SETS, period: 'w' }).text,
      /⭐️ <b>Мои интересы<\/b>[\s\S]*<b>3<\/b> · Семьи с детьми[\s\S]*Пенсионеры[\s\S]*за эту неделю/,
    );
    // Явная подмена месяца для проверки исторической выборки.
    SV.setTestMonth('2026-11');
    const nov = SV.viewFor('sum:my:m', FM, NOWM, { sets: SETS });
    assert.match(
      nov.text,
      /⭐️ <b>Мои интересы<\/b>\n\n1\. <b>1<\/b> · Семьи с детьми[\s\S]*2\. <b>0<\/b> · Пенсионеры\n3\. <b>0<\/b> · Оружие\n\nВсего <b>1<\/b> за ноябрь$/,
    );
    assert.equal(nov.kb[0][0].text, 'Ноябрь · Законопроекты ▾');
    assert.equal(new URL(nov.kb[1][0].web_app.url).searchParams.get('ym'), '2026-11');
    assert.equal(SV.lawCount(FM, SETS[0], NOWM, 'm'), 1, 'тестовый ноябрь для законов');
    assert.match(SV.viewFor('sum:my:kl', FM, NOWM, { sets: SETS, period: 'm' }).text, /Всего <b>\d+<\/b> за ноябрь/);
    assert.equal(mb({ sets: SETS }), '⭐️ Мои интересы (1 за месяц)');
    assert.equal(
      new URL(SV.viewFor('sum:my:w', FM, NOWM, { sets: SETS }).kb[1][0].web_app.url).searchParams.get('ym'),
      '2026-12',
      'неделя не должна уходить в ноябрь',
    );

    // сортировка наборов по убыванию числа; при равенстве — исходный порядок; кнопки 1–N в том же порядке, ряды по 3
    {
      const hit = (n, w, t = [], c = []) => Array.from({ length: n }, () => ['15.11.2026', 1, w, t, c]);
      const USER_SETS = [
        { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [] },
        { w: ['Военнослужащие и участники СВО'], t: [], c: [] },
        { w: ['Студенты и молодежь'], t: [], c: [] },
        { w: ['Семьи с детьми', 'Пассажиры'], t: ['Здравоохранение'], c: [] },
        { w: ['Семьи с детьми'], t: ['Жилье и ЖКХ'], c: ['Новая выплата или льгота'] },
      ];
      const SM = {
        v: 1,
        laws: [],
        mp: [
          ...hit(17, ['Семьи с детьми'], ['Пособия и выплаты']),
          ...hit(20, ['Военнослужащие и участники СВО']),
          ...hit(14, ['Студенты и молодежь']),
          ...hit(1, ['Семьи с детьми', 'Пассажиры'], ['Здравоохранение']),
          ...hit(3, ['Семьи с детьми'], ['Жилье и ЖКХ'], ['Новая выплата или льгота']),
        ],
      };
      const ranked = SV.rankSets(SM, USER_SETS, NOWM, 'm', 'b');
      assert.deepEqual(
        ranked.map((r) => [r.n, r.i]),
        [
          [20, 1],
          [17, 0],
          [14, 2],
          [3, 4],
          [1, 3],
        ],
      );
      const uv = SV.viewFor('sum:my:m', SM, NOWM, { sets: USER_SETS });
      assert.equal(
        uv.text,
        [
          '⭐️ <b>Мои интересы</b>',
          '',
          '1. <b>20</b> · Военнослужащие и участники СВО',
          '2. <b>17</b> · Семьи с детьми + Пособия и выплаты',
          '3. <b>14</b> · Студенты и молодежь',
          '4. <b>3</b> · Семьи с детьми + Жилье и ЖКХ + Новая выплата или льгота',
          '5. <b>1</b> · Семьи с детьми, Пассажиры + Здравоохранение',
          '',
          'Всего <b>55</b> за ноябрь',
        ].join('\n'),
      );
      assert.deepEqual(
        uv.kb.map((r) => r.map((b) => b.text)),
        [['Ноябрь · Законопроекты ▾'], ['1', '2', '3'], ['4', '5'], ['Увед. вкл', 'Настроить', '← Назад']],
      );
      assert.deepEqual(
        [...uv.kb[1], ...uv.kb[2]].map((b) => b.web_app && new URL(b.web_app.url).searchParams.getAll('fw')[0]),
        ['Военнослужащие и участники СВО', 'Семьи с детьми', 'Студенты и молодежь', 'Семьи с детьми', 'Семьи с детьми'],
      );
      assert.deepEqual(new URL(uv.kb[2][0].web_app.url).searchParams.getAll('ft'), ['Жилье и ЖКХ']);
      // равные числа: исходный порядок (Пенсионеры и первый набор оба по 0 в этом срезе не подходят — SETS за месяц: 2 и 2)
      const ties = SV.rankSets(FM, SETS, NOWM, 'm', 'b');
      assert.deepEqual(
        ties.map((r) => [r.n, r.i, SV.setLabel(r.s)]),
        [
          [1, 0, 'Семьи с детьми + Пособия и выплаты + Новые права'],
          [0, 1, 'Пенсионеры'],
          [0, 2, 'Оружие'],
        ],
      );
      // 04.12.2026: законопроект с голосованиями в разные дни периода — одна карточка сайта; в mp своя запись на каждый день, считаются уникальные номера
      const MULTI = {
        v: 1,
        mp: [
          ['10.11.2026', 0, ['Студенты и молодежь'], [], [], 'Закон А, 1-е чтение', '1-8'],
          ['24.11.2026', 1, ['Студенты и молодежь'], [], [], 'Закон А, 3-е чтение', '1-8'],
          ['12.11.2026', 1, ['Студенты и молодежь'], [], [], 'Закон Б', '2-8'],
          ['02.12.2026', 1, ['Студенты и молодежь'], [], [], 'Закон А, после праздников', '1-8'],
        ],
      };
      const STU = { w: ['Студенты и молодежь'], t: [], c: [] };
      assert.equal(SV.setCount(MULTI, STU, NOWM, 'm'), 2, 'ноябрь: А (дважды) и Б — два законопроекта');
      assert.equal(SV.totalCount(MULTI, [STU], NOWM, 'm'), 2);
      assert.equal(
        SV.uniqBills(MULTI.mp.filter((x) => x[0].endsWith('.11.2026')))[0][5],
        'Закон А, 3-е чтение',
        'берётся последнее голосование периода',
      );
      // период ссылки на законы — те же даты, что считает бот (lawInPeriod)
      assert.deepEqual(SV.lawRange('m', NOWM), { from: '01.11.2026', to: '30.11.2026' });
      assert.deepEqual(SV.lawRange('d', NOWM), { from: '07.12.2026', to: '07.12.2026' });
      assert.deepEqual(SV.lawRange('w', NOWM), { from: '07.12.2026', to: '13.12.2026' });
      assert.equal(
        SV.lawQuery(STU, { from: '01.11.2026', to: '30.11.2026' }),
        '?tab=l&lf=01.11.2026&lt=30.11.2026&w=' + encodeURIComponent('Студенты и молодежь').replace(/%20/g, '+'),
        'законы: метки w/t/c, а не fw/ft/fc (их читает только «Пленарные заседания»)',
      );
      const TIE_SETS = [
        { w: ['Студенты и молодежь'], t: [], c: [] },
        { w: ['Пенсионеры'], t: [], c: [] },
      ];
      const TM = {
        v: 1,
        laws: [],
        mp: [...hit(5, ['Студенты и молодежь']), ...hit(5, ['Пенсионеры'])],
      };
      assert.deepEqual(
        SV.rankSets(TM, TIE_SETS, NOWM, 'm', 'b').map((r) => [r.n, r.i]),
        [
          [5, 0],
          [5, 1],
        ],
        'при равном числе сохраняется исходный порядок',
      );
    }

    SV.setTestMonth(null);
    // утреннее уведомление: только включённые наборы, только то, что есть в mp (дата + метки, без названий законопроектов)
    // два блока: «🏛 Законопроекты» (голосования за вчера, mp) и «⚖️ Законы» (вступают в силу сегодня и завтра, ml); названия экранируются
    const dayV = SV.myNotifyView(FM, { sets: SETS }, { day: '07.12.2026' });
    assert.equal(dayV.hits, 3);
    assert.deepEqual([dayV.bills, dayV.laws], [1, 2]);
    assert.equal(
      dayV.text,
      [
        '🔔 <b>Новое по вашим интересам</b>',
        'за 07.12.2026',
        '',
        '🏛 <b>Законопроекты</b> — рассмотрены в Думе: 1',
        '1. Семьи с детьми + Пособия и выплаты + Новые права (1)',
        '   ✅ Пособия &lt;семьям&gt; &amp; выплаты',
        '',
        '⚖️ <b>Законы</b> — вступают в силу: 2',
        'вступают в силу сегодня и завтра (08.12, 09.12)',
        '1. Семьи с детьми + Пособия и выплаты + Новые права (2)',
        '   08.12 · Выплата &lt;семьям&gt; &amp; детям',
        '   09.12 · Пособие на детей',
      ].join('\n'),
    );
    assert.equal(dayV.kb.length, 3);
    assert.equal(dayV.kb[0][0].text, SV.fitBtn('🏛 1 · Семьи с детьми + Пособия и выплаты + Новые права (1)'));
    assert.equal(dayV.kb[1][0].text, SV.fitBtn('⚖️ 1 · Семьи с детьми + Пособия и выплаты + Новые права (2)'));
    assert.ok(dayV.kb.flat().every((b) => Buffer.byteLength(b.text, 'utf8') <= 64));
    const udn = new URL(dayV.kb[0][0].web_app.url);
    assert.deepEqual(
      [
        udn.searchParams.get('tab'),
        udn.searchParams.get('ym'),
        udn.searchParams.get('per'),
        udn.searchParams.get('dd'),
      ],
      ['i', '2026-12', 'd', '07.12.2026'],
    );
    const uln = new URL(dayV.kb[1][0].web_app.url);
    // законы: метки w/t/c (так их читают «Фильтры» сайта), период lf–lt = дни, которые берёт уведомление (сегодня и завтра после scope.day)
    assert.equal(uln.searchParams.get('tab'), 'l', 'ссылка законов — вкладка «Вступают в силу»');
    assert.deepEqual([uln.searchParams.get('lf'), uln.searchParams.get('lt')], ['08.12.2026', '09.12.2026']);
    assert.deepEqual(uln.searchParams.getAll('w'), ['Семьи с детьми']);
    assert.deepEqual(uln.searchParams.getAll('t'), ['Пособия и выплаты']);
    assert.deepEqual(uln.searchParams.getAll('c'), ['Новые права']);
    assert.deepEqual(
      dayV.kb[2].map((b) => [b.text, b.callback_data]),
      [
        ['⭐️ Мои интересы', 'sum:my'],
        ['🔕 Отключить уведомления', 'sum:my:ntf'],
      ],
    );
    // только законы (в день голосований нет, но завтра вступает закон) и только законопроекты (нет ml) — блоки не выдумываются
    const lawsOnly = SV.myNotifyView(FM, { sets: SETS }, { day: '06.12.2026' });
    assert.deepEqual([lawsOnly.bills, lawsOnly.laws], [0, 2]);
    assert.ok(!lawsOnly.text.includes('Законопроекты') && lawsOnly.text.includes('⚖️ <b>Законы</b>'));
    const billsOnly = SV.myNotifyView({ ...FM, ml: undefined }, { sets: SETS }, { day: '07.12.2026' });
    assert.deepEqual([billsOnly.bills, billsOnly.laws], [1, 0]);
    assert.ok(!billsOnly.text.includes('Законы') && billsOnly.kb.length === 2);
    const noneV = SV.myNotifyView(FM, { sets: SETS }, { day: '10.12.2026' });
    assert.equal(noneV.hits, 0);
    assert.equal(noneV.text, '');
    // тест за месяц: законы с датой вступления в ноябре (включённый набор) и законопроекты ноября
    const monV = SV.myNotifyView(FM, { sets: SETS }, { ym: '2026-11' });
    assert.deepEqual([monV.bills, monV.laws], [1, 1], 'за ноябрь учитывается только включённый набор');
    assert.match(monV.text, /^🔔 <b>Новое по вашим интересам<\/b>\nза ноябрь 2026\n\n🏛 /);
    assert.match(monV.text, / {3}❌ Ноябрьский законопроект\n/);
    assert.match(
      monV.text,
      /дата вступления — ноябрь 2026\n1\. Семьи с детьми \+ Пособия и выплаты \+ Новые права \(1\)\n {3}12\.11 · Ноябрьский закон$/,
    );
    assert.equal(new URL(monV.kb[0][0].web_app.url).searchParams.get('ym'), '2026-11');
    assert.equal(new URL(monV.kb[0][0].web_app.url).searchParams.get('per'), 'm');
    assert.ok(!new URL(monV.kb[0][0].web_app.url).searchParams.has('dd'));
    assert.equal(new URL(monV.kb[1][0].web_app.url).searchParams.get('tab'), 'l');
    // длинный список: показывается не больше 4 названий и «… и ещё N»
    const manyMl = Array.from({ length: 6 }, (_, i) => [`${10 + i}.11.2026`, ['Оружие'], [], [], `Закон ${i}`]);
    const lim = SV.myNotifyView(
      { mp: [], ml: manyMl },
      { sets: [{ w: ['Оружие'], t: [], c: [], on: true }] },
      { ym: '2026-11' },
    );
    assert.equal(lim.laws, 6);
    assert.equal((lim.text.match(/ · Закон /g) || []).length, 4);
    assert.match(lim.text, /… и ещё 2/);
    // выключенные наборы (on: false) в уведомление не входят; пустой mp — 0
    assert.equal(SV.myNotifyView({ mp: [] }, { sets: SETS }, { ym: '2026-12' }).hits, 0);
    assert.equal(SV.yesterdayDot(Date.UTC(2026, 11, 3, 5, 30)), '02.12.2026');
    const long = SV.fitBtn(
      '1 · ' + 'Очень длинное название набора, которое не должно превысить лимит кнопки Telegram ' + 'ещё текст',
      64,
    );
    assert.ok(Buffer.byteLength(long, 'utf8') <= 64 && long.endsWith('…'));
  }
  for (const code of ['sum:home', 'sum:plenary', 'sum:organs']) {
    const v = SV.viewFor(code, REAL, NOWL);
    assert.ok(v && v.text.length <= 4096, `${code}: нет экрана или длинный текст`);
    assert.ok(!/⚙️|sendWidget|Главное/.test(v.text));
    for (const b of v.kb.flat()) {
      assert.ok(
        b.callback_data === undefined ? b.web_app && b.web_app.url.startsWith(BASE) : u8(b.callback_data) <= 64,
      );
      assert.ok(u8(b.text) <= 64, `текст кнопки «${b.text}» длинный`);
    }
  }
  // старые кнопки прежних сообщений — на обложку, мусор — null
  for (const old of ['s:m', 's:l:0', 's:p:a:0', 's:gc:pres:0:0'])
    assert.equal(SV.viewFor(old, FX, NOWM).text, home.text);
  assert.equal(SV.viewFor('x:1', FX, NOWM), null);
  // fitMsg режет только целое сообщение по границе предложения, не на 200–300 символах
  const huge = Array.from({ length: 400 }, (_, i) => `Это предложение номер ${i}.`).join(' ');
  const fitted = SV.fitMsg(huge);
  assert.ok((fitted.length <= 3801 && fitted.endsWith('.')) || fitted.endsWith('…'), 'обрезка не по границе');
  assert.ok(fitted.length >= 2000, 'аварийная обрезка слишком ранняя');

  // /summary: одно сообщение, тихо; нажатия кнопок правят его же (editMessageText), без новых пузырей
  const CH = 4100;
  sent.length = 0;
  await upd(CH, '/summary');
  const sm = sent.find((x) => /sendMessage$/.test(x.u));
  assert.equal(sm.b.disable_notification, true, '/summary без disable_notification');
  assert.equal(sm.b.parse_mode, 'HTML');
  assert.deepEqual(sm.b.link_preview_options, { is_disabled: true });
  assert.ok(!sent.some((x) => /sendWidget/.test(x.u)), 'sendWidget вызван при выключенном флаге');
  assert.ok(!/Главное/.test(sm.b.text) && /В ближайшие 7 дней: \d+/.test(sm.b.text));
  assert.equal(sm.b.reply_markup.inline_keyboard[0][0].web_app.url, BASE + '?tab=l&view=active');
  const smId = MID; // id сообщения сводки из заглушки
  sent.length = 0;
  const seq = ['sum:plenary', 'sum:home', 'sum:organs', 'sum:home', 's:p:y:1', 's:g:0', 's:m'];
  for (const d of seq) await tap(CH, smId, d);
  const eds = sent.filter((x) => /editMessageText$/.test(x.u));
  assert.equal(eds.length, 7, 'не каждый переход — editMessageText');
  assert.ok(!sent.some((x) => /sendMessage$/.test(x.u)), 'навигация породила новое сообщение');
  assert.ok(
    eds.every((x) => x.b.message_id === smId && x.b.parse_mode === 'HTML' && x.b.link_preview_options.is_disabled),
  );
  assert.match(eds[0].b.text, /Всего \d+ · принято \d+ · отклонено \d+/);
  assert.deepEqual(
    eds[0].b.reply_markup.inline_keyboard.flat().map((b) => b.text.split(' · ')[0]),
    ['📄 Все', '✅ Принято', '❌ Отклонено', '← Назад'],
  );
  assert.equal(eds[1].b.text, eds[3].b.text, 'sum:home возвращает обложку');
  assert.match(eds[2].b.text, /Работа госорганов/);
  assert.equal(eds[4].b.text, eds[1].b.text, 'старая кнопка s:p:y:1 не вернула обложку');
  assert.equal(eds[5].b.text, eds[1].b.text);
  assert.equal(eds[6].b.text, eds[1].b.text);
  const acs = sent.filter((x) => /answerCallbackQuery$/.test(x.u));
  assert.equal(acs.length, 7);
  assert.ok(
    acs.every((x) => Object.keys(x.b).join() === 'callback_query_id'),
    'answerCallbackQuery с текстом/алертом',
  );
  // повторный «Сводка» стирает старую сводку и сообщение пользователя, остаётся один ответ
  sent.length = 0;
  await upd(CH, 'Сводка');
  const gone = sent.filter((x) => /deleteMessages$/.test(x.u)).flatMap((x) => x.b.message_ids || []);
  const goneOne = sent.filter((x) => /\/deleteMessage$/.test(x.u)).map((x) => x.b.message_id);
  assert.ok(gone.includes(smId) || goneOne.includes(smId), 'старая сводка не удалена');
  assert.equal(sent.filter((x) => /sendMessage$/.test(x.u)).length, 1);
  // «⭐️ Мои интересы» через воркер: без наборов — пустое состояние; POST /sub с sets (подписанная initData) → D1 my_sets → экран со списком и кнопками
  const tagM = REAL.mp.find((x) => x[3].length)[3][0];
  const cbq = (data, from = CH) => ({
    callback_query: {
      id: 'c' + ++MID,
      data,
      from: { id: from },
      message: { chat: { id: from, type: 'private' }, message_id: smId },
    },
  });
  const lastEdit = () => sent.filter((x) => /editMessageText$/.test(x.u)).pop();
  const subReq2 = async (body, origin) =>
    W.default.fetch(
      new Request('https://bot.example/sub', {
        method: 'POST',
        headers: origin ? { origin } : {},
        body: JSON.stringify(body),
      }),
      env,
    );
  // CORS: OPTIONS /sub отвечает 204 с разрешением для сайта; POST — те же заголовки, в том числе при отказе (403)
  const opt = await W.default.fetch(new Request('https://bot.example/sub', { method: 'OPTIONS' }), env);
  assert.equal(opt.status, 204);
  assert.equal(opt.headers.get('access-control-allow-origin'), 'https://ruslan7121.github.io');
  assert.match(opt.headers.get('access-control-allow-methods'), /POST/);
  const bad = await subReq2({ initData: 'x', sets: [] });
  assert.equal(bad.status, 403);
  assert.equal(bad.headers.get('access-control-allow-origin'), 'https://ruslan7121.github.io');
  // причины отказа различаются и пишутся в meta (видно владельцу в /stats): без initData — 400, чужая подпись — 403, просроченная — 403
  const why = async (body) => {
    const r = await subReq2(body);
    return [
      r.status,
      await r.text(),
      sq.prepare("SELECT v FROM meta WHERE k = 'last_sub'").get().v.replace(/^\S+ /, ''),
    ];
  };
  assert.deepEqual(await why({ sets: [] }), [400, 'noinit', 'reject noinit len=0']);
  assert.deepEqual((await why({ initData: 'user=%7B%22id%22%3A1%7D&hash=ab', sets: [] })).slice(0, 2), [
    403,
    'badhash',
  ]);
  assert.deepEqual((await why({ initData: await init(CH, 1000), sets: [] })).slice(0, 2), [403, 'expired']);
  assert.deepEqual(
    (await why({ initData: await init(CH, undefined, '1:OTHER'), sets: [] })).slice(0, 2),
    [403, 'badhash'],
    'подпись чужим токеном',
  );
  assert.equal((await why({ initData: await init(CH), sets: [] }))[2], 'ok sets=0');
  // /stats — только счётчики, без служебных строк (итог /sub остаётся в meta)
  sent.length = 0;
  await upd(+OWNER, '/stats');
  const stMsg = sent.find((x) => /sendMessage$/.test(x.u)).b.text;
  assert.match(stMsg, /Всего пользователей/);
  assert.doesNotMatch(stMsg, /Последн|sendWidget|\/sub/);
  sent.length = 0;
  await post(cbq('sum:my'));
  let myE = lastEdit();
  assert.match(myE.b.text, /У вас пока нет сохранённых интересов/);
  assert.equal(myE.b.reply_markup.inline_keyboard[0][0].web_app.url, BASE + '?my=1');
  assert.equal(myE.b.reply_markup.inline_keyboard[1][0].callback_data, 'sum:my', 'нет «🔄 Обновить»');
  // обложка без наборов: кнопка без числа
  sent.length = 0;
  await post(cbq('sum:home'));
  assert.ok(
    lastEdit()
      .b.reply_markup.inline_keyboard.flat()
      .some((b) => b.text === '⭐️ Мои интересы'),
  );
  // наборы приходят из приложения (SQL — числовой chat_id, а не строка)
  const subR = await subReq2(
    {
      initData: await init(CH),
      w: [],
      t: [],
      sets: [
        { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: ['Новые права'], on: true },
        { w: [], t: [tagM], c: [], on: false },
        { w: [], t: [], c: [], on: true },
        { w: [1, '<b>'.repeat(30)], t: 'x', on: 1 },
      ],
      prefs: { vote: true },
    },
    'https://ruslan7121.github.io',
  );
  assert.deepEqual(await subR.json(), { ok: true, on: false, sets: 2 }, '/sub не сохранил наборы');
  assert.equal(
    sq.prepare('SELECT COUNT(*) AS n FROM subs WHERE chat_id = ?').get(CH).n,
    0,
    'наборы включили уведомления',
  );
  const row = sq.prepare('SELECT typeof(chat_id) AS ty, period, notify, sets FROM my_sets WHERE chat_id = ?').get(CH);
  assert.equal(row.ty, 'integer');
  assert.equal(row.period, 'm', 'период по умолчанию — месяц (колонка добавлена лениво)');
  assert.equal(row.notify, 1, 'уведомления по умолчанию включены (колонка добавлена лениво)');
  assert.equal(JSON.parse(row.sets).length, 2);
  // «🔄 Обновить» (тот же sum:my) сразу подхватывает наборы; сообщение то же
  sent.length = 0;
  await post(cbq('sum:my'));
  myE = lastEdit();
  assert.equal(myE.b.message_id, smId);
  assert.match(
    myE.b.text,
    /^⭐️ <b>Мои интересы<\/b>\n\n1\. <b>\d+<\/b> · [\s\S]*2\. <b>\d+<\/b> · [\s\S]*Всего <b>\d+<\/b> за [а-яё ]+(\nЗа этот период совпадений нет\.)?$/,
  );
  {
    const myKb = myE.b.reply_markup.inline_keyboard;
    assert.equal(myKb[0][0].callback_data, 'sum:my:f');
    assert.match(myKb[0][0].text, / · Законопроекты ▾$/);
    assert.deepEqual(
      myKb[1].map((b) => b.text),
      ['1', '2'],
    );
    assert.ok(myKb[1].every((b) => b.web_app && /\?tab=i&ym=\d{4}-\d\d&per=m&/.test(b.web_app.url)));
    assert.deepEqual(
      myKb[2].map((b) => b.text),
      ['Увед. вкл', 'Настроить', '← Назад'],
    );
    assert.equal(myKb[2][0].callback_data, 'sum:my:ntf');
    assert.equal(myKb[2][1].web_app.url, BASE + '?my=1');
  }
  // период запоминается в D1 и попадает на кнопку обложки (sum:home, /summary, «📋 Сводка» → sum:menu)
  for (const [k, w] of [
    ['d', 'день'],
    ['w', 'неделю'],
    ['m', 'месяц'],
  ]) {
    sent.length = 0;
    await post(cbq(`sum:my:${k}`));
    assert.equal(sq.prepare('SELECT period FROM my_sets WHERE chat_id = ?').get(CH).period, k);
    {
      const label = lastEdit().b.reply_markup.inline_keyboard[0][0].text;
      const expect =
        k === 'd'
          ? /^Сегодня · Законопроекты ▾$/
          : k === 'w'
            ? /^Эта неделя · Законопроекты ▾$/
            : / · Законопроекты ▾$/;
      assert.match(label, expect);
      assert.equal(lastEdit().b.reply_markup.inline_keyboard[0][0].callback_data, 'sum:my:f');
    }
    assert.match(lastEdit().b.text, /\d+\. <b>\d+<\/b> · /);
    assert.match(
      lastEdit().b.text,
      k === 'm'
        ? /Всего <b>\d+<\/b> за [а-яё]+/
        : new RegExp('Всего <b>\\d+</b> за ' + (k === 'd' ? 'сегодня' : 'эту неделю')),
    );
    if (k === 'm') break;
    sent.length = 0;
    await post(cbq('sum:home'));
    const hb2 = lastEdit()
      .b.reply_markup.inline_keyboard.flat()
      .find((b) => b.callback_data === 'sum:my');
    assert.match(hb2.text, new RegExp(`^⭐️ Мои интересы \\(\\d+ за ${w}\\)$`), 'период не на кнопке обложки');
  }
  await post(cbq('sum:my:d'));
  sent.length = 0;
  await upd(CH, '/summary');
  assert.match(
    sent
      .find((x) => /sendMessage$/.test(x.u))
      .b.reply_markup.inline_keyboard.flat()
      .find((b) => b.callback_data === 'sum:my').text,
    /^⭐️ Мои интересы \(\d+ за день\)$/,
    '/summary не читает период из D1',
  );
  // повторное сохранение наборов период не сбрасывает
  await subReq2({ initData: await init(CH), sets: [{ w: [], t: [tagM], c: [], on: true }] });
  assert.equal(sq.prepare('SELECT period FROM my_sets WHERE chat_id = ?').get(CH).period, 'd');
  assert.equal(sq.prepare('SELECT notify FROM my_sets WHERE chat_id = ?').get(CH).notify, 1);
  // переключатель «🔔 Уведомления» (sum:my:ntf) пишет notify в D1 и обновляет кнопку
  sent.length = 0;
  await post(cbq('sum:my:ntf'));
  assert.equal(sq.prepare('SELECT notify FROM my_sets WHERE chat_id = ?').get(CH).notify, 0);
  assert.equal(
    lastEdit()
      .b.reply_markup.inline_keyboard.flat()
      .find((b) => b.callback_data === 'sum:my:ntf').text,
    'Увед. выкл',
  );
  assert.equal(
    sq.prepare('SELECT period FROM my_sets WHERE chat_id = ?').get(CH).period,
    'd',
    'переключатель сбросил период',
  );
  sent.length = 0;
  await post(cbq('sum:my:ntf'));
  assert.equal(sq.prepare('SELECT notify FROM my_sets WHERE chat_id = ?').get(CH).notify, 1);
  assert.equal(
    lastEdit()
      .b.reply_markup.inline_keyboard.flat()
      .find((b) => b.callback_data === 'sum:my:ntf').text,
    'Увед. вкл',
  );
  // переключатель «Законопроекты · Законы» (sum:my:kb / sum:my:kl): режим хранится в D1, период и уведомления не сбрасываются
  const kindOf = () => sq.prepare('SELECT kind, period, notify FROM my_sets WHERE chat_id = ?').get(CH);
  assert.equal(kindOf().kind, 'b', 'режим по умолчанию — законопроекты (колонка добавлена лениво)');
  sent.length = 0;
  await post(cbq('sum:my:kl'));
  assert.deepEqual({ ...kindOf() }, { kind: 'l', period: 'd', notify: 1 });
  let lawE = lastEdit();
  assert.match(lawE.b.text, /^⭐️ <b>Мои интересы<\/b>\n\n\d+\. <b>\d+<\/b> · /);
  assert.match(lawE.b.text, /Всего <b>\d+<\/b> за сегодня/);
  assert.equal(lawE.b.reply_markup.inline_keyboard[0][0].text, 'Сегодня · Законы ▾');
  assert.equal(lawE.b.reply_markup.inline_keyboard[0][0].callback_data, 'sum:my:f');
  assert.equal(lawE.b.message_id, smId, 'переключатель не должен слать новое сообщение');
  const lawU = new URL(lawE.b.reply_markup.inline_keyboard[1][0].web_app.url);
  assert.equal(lawU.searchParams.get('tab'), 'l');
  assert.ok(
    /^\d\d\.\d\d\.\d{4}$/.test(lawU.searchParams.get('lf')) &&
      lawU.searchParams.get('lf') === lawU.searchParams.get('lt'),
    'день: lf = lt',
  );
  assert.deepEqual(lawU.searchParams.getAll('t'), [tagM]);
  sent.length = 0;
  await post(cbq('sum:my:m'));
  assert.match(lastEdit().b.reply_markup.inline_keyboard[0][0].text, / · Законы ▾$/);
  assert.match(lastEdit().b.text, /Всего <b>\d+<\/b> за [а-яё]+/);
  assert.deepEqual({ ...kindOf() }, { kind: 'l', period: 'm', notify: 1 }, 'период сбросил режим');
  sent.length = 0;
  await post(cbq('sum:my')); // «🔄 Обновить» остаётся в режиме «Законы»
  assert.match(lastEdit().b.reply_markup.inline_keyboard[0][0].text, / · Законы ▾$/);
  sent.length = 0;
  await post(cbq('sum:my:kb'));
  assert.equal(kindOf().kind, 'b');
  assert.match(lastEdit().b.reply_markup.inline_keyboard[0][0].text, / · Законопроекты ▾$/);
  await post(cbq('sum:my:d'));
  // пустой список наборов удаляет строку
  await subReq2({ initData: await init(CH), sets: [] });
  assert.equal(sq.prepare('SELECT COUNT(*) AS n FROM my_sets WHERE chat_id = ?').get(CH).n, 0);
  // /start: удаляются все сохранённые сообщения чата (команды пользователя и сообщения бота), затем одно приветствие
  const rows = () =>
    sq
      .prepare('SELECT msg_id FROM chat_msgs WHERE chat_id = ?')
      .all(CH)
      .map((r) => r.msg_id);
  for (const id of [9101, 9102, 9103, 9104]) await W.trackMsg(env, CH, id);
  const before = rows();
  assert.ok(before.length >= 4, `учтено сообщений: ${before.length}`);
  sent.length = 0;
  await upd(CH, '/start');
  const del = sent.filter((x) => /deleteMessages$/.test(x.u));
  assert.equal(del.length, 1);
  assert.equal(del[0].b.chat_id, CH);
  for (const id of before) assert.ok(del[0].b.message_ids.includes(id), `не удалено сообщение ${id}`);
  const wel = sent.filter((x) => /sendMessage$/.test(x.u));
  assert.equal(wel.length, 1);
  assert.equal(wel[0].b.disable_notification, true);
  assert.ok(
    sent.findIndex((x) => /deleteMessages$/.test(x.u)) < sent.findIndex((x) => /sendMessage$/.test(x.u)),
    'приветствие раньше удаления',
  );
  assert.equal(rows().length, 1, 'после /start в учёте только приветствие');
  // кнопка «📋 Сводка» из /start правит само сообщение приветствия
  const welId = rows()[0];
  sent.length = 0;
  await tap(CH, welId, 'sum:menu');
  assert.ok(!sent.some((x) => /sendMessage$/.test(x.u)), '«Сводка» из /start создала второе сообщение');
  const e1 = sent.find((x) => /editMessageText$/.test(x.u));
  assert.equal(e1.b.message_id, welId);
  assert.ok(!/⚙️|sendWidget/.test(e1.b.text));
  // deleteMessages отклонён → удаление по одному, ошибки не ломают /start
  await upd(CH, '/summary');
  failMethods.add('deleteMessages');
  failMethods.add('deleteMessage');
  sent.length = 0;
  await upd(CH, '/start');
  failMethods.delete('deleteMessages');
  failMethods.delete('deleteMessage');
  assert.ok(sent.filter((x) => /\/deleteMessage$/.test(x.u)).length >= 2, 'нет запасного удаления по одному');
  assert.equal(sent.filter((x) => /sendMessage$/.test(x.u)).length, 1, 'после ошибок удаления нет приветствия');
  // данные сайта недоступны → честное сообщение, правка того же сообщения, без заглушек
  SUMMARY_JSON = null;
  sent.length = 0;
  await tap(CH, welId, 's:l:0');
  assert.match(sent.find((x) => /editMessageText$/.test(x.u)).b.text, /недоступна/);
  // уведомления подписчикам и /stats тоже без звука
  SUMMARY_JSON = REAL;
  sent.length = 0;
  await upd(+OWNER, '/stats');
  assert.equal(sent.find((x) => /sendMessage$/.test(x.u)).b.disable_notification, true, '/stats со звуком');
  // запасной путь: /start my_<payload> (когда POST /sub с телефона не доходит) сохраняет наборы и сразу открывает «⭐️ Мои интересы»
  const { packMyStart } = await import(path.join(ROOT, 'bot', 'my_pack.mjs'));
  const START_SETS = [
    { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [], on: true },
    { w: ['Военнослужащие и участники СВО'], t: [], c: [], on: false },
  ];
  const packedStart = packMyStart(START_SETS);
  assert.ok(packedStart && packedStart.start.length <= 64 && packedStart.packed === 2);
  const UID2 = 5500;
  sent.length = 0;
  SUMMARY_JSON = REAL;
  await upd(UID2, `/start ${packedStart.start}`);
  assert.deepEqual(JSON.parse(sq.prepare('SELECT sets FROM my_sets WHERE chat_id = ?').get(UID2).sets), START_SETS);
  const savedMsg = sent.find((x) => /sendMessage$/.test(x.u));
  assert.match(savedMsg.b.text, /⭐️ <b>Мои интересы<\/b>/);
  assert.match(savedMsg.b.text, /\d+\. <b>\d+<\/b> · Семьи с детьми \+ Пособия и выплаты/);
  assert.match(savedMsg.b.text, /\d+\. <b>\d+<\/b> · Военнослужащие и участники СВО/);
  assert.ok(!/Что приняла Госдума/.test(savedMsg.b.text), '/start my_ показал приветствие, а не наборы');
  assert.match(sq.prepare("SELECT v FROM meta WHERE k = 'last_sub'").get().v, /ok start my sets=2/);
  sent.length = 0;
  await upd(UID2, `/start@kalendar_zakonov_bot ${packedStart.start}`);
  assert.match(sent.find((x) => /sendMessage$/.test(x.u)).b.text, /Семьи с детьми/);
  sent.length = 0;
  await upd(UID2 + 1, '/start my_????');
  assert.match(sent.find((x) => /sendMessage$/.test(x.u)).b.text, /Что приняла Госдума/);
  assert.equal(sq.prepare('SELECT chat_id FROM my_sets WHERE chat_id = ?').get(UID2 + 1), undefined);
  sent.length = 0;
  await upd(UID2, '/start my_clear');
  assert.equal(sq.prepare('SELECT chat_id FROM my_sets WHERE chat_id = ?').get(UID2), undefined);
  const clearedMsg = sent.find((x) => /sendMessage$/.test(x.u));
  assert.match(clearedMsg.b.text, /пока нет сохранённых интересов/);
  assert.ok(
    !/Что приняла Госдума/.test(clearedMsg.b.text),
    '/start my_clear показал приветствие, а не пустые интересы',
  );
  assert.match(sq.prepare("SELECT v FROM meta WHERE k = 'last_sub'").get().v, /ok start my sets=0/);

  // утренние уведомления «Мои интересы»: за вчера / за месяц, защита от дубля, /testnotify владельцу
  const NTF_A = 6101;
  const NTF_B = 6102;
  const NTF_C = 6103;
  const NTF_NOW = Date.UTC(2026, 11, 8, 5, 30); // 08.12.2026 08:30 МСК — вчера 07.12
  const NTF_SETS_ON = [
    { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: ['Новые права'], on: true },
    { w: ['Пенсионеры'], t: [], c: [], on: false },
  ];
  const NTF_SUM = {
    v: 1,
    laws: [],
    mp: [
      ['07.12.2026', 1, ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права']],
      ['03.12.2026', 0, ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права']],
      ['26.11.2026', 1, ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Ноябрьский законопроект', '9-8'],
    ],
    ml: [
      ['12.11.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Закон ноября'],
      ['08.12.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Закон, вступающий сегодня'],
      ['20.12.2026', ['Семьи с детьми'], ['Пособия и выплаты'], ['Новые права'], 'Закон не по сроку'],
    ],
  };
  await W.saveSets(env.DB, NTF_A, NTF_SETS_ON);
  await W.saveSets(env.DB, NTF_B, NTF_SETS_ON);
  await W.saveSets(env.DB, NTF_C, [{ w: ['Пенсионеры'], t: [], c: [], on: true }]);
  sq.prepare('UPDATE my_sets SET notify = 0 WHERE chat_id = ?').run(NTF_B);
  const ntfOut = [];
  const ntfSend = async (b) => {
    ntfOut.push(b);
    return { ok: true };
  };
  assert.equal(await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { onlyChat: NTF_A }), 1);
  assert.equal(await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { onlyChat: NTF_B }), 0, 'notify=0 получил письмо');
  assert.equal(
    await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { onlyChat: NTF_C }),
    0,
    'набор без совпадений за вчера',
  );
  assert.equal(ntfOut.length, 1);
  assert.equal(ntfOut[0].chat_id, NTF_A);
  assert.equal(ntfOut[0].disable_notification, false, 'утреннее уведомление должно быть со звуком');
  assert.match(ntfOut[0].text, /за 07\.12\.2026/);
  assert.match(
    ntfOut[0].text,
    /🏛 <b>Законопроекты<\/b>[\s\S]+⚖️ <b>Законы<\/b>[\s\S]+08\.12 · Закон, вступающий сегодня/,
  );
  assert.ok(
    !/Закон не по сроку|Закон ноября/.test(ntfOut[0].text),
    'в штатное уведомление попал закон не на сегодня/завтра',
  );
  assert.ok(!/Пенсионеры/.test(ntfOut[0].text), 'выключенный набор попал в текст');
  assert.equal(
    sq.prepare('SELECT last_notified FROM my_sets WHERE chat_id = ?').get(NTF_A).last_notified,
    '07.12.2026',
  );
  ntfOut.length = 0;
  assert.equal(
    await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { onlyChat: NTF_A }),
    0,
    'повтор за ту же дату ушёл повторно',
  );
  assert.equal(ntfOut.length, 0);
  // тестовая рассылка за ноябрь игнорирует last_notified и notify=0
  assert.equal(
    await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { scope: { ym: '2026-11' }, force: true, onlyChat: NTF_A }),
    1,
  );
  assert.equal(
    await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfSend, { scope: { ym: '2026-11' }, force: true, onlyChat: NTF_B }),
    1,
  );
  assert.equal(ntfOut.length, 2);
  assert.ok(ntfOut.every((b) => /за ноябрь 2026/.test(b.text)));
  // blocked → notify выключается, наборы остаются
  const ntfBlocked = async () => ({ ok: false, error_code: 403 });
  sq.prepare("UPDATE my_sets SET last_notified = '' WHERE chat_id = ?").run(NTF_A);
  assert.equal(await W.notifyMy(env, NTF_SUM, NTF_NOW, ntfBlocked, { onlyChat: NTF_A }), 0);
  assert.equal(sq.prepare('SELECT notify FROM my_sets WHERE chat_id = ?').get(NTF_A).notify, 0);
  assert.ok(sq.prepare('SELECT sets FROM my_sets WHERE chat_id = ?').get(NTF_A));

  // cron 08:30 МСК вызывает notifyMy за вчера; 15-минутный cron — нет
  sq.prepare('UPDATE my_sets SET notify = 1, last_notified = ? WHERE chat_id = ?').run('', NTF_A);
  SUMMARY_JSON = NTF_SUM;
  sent.length = 0;
  const wait = {};
  wait.waitUntil = (p) => {
    wait.p = p;
  };
  await W.default.scheduled({ cron: W.MY_NOTIFY_CRON, scheduledTime: NTF_NOW }, env, wait);
  await wait.p;
  const morning = sent.filter((x) => /sendMessage$/.test(x.u) && x.b.chat_id === NTF_A);
  assert.equal(morning.length, 1, 'cron 08:30 не отправил уведомление');
  assert.match(morning[0].b.text, /за 07\.12\.2026/);
  sent.length = 0;
  await W.default.scheduled({ cron: '*/15 * * * *', scheduledTime: NTF_NOW }, env, wait);
  await wait.p;
  assert.ok(
    !sent.some((x) => /sendMessage$/.test(x.u) && x.b.text && /Новое по вашим интересам/.test(x.b.text)),
    '15-минутный cron отправил утреннее уведомление',
  );

  // /testnotify и GET /testnotify — только владелец; без наборов — честное сообщение, без выдуманных названий
  sent.length = 0;
  await upd(NTF_A, '/testnotify');
  assert.ok(!sent.some((x) => /sendMessage$/.test(x.u)), '/testnotify доступна не владельцу');
  sent.length = 0;
  await upd(+OWNER, '/testnotify');
  assert.match(sent.find((x) => /sendMessage$/.test(x.u)).b.text, /Сначала сохраните наборы/);
  await W.saveSets(env.DB, +OWNER, NTF_SETS_ON);
  SUMMARY_JSON = NTF_SUM;
  sent.length = 0;
  await upd(+OWNER, '/testnotify');
  const testMsg = sent.find((x) => /sendMessage$/.test(x.u));
  assert.match(testMsg.b.text, /🔔 <b>Новое по вашим интересам<\/b>\nза ноябрь 2026/);
  assert.equal(testMsg.b.disable_notification, false);
  assert.match(
    testMsg.b.text,
    /🏛 <b>Законопроекты<\/b>[\s\S]+Ноябрьский законопроект[\s\S]+⚖️ <b>Законы<\/b>[\s\S]+12\.11 · Закон ноября/,
  );
  assert.ok(
    !/Закон не по сроку|вступающий сегодня|№/.test(testMsg.b.text),
    'в тест за ноябрь попали данные не за ноябрь',
  );
  assert.equal((await W.default.fetch(new Request('https://bot.example/testnotify?key=x'), env)).status, 404);
  const tn = await W.default.fetch(new Request(`https://bot.example/testnotify?key=${sec}&ym=2026-11`), env);
  assert.equal(tn.status, 200);
  const tnJ = await tn.json();
  assert.equal(tnJ.ok, true);
  assert.equal(tnJ.sent, 1);
  assert.deepEqual([tnJ.hits, tnJ.bills, tnJ.laws], [2, 1, 1]);
}

// ---- идеи читателей (04.12.2026) ----
const ideaReq = (body) =>
  W.default.fetch(
    new Request('https://bot.example/idea', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    env,
  );
const initUser = async (user) => {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  p.set('hash', hex(await hm(await hm('WebAppData', TOKEN), dcs)));
  return p.toString();
};
const cbIdea = (data, from = +OWNER) =>
  W.default.fetch(
    new Request('https://bot.example/tg', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': sec },
      body: JSON.stringify({
        callback_query: {
          id: 'cb' + data,
          data,
          from: { id: from, is_bot: false },
          message: { message_id: 50, chat: { id: +OWNER, type: 'private' } },
        },
      }),
    }),
    env,
  );
sent.length = 0;
assert.equal((await ideaReq({ text: '   ' })).status, 400, 'пустая идея принята');
assert.equal((await ideaReq({ text: 'Фильтр по региону' })).status, 200);
assert.equal(sent.length, 1, 'идея с сайта не дошла владельцу');
assert.equal(sent[0].b.chat_id, 777);
assert.equal(sent[0].b.disable_notification, false, 'новая идея без звука');
assert.match(sent[0].b.text, /От кого: сайт\n.+\n\nФильтр по региону/);
assert.ok(!/t\.me|tg:/.test(sent[0].b.text), 'у идеи с сайта есть ссылка на профиль');
sent.length = 0;
assert.equal((await ideaReq({ text: 'чужая', initData: 'user=%7B%22id%22%3A1%7D&hash=dead' })).status, 403);
assert.equal(sent.length, 0, 'идея с поддельной подписью сохранена');
const good = await ideaReq({
  text: 'Добавьте поиск <script>',
  initData: await initUser({ id: 42, first_name: 'Иван', last_name: 'Петров', username: 'ivan_p' }),
});
assert.equal(good.status, 200);
const card = sent.find((x) => /sendMessage/.test(x.u)).b;
assert.match(card.text, /2 из 2/);
assert.match(card.text, /От кого: Иван Петров \(<a href="https:\/\/t\.me\/ivan_p">@ivan_p<\/a>\)/);
assert.ok(card.text.includes('Добавьте поиск ' + '&' + 'lt;script' + '&' + 'gt;'), 'текст идеи: ' + card.text);
assert.ok(!card.text.includes('<' + 'script>'), 'html идеи не экранирован');
const prevBtn = card.reply_markup.inline_keyboard[0].find((b) => b.text === '←');
const delBtn = card.reply_markup.inline_keyboard[0].find((b) => b.text === 'Удалить');
assert.ok(prevBtn && delBtn && !card.reply_markup.inline_keyboard[0].some((b) => b.text === '→'), 'кнопки новой идеи');
sent.length = 0;
await upd(5, '/ideas');
assert.equal(sent.length, 0, '/ideas ответил не владельцу');
await upd(+OWNER, '/ideas');
assert.match(sent.find((x) => /sendMessage/.test(x.u)).b.text, /@ivan_p/);
sent.length = 0;
await cbIdea(prevBtn.callback_data, 5);
assert.ok(!sent.some((x) => /editMessageText/.test(x.u)), 'чужой листает идеи');
await cbIdea(prevBtn.callback_data);
const older = sent.find((x) => /editMessageText/.test(x.u));
assert.match(older.b.text, /1 из 2/);
assert.match(older.b.text, /От кого: сайт/);
assert.match(older.b.text, /Фильтр по региону/);
const delOld = older.b.reply_markup.inline_keyboard[0].find((b) => b.text === 'Удалить').callback_data;
sent.length = 0;
await cbIdea(delOld);
assert.ok(sent.some((x) => x.b.text === 'Удалено'));
const left = sent.find((x) => /editMessageText/.test(x.u));
assert.match(left.b.text, /@ivan_p/);
assert.ok(!/из 2/.test(left.b.text), 'после удаления остался счетчик');
const delLast = left.b.reply_markup.inline_keyboard[0].find((b) => b.text === 'Удалить').callback_data;
sent.length = 0;
await cbIdea(delLast);
assert.match(sent.find((x) => /editMessageText/.test(x.u)).b.text, /Идей больше нет/);
sent.length = 0;
await upd(+OWNER, '/ideas');
assert.match(sent.find((x) => /sendMessage/.test(x.u)).b.text, /Идей пока нет/);
sent.length = 0;
await W.default.fetch(new Request(`https://bot.example/setup?key=${sec}`), env);
assert.ok(
  sent.find((x) => x.b.scope).b.commands.some((c) => c.command === 'ideas'),
  '/ideas нет в меню владельца',
);
assert.ok(
  !sent.find((x) => /setMyCommands/.test(x.u) && !x.b.scope).b.commands.some((c) => c.command === 'ideas'),
  '/ideas видна всем',
);

// кнопка и команда стирают верхние сообщения: остаётся сообщение кнопки или один новый ответ
{
  const ownIds = () =>
    sq
      .prepare('SELECT msg_id FROM chat_msgs WHERE chat_id = ?')
      .all(+OWNER)
      .map((r) => r.msg_id);
  sent.length = 0;
  await upd(+OWNER, '/start');
  const welcome = ownIds();
  assert.equal(welcome.length, 1, 'после /start не одно сообщение');
  sent.length = 0;
  assert.equal((await ideaReq({ text: 'Сообщение ниже' })).status, 200);
  const both = ownIds();
  assert.equal(both.length, 2, 'идея не легла под приветствие');
  const lower = both.find((id) => id !== welcome[0]);
  const card2 = sent.find((x) => /sendMessage$/.test(x.u));
  const del2 = card2.b.reply_markup.inline_keyboard[0].find((b) => b.text === 'Удалить').callback_data;
  sent.length = 0;
  await W.default.fetch(
    new Request('https://bot.example/tg', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': sec },
      body: JSON.stringify({
        callback_query: {
          id: 'cb-above',
          data: del2,
          from: { id: +OWNER, is_bot: false },
          message: { message_id: lower, chat: { id: +OWNER, type: 'private' } },
        },
      }),
    }),
    env,
  );
  const wiped = sent.filter((x) => /deleteMessages$/.test(x.u)).flatMap((x) => x.b.message_ids || []);
  assert.ok(wiped.includes(welcome[0]), 'кнопка не стёрла верхнее сообщение');
  assert.ok(!wiped.includes(lower), 'кнопка стёрла своё сообщение');
  assert.deepEqual(ownIds(), [lower], 'после кнопки в чате не одно сообщение');
  sent.length = 0;
  await upd(+OWNER, '/stats');
  assert.equal(ownIds().length, 1, '/stats не стёр верхние');
  assert.ok(!ownIds().includes(lower), '/stats оставил старое сообщение');
}

// запасной путь: телефон не достучался до сервера — /start iz<base64url> сохраняет короткую идею и пишет владельцу
{
  const { packIdeaStart, unpackIdeaStart } = await import(path.join(ROOT, 'bot', 'idea_pack.mjs'));
  const packed = packIdeaStart('Обновите заставку');
  assert.ok(packed.startsWith('iz') && packed.length <= 64, packed);
  assert.equal(unpackIdeaStart(packed), 'Обновите заставку');
  assert.equal(packIdeaStart('я'.repeat(40)), '', 'длинная идея не должна лезть в start');
  assert.equal(unpackIdeaStart('iz!!!'), '');
  sent.length = 0;
  await upd(4242, '/start ' + packed);
  const toOwner = sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 777);
  const toUser = sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 4242);
  assert.ok(toOwner && /Обновите заставку/.test(toOwner.b.text), 'идея из /start не дошла владельцу');
  assert.match(toUser.b.text, /идея отправлена/);
  assert.ok(!/Что приняла Госдума/.test(toUser.b.text), '/start iz показал приветствие');
}

// обычный текст в личке — не идея: сообщение стирается, остаётся главная
{
  const ideasBefore = sq.prepare('SELECT COUNT(*) AS n FROM ideas').get().n;
  const before = MID;
  sent.length = 0;
  await upd(5151, 'Сделайте фильтр по региону на сайте');
  const userMsg = before + 1;
  assert.equal(sq.prepare('SELECT COUNT(*) AS n FROM ideas').get().n, ideasBefore, 'текст из чата сохранился как идея');
  assert.ok(
    !sent.some((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 777),
    'текст из чата ушёл владельцу как идея',
  );
  const toUser = sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 5151);
  assert.match(toUser.b.text, /Что приняла Госдума/);
  assert.match(toUser.b.text, /Только официальные источники/);
  assert.equal(toUser.b.reply_markup.inline_keyboard[0][0].text, '📅 Открыть календарь');
  assert.equal(toUser.b.reply_markup.inline_keyboard[1][0].callback_data, 'sum:menu');
  const wiped = sent.filter((x) => /deleteMessages$/.test(x.u)).flatMap((x) => x.b.message_ids || []);
  assert.ok(wiped.includes(userMsg), 'сообщение пользователя не стёрто');
  sent.length = 0;
  await upd(5151, '/start');
  assert.match(
    sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 5151).b.text,
    /Что приняла Госдума/,
    'обычный /start стал идеей',
  );
}

// 11.12.2026: длинный текст, который не влез в /start, приходит черновиком «Идея: …»
{
  const ideasBefore = sq.prepare('SELECT COUNT(*) AS n FROM ideas').get().n;
  sent.length = 0;
  await upd(6161, 'Идея: Добавьте в календарь региональную неделю целиком и пояснение у кнопки');
  assert.equal(
    sq.prepare('SELECT COUNT(*) AS n FROM ideas').get().n,
    ideasBefore + 1,
    'черновик «Идея:» не сохранился',
  );
  const row = sq.prepare('SELECT text, src FROM ideas ORDER BY id DESC LIMIT 1').get();
  assert.equal(row.text, 'Добавьте в календарь региональную неделю целиком и пояснение у кнопки');
  assert.equal(row.src, 'tg');
  const toOwner = sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 777);
  const toUser = sent.find((x) => /sendMessage$/.test(x.u) && x.b.chat_id === 6161);
  assert.ok(toOwner && /региональную неделю/.test(toOwner.b.text), 'черновик не дошел владельцу');
  assert.match(toUser.b.text, /идея отправлена/);
  assert.ok(!/Что приняла Госдума/.test(toUser.b.text), 'черновик «Идея:» показал приветствие');
}

// 10.12.2026: POST /idea отвечает сразу после записи в базу, уведомление владельцу — в фоне (ctx.waitUntil).
{
  const origFetch = globalThis.fetch;
  let release;
  const gate = new Promise((r) => (release = r));
  globalThis.fetch = async (u, o) => {
    if (/api\.telegram\.org/.test(String(u))) await gate;
    return origFetch(u, o);
  };
  const bg = [];
  const ctx = { waitUntil: (pr) => bg.push(pr) };
  const res = await Promise.race([
    W.default.fetch(
      new Request('https://bot.example/idea', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'Ответ без ожидания Telegram' }),
      }),
      env,
      ctx,
    ),
    new Promise((r) => setTimeout(() => r('hang'), 3000)),
  ]);
  assert.notEqual(res, 'hang', '/idea ждёт уведомление владельцу в Telegram');
  assert.equal(res.status, 200);
  assert.equal(bg.length, 1, 'уведомление не передано в ctx.waitUntil');
  release();
  await Promise.all(bg);
  globalThis.fetch = origFetch;
}

console.log(
  'OK test_bot: подпись initData, учет по хэшу, счетчики, /stats только владельцу, /start, /setup, подписки и рассылка уведомлений, виджет «Сводка» (sendWidget, widget_query, запасной текст, лимиты), короткая сводка (обложка без «Главного», экраны sum:plenary, sum:organs и sum:my с наборами из D1, WebApp-кнопки, старые кнопки → обложка), тихая отправка, очистка чата по /start, /start my_ сохраняет наборы, переключатель «Законопроекты · Законы» (sum:my:kb / sum:my:kl, режим в D1), утренние уведомления «Мои интересы» с блоками «Законопроекты» и «Законы» (sum:my:ntf, рассылка за вчера, защита от дубля, /testnotify за ноябрь), идеи читателей (/idea, /ideas, листание и удаление), кнопки и команды стирают верхние сообщения',
);
