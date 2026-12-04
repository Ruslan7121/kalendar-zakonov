// 03.12.2026: «Сводка» на inline-кнопках — короткая схема (решение владельца): обложка → пленарка (3 кнопки) / госорганы (кнопки органов) → сразу приложение.
// Вся навигация внутри бота — editMessageText одного и того же сообщения. Данные — feed/summary.json сайта (живые). Бот ничего не хранит.
// Коды callback_data: sum:home — обложка · sum:plenary — пленарное заседание · sum:organs — госорганы · sum:my — «⭐️ Мои интересы» (наборы пользователя из D1, их передаёт воркер) · sum:my:ntf — вкл/выкл утренних уведомлений · sum:my:f — экран выбора вида и периода · sum:my:kb / sum:my:kl и sum:my:d/w/m — выбор вида и периода (возврат на главный экран; режим хранится в D1). Старые кнопки прежних сообщений (s:*) ведут на обложку.
// Остальное — WebApp-кнопки на сайт: ?tab=l&view=active · ?d=ДД.ММ.ГГГГ&filter=all|passed|rejected · ?tab=c&d=ДД.ММ.ГГГГ&org=<ключ органа>
//   · ?my=1 (окно настройки «Мои интересы») · ?tab=i&ym=ГГГГ-ММ&fw=…&ft=…&fc=… («Пленарные заседания» за месяц с фильтрами набора).
import { msk, lawGroups, notes, hd, hdo, dstr, p2, orgGroups, docsWord } from './widget.mjs';

export const SITE_URL = 'https://ruslan7121.github.io/kalendar-zakonov/';
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
let siteJsVer = '';
export const setSiteJsVer = (v) => {
  siteJsVer = /^[0-9a-f]{10}$/.test(String(v || '')) ? String(v) : '';
};
// ссылка мини-приложения: kz= из version.json, чтобы Telegram WebView не держал старый index.html
export const siteUrl = (query = '') => {
  const url = SITE_URL + (query || '');
  if (!siteJsVer) return url;
  const u = new URL(url);
  u.searchParams.set('kz', siteJsVer);
  return u.href;
};
const app = (text, query = '') => ({ text, web_app: { url: siteUrl(query) } });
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

