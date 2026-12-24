// 21.11.2026: «Работа госорганов» — карта органов (решение владельца), 390 и 1366 px: плитки без новостей, период День/Неделя/Месяц, календарь месяца,
// лента органа с короткими названиями без «Кого коснётся», окно документа, переключатель «По дням». Без Chrome — SKIP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const WIDTHS = [
  { w: 390, h: 844, mobile: true, dpr: 3 },
  { w: 1366, h: 900, mobile: false, dpr: 1 },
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
  console.log('SKIP test_org_map.browser: нет Chrome');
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
const backMonth = async (s) =>
  ev(
    s,
    `(() => { const b = document.querySelector('[data-calnav] button[aria-label="Предыдущий месяц"]') || document.querySelector('[data-calmrow] button[aria-label="Предыдущий месяц"]'); if (!b || b.disabled) return false; b.click(); return true; })()`,
  );
/* 01.12.2026: в текущем месяце может не быть прошедших событий (только план заседаний) — тогда строк дней нет, хотя режим «По дням» открыт. */
const showDays = async (s) => {
  const expr = `!!document.querySelector('[data-cpane="days"] [data-day]')`;
  for (let i = 0; i < 6; i++) {
    if (await until(s, expr, 2500)) return true;
    if (!(await backMonth(s))) return false;
    await sleep(250);
  }
  return false;
};

