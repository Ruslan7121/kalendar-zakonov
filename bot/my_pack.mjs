// Компактная упаковка наборов «Моих интересов» в параметр start= (до 64 символов [A-Za-z0-9_-]).
// Используется как запасной путь, когда POST /sub на *.workers.dev не доходит (сеть/блокировка).
// Префикс my_; дальше — base64url битового потока версии 0 (см. packMyStart).
// Списки меток должны совпадать с ZW/ZT/ZC в src/canvas.tsx (проверяет tests/js/test_my_pack.mjs).

export const MY_PREFIX = 'my_';
export const MY_START_MAX = 64;
export const BOT_TG = 'https://t.me/kalendar_zakonov_bot';
export const MY_ZW = [
  'Семьи с детьми',
  'Пенсионеры',
  'Военнослужащие и участники СВО',
  'Студенты и молодежь',
  'Работники',
  'Предприниматели и самозанятые',
  'Автомобилисты',
  'Владельцы жилья и арендаторы',
  'Люди с инвалидностью',
  'Сельские жители',
  'Избиратели',
  'Иностранные граждане',
  'Нотариусы и адвокаты',
  'Подозреваемые и осужденные',
  'Пациенты',
  'Пассажиры',
  'Малоимущие',
  'Пострадавшие от терактов и ЧС',
  'Органы власти и госкомпании',
  'Садоводы',
  'Фермеры и аграрии',
  'Заемщики и должники',
  'Владельцы оружия',
  'Владельцы животных',
  'Инвесторы',
  'Клиенты банков',
  'Банки и финансовые организации',
  'Коренные малочисленные народы',
  'Все граждане',
  'Участники судебных дел',
  'Депутаты Госдумы',
];
export const MY_ZT = [
  'Налоги',
  'Пособия и выплаты',
  'Жилье и ЖКХ',
  'Работа и зарплата',
  'Здравоохранение',
  'Образование',
  'Транспорт и ПДД',
  'Интернет и связь',
  'Штрафы и уголовная ответственность',
  'Финансы и банки',
  'Миграция',
  'Выборы',
  'Нотариат и юридическая помощь',
  'Земля и сельское хозяйство',
  'Госуправление и местная власть',
  'Оружие',
  'Бизнес и инвестиции',
  'Алкоголь, табак и азартные игры',
  'Бюджет',
  'Безопасность и оборона',
  'Суды и правосудие',
  'Международные отношения',
  'Природа и экология',
  'Наука и космос',
  'Культура и спорт',
  'Животные',
  'Цены и торговля',
];
export const MY_ZC = [
  'Новая выплата или льгота',
  'Новый запрет или штраф',
  'Рост или снижение платежей',
  'Новые права',
  'Новые обязанности или документы',
  'Изменение порядка и процедур',
  'Новые полномочия госорганов',
  'Смягчение наказания',
  'Международный договор',
  'Утверждение бюджета или отчета',
  'Назначение на должность',
  'Обращение или поручение',
];

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

const only = (a, dict) => [...new Set((Array.isArray(a) ? a : []).filter((v) => dict.includes(v)))];

export const normMySets = (sets) =>
  (Array.isArray(sets) ? sets : [])
    .map((s) => ({
      w: only(s && s.w, MY_ZW),
      t: only(s && s.t, MY_ZT),
      c: only(s && s.c, MY_ZC),
      on: !!(s && s.on),
    }))
    .filter((s) => s.w.length + s.t.length + s.c.length > 0)
    .slice(0, 10);

const writeBits = (sets) => {
  const bits = [];
  const w = (v, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  w(0, 4);
  w(sets.length, 4);
  for (const s of sets) {
    const ww = s.w.map((v) => MY_ZW.indexOf(v));
    const tt = s.t.map((v) => MY_ZT.indexOf(v));
    const cc = s.c.map((v) => MY_ZC.indexOf(v));
    w(s.on ? 1 : 0, 1);
    w(ww.length, 5);
    w(tt.length, 5);
    w(cc.length, 4);
    ww.forEach((i) => w(i, 5));
    tt.forEach((i) => w(i, 5));
    cc.forEach((i) => w(i, 4));
  }
  return bits;
};

const toB64 = (bits) => {
  const b = bits.slice();
  while (b.length % 6) b.push(0);
  let s = '';
  for (let i = 0; i < b.length; i += 6) {
    let v = 0;
    for (let j = 0; j < 6; j++) v = (v << 1) | b[i + j];
    s += ABC[v];
  }
  return s;
};

const fromB64 = (s) => {
  if (!s || /[^A-Za-z0-9_-]/.test(s)) return null;
  const bits = [];
  for (const ch of s) {
    const v = ABC.indexOf(ch);
    if (v < 0) return null;
    for (let i = 5; i >= 0; i--) bits.push((v >> i) & 1);
  }
  return bits;
};

const readBits = (bits) => {
  let i = 0;
  const r = (n) => {
    if (i + n > bits.length) return null;
    let v = 0;
    for (let k = 0; k < n; k++) v = (v << 1) | bits[i++];
    return v;
  };
  const ver = r(4);
  const n = r(4);
  if (ver !== 0 || n == null || n < 1 || n > 10) return null;
  const sets = [];
  for (let s = 0; s < n; s++) {
    const on = r(1);
    const nw = r(5);
    const nt = r(5);
    const nc = r(4);
    if (on == null || nw == null || nt == null || nc == null) return null;
    if (nw > MY_ZW.length || nt > MY_ZT.length || nc > MY_ZC.length) return null;
    const take = (cnt, dict, w) => {
      const a = [];
      for (let k = 0; k < cnt; k++) {
        const x = r(w);
        if (x == null || x >= dict.length) return null;
        a.push(dict[x]);
      }
      return a;
    };
    const w = take(nw, MY_ZW, 5);
    const t = take(nt, MY_ZT, 5);
    const c = take(nc, MY_ZC, 4);
    if (!w || !t || !c || w.length + t.length + c.length === 0) return null;
    sets.push({ w, t, c, on: !!on });
  }
  while (i < bits.length) {
    if (bits[i++] !== 0) return null;
  }
  return sets;
};

export function packMyStart(sets) {
  const all = normMySets(sets);
  if (!all.length) return null;
  const tryPack = (ss) => {
    if (!ss.length) return null;
    const start = MY_PREFIX + toB64(writeBits(ss));
    if (start.length > MY_START_MAX) return null;
    return { start, packed: ss.length, total: all.length, url: `${BOT_TG}?start=${start}` };
  };
  let out = tryPack(all);
  if (out) return out;
  const ordered = [...all.filter((s) => s.on), ...all.filter((s) => !s.on)];
  for (let n = ordered.length - 1; n >= 1; n--) {
    out = tryPack(ordered.slice(0, n));
    if (out) return out;
  }
  return null;
}

export function unpackMyStart(raw) {
  const s = String(raw || '').trim();
  const body = s.startsWith(MY_PREFIX) ? s.slice(MY_PREFIX.length) : s;
  if (!body) return null;
  const bits = fromB64(body);
  return bits ? readBits(bits) : null;
}
