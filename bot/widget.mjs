// 03.12.2026: виджет «Сводка» бота @kalendar_zakonov_bot — HTML-виджет Telegram (Bot API 10.4, https://core.telegram.org/bots/widgets).
// Лимиты: HTML ≤ 32768 байт и ≤ 4096 байт после zlib (уровень 9); состояние виджета (chat_data) и ответ на запрос (answerWidgetQuery) — по ≤ 1024 байт;
// у виджета нет сети и прокрутки (высота до 600 px). Поэтому виджет — тонкий клиент: каждый экран (меню, список, карточка) бот собирает из
// feed/summary.json сайта (web/extras.mjs, реальные данные календаря) и отдает в ответ на TelegramWidget.request(код); код запроса ≤ 64 байт и сам несёт всё, что нужно
// (бот состояния не хранит): M — меню; L:стр — законы; l:id:стр — закон; P:фильтр:стр — пленарное; c:id:фильтр:стр — законопроект;
// G:стр — органы; g:орган:стр — документы органа; d:орган:№:стр — документ.
export const BOT_APP = 'https://t.me/kalendar_zakonov_bot/app?startapp=';
export const LIMIT = 1000; // запас до 1024 байт
const enc = new TextEncoder();
export const bytes = (s) => enc.encode(s).length;
const MON = [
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
// время по Москве (UTC+3)
export const msk = (now) => {
  const m = new Date(now + 3 * 36e5);
  return {
    y: m.getUTCFullYear(),
    mo: m.getUTCMonth(),
    d: m.getUTCDate(),
    h: m.getUTCHours(),
    mi: m.getUTCMinutes(),
    wd: m.getUTCDay(),
  };
};
const day0 = (o) => Date.UTC(o.y, o.mo, o.d);
const pdm = (s) => {
  const [a, b, c] = String(s).split('.').map(Number);
  return Date.UTC(c, b - 1, a);
};
export const hd = (s) => {
  const [a, b] = String(s).split('.').map(Number);
  return `${a} ${MON[b - 1]}`;
};
export const hdo = (o) => `${o.d} ${MON[o.mo]}`;
export const p2 = (n) => String(n).padStart(2, '0');
export const dstr = (o) => `${p2(o.d)}.${p2(o.mo + 1)}.${o.y}`;
export const cutw = (s, n) => {
  s = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;
};
export const lawNo = (n) => (/№\s*([^\s,;()]+)/.exec(n || '') || [])[1] || '';
export const okLink = (u) =>
  /^https:\/\//.test(u || '') && u.length <= 256 && !/^https:\/\/(t\.me|telegram\.me|telegram\.dog)(\/|$)/.test(u);

// ---------- группы данных ----------
export function lawGroups(sum, now) {
  const t0 = day0(msk(now));
  const g = { today: [], tomorrow: [], week: [] };
  for (const x of sum.laws || []) {
    const k = Math.round((pdm(x.d) - t0) / 864e5);
    if (k === 0) g.today.push(x);
    else if (k === 1) g.tomorrow.push(x);
    else if (k >= 2 && k <= 7) g.week.push(x);
  }
  return g;
}
const upd = (sum, t) => {
  const u = msk(Date.parse(sum.u || ''));
  return Number.isNaN(u.y) || u.y !== t.y || u.mo !== t.mo || u.d !== t.d ? '' : `${p2(u.h)}:${p2(u.mi)}`;
};
// заметки «данные появятся позже»: после 12:00 МСК, и только если они уместны (пленарный день по календарю; будний день)
export function notes(sum, now) {
  const t = msk(now);
  const after = t.h >= 12;
  const today = dstr(t);
  const pl = (sum.cal || []).includes(today) && !(sum.pl && sum.pl.d === today);
  const og = t.wd >= 1 && t.wd <= 5 && !(sum.og && sum.og.d === today);
  return {
    pl: after && pl ? `Результаты за ${hdo(t)} появятся после 20:00` : '',
    og: after && og ? `Свежие документы за ${hdo(t)} появятся в течение дня` : '',
  };
}

// ---------- экраны (каждый ≤ 1024 байт) ----------
export function menuScreen(sum, now) {
  const t = msk(now);
  const g = lawGroups(sum, now);
  const n = notes(sum, now);
  const u = t.h >= 12 ? upd(sum, t) : '';
  const items = [
    [
      'Законы вступают в силу',
      `Сегодня: ${g.today.length} · завтра: ${g.tomorrow.length} · ближайшие 7 дней: ${g.week.length}`,
      'L:0',
    ],
    [
      'Пленарное заседание',
      sum.pl ? `Итоги голосований · ${hd(sum.pl.d)}${n.pl ? '\n' + n.pl : ''}` : 'Нет данных',
      'P:a:0',
    ],
    [
      'Работа госорганов',
      sum.og ? `Документы органов · ${hd(sum.og.d)}${n.og ? '\n' + n.og : ''}` : 'Нет данных',
      'G:0',
    ],
  ];
  return {
    m: 1,
    h: t.h < 12 ? 'Утренняя сводка' : 'Сводка дня',
    s: hdo(t) + (u ? ` · обновлено в ${u}` : ''),
    i: items,
  };
}

// постраничная упаковка: страница — столько записей, чтобы ответ уложился в LIMIT байт
function paginate(base, ents, page, nav) {
  const size = (arr) =>
    bytes(JSON.stringify({ ...base, i: arr.map((f) => f(99)), pg: ['xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx', '99/99'] }));
  const pages = [];
  let cur = [];
  for (const f of ents) {
    if (cur.length && size([...cur, f]) > LIMIT) {
      pages.push(cur);
      cur = [];
    }
    cur.push(f);
  }
  if (cur.length || !pages.length) pages.push(cur);
  const p = Math.min(Math.max(+page || 0, 0), pages.length - 1);
  const out = { ...base, i: pages[p].map((f) => f(p)) };
  if (pages.length > 1)
    out.pg = [p > 0 ? nav(p - 1) : '', p < pages.length - 1 ? nav(p + 1) : '', `${p + 1}/${pages.length}`];
  return out;
}
function fitCard(scr) {
  const c = scr.c;
  for (let k = 0; k < 80 && bytes(JSON.stringify(scr)) > LIMIT; k++) {
    if ((c.S || '').length > 100) c.S = cutw(c.S, Math.floor(c.S.length * 0.88));
    else if ((c.W || '').length > 50) c.W = cutw(c.W, Math.floor(c.W.length * 0.85));
    else if (c.t.length > 60) c.t = cutw(c.t, Math.floor(c.t.length * 0.85));
    else if (c.l) delete c.l;
    else break;
  }
  return scr;
}

export function lawsScreen(sum, now, page) {
  const g = lawGroups(sum, now);
  const ents = [];
  for (const [name, arr] of [
    ['Сегодня', g.today],
    ['Завтра', g.tomorrow],
    ['Ближайшие 7 дней', g.week],
  ]) {
    ents.push(() => '#' + name);
    if (!arr.length) ents.push(() => '-Законов нет');
    for (const x of arr) {
      const no = lawNo(x.n);
      ents.push((p) => [cutw(x.t, 70), `${x.d.slice(0, 5)}${no ? ' · № ' + no : ''}`, `l:${x.id}:${p}`]);
    }
  }
  return paginate({ bk: 'M', h: 'Законы вступают в силу' }, ents, page, (p) => `L:${p}`);
}
export function lawCard(sum, now, id, page) {
  const x = (sum.laws || []).find((l) => l.id === id);
  if (!x) return null;
  const k = Math.round((pdm(x.d) - day0(msk(now))) / 864e5);
  const when = k === 0 ? 'сегодня' : k === 1 ? 'завтра' : hd(x.d);
  return fitCard({
    bk: `L:${page}`,
    c: { y: 'Закон', nm: cutw(x.n, 70), t: x.t, b: ['soon', 'вступает ' + when], S: x.s, W: x.w, a: 'law_' + id },
  });
}

const PF = { a: () => true, y: (x) => x.ok, n: (x) => !x.ok };
export function plenScreen(sum, now, f, page) {
  const pl = sum.pl;
  if (!pl) return { bk: 'M', h: 'Пленарное заседание', n: 'Нет данных', i: [] };
  const all = pl.items;
  const yes = all.filter((x) => x.ok).length;
  const fl = PF[f] ? f : 'a';
  const ents = all
    .filter(PF[fl])
    .map((x) => (p) => [
      cutw(x.t, 70),
      `${x.ok ? 'Принят' : 'Отклонён'}${x.r ? ' · ' + x.r : ''}`,
      `c:${x.id}:${fl}:${p}`,
      x.ok ? 'y' : 'n',
    ]);
  const base = {
    bk: 'M',
    h: 'Пленарное заседание',
    s: hd(pl.d),
    f: [
      [String(all.length), 'всего', fl === 'a' ? 1 : 0, 'P:a:0', ''],
      [String(yes), 'принято', fl === 'y' ? 1 : 0, 'P:y:0', 'y'],
      [String(all.length - yes), 'отклонено', fl === 'n' ? 1 : 0, 'P:n:0', 'n'],
    ],
  };
  const n = notes(sum, now).pl;
  if (n) base.n = n;
  return paginate(base, ents, page, (p) => `P:${fl}:${p}`);
}
export function plenCard(sum, id, f, page) {
  const pl = sum.pl;
  const x = pl && pl.items.find((v) => v.id === id);
  if (!x) return null;
  const dd = pl.d.replace(/\./g, '');
  return fitCard({
    bk: `P:${PF[f] ? f : 'a'}:${page}`,
    c: {
      y: 'Законопроект',
      nm: '№ ' + x.no,
      t: x.t,
      b: [x.ok ? 'y' : 'n', x.ok ? 'Принят' : 'Отклонён'],
      r: x.r,
      S: x.s,
      W: x.w,
      a: `d${dd}_v${x.id}`,
    },
  });
}

export const orgGroups = (og) => {
  const m = new Map();
  for (const x of og.items) (m.get(x.o) || m.set(x.o, { o: x.o, on: x.on, docs: [] }).get(x.o)).docs.push(x);
  return [...m.values()].sort((a, b) => b.docs.length - a.docs.length || a.on.localeCompare(b.on, 'ru'));
};
export const docsWord = (n) => {
  const a = n % 10;
  const b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? 'документ' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'документа' : 'документов'}`;
};
export function orgsScreen(sum, now, page) {
  const og = sum.og;
  if (!og) return { bk: 'M', h: 'Работа госорганов', n: 'Нет данных', i: [] };
  const ents = orgGroups(og).map((g) => (p) => [g.on, docsWord(g.docs.length), `g:${g.o}:${p}`]);
  const base = { bk: 'M', h: 'Работа госорганов', s: hd(og.d) };
  const n = notes(sum, now).og;
  if (n) base.n = n;
  return paginate(base, ents, page, (p) => `G:${p}`);
}
export function orgDocs(sum, o, page) {
  const g = sum.og && orgGroups(sum.og).find((x) => x.o === o);
  if (!g) return null;
  const ents = g.docs.map((x, i) => (p) => [cutw(x.t, 70), `${x.k}${x.n ? ' № ' + x.n : ''}`, `d:${o}:${i}:${p}`]);
  return paginate({ bk: 'G:0', h: g.on, s: hd(sum.og.d) }, ents, page, (p) => `g:${o}:${p}`);
}
export function orgCard(sum, o, i, page) {
  const g = sum.og && orgGroups(sum.og).find((x) => x.o === o);
  const x = g && g.docs[+i];
  if (!x) return null;
  const c = {
    y: x.k,
    o: x.on,
    t: x.t,
    nm: x.n ? '№ ' + x.n : '',
    b: ['soon', 'документ'],
    S: x.s,
    W: x.w,
    a: 'c' + sum.og.d.replace(/\./g, ''),
  };
  if (okLink(x.u)) c.l = x.u;
  return fitCard({ bk: `g:${o}:${page}`, c });
}

// код запроса виджета → экран или null (неизвестный/устаревший запрос)
export function answerFor(code, sum, now) {
  const c = String(code || '').split(':');
  const pg = (v) => Math.min(Math.max(parseInt(v, 10) || 0, 0), 99);
  const key = (v) => (/^[a-z0-9]{1,16}$/.test(v || '') ? v : '');
  switch (c[0]) {
    case 'M':
      return menuScreen(sum, now);
    case 'L':
      return lawsScreen(sum, now, pg(c[1]));
    case 'l':
      return lawCard(sum, now, key(c[1]), pg(c[2]));
    case 'P':
      return plenScreen(sum, now, c[1], pg(c[2]));
    case 'c':
      return plenCard(sum, key(c[1]), c[2], pg(c[3]));
    case 'G':
      return orgsScreen(sum, now, pg(c[1]));
    case 'g':
      return orgDocs(sum, key(c[1]), pg(c[2]));
    case 'd':
      return orgCard(sum, key(c[1]), pg(c[2]), pg(c[3]));
    default:
      return null;
  }
}
// ответ виджету: строка ≤ 1024 байт; ошибка — {x: текст}
export function answerData(code, sum, now) {
  let scr = null;
  try {
    scr = sum ? answerFor(code, sum, now) : null;
  } catch (e) {
    console.error('widget answer', String(e && e.message));
  }
  if (!sum) return JSON.stringify({ x: 'Данные календаря временно недоступны' });
  if (!scr) return JSON.stringify({ x: 'Экран устарел, нажмите «Назад»' });
  const s = JSON.stringify(scr);
  return bytes(s) <= 1024 ? s : JSON.stringify({ x: 'Слишком много данных для экрана' });
}

// ---------- текстовая сводка (запасной вариант, если sendWidget недоступен) ----------
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
export function summaryText(sum, now) {
  const t = msk(now);
  const g = lawGroups(sum, now);
  const n = notes(sum, now);
  const out = [
    `<b>${t.h < 12 ? 'Утренняя сводка' : 'Сводка дня'}</b> · ${hdo(t)}`,
    '',
    '<b>Законы вступают в силу</b>',
  ];
  for (const [name, arr] of [
    ['Сегодня', g.today],
    ['Завтра', g.tomorrow],
    ['Ближайшие 7 дней', g.week],
  ]) {
    out.push(`${name}: ${arr.length ? '' : 'нет'}`.trim());
    for (const x of arr.slice(0, 6)) out.push(`• ${esc(cutw(x.t, 90))} — ${x.d.slice(0, 5)}`);
  }
  out.push('', `<b>Пленарное заседание${sum.pl ? ' · ' + hd(sum.pl.d) : ''}</b>`);
  if (sum.pl) {
    const yes = sum.pl.items.filter((x) => x.ok).length;
    out.push(`Всего: ${sum.pl.items.length} · принято: ${yes} · отклонено: ${sum.pl.items.length - yes}`);
  } else out.push('Нет данных');
  if (n.pl) out.push(n.pl);
  out.push('', `<b>Работа госорганов${sum.og ? ' · ' + hd(sum.og.d) : ''}</b>`);
  if (sum.og) for (const g2 of orgGroups(sum.og)) out.push(`${esc(g2.on)} — ${docsWord(g2.docs.length)}`);
  else out.push('Нет данных');
  if (n.og) out.push(n.og);
  return out.join('\n');
}

// ---------- HTML виджета ----------
// Только то, что есть в профиле 1: инлайновые CSS и JS, цвета — переменные темы Telegram (запасные значения — тёмная палитра макета), light-dark() для статусов.
export const WIDGET_HTML = String.raw`<style>
:root{color-scheme:light dark;--bg2:var(--tg-theme-secondary-bg-color,#15202b);--tx:var(--tg-theme-text-color,#fff);--hi:var(--tg-theme-hint-color,#8b9aa5);--ac:var(--tg-theme-link-color,#2ea6ff);--bt:var(--tg-theme-button-color,#2ea6ff);--bx:var(--tg-theme-button-text-color,#fff);--gr:light-dark(#2e7d32,#4caf50);--rd:light-dark(#d32f2f,#ef5350)}
body{margin:0;padding:0}
#a{padding:12px 12px max(12px,env(safe-area-inset-bottom))}
.bk{display:inline-block;margin-bottom:8px;color:var(--ac);font-size:14px}
.h{font-size:17px;font-weight:700}
.s{margin:2px 0 10px;color:var(--hi);font-size:13px}
.nt{margin:0 0 10px;padding:8px 10px;border-radius:8px;background:var(--bg2);color:var(--ac);font-size:13px}
.g{margin:12px 0 6px;color:var(--hi);font-size:12px;font-weight:600;text-transform:uppercase}
.em{padding:4px 2px;color:var(--hi);font-size:14px}
.it{margin-bottom:6px;padding:10px 12px;border-radius:8px;background:var(--bg2);font-size:14.5px}
.mb{margin-bottom:8px;padding:14px 16px;border-radius:10px;font-size:15px;font-weight:500}
.it small{display:block;margin-top:2px;color:var(--hi);font-size:12px;font-weight:400;white-space:pre-line}
.it small.y{color:var(--gr)}.it small.n{color:var(--rd)}
.fs{display:flex;gap:8px;margin-bottom:10px}
.f{flex:1;padding:10px 4px;border:2px solid transparent;border-radius:10px;background:var(--bg2);text-align:center}
.f.on{border-color:var(--ac)}
.f b{display:block;font-size:20px}.f.y b{color:var(--gr)}.f.n b{color:var(--rd)}
.f span{color:var(--hi);font-size:11px}
.pg{display:flex;align-items:center;justify-content:space-between;margin-top:6px;color:var(--hi);font-size:13px}
.pg i{min-width:44px;padding:6px 14px;border-radius:8px;background:var(--bg2);color:var(--ac);font-size:18px;font-style:normal;text-align:center}
h2{margin:4px 0 8px;font-size:16px;line-height:1.3}
.nm{color:var(--ac);font-size:13px}
.tx{font-size:14px;line-height:1.45}
.lb{margin:12px 0 4px;color:var(--hi);font-size:12px;font-weight:600;text-transform:uppercase}
.bd{display:inline-block;margin-top:6px;padding:3px 8px;border-radius:8px;font-size:12px;font-weight:600}
.bd.y{background:light-dark(#e3f4e8,#1b5e20);color:light-dark(#2e7d32,#81c784)}
.bd.n{background:light-dark(#fdeaea,#b71c1c);color:light-dark(#c62828,#ef9a9a)}
.bd.soon{background:light-dark(#e3f2fd,#0d47a1);color:light-dark(#1565c0,#90caf9)}
button{display:block;width:100%;margin-top:12px;padding:12px;border:0;border-radius:10px;background:var(--bt);color:var(--bx);font-size:15px;font-weight:600}
button.o{margin-top:8px;background:var(--bg2);color:var(--ac)}
#m{margin-top:8px;color:var(--hi);font-size:12px}
</style>
<div id="a"></div><div id="m"></div>
<script>
var T=window.TelegramWidget,A=document.getElementById('a'),M=document.getElementById('m'),S=null,B=0;
function e(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n}
function ask(r){if(B||!T)return;B=1;M.textContent='Загрузка…';T.request(r).then(function(a){B=0;var j;try{j=JSON.parse(a.result)}catch(_){j={x:'Ошибка ответа'}}if(j.x){M.textContent=j.x}else{S=j;M.textContent='';try{localStorage.setItem('s',a.result)}catch(_){}draw()}},function(x){B=0;M.textContent=x&&x.code==='RATE_LIMITED'?'Слишком часто, подождите немного':'Не удалось загрузить, попробуйте ещё раз'})}
function draw(){
A.replaceChildren();var s=S,c,k;if(!s)return;
if(s.bk){k=e('div','bk','← Назад');k.onclick=function(){ask(s.bk)};A.append(k)}
if(s.h)A.append(e('div','h',s.h));
if(s.s)A.append(e('div','s',s.s));
if(s.n)A.append(e('div','nt',s.n));
if(s.f){k=e('div','fs');s.f.forEach(function(q){var d=e('div','f '+q[4]+(q[2]?' on':''));d.append(e('b','',q[0]),e('span','',q[1]));d.onclick=function(){ask(q[3])};k.append(d)});A.append(k)}
(s.i||[]).forEach(function(q){
if(typeof q==='string'){A.append(e('div',q[0]==='#'?'g':'em',q.slice(1)));return}
var d=e('div','it'+(s.m?' mb':''),q[0]);if(q[1])d.append(e('small',q[3]||'',q[1]));d.onclick=function(){ask(q[2])};A.append(d)});
if(s.pg){k=e('div','pg');var p=e('i','',s.pg[0]?'‹':''),n=e('i','',s.pg[1]?'›':'');if(s.pg[0])p.onclick=function(){ask(s.pg[0])};else p.style.visibility='hidden';if(s.pg[1])n.onclick=function(){ask(s.pg[1])};else n.style.visibility='hidden';k.append(p,e('span','',s.pg[2]),n);A.append(k)}
if(c=s.c){
if(c.y)A.append(e('div','nm',c.y));if(c.o)A.append(e('div','tx',c.o));
A.append(e('h2','',c.t));if(c.nm)A.append(e('div','nm',c.nm));
if(c.b)A.append(e('span','bd '+c.b[0],c.b[1]));
if(c.r)A.append(e('div','lb','Чтение'),e('div','tx',c.r));
if(c.S)A.append(e('div','lb','Суть'),e('div','tx',c.S));
if(c.W)A.append(e('div','lb','Кого коснётся'),e('div','tx',c.W));
if(c.a){k=e('button','','Открыть в приложении');k.onclick=function(){T.openTelegramLink('https://t.me/kalendar_zakonov_bot/app?startapp='+c.a)};A.append(k)}
if(c.l){k=e('button','o','Официальный источник');k.onclick=function(){T.openLink(c.l)};A.append(k)}}
}
try{S=JSON.parse(localStorage.getItem('s'))}catch(_){}
if(!S)try{S=JSON.parse(T.chatData)}catch(_){}
draw();if(T)T.ready();
</script>`;
