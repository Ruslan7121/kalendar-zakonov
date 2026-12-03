// 03.12.2026: «Сводка» на inline-кнопках — короткая схема (решение владельца): обложка → пленарка (3 кнопки) / госорганы (кнопки органов) → сразу приложение.
// Вся навигация внутри бота — editMessageText одного и того же сообщения. Данные — feed/summary.json сайта (живые). Бот ничего не хранит.
// Коды callback_data: sum:home — обложка · sum:plenary — пленарное заседание · sum:organs — госорганы · sum:my — «⭐️ Мои интересы» (наборы пользователя из D1, их передаёт воркер) · sum:my:ntf — вкл/выкл утренних уведомлений. Старые кнопки прежних сообщений (s:*) ведут на обложку.
// Остальное — WebApp-кнопки на сайт: ?tab=l&view=active · ?d=ДД.ММ.ГГГГ&filter=all|passed|rejected · ?tab=c&d=ДД.ММ.ГГГГ&org=<ключ органа>
//   · ?my=1 (окно настройки «Мои интересы») · ?tab=i&ym=ГГГГ-ММ&fw=…&ft=…&fc=… («Пленарные заседания» за месяц с фильтрами набора).
import { msk, lawGroups, notes, hd, hdo, dstr, p2, orgGroups, docsWord } from './widget.mjs';

export const SITE_URL = 'https://ruslan7121.github.io/kalendar-zakonov/';
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const app = (text, query = '') => ({ text, web_app: { url: SITE_URL + query } });
const cb = (text, data) => ({ text, callback_data: data });
const BACK = cb('← Назад', 'sum:home');
// эмодзи на кнопках органов (экраны сводки); неизвестный орган — 📄
const ORGEMOJI = {
  pres: '🦅',
  gov: '🏢',
  sf: '🏛',
  cbr: '🏦',
  minjust: '⚖️',
  minfin: '💰',
  digital: '💻',
  mintsifry: '💻',
  mincifry: '💻',
  minzdrav: '🩺',
  mvd: '🛡',
  mintrans: '🚆',
  mintrud: '👷',
  economy: '📊',
  mnr: '🌿',
  minobrnauki: '🎓',
  mon: '🎓',
  minobr: '🎓',
  minpros: '📚',
  minstroy: '🏗',
  minenergo: '⚡️',
  mcx: '🌾',
  minselhoz: '🌾',
  promtorg: '🏭',
  gd: '📜',
  fns: '🧾',
  fas: '🔍',
  rospotreb: '🧪',
  rospotrebnadzor: '🧪',
  mid: '🌐',
  mchs: '🚒',
  mil: '🪖',
  minoborony: '🪖',
  minkult: '🎭',
  minkultury: '🎭',
  minsport: '🏅',
};
const ORGEMOJI_NAME = {
  президент: '🦅',
  правительство: '🏢',
  'совет федерации': '🏛',
  'банк россии': '🏦',
  минюст: '⚖️',
  минфин: '💰',
  минцифры: '💻',
  минздрав: '🩺',
  мвд: '🛡',
  минтранс: '🚆',
  минтруд: '👷',
  минэкономразвития: '📊',
  минприроды: '🌿',
  минобрнауки: '🎓',
  минпросвещения: '📚',
  минстрой: '🏗',
  минэнерго: '⚡️',
  минсельхоз: '🌾',
  минпромторг: '🏭',
  госдума: '📜',
  фнс: '🧾',
  фас: '🔍',
  роспотребнадзор: '🧪',
  мид: '🌐',
  мчс: '🚒',
  минобороны: '🪖',
  минкультуры: '🎭',
  минспорт: '🏅',
};
export function orgEmoji(o, on) {
  if (o && ORGEMOJI[o]) return ORGEMOJI[o];
  const n = String(on || '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е');
  return (n && ORGEMOJI_NAME[n]) || '📄';
}

const pdm = (s) => {
  const [a, b, c] = String(s).split('.').map(Number);
  return Date.UTC(c, b - 1, a);
};

