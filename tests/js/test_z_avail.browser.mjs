// 03.12.2026: недоступные метки тусклые и не выбираются («Мои интересы» и панель «Фильтры»).
// 390×844 и 1280×800. Без Chrome — SKIP. SHOTS=<папка> — desktop/mobile-light/dark.png окна «Мои интересы».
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
  console.log('SKIP test_z_avail.browser: нет Chrome');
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
const WTAG = 'Семьи с детьми';
const TOFF = 'Интернет и связь'; // 10.12.2026: было «Налоги», но с 09.12.2026 в данных есть «Семьи с детьми» + «Налоги» (налоговые льготы семьям)
const TON = 'Пособия и выплаты';
const fails = [];
const rep = [];

const st = (sel) =>
  `(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; return { off: b.getAttribute('data-zoff') === '1', dis: !!b.disabled, on: b.getAttribute('aria-pressed') === 'true', op: getComputedStyle(b).opacity }; })()`;
const clickTxt = (root, txt) =>
  `(() => { const b = [...document.querySelectorAll(${JSON.stringify(root)} + ' button')].find((e) => (e.getAttribute('data-zv') || e.textContent.replace(/\d+$/, '').trim()) === ${JSON.stringify(txt)}); if (!b) return 'нет'; b.click(); return b.disabled ? 'disabled' : 'ok'; })()`;
const clickZv = (root, k, v) =>
  `(() => { const b = document.querySelector(${JSON.stringify(root)} + ' [data-zk="' + ${JSON.stringify(k)} + '"][data-zv="' + ${JSON.stringify(v)} + '"]'); if (!b) return 'нет'; b.click(); return b.disabled ? 'disabled' : 'ok'; })()`;
