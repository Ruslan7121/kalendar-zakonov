// 04.12.2026: сверка «Моих интересов»: число в боте = число карточек в приложении после перехода по кнопке набора.
// Данные одни и те же: feed/summary.json строит web/extras.mjs из data/ (mp — законопроекты, ml — законы), сайт собирается из тех же data/.
// Законопроекты: ссылка setQuery — «Пленарные заседания», период, метки набора; законы: lawQuery + lawRange — «Вступают в силу», метки и даты набора.
// Сохранённые наборы «Моих интересов» у пользователя включены частично (как в жалобе): на выборку из бота они не должны накладываться.
// Периоды: месяц (в том числе ноябрь через TEST_MONTH), неделя и день — «сейчас» подменяется в браузере и в боте одной и той же датой. Без Chrome — SKIP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';
import * as SV from '../../bot/summary.mjs';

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
  console.log('SKIP test_my_counts.browser: нет Chrome');
  process.exit(0);
}

// Сводка строится на ту же фиксированную дату, что и ноябрьский сценарий.
const TODAY = Date.parse('2026-12-04T09:30:00+03:00');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kz-cnt-'));
const clock = path.join(tmp, 'clock.mjs');
fs.writeFileSync(
  clock,
  `const R = Date; globalThis.Date = class extends R { constructor(...a) { super(...(a.length ? a : [${TODAY}])); } static now() { return ${TODAY}; } };`,
);
execFileSync('node', ['--import', clock, path.join(ROOT, 'web', 'extras.mjs'), tmp], { stdio: 'pipe' });
const SUM = JSON.parse(fs.readFileSync(path.join(tmp, 'feed', 'summary.json'), 'utf8'));
assert.ok(SUM.mp.length > 0 && SUM.ml.length > 0, 'в summary.json нет mp/ml');

// наборы пользователя из жалобы + набор по самой частой метке законов и по самой частой метке законопроектов (чтобы счёт не был нулевым везде)
const USER = [
  { w: ['Семьи с детьми'], t: ['Пособия и выплаты'], c: [] },
  { w: ['Военнослужащие и участники СВО'], t: [], c: [] },
  { w: ['Студенты и молодежь'], t: [], c: [] },
  { w: ['Семьи с детьми'], t: ['Жилье и ЖКХ'], c: ['Новая выплата или льгота'] },
  { w: ['Семьи с детьми', 'Пассажиры'], t: ['Здравоохранение'], c: [] },
];
const top = (rows, i) => {
  const c = {};
  rows.forEach((x) => (x[i] || []).forEach((v) => (c[v] = (c[v] || 0) + 1)));
  return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b))[0];
};
const SETS = [
  ...USER,
  { w: [top(SUM.ml, 1)], t: [], c: [] },
  {
    w: [],
    t: [
      top(
        SUM.mp.map((x) => [0, 0, 0, x[3]]),
        3,
      ),
    ],
    c: [],
  },
].filter((s) => s.w.length + s.t.length + s.c.length > 0 && [...s.w, ...s.t, ...s.c].every(Boolean));

