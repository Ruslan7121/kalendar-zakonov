// 03.12.2026: интерактивная «Сводка» на inline-кнопках: вся навигация — editMessageText одного и того же сообщения.
// Данные — feed/summary.json сайта (живые). Состояние экрана — в callback_data (≤ 64 байт): бот ничего не хранит.
// Коды: s:m меню · s:l:<стр> законы · s:lc:<id>:<стр> карточка закона · s:p:<ф>:<стр> пленарка (ф: a/y/n) · s:pc:<ф>:<стр>:<id> карточка
// · s:g:<стр> органы · s:gd:<орган>:<стр> документы органа · s:gc:<орган>:<стр>:<№> карточка документа · s:n — пустая кнопка.
import { msk, lawGroups, notes, hd, hdo, orgGroups, docsWord } from './widget.mjs';

export const SITE_URL = 'https://ruslan7121.github.io/kalendar-zakonov/';
export const PAGE = 6;
const enc = new TextEncoder();
export const cbBytes = (s) => enc.encode(s).length;
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const p2 = (n) => String(n).padStart(2, '0');
const app = (path) => ({ text: '📱 Открыть в приложении', web_app: { url: SITE_URL + path } });
const srcBtn = (u) =>
  /^https?:\/\//.test(u || '') && u.length <= 1024 ? [{ text: '🔗 Официальный источник', url: u }] : [];
const cb = (text, data) => ({ text, callback_data: data });
const MENU = cb('🏠 Меню', 's:m');
const PF = { a: () => true, y: (x) => x.ok, n: (x) => !x.ok };
const fOf = (f) => (PF[f] ? f : 'a');
const pageOf = (p, n) => Math.max(0, Math.min(Math.floor((n - 1) / PAGE), Number(p) || 0));
const num = (n) => Math.max(0, Math.floor(Number(n) || 0));

// нижняя строка листалки: ◀️ · стр. X/Y · ▶️ (только если страниц больше одной)
function nav(total, page, mk) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages < 2) return [];
  return [
    [
      cb(page > 0 ? '◀️' : '·', page > 0 ? mk(page - 1) : 's:n'),
      cb(`стр. ${page + 1}/${pages}`, 's:n'),
      cb(page < pages - 1 ? '▶️' : '·', page < pages - 1 ? mk(page + 1) : 's:n'),
    ],
  ];
}
const slice = (arr, page) => arr.slice(page * PAGE, page * PAGE + PAGE);
const block = (title, body) => (body ? `\n\n<b>${title}</b>\n${esc(body)}` : '');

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
// номера текущей страницы: 2 ряда по 3, если пунктов больше трёх — широкие кнопки на телефоне
export function numPad(n, mk) {
  const btns = Array.from({ length: n }, (_, i) => cb(` ${i + 1} `, mk(i)));
  if (!n) return [];
  if (n <= 3) return [btns];
  return [btns.slice(0, 3), btns.slice(3)];
}

export function menuView(sum, now) {
  const t = msk(now);
  const g = lawGroups(sum, now);
  const nl = g.today.length + g.tomorrow.length + g.week.length;
  const n = notes(sum, now);
  const pl = sum.pl;
  const yes = pl ? pl.items.filter((x) => x.ok).length : 0;
  const lines = [`<b>${t.h < 12 ? 'Утренняя сводка' : 'Сводка дня'} · ${hdo(t)}</b>`, ''];
  lines.push('⚖️ <b>Законы вступают в силу</b>');
  lines.push(`Сегодня: ${g.today.length} · Завтра: ${g.tomorrow.length} · За 7 дней: ${g.week.length}`);
  lines.push('');
  if (pl) {
    lines.push(`🏛 <b>Пленарное заседание</b> (${hd(pl.d)})`);
    lines.push(`Всего ${pl.items.length} · принято ${yes} · отклонено ${pl.items.length - yes}`);
    if (n.pl) lines.push(n.pl);
  } else {
    lines.push('🏛 <b>Пленарное заседание</b>', 'Нет данных');
  }
  lines.push('');
  if (sum.og) {
    lines.push(`🏢 <b>Работа госорганов</b> (${hd(sum.og.d)})`);
    lines.push(docsWord(sum.og.items.length));
    if (n.og) lines.push(n.og);
  } else {
    lines.push('🏢 <b>Работа госорганов</b>', 'Нет данных');
  }
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      [cb(`⚖️ Законы вступают в силу (${nl})`, 's:l:0')],
      [cb(`🏛 Пленарное заседание (${pl ? pl.items.length : 0})`, 's:p:a:0')],
      [cb(`🏢 Работа госорганов (${sum.og ? sum.og.items.length : 0})`, 's:g:0')],
      [{ text: '📅 Открыть календарь', web_app: { url: SITE_URL } }],
    ],
  };
}

