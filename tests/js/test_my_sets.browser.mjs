// 03.12.2026: «Мои интересы» — наборы из трёх групп «Фильтров», тумблеры «Все» и по набору («ИЛИ» между наборами, «И» между группами набора),
// фильтрация 1-й и 2-й страниц, старый формат, ссылки ?my=1 и ?tab=i&ym=ГГГГ-ММ&fw=&ft=&fc= (набор из бота). 390×844 и 1280×800. Без Chrome — SKIP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const WIDTHS = [
  { w: 390, h: 844, mobile: true, dpr: 3, name: 'mobile' },
  { w: 1280, h: 800, mobile: false, dpr: 1, name: 'desktop' },
];
const which = (c) => {
  try {
    return execFileSync('sh', ['-c', `command -v ${c}`])
      .toString()
      .trim();
  } catch {
    return '';
  }
};
const CHROME =
  process.env.CHROME ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
if (!CHROME) {
  if (process.env.GD_REQUIRE_BROWSER === '1') throw new Error('Chrome не найден');
  console.log('SKIP test_my_sets.browser: нет Chrome');
  process.exit(0);
}

const SITE = await siteServer();
const BASE = SITE.BASE;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-chrome-'));
const ch = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${prof}`,
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const wsUrl = await new Promise((ok, no) => {
  let b = '';
  const t = setTimeout(() => no(new Error('Chrome не запустился: ' + b)), 60000);
  ch.stderr.on('data', (x) => {
    b += x;
    const m = b.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) {
      clearTimeout(t);
      ok(m[1]);
    }
  });
});
const ws = new WebSocket(wsUrl);
await new Promise((ok, no) => {
  ws.onopen = ok;
  ws.onerror = no;
});
let seq = 0;
const wait = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) {
    const [ok, no] = wait.get(m.id);
    wait.delete(m.id);
    m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result);
  }
};
const cmd = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    const id = ++seq;
    wait.set(id, [ok, no]);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (s, x) => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true }, s)).result.value;
const until = async (s, x, ms = 20000) => {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) {
    v = await ev(s, x);
    if (v) return v;
    await sleep(250);
  }
  return v;
};

// SHOTS=<папка> — дополнительно снимает окно звёздочки с наборами: kz-my-{desktop,mobile}-{light,dark}.png (не тест, для отчёта)
const SHOTS = process.env.SHOTS || '';
const fails = [];
const rep = [];
const A = 'Суды и правосудие'; // «Тема» — набор 1
const B = 'Изменение порядка и процедур'; // «Что меняется» — набор 2
try {
  for (const W of WIDTHS) {
    const tag = (x) => `${W.w}px ${x}`;
    const chk = (c, m) => {
      if (!c) fails.push(tag(m));
    };
    const open = async (url, dark = false) => {
      const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
      const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
      await cmd('Page.enable', {}, s);
      await cmd('Runtime.enable', {}, s);
      await cmd('Network.enable', {}, s);
      await cmd('Network.setCacheDisabled', { cacheDisabled: true }, s);
      await cmd(
        'Emulation.setDeviceMetricsOverride',
        { width: W.w, height: W.h, deviceScaleFactor: W.dpr, mobile: W.mobile },
        s,
      );
      await cmd(
        'Emulation.setEmulatedMedia',
        { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] },
        s,
      );
      if (W.mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s);
      await cmd('Page.navigate', { url: BASE + url }, s);
      return { s, close: () => cmd('Target.closeTarget', { targetId }) };
    };
    const click = (p, sel) =>
      ev(
        p.s,
        `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`,
      );
    const chip = (p, g, txt) =>
      ev(
        p.s,
        `(() => { const b = [...document.querySelectorAll('[data-mygrp="${g}"] button')].find((e) => e.textContent.trim() === ${JSON.stringify(txt)}); if (!b) return false; b.click(); return true; })()`,
      );
    const tiles = (p) => ev(p.s, `document.querySelectorAll('[data-itile]').length`);
    const store = (p) => ev(p.s, `JSON.parse(localStorage.getItem('kz_my_v1') || '{}')`);
    // число плиток после подгрузки месяцев: одинаковое 8 замеров подряд (2 с); need — сначала дождаться плиток
    const settle = async (p, ms = 500, need = false) => {
      await sleep(ms);
      if (need) await until(p.s, `document.querySelectorAll('[data-itile]').length > 0`, 60000);
      let a = await tiles(p);
      let same = 0;
      for (let i = 0; i < 80 && same < 8; i++) {
        await sleep(250);
        const b = await tiles(p);
        same = b === a ? same + 1 : 0;
        a = b;
      }
      return a;
    };
    // 1) пустое состояние: звёздочка открывает настройку; три группы «Фильтров»; без меток набор не создаётся
    let p = await open('/?tab=i');
    chk(
      await until(p.s, `!!document.querySelector('[data-itile]') && !!document.querySelector('[data-myfab]')`),
      'нет плиток или звёздочки на «Пленарных заседаниях»',
    );
    await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
    await p.close();
    // 08.12.2026: по умолчанию открыт последний пленарный день. У свежего дня ещё нет метки «Суды и правосудие»,
    // поэтому сужение наборов проверяем на ноябре — там эти метки есть и месяц не зависит от сегодняшней даты.
    p = await open('/?tab=i&ym=2026-11');
    await until(p.s, `!!document.querySelector('[data-itile]') && !!document.querySelector('[data-myfab]')`, 60000);
    const n0 = await settle(p, 1500, true);
    chk(n0 > 0, 'нет плиток законопроектов');
    await click(p, '[data-myfab]');
    chk(
      await until(p.s, `!!document.querySelector('[data-mysheet]')`, 6000),
      'без наборов звёздочка не открыла настройку',
    );
    const grps = await ev(
      p.s,
      `[...document.querySelectorAll('[data-mygrp]')].map((e) => e.dataset.mygrp + ':' + e.querySelectorAll('button').length)`,
    );
    chk(
      JSON.stringify((grps || []).map((x) => x.split(':')[0])) === '["w","t","c"]',
      `в «Моих интересах» не 3 группы: ${grps}`,
    );
    chk(
      (grps || []).every((x) => +x.split(':')[1] > 5),
      `в группах мало меток: ${grps}`,
    );
    chk(
      await ev(p.s, `document.querySelector('[data-mysheet]').innerText.includes('Что меняется')`),
      'нет группы «Что меняется»',
    );
    chk(await ev(p.s, `!document.querySelector('[data-mysave]')`), 'кнопка «Сохранить мои интересы» всё ещё есть');
    chk(
      await ev(
        p.s,
        `document.querySelector('[data-mystat]') && document.querySelector('[data-mystat]').innerText.includes('сохранится сам')`,
      ),
      'нет подсказки, что набор сохранится сам',
    );
    chk(await ev(p.s, `document.querySelector('[data-myreset]').disabled`), '«Сбросить» активно без меток');
    // 2) два набора: «Тема» = A; «Что меняется» = B; третий — A + B (И между группами)
    chk(await chip(p, 't', A), `нет метки «${A}»`);
    chk(
      await until(p.s, `document.querySelectorAll('[data-mysrow]').length === 1`, 4000),
      'первый набор не сохранился сам',
    );
    chk(
      await ev(p.s, `!document.querySelector('[data-mybotsend]')`),
      'вне Telegram видна отдельная кнопка «Передать в бот»',
    );
    chk(
      await ev(p.s, `document.querySelector('[data-myreset]').innerText.includes('Ещё набор')`),
      'при выбранных метках нет «Ещё набор»',
    );
    await click(p, '[data-myreset]');
    chk(await chip(p, 'c', B), `нет метки «${B}»`);
    chk(
      await until(p.s, `document.querySelectorAll('[data-mysrow]').length === 2`, 4000),
      'в списке не 2 сохранённых набора',
    );
    let st = await store(p);
    chk(
      Array.isArray(st.sets) &&
        st.sets.length === 2 &&
        st.sets[0].t[0] === A &&
        !st.sets[0].c.length &&
        st.sets[1].c[0] === B &&
        !st.sets[1].t.length,
      'наборы не записались: ' + JSON.stringify(st.sets),
    );
    // в MySheet можно выключить и снова включить набор тумблером (как в поповере звёздочки)
    chk(
      (await ev(p.s, `document.querySelectorAll('[data-mysheet] [data-myset]').length`)) === 2,
      'в MySheet нет тумблеров наборов',
    );
    chk(
      (await ev(
        p.s,
        `[...document.querySelectorAll('[data-mysheet] [data-myset]')].map((e) => e.getAttribute('aria-checked')).join()`,
      )) === 'true,true',
      'новые наборы не включены',
    );
    await click(p, '[data-mysheet] [data-myset="2"]');
    await sleep(200);
    chk(
      (await ev(p.s, `document.querySelector('[data-mysheet] [data-myset="2"]').getAttribute('aria-checked')`)) ===
        'false',
      'тумблер набора 2 не выключился',
    );
    chk(
      (await ev(p.s, `document.querySelector('[data-mysrow="2"]').getAttribute('data-myson')`)) === '0',
      'кружок набора 2 не стал выключенным',
    );
    st = await store(p);
    chk(
      st.sets[1] && st.sets[1].on === false && st.sets[0].on === true,
      'выключение набора 2 не сохранилось: ' + JSON.stringify(st.sets),
    );
    await click(p, '[data-mysrow="2"]'); // клик по строке тоже переключает
    await sleep(200);
    chk(
      (await ev(p.s, `document.querySelector('[data-mysheet] [data-myset="2"]').getAttribute('aria-checked')`)) ===
        'true',
      'клик по строке не включил набор 2',
    );
    st = await store(p);
    chk(st.sets[1] && st.sets[1].on === true, 'включение набора 2 не сохранилось');
    // повтор того же набора не сохраняется
    await click(p, '[data-myreset]');
    await chip(p, 'c', B);
    chk(
      await until(p.s, `document.querySelector('[data-mystat]').innerText.includes('Такой набор уже есть')`, 2000),
      'дубль набора можно сохранить',
    );
    await sleep(600);
    chk((await ev(p.s, `document.querySelectorAll('[data-mysrow]').length`)) === 2, 'дубль добавил набор');
    await chip(p, 'c', B);
    await click(p, '[data-mydone]');
    await sleep(700);
    // 3) окно звёздочки: «Все» и тумблеры наборов
    await click(p, '[data-myfab]');
    chk(
      await until(p.s, `!!document.querySelector('[data-mypop] [data-myall]')`, 4000),
      'в окне звёздочки нет тумблера «Все»',
    );
    chk(
      (await ev(p.s, `document.querySelectorAll('[data-mypop] [data-myset]').length`)) === 2,
      'в окне звёздочки не 2 тумблера наборов',
    );
    chk(
      await ev(
        p.s,
        `!!document.querySelector('[data-mypop] [data-myedit]') && document.querySelector('[data-mypop] [data-myedit]').innerText.includes('Настроить')`,
      ),
      'нет кнопки «Настроить / добавить»',
    );
    if (SHOTS) {
      // для снимков — наглядные наборы (пример владельца + ещё два), потом прежние наборы возвращаются
      const keep = await ev(p.s, `localStorage.getItem('kz_my_v1')`);
      await ev(
        p.s,
        `localStorage.setItem('kz_my_v1', JSON.stringify({ t: 1, n: {}, sets: [{ id: 'x1', w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: ['Новые права'], on: true }, { id: 'x2', w: [], t: [${JSON.stringify(A)}], c: [${JSON.stringify(B)}], on: true }, { id: 'x3', w: ['Пенсионеры'], t: ['Налоги'], c: [], on: false }] }))`,
      );
      for (const dark of [false, true]) {
        const q = await open('/?tab=i', dark);
        await until(q.s, `!!document.querySelector('[data-itile]') && !!document.querySelector('[data-myfab]')`);
        await settle(q, 800, true);
        await click(q, '[data-myfab]');
        await until(q.s, `!!document.querySelector('[data-mypop]')`, 4000);
        await sleep(600);
        const shot = await cmd('Page.captureScreenshot', { format: 'png' }, q.s);
        fs.writeFileSync(
          path.join(SHOTS, `kz-my-${W.name}-${dark ? 'dark' : 'light'}.png`),
          Buffer.from(shot.data, 'base64'),
        );
        await q.close();
      }
      await ev(p.s, `localStorage.setItem('kz_my_v1', ${JSON.stringify(keep)})`);
    }
    // новые наборы включены сразу: оба вкл → «Все» включён
    chk(
      (await ev(p.s, `document.querySelector('[data-myall]').getAttribute('aria-checked')`)) === 'true',
      '«Все» выключен, хотя оба набора включены',
    );
    chk(
      (await ev(
        p.s,
        `document.querySelector('[data-mycount]') && document.querySelector('[data-mycount]').innerText`,
      )) === '2',
      'бейдж не 2',
    );
    const nAB = await settle(p);
    if (W.mobile) {
      const months = await ev(
        p.s,
        `[...document.querySelectorAll('[data-iarchive] [data-immonth]')].map(e => e.getAttribute('data-lmon'))`,
      );
      chk(months?.includes('11.2026') && months?.includes('12.2026'), 'наборы не ищут по всем месяцам');
      chk(
        months?.every((m, i) => !i || m.slice(3) + m.slice(0, 2) < months[i - 1].slice(3) + months[i - 1].slice(0, 2)),
        'группы месяцев в наборе не идут от новых к старым',
      );
    }
    await click(p, '[data-myset="2"]'); // только набор 1 (A)
    const nA = await settle(p);
    chk(
      (await ev(p.s, `document.querySelector('[data-myall]').getAttribute('aria-checked')`)) === 'false',
      '«Все» не выключился при выключении набора',
    );
    chk((await ev(p.s, `document.querySelector('[data-mycount]').innerText`)) === '1', 'бейдж не 1');
    await click(p, '[data-myset="1"]');
    await click(p, '[data-myset="2"]'); // только набор 2 (B)
    const nB = await settle(p);
    await click(p, '[data-myall]'); // «Все» → оба
    const nAll = await settle(p);
    chk(
      await ev(
        p.s,
        `[...document.querySelectorAll('[data-myset]')].every((e) => e.getAttribute('aria-checked') === 'true')`,
      ),
      '«Все» не включил все наборы',
    );
    await click(p, '[data-myall]'); // «Все» → выкл
    const nOff = await settle(p);
    chk(
      await ev(
        p.s,
        `[...document.querySelectorAll('[data-myset]')].every((e) => e.getAttribute('aria-checked') === 'false')`,
      ),
      '«Все» не выключил наборы',
    );
    chk(nOff === n0, `без наборов список не вернулся: ${n0} → ${nOff}`);
    chk(nA > 0 && nB > 0, `наборы не дали результаты: A ${nA}, B ${nB}`);
    if (!W.mobile) chk(nA < n0 && nB <= n0, `на компьютере наборы не сузили период: всего ${n0}, A ${nA}, B ${nB}`);
    else chk(await ev(p.s, `!document.querySelector('[data-iarchive]')`), 'без наборов остался архивный режим');
    chk(
      nAll === nAB && nAll >= nA && nAll >= nB && nAll <= nA + nB,
      `«ИЛИ» между наборами нарушено: A ${nA}, B ${nB}, оба ${nAll}/${nAB}`,
    );
    // третий набор A + B (одна карточка должна подходить под обе группы) — не больше, чем A или B по отдельности
    await click(p, '[data-myedit]');
    await until(p.s, `!!document.querySelector('[data-mysheet]')`, 6000);
    await chip(p, 't', A);
    await chip(p, 'c', B);
    chk(
      await until(p.s, `document.querySelectorAll('[data-mysrow]').length === 3`, 4000),
      'третий набор не сохранился сам',
    );
    await click(p, '[data-mydone]');
    await sleep(600);
    await click(p, '[data-myfab]');
    await until(p.s, `document.querySelectorAll('[data-myset]').length === 3`, 4000);
    // 1 и 2 выключены «Все» выше, новый 3-й включён сразу при сохранении
    const nC = await settle(p);
    chk(
      (await ev(
        p.s,
        `[...document.querySelectorAll('[data-myset]')].map((e) => e.getAttribute('aria-checked')).join()`,
      )) === 'false,false,true',
      'тумблеры наборов не те',
    );
    chk(nC <= Math.min(nA, nB), `«И» между группами набора нарушено: A ${nA}, B ${nB}, A+B ${nC}`);
    chk(
      await ev(p.s, `!document.querySelector('[data-itile] [data-mystar]')`),
      'звезда появилась без добавления в избранное',
    );
    // удаление набора
    await click(p, '[data-myedit]');
    await until(p.s, `!!document.querySelector('[data-mysheet]')`, 6000);
    await click(p, '[data-mydel="3"]');
    await sleep(200);
    st = await store(p);
    chk(st.sets && st.sets.length === 2, 'набор не удалился');
    await click(p, '[data-mydone]');
    await sleep(400);
    await p.close();
    rep.push(tag(`3 группы, наборы и тумблеры: всего ${n0}, A ${nA}, B ${nB}, A или B ${nAll}, A и B ${nC}`));
    // 4) 1-я страница: включённый набор фильтрует «Вступают в силу»
    p = await open('/?tab=l');
    await until(p.s, `!!document.querySelector('[data-myfab]')`);
    await ev(
      p.s,
      `localStorage.setItem('kz_my_v1', JSON.stringify({ t: 1, sets: [{ id: 'a', w: [], t: [${JSON.stringify(A)}], c: [], on: true }, { id: 'b', w: [], t: [], c: [${JSON.stringify(B)}], on: false }], n: {} }))`,
    );
    await p.close();
    p = await open('/?tab=l');
    await until(p.s, `!!document.querySelector('[data-myfab]')`);
    chk(
      await until(
        p.s,
        `!!document.querySelector('[data-lfound]') || !!document.querySelector('[data-empty="laws"]')`,
        8000,
      ),
      '1-я страница: включённый набор не включил подбор',
    );
    const lA = await ev(p.s, `(document.querySelector('[data-lfound]') || {}).innerText || ''`);
    await click(p, '[data-myfab]');
    await until(p.s, `!!document.querySelector('[data-myall]')`, 4000);
    await click(p, '[data-myall]'); // оба
    await sleep(500);
    const lAll = await ev(p.s, `(document.querySelector('[data-lfound]') || {}).innerText || ''`);
    const num = (x) => +(/Найдено: (\d+)/.exec(x) || [0, 0])[1];
    chk(num(lAll) >= num(lA), `1-я страница: «ИЛИ» наборов: ${lA} → ${lAll}`);
    await click(p, '[data-myall]'); // выкл
    await sleep(500);
    chk(await ev(p.s, `!document.querySelector('[data-lfound]')`), '1-я страница: «Все» выключено, а подбор остался');
    rep.push(tag(`1-я страница: «${lA}» → оба «${lAll}»`));
    // старый формат { on, tags } переводится в набор
    await ev(
      p.s,
      `localStorage.setItem('kz_my_v1', JSON.stringify({ t: 1, on: true, tags: ['Пенсионеры', 'Налоги'], n: {} }))`,
    );
    await p.close();
    p = await open('/?tab=l');
    await until(p.s, `!!document.querySelector('[data-myfab]')`);
    await click(p, '[data-myfab]');
    chk(await until(p.s, `!!document.querySelector('[data-mysetl="1"]')`, 4000), 'старый формат не стал набором');
    chk(
      (await ev(p.s, `document.querySelector('[data-mysetl="1"]').innerText`)) === 'Пенсионеры + Налоги',
      'старый формат: не та подпись набора',
    );
    chk(
      (await ev(p.s, `document.querySelector('[data-myset="1"]').getAttribute('aria-checked')`)) === 'true',
      'старый формат: «Только моё» не перешло в тумблер',
    );
    await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
    await p.close();
    // 5) ?my=1 — сразу окно настройки
    p = await open('/?my=1');
    chk(
      await until(p.s, `!!document.querySelector('[data-mysheet]')`, 12000),
      '?my=1 не открыла настройку «Мои интересы»',
    );
    await p.close();
    // 6) ссылка набора из бота: 2-я страница за месяц с фильтрами набора
    const mon = await (async () => {
      const q = await open('/?tab=i&ym=2026-11');
      await until(q.s, `!!document.querySelector('[data-itile]')`);
      const n = await settle(q, 800, true);
      const lab = await ev(q.s, `document.body.innerText.includes('Ноябрь 2026')`);
      await q.close();
      return { n, lab };
    })();
    chk(mon.lab, 'ссылка ?tab=i&ym=2026-11 не открыла ноябрь 2026');
    p = await open(`/?tab=i&ym=2026-11&ft=${encodeURIComponent(A)}&fc=${encodeURIComponent(B)}`);
    chk(await until(p.s, `!!document.querySelector('[data-itile]')`), 'ссылка набора: нет плиток');
    const nf = await settle(p, 800, true);
    chk(await ev(p.s, `document.body.innerText.includes('Ноябрь 2026')`), 'ссылка набора: не месяц ноябрь 2026');
    chk(nf > 0 && nf < mon.n, `ссылка набора не применила фильтры: месяц ${mon.n}, с фильтрами ${nf}`);
    await p.close();
    p = await open(`/?tab=i&ym=2026-11&ft=${encodeURIComponent(A)}`);
    await until(p.s, `!!document.querySelector('[data-itile]')`);
    const nfa = await settle(p, 800, true);
    chk(nf <= nfa && nfa < mon.n, `ссылка набора: «И» между группами: A ${nfa}, A+B ${nf}, месяц ${mon.n}`);
    await p.close();
    // период в ссылке набора из бота: день (dd) и неделя (per=w)
    p = await open(`/?tab=i&ym=2026-11&per=d&dd=26.11.2026&ft=${encodeURIComponent(A)}`);
    await until(p.s, `!!document.querySelector('[data-itile]')`);
    const nd = await settle(p, 800, true);
    chk(nd === 9, `per=d&dd=26.11.2026 с набором A: ждали 9 плиток, видно ${nd}`);
    await p.close();
    p = await open(`/?tab=i&ym=2026-12&per=w&ft=${encodeURIComponent(A)}`);
    chk(await until(p.s, `!!document.querySelector('[data-myfab]')`, 12000), 'per=w: страница не открылась');
    await sleep(1500);
    chk(
      await ev(p.s, `!!document.querySelector('[data-iq]') || !!document.querySelector('[data-myfab]')`),
      'per=w: сбой отрисовки',
    );
    chk(await ev(p.s, `document.querySelector('[data-mysheet]') === null`), 'per=w: открылось окно настройки');
    await p.close();
    rep.push(tag(`?my=1, ссылка набора: ноябрь ${mon.n} → A ${nfa} → A+B ${nf}`));
  }
} finally {
  try {
    ws.close();
  } catch {}
  ch.kill('SIGKILL');
  SITE.close();
  setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500);
}
assert.deepEqual(fails, [], '«Мои интересы»:\n  ' + fails.join('\n  '));
console.log('OK test_my_sets.browser: ' + rep.join('; '));