// «сейчас»: дни, в которые у законопроектов были голосования, и последний день с ними; месяц — ноябрь (TEST_MONTH) и текущий
const dates = [...new Set(SUM.mp.map((x) => x[0]))];
const ts = (d) => Date.UTC(+d.slice(6), +d.slice(3, 5) - 1, +d.slice(0, 2));
dates.sort((a, b) => ts(b) - ts(a));
const atNoon = (d) => Date.UTC(+d.slice(6), +d.slice(3, 5) - 1, +d.slice(0, 2), 9); // 12:00 МСК
// «сейчас» в браузере и в боте одно и то же; прошлую неделю/день deep-link сайта не открывает (неделя «сейчас» отсчитывается от последней недели с голосованиями),
// поэтому день и неделя проверяются в последний день с голосованиями и «сегодня» 04.12
const lastVote = dates[0];
const CASES = [
  { now: TODAY, month: '2026-11', per: 'm', name: 'ноябрь (TEST_MONTH), сегодня 04.12' },
  { now: TODAY, month: null, per: 'm', name: 'декабрь, сегодня 04.12' },
  { now: atNoon(lastVote), month: null, per: 'd', name: `день ${lastVote}` },
  { now: atNoon(lastVote), month: null, per: 'w', name: `неделя ${lastVote}` },
];
// Сайт по per=w не открывает прошлую неделю: показывает последнюю неделю с голосованиями.
// Сверка «неделя на 04.12» имеет смысл, только пока это голосование не позже 04.12.
if (ts(lastVote) <= TODAY) CASES.push({ now: TODAY, month: null, per: 'w', name: 'неделя, сегодня 04.12' });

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
const FAIL = [];
const ROWS = [];
try {
  // «сохранённые наборы» пользователя: включены не все (как в жалобе) — на выборку из бота они накладываться не должны
  const SEED = JSON.stringify({
    t: 1,
    n: {},
    sets: SETS.slice(0, 6).map((s, i) => ({ id: `s${i}`, ...s, on: i % 2 === 1 })),
  });
  const open = async (url, now) => {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
    await cmd('Page.enable', {}, s);
    await cmd('Runtime.enable', {}, s);
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, s);
    await cmd(
      'Page.addScriptToEvaluateOnNewDocument',
      {
        source: `try{localStorage.setItem('kz_my_v1',${JSON.stringify(SEED)});}catch(e){}
(()=>{const R=Date;const off=${now}-R.now();class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a);}static now(){return R.now()+off;}}window.Date=D;})();`,
      },
      s,
    );
    await cmd('Page.navigate', { url: BASE + '/' + url }, s);
    return { s, targetId };
  };
  const ev = async (s, x) => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true }, s)).result.value;
  const until = async (s, x, ms = 20000) => {
    const t0 = Date.now();
    let v;
    while (Date.now() - t0 < ms) {
      v = await ev(s, x);
      if (v) return v;
      await sleep(150);
    }
    return v;
  };
  const one = async (C, s, si, kind) => {
    const label = `${C.name} · набор ${si + 1} (${SV.setLabel(s)})`;
    if (kind === 'b') {
      const bot = SV.setCount(SUM, s, C.now, C.per);
      const { s: sid, targetId } = await open(SV.setQuery(s, C.now, C.per), C.now);
      await until(sid, `document.body.innerText.includes('всего')`);
      await sleep(400);
      const r = JSON.parse(
        await ev(
          sid,
          `JSON.stringify({ tiles: document.querySelectorAll('[data-itile]:not([data-inr])').length, nr: document.querySelectorAll('[data-inr]').length, all: (document.body.innerText.match(/(\\d+)\\s*\\n\\s*всего/) || [])[1] })`,
        ),
      );
      ROWS.push(`законопроекты | ${label} | бот ${bot} | сайт ${r.tiles} (+${r.nr} «в повестке») | «всего» ${r.all}`);
      if (bot !== r.tiles) FAIL.push(`законопроекты: ${label}: бот ${bot}, карточек на сайте ${r.tiles}`);
      await cmd('Target.closeTarget', { targetId });
    } else {
      const bot = SV.lawCount(SUM, s, C.now, C.per);
      const { s: sid, targetId } = await open(SV.lawQuery(s, SV.lawRange(C.per, C.now)), C.now);
      await until(sid, `!!document.querySelector('[data-lfound]')`);
      await sleep(300);
      const r = JSON.parse(
        await ev(
          sid,
          `JSON.stringify({ cards: document.querySelectorAll('[data-lo]').length, head: (document.querySelector('[data-lfound]')||{}).innerText || '' })`,
        ),
      );
      ROWS.push(`законы | ${label} | бот ${bot} | сайт ${r.cards} | ${r.head}`);
      if (bot !== r.cards) FAIL.push(`законы: ${label}: бот ${bot}, карточек на сайте ${r.cards} («${r.head}»)`);
      await cmd('Target.closeTarget', { targetId });
    }
  };
  for (const C of CASES) {
    SV.setTestMonth(C.month);
    await Promise.all(SETS.flatMap((s, si) => [one(C, s, si, 'b'), one(C, s, si, 'l')]));
  }
} finally {
  try {
    ws.close();
  } catch {}
  ch.kill('SIGKILL');
  SITE.close();
  SV.setTestMonth(null);
  setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500);
}
if (process.env.GD_VERBOSE) console.log(ROWS.join('\n'));
assert.deepEqual(FAIL, [], 'число в боте не равно числу карточек в приложении:\n' + FAIL.join('\n'));
console.log(`OK test_my_counts.browser: ${ROWS.length} сверок (бот = сайт)`);
