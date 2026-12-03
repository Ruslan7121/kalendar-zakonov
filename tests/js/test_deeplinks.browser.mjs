// Ссылки из бота (03.12.2026) в настоящем браузере, 0 ошибок консоли, 390 px (телефон) и 1280 px (компьютер), светлая и тёмная тема:
//   ?tab=l&view=active                      — «Вступают в силу»: сразу вступившие и ближайшие 7 дней, «Все по месяцам» возвращает обычный вид;
//   ?d=26.11.2026&filter=passed|rejected|all — «Пленарные заседания» этого дня с фильтром «Все / принято / отклонено» (можно вернуть «Все»);
//   ?tab=c&d=02.12.2026&org=pres            — «Работа госорганов» за день только с выбранным органом, «Все» возвращает все органы.
// Сборка во временную папку и Chrome по DevTools, как в test_org_filter.browser.mjs; без Chrome — SKIP (GD_REQUIRE_BROWSER=1 — падает).
// GD_SHOTS=<папка> — сохранить снимки. Запуск: node tests/js/test_deeplinks.browser.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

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
  console.log('SKIP test_deeplinks.browser: нет Chrome');
  process.exit(0);
}
// BASE=http://127.0.0.1:8765/ — проверить уже собранный web/dist (npm run build; npm run serve); без BASE сборка идёт во временную папку
const SITE = process.env.BASE ? { BASE: process.env.BASE, close() {} } : await siteServer();
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-chrome-'));
const ch = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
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
// локальный сервер не отдаёт data/live.json (на сайте он есть), а временный сервер ещё и manifest — это не ошибки страницы
let seq = 0;
const wait = new Map();
const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) {
    const [ok, no] = wait.get(m.id);
    wait.delete(m.id);
    m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result);
  } else if (m.method === 'Runtime.exceptionThrown')
    errors.push(
      'exception: ' +
        JSON.stringify(
          m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''),
        ).slice(0, 300),
    );
  else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert'))
    errors.push(
      'console.' +
        m.params.type +
        ': ' +
        m.params.args
          .map((a) => a.value ?? a.description)
          .join(' ')
          .slice(0, 300),
    );
  else if (
    m.method === 'Log.entryAdded' &&
    m.params.entry.level === 'error' &&
    !new RegExp('/data/live\\.json' + (process.env.BASE ? '' : '|/manifest\\.webmanifest')).test(
      m.params.entry.url || '',
    )
  )
    errors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
};
const cmd = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    const id = ++seq;
    wait.set(id, [ok, no]);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.GD_SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

