// 03.12.2026: компактная упаковка наборов «Моих интересов» в start= (до 64 символов) и сверка списков меток с src/canvas.tsx.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './load_canvas.mjs';
import {
  packMyStart,
  unpackMyStart,
  MY_ZW,
  MY_ZT,
  MY_ZC,
  MY_PREFIX,
  MY_START_MAX,
  BOT_TG,
} from '../../bot/my_pack.mjs';

const src = fs.readFileSync(path.join(ROOT, 'src', 'canvas.tsx'), 'utf8');
const list = (name) => {
  const m = src.match(new RegExp(`const ${name} = (\\[[^\\]]*?\\]);`));
  assert.ok(m, `в canvas.tsx нет ${name}`);
  return Function(`return (${m[1]})`)();
};
assert.deepEqual(MY_ZW, list('ZW'), 'MY_ZW расходится с ZW в canvas.tsx');
assert.deepEqual(MY_ZT, list('ZT'), 'MY_ZT расходится с ZT в canvas.tsx');
assert.deepEqual(MY_ZC, list('ZC'), 'MY_ZC расходится с ZC в canvas.tsx');

const ok = (start) => {
  assert.match(start, new RegExp(`^${MY_PREFIX}[A-Za-z0-9_-]+$`));
  assert.ok(start.length <= MY_START_MAX, `start длиннее 64: ${start.length} ${start}`);
};

// скриншот пользователя: 2 набора — 12 символов, круговой обмен точный
const USER = [
  { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [], on: true },
  { w: ['Военнослужащие и участники СВО'], t: [], c: [], on: true },
];
const u = packMyStart(USER);
assert.ok(u);
ok(u.start);
assert.equal(u.start.length, 12);
assert.equal(u.packed, 2);
assert.equal(u.url, `${BOT_TG}?start=${u.start}`);
assert.deepEqual(unpackMyStart(u.start), USER);
assert.deepEqual(unpackMyStart(u.start.slice(3)), USER, 'без префикса my_ тоже разбирается');

// 10 типичных наборов (по 2 метки) укладываются целиком
const ten = Array.from({ length: 10 }, (_, i) => ({
  w: [MY_ZW[i % MY_ZW.length]],
  t: [MY_ZT[i % MY_ZT.length]],
  c: [],
  on: true,
}));
const t = packMyStart(ten);
assert.ok(t);
ok(t.start);
assert.equal(t.packed, 10);
assert.deepEqual(unpackMyStart(t.start), ten);

// один набор со всеми 70 метками — ровно 64 символа
const all = [{ w: MY_ZW, t: MY_ZT, c: MY_ZC, on: true }];
const a = packMyStart(all);
assert.ok(a);
ok(a.start);
assert.equal(a.start.length, 64);
const back = unpackMyStart(a.start);
assert.deepEqual(back, all);

// выключенный набор сохраняет on: false; неизвестные метки отбрасываются
const off = packMyStart([{ w: ['Семьи с детьми', 'НЕТ ТАКОЙ'], t: [], c: [], on: false }]);
assert.deepEqual(unpackMyStart(off.start), [{ w: ['Семьи с детьми'], t: [], c: [], on: false }]);

// жирные 10 наборов не влезают целиком — упаковываются сколько влезает (сначала включённые)
const fat = Array.from({ length: 10 }, (_, i) => ({
  w: MY_ZW.slice(0, 5),
  t: MY_ZT.slice(0, 5),
  c: MY_ZC.slice(0, 3),
  on: i < 8,
}));
const f = packMyStart(fat);
assert.ok(f);
ok(f.start);
assert.equal(f.total, 10);
assert.ok(f.packed < 10 && f.packed >= 1);
assert.equal(unpackMyStart(f.start).length, f.packed);
assert.ok(
  unpackMyStart(f.start).every((s) => s.on),
  'при нехватке места сначала включённые',
);

assert.equal(packMyStart([]), null);
assert.equal(packMyStart([{ w: ['нет'], t: [], c: [], on: true }]), null);
assert.equal(unpackMyStart(''), null);
assert.equal(unpackMyStart('my_'), null);
assert.equal(unpackMyStart('my_!!!!'), null);
assert.equal(unpackMyStart('my_AAAA'), null, 'нулевые биты / версия или пусто');

console.log(
  `OK test_my_pack: 2 набора пользователя ${u.start.length} символов, 10 типичных ${t.start.length}, все метки ${a.start.length}, жирные ${f.packed} из ${f.total}`,
);
