// Стрелка вправо на крайнем дне открывает статус голосований. «?» открывает справку.
// Без Playwright/WebKit — SKIP (при GD_REQUIRE_WEBKIT=1 — падает). Запуск: node tests/js/test_why.browser.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw = null;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [p] }));
    break;
  } catch {
    /* еще не установлен */
  }
}
const skip = (why) => {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit: ' + why);
  console.log('SKIP test_why.browser: ' + why);
  process.exit(0);
};
if (!pw) skip('нет playwright');
let browser;
try {
  browser = await pw.webkit.launch();
} catch (e) {
  skip('WebKit не запускается (' + String(e.message).split('\n')[0] + ')');
}

const SITE = await siteServer();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (page, fn, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await sleep(80);
  }
  return false;
};

async function openAt(iso) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    colorScheme: 'light',
  });
  await page.clock.install({ time: new Date(iso) });
  if (iso.startsWith('2026-12-16')) {
    // Снимок до публикации: новые данные 16 декабря не должны менять этот сценарий.
    const day = '16.12.2026';
    await page.addInitScript((d) => {
      let g;
      Object.defineProperty(globalThis, '__GDX', {
        configurable: true,
        get: () => g,
        set: (value) => {
          g = value;
          g.M.DAYS = g.M.DAYS.filter((x) => x !== d);
          g.M.BDAYS = g.M.BDAYS.filter((x) => x !== d);
        },
      });
    }, day);
    await page.route(/\/data\/(?:core\.|m-2026-12(?:-v)?\.)/, async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      if (data.HOT?.DATA) delete data.HOT.DATA[day];
      if (data.DATA) {
        delete data.DATA[day];
        // The simulated archive has one less day. Reproduce its build-time inventory too.
        const key = route.request().url().includes('-12-v.') ? 'v:12.2026' : '12.2026';
        await page.evaluate(
          ([month, count]) => {
            window.__GDX.M.blocks[month].DATA = count;
          },
          [key, Object.keys(data.DATA).length],
        );
      }
      for (const record of [...(data.CAL?.p || []), ...(data['CAL.p'] || [])]) {
        if (record.d === day) {
          record.s = 'confirmed';
          delete record.why;
        }
      }
      await route.fulfill({ response, json: data });
    });
  }
  await page.goto(SITE.BASE + '/?tab=i', { waitUntil: 'load' });
  assert.ok(await until(page, () => !!document.querySelector('[data-immode]'), 15000), 'нет выбора периода');
  await sleep(400);
  return page;
}
async function checkPeriodSpacing(page, ns, content) {
  const gap = await page.evaluate(
    ([key, selector]) => {
      const row = document.querySelector(`[data-${key}row]`).getBoundingClientRect();
      return document.querySelector(selector).getBoundingClientRect().top - row.bottom;
    },
    [ns, content],
  );
  assert.ok(Math.abs(gap - 8) < 0.5, `Отступ после выбора даты (${ns}): ${gap} px вместо 8 px`);
}

const rowH = (page, ns) => page.locator(`[data-${ns}row]`).evaluate((el) => el.getBoundingClientRect().height);