// аварийный предохранитель: целое сообщение, граница предложения/абзаца, не обрезка на 200–300 символах
export const MSG_MAX = 3800;
export function fitMsg(text) {
  text = String(text || '');
  if (text.length <= MSG_MAX) return text;
  const t = text.slice(0, MSG_MAX);
  const marks = [];
  for (const sep of ['\n\n', '\n', '. ', '! ', '? ', '… ', '; ']) {
    const i = t.lastIndexOf(sep);
    if (i >= Math.floor(MSG_MAX * 0.5)) marks.push(i + (sep === '\n\n' || sep === '\n' ? 0 : sep.length));
  }
  const at = marks.length ? Math.max(...marks) : Math.max(t.lastIndexOf(' '), 0);
  return t.slice(0, at).trimEnd() + '…';
}

// «Обновлено сегодня в 11:39 МСК» (u — время сборки сводки); не сегодня — «Обновлено 2 декабря в 11:39 МСК»; нет времени — пустая строка
export function updatedLine(sum, now) {
  const ts = Date.parse((sum && sum.u) || '');
  if (Number.isNaN(ts)) return '';
  const u = msk(ts);
  const t = msk(now);
  const day = u.y === t.y && u.mo === t.mo && u.d === t.d ? 'сегодня' : hdo(u);
  return `Обновлено ${day} в ${p2(u.h)}:${p2(u.mi)} МСК`;
}
// ближайшее пленарное заседание: первая дата из cal не раньше сегодняшнего дня (по Москве); нет — null
export function nextPlenary(sum, now) {
  const t = msk(now);
  const t0 = Date.UTC(t.y, t.mo, t.d);
  const ds = ((sum && sum.cal) || []).filter((d) => /^\d{2}\.\d{2}\.\d{4}$/.test(d) && pdm(d) >= t0);
  ds.sort((a, b) => pdm(a) - pdm(b));
  return ds[0] || null;
}
const plStat = (pl) => {
  const yes = pl.items.filter((x) => x.ok).length;
  return { all: pl.items.length, yes, no: pl.items.length - yes };
};
// блок «Пленарное заседание» (общий для обложки и экрана выбора статуса)
function plLines(sum, now) {
  const n = notes(sum, now);
  const pl = sum.pl;
  const lines = [];
  if (pl) {
    const s = plStat(pl);
    lines.push(`🏛 <b>Пленарное заседание</b> (${hd(pl.d)})`, `Всего ${s.all} · принято ${s.yes} · отклонено ${s.no}`);
  } else lines.push('🏛 <b>Пленарное заседание</b>', 'Нет данных');
  if (n.pl) lines.push(`<i>${esc(n.pl)}</i>`);
  const np = nextPlenary(sum, now);
  if (np) lines.push(`<i>Ближайшее заседание — ${hd(np)}</i>`);
  return lines;
}
// последняя строка блока госорганов — курсивом, без повтора времени обновления из шапки
function ogLast(sum, now) {
  const t = msk(now);
  if (sum.og && sum.og.d === dstr(t)) return '<i>Документы за сегодня опубликованы</i>';
  const n = notes(sum, now);
  if (n.og) return `<i>${esc(n.og)}</i>`;
  return '<i>Новых документов за сегодня пока нет</i>';
}
function ogLines(sum, now) {
  const og = sum.og;
  if (!og) return ['📋 <b>Работа госорганов</b>', 'Нет данных'];
  return [`📋 <b>Работа госорганов</b> (${hd(og.d)})`, docsWord(og.items.length), ogLast(sum, now)];
}

// обложка
export function menuView(sum, now, my) {
  const t = msk(now);
  const g = lawGroups(sum, now);
  const lines = [`<b>${t.h < 12 ? 'Утренняя сводка' : 'Сводка дня'} · ${hdo(t)}</b>`];
  const up = updatedLine(sum, now);
  if (up) lines.push(`<i>${up}</i>`);
  lines.push('', '⚖️ <b>Законы вступают в силу</b>');
  lines.push(`Сегодня: ${g.today.length}`, `Завтра: ${g.tomorrow.length}`, `В ближайшие 7 дней: ${g.week.length}`);
  lines.push('', ...plLines(sum, now));
  lines.push('', ...ogLines(sum, now));
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      [app('⚖️ Законы вступают в силу', '?tab=l&view=active')],
      [cb('🏛 Пленарное заседание', 'sum:plenary')],
      [cb('📋 Работа госорганов', 'sum:organs')],
      [cb(myButtonText(sum, my, now), 'sum:my')],
      [app('📱 Открыть календарь')],
    ],
  };
}

