// 03.12.2026: недоступные метки «Фильтров» и «Моих интересов» — по статистике всех карточек (ZTAG + LAWS).
// Без сети и браузера: настоящий код src/canvas.tsx (tests/js/load_canvas.mjs).
// Запуск: node tests/js/test_z_avail.mjs
import assert from 'node:assert/strict';
import { loadCanvas } from './load_canvas.mjs';

const T = await loadCanvas([
  'zMatch',
  'zHit',
  'zOff',
  'zOkG',
  'myTagRows',
  'ZTAG',
  'LAWS',
  'LKEYS',
  'ZW',
  'ZT',
  'ZC',
  'ZS',
]);

const empty = { w: [], t: [], c: [] };

// 1) zOff: ноль и не выбрана — тусклая; выбранную всегда можно снять; пока данные не готовы, нули не гасим
assert.equal(T.zOff(0, false), true);
assert.equal(T.zOff(0, true), false);
assert.equal(T.zOff(3, false), false);
assert.equal(T.zOff(null, false), false);
assert.equal(T.zOff(undefined, false), false);
assert.equal(T.zOff(0, false, false), false);

// 2) синтетические строки: внутри группы «или», между группами «и»
const rows = [
  { g: [['Семьи с детьми'], ['Пособия и выплаты'], ['Новая выплата или льгота']] },
  { g: [['Пенсионеры'], ['Пособия и выплаты'], ['Изменение порядка и процедур']] },
  { g: [['Семьи с детьми', 'Пенсионеры'], ['Жилье и ЖКХ'], ['Новые права']] },
];
assert.equal(T.zHit(rows, empty, 'w', 'Семьи с детьми'), 2);
assert.equal(T.zHit(rows, empty, 't', 'Налоги'), 0);
assert.equal(T.zHit(rows, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Пособия и выплаты'), 1);
assert.equal(T.zHit(rows, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Налоги'), 0);
assert.equal(T.zHit(rows, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Жилье и ЖКХ'), 1);
// в той же группе «Семьи с детьми» не закрывает «Пенсионеры» (логика ИЛИ)
assert.equal(T.zHit(rows, { w: ['Семьи с детьми'], t: [], c: [] }, 'w', 'Пенсионеры'), 2);
// И между группами: «Семьи с детьми» + «Пособия и выплаты» не встречается с «Новые права»
assert.equal(T.zHit(rows, { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [] }, 'c', 'Новые права'), 0);
assert.equal(
  T.zHit(rows, { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [] }, 'c', 'Новая выплата или льгота'),
  1,
);
// 3) новая карточка с новым сочетанием сразу оживляет метку
assert.equal(T.zOff(T.zHit(rows, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Налоги'), false), true);
const rows2 = rows.concat([{ g: [['Семьи с детьми'], ['Налоги'], ['Новые права']] }]);
assert.equal(T.zHit(rows2, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Налоги'), 1);
assert.equal(T.zOff(T.zHit(rows2, { w: ['Семьи с детьми'], t: [], c: [] }, 't', 'Налоги'), false), false);

// 4) живые данные: myTagRows — ZTAG + законы; пустой выбор — метка тусклая, только если ни разу не встречалась
const all = T.myTagRows();
assert.ok(all.length >= 500, `мало карточек с метками: ${all.length}`);
const used = [new Set(), new Set(), new Set()];
for (const r of all) r.g.forEach((a, i) => a.forEach((v) => used[i].add(v)));
for (const [i, k, cat] of [
  [0, 'w', T.ZW],
  [1, 't', T.ZT],
  [2, 'c', T.ZC],
]) {
  for (const v of cat) {
    const n = T.zHit(all, empty, k, v);
    assert.equal(n > 0, used[i].has(v), `${k}/${v}: счётчик ${n}, в данных ${used[i].has(v)}`);
    assert.equal(T.zOff(n, false), n === 0);
  }
}

// 5) «Семьи с детьми» не встречается с «Интернет и связь» в текущих данных (с 09.12.2026 «Налоги» встречаются: налоговые льготы семьям) — и оживает, если добавить карточку
const sel = { w: ['Семьи с детьми'], t: [], c: [] };
const nTax = T.zHit(all, sel, 't', 'Интернет и связь');
const nAid = T.zHit(all, sel, 't', 'Пособия и выплаты');
assert.equal(nTax, 0, 'в данных появилось сочетание «Семьи с детьми» + «Интернет и связь» — поправьте ожидание теста');
assert.ok(nAid > 0, '«Пособия и выплаты» должны встречаться с «Семьями с детьми»');
assert.equal(T.zOff(nTax, false), true);
assert.equal(T.zOff(nAid, false), false);
const alive = all.concat([{ g: [['Семьи с детьми'], ['Интернет и связь'], ['Новая выплата или льгота']] }]);
assert.equal(T.zHit(alive, sel, 't', 'Интернет и связь'), 1);
assert.equal(T.zOff(T.zHit(alive, sel, 't', 'Интернет и связь'), false), false);

// 6) zOkG совпадает с zMatch по текущему ZS (пустой выбор — все карточки проходят)
assert.equal(T.zOkG(all[0].g), T.zMatch(all[0].g, T.ZS));
assert.equal(T.zOkG(undefined), true);

console.log(
  `OK test_z_avail: ${all.length} карточек, уникальных меток ${used[0].size}/${used[1].size}/${used[2].size}; «Семьи с детьми» + «Пособия и выплаты» ${nAid}`,
);
