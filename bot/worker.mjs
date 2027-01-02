// Бот @kalendar_zakonov_bot (15.11.2026): Cloudflare Worker + база D1.
//   POST /tg     — webhook Telegram: /start — приветствие и кнопка «Открыть календарь»; /summary — виджет «Сводка» (sendWidget) и его запросы (widget_query);
//                  /stats — статистика, только владельцу (OWNER_ID); /ideas — идеи читателей, только владельцу (листать и удалять).
//   POST /hit    — мини-приложение при открытии присылает Telegram.WebApp.initData; подпись проверяется по токену бота.
//   POST /visit-ticket + /visit-verified — проверенный визит браузера; /visit оставлен без записи для старых клиентов. /stats раздельно сайт и бот.
//   POST /idea   — текст идеи. С верной initData сохраняются имя и ник, без подписи — «сайт».
//                  Если телефон не достучался до сервера, мини-приложение открывает t.me/…?start=iz… (idea_pack.mjs).
//   GET  /setup  — один раз после деплоя: webhook и меню команд (/stats видно только владельцу). Ключ — секрет webhook.
//   GET  /testnotify — тестовое уведомление «Мои интересы» (законопроекты и законы) владельцу (ключ как у /setup; ym=ГГГГ-ММ, по умолчанию 2026-11).
// Храним только хэш Telegram id (sha256 с солью), без имен. Секреты: BOT_TOKEN, OWNER_ID (wrangler secret put).
import { WIDGET_HTML, menuScreen, answerData, summaryText } from './widget.mjs';
import {
  menuView,
  viewFor,
  fitMsg,
  normPeriod,
  normKind,
  myView,
  myNotifyView,
  yesterdayDot,
  siteUrl,
  setSiteJsVer,
} from './summary.mjs';
import { unpackMyStart } from './my_pack.mjs';
import { unpackIdeaStart } from './idea_pack.mjs';
const SITE = 'https://ruslan7121.github.io/kalendar-zakonov/';
const ORIGIN = 'https://ruslan7121.github.io';
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function hmac(key, data) {
  const k = await crypto.subtle.importKey(
    'raw',
    typeof key === 'string' ? enc.encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
export const webhookSecret = async (token) => hex(await hmac(token, 'webhook')).slice(0, 32);

// Проверка initData мини-приложения: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
// Проверка с причиной отказа: { u, why } — why: nohash | badhash | expired | nouser | ok
export async function checkInitWhy(initData, token, now = Date.now() / 1000) {
  const p = new URLSearchParams(initData || '');
  const hash = p.get('hash');
  if (!hash) return { u: null, why: 'nohash' };
  p.delete('hash');
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const calc = hex(await hmac(await hmac('WebAppData', token), dcs));
  if (calc !== hash) return { u: null, why: 'badhash' };
  if (now - (+p.get('auth_date') || 0) > 86400) return { u: null, why: 'expired' };
  try {
    const u = JSON.parse(p.get('user') || 'null');
    return u && u.id ? { u, why: 'ok' } : { u: null, why: 'nouser' };
  } catch {
    return { u: null, why: 'nouser' };
  }
}
export async function checkInit(initData, token, now = Date.now() / 1000) {
  return (await checkInitWhy(initData, token, now)).u;
}

async function salt(db) {
  const r = await db.prepare('SELECT v FROM meta WHERE k = ?').bind('salt').first();
  if (r) return r.v;
  const v = hex(crypto.getRandomValues(new Uint8Array(16)));
  await db.prepare('INSERT OR IGNORE INTO meta(k, v) VALUES(?, ?)').bind('salt', v).run();
  return (await db.prepare('SELECT v FROM meta WHERE k = ?').bind('salt').first()).v;
}
async function userHash(db, id) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(`${await salt(db)}:${id}`)));
}
export async function record(db, id, src, now = Math.floor(Date.now() / 1000)) {
  const uid = await userHash(db, id);
  await db
    .prepare(
      'INSERT INTO users(uid, first_seen, last_seen, src) VALUES(?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET last_seen = excluded.last_seen',
    )
    .bind(uid, now, now, src)
    .run();
  return uid;
}
// начало суток по Москве (UTC+3)
const dayStart = (now) => {
  const m = now + 3 * 3600;
  return m - (m % 86400) - 3 * 3600;
};
const countUsers = async (db, where, now, table = 'users') => {
  const d = dayStart(now);
  const r = await db
    .prepare(
      `SELECT COUNT(*) AS total, COALESCE(SUM(first_seen >= ?1), 0) AS new_today, COALESCE(SUM(last_seen >= ?1), 0) AS day, COALESCE(SUM(last_seen >= ?2), 0) AS week, COALESCE(SUM(last_seen >= ?3), 0) AS month, MAX(last_seen) AS latest FROM ${table} WHERE ${where}`,
    )
    .bind(d, now - 7 * 86400, now - 30 * 86400)
    .first();
  return {
    ...(where === "src = 'web'" ? { latest: r.latest } : {}),
    total: +r.total,
    new_today: +r.new_today,
    day: +r.day,
    week: +r.week,
    month: +r.month,
  };
};
export async function stats(db, now = Math.floor(Date.now() / 1000)) {
  return {
    link: await countUsers(db, '1', now, 'owner_visits'),
    site: await countUsers(db, "src = 'web'", now),
    verified: await countUsers(db, '1', now, 'verified_visits'),
    legacyToday: +(
      await db
        .prepare('SELECT COUNT(*) AS n FROM verified_visits WHERE legacy=1 AND first_seen>=?')
        .bind(dayStart(now))
        .first()
    ).n,
    bot: await countUsers(db, "src <> 'web'", now),
  };
}
export function statsText(s, now = Date.now()) {
  const t = new Date(now + 3 * 3600 * 1000).toISOString();
  const when = `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}, ${t.slice(11, 16)} МСК`;
  const periods = (x) => [
    `Активные за 7 дней: ${x.week}`,
    `Активные за 30 дней: ${x.month}`,
    `Всего пользователей: ${x.total}`,
  ];
  return [
    `📊 Пользователи — ${when}`,
    '',
    'Сайт · проверенные устройства',
    `Активные за сегодня: ${s.verified.day}`,
    `  • Новые за сегодня: ${s.verified.new_today - s.legacyToday}`,
    `  • Вернулись с прошлых дней: ${s.verified.day - s.verified.new_today}`,
    `  • Ранее учтены, впервые проверены: ${s.legacyToday}`,
    ...periods(s.verified).map((line) => line.replace('пользователей', 'устройств')),
    `Прежний счётчик (не проверен): ${s.site.total}`,
    ...(s.verified.total === 0
      ? ['⚠️ Пока нет подтверждённых визитов. Это не означает, что сайт никто не посещал.']
      : []),
    '',
    'Бот',
    `Новые за сегодня: ${s.bot.new_today}`,
    `Активные за сегодня: ${s.bot.day}`,
    ...periods(s.bot),
  ].join('\n');
}
// кнопки под /stats: обновить цифры в том же сообщении или открыть сводку дня
export const statsKb = () => ({
  inline_keyboard: [
    [
      { text: 'Обновить', callback_data: 'st:r' },
      { text: 'Сводка дня', callback_data: 'st:s' },
    ],
  ],
});