const fails = [];
const rep = [];
try {
  for (const W of WIDTHS) {
    const tag = (x) => `${W.w}px ${x}`;
    const chk = (c, m) => {
      if (!c) fails.push(tag(m));
    };
    const open = async (url) => {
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
      if (W.mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s);
      await cmd('Page.navigate', { url: BASE + url }, s);
      return { s, close: () => cmd('Target.closeTarget', { targetId }) };
    };
    const click = (p, sel) =>
      ev(
        p.s,
        `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`,
      );
    const tiles = (p) =>
      ev(
        p.s,
        `[...document.querySelectorAll('[data-omtile]')].map((e) => ({ o: e.dataset.omtile, n: +(e.querySelector('[data-omcount]').innerText.match(/^(\\d+)\\s+документ(?:а|ов)?$/) || [0, 0])[1], t: e.innerText.replace(/\\n/g, ' ') }))`,
      );
    {
      const p = await open('/?tab=c'); // по умолчанию — карта органов
      chk(
        await until(p.s, `!!document.querySelector('[data-cpane="map"] [data-omtile]')`),
        'нет карты органов с плитками по умолчанию',
      );
      const tl = (await tiles(p)) || [];
      chk(tl.length >= 1, `плиток ${tl.length}`);
      chk(!tl.some((x) => /новост/i.test(x.t)), 'в плитках есть «новости»');
      chk(
        await ev(p.s, `!document.querySelector('[data-omday], [data-omweek]')`),
        'на карте осталась полоса дней недели',
      );
      chk(
        tl.every((x) => x.n > 0),
        'нет числа документов с подписью',
      );
      chk(
        await ev(
          p.s,
          `[...document.querySelectorAll('[data-omtile]')].every(el=>el.querySelector('[data-orgmarkb]') && el.querySelector('[data-omcount]'))`,
        ),
        'нет пиктограммы или числа документов',
      );
      const dayN = tl.reduce((a, x) => a + x.n, 0);
      // неделя и месяц: документов не меньше, чем за день; подпись периода и стрелки
      await click(p, '[data-ommode="week"]');
      await sleep(400);
      const wk = ((await tiles(p)) || []).reduce((a, x) => a + x.n, 0);
      chk(wk >= dayN, `за неделю ${wk} меньше, чем за день ${dayN}`);
      const wl = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
      chk(/\d+[–-]\d+ [а-я]+|\d+ [а-я]{3} – /.test(wl || ''), `подпись недели: ${wl}`);
      await click(p, '[data-ommode="month"]');
      await sleep(400);
      const mn = ((await tiles(p)) || []).reduce((a, x) => a + x.n, 0);
      const cross = /[а-яё]{3} – /.test(wl || '');
      // Неделя понедельника на стыке месяцев захватывает прошлый месяц (30.11–06.12 при дне 7–8 декабря,
      // если последний документ еще в этой неделе). Считать «месяц ≥ неделя» можно только внутри одного месяца.
      chk(mn >= (cross ? dayN : wk), `за месяц ${mn} меньше, чем за ${cross ? 'день ' + dayN : 'неделю ' + wk}`);
      const ml = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
      chk(/^[А-Я][а-я]+ \d{4}/.test(ml || ''), `подпись месяца: ${ml}`);
      {
        const l0 = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
        await click(p, '[data-omprev]');
        await sleep(300);
        const l1 = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
        chk(l1 !== l0, 'стрелка ‹ не листает период');
        await click(p, '[data-omnext]');
        await sleep(300);
        chk(
          (await ev(p.s, `document.querySelector('[data-omlabel]').innerText`)) === l0,
          'стрелка › не вернула период',
        );
        chk(
          await ev(
            p.s,
            `(() => { return ['[data-omprev]', '[data-omnext]'].every(sel => {
              const b = document.querySelector(sel);
              if (!b) return false;
              const c = getComputedStyle(b);
              return c.borderTopWidth === '1px' && c.borderTopStyle === 'solid' && c.borderTopLeftRadius === '12px' &&
                b.offsetWidth === 44 && b.offsetHeight === 44;
            }); })()`,
          ),
          'стрелки периода должны иметь контур 1 px, скругление 12 px и размер 44 × 44 px',
        );
      }
      chk(
        await ev(
          p.s,
          `!document.querySelector('[data-calfab]') || getComputedStyle(document.querySelector('[data-calfab]')).visibility === 'hidden'`,
        ),
        'в карте видна плавающая кнопка «Календарь»',
      );
      chk(
        await ev(p.s, `!/Нажмите на плитку/.test(document.body.innerText)`),
        'в карте есть подсказка «Нажмите на плитку»',
      );
      chk(
        await ev(
          p.s,
          `![...document.querySelectorAll('[data-omtile]')].some((e) => e.innerText.split('\\n').length > 3)`,
        ),
        'число и слово в плитке не в одну строку',
      );
      // календарь месяца открывается по подписи, день выбирается нажатием
      await click(p, '[data-ommode="day"]');
      await sleep(300);
      await click(p, '[data-omlabel]');
      await sleep(300);
      chk(await ev(p.s, `!!document.querySelector('[data-ommonth] [data-omcell]')`), 'календарь месяца не открылся');
      chk(
        await ev(
          p.s,
          `!!document.querySelector('[data-phhint]') && /Можно выбрать несколько дней/.test(document.querySelector('[data-phhint]').innerText)`,
        ),
        'в календаре нет пояснения про выбор нескольких дней',
      );
      // в первые дни месяца в нем может быть только один день с документами — тогда второй день отметить нечем
      const more = await ev(
        p.s,
        `[...document.querySelectorAll('[data-omcell]')].some((e) => e.getAttribute('aria-pressed') === 'false' && e.querySelector('i'))`,
      );
      if (more) {
        const c0 = await ev(p.s, `[...document.querySelectorAll('[data-omcell][aria-pressed="true"]')].length`);
        await ev(
          p.s,
          `(() => { const c = [...document.querySelectorAll('[data-omcell]')].find((e) => e.getAttribute('aria-pressed') === 'false' && e.querySelector('i')); if (c) c.click(); })()`,
        );
        await sleep(300);
        chk(
          (await ev(p.s, `!!document.querySelector('[data-ommonth]')`)) &&
            (await ev(p.s, `document.querySelectorAll('[data-omcell][aria-pressed="true"]').length`)) > c0,
          'в календаре нельзя отметить несколько дней',
        );
      }
      chk(
        await ev(p.s, `!!document.querySelector('[data-omdone]')`),
        'в раскрытом календаре нет кнопки, которая его сворачивает',
      );
      await click(p, '[data-omdone]');
      await sleep(300);
      chk(await ev(p.s, `!document.querySelector('[data-ommonth]')`), 'кнопка в календаре не свернула его');
      // лента органа: названия короткие, без «Кого коснётся», окно документа
      const first = await ev(
        p.s,
        `(document.querySelector('[data-omtile]') || {}).dataset && document.querySelector('[data-omtile]').dataset.omtile`,
      );
      chk(!!first, 'нет первой плитки');
      await click(p, '[data-omtile]');
      await sleep(500);
      chk(await ev(p.s, `!!document.querySelector('[data-orgmap="feed"]')`), 'лента органа не открылась');
      const cards =
        (await ev(
          p.s,
          `[...document.querySelectorAll('[data-omdoc]')].map((e) => ({ t: (e.querySelector('[data-omtitle]') || {}).innerText || '', all: e.innerText }))`,
        )) || [];
      chk(cards.length > 0, 'в ленте нет карточек');
      chk(
        cards.every((c) => c.t.length >= 8 && c.t.length <= 100),
        `названия не 8–100 знаков: ${JSON.stringify(cards.filter((c) => c.t.length < 8 || c.t.length > 100).map((c) => c.t.length))}`,
      );
      chk(
        cards.every((c) => !/Кого коснётся/i.test(c.all)),
        'в превью есть «Кого коснётся»',
      );
      chk(
        cards.every(
          (c) =>
            !/…$|\.\.\.$/.test(c.t) &&
            (c.t.match(/«/g) || []).length === (c.t.match(/»/g) || []).length &&
            (c.t.match(/\(/g) || []).length === (c.t.match(/\)/g) || []).length,
        ),
        `название обрезано с многоточием или незакрытой кавычкой: ${JSON.stringify(
          cards
            .filter((c) => /…$|\.\.\.$/.test(c.t) || (c.t.match(/«/g) || []).length !== (c.t.match(/»/g) || []).length)
            .map((c) => c.t)
            .slice(0, 3),
        )}`,
      );
      chk(
        cards.every((c) => !/Новость/.test(c.all)),
        'в ленте есть новости',
      );
      await click(p, '[data-omdoc]');
      await sleep(700);
      const win = await ev(p.s, `(document.querySelector('[data-orgdocwin]') || {}).innerText || ''`);
      chk(/суть/i.test(win) && /полное название/i.test(win), 'в окне документа нет «Сути» или полного названия');
      chk(await ev(p.s, `document.documentElement.scrollWidth <= innerWidth + 1`), 'горизонтальная прокрутка');
      await click(p, '[data-gdclose]');
      await sleep(500);
      chk(await ev(p.s, `!document.querySelector('[data-orgdocwin]')`), 'окно документа не закрылось');
      chk(
        await ev(p.s, `getComputedStyle(document.querySelector('[data-ombar]')).position === 'sticky'`),
        'строка с кнопкой «назад» не закреплена',
      );
      chk(
        await ev(p.s, `!!document.querySelector('[data-orgmap="feed"][data-noswipe]')`),
        'лента органа не защищена от листания вкладок (data-noswipe): свайп назад не сработает',
      );
      // слайд слева направо по ленте возвращает на карту
      // жест с пустой области экрана ниже списка и под углом (dy до трети dx): тоже возвращает на карту
      await ev(
        p.s,
        `(() => { const el = document.body; const mk = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [mk(80, innerHeight - 30)], changedTouches: [mk(80, innerHeight - 30)] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [mk(230, innerHeight - 90)] })); })()`,
      );
      await sleep(400);
      chk(
        await ev(p.s, `!!document.querySelector('[data-orgmap="map"]')`),
        'слайд (с пустой области, под углом) не вернул на карту',
      );
      await click(p, '[data-omtile]');
      await sleep(500);
      await ev(
        p.s,
        `(() => { const el = document.querySelector('[data-omdoc]'); const mk = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [mk(60, 300)], changedTouches: [mk(60, 300)] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [mk(280, 306)] })); })()`,
      );
      await sleep(400);
      chk(await ev(p.s, `!!document.querySelector('[data-orgmap="map"]')`), 'слайд слева направо не вернул на карту');
      await click(p, '[data-omtile]');
      await sleep(500);
      await click(p, '[data-omtile]');
      await sleep(400);
      chk(
        await ev(
          p.s,
          `(() => { const b = document.querySelector('[data-omback]'); return getComputedStyle(b).borderTopWidth === '0px'; })()`,
        ),
        'кнопка «назад» с рамкой (старый вид)',
      );
      await ev(
        p.s,
        `(() => { const sc = document.querySelector('[data-swscroll][data-swipe]'); if (sc && sc.scrollHeight > sc.clientHeight + 2) sc.scrollTop = 400; else window.scrollTo(0, 400); })()`,
      );
      await sleep(200);
      chk(
        await ev(p.s, `document.querySelector('[data-omback]').getBoundingClientRect().top < 140`),
        'кнопка «назад» уехала при прокрутке ленты',
      );
      await ev(
        p.s,
        `(() => { const sc = document.querySelector('[data-swscroll][data-swipe]'); if (sc) sc.scrollTop = 0; window.scrollTo(0, 0); })()`,
      );
      await click(p, '[data-omback]');
      await sleep(300);
      chk(await ev(p.s, `!!document.querySelector('[data-orgmap="map"]')`), 'кнопка «назад» не вернула карту');
      // «По дням» — прежний календарь
      chk(await ev(p.s, `!document.querySelector('[data-omduma]')`), 'на карте осталась плитка «Госдума и заседания»');
      await p.close();
    }
    {
      const p = await open('/?tab=c&view=days');
      chk(await showDays(p.s), '?view=days не открыл «По дням»');
      await click(p, '[data-cview="map"]');
      chk(
        await until(p.s, `!!document.querySelector('[data-cpane="map"] [data-omtile]')`, 8000),
        'кнопка «Карта органов» не вернула карту',
      );
      await p.close();
    }
    {
      const p = await open('/?tab=c&org=none');
      await sleep(1500);
      chk(await ev(p.s, `document.querySelectorAll('[data-omtile]').length === 0`), '?org=none не скрыл плитки карты');
      await p.close();
    }
    {
      const p = await open('/?tab=c');
      chk(await until(p.s, `!!document.querySelector('[data-omtile]')`, 8000), 'нет плиток');
      await click(p, '[data-omtile]');
      await sleep(60);
      chk(
        await ev(p.s, `/omIn/.test(getComputedStyle(document.querySelector('[data-orgmap="feed"]')).animationName)`),
        'у перехода в ленту нет анимации',
      );
      await sleep(500);
      await click(p, '[data-omback]');
      await sleep(60);
      chk(
        await ev(p.s, `/omBack/.test(getComputedStyle(document.querySelector('[data-orgmap="map"]')).animationName)`),
        'у возврата на карту нет анимации',
      );
      await p.close();
    }
    {
      const p = await open('/?tab=c');
      chk(await until(p.s, `!!document.querySelector('[data-omtile]')`, 8000), 'нет плиток для кнопки возврата');
      chk(
        await ev(p.s, `document.querySelector('[data-omjump]').disabled`),
        'на крайнем дне кнопка возврата не выключена',
      );
      const lab0 = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
      await click(p, '[data-omprev]');
      await sleep(300);
      chk(
        await ev(p.s, `!document.querySelector('[data-omjump]').disabled`),
        'на другом дне кнопка возврата выключена',
      );
      await click(p, '[data-omjump]');
      await sleep(300);
      const t1 = await ev(p.s, `document.querySelector('[data-omlabel]').innerText`);
      chk(
        t1 === lab0 &&
          (await ev(p.s, `document.querySelector('[data-omjump]').disabled`)) &&
          !/суббот|воскресен/i.test(t1),
        '«»» не вернуло крайний день с документами: ' + t1,
      );
      await p.close();
    }
    {
      const p = await open('/?tab=c');
      chk(await until(p.s, `!!document.querySelector('[data-omtile]')`, 8000), 'нет плиток для фильтра');
      // плитка открывает документы органа только за выбранный день
      await click(p, '[data-zbar-open]');
      await sleep(400);
      chk(
        await ev(
          p.s,
          `(() => { const g = document.querySelector('[data-zgroups]'); return !g || getComputedStyle(g).display === 'none'; })()`,
        ),
        'на карте в «Фильтрах» остались метки «Для кого / Тема / Что меняется»',
      );
      chk(await ev(p.s, `!!document.querySelector('[data-calorg]')`), 'в «Фильтрах» нет блока органов');
      chk(await ev(p.s, `!document.querySelector('[data-cof="gd"]')`), 'в фильтре органов есть Госдума');
      await click(p, '[data-cofnone], [data-calorg] button:nth-of-type(2)');
      await sleep(150);
      const org = await ev(
        p.s,
        `(() => { const l = [...document.querySelectorAll('label[data-cof]')].find((x) => x.getAttribute('data-cof') !== 'gov' && x.getAttribute('data-cof') !== 'sf'); return l ? l.getAttribute('data-cof') : ''; })()`,
      );
      await click(p, `label[data-cof="${org}"]`);
      await sleep(200);
      chk(
        await ev(p.s, `!document.querySelector('[data-omperiod]') && !document.querySelector('[data-ompmode]')`),
        'период остался в «Фильтрах»: он должен быть на странице',
      );
      await click(p, '[data-zclose]');
      await sleep(300);
      {
        const cnt = async () => {
          await click(p, '[data-zbar-open]');
          await until(p.s, `/\\d/.test((document.querySelector('[data-zapply]') || {}).innerText || '')`, 8000);
          const n = Number(
            ((await ev(p.s, `document.querySelector('[data-zapply]').innerText`)).match(/\d+/) || [0])[0],
          );
          await click(p, '[data-zclose]');
          await sleep(250);
          return n;
        };
        await click(p, '[data-ommode="day"]');
        await sleep(300);
        const nd = await cnt();
        await click(p, '[data-ommode="month"]');
        await sleep(300);
        const nm = await cnt();
        await click(p, '[data-ommode="year"]');
        await sleep(500);
        const ny = await cnt();
        chk(
          nm >= nd && ny >= nm,
          `период на странице не влияет на число карточек в «Фильтрах»: день ${nd}, месяц ${nm}, год ${ny}`,
        );
        // как в «Итогах»: месяц раскрывается списком, в нём отмечают несколько месяцев
        await click(p, '[data-ommode="month"]');
        await sleep(300);
        await click(p, '[data-omlabel]');
        await sleep(300);
        chk(
          await ev(
            p.s,
            `document.querySelectorAll('[data-omitem]').length >= 2 && !!document.querySelector('[data-omlist] [role=listbox][aria-multiselectable="true"]')`,
          ),
          'месяц не раскрылся списком с множественным выбором',
        );
        await ev(
          p.s,
          `(() => { const o = [...document.querySelectorAll('[data-omitem]')].find((b) => b.getAttribute('aria-pressed') === 'false'); if (o) o.click(); })()`,
        );
        await sleep(400);
        chk(
          await ev(
            p.s,
            `[...document.querySelectorAll('[data-omitem]')].filter((b) => b.getAttribute('aria-pressed') === 'true').length >= 2`,
          ),
          'отметка нескольких месяцев не работает',
        );
        await click(p, '[data-omlabel]');
        await sleep(200);
        await click(p, '[data-zbar-open]');
        await sleep(400);
      }
      const cta = await ev(p.s, `document.querySelector('[data-zapply]').innerText`);
      chk(/^Показать \d+ карточ/.test(cta), 'кнопка фильтра не показывает число карточек: ' + cta);
      await click(p, '[data-zapply]');
      await sleep(700);
      chk(await ev(p.s, `!!document.querySelector('[data-orgmap="feed"]')`), 'после «Показать N карточек» нет ленты');
      chk(
        await ev(p.s, `!document.querySelector('[data-ommode]') && !document.querySelector('[data-ommonth]')`),
        'в ленте фильтра остались День/Неделя/Месяц или календарь',
      );
      chk(
        await ev(
          p.s,
          `document.querySelectorAll('[data-omdayhdr]').length >= 1 && /\\d+ [а-яё]+/i.test(document.querySelector('[data-omdayhdr]').textContent)`,
        ),
        'в ленте нет дат над карточками',
      );
      {
        const want = Number((cta.match(/\d+/) || [0])[0]);
        const count = `document.querySelectorAll('[data-omdoc]').length`;
        let got = await ev(p.s, count);
        chk(got === Math.min(want, 24), 'неверный размер первой порции: ' + got);
        while (got > 0 && got < want) {
          await ev(p.s, `[...document.querySelectorAll('[data-omdoc]')].at(-1).scrollIntoView()`);
          if (!(await until(p.s, `${count} > ${got}`, 3000))) break;
          got = await ev(p.s, count);
        }
        chk(got === want, `число карточек в ленте (${got}) не равно числу на кнопке (${want})`);
      }
      await click(p, '[data-omback]');
      await sleep(500);
      chk(
        await ev(p.s, `!!document.querySelector('[data-orgmap="map"]') && !!document.querySelector('[data-omtile]')`),
        'назад из ленты фильтра не вернул карту со всеми органами',
      );
      await p.close();
    }
    {
      const p = await open('/?tab=i');
      chk(
        await until(p.s, `!!document.querySelector('[data-immode]')`, 10000),
        'на «Пленарных заседаниях» нет единого выбора периода',
      );
      chk(
        await ev(
          p.s,
          `['day', 'week', 'month', 'year'].every((k) => !!document.querySelector('[data-immode="' + k + '"]'))`,
        ),
        'на «Пленарных заседаниях» нет кнопок День / Неделя / Месяц / Год',
      );
      await ev(p.s, `window.__lab0 = document.querySelector('[data-imlabel]').innerText`);
      chk(await ev(p.s, `document.querySelector('[data-imjump]').disabled`), 'на крайнем заседании «»» не выключена');
      await click(p, '[data-imprev]');
      await sleep(400);
      chk(
        await ev(p.s, `!document.querySelector('[data-imjump]').disabled`),
        'на «Пленарных заседаниях» на другом дне кнопка возврата выключена',
      );
      await click(p, '[data-imjump]');
      await sleep(400);
      chk(
        await ev(
          p.s,
          `document.querySelector('[data-imlabel]').innerText === window.__lab0 && document.querySelector('[data-imjump]').disabled && !document.querySelector('[data-why]')`,
        ),
        '«»» не вернуло на последний день голосований',
      );
      await click(p, '[data-imlabel]');
      await sleep(300);
      chk(
        await ev(
          p.s,
          `!!document.querySelector('[data-immonth] [data-imcell]') && !!document.querySelector('[data-phhint]')`,
        ),
        'на «Пленарных заседаниях» подпись периода не открыла календарь',
      );
      await click(p, '[data-imdone]');
      await sleep(300);
      chk(
        await ev(p.s, `!document.querySelector('[data-immonth]')`),
        'на «Пленарных заседаниях» кнопка не свернула календарь',
      );
      await p.close();
    }
    /* порядок вкладок: «Пленарные заседания» перед «Работой госорганов»; «Наверх» над звёздочкой интересов */
    {
      const p = await open('/?tab=l');
      chk(await until(p.s, `!!document.querySelector('[data-myfab]')`, 10000), 'нет звёздочки на «Вступают в силу»');
      const names =
        (await ev(
          p.s,
          `[...document.querySelectorAll('[data-mnav] [role=tab], [data-gdtop] [role=tab]')].map((b) => b.textContent.replace(/\\s+/g, ' ').trim()).slice(0, 4)`,
        )) || [];
      chk(
        names.length === 4 &&
          /Вступают/.test(names[0]) &&
          /Пленарные/.test(names[1]) &&
          /Работа/.test(names[2]) &&
          /Новости/.test(names[3]),
        `порядок вкладок: ${JSON.stringify(names)}`,
      );
      if (W.mobile) {
        await ev(
          p.s,
          `(() => { const sc = document.querySelector('[data-swscroll][data-swipe]'); if (sc && sc.scrollHeight > sc.clientHeight + 2) sc.scrollTop = 600; else window.scrollTo(0, 600); })()`,
        );
        await sleep(700);
        const r = await ev(
          p.s,
          `(() => { const u = document.querySelector('[data-totop]'); const f = document.querySelector('[data-myfab]'); if (!u || !f) return null; const a = u.getBoundingClientRect(), b = f.getBoundingClientRect(); return { ub: a.bottom, ft: b.top, vis: getComputedStyle(u).visibility }; })()`,
        );
        chk(r && r.vis === 'visible' && r.ub <= r.ft + 1, `кнопка «Наверх» не выше звёздочки: ${JSON.stringify(r)}`);
        const q = await ev(
          p.s,
          `(() => { const n = document.querySelector('[data-mnav]'); const f = document.querySelector('[data-myfab]'); if (!n || !f) return null; return { nt: n.getBoundingClientRect().top, fb: f.getBoundingClientRect().bottom }; })()`,
        );
        chk(q && q.fb <= q.nt + 1, `звёздочка «Мои интересы» заходит на панель вкладок: ${JSON.stringify(q)}`);
      }
      await p.close();
    }
    /* несколько недель: нажатие на день добавляет его неделю, итоги суммируются (обе страницы).
       08.12.2026: на «Пленарных заседаниях» недели после последней с голосованиями не выбираются
       (если последний день — 8 декабря, дни 8–21 декабря это текущая и будущая недели).
       Сначала «Предыдущий месяц», затем дни 8–14 и 15–21: эти недели в прошлом и целиком в месяце. */
    for (const [url, ns, ready] of [
      ['/?tab=c', 'om', '[data-omtile]'],
      ['/?tab=i', 'im', '[data-itile]'],
    ]) {
      const p = await open(url);
      chk(await until(p.s, `!!document.querySelector('${ready}')`, 10000), `нет данных для проверки недель (${ns})`);
      await click(p, `[data-${ns}mode="week"]`);
      await sleep(400);
      await click(p, `[data-${ns}label]`);
      await sleep(300);
      await ev(
        p.s,
        `(() => { const b = document.querySelector('[aria-label="Предыдущий месяц"]'); if (b) b.click(); })()`,
      );
      await sleep(200);
      const one = await ev(p.s, `document.querySelector('[data-${ns}label]').innerText`);
      await ev(
        p.s,
        `(() => { const c = [...document.querySelectorAll('[data-${ns}cell]')].filter((e) => e.getAttribute('aria-pressed') === 'false' && +e.getAttribute('data-${ns}cell').slice(0, 2) >= 8 && +e.getAttribute('data-${ns}cell').slice(0, 2) <= 14); if (c[0]) c[0].click(); })()`,
      );
      await sleep(250);
      await ev(
        p.s,
        `(() => { const c = [...document.querySelectorAll('[data-${ns}cell]')].filter((e) => e.getAttribute('aria-pressed') === 'false' && +e.getAttribute('data-${ns}cell').slice(0, 2) >= 15 && +e.getAttribute('data-${ns}cell').slice(0, 2) <= 21); if (c[0]) c[0].click(); })()`,
      );
      await sleep(350);
      const many = await ev(p.s, `document.querySelector('[data-${ns}label]').innerText`);
      chk(/недел/.test(many) && many !== one, `выбор нескольких недель не суммируется (${ns}): «${one}» → «${many}»`);
      chk(
        await ev(p.s, `document.querySelectorAll('[data-${ns}cell][aria-pressed="true"]').length >= 14`),
        `в календаре не подсвечены несколько недель (${ns})`,
      );
      await click(p, `[data-${ns}done]`);
      await sleep(250);
      await p.close();
    }
    /* ссылка на карточку (?d=&v=) используется один раз: при возврате в раздел карточка заново не открывается */
    {
      const p = await open('/?d=22.10.2026&v=136156');
      chk(
        await until(p.s, `!!document.querySelector('[data-gdwin]')`, 12000),
        'ссылка на карточку не открыла карточку',
      );
      await click(p, '[data-gdclose]');
      await sleep(700);
      const tab = (re) =>
        ev(
          p.s,
          `[...document.querySelectorAll('[role=tablist] [role=tab]')].find((b) => ${re}.test(b.textContent)).click()`,
        );
      await tab('/Новости/');
      await sleep(900);
      await tab('/Пленарные/');
      await sleep(1200);
      chk(
        await ev(p.s, `!document.querySelector('[data-gdwin]')`),
        'после возврата в «Пленарные заседания» снова открылась карточка из ссылки',
      );
      await tab('/Работа/');
      await sleep(900);
      await tab('/Пленарные/');
      await sleep(1000);
      chk(
        await ev(p.s, `!document.querySelector('[data-gdwin]')`),
        'после переключения вкладок снова открылась карточка из ссылки',
      );
      await p.close();
    }
    /* пустые состояния с подсказкой и «назад» от левого края окна */
    {
      const p = await open('/?tab=c');
      chk(
        await until(p.s, `!!document.querySelector('[data-omtile]')`, 8000),
        'нет плиток для проверки пустого состояния',
      );
      // стрелка «›» в режиме «День» не заходит в дни без документов, поэтому пустое состояние проверяем на неделе без документов
      await click(p, '[data-ommode="week"]');
      await sleep(400);
      await click(p, '[data-omnext]');
      await sleep(500);
      chk(
        await ev(
          p.s,
          `!!document.querySelector('[data-empty="map"]') && /документов нет/.test(document.querySelector('[data-empty="map"]').innerText)`,
        ),
        'в день без документов нет пустого состояния',
      );
      // у пустой недели кнопки «Открыть <день>» нет (она есть у пустого дня, куда стрелки больше не заходят); если кнопка есть — она работает
      if (await ev(p.s, `!!document.querySelector('[data-empty="map"] [data-emptybtn]')`)) {
        chk(
          await ev(
            p.s,
            `/Открыть|К последнему дню/.test((document.querySelector('[data-empty="map"] [data-emptybtn]') || {}).innerText || '')`,
          ),
          'в пустом состоянии нет кнопки «Открыть <день>» или «К последнему дню»',
        );
        await click(p, '[data-empty="map"] [data-emptybtn]');
        await sleep(500);
        chk(
          await ev(
            p.s,
            `!document.querySelector('[data-empty="map"]') && document.querySelectorAll('[data-omtile]').length > 0`,
          ),
          'кнопка пустого состояния не открыла день с документами',
        );
      }
      await p.close();
    }
    {
      const p = await open('/?tab=i');
      chk(
        await until(p.s, `!!document.querySelector('[data-immode]')`, 10000),
        'нет «Пленарных заседаний» для проверки пустого состояния',
      );
      await click(p, '[data-immode="week"]');
      await sleep(300);
      for (let i = 0; i < 14; i++) {
        await click(p, '[data-imprev]');
        await sleep(60);
      }
      await sleep(400);
      chk(
        await ev(p.s, `!!document.querySelector('[data-empty="plen"]')`),
        'в период без голосований нет пустого состояния',
      );
      await click(p, '[data-empty="plen"] [data-emptybtn]');
      await sleep(500);
      chk(
        await ev(p.s, `!document.querySelector('[data-empty="plen"]')`),
        'кнопка «К последнему дню» не вернула к данным',
      );
      if (W.mobile) {
        // свайп от левого края окна вправо закрывает карточку
        await click(p, '[data-itile]');
        await until(p.s, `!!document.querySelector('[data-gdwin]')`, 6000);
        await sleep(500);
        await ev(
          p.s,
          `(() => { const w = document.querySelector('[data-gdwin]'); const r = w.getBoundingClientRect(); const mk = (x, y) => new Touch({ identifier: 7, target: w, clientX: x, clientY: y }); const x0 = r.left + 8, y0 = r.top + 200; w.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(x0, y0)], changedTouches: [mk(x0, y0)] })); w.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(x0 + 60, y0 + 4)], changedTouches: [mk(x0 + 60, y0 + 4)] })); w.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(x0 + 130, y0 + 6)], changedTouches: [mk(x0 + 130, y0 + 6)] })); w.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(x0 + 130, y0 + 6)] })); })()`,
        );
        await sleep(600);
        chk(await ev(p.s, `!document.querySelector('[data-gdwin]')`), 'свайп от левого края не закрыл окно карточки');
      }
      await p.close();
    }
    /* «Мои интересы» (04.12.2026 — наборы сохраняются сами): выбор метки, тумблер набора, звёздочка «Для вас», запоминание. Подробно — test_my_sets.browser.mjs */
    {
      let p = await open('/?tab=i');
      chk(
        await until(p.s, `!!document.querySelector('[data-itile]') && !!document.querySelector('[data-myfab]')`, 10000),
        'на «Пленарных заседаниях» нет звёздочки «Мои интересы»',
      );
      await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
      const n0 = await ev(p.s, `document.querySelectorAll('[data-itile]').length`);
      await click(p, '[data-myfab]');
      await until(p.s, `!!document.querySelector('[data-mysheet]')`, 6000);
      await sleep(400); // без наборов звёздочка сразу открывает выбор
      chk(
        await ev(p.s, `!document.querySelector('[data-mynotif]')`),
        'в окне «Мои интересы» показаны настройки уведомлений, хотя они выключены',
      );
      const tag = await ev(
        p.s,
        `(() => { const b = [...document.querySelectorAll('[data-mysheet] [data-mygrp] button[aria-pressed]')][0]; if (!b) return ''; b.click(); return b.textContent.trim(); })()`,
      );
      await sleep(200);
      chk(!!tag, 'в окне «Мои интересы» нет меток');
      chk(await until(p.s, `document.querySelectorAll('[data-mysrow]').length === 1`, 4000), 'набор не сохранился сам');
      await click(p, '[data-mydone]');
      await sleep(600);
      await click(p, '[data-myfab]');
      await until(p.s, `!!document.querySelector('[data-mypop]')`, 4000);
      chk(
        await ev(
          p.s,
          `!!document.querySelector('[data-mycount]') && document.querySelector('[data-mycount]').innerText === '1' && document.querySelector('[data-myset="1"]').getAttribute('aria-checked') === 'true'`,
        ),
        'на звёздочке нет счётчика наборов или набор не включён',
      );
      await click(p, '[data-myfab]');
      await sleep(600);
      if (W.mobile) {
        // Набор переключает выдачу с одного дня на весь архив, поэтому число карточек может вырасти.
        chk(
          await until(
            p.s,
            `!!document.querySelector('[data-iarchive] [data-immonth]') && !!document.querySelector('[data-iarchive] [data-itile]')`,
            10000,
          ),
          'включённый набор не показал архив с группировкой по месяцам',
        );
      } else {
        const n1 = await ev(p.s, `document.querySelectorAll('[data-itile]').length`);
        chk(n1 <= n0, `включённый набор не сузил список: ${n0} → ${n1}`);
      }
      chk(
        await ev(p.s, `!document.querySelector('[data-itile] [data-mystar]')`),
        'звезда появилась без добавления в избранное',
      );
      chk(
        await ev(
          p.s,
          `(() => { const o = JSON.parse(localStorage.getItem('kz_my_v1') || '{}'); return Array.isArray(o.sets) && o.sets.length === 1 && o.sets[0].on === true; })()`,
        ),
        'наборы не записались в память',
      );
      await p.close();
      p = await open('/?tab=i', true);
      await until(p.s, `!!document.querySelector('[data-myfab]')`, 10000);
      await sleep(600);
      await click(p, '[data-myfab]');
      await until(p.s, `!!document.querySelector('[data-mypop]')`, 4000);
      chk(
        await ev(
          p.s,
          `document.querySelector('[data-myset="1"]').getAttribute('aria-checked') === 'true' && document.querySelector('[data-mysetl="1"]').innerText.includes(${JSON.stringify(tag)})`,
        ),
        'после повторного открытия наборы не запомнились',
      );
      await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
      await p.close();
      p = await open('/?tab=l', true);
      chk(
        await until(p.s, `!!document.querySelector('[data-myfab]')`, 10000),
        'во вкладке «Вступают в силу» нет звёздочки «Мои интересы»',
      );
      await ev(
        p.s,
        `localStorage.setItem('kz_my_v1', JSON.stringify({ t: 1, on: true, tags: [${JSON.stringify(tag)}], n: {} }))`,
      );
      await p.close();
      p = await open('/?tab=l', true);
      await until(p.s, `!!document.querySelector('[data-myfab]')`, 10000);
      await sleep(800);
      chk(
        await ev(p.s, `!!document.querySelector('[data-lfound]') || !!document.querySelector('[data-empty="laws"]')`),
        'в «Вступают в силу» старый формат «Только моё» не перешёл во включённый набор',
      );
      await ev(p.s, `localStorage.removeItem('kz_my_v1')`);
      await p.close();
    }
    /* Поиск (телефон): работает по всему периоду, в «Новостях» не теряет фокус на первой букве, при смене вкладки очищается */
    if (W.mobile) {
      const typeIn = async (p, sel, text) => {
        await ev(p.s, `document.querySelector(${JSON.stringify(sel)}).focus()`);
        await cmd('Input.insertText', { text }, p.s);
      };
      const goT = (p, name) =>
        ev(
          p.s,
          `(() => { const b = [...document.querySelectorAll('[role=tab]')].reverse().find((e) => e.textContent.replace(/\\s+/g, '') === ${JSON.stringify(name)}.replace(/\\s+/g, '')); if (!b) return false; b.click(); return true; })()`,
        );
      const p = await open('/?tab=i');
      await until(p.s, `!!document.querySelector('[data-iq]')`, 10000);
      await sleep(600);
      await typeIn(p, '[data-iq]', 'Республикой Беларусь');
      await sleep(1500);
      chk(
        await until(p.s, `document.body.innerText.includes('Счета Минюста Белоруссии')`, 8000),
        'поиск «Пленарных заседаний» не нашел законопроект другого дня (должен искать по всему периоду)',
      );
      chk(await goT(p, 'Новости'), 'нет вкладки «Новости»');
      await until(p.s, `!!document.querySelector('[data-nq]')`, 6000);
      await sleep(500);
      chk(
        await ev(p.s, `document.querySelector('[data-nq]').value === ''`),
        'поиск «Новостей» не пустой после перехода с другой вкладки',
      );
      await typeIn(p, '[data-nq]', 'б');
      await sleep(700);
      chk(
        await ev(p.s, `document.activeElement === document.querySelector('[data-nq]')`),
        'в «Новостях» поле поиска потеряло фокус после первой буквы (клавиатура скрывается)',
      );
      chk(await goT(p, 'Пленарные заседания'), 'нет вкладки «Пленарные заседания»');
      await until(p.s, `!!document.querySelector('[data-iq]')`, 6000);
      await sleep(500);
      chk(
        await ev(p.s, `document.querySelector('[data-iq]').value === ''`),
        'поиск «Пленарных заседаний» не сбросился при смене вкладки',
      );
      /* нижняя панель скрыта, пока набирается текст, и сразу возвращается; строки «законопроектов: N» под датой нет */
      await ev(p.s, `document.querySelector('[data-iq]').focus()`);
      await sleep(300);
      chk(
        await ev(
          p.s,
          `document.documentElement.hasAttribute('data-kb') && getComputedStyle(document.querySelector('[data-mnavbar]')).visibility === 'visible' && document.documentElement.style.getPropertyValue('--gd-kbo') === '0px'`,
        ),
        'пока набирается поиск, нижняя панель пропала или сдвинута без клавиатуры',
      );
      await ev(p.s, `document.activeElement.blur()`);
      await sleep(500);
      chk(
        await ev(
          p.s,
          `!document.documentElement.hasAttribute('data-kb') && getComputedStyle(document.querySelector('[data-mnavbar]')).visibility === 'visible'`,
        ),
        'после поиска нижняя панель не на месте',
      );
      chk(
        await ev(p.s, `!/законопроектов: \\d+/.test(document.body.innerText)`),
        'под выбором даты осталась строка «законопроектов: N»',
      );
      await p.close();
    }
    /* стрелки «‹ ›» не показывают пропущенные даты: «Пленарные заседания» — только дни с голосованием по законопроектам, «Работа госорганов» — только дни с документами */
    {
      let p = await open('/?tab=i');
      await until(p.s, `!!document.querySelector('[data-imprev]') && !!document.querySelector('[data-itile]')`, 12000);
      let empty = 0;
      for (let k = 0; k < 25; k++) {
        const has = await ev(p.s, `!!document.querySelector('[data-itile]')`);
        if (!has) empty++;
        const ok = await ev(
          p.s,
          `(() => { const b = document.querySelector('[data-imprev]'); if (!b || b.disabled) return false; b.click(); return true; })()`,
        );
        if (!ok) break;
        await sleep(250);
      }
      chk(empty === 0, `«Пленарные заседания»: стрелка «назад» показала ${empty} дн. без голосований`);
      await p.close();
      p = await open('/?tab=c');
      await until(p.s, `!!document.querySelector('[data-omprev]') && !!document.querySelector('[data-omtile]')`, 12000);
      // На границе месяца ждём новую дату и её плитки, а не фиксированное время.
      const label = "document.querySelector('[data-omlabel]')?.innerText";
      for (let k = 0; k < 25; k++) {
        const before = await ev(p.s, label);
        const ok = await ev(
          p.s,
          `(() => { const b = document.querySelector('[data-omprev]'); if (!b || b.disabled) return false; b.click(); return true; })()`,
        );
        if (!ok) break;
        const ready = await until(
          p.s,
          `(${label}) && (${label}) !== ${JSON.stringify(before)} && !!document.querySelector('[data-omtile]')`,
          8000,
        );
        chk(ready, `«Работа госорганов»: нет документов после перехода назад с ${before} на ${await ev(p.s, label)}`);
        if (!ready) break;
      }
      await p.close();
    }
    {
      const p = await open('/?tab=c&d=22.10.2026&v=136156');
      chk(await until(p.s, `!!document.querySelector('[data-cpane="days"]')`), 'ссылка ?d=&v= не открыла «По дням»');
      await p.close();
    }
    rep.push(tag('карта органов, период, лента, окно документа'));
  }
} finally {
  try {
    ws.close();
  } catch {}
  ch.kill('SIGKILL');
  SITE.close();
  setTimeout(() => fs.rmSync(prof, { recursive: true, force: true }), 500);
}
assert.deepEqual(fails, [], 'карта органов:\n  ' + fails.join('\n  '));
console.log('OK test_org_map.browser: ' + rep.join('; '));