const SET_EMOJI = {
  'Семьи с детьми': '👨‍👩‍👧',
  Пенсионеры: '👴',
  'Военнослужащие и участники СВО': '🪖',
  'Студенты и молодежь': '🎓',
  Работники: '💼',
  'Предприниматели и самозанятые': '🏪',
  Автомобилисты: '🚗',
  'Владельцы жилья и арендаторы': '🏠',
  'Люди с инвалидностью': '♿',
  'Сельские жители': '🌾',
  Избиратели: '🗳️',
  'Иностранные граждане': '🌍',
  'Нотариусы и адвокаты': '⚖️',
  'Подозреваемые и осужденные': '⛓️',
  Пациенты: '🩺',
  Пассажиры: '🚌',
  Малоимущие: '🤲',
  'Пострадавшие от терактов и ЧС': '🆘',
  'Органы власти и госкомпании': '🏛',
  Садоводы: '🌱',
  'Фермеры и аграрии': '🚜',
  'Заемщики и должники': '💳',
  'Владельцы оружия': '🔫',
  'Владельцы животных': '🐾',
  Инвесторы: '📈',
  'Клиенты банков': '🏦',
  'Банки и финансовые организации': '🏦',
  'Коренные малочисленные народы': '🪶',
  'Все граждане': '👥',
  'Участники судебных дел': '⚖️',
  'Депутаты Госдумы': '🏛',
  Оружие: '🔫',
};
const setEmoji = (s) => {
  for (const v of [
    ...(Array.isArray(s && s.w) ? s.w : []),
    ...(Array.isArray(s && s.t) ? s.t : []),
    ...(Array.isArray(s && s.c) ? s.c : []),
  ])
    if (SET_EMOJI[v]) return SET_EMOJI[v];
  return '⭐️';
};
const utf8n = (s) => new TextEncoder().encode(String(s || '')).length;
// кнопка набора: эмодзи, имя (обрезается), число; хвост « · N» не отрезается
export function setBtnLabel(s, n) {
  const suf = n == null || n === '' ? '' : ` · ${n}`;
  const head = `${setEmoji(s)} `;
  const mid = setLabel(s) || '';
  const full = head + mid + suf;
  if (utf8n(full) <= 64) return full;
  return fitBtn(head + mid, 64 - utf8n(suf)) + suf;
}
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
export const normPeriod = (p) => (PERIODS.includes(p) ? p : 'm');
const PER_NAME = { d: 'день', w: 'неделю', m: 'месяц' };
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
// 04.12.2026: у законопроекта в mp своя запись на каждый день голосования (x[6] — номер); «Итоги» сайта показывают законопроект один раз в любом периоде,
// где у него было голосование, поэтому внутри периода берём уникальные номера, последнее голосование первым. Нет номера (старая сводка) — запись считается отдельной.
export const uniqBills = (list) => {
  const seen = new Set();
  return [...list]
    .sort((a, b) => dotTs(b[0]) - dotTs(a[0]))
    .filter((x) => {
      const k = x[6];
      if (!k) return true;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
};
// сколько законопроектов набора рассмотрено за период; нет mp — null
export function setCount(sum, s, now, per = 'm') {
  if (!sum || !Array.isArray(sum.mp)) return null;
  return uniqBills(sum.mp.filter((x) => inPeriod(x, per, now) && setMatch(s, [x[2], x[3], x[4]]))).length;
}
// уникальные законопроекты по всем наборам за период (для кнопки на обложке)
export function totalCount(sum, sets, now, per = 'm') {
  if (!sum || !Array.isArray(sum.mp)) return null;
  const ss = (Array.isArray(sets) ? sets : []).filter((s) => s && setLabel(s));
  return uniqBills(sum.mp.filter((x) => inPeriod(x, per, now) && ss.some((s) => setMatch(s, [x[2], x[3], x[4]]))))
    .length;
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
// ---- законы (индекс ml в feed/summary.json: [ДД.ММ.ГГГГ вступления в силу, w[], t[], c[], короткое название]) ----
export const KINDS = ['b', 'l'];
export const normKind = (k) => (KINDS.includes(k) ? k : 'b');
const dotTs = (d) => {
  const [dd, mm, yy] = String(d).split('.').map(Number);
  return Date.UTC(yy, mm - 1, dd);
};
const isDot = (d) => /^\d{2}\.\d{2}\.\d{4}$/.test(String(d));
// даты вступления в силу, которые входят в период экрана «Законы»: d — сегодня, w — сегодня и ближайшие 6 дней, m — месяц (тестовый ноябрь или текущий)
const lawInPeriod = (x, per, now) => {
  if (!Array.isArray(x) || !isDot(x[0])) return false;
  const t = msk(now);
  const today = Date.UTC(t.y, t.mo, t.d);
  const ts = dotTs(x[0]);
  if (per === 'd') return ts === today;
  if (per === 'w') return ts >= today && ts <= today + 6 * 864e5;
  const M = monthOf(now);
  return ts >= Date.UTC(M.y, M.mo, 1) && ts < Date.UTC(M.y, M.mo + 1, 1);
};
// сколько законов набора вступает в силу за период; нет ml (старая сводка) — null
export function lawCount(sum, s, now, per = 'm') {
  if (!sum || !Array.isArray(sum.ml)) return null;
  return sum.ml.filter((x) => lawInPeriod(x, per, now) && setMatch(s, [x[1], x[2], x[3]])).length;
}
// даты (ДД.ММ.ГГГГ, включительно), которые бот считает «вступают в силу» для периода: те же, что в lawInPeriod
export function lawRange(per, now) {
  const t = msk(now);
  const today = Date.UTC(t.y, t.mo, t.d);
  let a = today;
  let b = today;
  if (per === 'w') b = today + 6 * 864e5;
  else if (per !== 'd') {
    const M = monthOf(now);
    a = Date.UTC(M.y, M.mo, 1);
    b = Date.UTC(M.y, M.mo + 1, 0);
  }
  return { from: dstr(msk(a)), to: dstr(msk(b)) };
}
// ссылка набора на вкладку «Вступают в силу»: метки w/t/c (так их читают «Фильтры» сайта; fw/ft/fc — только у «Пленарных заседаний») и период lf–lt (ДД.ММ.ГГГГ): сайт показывает ровно законы набора с датой вступления в силу в этом периоде
// (без периода сайт ищет по всем месяцам); сохранённые наборы «Моих интересов» на такую выборку не накладываются
export function lawQuery(s, range) {
  const q = new URLSearchParams({ tab: 'l' });
  if (range && isDot(range.from) && isDot(range.to)) {
    q.set('lf', range.from);
    q.set('lt', range.to);
  } else q.set('view', 'active');
  for (const [k, a] of [
    ['w', s.w],
    ['t', s.t],
    ['c', s.c],
  ])
    for (const v of arr(a)) q.append(k, v);
  return '?' + q.toString();
}
// какие даты вступления берёт утреннее уведомление: scope.ym — месяц; scope.day (вчера) — сегодня и завтра (дни, следующие за scope.day)
export const lawScopeDays = (scope) => {
  if (scope && scope.day && isDot(scope.day)) {
    const t = dotTs(scope.day);
    return [1, 2].map((n) => dstr(msk(t + n * 864e5)));
  }
  return [];
};
export const lawInScope = (x, scope) => {
  if (!Array.isArray(x) || !isDot(x[0])) return false;
  if (scope && scope.ym) return `${x[0].slice(6)}-${x[0].slice(3, 5)}` === scope.ym;
  return lawScopeDays(scope).includes(x[0]);
};
export function lawHits(sum, s, scope) {
  if (!sum || !Array.isArray(sum.ml)) return [];
  return sum.ml.filter((x) => lawInScope(x, scope) && setMatch(s, [x[1], x[2], x[3]]));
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
  return uniqBills(sum.mp.filter((x) => inScope(x, scope) && setMatch(s, [x[2], x[3], x[4]])));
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
// короткая строка законопроекта/закона в уведомлении: не длиннее 70 символов, HTML экранируется
const shortT = (t) => {
  t = String(t || '')
    .replace(/\s+/g, ' ')
    .trim();
  return esc(t.length > 70 ? t.slice(0, 69).trimEnd() + '…' : t);
};
const NOTE_LIST = 4; // сколько названий показываем под каждым набором в каждом блоке
const MON_SHORT = (d) => d.slice(0, 5);
const lawDaysLabel = (scope) => {
  if (scope && scope.ym && /^\d{4}-\d{2}$/.test(scope.ym))
    return `дата вступления — ${MON_ZA[+scope.ym.slice(5) - 1]} ${scope.ym.slice(0, 4)}`;
  const ds = lawScopeDays(scope);
  return ds.length ? `вступают в силу сегодня и завтра (${ds.map(MON_SHORT).join(', ')})` : '';
};
// уведомление по «Моим интересам»: только включённые наборы с ненулевыми совпадениями; два блока — «🏛 Законопроекты» (голосования за период, mp) и «⚖️ Законы» (вступают в силу, ml)
export function myNotifyView(sum, my, scope) {
  const sets = onSets(my && my.sets);
  const bills = sets
    .map((s) => ({ s, h: setHits(sum, s, scope) }))
    .filter((x) => x.h.length > 0)
    .map((x) => ({ ...x, h: x.h.slice().sort((p, q) => dotTs(q[0]) - dotTs(p[0])) }));
  const laws = sets
    .map((s) => ({ s, h: lawHits(sum, s, scope).sort((p, q) => dotTs(p[0]) - dotTs(q[0])) }))
    .filter((x) => x.h.length > 0);
  // в заголовках блоков — уникальные записи (один законопроект/закон может подойти нескольким наборам)
  const nb = new Set(bills.flatMap((x) => x.h)).size;
  const nl = new Set(laws.flatMap((x) => x.h)).size;
  const hits = nb + nl;
  if (!hits) return { text: '', kb: [], hits: 0, bills: 0, laws: 0 };
  const lines = ['🔔 <b>Новое по вашим интересам</b>', scopeLabel(scope)];
  const block = (head, sub, rows, line) => {
    lines.push('', head);
    if (sub) lines.push(sub);
    rows.forEach((r, i) => {
      lines.push(`${i + 1}. ${esc(setLabel(r.s))} (${r.h.length})`);
      r.h.slice(0, NOTE_LIST).forEach((x) => lines.push(line(x)));
      if (r.h.length > NOTE_LIST) lines.push(`   … и ещё ${r.h.length - NOTE_LIST}`);
    });
  };
  if (nb)
    block(`🏛 <b>Законопроекты</b> — рассмотрены в Думе: ${nb}`, '', bills, (x) =>
      x[5]
        ? `   ${x[1] ? '✅' : '❌'} ${shortT(x[5])}`
        : `   ${x[1] ? '✅ принят' : '❌ отклонён'} ${x[0].slice(0, 5)}`,
    );
  if (nl)
    block(
      `⚖️ <b>Законы</b> — вступают в силу: ${nl}`,
      lawDaysLabel(scope),
      laws,
      (x) => `   ${MON_SHORT(x[0])} · ${shortT(x[4])}`,
    );
  const kb = [];
  bills.forEach((r, i) =>
    kb.push([app(fitBtn(`🏛 ${i + 1} · ${setLabel(r.s)} (${r.h.length})`), setQueryScope(r.s, scope))]),
  );
  const lrange =
    scope && scope.ym && /^\d{4}-\d{2}$/.test(scope.ym)
      ? {
          from: `01.${scope.ym.slice(5)}.${scope.ym.slice(0, 4)}`,
          to: dstr(msk(Date.UTC(+scope.ym.slice(0, 4), +scope.ym.slice(5), 0))),
        }
      : (() => {
          const ds = lawScopeDays(scope);
          return ds.length ? { from: ds[0], to: ds[ds.length - 1] } : undefined;
        })();
  laws.forEach((r, i) =>
    kb.push([app(fitBtn(`⚖️ ${i + 1} · ${setLabel(r.s)} (${r.h.length})`), lawQuery(r.s, lrange))]),
  );
  kb.push([cb('⭐️ Мои интересы', 'sum:my'), cb('🔕 Отключить уведомления', 'sum:my:ntf')]);
  return { text: fitMsg(lines.join('\n')), kb, hits, bills: nb, laws: nl };
}
const cap1 = (s) =>
  String(s || '')
    .charAt(0)
    .toUpperCase() + String(s || '').slice(1);
const kindName = (kind, cap) => {
  const s = kind === 'l' ? 'законы' : 'законопроекты';
  return cap ? cap1(s) : s;
};
// подпись периода в кнопке фильтра (с заглавной) и в тексте «за …»
const periodWords = (per, now) => {
  const M = monthOf(now);
  if (per === 'd') return { btn: 'Сегодня', za: 'сегодня' };
  if (per === 'w') return { btn: 'Эта неделя', za: 'эту неделю' };
  return { btn: cap1(MON_ZA[M.mo]), za: MON_ZA[M.mo], year: M.y };
};
// наборы по убыванию числа совпадений за период и вид; при равенстве — исходный порядок
export function rankSets(sum, ss, now, per, kind) {
  return ss
    .map((s, i) => ({
      s,
      i,
      n: kind === 'l' ? lawCount(sum, s, now, per) : setCount(sum, s, now, per),
    }))
    .sort((a, b) => {
      const an = a.n == null ? -1 : a.n;
      const bn = b.n == null ? -1 : b.n;
      return bn - an || a.i - b.i;
    });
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
  const kind = normKind(my.kind);
  const ranked = rankSets(sum, ss, now, per, kind);
  const pw = periodWords(per, now);
  const lines = ['⭐️ <b>Мои интересы</b>', ''];
  ranked.forEach((r, i) => {
    lines.push(r.n == null ? `${i + 1}. ${esc(setLabel(r.s))}` : `${i + 1}. <b>${r.n}</b> · ${esc(setLabel(r.s))}`);
  });
  const known = ranked.map((r) => r.n).filter((n) => n != null);
  if (known.length) lines.push('', `Всего <b>${known.reduce((a, b) => a + b, 0)}</b> за ${pw.za}`);
  if (known.length && known.every((n) => n === 0)) lines.push('За этот период совпадений нет.');
  const nums = ranked.map((r, i) =>
    app(String(i + 1), kind === 'l' ? lawQuery(r.s, lawRange(per, now)) : setQuery(r.s, now, per)),
  );
  const rows = [];
  for (let i = 0; i < nums.length; i += 3) rows.push(nums.slice(i, i + 3));
  const ntf = cb(my && my.notify === 0 ? 'Увед. выкл' : 'Увед. вкл', 'sum:my:ntf');
  const filter = cb(`${pw.btn} · ${kindName(kind, true)} ▾`, 'sum:my:f');
  return { text: fitMsg(lines.join('\n')), kb: [[filter], ...rows, [ntf, MY_SETUP('Настроить'), BACK]] };
}
// второй экран: вид и период; выбор (sum:my:k* / sum:my:d|w|m) возвращает на главный
export function myFilterView(sum, my, now) {
  const per = normPeriod(my.period);
  const kind = normKind(my.kind);
  const pw = periodWords(per, now);
  const nowTxt = pw.year ? `${pw.za} ${pw.year}` : pw.za;
  const mark = (on, l) => (on ? `✓ ${l}` : l);
  const kr = [
    ['b', 'Законопроекты'],
    ['l', 'Законы'],
  ].map(([k, l]) => cb(mark(k === kind, l), `sum:my:k${k}`));
  const monthBtn = cap1(MON_ZA[monthOf(now).mo]);
  const pr = [
    ['d', 'День'],
    ['w', 'Неделя'],
    ['m', monthBtn],
  ].map(([k, l]) => cb(mark(k === per, l), `sum:my:${k}`));
  return {
    text: fitMsg(['<b>Что показать</b>', '', `Сейчас: ${kindName(kind)} за ${nowTxt}`].join('\n')),
    kb: [kr, pr, [cb('← Готово', 'sum:my')]],
  };
}

// экран по коду callback_data; null — код не разобран (бот покажет обложку); ctx.sets — наборы пользователя для sum:my
export function viewFor(code, sum, now, ctx = {}) {
  const my = { sets: ctx.sets || [], period: ctx.period, notify: ctx.notify, kind: ctx.kind };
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
    case 'sum:my:f':
      return myFilterView(sum, my, now);
    case 'sum:my:kb':
    case 'sum:my:kl':
      return myView(sum, { ...my, kind: String(code).slice(-1) }, now);
    case 'sum:my:d':
    case 'sum:my:w':
    case 'sum:my:m':
      return myView(sum, { ...my, period: String(code).split(':')[2] || my.period }, now);
    default:
      // кнопки старых сообщений (s:m, s:l:0, s:p:a:0, …) не падают, а возвращают обложку
      return /^s:/.test(String(code || '')) ? menuView(sum, now, my) : null;
  }
}