// ---- Уведомления (21.11.2026) ----
// POST /sub  — мини-приложение присылает {initData, w, t, prefs, sets}; sets — наборы «Моих интересов» (таблица my_sets, ниже); подписка по меткам «Для кого» (w) и «Тема» (t); метки двух групп работают вместе. Хранится chat_id (только у подписавшихся), метки и настройки.
// cron (каждые 15 минут) — берёт feed/events.json сайта и пишет подписчикам: результат рассмотрения законопроекта (чтение, итог, суть), новый закон в «Вступают в силу», закон вступает в силу завтра. Тихие часы настраиваются.
const HM = /^(\d\d):(\d\d)$/;
const mins = (v, d) => {
  const m = HM.exec(v || '');
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : d;
};
// тихие часы: с qs до qe по времени пользователя (tz — смещение от UTC в минутах; по умолчанию Москва); qs = qe — тихих часов нет
export const quietNow = (now, p = {}) => {
  const tz = Number.isFinite(p.tz) ? Math.max(-720, Math.min(840, p.tz)) : 180;
  const m = (((Math.floor(now / 60000) + tz) % 1440) + 1440) % 1440;
  const a = mins(p.qs, 22 * 60),
    b = mins(p.qe, 8 * 60);
  if (a === b) return false;
  return a < b ? m >= a && m < b : m >= a || m < b;
};
const KINDS = ['vote', 'new', 'soon'];
// какие события отправить подписчику: включённый вид, пересечение меток, не раньше подписки, ещё не отправлено, не в тихие часы; не больше 5 за раз
export function pickEvents(events, sub, now, sent = new Set()) {
  if ((!sub.w.length && !sub.t.length) || (sub.prefs.quiet && quietNow(now, sub.prefs))) return [];
  // как в приложении: внутри группы достаточно любой метки, между группами «Для кого» и «Тема» нужны обе
  const ok = (e) =>
    (!sub.w.length || (e.tw || []).some((g) => sub.w.includes(g))) &&
    (!sub.t.length || (e.tt || []).some((g) => sub.t.includes(g)));
  return events
    .filter(
      (e) => KINDS.includes(e.k) && sub.prefs[e.k] && e.ts <= now && e.ts >= sub.since && !sent.has(e.id) && ok(e),
    )
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 5);
}
const esc = (x) =>
  String(x ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
export function eventText(e, sub) {
  const mine = [...(e.tw || []), ...(e.tt || [])].filter((g) => sub.w.includes(g) || sub.t.includes(g));
  const tail = mine.length ? `\n\n★ ${esc(mine.join(', '))}` : '';
  if (e.k === 'vote') {
    const z = Array.isArray(e.z) ? `\nЗа ${+e.z[0] || 0}, против ${+e.z[1] || 0}, воздержались ${+e.z[2] || 0}` : '';
    return `🗳 Рассмотрение законопроекта\n\n<b>${esc(String(e.t).slice(0, 200))}</b>\n${esc(e.r || 'Чтение')}: ${e.ok ? '✅ принят' : '❌ отклонён'}${z}${e.x ? `\n\n${esc(String(e.x).slice(0, 280))}` : ''}${tail}`;
  }
  if (e.k === 'new')
    return `🆕 Новый закон в «Вступают в силу»\n\n<b>${esc(String(e.t).slice(0, 200))}</b>${e.due ? `\nВступает в силу: ${esc(e.due)}` : ''}${e.x ? `\n\n${esc(String(e.x).slice(0, 280))}` : ''}${tail}`;
  return `⏰ Завтра вступает в силу\n\n<b>${esc(String(e.t).slice(0, 200))}</b>${e.x ? `\n${esc(String(e.x).slice(0, 220))}` : ''}${tail}`;
}
const cleanTags = (a) =>
  Array.isArray(a)
    ? [...new Set(a.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, 60)
    : [];
export async function saveSub(db, id, body, now = Math.floor(Date.now() / 1000)) {
  const w = cleanTags(body.w);
  const t = cleanTags(body.t);
  const p = body.prefs || {};
  const prefs = {
    vote: !!p.vote,
    new: !!p.new,
    soon: !!p.soon,
    quiet: p.quiet !== false,
    qs: mins(p.qs, -1) >= 0 ? p.qs : '22:00',
    qe: mins(p.qe, -1) >= 0 ? p.qe : '08:00',
    tz: Number.isFinite(p.tz) ? Math.max(-720, Math.min(840, Math.round(p.tz))) : 180,
  };
  if ((!w.length && !t.length) || !(prefs.vote || prefs.new || prefs.soon)) {
    await db.prepare('DELETE FROM subs WHERE chat_id = ?').bind(id).run();
    await db.prepare('DELETE FROM sent WHERE chat_id = ?').bind(id).run();
    return false;
  }
  await db
    .prepare(
      'INSERT INTO subs(chat_id, tags, prefs, since, updated) VALUES(?, ?, ?, ?, ?) ON CONFLICT(chat_id) DO UPDATE SET tags = excluded.tags, prefs = excluded.prefs, updated = excluded.updated',
    )
    .bind(id, JSON.stringify({ w, t }), JSON.stringify(prefs), now, now)
    .run();
  return true;
}
// ---- «Мои интересы» (03.12.2026): наборы пользователя для экрана «⭐️ Мои интересы» в сводке ----
// POST /sub присылает sets: [{w, t, c, on}] (до 10; метки трёх групп «Фильтров»). Хранятся в отдельной таблице my_sets (chat_id = id пользователя в Telegram),
// таблица создаётся лениво (CREATE TABLE IF NOT EXISTS) — боевая D1 kalendar-stats не ломается, subs (уведомления) не меняется. Нет наборов — строка удаляется.
let setsReady = false;
async function ensureSets(db) {
  if (setsReady) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS my_sets (chat_id INTEGER PRIMARY KEY, sets TEXT NOT NULL, updated INTEGER NOT NULL)',
    )
    .run();
  // period / notify / last_notified добавляются лениво (в боевой таблице их может не быть); повторное добавление — ошибка, её игнорируем
  try {
    await db.prepare("ALTER TABLE my_sets ADD COLUMN period TEXT NOT NULL DEFAULT 'm'").run();
  } catch {}
  try {
    await db.prepare('ALTER TABLE my_sets ADD COLUMN notify INTEGER NOT NULL DEFAULT 1').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE my_sets ADD COLUMN kind TEXT NOT NULL DEFAULT 'b'").run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE my_sets ADD COLUMN last_notified TEXT NOT NULL DEFAULT ''").run();
  } catch {}
  setsReady = true;
}
export const cleanSets = (a) =>
  (Array.isArray(a) ? a : [])
    .filter((x) => x && typeof x === 'object')
    .map((x) => ({ w: cleanTags(x.w), t: cleanTags(x.t), c: cleanTags(x.c), on: !!x.on }))
    .filter((x) => x.w.length + x.t.length + x.c.length > 0)
    .slice(0, 10);