try {
  // 09.12.2026 — сегодня есть голосования: открываемся на этом дне, «»» выключена, заметки нет
  {
    const page = await openAt('2026-12-09T12:00:00+03:00');
    assert.equal(await page.locator('[data-why]').count(), 0, 'окно открыто само');
    assert.equal(await page.locator('[data-imjump]').innerText(), 'Сегодня');
    assert.equal(await page.locator('[data-imjump]').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('[data-swipe] [data-whynote]').count(), 0, 'в день с голосованиями есть заметка');
    assert.ok(await page.locator('[data-imjump]').isDisabled(), 'на целевом дне «»» не выключена');
    const lab0 = await page.locator('[data-imlabel]').innerText();
    await page.locator('[data-imprev]').click();
    await sleep(300);
    assert.ok(await page.locator('[data-imjump]').isEnabled(), 'на другом дне «»» выключена');
    await page.locator('[data-imjump]').click();
    await sleep(400);
    assert.equal(await page.locator('[data-imlabel]').innerText(), lab0, '«»» не вернуло крайний день');
    assert.ok(await page.locator('[data-imjump]').isDisabled());
    assert.equal(await page.locator('[data-why]').count(), 0, '«»» открыла окно');
    await page.close();
  }
  // 11.12.2026 — голосований нет: открываемся на крайнем заседании, «Почему?» открывает окно
  {
    const page = await openAt('2026-12-11T12:00:00+03:00');
    assert.equal(await page.locator('[data-imjump]').innerText(), 'Крайнее заседание');
    assert.equal(await page.locator('[data-imjump]').getAttribute('aria-hidden'), 'true');
    assert.ok(await page.locator('[data-imjump]').isDisabled());
    assert.equal(await page.locator('[data-swipe] [data-whynote]').count(), 0);
    assert.equal(await page.locator('[data-imnext]').getAttribute('aria-haspopup'), 'dialog');
    const hBills = await page.locator('[data-vhead]').evaluate((el) => el.getBoundingClientRect().height);
    const hCap = await rowH(page, 'im');
    const lab0 = await page.locator('[data-imlabel]').innerText();
    await page.locator('[data-imnext]').click();
    assert.ok(await until(page, () => !!document.querySelector('[data-why]')), 'Правая стрелка не открыла окно');
    assert.equal(
      await page.locator('[data-why]').evaluate((el) => getComputedStyle(el).borderTopWidth),
      '1px',
      'у окна «Почему?» нет рамки в 1 пиксель',
    );
    assert.equal(
      await page.locator('[data-why]').evaluate((el) => getComputedStyle(el).borderTopColor),
      await page.locator('[data-guidebtn]').evaluate((el) => getComputedStyle(el).borderTopColor),
      'рамка «Почему?» не того синего, что круглая «?»',
    );
    assert.ok(
      (await page.locator('[data-why]').evaluate((el) => getComputedStyle(el).boxShadow)).includes(','),
      'окно «Почему?» без светящейся кромки',
    );
    assert.equal(await page.locator('#why-title').innerText(), 'Сегодня голосований нет', 'заголовок окна');
    assert.equal(await page.locator('[data-whydate]').count(), 0, 'отдельная строка даты осталась');
    assert.ok(
      await until(
        page,
        () =>
          document.querySelector('[data-whytext]')?.textContent === 'Пленарное заседание на 11 декабря не назначено' &&
          document.querySelector('[data-whytext] b')?.textContent === '11 декабря',
        8000,
      ),
      'текст причины: ' + (await page.locator('[data-whytext]').innerText()),
    );
    assert.ok(
      await until(
        page,
        () =>
          document.querySelector('[data-whynext]')?.textContent === 'Следующее заседание: 15 декабря' &&
          document.querySelector('[data-whynext] b')?.textContent === '15 декабря',
        8000,
      ),
      'следующее заседание: ' +
        (await page
          .locator('[data-whynext]')
          .innerText()
          .catch(() => '')),
    );
    const prevText =
      'Вчера, 10 декабря, заседания не было: его отменили постановлением ГД № 52285-9 «Об отмене заседаний Государственной Думы 10 и 24 декабря 2026 года», принятым 08.12.2026.';
    assert.equal(await page.locator('[data-whyprev]').innerText(), prevText, 'абзац про вчера');
    assert.equal(
      await page.locator('[data-whyprevlink]').getAttribute('href'),
      'https://sozd.duma.gov.ru/bill/52285-9',
      'ссылка на постановление',
    );
    const box = await page.locator('[data-why]').boundingBox();
    assert.ok(box && box.width <= 390 && box.x >= 0, 'окно шире телефона');
    await page.locator('[data-whyclose]').last().click();
    await sleep(200);
    assert.equal(await page.locator('[data-why]').count(), 0, '«Закрыть» не закрыло окно');
    await page.locator('[data-guidebtn]').first().click();
    assert.ok(await until(page, () => !!document.querySelector('[data-guide]')), 'справка не открылась');
    assert.equal(
      await page.locator('[data-guide]').evaluate((el) => getComputedStyle(el).borderTopWidth),
      '1px',
      'у справки нет рамки в 1 пиксель',
    );
    assert.equal(
      await page.locator('[data-guide]').evaluate((el) => getComputedStyle(el).borderTopColor),
      await page
        .locator('[data-guidebtn]')
        .first()
        .evaluate((el) => getComputedStyle(el).borderTopColor),
      'рамка справки не того синего, что круглая «?»',
    );
    await page.keyboard.press('Escape');
    await sleep(200);
    await page.locator('[data-imprev]').click();
    await sleep(300);
    assert.equal(await page.locator('[data-swipe] [data-whynote]').count(), 0, 'на другом дне заметка осталась');
    const hBills2 = await page.locator('[data-vhead]').evaluate((el) => el.getBoundingClientRect().height);
    assert.ok(Math.abs(hBills - hBills2) < 0.5, `высота строки «Законопроекты» ${hBills} и ${hBills2}`);
    assert.equal(await page.locator('[data-imjump]').getAttribute('aria-hidden'), 'false', 'кнопка возврата доступна');
    const hPlain = await rowH(page, 'im');
    assert.ok(Math.abs(hCap - hPlain) < 0.5, `высота строки даты ${hCap} и ${hPlain}`);
    assert.ok(await page.locator('[data-imjump]').isEnabled());
    await page.locator('[data-imjump]').click();
    await sleep(300);
    assert.equal(await page.locator('[data-imlabel]').innerText(), lab0, '«»» не вернуло крайнее заседание');
    assert.equal(await page.locator('[data-why]').count(), 0, '«»» открыла окно');
    await page.keyboard.press('Escape');
    await page.close();
  }
  // 12.12.2026 — абзац про отмену 10 декабря уже не показывается
  {
    const page = await openAt('2026-12-12T12:00:00+03:00');
    await page.locator('[data-imnext]').click();
    assert.ok(await until(page, () => !!document.querySelector('[data-why]')), '12.12: окно не открылось');
    assert.equal(await page.locator('[data-whyprev]').count(), 0, '12.12: абзац про вчера еще на экране');
    await page.close();
  }
  // 16.12.2026 — заседание назначено, голосований в данных нет (15.12 уже собран):
  // свой заголовок и текст, без «Следующее заседание». Высота шапки не прыгает, когда заметка есть и когда её нет.
  {
    const page = await openAt('2026-12-16T12:00:00+03:00');
    assert.equal(await page.locator('[data-swipe] [data-whynote]').count(), 0);
    await checkPeriodSpacing(page, 'im', '[data-plenary-summary]');
    const summary = page.locator('[data-plenary-summary]');
    assert.equal(await summary.locator('h2').innerText(), 'Итоги заседания Госдумы');
    assert.equal(await summary.locator('[data-ifr]').count(), 1);
    assert.equal(await summary.locator('[data-itot]').count(), 1);
    assert.equal(await summary.locator('[data-itile]').count(), 0);
    assert.equal(await summary.locator('[data-vhead]').evaluate((e) => getComputedStyle(e).borderBottomWidth), '0px');
    await summary.locator('[data-billq]').click();
    const guide = page.getByRole('dialog', { name: 'О разделе' });
    await guide
      .getByText(
        'Здесь показано, какие законопроекты Госдума рассмотрела в выбранный день и как по ним голосовали депутаты.',
      )
      .waitFor();
    assert.deepEqual(await guide.locator('h3').allTextContents(), [
      'Что такое Госдума?',
      'Что такое законопроект?',
      'Когда проходят заседания?',
    ]);
    assert.equal(await guide.getByText('Голосования ещё не загружены').count(), 0);
    await guide.getByRole('button', { name: 'Закрыть' }).click();
    await guide.waitFor({ state: 'hidden' });
    const selected = await page.locator('[data-imlabel]').innerText();
    const headOf = () => page.locator('[data-swipe] [data-vhead]').evaluate((el) => el.getBoundingClientRect().height);
    const todayHead = await headOf();
    const todayRow = await rowH(page, 'im');
    await page.locator('[data-imprev]').click();
    await sleep(250);
    const olderHead = await headOf();
    const olderRow = await rowH(page, 'im');
    await page.locator('[data-imprev]').click();
    await sleep(250);
    const olderHead2 = await headOf();
    const olderRow2 = await rowH(page, 'im');
    assert.ok(
      Math.abs(todayHead - olderHead) < 0.5 && Math.abs(todayHead - olderHead2) < 0.5,
      `высота «Законопроекты» ${todayHead} / ${olderHead} / ${olderHead2}`,
    );
    assert.ok(
      Math.abs(todayRow - olderRow) < 0.5 && Math.abs(todayRow - olderRow2) < 0.5,
      `высота строки даты ${todayRow} / ${olderRow} / ${olderRow2}`,
    );
    await page.locator('[data-imjump]').click();
    await sleep(250);
    await page.locator('[data-imnext]').click();
    assert.ok(
      await until(
        page,
        () => document.querySelector('#why-title')?.textContent === 'Голосования ещё не загружены',
        8000,
      ),
      'заголовок загрузки: ' +
        (await page
          .locator('#why-title')
          .innerText()
          .catch(() => '')),
    );
    assert.equal(await page.locator('[data-whytext]').innerText(), 'Пленарное заседание 16 декабря проходит сегодня.');
    assert.equal(await page.locator('[data-whytext] b').innerText(), '16 декабря');
    assert.equal(
      await page.locator('[data-whywait]').innerText(),
      'Результаты голосований появятся на сайте после 22:00 по Москве.',
    );
    assert.equal(await page.locator('[data-whynext]').count(), 0, 'в этот день не нужна строка следующего заседания');
    assert.equal(await page.locator('[data-whyclose]').count(), 1);
    await page.locator('[data-whyclose]').click();
    assert.equal(await page.locator('[data-imlabel]').innerText(), selected);
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-imnext')), true);
    await page.close();
  }
  async function openOrg(iso) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
      colorScheme: 'light',
    });
    await page.clock.install({ time: new Date(iso) });
    // Фиксируем состояние архива на 10 декабря только в ответе тестового сервера.
    // После ежедневного сбора 11 и 12 декабря уже могут содержать документы.
    await page.route('**/data/m-2026-12.*.json', async (route) => {
      const response = await route.fetch();
      const month = await response.json();
      month.ORG = month.ORG.filter((item) => Number(item.d.slice(0, 2)) <= 10);
      await page.evaluate((count) => {
        window.__GDX.M.blocks['12.2026'].ORG = count;
      }, month.ORG.length);
      await route.fulfill({ response, json: month });
    });
    await page.goto(SITE.BASE + '/?tab=c', { waitUntil: 'load' });
    assert.ok(await until(page, () => !!document.querySelector('[data-ommode]'), 15000), 'нет периода органов');
    await sleep(500);
    return page;
  }
  // 11.12.2026 пятница — документов нет, это рабочий день
  {
    const page = await openOrg('2026-12-11T12:00:00+03:00');
    assert.match(await page.locator('[data-omlabel]').innerText(), /^10 декабря/);
    assert.equal(await page.locator('[data-omjump]').getAttribute('aria-hidden'), 'true');
    assert.ok(await page.locator('[data-omjump]').isDisabled());
    assert.match(await page.locator('[data-swipe] [data-whynote]').innerText(), /11\s*декабря,\s*документов нет/);
    assert.equal(
      await page.locator('[data-swipe] [data-whynote]').evaluate((el) => getComputedStyle(el).borderTopWidth),
      '0px',
      'у заметки органов осталась рамка',
    );
    await checkPeriodSpacing(page, 'om', '[data-ohead]');
    const hOrg = await rowH(page, 'om');
    const hOrgHead = await page.locator('[data-ohead]').evaluate((el) => el.getBoundingClientRect().height);
    await page.locator('[data-omprev]').click();
    await sleep(300);
    assert.equal(await page.locator('[data-omjump]').innerText(), 'Последняя публикация');
    assert.equal(await page.locator('[data-omjump]').getAttribute('aria-hidden'), 'false');
    const hOrgPlain = await rowH(page, 'om');
    const hOrgHead2 = await page.locator('[data-ohead]').evaluate((el) => el.getBoundingClientRect().height);
    assert.ok(Math.abs(hOrg - hOrgPlain) < 0.5, `высота строки даты органов ${hOrg} и ${hOrgPlain}`);
    assert.ok(Math.abs(hOrgHead - hOrgHead2) < 0.5, `высота строки документов ${hOrgHead} и ${hOrgHead2}`);
    await page.locator('[data-omjump]').click();
    await sleep(300);
    assert.match(await page.locator('[data-omlabel]').innerText(), /^10 декабря/);
    assert.equal(await page.locator('[data-omjump]').getAttribute('aria-hidden'), 'true');
    await page.locator('[data-swipe] [data-whyopen]').click();
    assert.ok(
      await until(page, () => document.querySelector('#why-title')?.textContent === 'Сегодня документов ещё нет'),
    );
    assert.equal(await page.locator('[data-whytext]').innerText(), 'Документов госорганов за 11 декабря нет');
    assert.equal(await page.locator('[data-whytext] b').innerText(), '11 декабря');
    await page.close();
  }
  // 12.12.2026 суббота — выходной, жирная дата — крайний день с документами
  {
    const page = await openOrg('2026-12-12T12:00:00+03:00');
    await page.locator('[data-swipe] [data-whyopen]').click();
    assert.ok(await until(page, () => document.querySelector('#why-title')?.textContent === 'Сегодня выходной день'));
    assert.equal(await page.locator('[data-whytext]').innerText(), 'Последние документы: 10 декабря');
    assert.equal(await page.locator('[data-whytext] b').innerText(), '10 декабря');
    await page.close();
  }
  // явная дата в ссылке не подменяется крайним днём
  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
      colorScheme: 'light',
    });
    await page.clock.install({ time: new Date('2026-12-11T12:00:00+03:00') });
    await page.goto(SITE.BASE + '/?tab=i&d=08.12.2026&filter=all', { waitUntil: 'load' });
    assert.ok(
      await until(page, () => /8 декабря/.test(document.querySelector('[data-imlabel]')?.textContent || ''), 15000),
      'ссылка ?d= открыла не тот день',
    );
    assert.ok(await page.locator('[data-imjump]').isEnabled(), 'на дне из ссылки «»» выключена');
    assert.equal(
      await page.locator('[data-swipe] [data-whynote]').count(),
      0,
      'заметка видна не на сегодня и не на крайнем дне',
    );
    assert.equal(await page.locator('[data-imjump]').getAttribute('aria-hidden'), 'false');
    const hLink = await rowH(page, 'im');
    await page.locator('[data-imjump]').click();
    await sleep(300);
    assert.equal(await page.locator('[data-imjump]').getAttribute('aria-hidden'), 'true');
    assert.ok(Math.abs(hLink - (await rowH(page, 'im'))) < 0.5, 'ссылка на день меняет высоту строки даты');
    await page.close();
  }
  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
      colorScheme: 'dark',
    });
    await page.clock.install({ time: new Date('2026-12-11T12:00:00+03:00') });
    await page.goto(SITE.BASE + '/?tab=i', { waitUntil: 'load' });
    assert.ok(await until(page, () => !!document.querySelector('[data-plenary-summary]'), 15000));
    const theme = page.getByRole('button', { name: 'Темная тема' });
    if (await theme.count()) {
      await theme.click();
      await sleep(200);
    }
    assert.equal(await page.locator('[data-swipe] [data-whynote]').count(), 0);
    const accent = await page
      .locator('[data-guidebtn]')
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopColor);
    await page.locator('[data-imnext]').click();
    assert.ok(await until(page, () => !!document.querySelector('[data-why]')));
    assert.equal(await page.locator('[data-why]').evaluate((el) => getComputedStyle(el).borderTopColor), accent);
    await page.locator('[data-whyclose]').last().click();
    await page.locator('[data-guidebtn]').first().click();
    assert.ok(await until(page, () => !!document.querySelector('[data-guide]')));
    assert.equal(await page.locator('[data-guide]').evaluate((el) => getComputedStyle(el).borderTopColor), accent);
    await page.close();
  }
  // С главной (месяц еще не влит) первая надпись даты — крайний день, не пустое сегодня.
  async function firstLabel(tab, sel) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
      colorScheme: 'light',
    });
    await page.clock.install({ time: new Date('2026-12-06T12:00:00+03:00') });
    await page.goto(SITE.BASE + '/', { waitUntil: 'load' });
    assert.ok(
      await page
        .waitForFunction(
          (name) =>
            [...document.querySelectorAll('[role=tab], [data-mnavbar] button, [data-mnav] button')].some(
              (e) => e.textContent.replace(/\s+/g, '') === name.replace(/\s+/g, ''),
            ),
          tab,
          { timeout: 15000 },
        )
        .then(() => true)
        .catch(() => false),
      'вкладки не появились',
    );
    await page.evaluate((s) => {
      window.__sel = s;
      window.__seq = [];
      const grab = () => {
        const el = document.querySelector(window.__sel);
        const t = el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
        const a = window.__seq;
        if (t && a[a.length - 1] !== t) a.push(t);
      };
      window.__grab = grab;
      new MutationObserver(grab).observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }, sel);
    const clicked = await page.evaluate((name) => {
      const b = [...document.querySelectorAll('[role=tab], [data-mnavbar] button, [data-mnav] button')]
        .reverse()
        .find((e) => e.textContent.replace(/\s+/g, '') === name.replace(/\s+/g, ''));
      if (!b) return false;
      b.click();
      window.__grab();
      return true;
    }, tab);
    assert.equal(clicked, true, 'нет вкладки ' + tab);
    const appeared = await page
      .waitForFunction((s) => !!document.querySelector(s), sel, { timeout: 15000 })
      .then(() => true)
      .catch(() => false);
    if (!appeared) {
      const info = await page.evaluate(
        (s) => ({
          sel: s,
          seq: window.__seq,
          text: document.body.innerText.slice(0, 400),
        }),
        sel,
      );
      assert.fail('нет даты после перехода ' + JSON.stringify(info));
    }
    await sleep(600);
    const seq = await page.evaluate(() => window.__seq);
    await page.close();
    return seq;
  }
  {
    const seq = await firstLabel('Работа госорганов', '[data-omlabel]');
    assert.ok(seq.length, 'органы: дата не появилась');
    assert.equal(seq[0], seq[seq.length - 1], 'органы: дата сменилась после первой отрисовки: ' + seq.join(' → '));
    assert.ok(/^5 декабря/.test(seq[0]), 'органы открылись на пустом сегодня: ' + seq.join(' → '));
  }
  {
    const seq = await firstLabel('Пленарные заседания', '[data-imlabel]');
    assert.ok(seq.length, 'пленарка: дата не появилась');
    assert.equal(seq[0], seq[seq.length - 1], 'пленарка: дата сменилась после первой отрисовки: ' + seq.join(' → '));
    assert.ok(!/^6 декабря/.test(seq[0]), 'пленарка открылась на пустом сегодня: ' + seq.join(' → '));
  }
  console.log('OK test_why.browser: выбор даты, рамка итогов, справка и окна голосований и органов');
} finally {
  await browser.close();
  SITE.close();
}
