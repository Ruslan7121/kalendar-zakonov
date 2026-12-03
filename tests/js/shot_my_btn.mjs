// Снимки MySheet с единой кнопкой «Сохранить набор и передать в бот» (светлая/тёмная, 1280×800 и 390×844).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const OUT = process.argv[2] || '/workspace/screenshots-t8-btn';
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
if (!CHROME) throw new Error('нет Chrome');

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
const ev = async (s, x) => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true }, s)).result.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (s, x, ms = 30000) => {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) {
    v = await ev(s, x);
    if (v) return v;
    await sleep(200);
  }
  return v;
};

const SEED = {
  t: 1,
  n: {},
  sets: [{ id: 'x1', w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [], on: true }],
};
const tgSrc = (dark) =>
  `window.Telegram = { WebApp: { platform: 'ios', version: '8.0', initData: 'query_id=x', initDataUnsafe: {}, colorScheme: ${JSON.stringify(dark ? 'dark' : 'light')}, themeParams: {}, isExpanded: true, ready() {}, expand() {}, close() {}, onEvent() {}, offEvent() {}, postEvent() {}, setHeaderColor() {}, setBackgroundColor() {}, setBottomBarColor() {}, BackButton: { show() {}, hide() {}, onClick() {}, offClick() {} }, CloudStorage: { getItem(k, cb) { cb(null, ''); }, setItem(k, v, cb) { cb && cb(null, true); } }, openTelegramLink() {} } };
try { localStorage.setItem('kz_my_v1', ${JSON.stringify(JSON.stringify(SEED))}); } catch (e) {}`;

fs.mkdirSync(OUT, { recursive: true });
const sizes = [
  { name: 'mobile', w: 390, h: 844, mobile: true, dpr: 2 },
  { name: 'desktop', w: 1280, h: 800, mobile: false, dpr: 1 },
];
try {
  for (const W of sizes) {
    for (const dark of [false, true]) {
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
      await cmd('Page.addScriptToEvaluateOnNewDocument', { source: tgSrc(dark) }, s);
      await cmd('Page.navigate', { url: BASE + '/?my=1' }, s);
      if (!(await until(s, `!!document.querySelector('[data-mysheet]')`, 40000)))
        throw new Error('нет MySheet ' + W.name + (dark ? ' dark' : ' light'));
      // яркая кнопка: выбрать метки нового набора
      await ev(
        s,
        `(() => { const b = [...document.querySelectorAll('[data-mygrp="w"] button')].find((e) => e.textContent.trim() === 'Пенсионеры'); if (b) b.click(); })()`,
      );
      const ok = await until(
        s,
        `!!document.querySelector('[data-mysave]') && document.querySelector('[data-mysave]').innerText.includes('Сохранить набор и передать в бот') && !document.querySelector('[data-mysave]').disabled`,
        8000,
      );
      if (!ok)
        throw new Error(
          'кнопка не активна: ' +
            (await ev(
              s,
              `document.querySelector('[data-mysave]') && document.querySelector('[data-mysave]').innerText`,
            )),
        );
      await ev(s, `document.querySelector('[data-mysave]').scrollIntoView({ block: 'center', inline: 'nearest' })`);
      await sleep(400);
      const shot = await cmd('Page.captureScreenshot', { format: 'png' }, s);
      const f = path.join(OUT, `${W.name}-${dark ? 'dark' : 'light'}.png`);
      fs.writeFileSync(f, Buffer.from(shot.data, 'base64'));
      console.log('wrote', f);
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