export async function saveSets(db, id, sets, now = Math.floor(Date.now() / 1000)) {
  await ensureSets(db);
  const ss = cleanSets(sets);
  id = Number(id);
  if (!ss.length) {
    await db.prepare('DELETE FROM my_sets WHERE chat_id = ?').bind(id).run();
    return 0;
  }
  await db
    .prepare(
      'INSERT INTO my_sets(chat_id, sets, updated) VALUES(?, ?, ?) ON CONFLICT(chat_id) DO UPDATE SET sets = excluded.sets, updated = excluded.updated',
    )
    .bind(id, JSON.stringify(ss), now)
    .run();
  return ss.length;
}
// наборы и период пользователя: { sets, period }; нет строки или ошибка D1 — пустые наборы и период m (ошибка пишется в лог, не молча)
export async function loadMy(db, id) {
  const none = { sets: [], period: 'm', notify: 1, kind: 'b' };
  if (!db || !id) return none;
  try {
    await ensureSets(db);
    const r = await db
      .prepare('SELECT sets, period, notify, kind FROM my_sets WHERE chat_id = ?')
      .bind(Number(id))
      .first();
    return r
      ? {
          sets: cleanSets(JSON.parse(r.sets)),
          period: normPeriod(r.period),
          kind: normKind(r.kind),
          notify: Number(r.notify) === 0 ? 0 : 1,
        }
      : none;
  } catch (e) {
    console.error('loadMy failed:', String(e));
    return none;
  }
}
export const loadSets = async (db, id) => (await loadMy(db, id)).sets;
export async function savePeriod(db, id, period) {
  try {
    await ensureSets(db);
    await db.prepare('UPDATE my_sets SET period = ? WHERE chat_id = ?').bind(normPeriod(period), Number(id)).run();
  } catch (e) {
    console.error('savePeriod failed:', String(e));
  }
}
// режим «Законопроекты · Законы» в «⭐️ Мои интересы» (b — законопроекты, l — законы)
export async function saveKind(db, id, kind) {
  try {
    await ensureSets(db);
    await db.prepare('UPDATE my_sets SET kind = ? WHERE chat_id = ?').bind(normKind(kind), Number(id)).run();
  } catch (e) {
    console.error('saveKind failed:', String(e));
  }
}
export async function toggleNotify(db, id) {
  try {
    await ensureSets(db);
    const my = await loadMy(db, id);
    const next = my.notify ? 0 : 1;
    await db.prepare('UPDATE my_sets SET notify = ? WHERE chat_id = ?').bind(next, Number(id)).run();
    return next;
  } catch (e) {
    console.error('toggleNotify failed:', String(e));
    return 1;
  }
}
// утренняя рассылка «Мои интересы»: вчера (или opts.scope); без совпадений и при notify=0 не пишем; last_notified защищает от повтора за ту же дату (opts.force — без этой защиты, для теста)
export async function notifyMy(env, sum, now = Date.now(), send, opts = {}) {
  if (!env.DB || !sum) return 0;
  await ensureSets(env.DB);
  const scope = opts.scope || { day: yesterdayDot(now) };
  const key = scope.day || scope.ym || '';
  const rows =
    (await env.DB.prepare('SELECT chat_id, sets, notify, last_notified FROM my_sets LIMIT 2000').all()).results || [];
  let n = 0;
  for (const r of rows) {
    if (opts.onlyChat && Number(r.chat_id) !== Number(opts.onlyChat)) continue;
    if (!opts.force && Number(r.notify) === 0) continue;
    if (!opts.force && key && r.last_notified === key) continue;
    let sets;
    try {
      sets = cleanSets(JSON.parse(r.sets));
    } catch {
      continue;
    }
    const v = myNotifyView(sum, { sets, notify: Number(r.notify) === 0 ? 0 : 1 }, scope);
    if (!v.hits) continue;
    const res = await send({
      chat_id: r.chat_id,
      text: v.text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      disable_notification: false,
      reply_markup: { inline_keyboard: v.kb },
    });
    if (res && res.ok) {
      if (key)
        await env.DB.prepare('UPDATE my_sets SET last_notified = ? WHERE chat_id = ?').bind(key, r.chat_id).run();
      n++;
    } else if (res && (res.error_code === 403 || res.error_code === 400)) {
      await env.DB.prepare('UPDATE my_sets SET notify = 0 WHERE chat_id = ?').bind(r.chat_id).run();
    }
  }
  return n;
}
export const MY_NOTIFY_CRON = '30 5 * * *';
export async function notify(env, events, now = Date.now(), send) {
  const subs = (await env.DB.prepare('SELECT chat_id, tags, prefs, since FROM subs LIMIT 2000').all()).results || [];
  let n = 0;
  for (const s of subs) {
    const tg0 = JSON.parse(s.tags);
    const sub = { w: tg0.w || [], t: tg0.t || [], prefs: JSON.parse(s.prefs), since: s.since * 1000 };
    const sent = new Set(
      ((await env.DB.prepare('SELECT ev FROM sent WHERE chat_id = ?').bind(s.chat_id).all()).results || []).map(
        (r) => r.ev,
      ),
    );
    for (const e of pickEvents(events, sub, now, sent)) {
      const btn =
        e.u && e.u.startsWith(SITE)
          ? {
              text: e.k === 'vote' ? 'Открыть карточку' : e.k === 'new' ? 'Открыть закон' : 'Открыть в календаре',
              web_app: { url: e.u },
            }
          : { text: 'Открыть', url: e.u };
      const r = await send({
        chat_id: s.chat_id,
        text: eventText(e, sub),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: e.u ? [[btn]] : [] },
      });
      if (r && r.ok) {
        await env.DB.prepare('INSERT OR IGNORE INTO sent(chat_id, ev, ts) VALUES(?, ?, ?)')
          .bind(s.chat_id, e.id, Math.floor(now / 1000))
          .run();
        n++;
      } else if (r && (r.error_code === 403 || r.error_code === 400)) {
        await env.DB.prepare('DELETE FROM subs WHERE chat_id = ?').bind(s.chat_id).run();
        break;
      } // бот заблокирован или чат недоступен
    }
  }
  await env.DB.prepare('DELETE FROM sent WHERE ts < ?')
    .bind(Math.floor(now / 1000) - 30 * 86400)
    .run();
  return n;
}
// 03.12.2026: все исходящие сообщения — без звука (disable_notification), ответы на нажатия кнопок — без текста и алертов
const SILENT = new Set(['sendMessage', 'sendWidget']);
const tg = (env, method, body) =>
  fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(SILENT.has(method) ? { disable_notification: true, ...body } : body),
  })
    .then((r) => r.json())
    .catch((e) => ({ ok: false, error: String(e) }));

