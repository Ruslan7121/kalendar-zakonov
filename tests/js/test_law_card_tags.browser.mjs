// 03.12.2026: в открытой карточке закона («Вступают в силу») те же плашки фильтров,
// что в карточке законопроекта: «Для кого / Тема / Что меняется», под реквизитами, перед «Суть».
// 390×844 и 1280×800, светлая и тёмная тема. Без Chrome — SKIP.
// SHOTS=<папка> — сохранить desktop/mobile-light/dark.png открытой карточки (например, 360-ФЗ).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const WIDTHS = [
  { w: 390, h: 844, mobile: true, dpr: 2, name: 'mobile' },
  { w: 1280, h: 800, mobile: false, dpr: 1, name: 'desktop' },
];
const TITLE = 'Бюджет Социального фонда на 2027–2029 годы';
const LAW = '360-ФЗ';
const TAGS = ['Пенсионеры', 'Семьи с детьми', 'Бюджет', 'Пособия и выплаты', 'Утверждение бюджета или отчета'];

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
  console.log('SKIP test_law_card_tags.browser: нет Chrome');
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

const SHOTS = process.env.SHOTS || '';
const fails = [];
const rep = [];

try {
  for (const W of WIDTHS) {
    for (const theme of ['light', 'dark']) {
      const tag = (x) => `${W.name} ${theme}: ${x}`;
      const chk = (c, m) => {
        if (!c) fails.push(tag(m));
      };
      const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
      const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
      await cmd('Page.enable', {}, s);
      await cmd('Runtime.enable', {}, s);
      await cmd(
        'Emulation.setDeviceMetricsOverride',
        { width: W.w, height: W.h, deviceScaleFactor: W.dpr, mobile: W.mobile },
        s,
      );
      await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] }, s);
      if (W.mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s);
      // ?tab=l&law=108ee643 — прямая ссылка на карточку 360-ФЗ (январь 2027)
      await cmd('Page.navigate', { url: BASE + '/?tab=l&law=108ee643' }, s);
      chk(
        await until(s, `!!document.querySelector('[data-lbody]')`, 30000),
        'нет открытой карточки закона (?tab=l&law=108ee643)',
      );
      // Измеряем итоговую геометрию после появления окна и загрузки шрифтов.
      chk(
        await until(
          s,
          `(() => {
            const dialog = document.querySelector('[data-lbody]')?.closest('[data-gdwin]');
            return dialog && dialog.offsetWidth > 0 && document.fonts.status === 'loaded' &&
              !dialog.getAnimations().some(a => a.pending || a.playState === 'running');
          })()`,
          5000,
        ),
        'Окно карточки не завершило открытие',
      );
      const info = await ev(
        s,
        `(() => {
          const body = document.querySelector('[data-lbody]');
          if (!body) return null;
          const wrap = body.querySelector('[data-ltags]');
          const z = wrap && wrap.querySelector('[data-ztags]');
          const tags = z ? [...z.querySelectorAll('span')].map((e) => e.textContent.trim()).filter(Boolean) : [];
          const text = (body.innerText || '').replace(/\\s+/g, ' ');
          const titleAt = text.indexOf(${JSON.stringify(TITLE)});
          const lawAt = text.indexOf(${JSON.stringify(LAW)});
          const tagsAt = tags.length ? text.indexOf(tags[0]) : -1;
          const sutAt = text.search(/СУТЬ|Суть/);
          return {
            title: text.includes(${JSON.stringify(TITLE)}),
            law: text.includes(${JSON.stringify(LAW)}),
            hasWrap: !!wrap,
            titleSize: getComputedStyle(body.firstElementChild.lastElementChild.children[1]).fontSize,
            tagOutline: z && getComputedStyle(z.firstElementChild).borderColor === getComputedStyle(z.firstElementChild).color,
            fits: body.scrollWidth <= body.clientWidth + 1,
            sizes: [body.scrollWidth, body.clientWidth, ...Array.from(body.querySelectorAll('a.gd-lnk,[data-lawshare]'), el => {
              const {width, height, top} = el.getBoundingClientRect();
              return {width, height, top};
            })],
            stacked: (() => {
              const share = body.querySelector('[data-lawshare]').getBoundingClientRect();
              const calendar = body.querySelector('[data-lawics]').getBoundingClientRect();
              const source = body.querySelector('a.gd-lnk:not([data-lawics])').getBoundingClientRect();
              return document.getElementById('root').inert && source.height >= 44 && share.height >= 44 && calendar.height >= 44 && share.top >= source.bottom && calendar.top >= share.bottom && Math.abs(share.width - calendar.width) < 1 && Math.abs(share.width - source.width) < 1;
            })(),
            tags,
            order: titleAt >= 0 && lawAt >= titleAt && tagsAt > lawAt && sutAt > tagsAt,
            pos: { titleAt, lawAt, tagsAt, sutAt },
          };
        })()`,
      );
      chk(info && info.title, `в карточке нет заголовка «${TITLE}»: ${JSON.stringify(info)}`);
      chk(info && info.law, `в карточке нет реквизитов «${LAW}»`);
      chk(info && info.hasWrap, 'нет блока плашек [data-ltags]');
      chk(
        info && TAGS.every((t) => info.tags.includes(t)) && info.tags.length === TAGS.length,
        `плашки: ${JSON.stringify(info && info.tags)}`,
      );
      chk(info && TAGS.every((t, i) => info.tags[i] === t), `порядок плашек: ${JSON.stringify(info && info.tags)}`);
      chk(info && info.order, `плашки не между реквизитами и «Суть»: ${JSON.stringify(info && info.pos)}`);
      chk(info && info.titleSize === '19px' && info.tagOutline, 'заголовок закона или контуры меток');
      chk(
        info && info.fits && info.stacked,
        `переполнение карточки или действия не в столбик: ${JSON.stringify(info?.sizes)}`,
      );
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await sleep(400);
        const { data } = await cmd('Page.captureScreenshot', { format: 'png', fromSurface: true }, s);
        fs.writeFileSync(path.join(SHOTS, `${W.name}-${theme}.png`), Buffer.from(data, 'base64'));
      }
      // №385-ФЗ хранит признаки скана и расчетной даты, но карточка не выводит служебные фразы.
      await cmd('Page.navigate', { url: BASE + '/?tab=l&law=65c59854' }, s);
      chk(
        await until(s, `document.querySelector('[data-lbody]')?.innerText.includes('№ 385-ФЗ')`, 30000),
        'не открылась карточка № 385-ФЗ',
      );
      const scan = await ev(
        s,
        `(() => {
          const body = document.querySelector('[data-lbody]');
          if (!body) return null;
          const text = body.innerText;
          return {
            boilerplate: /Официальный файл без текстового слоя|Подробности есть только в файле по ссылке|Дата ориентировочная/i.test(text),
            summary: /Закон повышает размеры штрафов/.test(text),
            source: !!body.querySelector('a[href*="publication.pravo.gov.ru/document/0001202612020027"]'),
          };
        })()`,
      );
      chk(scan && !scan.boilerplate && scan.summary && scan.source, `карточка № 385-ФЗ: ${JSON.stringify(scan)}`);
      rep.push(tag(`меток ${info && info.tags ? info.tags.length : 0}`));
      await cmd('Target.closeTarget', { targetId });
    }
  }
} finally {
  try {
    ws.close();
  } catch {}
  ch.kill('SIGKILL');
  SITE.close();
  setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500);
}
rep.forEach((x) => console.log('  ' + x));
assert.deepEqual(fails, [], 'карточка закона, плашки фильтров:\n  ' + fails.join('\n  '));
console.log('OK test_law_card_tags.browser: плашки фильтров в открытой карточке закона');
