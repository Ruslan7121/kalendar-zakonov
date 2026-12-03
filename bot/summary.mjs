// 03.12.2026: «Сводка» на inline-кнопках — короткая схема (решение владельца): обложка → пленарка (3 кнопки) / госорганы (кнопки органов) → сразу приложение.
// Вся навигация внутри бота — editMessageText одного и того же сообщения. Данные — feed/summary.json сайта (живые). Бот ничего не хранит.
// Коды callback_data: sum:home — обложка · sum:plenary — пленарное заседание · sum:organs — госорганы. Старые кнопки прежних сообщений (s:*) ведут на обложку.
// Остальное — WebApp-кнопки на сайт: ?tab=l&view=active · ?d=ДД.ММ.ГГГГ&filter=all|passed|rejected · ?tab=c&d=ДД.ММ.ГГГГ&org=<ключ органа>.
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
export function menuView(sum, now) {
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

// экран по коду callback_data; null — код не разобран (бот покажет обложку)
export function viewFor(code, sum, now) {
  switch (String(code || '')) {
    case 'sum:home':
      return menuView(sum, now);
    case 'sum:plenary':
      return plenaryView(sum, now);
    case 'sum:organs':
      return organsView(sum, now);
    default:
      // кнопки старых сообщений (s:m, s:l:0, s:p:a:0, …) не падают, а возвращают обложку
      return /^s:/.test(String(code || '')) ? menuView(sum, now) : null;
  }
}