export function lawsView(sum, now, page) {
  const g = lawGroups(sum, now);
  const all = [...g.today.map((x) => x), ...g.tomorrow.map((x) => x), ...g.week.map((x) => x)];
  const p = pageOf(page, all.length);
  const pageItems = slice(all, p);
  const lines = [
    '<b>Законы вступают в силу</b>',
    '',
    `Сегодня: ${g.today.length}`,
    `Завтра: ${g.tomorrow.length}`,
    `Ближайшие 7 дней: ${g.week.length}`,
  ];
  if (pageItems.length) {
    lines.push('');
    pageItems.forEach((x, i) => lines.push(`${i + 1}. ${esc(x.t)} (${x.d.slice(0, 5)})`));
  } else if (!all.length) {
    lines.push('', 'В ближайшие 7 дней законов, вступающих в силу, нет.');
  }
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      ...numPad(pageItems.length, (i) => `s:lc:${pageItems[i].id}:${p}`),
      ...nav(all.length, p, (q) => `s:l:${q}`),
      [MENU],
    ],
  };
}
export function lawCardView(sum, now, id, page) {
  const x = (sum.laws || []).find((l) => l.id === id);
  if (!x) return null;
  const [a, b, c] = x.d.split('.').map(Number);
  const t = msk(now);
  const k = Math.round((Date.UTC(c, b - 1, a) - Date.UTC(t.y, t.mo, t.d)) / 864e5);
  const when = k === 0 ? 'сегодня' : k === 1 ? 'завтра' : hd(x.d);
  const text =
    `<b>${esc(x.t)}</b>\n${esc(x.n)}\nВступает в силу: ${when} (${x.d})` +
    block('Суть', x.s) +
    block('Кого коснётся', x.w);
  return {
    text: fitMsg(text),
    kb: [[app(`?tab=l&law=${x.id}`)], srcBtn(x.u), [cb('← К списку', `s:l:${num(page)}`), MENU]].filter(
      (r) => r.length,
    ),
  };
}

export function plenView(sum, f, page) {
  const pl = sum.pl;
  if (!pl) return { text: '<b>Пленарное заседание</b>\n\nНет данных.', kb: [[MENU]] };
  f = fOf(f);
  const yes = pl.items.filter(PF.y).length;
  const cnt = { a: pl.items.length, y: yes, n: pl.items.length - yes };
  const list = pl.items.filter(PF[f]);
  const p = pageOf(page, list.length);
  const pageItems = slice(list, p);
  const lab = { a: 'Все', y: 'Принято', n: 'Отклонено' };
  const filters = ['a', 'y', 'n'].map((k) =>
    cb(k === f ? `• ${lab[k]} (${cnt[k]}) •` : `${lab[k]} (${cnt[k]})`, `s:p:${k}:0`),
  );
  const lines = [`<b>Пленарное заседание · ${hd(pl.d)}</b>`, `Всего ${cnt.a} · принято ${cnt.y} · отклонено ${cnt.n}`];
  if (pageItems.length) {
    lines.push('');
    pageItems.forEach((x, i) => lines.push(`${i + 1}. ${x.ok ? '✅' : '❌'} ${esc(x.t)}`));
  }
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      filters,
      ...numPad(pageItems.length, (i) => `s:pc:${f}:${p}:${pageItems[i].id}`),
      ...nav(list.length, p, (q) => `s:p:${f}:${q}`),
      [MENU],
    ],
  };
}
export function plenCardView(sum, f, page, id) {
  const pl = sum.pl;
  const x = pl && pl.items.find((v) => v.id === id);
  if (!x) return null;
  const text =
    `<b>${esc(x.t)}</b>\nЗаконопроект № ${esc(x.no)}${x.r ? ' · ' + esc(x.r) : ''}\n${x.ok ? '✅ Принят' : '❌ Отклонён'}` +
    block('Суть', x.s) +
    block('Кого коснётся', x.w);
  return {
    text: fitMsg(text),
    kb: [[app(`?d=${pl.d}&v=${x.id}`)], [cb('← К списку', `s:p:${fOf(f)}:${num(page)}`), MENU]],
  };
}