const scrollShot = (mobile) =>
  mobile
    ? `(() => { const t = document.querySelector('[data-mygrp="t"]'); if (!t) return; t.scrollIntoView({ block: 'start' }); const sp = t.closest('[data-mysheet]') && t.closest('[data-mysheet]').parentElement; if (sp && sp.scrollTop != null) sp.scrollTop = Math.max(0, sp.scrollTop - 56); })()`
    : `(() => { const w = document.querySelector('[data-mygrp="w"]'); if (w) w.scrollIntoView({ block: 'start' }); })()`;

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
    const shot = async (s, name) => {
      if (!SHOTS) return;
      fs.mkdirSync(SHOTS, { recursive: true });
      const { data } = await cmd('Page.captureScreenshot', { format: 'png', fromSurface: true }, s);
      fs.writeFileSync(path.join(SHOTS, name), Buffer.from(data, 'base64'));
    };

    // 1) «Мои интересы»: после выбора «Семьи с детьми» «Интернет и связь» тусклая и не выбирается, «Пособия и выплаты» — живая
    let p = await open('/');
    await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
    await p.close();
    p = await open('/');
    chk(await until(p.s, `!!document.querySelector('[data-myfab]')`, 30000), 'нет звёздочки «Мои интересы»');
    await ev(p.s, `document.querySelector('[data-myfab]').click()`);
    chk(await until(p.s, `!!document.querySelector('[data-mysheet]')`, 8000), 'не открылось окно «Мои интересы»');
    const emptyOff = await ev(p.s, `[...document.querySelectorAll('[data-mysheet] [data-zoff]')].length`);
    const r1 = await ev(p.s, clickTxt('[data-mygrp="w"]', WTAG));
    chk(r1 === 'ok', `не нажалась «${WTAG}»: ${r1}`);
    await sleep(200);
    const tax = await ev(p.s, st(`[data-mysheet] [data-zk="t"][data-zv="${TOFF}"]`));
    const aid = await ev(p.s, st(`[data-mysheet] [data-zk="t"][data-zv="${TON}"]`));
    chk(tax && tax.off && tax.dis && !tax.on && +tax.op < 0.7, `«${TOFF}» не тусклая: ${JSON.stringify(tax)}`);
    chk(aid && !aid.off && !aid.dis, `«${TON}» недоступна: ${JSON.stringify(aid)}`);
    const tryTax = await ev(p.s, clickTxt('[data-mygrp="t"]', TOFF));
    chk(tryTax === 'disabled', `клик по тусклой «${TOFF}» не заблокирован: ${tryTax}`);
    await sleep(150);
    const tax2 = await ev(p.s, st(`[data-mysheet] [data-zk="t"][data-zv="${TOFF}"]`));
    chk(tax2 && !tax2.on && tax2.off, `тусклая «${TOFF}» всё же выбралась`);
    const tryAid = await ev(p.s, clickTxt('[data-mygrp="t"]', TON));
    chk(tryAid === 'ok', `не нажалась «${TON}»: ${tryAid}`);
    await sleep(150);
    const aid2 = await ev(p.s, st(`[data-mysheet] [data-zk="t"][data-zv="${TON}"]`));
    chk(aid2 && aid2.on && !aid2.off, `«${TON}» не выбралась: ${JSON.stringify(aid2)}`);
    // выбранную метку можно снять
    const un = await ev(p.s, clickTxt('[data-mygrp="t"]', TON));
    chk(un === 'ok', `не снялась «${TON}»`);
    await sleep(100);
    if (SHOTS) {
      await ev(p.s, scrollShot(W.mobile));
      await sleep(200);
      await shot(p.s, `${W.name}-light.png`);
    }
    await p.close();

    // 2) панель «Фильтры» на «Вступают в силу»: после выбора той же метки «Интернет и связь» тусклая
    p = await open('/');
    chk(await until(p.s, `!!document.querySelector('[data-zbar-open]')`, 20000), 'нет кнопки «Фильтры»');
    await ev(p.s, `document.querySelector('[data-zbar-open]').click()`);
    chk(await until(p.s, `!!document.querySelector('[data-zgroup="w"]')`, 8000), 'не открылась панель «Фильтры»');
    const expanded = await ev(
      p.s,
      `[...document.querySelectorAll('[data-zgroup]')].map(g => {
        const b = g.querySelector('[data-zall]');
        const visible = g.querySelectorAll('[data-zc]').length;
        const more = b && /^Ещё (\\d+)$/.exec(b.textContent);
        if (!more || b.previousElementSibling !== [...g.querySelectorAll('[data-zc]')].at(-1)) return null;
        b.click();
        return [g.dataset.zgroup, visible + Number(more[1])];
      })`,
    );
    chk(expanded.length === 3 && expanded.every(Boolean), 'Кнопка «Ещё» стоит после последней метки каждой группы');
    chk(
      await until(
        p.s,
        `${JSON.stringify(expanded)}.every(([key,total]) => {
        const g = document.querySelector('[data-zgroup="' + key + '"]');
        return g.querySelectorAll('[data-zc]').length === total && g.querySelector('[data-zall]').textContent === 'Свернуть';
      })`,
        3000,
      ),
      'Счётчик скрытых меток соответствует раскрытому списку',
    );
    const fw = await ev(p.s, clickZv('[data-zgroup="w"]', 'w', WTAG));
    chk(fw === 'ok', `в «Фильтрах» не нажалась «${WTAG}»: ${fw}`);
    await sleep(250);
    chk(
      await until(p.s, `!!document.querySelector('[data-zgroup="t"] [data-zk="t"][data-zv="${TOFF}"]')`, 4000),
      `в «Фильтрах» нет метки «${TOFF}»`,
    );
    const ftax = await ev(p.s, st(`[data-zgroup="t"] [data-zk="t"][data-zv="${TOFF}"]`));
    chk(ftax && ftax.off && ftax.dis, `в «Фильтрах» «${TOFF}» не тусклая: ${JSON.stringify(ftax)}`);
    const ftry = await ev(p.s, clickZv('[data-zgroup="t"]', 't', TOFF));
    chk(ftry === 'disabled', `в «Фильтрах» клик по «${TOFF}» не заблокирован: ${ftry}`);
    const ftax2 = await ev(p.s, st(`[data-zgroup="t"] [data-zk="t"][data-zv="${TOFF}"]`));
    chk(ftax2 && !ftax2.on, `в «Фильтрах» тусклая «${TOFF}» выбралась`);
    const sorted = `[...document.querySelectorAll('[data-zgroup]')].every(g => {
      const chips = [...g.querySelectorAll('[data-zc]')];
      return chips.length && chips.every((el,i) => !i || +el.dataset.zc <= +chips[i-1].dataset.zc);
    })`;
    chk(await ev(p.s, sorted), 'Метки каждой группы идут по убыванию количества законов');
    const stable = await ev(
      p.s,
      `(() => {
        window.__keysBeforeReset = [...document.querySelectorAll('[data-zgroups] [data-zk]')].map(x=>x.dataset.zv).sort().join('|');
        const t=document.querySelector('[data-zgroup="t"] [data-chip]:enabled');
        t?.click();
        return !!t;
      })()`,
    );
    chk(
      stable && (await until(p.s, `document.querySelector('[data-zbar-open] span')?.textContent==='2'`, 3000)),
      'Две выбранные метки',
    );
    await ev(p.s, `document.querySelector('[data-zgroup="w"] [data-group-reset]')?.click()`);
    chk(
      await until(
        p.s,
        `!document.querySelector('[data-zgroup="w"] [data-group-reset]') &&
      !!document.querySelector('[data-zgroup="t"] [data-group-reset]') &&
      document.querySelector('[data-zbar-open] span')?.textContent==='1' &&
      [...document.querySelectorAll('[data-zgroups] [data-zk]')].map(x=>x.dataset.zv).sort().join('|')===window.__keysBeforeReset && ${sorted}`,
        3000,
      ),
      'При сбросе группы сохраняются остальные выбранные метки, состав групп и сортировка по счётчику',
    );
    await ev(p.s, `document.querySelector('[data-zapply]').click()`);
    chk(
      await until(
        p.s,
        `!document.querySelector('[data-zapply]') && (() => {
      const days = [...document.querySelectorAll('[data-lday]')];
      const months = [...new Set(days.map(d => d.dataset.lday.slice(3)))];
      const headers = [...document.querySelectorAll('[data-lmon]')];
      return months.length && months.length === headers.length && headers.every((h,i) =>
        h.dataset.lmon === months[i] && h.textContent.includes(months[i].slice(3)) &&
        (h.compareDocumentPosition(days.find(d => d.dataset.lday.slice(3) === months[i])) & 4));
    })()`,
        4000,
      ),
      'При фильтрации каждому месяцу с результатами соответствует один заголовок перед датами',
    );
    await ev(p.s, `document.querySelector('[data-zbar-open]').click()`);
    await until(p.s, `!!document.querySelector('[data-zreset]')`, 3000);
    await ev(p.s, `document.querySelector('[data-zreset]').click()`);
    chk(
      await until(p.s, `!document.querySelector('[data-zgroups] [data-group-reset], [data-zbar-open] span')`, 3000),
      'Полный сброс',
    );
    rep.push(tag(`мои: пустых ${emptyOff}; фильтры: ${TOFF} off`));
    await p.close();

    if (SHOTS) {
      // тёмная тема — снова «Мои интересы» с выбранной «Семьи с детьми»
      const q = await open('/', true);
      await ev(q.s, `localStorage.removeItem('kz_my_v1')`);
      await until(q.s, `!!document.querySelector('[data-myfab]')`, 30000);
      await ev(q.s, `document.querySelector('[data-myfab]').click()`);
      await until(q.s, `!!document.querySelector('[data-mysheet]')`, 8000);
      await ev(q.s, clickTxt('[data-mygrp="w"]', WTAG));
      await sleep(200);
      await ev(q.s, scrollShot(W.mobile));
      await sleep(200);
      await shot(q.s, `${W.name}-dark.png`);
      await q.close();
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
assert.deepEqual(fails, [], 'недоступные метки:\n  ' + fails.join('\n  '));
console.log('OK test_z_avail.browser: ' + rep.join('; '));