// выбор статуса: три WebApp-кнопки в один столбец (статус и число помещаются целиком даже на 390 px)
export function plenaryView(sum, now) {
  const pl = sum.pl;
  const lines = plLines(sum, now);
  if (!pl) return { text: fitMsg(['<b>Пленарное заседание</b>', '', 'Нет данных.'].join('\n')), kb: [[BACK]] };
  const s = plStat(pl);
  const q = (f) => `?d=${pl.d}&filter=${f}`;
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      [app(`📄 Все · ${s.all}`, q('all'))],
      [app(`✅ Принято · ${s.yes}`, q('passed'))],
      [app(`❌ Отклонено · ${s.no}`, q('rejected'))],
      [BACK],
    ],
  };
}

// выбор органа: по кнопке на орган со счётчиком, нажатие открывает приложение с фильтром этого органа
export function organsView(sum, now) {
  const og = sum.og;
  if (!og) return { text: fitMsg(['<b>Работа госорганов</b>', '', 'Нет данных.'].join('\n')), kb: [[BACK]] };
  const gs = orgGroups(og);
  const lines = [`📋 <b>Работа госорганов</b> (${hd(og.d)})`, docsWord(og.items.length), ogLast(sum, now)];
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      ...gs.map((x) => [
        app(`${orgEmoji(x.o, x.on)} ${x.on} · ${x.docs.length}`, `?tab=c&d=${og.d}&org=${encodeURIComponent(x.o)}`),
      ]),
      [BACK],
    ],
  };
}

// ---- «⭐️ Мои интересы» (03.12.2026) ----
// Набор — метки трёх групп «Фильтров» сайта: w — «Для кого», t — «Тема», c — «Что меняется». Внутри группы — любая метка, между группами — все заполненные.
// sum.mp — законопроекты с голосованиями за текущий и прошлый месяц: [ДД.ММ.ГГГГ последнего голосования, ok, w[], t[], c[]] (web/extras.mjs).
const MON_IN = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
];
const arr = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);
export const setLabel = (s) =>
  [s.w, s.t, s.c]
    .map((a) => arr(a).join(', '))
    .filter(Boolean)
    .join(' + ');
export const setMatch = (s, g) =>
  [arr(s.w), arr(s.t), arr(s.c)].every((a, i) => !a.length || a.some((v) => arr(g[i]).includes(v))) &&
  arr(s.w).length + arr(s.t).length + arr(s.c).length > 0;