// ---- Учёт сообщений чата (03.12.2026): в личном чате команда и кнопка стирают верхние сообщения ----
// chat_msgs(chat_id, msg_id, ts) — id сообщений бота и команд пользователя, только личные чаты. Таблица создаётся лениво (CREATE TABLE IF NOT EXISTS).
// 04.12.2026: так делает не только /start. У кнопки остаётся её сообщение (его правят), остальные сохранённые выше удаляются. Команда оставляет один новый ответ.
let msgsReady = false;
async function ensureMsgs(db) {
  if (msgsReady) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS chat_msgs (chat_id INTEGER NOT NULL, msg_id INTEGER NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (chat_id, msg_id))',
    )
    .run();
  msgsReady = true;
}
export async function trackMsg(env, chatId, msgId, now = Date.now()) {
  if (!env.DB || !(Number(chatId) > 0) || !msgId) return;
  try {
    await ensureMsgs(env.DB);
    await env.DB.prepare('INSERT OR REPLACE INTO chat_msgs (chat_id, msg_id, ts) VALUES (?, ?, ?)')
      .bind(chatId, msgId, Math.floor(now / 1000))
      .run();
  } catch {}
}
// отправка сообщения боту в личный чат с учётом id; возвращает ответ API
export async function sendTracked(env, body) {
  const r = await tg(env, 'sendMessage', body);
  if (r && r.ok && r.result) await trackMsg(env, body.chat_id, r.result.message_id);
  return r;
}
// удалить сохранённые сообщения чата, кроме keep (сообщение кнопки, которое остаётся на экране).
// Пачками по 100 (deleteMessages), при отказе — по одному; ошибки (старше 48 ч, уже удалено) молча игнорируются.
export async function clearChat(env, chatId, keep = 0) {
  if (!env.DB || !(Number(chatId) > 0)) return 0;
  const keepId = Number(keep) || 0;
  let ids = [];
  try {
    await ensureMsgs(env.DB);
    ids = ((await env.DB.prepare('SELECT msg_id FROM chat_msgs WHERE chat_id = ?').bind(chatId).all()).results || [])
      .map((r) => r.msg_id)
      .filter((id) => Number(id) !== keepId);
  } catch {}
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const r = await tg(env, 'deleteMessages', { chat_id: chatId, message_ids: part });
    if (!r || !r.ok) for (const id of part) await tg(env, 'deleteMessage', { chat_id: chatId, message_id: id });
  }
  try {
    if (keepId)
      await env.DB.prepare('DELETE FROM chat_msgs WHERE chat_id = ? AND msg_id != ?').bind(chatId, keepId).run();
    else {
      await env.DB.prepare('DELETE FROM chat_msgs WHERE chat_id = ?').bind(chatId).run();
      await env.DB.prepare('DELETE FROM meta WHERE k = ?').bind(`sm${chatId}`).run();
    }
    await env.DB.prepare('DELETE FROM chat_msgs WHERE ts < ?')
      .bind(Math.floor(Date.now() / 1000) - 30 * 86400)
      .run();
  } catch {}
  return ids.length;
}
const WELCOME =
  'Что приняла Госдума и кого это коснется — каждый день, простым языком.\n\nГолосования по фракциям, суть законопроектов, законы, вступающие в силу. Только официальные источники.';
const welcomeKb = () => ({
  inline_keyboard: [
    [{ text: '📅 Открыть календарь', web_app: { url: siteUrl() } }],
    [{ text: '📋 Сводка', callback_data: 'sum:menu' }],
  ],
});
const sendWelcome = (env, chatId) => sendTracked(env, { chat_id: chatId, text: WELCOME, reply_markup: welcomeKb() });
const cors = {
  'access-control-allow-origin': ORIGIN,
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

// 03.12.2026: «Сводка» — HTML-виджет Telegram (sendWidget, Bot API 10.4; bot/widget.mjs). Данные — feed/summary.json сайта (реальные данные календаря).
// Виджет без сети: экраны отдаются в ответ на widget_query (answerWidgetQuery, ≤1024 байт). Если sendWidget недоступен (старый клиент, не личный чат,
// ошибка API) — ошибка в лог и текстовая сводка с теми же живыми данными. Нет данных сайта — честное сообщение, без заглушек.
const OPEN_APP = () => ({ inline_keyboard: [[{ text: '📅 Открыть календарь', web_app: { url: siteUrl() } }]] });
export async function loadSummary(fetchFn = fetch) {
  try {
    const r = await fetchFn(`${SITE}feed/summary.json`, { cf: { cacheTtl: 120 } });
    if (!r || !r.ok) return null;
    const j = await r.json();
    if (!(j && j.v === 1 && Array.isArray(j.laws))) return null;
    try {
      const vr = await fetchFn(`${SITE}version.json`, { cf: { cacheTtl: 60 } });
      if (vr && vr.ok) {
        const vj = await vr.json();
        const h = vj && String(vj.js || '').replace(/^app\.|\.js$/g, '');
        if (h) setSiteJsVer(h);
      }
    } catch {}
    return j;
  } catch {
    return null;
  }
}
const widgetOn = (env) => env.WIDGET_ENABLED === '1'; // WIDGET_ENABLED = false: sendWidget сейчас не используется
const MSG_OPTS = { parse_mode: 'HTML', link_preview_options: { is_disabled: true } };
const UNAVAILABLE = () => ({
  text: 'Сводка сейчас недоступна: данные календаря не загрузились. Попробуйте позже или откройте календарь.',
  kb: [
    [{ text: '🔄 Повторить', callback_data: 'sum:home' }],
    [{ text: '📱 Открыть календарь', web_app: { url: siteUrl() } }],
  ],
});
// показать экран в том же сообщении (editMessageText); если править нельзя (сообщение удалено) — новое тихое сообщение
export async function showView(env, chatId, msgId, v) {
  const body = {
    chat_id: chatId,
    text: fitMsg(v.text).slice(0, 4096),
    ...MSG_OPTS,
    reply_markup: { inline_keyboard: v.kb },
  };
  if (msgId) {
    const r = await tg(env, 'editMessageText', { ...body, message_id: msgId });
    if (r && (r.ok || /not modified/i.test(r.description || ''))) return msgId;
    console.error(
      'editMessageText failed:',
      JSON.stringify({ code: r && r.error_code, description: r && r.description }),
    );
  }
  const r = await sendTracked(env, body);
  return r && r.ok ? r.result?.message_id || 0 : 0;
}
// /summary, «Сводка»: старая сводка удаляется, приходит одна свежая тихая; editId — превратить это сообщение в сводку (кнопка «📋 Сводка» из /start)
export async function sendSummary(env, chatId, now = Date.now(), editId = 0) {
  const sum = await loadSummary();
  if (widgetOn(env)) return sendWidgetSummary(env, chatId, now, sum);
  const v = sum ? menuView(sum, now, await loadMy(env.DB, chatId)) : UNAVAILABLE();
  if (!editId && env.DB) {
    try {
      const old = await env.DB.prepare('SELECT v FROM meta WHERE k = ?').bind(`sm${chatId}`).first();
      if (old) await tg(env, 'deleteMessage', { chat_id: chatId, message_id: +old.v });
    } catch {}
  }
  const id = await showView(env, chatId, editId, v);
  if (id && env.DB) {
    try {
      await env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)').bind(`sm${chatId}`, String(id)).run();
    } catch {}
  }
  return sum ? 'inline' : 'none';
}
async function sendWidgetSummary(env, chatId, now, sum) {
  if (!sum) {
    await tg(env, 'sendMessage', {
      chat_id: chatId,
      text: 'Сводка сейчас недоступна: данные календаря не загрузились. Попробуйте позже или откройте календарь.',
      reply_markup: OPEN_APP(),
    });
    return 'none';
  }
  const r = await tg(env, 'sendWidget', {
    chat_id: chatId,
    html: WIDGET_HTML,
    chat_data: JSON.stringify(menuScreen(sum, now)),
    allow_queries: true,
  });
  if (r && r.ok) return 'widget';
  const err = JSON.stringify({ code: r && r.error_code, description: r && (r.description || r.error) });
  console.error('sendWidget failed:', err);
  // ошибка остаётся в meta и в логе Cloudflare, в /stats не показывается
  try {
    if (env.DB)
      await env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)')
        .bind('last_widget_err', `${new Date(now).toISOString()} ${err}`)
        .run();
  } catch {}
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text: summaryText(sum, now),
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: OPEN_APP(),
  });
  return 'text';
}
// запрос виджета (TelegramWidget.request): экран собирается из свежих данных и уходит в answerWidgetQuery; на каждый запрос — ответ (иначе у виджета TIMEOUT)
export async function handleWidgetQuery(env, wq, now = Date.now()) {
  if (!wq || !wq.id) return;
  const sum = await loadSummary();
  const r = await tg(env, 'answerWidgetQuery', {
    widget_query_id: wq.id,
    data: answerData(String(wq.data || '').slice(0, 64), sum, now),
  });
  if (!r || !r.ok)
    console.error(
      'answerWidgetQuery failed:',
      JSON.stringify({ code: r && r.error_code, description: r && r.description }),
    );
}
// ---- Идеи читателей (04.12.2026): карточка владельцу, листать ← → и удалять. Имя и ник хранятся только здесь. ----
const IDEA_MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
let ideasReady = false;
async function ensureIdeas(db) {
  if (ideasReady || !db) return;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, text TEXT NOT NULL, uid INTEGER, username TEXT, name TEXT, src TEXT NOT NULL DEFAULT 'web')",
    )
    .run();
  ideasReady = true;
}
const escHtml = (x) =>
  String(x)
    .replace(/&/g, '&' + 'amp;')
    .replace(/</g, '&' + 'lt;')
    .replace(/>/g, '&' + 'gt;');
