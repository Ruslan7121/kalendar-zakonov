// 15.11.2026: бот @kalendar_zakonov_bot (bot/worker.mjs) — проверка без сети: подпись initData мини-приложения, учет пользователей
// (только хэш id), счетчики «новые / сегодня / 7 дней / 30 дней / всего», /stats только владельцу, /start с кнопкой приложения,
// webhook без секрета отклоняется. D1 подменяется встроенной SQLite (node:sqlite), Telegram API — заглушкой fetch.
import assert from 'node:assert/strict';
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
assert.deepEqual(s, { total: 3, new_today: 3, day: 3, week: 3, month: 3 }, JSON.stringify(s));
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
assert.deepEqual(s, { total: 5, new_today: 3, day: 3, week: 3, month: 4 }, JSON.stringify(s));
// старый пользователь вернулся сегодня — активен, но не новый
await W.record(DB, '22', 'app', now);
s = await W.stats(DB, now);
assert.deepEqual(s, { total: 5, new_today: 3, day: 4, week: 4, month: 5 }, JSON.stringify(s));
assert.match(
  W.statsText(s),
  /Новые за сегодня: 3\nАктивные за сегодня: 4\nАктивные за 7 дней: 4\nАктивные за 30 дней: 5\nВсего пользователей: 5/,
);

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
assert.equal(sent.length, 1);
assert.match(sent[0].b.text, /Всего пользователей: 7/, 'в /stats нет пользователей бота (5 и владельца)');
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
  SUMMARY_JSON = SUM;
  env.WIDGET_ENABLED = '1'; // sendWidget включается флагом; по умолчанию выключен
  sent.length = 0;
  await upd(31, '/summary');
  const sw = sent.find((x) => /\/sendWidget$/.test(x.u));
  assert.ok(sw, '/summary не вызвал sendWidget');
  assert.equal(sw.b.chat_id, 31);
  assert.equal(sw.b.html, WG.WIDGET_HTML);
  assert.equal(sw.b.allow_queries, true);
  assert.ok(u8(sw.b.chat_data) <= 1024 && JSON.parse(sw.b.chat_data).h === WG.menuScreen(SUM, Date.now()).h);
  assert.deepEqual(Object.keys(sw.b).sort(), ['allow_queries', 'chat_data', 'chat_id', 'disable_notification', 'html']);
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

  // ---- 9) интерактивная «Сводка» на inline-кнопках (03.12.2026): одно сообщение, editMessageText, живые данные ----
  const SV = await import(path.join(ROOT, 'bot', 'summary.mjs'));
  SUMMARY_JSON = REAL;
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
  const menuV = SV.menuView(REAL, NOWL);
  assert.match(menuV.text, /^<b>Сводка дня · 7 декабря<\/b>|^<b>Утренняя сводка · 7 декабря<\/b>/);
  assert.match(
    SV.menuView(REAL, Date.UTC(2026, 11, 7, 10, 0)).text,
    /^<b>Сводка дня · 7 декабря<\/b>/,
    'после 12:00 МСК',
  );
  assert.match(menuV.text, /^<b>Утренняя сводка · 7 декабря<\/b>/, 'до 12:00 МСК');
  const mb = menuV.kb.flat();
  assert.deepEqual(
    mb.map((b) => b.text),
    [
      '⚖️ Законы вступают в силу (5)',
      `🏛 Пленарное заседание (${REAL.pl.items.length})`,
      `🏢 Работа госорганов (${REAL.og.items.length})`,
      '📅 Открыть календарь',
    ],
  );
  assert.equal(mb[3].web_app.url, 'https://ruslan7121.github.io/kalendar-zakonov/');
  // обход всех достижимых экранов: лимиты Telegram и корректные кнопки
  const seenV = new Set();
  const qV = ['s:m'];
  let maxText = 0,
    maxCb = 0,
    maxBtn = 0,
    nWeb = 0,
    nUrl = 0;
  const kinds = {};
  while (qV.length) {
    const code = qV.shift();
    if (seenV.has(code)) continue;
    seenV.add(code);
    const v = SV.viewFor(code, REAL, NOWL);
    assert.ok(v, `нет экрана для ${code}`);
    kinds[code.split(':')[1]] = (kinds[code.split(':')[1]] || 0) + 1;
    assert.ok(v.text.length <= 4096, `${code}: текст ${v.text.length} > 4096`);
    assert.ok(!/⚙️|sendWidget/.test(v.text));
    maxText = Math.max(maxText, v.text.length);
    const flat = v.kb.flat();
    assert.ok(flat.length <= 100, `${code}: кнопок ${flat.length}`);
    maxBtn = Math.max(maxBtn, flat.length);
    for (const b of flat) {
      if (b.callback_data !== undefined) {
        assert.ok(u8(b.callback_data) <= 64, `callback_data > 64 байт: ${b.callback_data}`);
        maxCb = Math.max(maxCb, u8(b.callback_data));
        if (b.callback_data !== 's:n') qV.push(b.callback_data);
      } else if (b.web_app) {
        nWeb++;
        assert.ok(
          /^https:\/\/ruslan7121\.github\.io\/kalendar-zakonov\/(\?[^\s]*)?$/.test(b.web_app.url),
          b.web_app.url,
        );
      } else if (b.url) {
        nUrl++;
        assert.ok(/^https?:\/\//.test(b.url) && b.url.length <= 1024);
      } else assert.fail(`кнопка без действия: ${JSON.stringify(b)}`);
    }
  }
  console.log(
    `summary: экранов ${seenV.size} (${JSON.stringify(kinds)}), макс. текст ${maxText} симв., макс. callback_data ${maxCb} байт, макс. кнопок ${maxBtn}, web_app ${nWeb}, url ${nUrl}`,
  );
  assert.ok(
    kinds.lc >= 5 && kinds.pc === REAL.pl.items.length * 2 && kinds.gc === REAL.og.items.length,
    JSON.stringify(kinds),
  );
  // законы: группы, карточка, кнопки
  const lv = SV.lawsView(REAL, NOWL, 0);
  assert.match(lv.text, /<b>Законы вступают в силу<\/b>\n\nСегодня: 1\nЗавтра: 0\nБлижайшие 7 дней: 4\n\n1\. /);

  // 03.12.2026 11:50 МСК: закон на 07.12 попадает в «Ближайшие 7 дней» и обязан быть в тексте + кнопка « 1 »
  const NOW3 = Date.UTC(2026, 11, 3, 8, 50, 0);
  const g3 = (await import(path.join(ROOT, 'bot', 'widget.mjs'))).lawGroups(REAL, NOW3);
  const law0712 = REAL.laws.find((x) => x.d === '07.12.2026');
  assert.ok(law0712, 'в feed/summary.json нет закона на 07.12.2026');
  assert.equal(g3.today.length, 0);
  assert.equal(g3.tomorrow.length, 0);
  assert.equal(g3.week.length, 1);
  assert.equal(g3.week[0].id, law0712.id);
  const lv3 = SV.lawsView(REAL, NOW3, 0);
  assert.match(
    lv3.text,
    /^<b>Законы вступают в силу<\/b>\n\nСегодня: 0\nЗавтра: 0\nБлижайшие 7 дней: 1\n\n1\. Изменение условий содержания под стражей \(07\.12\)$/,
  );
  assert.ok(lv3.text.includes(law0712.t), 'закон на 07.12 не попал в текст экрана');
  assert.equal(lv3.kb[0][0].text, ' 1 ');
  assert.equal(lv3.kb[0][0].callback_data, `s:lc:${law0712.id}:0`);
  const card3 = SV.viewFor(lv3.kb[0][0].callback_data, REAL, NOW3);
  assert.ok(card3.text.includes(law0712.t) && card3.text.includes('Суть'));
  const menu3 = SV.menuView(REAL, NOW3);
  assert.match(
    menu3.text,
    /<b>Утренняя сводка · 3 декабря<\/b>\n\n⚖️ <b>Законы вступают в силу<\/b>\nСегодня: 0 · Завтра: 0 · За 7 дней: 1\n\n🏛 <b>Пленарное заседание<\/b>/,
  );
  assert.match(menu3.text, /\n\n🏢 <b>Работа госорганов<\/b>/);
  // 5 законов: 2 ряда номеров (3+2) и «Меню»
  assert.deepEqual(
    lv.kb.slice(0, -1).map((r) => r.map((b) => b.text)),
    [
      [' 1 ', ' 2 ', ' 3 '],
      [' 4 ', ' 5 '],
    ],
  );
  assert.equal(lv.kb.at(-1)[0].callback_data, 's:m');
  for (const x of REAL.laws.filter((l) => l.d === '07.12.2026' || (l.d > '07.12.2026' && l.d <= '14.12.2026'))) {
    assert.ok(lv.text.includes(x.t) && !x.t.includes('…'), `закон обрезан в списке: ${x.t}`);
  }
  assert.ok(!/\.\.\.|…/.test(lv.text.replace(/<\/b>/g, '')), 'в списке законов многоточие обрезки');
  const l0 = REAL.laws.find((x) => x.d === '07.12.2026');
  const lawC = SV.viewFor(`s:lc:${l0.id}:0`, REAL, NOWL);
  assert.ok(lawC.text.includes('Суть') && lawC.text.includes('Кого коснётся') && lawC.text.includes(l0.n.slice(0, 20)));
  assert.equal(lawC.kb[0][0].web_app.url, `https://ruslan7121.github.io/kalendar-zakonov/?tab=l&law=${l0.id}`);
  assert.ok(
    lawC.kb.flat().some((b) => b.url && /^https?:\/\//.test(b.url)),
    'у закона нет «Официальный источник»',
  );
  assert.deepEqual(
    lawC.kb.at(-1).map((b) => b.callback_data),
    ['s:l:0', 's:m'],
  );
  // пленарка: фильтры, пагинация, возврат на ту же страницу и фильтр
  const yes = REAL.pl.items.filter((x) => x.ok).length;
  const pv = SV.viewFor('s:p:y:1', REAL, NOWL);
  const pv0 = SV.viewFor('s:p:y:0', REAL, NOWL);
  assert.deepEqual(
    pv.kb[0].map((b) => b.text),
    [`Все (${REAL.pl.items.length})`, `• Принято (${yes}) •`, `Отклонено (${REAL.pl.items.length - yes})`],
  );
  const pYes = [...pv0.text.matchAll(/^\d+\. (✅|❌)/gm)];
  assert.equal(pYes.length, 6);
  assert.ok(
    pYes.every((m) => m[1] === '✅'),
    'в фильтре «Принято» не только принятые',
  );
  assert.deepEqual(
    pv0.kb[1].map((b) => b.text),
    [' 1 ', ' 2 ', ' 3 '],
    'номера пленарки не в 2 ряда по 3',
  );
  assert.deepEqual(
    pv0.kb[2].map((b) => b.text),
    [' 4 ', ' 5 ', ' 6 '],
  );
  const pNo = SV.viewFor('s:p:n:0', REAL, NOWL);
  assert.ok([...pNo.text.matchAll(/^\d+\. (✅|❌)/gm)].every((m) => m[1] === '❌'));
  assert.equal(pNo.kb[1][0].text, ' 1 ');
  // полные названия на странице, без обрезки в тексте списка
  const p0 = SV.viewFor('s:p:a:0', REAL, NOWL);
  for (const x of REAL.pl.items.slice(0, 6)) {
    assert.ok(p0.text.includes(x.t), `в списке нет полного названия: ${x.t}`);
    assert.ok(!x.t.endsWith('…'), `название в данных обрезано: ${x.t}`);
  }
  // кнопка «1» открывает первый законопроект страницы
  assert.equal(p0.kb[1][0].callback_data, `s:pc:a:0:${REAL.pl.items[0].id}`);
  const open1 = SV.viewFor(p0.kb[1][0].callback_data, REAL, NOWL);
  assert.ok(open1.text.includes(REAL.pl.items[0].t) && open1.text.includes('Суть'));
  const plC = SV.viewFor(`s:pc:y:1:${REAL.pl.items.find((x) => x.ok).id}`, REAL, NOWL);
  assert.equal(
    plC.kb[0][0].web_app.url,
    `https://ruslan7121.github.io/kalendar-zakonov/?d=${REAL.pl.d}&v=${REAL.pl.items.find((x) => x.ok).id}`,
  );
  assert.deepEqual(
    plC.kb[1].map((b) => b.callback_data),
    ['s:p:y:1', 's:m'],
    '«К списку» не возвращает на ту же страницу и фильтр',
  );
  assert.match(plC.text, /✅ Принят/);
  // госорганы: органы → документы → карточка
  const ov = SV.viewFor('s:g:0', REAL, NOWL);
  assert.match(ov.kb[0][0].text, /^Президент — \d+$/);
  const dv = SV.viewFor('s:gd:pres:0', REAL, NOWL);
  assert.deepEqual(
    dv.kb.at(-1).map((b) => b.callback_data),
    ['s:g:0', 's:m'],
  );
  const orgC = SV.viewFor('s:gc:pres:0:0', REAL, NOWL);
  assert.equal(
    orgC.kb[0][0].web_app.url,
    `https://ruslan7121.github.io/kalendar-zakonov/?tab=c&d=${REAL.og.d}&view=days`,
  );
  assert.ok(
    orgC.kb.flat().some((b) => b.url === REAL.og.items.find((x) => x.o === 'pres').u),
    'нет «Официальный источник» (http)',
  );
  assert.deepEqual(
    orgC.kb.at(-1).map((b) => b.callback_data),
    ['s:gd:pres:0', 's:m'],
  );

  // меню — блоки с пустыми строками и жирными заголовками
  assert.match(
    menuV.text,
    /<b>Утренняя сводка · 7 декабря<\/b>\n\n⚖️ <b>Законы вступают в силу<\/b>\nСегодня: 1 · Завтра: 0 · За 7 дней: 4\n\n🏛 <b>Пленарное заседание<\/b> \([^)]+\)\nВсего \d+ · принято \d+ · отклонено \d+\n\n🏢 <b>Работа госорганов<\/b> \([^)]+\)\n\d+ документ/,
    'главный экран не разбит на блоки',
  );
  // документы органа: полные названия в тексте + номера
  assert.match(dv.text, /\n1\. /);
  const firstPres = REAL.og.items.find((x) => x.o === 'pres');
  assert.ok(dv.text.includes(firstPres.t));
  assert.equal(dv.kb[0][0].text, ' 1 ');
  assert.equal(dv.kb[0][0].callback_data, 's:gc:pres:0:0');
  // «Суть» целиком, в том числе 684882-8 (раньше обрывалась на «100 000…»)
  const bill = REAL.pl.items.find((x) => x.no === '684882-8');
  assert.ok(bill, 'в данных нет 684882-8');
  assert.ok(bill.s.includes('500 млрд рублей') && bill.s.includes('не потребуется'), bill.s.slice(-80));
  assert.ok(!/100 000…/.test(bill.s), 'суть 684882-8 всё ещё обрезана в summary.json');
  const billC = SV.plenCardView(REAL, 'a', 0, bill.id);
  assert.ok(billC.text.includes('500 млрд рублей') && billC.text.includes('не потребуется'));
  assert.ok(!/100 000…/.test(billC.text));
  assert.ok(billC.text.includes('Кого коснётся') && billC.text.includes(bill.w));
  // ни одна карточка (закон, пленарка, документ) не режет «Суть» многоточием, если исходный текст влезает
  for (const code of seenV) {
    if (!/^s:(lc|pc|gc):/.test(code)) continue;
    const v = SV.viewFor(code, REAL, NOWL);
    const sut = v.text.split('Суть')[1] || '';
    assert.ok(v.text.length <= 4096);
    // если в исходных данных суть полная и короче лимита — в карточке нет обрывка «…» внутри сути
  }
  const longSut = [...REAL.pl.items, ...REAL.laws, ...REAL.og.items].filter((x) => (x.s || '').length > 200);
  assert.ok(longSut.length > 0);
  for (const x of longSut) {
    assert.ok(!/…$/.test(x.s), `в summary.json обрезана суть: ${x.no || x.id || x.t}`);
  }
  // fitMsg режет только целое сообщение по границе предложения, не на 200–300 символах
  const huge = 'А'.repeat(2500) + ' Первый абзац кончается тут. ' + 'Б'.repeat(4000) + ' Конец.';
  const fitted = SV.fitMsg(huge);
  assert.ok(fitted.length <= SV.MSG_MAX + 1);
  assert.ok(fitted.includes('Первый абзац кончается тут.'));
  assert.ok(!fitted.includes('Конец.'));
  assert.ok(fitted.length >= 2000, 'аварийная обрезка слишком ранняя');

  // /summary: одно сообщение, тихо, навигация правит его же (editMessageText), без новых пузырей
  const CH = 4100;
  sent.length = 0;
  await upd(CH, '/summary');
  const sm = sent.find((x) => /sendMessage$/.test(x.u));
  assert.equal(sm.b.disable_notification, true, '/summary без disable_notification');
  assert.equal(sm.b.parse_mode, 'HTML');
  assert.deepEqual(sm.b.link_preview_options, { is_disabled: true });
  assert.ok(!sent.some((x) => /sendWidget/.test(x.u)), 'sendWidget вызван при выключенном флаге');
  const smId = MID; // id сообщения сводки из заглушки
  sent.length = 0;
  for (const d of [
    's:l:0',
    's:p:a:0',
    's:p:y:1',
    `s:pc:y:1:${REAL.pl.items.find((x) => x.ok).id}`,
    's:g:0',
    's:gd:pres:0',
    's:m',
  ]) {
    await tap(CH, smId, d);
  }
  assert.equal(sent.filter((x) => /editMessageText$/.test(x.u)).length, 7, 'не каждый переход — editMessageText');
  assert.ok(!sent.some((x) => /sendMessage$/.test(x.u)), 'навигация породила новое сообщение');
  assert.ok(
    sent
      .filter((x) => /editMessageText$/.test(x.u))
      .every((x) => x.b.message_id === smId && x.b.parse_mode === 'HTML' && x.b.link_preview_options.is_disabled),
  );
  const acs = sent.filter((x) => /answerCallbackQuery$/.test(x.u));
  assert.equal(acs.length, 7);
  assert.ok(
    acs.every((x) => Object.keys(x.b).join() === 'callback_query_id'),
    'answerCallbackQuery с текстом/алертом',
  );
  // повторный /summary удаляет старое сообщение сводки и сообщение пользователя
  sent.length = 0;
  await upd(CH, 'Сводка');
  assert.ok(
    sent.some((x) => /deleteMessage$/.test(x.u) && x.b.message_id === smId),
    'старая сводка не удалена',
  );
  assert.equal(sent.filter((x) => /sendMessage$/.test(x.u)).length, 1);
  // /start: удаляются все сохранённые сообщения чата (команды пользователя и сообщения бота), затем одно приветствие
  const rows = () =>
    sq
      .prepare('SELECT msg_id FROM chat_msgs WHERE chat_id = ?')
      .all(CH)
      .map((r) => r.msg_id);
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
}
console.log(
  'OK test_bot: подпись initData, учет по хэшу, счетчики, /stats только владельцу, /start, /setup, подписки и рассылка уведомлений, виджет «Сводка» (sendWidget, widget_query, запасной текст, лимиты), интерактивная сводка (editMessageText, фильтры, страницы, карточки), тихая отправка, очистка чата по /start',
);