export function orgsView(sum, page) {
  const og = sum.og;
  if (!og) return { text: '<b>Работа госорганов</b>\n\nНет данных.', kb: [[MENU]] };
  const gs = orgGroups(og);
  const p = pageOf(page, gs.length);
  const kb = slice(gs, p).map((g) => [cb(`${g.on} — ${g.docs.length}`, `s:gd:${g.o}:0`)]);
  kb.push(...nav(gs.length, p, (q) => `s:g:${q}`));
  kb.push([MENU]);
  return {
    text: fitMsg(`<b>Работа госорганов · ${hd(og.d)}</b>\n${docsWord(og.items.length)}, органов: ${gs.length}`),
    kb,
  };
}
export function orgDocsView(sum, o, page) {
  const g = sum.og && orgGroups(sum.og).find((x) => x.o === o);
  if (!g) return null;
  const p = pageOf(page, g.docs.length);
  const pageItems = slice(g.docs, p);
  const lines = [`<b>${esc(g.on)} · ${hd(sum.og.d)}</b>`, docsWord(g.docs.length)];
  if (pageItems.length) {
    lines.push('');
    pageItems.forEach((x, i) => lines.push(`${i + 1}. ${esc(x.t)}`));
  }
  return {
    text: fitMsg(lines.join('\n')),
    kb: [
      ...numPad(pageItems.length, (i) => `s:gc:${o}:${p}:${g.docs.indexOf(pageItems[i])}`),
      ...nav(g.docs.length, p, (q) => `s:gd:${o}:${q}`),
      [cb('← Органы', 's:g:0'), MENU],
    ],
  };
}
export function orgCardView(sum, o, page, i) {
  const g = sum.og && orgGroups(sum.og).find((x) => x.o === o);
  const x = g && g.docs[num(i)];
  if (!x) return null;
  const text =
    `<b>${esc(x.t)}</b>\n${esc(x.on)} · ${esc(x.k)}${x.n ? ' № ' + esc(x.n) : ''}` +
    block('Суть', x.s) +
    block('Кого коснётся', x.w);
  return {
    text: fitMsg(text),
    kb: [
      [app(`?tab=c&d=${sum.og.d}&view=days`)],
      srcBtn(x.u),
      [cb('← К документам', `s:gd:${o}:${num(page)}`), MENU],
    ].filter((r) => r.length),
  };
}

// экран по коду callback_data; null — код не разобран (покажем меню)
export function viewFor(code, sum, now) {
  const a = String(code || '').split(':');
  if (a[0] !== 's') return null;
  switch (a[1]) {
    case 'm':
      return menuView(sum, now);
    case 'l':
      return lawsView(sum, now, a[2]);
    case 'lc':
      return lawCardView(sum, now, a[2], a[3]) || lawsView(sum, now, a[3]);
    case 'p':
      return plenView(sum, a[2], a[3]);
    case 'pc':
      return plenCardView(sum, a[2], a[3], a[4]) || plenView(sum, a[2], a[3]);
    case 'g':
      return orgsView(sum, a[2]);
    case 'gd':
      return orgDocsView(sum, a[2], a[3]) || orgsView(sum, 0);
    case 'gc':
      return orgCardView(sum, a[2], a[3], a[4]) || orgDocsView(sum, a[2], a[3]) || orgsView(sum, 0);
    default:
      return null;
  }
}