// период «Моих интересов»: d — сегодня, w — текущая неделя (с понедельника по сегодня), m — текущий месяц (по Москве); по умолчанию m
export const PERIODS = ['d', 'w', 'm'];
// ВРЕМЕННО (по просьбе владельца, для проверки вживую): период «Месяц» берёт ноябрь 2026, пока в декабре нет голосований. Убрать: TEST_MONTH = null.
let TEST_MONTH = '2026-11';
export const setTestMonth = (v) => {
  TEST_MONTH = v;
};
// месяц периода «Месяц»: { y, mo (0–11) } — тестовый ноябрь или текущий по Москве
const monthOf = (now) => {
  if (TEST_MONTH) return { y: +TEST_MONTH.slice(0, 4), mo: +TEST_MONTH.slice(5) - 1, test: true };
  const t = msk(now);
  return { y: t.y, mo: t.mo };
};
const MON_NOM = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
];
export const normPeriod = (p) => (PERIODS.includes(p) ? p : 'm');
const PER_NAME = { d: 'день', w: 'неделю', m: 'месяц' };
const PER_TITLE = {
  d: 'Принятые и отклонённые законопроекты за день',
  w: 'Принятые и отклонённые законопроекты за эту неделю',
  m: 'Принятые и отклонённые законопроекты в этом месяце',
};
const inPeriod = (x, per, now) => {
  if (!Array.isArray(x) || !/^\d{2}\.\d{2}\.\d{4}$/.test(x[0])) return false;
  const t = msk(now);
  const today = Date.UTC(t.y, t.mo, t.d);
  const [dd, mm, yy] = x[0].split('.').map(Number);
  const ts = Date.UTC(yy, mm - 1, dd);
  if (per === 'd') return ts === today;
  if (per === 'w') return ts >= today - ((new Date(today).getUTCDay() + 6) % 7) * 864e5 && ts <= today;
  const M = monthOf(now);
  return yy === M.y && mm === M.mo + 1;
};
// сколько законопроектов набора рассмотрено за период; нет mp — null
export function setCount(sum, s, now, per = 'm') {
  if (!sum || !Array.isArray(sum.mp)) return null;
  return sum.mp.filter((x) => inPeriod(x, per, now) && setMatch(s, [x[2], x[3], x[4]])).length;
}
// уникальные законопроекты по всем наборам за период (для кнопки на обложке)
export function totalCount(sum, sets, now, per = 'm') {
  if (!sum || !Array.isArray(sum.mp)) return null;
  const ss = (Array.isArray(sets) ? sets : []).filter((s) => s && setLabel(s));
  return sum.mp.filter((x) => inPeriod(x, per, now) && ss.some((s) => setMatch(s, [x[2], x[3], x[4]]))).length;
}
export function myButtonText(sum, my, now) {
  const ss = (my && my.sets) || [];
  if (!ss.length) return '⭐️ Мои интересы';
  const per = normPeriod(my.period);
  const n = totalCount(sum, ss, now, per);
  return n === null ? '⭐️ Мои интересы' : `⭐️ Мои интересы (${n} за ${PER_NAME[per]})`;
}
// ссылка набора: «Пленарные заседания» за период (МСК) с фильтрами набора: ym — месяц, per=d|w|m, для дня dd=ДД.ММ.ГГГГ
export function setQuery(s, now, per = 'm') {
  const t = msk(now);
  const M = monthOf(now);
  const q = new URLSearchParams({
    tab: 'i',
    ym: per === 'm' ? `${M.y}-${p2(M.mo + 1)}` : `${t.y}-${p2(t.mo + 1)}`,
    per: normPeriod(per),
  });
  if (per === 'd') q.set('dd', `${p2(t.d)}.${p2(t.mo + 1)}.${t.y}`);
  for (const [k, a] of [
    ['fw', s.w],
    ['ft', s.t],
    ['fc', s.c],
  ])
    for (const v of arr(a)) q.append(k, v);
  return '?' + q.toString();
}
const MY_SETUP = (text) => app(text, '?my=1');
// длина текста кнопки Telegram — не больше 64 байт UTF-8
export function fitBtn(s, max = 64) {
  s = String(s || '');
  const n = (t) => new TextEncoder().encode(t).length;
  if (n(s) <= max) return s;
  const ell = '…';
  const budget = max - n(ell);
  let out = '';
  for (const ch of s) {
    if (n(out + ch) > budget) break;
    out += ch;
  }
  return out + ell;
}
// вчерашняя дата по Москве (ДД.ММ.ГГГГ) — период штатной утренней рассылки
export const yesterdayDot = (now) => dstr(msk(now - 864e5));
const MON_ZA = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];
export const scopeLabel = (scope) => {
  if (scope && scope.day) return `за ${scope.day}`;
  if (scope && /^\d{4}-\d{2}$/.test(scope.ym)) return `за ${MON_ZA[+scope.ym.slice(5) - 1]} ${scope.ym.slice(0, 4)}`;
  return '';
};
// запись mp: [ДД.ММ.ГГГГ, ok, w[], t[], c[]] — названий/номеров в feed/summary.json нет
export const inScope = (x, scope) => {
  if (!Array.isArray(x) || !/^\d{2}\.\d{2}\.\d{4}$/.test(x[0])) return false;
  if (scope && scope.day) return x[0] === scope.day;
  if (scope && scope.ym) return `${x[0].slice(6)}-${x[0].slice(3, 5)}` === scope.ym;
  return false;
};
export const onSets = (sets) => (Array.isArray(sets) ? sets : []).filter((s) => s && setLabel(s) && s.on !== false);
export function setHits(sum, s, scope) {
  if (!sum || !Array.isArray(sum.mp)) return [];
  return sum.mp.filter((x) => inScope(x, scope) && setMatch(s, [x[2], x[3], x[4]]));
}
export function setQueryScope(s, scope) {
  const ym = scope && scope.day ? `${scope.day.slice(6)}-${scope.day.slice(3, 5)}` : (scope && scope.ym) || '';
  const q = new URLSearchParams({ tab: 'i', ym, per: scope && scope.day ? 'd' : 'm' });
  if (scope && scope.day) q.set('dd', scope.day);
  for (const [k, a] of [
    ['fw', s.w],
    ['ft', s.t],
    ['fc', s.c],
  ])
    for (const v of arr(a)) q.append(k, v);
  return '?' + q.toString();
}
// уведомление по «Моим интересам»: только включённые наборы с ненулевыми совпадениями; в тексте — числа и названия наборов (в mp нет названий законопроектов)
export function myNotifyView(sum, my, scope) {
  const rows = onSets(my && my.sets)
    .map((s) => ({ s, n: setHits(sum, s, scope).length }))
    .filter((x) => x.n > 0);
  const hits = rows.reduce((a, x) => a + x.n, 0);
  if (!hits) return { text: '', kb: [], hits: 0 };
  const lines = ['🔔 <b>Новое по вашим интересам</b>', scopeLabel(scope), ''];
  rows.forEach((r, i) => lines.push(`${i + 1}. ${esc(setLabel(r.s))} (${r.n})`));
  const kb = rows.map((r, i) => [app(fitBtn(`${i + 1} · ${setLabel(r.s)} (${r.n})`), setQueryScope(r.s, scope))]);
  kb.push([cb('⭐️ Мои интересы', 'sum:my'), cb('🔕 Отключить уведомления', 'sum:my:ntf')]);
  return { text: fitMsg(lines.join('\n')), kb, hits };
}
export function myView(sum, my, now) {
  const ss = ((my && my.sets) || []).filter((s) => s && setLabel(s)).slice(0, 10);
  if (!ss.length)
    return {
      text: [
        '⭐️ <b>Мои интересы</b>',
        '',
        'У вас пока нет сохранённых интересов. Выберите темы в приложении — они появятся здесь.',
      ].join('\n'),
      kb: [[MY_SETUP('⚙️ Настроить в приложении')], [cb('🔄 Обновить', 'sum:my')], [BACK]],
    };
  const per = normPeriod(my.period);
  const M = monthOf(now);
  const lines = [
    '⭐️ <b>Мои интересы</b>',
    per === 'm' && M.test ? `Принятые и отклонённые законопроекты в ${MON_NOM[M.mo]} ${M.y}` : PER_TITLE[per],
    '',
  ];
  ss.forEach((s, i) => {
    const n = setCount(sum, s, now, per);
    lines.push(`${i + 1}. ${esc(setLabel(s))}${n === null ? '' : ` (${n} за ${PER_NAME[per]})`}`);
  });
  const pr = [
    ['d', 'День'],
    ['w', 'Неделя'],
    ['m', 'Месяц'],
  ].map(([k, l]) => cb(`${k === per ? '• ' : ''}${l}`, `sum:my:${k}`));
  const nums = ss.map((s, i) => app(String(i + 1), setQuery(s, now, per)));
  const rows = [];
  for (let i = 0; i < nums.length; i += 5) rows.push(nums.slice(i, i + 5));
  const ntf = cb(my && my.notify === 0 ? '🔕 Уведомления: выкл' : '🔔 Уведомления: вкл', 'sum:my:ntf');
  return { text: fitMsg(lines.join('\n')), kb: [pr, ...rows, [ntf], [MY_SETUP('⚙️ Настроить интересы')], [BACK]] };
}

// экран по коду callback_data; null — код не разобран (бот покажет обложку); ctx.sets — наборы пользователя для sum:my
export function viewFor(code, sum, now, ctx = {}) {
  const my = { sets: ctx.sets || [], period: ctx.period, notify: ctx.notify };
  switch (String(code || '')) {
    case 'sum:home':
      return menuView(sum, now, my);
    case 'sum:plenary':
      return plenaryView(sum, now);
    case 'sum:organs':
      return organsView(sum, now);
    case 'sum:my':
    case 'sum:my:ntf':
      return myView(sum, my, now);
    case 'sum:my:d':
    case 'sum:my:w':
    case 'sum:my:m':
      return myView(sum, { ...my, period: String(code).split(':')[2] || my.period }, now);
    default:
      // кнопки старых сообщений (s:m, s:l:0, s:p:a:0, …) не падают, а возвращают обложку
      return /^s:/.test(String(code || '')) ? menuView(sum, now, my) : null;
  }
}