async function open(sz, theme, url) {
  const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime', 'Log']) await cmd(d + '.enable', {}, s);
  await cmd(
    'Emulation.setDeviceMetricsOverride',
    { width: sz.w, height: sz.h, deviceScaleFactor: sz.dpr, mobile: sz.mobile },
    s,
  );
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] }, s);
  if (sz.mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s);
  await cmd('Page.navigate', { url: SITE.BASE + url }, s);
  // страница готова, когда нарисована нижняя/верхняя панель вкладок (под нагрузкой загрузка бывает долгой)
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const r = await cmd(
      'Runtime.evaluate',
      { expression: `document.querySelectorAll('[role=tab]').length >= 4`, returnByValue: true },
      s,
    );
    if (r.result.value) break;
  }
  await sleep(2000);
  const ev = async (x) =>
    (await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, s)).result.value;
  const shot = async (name) => {
    if (!SHOTS) return;
    const r = await cmd('Page.captureScreenshot', { format: 'png' }, s);
    fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64'));
  };
  const click = (sel, text) =>
    ev(
      `(()=>{const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>${text ? `(e.innerText||'').replace(/\\s+/g,' ').trim().startsWith(${JSON.stringify(text)})` : 'true'});if(!b)return false;b.click();return true})()`,
    );
  return { ev, shot, click, close: () => cmd('Target.closeTarget', { targetId }) };
}
const txt = (p, sel) =>
  p.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>e.innerText.replace(/\\s+/g,' ').trim())`);

const SIZES = [
  { n: 'mobile', w: 390, h: 844, mobile: true, dpr: 2 },
  { n: 'desktop', w: 1280, h: 800, mobile: false, dpr: 1 },
];
try {
  for (const sz of SIZES)
    for (const theme of ['light', 'dark']) {
      const tag = `${sz.n}-${theme}`;
      // 1) ?tab=l&view=active
      let p = await open(sz, theme, '?tab=l&view=active');
      assert.equal(
        await p.ev(`!!document.querySelector('[data-lact]')`),
        true,
        `${tag}: нет строки «Вступили в силу и ближайшие»`,
      );
      assert.equal(await p.ev(`!!document.querySelector('[data-ltoday]')`), true, `${tag}: нет отметки «сегодня»`);
      const mons = await txt(p, '[data-lmon]');
      assert.ok(mons.length >= 2, `${tag}: нет разделителей месяцев в ленте законов: ${mons}`);
      assert.ok(
        mons.some((x) => /декабрь 2026/i.test(x)) && mons.some((x) => /ноябрь 2026/i.test(x)),
        `${tag}: подписи месяцев: ${mons}`,
      );
      const pills = (await txt(p, '[data-lo] .gd-row span:first-child')).filter(Boolean);
      assert.ok(
        pills.filter((x) => x === 'действует').length >= 3,
        `${tag}: нет вступивших в силу: ${pills.slice(0, 5)}`,
      );
      for (const x of pills.filter((y) => /^через/.test(y)))
        assert.ok(+x.match(/\d+/)[0] <= 7, `${tag}: дальше 7 дней: ${x}`);
      assert.match((await txt(p, '[data-lact]'))[0], /^Вступили в силу и ближайшие 7 дней · \d+ Все по месяцам$/);
      await p.shot(`deeplink-${tag}-laws-active.png`);
      assert.equal(await p.click('[data-lall]'), true);
      await sleep(600);
      assert.equal(
        await p.ev(`!!document.querySelector('[data-lact]')`),
        false,
        `${tag}: «Все по месяцам» не сработало`,
      );
      assert.equal(await p.ev(`!!document.querySelector('[data-lmonth]')`), true, `${tag}: нет переключателя месяцев`);
      await p.close();
      // 2) ?d=…&filter=passed → «Принято», затем «Все»; rejected; all
      p = await open(sz, theme, '?d=26.11.2026&filter=passed');
      const sel = () =>
        p.ev(
          `[...document.querySelectorAll('[aria-pressed]')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()+'|'+e.getAttribute('aria-pressed'))`,
        );
      let f = await sel();
      assert.deepEqual(
        f.map((x) => x.split(' ').slice(1).join(' ')).slice(0, 3),
        ['всего|false', 'принято|true', 'отклонено|false'],
        `${tag}: ${f}`,
      );
      const tabs = await p.ev(
        `[...document.querySelectorAll('[role=tab][aria-selected=true]')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())`,
      );
      assert.ok(tabs.includes('Пленарные заседания'), `${tag}: открыта не вкладка «Пленарные заседания»: ${tabs}`);
      const nPass = +f[1].split(' ')[0];
      await p.shot(`deeplink-${tag}-plenary-passed.png`);
      await p.click('[aria-pressed]', f[0].split(' ')[0]);
      await sleep(500);
      f = await sel();
      assert.match(f[0], /\|true$/, `${tag}: фильтр «Все» не включился`);
      assert.ok(nPass === 10, `${tag}: принято ${nPass}`);
      await p.close();
      for (const [flt, i] of [
        ['rejected', 2],
        ['all', 0],
      ]) {
        p = await open(sz, theme, `?d=26.11.2026&filter=${flt}`);
        f = await sel();
        assert.match(f[i], /\|true$/, `${tag}: filter=${flt}: ${f}`);
        await p.close();
      }
      // 3) ?tab=c&d=ДД.ММ.ГГГГ&org=pres — сразу экран органа (не календарь «По дням»)
      p = await open(sz, theme, '?tab=c&d=02.12.2026&org=pres');
      assert.equal(
        await p.ev(`!!document.querySelector('[data-orgmap="feed"]')`),
        true,
        `${tag}: ссылка органа не открыла экран органа (data-orgmap=feed)`,
      );
      assert.equal(
        await p.ev(`!!document.querySelector('[data-omback]')`),
        true,
        `${tag}: нет кнопки «‹» назад на карту`,
      );
      const bar = ((await txt(p, '[data-ombar]'))[0] || '').replace(/\s+/g, ' ');
      assert.match(bar, /Президент/, `${tag}: в шапке нет «Президент»: ${bar}`);
      assert.match(bar, /2 декабря/, `${tag}: в шапке нет даты «2 декабря»: ${bar}`);
      const kinds = await p.ev(
        `[...document.querySelectorAll('[data-omkind]')].map(e=>e.innerText.replace(/\s+/g,' ').trim())`,
      );
      assert.ok(
        kinds.some((x) => x.startsWith('Все')),
        `${tag}: нет чипа «Все»: ${kinds}`,
      );
      assert.ok(
        await p.ev(`document.querySelectorAll('[data-omdoc]').length > 0`),
        `${tag}: нет карточек документов органа`,
      );
      assert.ok(
        !(await p.ev(
          `[...document.querySelectorAll('button')].some(b=>/^Убрать все/.test((b.textContent||'').trim()))`,
        )),
        `${tag}: на экране органа осталась «Убрать все»`,
      );
      const foot = await p.ev(`(() => {
        const f = document.querySelector('[data-srcfoot]');
        const nav = document.querySelector('[data-mnav], [data-mnavbar]');
        const d = document.querySelector('[data-srcs]');
        const fr = f && f.getBoundingClientRect();
        const nr = nav && nav.getBoundingClientRect();
        const text = ((f && f.innerText) || '').replace(/\\s+/g, ' ').trim();
        const subs = document.querySelector('[data-subs]');
        const subsVisible = !!(subs && subs.offsetParent && getComputedStyle(subs).display !== 'none' && getComputedStyle(subs).visibility !== 'hidden');
        return {
          text,
          open: !!(d && d.open),
          bills: subsVisible && /Все законопроекты/.test(subs.innerText),
          feeds: subsVisible && /Подписки: RSS/.test(subs.innerText),
          top: fr && Math.round(fr.top),
          bottom: fr && Math.round(fr.bottom),
          navTop: nr ? Math.round(nr.top) : null,
          vh: window.innerHeight,
          fully: !!(fr && fr.top >= 0 && fr.bottom <= window.innerHeight + 0.5 && (!nr || fr.bottom <= nr.top + 1)),
        };
      })()`);
      assert.match(foot.text, /^Источники/, `${tag}: нет свёрнутой строки «Источники»: ${JSON.stringify(foot)}`);
      assert.equal(foot.open, false, `${tag}: «Источники» раскрыты по умолчанию`);
      assert.ok(!foot.bills && !foot.feeds, `${tag}: в футере видны скрытые ссылки: ${JSON.stringify(foot)}`);
      await p.ev(`document.querySelector('[data-srcs] summary').click()`);
      await sleep(200);
      const opened = await p.ev(
        `[...document.querySelector('[data-srcslist]').querySelectorAll('a')].map(a=>a.textContent)`,
      );
      assert.ok(
        opened.includes('vote.duma.gov.ru') && opened.includes('sozd.duma.gov.ru'),
        `${tag}: список источников: ${opened}`,
      );
      await p.ev(`document.querySelector('[data-srcs] summary').click()`);
      await sleep(200);
      await p.shot(`deeplink-${tag}-organs-pres.png`);
      assert.equal(await p.click('[data-omback]'), true, `${tag}: не нажалась «‹»`);
      await sleep(600);
      assert.equal(
        await p.ev(`!!document.querySelector('[data-orgmap="map"]')`),
        true,
        `${tag}: «‹» не вернула карту органов`,
      );
      await p.close();
      // короткая страница (1 документ Президента за 23.11.2026): «Источники» целиком над нижней панелью, без прокрутки
      p = await open(sz, theme, '?tab=c&d=23.11.2026&org=pres');
      assert.equal(
        await p.ev(`!!document.querySelector('[data-orgmap="feed"]')`),
        true,
        `${tag}: короткая страница не открыла экран органа`,
      );
      assert.equal(
        await p.ev(`document.querySelectorAll('[data-omdoc]').length`),
        1,
        `${tag}: на короткой странице не одна карточка`,
      );
      const short = await p.ev(`(() => {
        const f = document.querySelector('[data-srcfoot]');
        const nav = document.querySelector('[data-mnav], [data-mnavbar]');
        const fr = f && f.getBoundingClientRect();
        const nr = nav && nav.getBoundingClientRect();
        return {
          text: ((f && f.innerText) || '').replace(/\s+/g, ' ').trim(),
          cards: document.querySelectorAll('[data-omdoc]').length,
          top: fr && Math.round(fr.top),
          bottom: fr && Math.round(fr.bottom),
          navTop: nr ? Math.round(nr.top) : null,
          vh: window.innerHeight,
          fully: !!(fr && fr.top >= 0 && fr.bottom <= window.innerHeight + 0.5 && (!nr || fr.bottom <= nr.top + 1)),
        };
      })()`);
      assert.match(short.text, /^Источники/, `${tag}: на короткой странице нет «Источники»: ${JSON.stringify(short)}`);
      assert.equal(
        short.fully,
        true,
        `${tag}: на короткой странице «Источники» обрезаны или ушли под панель: ${JSON.stringify(short)}`,
      );
      await p.shot(`deeplink-${tag}-organs-short.png`);
      await p.close();
      // фильтры: нет «Убрать все», есть «Сбросить» и «Все»
      p = await open(sz, theme, '?tab=c');
      await p.ev(`document.querySelector('[data-zbar-open]') && document.querySelector('[data-zbar-open]').click()`);
      await sleep(700);
      const ft = await p.ev(
        `[...document.querySelectorAll('button')].map(b=>(b.textContent||'').replace(/\s+/g,' ').trim())`,
      );
      assert.ok(
        ft.includes('Сбросить') && ft.includes('Все') && !ft.some((x) => x.startsWith('Убрать все')),
        `${tag}: фильтры: ${ft.slice(0, 20)}`,
      );
      await p.close();
    }
  assert.deepEqual(errors, [], 'ошибки консоли:\n' + errors.join('\n'));
  console.log('OK test_deeplinks.browser: 3 ссылки × 390/1280 px × светлая/тёмная тема, 0 ошибок консоли');
} finally {
  ws.close();
  ch.kill('SIGKILL');
  SITE.close();
}