const cleanIdeaUser = (u) => {
  const s = String((u && u.username) || '').replace(/^@/, '');
  return /^[A-Za-z0-9_]{4,32}$/.test(s) ? s : '';
};
const cleanIdeaName = (u) =>
  [u && u.first_name, u && u.last_name]
    .filter(Boolean)
    .join(' ')
    .replace(/[\u0000-\u001F]/g, '')
    .trim()
    .slice(0, 80);
export function ideaWhen(ts) {
  const t = new Date(Number(ts) * 1000 + 3 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${t.getUTCDate()} ${IDEA_MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}, ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`;
}
export function ideaFrom(row) {
  if (!row || !row.uid) return 'От кого: сайт';
  const name = escHtml(String(row.name || '').trim() || 'Пользователь');
  const user = String(row.username || '').replace(/^@/, '');
  if (/^[A-Za-z0-9_]{4,32}$/.test(user))
    return `От кого: ${name} (<a href="https://t.me/${user}">@${escHtml(user)}</a>)`;
  const id = Number(row.uid);
  if (id > 0) return `От кого: <a href="tg://user?id=${id}">${name}</a>`;
  return `От кого: ${name}`;
}
export function ideaCard(row, index, total) {
  const head = total > 1 ? `${index} из ${total}\n\n` : '';
  const text = `${head}${ideaFrom(row)}\n${ideaWhen(row.ts)}\n\n${escHtml(row.text)}`;
  const kb = [];
  if (index > 1) kb.push({ text: '←', callback_data: `idea:p:${row.id}` });
  kb.push({ text: 'Удалить', callback_data: `idea:d:${row.id}` });
  if (index < total) kb.push({ text: '→', callback_data: `idea:n:${row.id}` });
  return { text, kb: [kb] };
}
async function ideaPos(db, id) {
  await ensureIdeas(db);
  const total = +((await db.prepare('SELECT COUNT(*) AS n FROM ideas').first()) || {}).n;
  const index = +((await db.prepare('SELECT COUNT(*) AS n FROM ideas WHERE id <= ?').bind(id).first()) || {}).n;
  return { index, total };
}
async function ideaNeighbor(db, id, dir) {
  await ensureIdeas(db);
  if (dir === 'n') return db.prepare('SELECT * FROM ideas WHERE id > ? ORDER BY id LIMIT 1').bind(id).first();
  return db.prepare('SELECT * FROM ideas WHERE id < ? ORDER BY id DESC LIMIT 1').bind(id).first();
}
export async function saveIdea(db, fields, now = Math.floor(Date.now() / 1000)) {
  await ensureIdeas(db);
  const text = String((fields && fields.text) || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, 1000);
  if (!text) return { ok: false, why: 'empty' };
  const hour = +(
    (await db
      .prepare('SELECT COUNT(*) AS n FROM ideas WHERE ts >= ?')
      .bind(now - 3600)
      .first()) || {}
  ).n;
  if (hour >= 30) return { ok: false, why: 'limit' };
  if (fields.uid) {
    const soon = +(
      (await db
        .prepare('SELECT COUNT(*) AS n FROM ideas WHERE uid = ? AND ts >= ?')
        .bind(fields.uid, now - 20)
        .first()) || {}
    ).n;
    if (soon) return { ok: false, why: 'soon' };
  }
  const info = await db
    .prepare('INSERT INTO ideas(ts, text, uid, username, name, src) VALUES(?, ?, ?, ?, ?, ?)')
    .bind(now, text, fields.uid || null, fields.username || null, fields.name || null, fields.src || 'web')
    .run();
  const id = Number((info && (info.lastInsertRowid || (info.meta && info.meta.last_row_id))) || 0);
  const row = id
    ? await db.prepare('SELECT * FROM ideas WHERE id = ?').bind(id).first()
    : await db.prepare('SELECT * FROM ideas ORDER BY id DESC LIMIT 1').first();
  return { ok: true, row };
}
async function showIdea(env, chatId, messageId, row) {
  if (!row) {
    const text = 'Идей пока нет.';
    if (messageId)
      await tg(env, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text,
        reply_markup: { inline_keyboard: [] },
      });
    else await sendTracked(env, { chat_id: chatId, text });
    return;
  }
  const pos = await ideaPos(env.DB, row.id);
  const card = ideaCard(row, pos.index, pos.total);
  const body = {
    chat_id: chatId,
    text: card.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: card.kb },
  };
  if (!messageId) return sendTracked(env, body);
  const r = await tg(env, 'editMessageText', { ...body, message_id: messageId });
  if (!r || !r.ok) await sendTracked(env, body);
}
async function handleIdeaCallback(env, cq) {
  if (String(cq.from?.id || '') !== String(env.OWNER_ID)) {
    await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
    return;
  }
  const m = /^idea:([pnd]):(\d+)$/.exec(String(cq.data || ''));
  const chatId = cq.message?.chat?.id;
  const msgId = cq.message?.message_id;
  if (!m || !chatId || !msgId) {
    await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
    return;
  }
  const dir = m[1];
  const id = Number(m[2]);
  if (dir === 'd') {
    const next = await ideaNeighbor(env.DB, id, 'n');
    const prev = await ideaNeighbor(env.DB, id, 'p');
    await ensureIdeas(env.DB);
    await env.DB.prepare('DELETE FROM ideas WHERE id = ?').bind(id).run();
    await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Удалено' });
    const show = next || prev;
    if (!show) {
      await tg(env, 'editMessageText', {
        chat_id: chatId,
        message_id: msgId,
        text: 'Идей больше нет.',
        reply_markup: { inline_keyboard: [] },
      });
      return;
    }
    await showIdea(env, chatId, msgId, show);
    return;
  }
  const nb = await ideaNeighbor(env.DB, id, dir);
  if (!nb) {
    await tg(env, 'answerCallbackQuery', {
      callback_query_id: cq.id,
      text: dir === 'p' ? 'Раньше идей нет' : 'Дальше идей нет',
    });
    return;
  }
  await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
  await showIdea(env, chatId, msgId, nb);
}
async function notifyIdea(env, row) {
  if (!env.OWNER_ID || !row) return;
  const pos = await ideaPos(env.DB, row.id);
  const card = ideaCard(row, pos.index, pos.total);
  await sendTracked(env, {
    chat_id: Number(env.OWNER_ID),
    text: card.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    disable_notification: false,
    reply_markup: { inline_keyboard: card.kb },
  });
}
async function handleCallback(env, cq, now = Date.now()) {
  const data = String(cq.data || '');
  if (data.startsWith('idea:')) return handleIdeaCallback(env, cq);
  const chatId = cq.message?.chat?.id;
  // тихий ответ на нажатие: без текста и алерта
  await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
  if (!chatId || data === 's:n') return;
  const msgId = cq.message.message_id;
  // st:r — «Обновить» под /stats: те же цифры заново, сообщение не множится
  if (data === 'st:r') {
    if (String(cq.from?.id || '') !== String(env.OWNER_ID)) return;
    const text = statsText(await stats(env.DB));
    const body = { chat_id: chatId, text, reply_markup: statsKb() };
    const r = await tg(env, 'editMessageText', { ...body, message_id: msgId });
    if (!r || (!r.ok && !/not modified/i.test((r && r.description) || ''))) await sendTracked(env, body);
    return;
  }
  // st:s — «Сводка дня»: это сообщение становится сводкой
  if (data === 'st:s') {
    await sendSummary(env, chatId, now, msgId);
    return;
  }
  // sum:menu — кнопка «📋 Сводка» из /start: это сообщение превращается в сводку; прочие sum:* — экраны сводки
  if (data === 'sum:menu') {
    await sendSummary(env, chatId, now, msgId);
    return;
  }
  // sum:home / sum:plenary / sum:organs и кнопки старых сообщений (s:*) — правка того же сообщения; старые коды ведут на обложку
  if (!/^(sum:|s:)/.test(data)) return;
  const sum = await loadSummary();
  // sum:my — наборы «Моих интересов» этого пользователя (в личном чате id пользователя = id чата)
  const uid = cq.from?.id || chatId;
  if (data === 'sum:my:ntf') await toggleNotify(env.DB, uid);
  const mp = /^sum:my:([dwm])$/.exec(data);
  if (mp) await savePeriod(env.DB, uid, mp[1]);
  const mk = /^sum:my:k([bl])$/.exec(data);
  if (mk) await saveKind(env.DB, uid, mk[1]);
  const ctx = /^(sum:|s:)/.test(data) ? await loadMy(env.DB, uid) : {};
  const v = sum ? viewFor(data, sum, now, ctx) || menuView(sum, now) : UNAVAILABLE();
  const id = await showView(env, chatId, msgId, v);
  if (id && env.DB) {
    try {
      await env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)').bind(`sm${chatId}`, String(id)).run();
    } catch {}
  }
}

// тестовое уведомление владельцу за период (по умолчанию ноябрь 2026): без last_notified, чтобы штатная утренняя рассылка не сбилась
export async function sendTestMyNotify(env, chatId, scope = { ym: '2026-11' }, send) {
  const sum = await loadSummary();
  if (!sum) {
    if (send)
      await send({
        chat_id: chatId,
        text: 'Сводка сейчас недоступна: данные календаря не загрузились. Попробуйте позже.',
      });
    return { ok: false, sent: 0, reason: 'no-data' };
  }
  const my = await loadMy(env.DB, chatId);
  const when = scope.ym === '2026-11' ? 'за ноябрь 2026' : '';
  if (!my.sets.length) {
    if (send)
      await send({
        chat_id: chatId,
        text: 'Сначала сохраните наборы «Моих интересов» в приложении — затем повторите /testnotify.',
      });
    return { ok: true, sent: 0, reason: 'no-sets' };
  }
  const v = myNotifyView(sum, my, scope);
  if (!v.hits) {
    if (send)
      await send({
        chat_id: chatId,
        text: `По вашим интересам ${when || 'за этот период'} совпадений нет.`,
      });
    return { ok: true, sent: 0, reason: 'no-hits', sets: my.sets.length };
  }
  const r = await send({
    chat_id: chatId,
    text: v.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    disable_notification: false,
    reply_markup: { inline_keyboard: v.kb },
  });
  return {
    ok: !!(r && r.ok),
    sent: r && r.ok ? 1 : 0,
    hits: v.hits,
    bills: v.bills,
    laws: v.laws,
    sets: my.sets.length,
  };
}

// Визит после реального взаимодействия: выдача краткоживущего билета, затем подтверждение.
// Origin/UA — фильтры, не доказательство человека. Дневной лимит только для новых ID;
// ранее подтвержденные устройства не ограничиваются общей сетью.
const NEW_PER_NETWORK_DAY = 12;
const VISIT_WAIT = 3;
const VISIT_TTL = 15 * 60;
function visitNetwork(req) {
  const ip = (req.headers.get('cf-connecting-ip') || '').replace(/^::ffff:(?=[0-9.]+$)/i, '');
  if (!ip || !/^[0-9a-f:.]+$/i.test(ip)) return null;
  if (!ip.includes(':')) return ip;
  // IPv6 /64: смена временного адреса в одной сети не обходит лимит.
  const [left, right] = ip.toLowerCase().split('::');
  const l = left ? left.split(':') : [],
    r = right ? right.split(':') : [];
  const parts = right === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r];
  if (parts.length !== 8 || parts.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return null;
  return parts
    .slice(0, 4)
    .map((x) => x.padStart(4, '0'))
    .join(':');
}
async function verifiedVisit(req, env, url, now) {
  const fail = (status) => new Response(null, { status, headers: cors });
  const network = visitNetwork(req);
  const ua = req.headers.get('user-agent') || '';
  const mode = req.headers.get('sec-fetch-mode');
  if (
    req.headers.get('origin') !== ORIGIN ||
    !network ||
    !ua ||
    /bot|crawler|spider|headless|curl|python|wget|httpclient/i.test(ua) ||
    (mode && mode !== 'cors') ||
    req.cf?.botManagement?.verifiedBot ||
    (req.cf?.botManagement?.score > 0 && req.cf.botManagement.score < 10)
  )
    return fail(403);
  const body = (await req.text()).trim();
  if (body.length > 160) return fail(400);
  const [id, ticket, extra] = body.split(' ');
  if (!/^[a-zA-Z0-9_-]{16,64}$/.test(id) || extra !== undefined) return fail(400);
  const secret = await salt(env.DB);
  const day = dayStart(now);
  const net = hex(await hmac(secret, `visit-net:${day}:${network}`));
  const signature = async (issued) => hex(await hmac(secret, `visit-v2:${id}:${net}:${issued}`));
  if (url.pathname === '/visit-ticket') {
    if (ticket !== undefined) return fail(400);
    return new Response(`${now}.${await signature(now)}`, { headers: { ...cors, 'Cache-Control': 'no-store' } });
  }
  const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(ticket || '');
  if (!match) return fail(400);
  const issued = Number(match[1]);
  if (
    dayStart(issued) !== day ||
    now - issued < VISIT_WAIT ||
    now - issued > VISIT_TTL ||
    match[2] !== (await signature(issued))
  )
    return fail(403);
  const uid = await userHash(env.DB, `web:${id}`);
  // Одна SQL-команда: параллельные новые ID не могут превысить лимит.
  await env.DB.prepare(
    `INSERT INTO verified_visits(uid,first_seen,last_seen,legacy,first_net)
     SELECT ?1,?2,?2,EXISTS(SELECT 1 FROM users WHERE uid=?1 AND src='web' AND first_seen<?3),?4
     WHERE EXISTS(SELECT 1 FROM verified_visits WHERE uid=?1)
        OR (SELECT COUNT(*) FROM verified_visits WHERE first_net=?4)< ?5
     ON CONFLICT(uid) DO UPDATE SET last_seen=MAX(last_seen,excluded.last_seen)`,
  )
    .bind(uid, now, day, net, NEW_PER_NETWORK_DAY)
    .run();
  if (!(await env.DB.prepare('SELECT uid FROM verified_visits WHERE uid=?').bind(uid).first())) return fail(429);
  if (url.searchParams.get('ref') === 'owner') {
    await env.DB.prepare(
      'INSERT INTO owner_visits(uid,first_seen,last_seen) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET last_seen=MAX(last_seen,excluded.last_seen)',
    )
      .bind(uid, now, now)
      .run();
  }
  return fail(204);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/hit') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (req.method !== 'POST') return new Response('method', { status: 405, headers: cors });
      const u = await checkInit((await req.text()).slice(0, 4096), env.BOT_TOKEN);
      if (u && !u.is_bot) await record(env.DB, String(u.id), 'app');
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === '/visit-ticket' || url.pathname === '/visit-verified') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (req.method !== 'POST') return new Response(null, { status: 405, headers: cors });
      return verifiedVisit(req, env, url, Math.floor(Date.now() / 1000));
    }
    if (url.pathname === '/visit' || url.pathname === '/visit-status' || url.pathname === '/visit-status-v2') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (req.method !== 'POST') return new Response('method', { status: 405, headers: cors });
      const id = (await req.text()).trim().slice(0, 80);
      if (!/^[a-zA-Z0-9_-]{16,64}$/.test(id)) return new Response('bad', { status: 400, headers: cors });
      const now = Math.floor(Date.now() / 1000);
      if (url.pathname !== '/visit') {
        const uid = await userHash(env.DB, `web:${id}`);
        const row = await env.DB.prepare(
          url.pathname === '/visit-status-v2'
            ? 'SELECT first_seen,last_seen FROM verified_visits WHERE uid=?'
            : "SELECT first_seen,last_seen FROM users WHERE uid=? AND src='web'",
        )
          .bind(uid)
          .first();
        const start = dayStart(now);
        const status = !row
          ? 'unknown'
          : row.last_seen < start
            ? 'missing'
            : row.first_seen < start
              ? 'returning'
              : 'new';
        return Response.json({ status }, { headers: { ...cors, 'Cache-Control': 'no-store' } });
      }
      // Старые кэшированные клиенты не пополняют прежний непроверенный счетчик.
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === '/sub') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (req.method !== 'POST') return new Response('method', { status: 405, headers: cors });
      // последний итог /sub пишется в meta (не в чат): ok или причина отказа — без id и без самих данных
      const note = async (v) => {
        try {
          await env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)')
            .bind('last_sub', `${new Date().toISOString()} ${v}`)
            .run();
        } catch {}
      };
      let body = {};
      let parsed = true;
      try {
        body = JSON.parse((await req.text()).slice(0, 32768));
      } catch {
        parsed = false;
      }
      const raw = String(body.initData || '');
      const { u, why } = await checkInitWhy(raw.slice(0, 4096), env.BOT_TOKEN);
      if (!u || u.is_bot) {
        const w = !parsed ? 'badjson' : !raw ? 'noinit' : why;
        await note(`reject ${w} len=${raw.length}`);
        return new Response(w, { status: w === 'noinit' || w === 'badjson' ? 400 : 403, headers: cors });
      }
      try {
        const on = await saveSub(env.DB, u.id, body);
        const sets = Array.isArray(body.sets) ? await saveSets(env.DB, u.id, body.sets) : undefined;
        await note(`ok sets=${sets === undefined ? '-' : sets}`);
        return new Response(JSON.stringify({ ok: true, on, sets }), {
          headers: { ...cors, 'content-type': 'application/json' },
        });
      } catch (e) {
        console.error('/sub failed:', String(e));
        await note(`error ${String(e).slice(0, 120)}`);
        return new Response('error', { status: 500, headers: cors });
      }
    }
    if (url.pathname === '/idea') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (req.method !== 'POST') return new Response('method', { status: 405, headers: cors });
      let body;
      try {
        body = JSON.parse((await req.text()).slice(0, 8192));
      } catch {
        return new Response('badjson', { status: 400, headers: cors });
      }
      if (!body || typeof body !== 'object') return new Response('badjson', { status: 400, headers: cors });
      const raw = String(body.initData || '');
      const fields = { text: body.text, uid: null, username: '', name: '', src: 'web' };
      if (raw) {
        const { u, why } = await checkInitWhy(raw.slice(0, 4096), env.BOT_TOKEN);
        if (!u || u.is_bot) return new Response(why || 'bad', { status: 403, headers: cors });
        fields.uid = Number(u.id);
        fields.username = cleanIdeaUser(u);
        fields.name = cleanIdeaName(u);
        fields.src = 'tg';
      }
      const saved = await saveIdea(env.DB, fields);
      if (!saved.ok) return new Response(saved.why, { status: saved.why === 'empty' ? 400 : 429, headers: cors });
      // 10.12.2026: ответ сайту сразу после записи в базу; уведомление владельцу — в фоне (ctx.waitUntil).
      // Раньше ответ ждал Telegram, и клиент с коротким таймаутом показывал ложное «Не отправилось».
      const notified = notifyIdea(env, saved.row).catch(() => {});
      if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(notified);
      else await notified;
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...cors, 'content-type': 'application/json' },
      });
    }
    if (url.pathname === '/tg' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== (await webhookSecret(env.BOT_TOKEN)))
        return new Response('forbidden', { status: 403 });
      const up = await req.json().catch(() => ({}));
      if (up.widget_query) {
        await handleWidgetQuery(env, up.widget_query);
        return new Response('ok');
      }
      if (up.callback_query) {
        const cq = up.callback_query;
        const chat = cq.message && cq.message.chat;
        // кнопка в личном чате: верхние сообщения стираются, остаётся то, на котором нажали
        if (chat && chat.type === 'private' && String(cq.from && cq.from.id) === String(chat.id))
          await clearChat(env, chat.id, cq.message.message_id);
        await handleCallback(env, cq);
        return new Response('ok');
      }
      const msg = up.message;
      if (!msg || !msg.from || msg.from.is_bot) return new Response('ok');
      await record(env.DB, String(msg.from.id), 'bot');
      const text = String(msg.text || '');
      const priv = msg.chat.type === 'private';
      const owner = String(msg.from.id) === String(env.OWNER_ID);
      const plain = priv && !!text && !text.startsWith('/');
      const handled =
        /^\/start\b/.test(text) ||
        /^\/summary\b/.test(text) ||
        text === 'Сводка' ||
        plain ||
        (owner && /^\/(stats|ideas|testnotify)\b/.test(text));
      if (priv && handled && msg.message_id) await trackMsg(env, msg.chat.id, msg.message_id);
      if (/^\/start\b/.test(text)) {
        // всё предыдущее (сообщения бота и команды пользователя, включая этот /start) удаляется, затем одно новое приветствие
        // запасной путь «Моих интересов»: /start my_<payload> (из Mini App через t.me/...?start=), когда POST /sub недоступен.
        // пустой список packMyStart не кодирует: Mini App открывает start=my_clear (или my_0), чтобы удаление последнего набора тоже дошло.
        if (priv) await clearChat(env, msg.chat.id);
        const raw = (text.match(/^\/start(?:@\w+)?(?:\s+(\S+))?/) || [])[1] || '';
        const ideaText = unpackIdeaStart(raw);
        const clearMy = raw === 'my_clear' || raw === 'my_0';
        const packed = clearMy || ideaText ? [] : unpackMyStart(raw);
        if (ideaText) {
          const saved = await saveIdea(env.DB, {
            text: ideaText,
            uid: Number(msg.from.id) || null,
            username: cleanIdeaUser(msg.from),
            name: cleanIdeaName(msg.from),
            src: 'tg',
          });
          if (saved.ok) await notifyIdea(env, saved.row);
          await sendTracked(env, {
            chat_id: msg.chat.id,
            text: saved.ok
              ? 'Спасибо, идея отправлена.'
              : 'Не получилось сохранить. Отправьте идею ещё раз из приложения.',
          });
        } else if (clearMy || (packed && packed.length)) {
          const n = await saveSets(env.DB, msg.from.id, packed);
          try {
            await env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)')
              .bind('last_sub', `${new Date().toISOString()} ok start my sets=${n}`)
              .run();
          } catch {}
          const sum = (await loadSummary()) || { v: 1, laws: [], mp: [] };
          await showView(env, msg.chat.id, 0, myView(sum, await loadMy(env.DB, msg.from.id), Date.now()));
        } else {
          await sendWelcome(env, msg.chat.id);
        }
      } else if (/^\/stats\b/.test(text) && owner) {
        if (priv) await clearChat(env, msg.chat.id);
        await sendTracked(env, {
          chat_id: msg.chat.id,
          text: statsText(await stats(env.DB)),
          reply_markup: statsKb(),
        });
      } else if (/^\/testnotify\b/.test(text) && owner) {
        if (priv) await clearChat(env, msg.chat.id);
        await sendTestMyNotify(env, msg.chat.id, { ym: '2026-11' }, (b) => sendTracked(env, b));
      } else if (/^\/ideas\b/.test(text) && owner) {
        if (priv) await clearChat(env, msg.chat.id);
        await ensureIdeas(env.DB);
        const row = await env.DB.prepare('SELECT * FROM ideas ORDER BY id DESC LIMIT 1').first();
        await showIdea(env, msg.chat.id, 0, row);
      } else if (/^\/summary\b/.test(text) || text === 'Сводка') {
        if (priv) await clearChat(env, msg.chat.id);
        await sendSummary(env, msg.chat.id);
      } else if (plain) {
        // 11.12.2026: длинная идея не влезает в /start. Приложение кладет ее в поле чата как «Идея: …».
        // Обычный текст без этой пометки по-прежнему не идея: стираем и показываем главную.
        const drafted = text.startsWith('Идея:') ? text.slice(5).trim() : '';
        if (drafted) {
          await clearChat(env, msg.chat.id);
          const saved = await saveIdea(env.DB, {
            text: drafted,
            uid: Number(msg.from.id) || null,
            username: cleanIdeaUser(msg.from),
            name: cleanIdeaName(msg.from),
            src: 'tg',
          });
          if (saved.ok) await notifyIdea(env, saved.row);
          await sendTracked(env, {
            chat_id: msg.chat.id,
            text: saved.ok
              ? 'Спасибо, идея отправлена.'
              : 'Не получилось сохранить. Отправьте идею ещё раз из приложения.',
          });
        } else {
          await clearChat(env, msg.chat.id);
          await sendWelcome(env, msg.chat.id);
        }
      }
      return new Response('ok');
    }
    if (url.pathname === '/setup' && url.searchParams.get('key') === (await webhookSecret(env.BOT_TOKEN))) {
      const out = {};
      out.webhook = await tg(env, 'setWebhook', {
        url: `${url.origin}/tg`,
        secret_token: await webhookSecret(env.BOT_TOKEN),
        allowed_updates: ['message', 'callback_query', 'widget_query'],
        drop_pending_updates: true,
      });
      out.cmd_all = await tg(env, 'setMyCommands', {
        commands: [
          { command: 'start', description: 'Открыть календарь законов' },
          { command: 'summary', description: 'Сводка дня' },
        ],
      });
      out.cmd_owner = await tg(env, 'setMyCommands', {
        scope: { type: 'chat', chat_id: Number(env.OWNER_ID) },
        commands: [
          { command: 'start', description: 'Открыть календарь законов' },
          { command: 'summary', description: 'Сводка дня' },
          { command: 'stats', description: 'Статистика пользователей' },
          { command: 'ideas', description: 'Идеи читателей' },
          { command: 'testnotify', description: 'Тест уведомления «Мои интересы»' },
        ],
      });
      return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json' } });
    }
    if (url.pathname === '/testnotify' && url.searchParams.get('key') === (await webhookSecret(env.BOT_TOKEN))) {
      const ym = url.searchParams.get('ym') || '2026-11';
      const out = await sendTestMyNotify(env, Number(env.OWNER_ID), { ym }, (b) => sendTracked(env, b));
      return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('Календарь законов: бот', { status: 404 });
  },
  // cron: каждые 15 минут — уведомления подписчикам (events.json); 08:30 МСК (30 5 * * *) — «Мои интересы» за вчера
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      env.DB.prepare('UPDATE verified_visits SET first_net=NULL WHERE first_net IS NOT NULL AND first_seen<?')
        .bind(dayStart(Math.floor(Date.now() / 1000)))
        .run()
        .catch(() => {}),
    );
    ctx.waitUntil(
      (async () => {
        if ((event && event.cron) === MY_NOTIFY_CRON) {
          const sum = await loadSummary();
          if (sum) await notifyMy(env, sum, event.scheduledTime || Date.now(), (b) => sendTracked(env, b));
          return;
        }
        const r = await fetch(`${SITE}feed/events.json`, { cf: { cacheTtl: 120 } });
        if (!r.ok) return;
        const j = await r.json().catch(() => ({}));
        await notify(env, Array.isArray(j.ev) ? j.ev : [], Date.now(), (b) => sendTracked(env, b));
      })(),
    );
  },
};
