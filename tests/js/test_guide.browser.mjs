// Справка («?»): сначала выбор страницы и значок, на главном окне «Закрыть» справа.
// В разделе «Закрыть» нет, справа «Назад». Сайт под справкой не листается.
// Без Playwright/WebKit — SKIP (при GD_REQUIRE_WEBKIT=1 — падает; так в CI). Запуск: node tests/js/test_guide.browser.mjs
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
  } catch {}
}
const skip = (why) => {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit: ' + why);
  console.log('SKIP test_guide.browser: ' + why);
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
const fails = [];
const chk = (c, m) => {
  if (!c) fails.push(m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (p, fn, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await p.evaluate(fn).catch(() => false)) return true;
    await sleep(80);
  }
  return false;
};

const TABS = {
  l: ['О странице', 'Цвета', 'Карточка', 'Фильтры'],
  i: ['О странице', 'Период', 'Фракции', 'Итоги', 'Карточка', 'Открытая карточка', 'Фильтры'],
  c: ['О странице', 'Период', 'Карточка', 'Документ', 'Фильтры'],
  d: ['О странице', 'День', 'Карточка', 'Фильтры'],
};
try {
  const ctx = await browser.newContext({ ...pw.devices['iPhone 13'], locale: 'ru-RU', timezoneId: 'Europe/Moscow' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => {
    if (!/access control checks/.test(e.message)) errs.push(e.message);
  });
  await p.goto(SITE.BASE + '?tab=l', { waitUntil: 'load' });
  await until(p, () => document.querySelector('[data-guidebtn]'), 15000);
  await sleep(300);
  await p.waitForSelector('[data-law-scroll] [data-ltoday]');
  await p.evaluate(() => document.querySelector('[data-law-scroll]').scrollTo(0, 480));
  const y0 = await p.evaluate(() => document.querySelector('[data-law-scroll]').scrollTop);
  chk(y0 > 100, 'страница не прокрутилась до открытия');
  await p.locator('[data-guidebtn]').first().click();
  chk(await until(p, () => !!document.querySelector('[data-ghome]')), 'нет выбора страницы');
  chk(
    await p.evaluate(() => (getComputedStyle(document.querySelector('[data-guide]')).boxShadow || '').includes(',')),
    'справка без синей кромки',
  );
  const home = await p.evaluate(() => {
    const close = document.querySelector('[data-act="close"]');
    const cr = close ? close.getBoundingClientRect() : null;
    const pages = [...document.querySelectorAll('[data-gpage]')].map((b) => b.getAttribute('data-gpage'));
    const icons = pages
      .filter((id) => id !== 'about')
      .every((id) => !!document.querySelector(`[data-gpage="${id}"] svg`));
    const body = document.body.style.position;
    const html = getComputedStyle(document.documentElement).overflow;
    return {
      close: !!(cr && cr.width > 20 && cr.top >= 0 && cr.bottom <= window.innerHeight),
      pages: pages.join('|'),
      icons,
      locked: body === 'fixed' && html === 'hidden',
      steps: document.querySelectorAll('[data-gstep]').length,
    };
  });
  chk(home.close, 'кнопка «Закрыть» не видна сразу');
  chk(home.pages === 'about|l|i|c|d', 'страницы: ' + home.pages);
  const idea = await p.evaluate(() => {
    const b = document.querySelector('[data-idea]');
    const row = document.querySelector('[data-gpage="about"]');
    if (!b || !row) return null;
    const ib = getComputedStyle(b).backgroundColor;
    const rb = getComputedStyle(row).backgroundColor;
    const r = b.getBoundingClientRect();
    return {
      text: (b.textContent || '').trim(),
      differ: ib !== rb,
      accent: /10,\s*100,\s*214/.test(ib),
      seen: r.width > 40 && r.top >= 0 && r.bottom <= window.innerHeight + 1,
    };
  });
  chk(!!idea && idea.text === 'Предложить идею', 'нет кнопки идеи: ' + JSON.stringify(idea));
  chk(!!idea && idea.differ && idea.accent, 'кнопка идеи не выделена: ' + JSON.stringify(idea));
  chk(!!idea && idea.seen, 'кнопка идеи не видна: ' + JSON.stringify(idea));
  await p.locator('[data-idea]').click();
  chk(await until(p, () => !!document.querySelector('[data-ideatext]')), 'нет поля идеи');
  chk(
    await p.evaluate(() => ((document.querySelector('[data-ideasend]') || {}).textContent || '').includes('Отправить')),
    'нет отправки идеи',
  );
  await p.locator('[data-act="menu"]').click();
  chk(await until(p, () => !!document.querySelector('[data-ghome]')), 'из идеи нет возврата к разделам');
  chk(home.icons, 'нет значков страниц');
  chk(home.locked, 'страница не заблокирована');
  chk(home.steps === 0, 'пункты открылись до выбора страницы');
  const held = await p.evaluate(() => {
    const top = document.body.style.top;
    window.scrollTo(0, 2400);
    document
      .querySelector('[data-gscrim]')
      ?.dispatchEvent(new WheelEvent('wheel', { deltaY: 900, bubbles: true, cancelable: true }));
    const feed = document.querySelector('[data-law-scroll]');
    return {
      top,
      same: document.body.style.top === top,
      y: window.scrollY,
      feedY: feed.scrollTop,
      overflow: getComputedStyle(feed).overflowY,
    };
  });
  chk(held.feedY === y0 && held.overflow === 'hidden', 'справка не зафиксировала ленту: ' + held.feedY);
  chk(held.same && held.y === 0, 'страница под справкой прокрутилась');

  await p.locator('[data-gpage="l"]').click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('каждый закон стоит'),
    ),
    'первый пункт не про законы',
  );
  const backPos = await p.evaluate(() => {
    const close = document.querySelector('[data-guide] [data-act="close"]');
    const menu = document.querySelector('[data-act="menu"]');
    const card = document.querySelector('[data-guide]');
    if (!menu || !card) return null;
    const r = menu.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    return { close: !!close, right: r.left > c.left + c.width / 2, text: (menu.textContent || '').trim() };
  });
  chk(
    !!backPos && !backPos.close && backPos.right && backPos.text === 'Назад',
    'в разделе «Назад» не справа: ' + JSON.stringify(backPos),
  );
  const names = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(names.join('|') === TABS.l.join('|'), 'шаги законов: ' + names.join('|'));
  await p.locator('[data-gstep="Цвета"]').click();
  chk(
    await until(p, () => ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('отсчёт дней')),
    'нет текста цветов',
  );
  chk(
    await p.evaluate(() => {
      const ul = document.querySelector('[data-gbody] [data-glist]');
      return !!ul && [...ul.querySelectorAll('li')].some((li) => li.textContent.includes('зелёный'));
    }),
    'список «Здесь:» не маркированный',
  );
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  chk(wide <= 1, 'горизонтальная прокрутка ' + wide);
  const inView = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep], [data-act="close"], [data-act="menu"]')].every((b) => {
      const r = b.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.top >= -1 &&
        r.bottom <= window.innerHeight + 1 &&
        r.left >= -1 &&
        r.right <= window.innerWidth + 1
      );
    }),
  );
  chk(inView, 'кнопки пунктов не видны целиком');

  await p.locator('[data-act="menu"]').click();
  chk(await until(p, () => !!document.querySelector('[data-ghome]')), 'нет возврата к выбору страницы');
  await p.locator('[data-gpage="about"]').click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes(
        'государственные решения разложены по датам',
      ),
    ),
    'нет вступления',
  );
  const about = await p.evaluate(() => {
    const body = document.querySelector('[data-gbody]').innerText;
    const first = body.split('.')[0];
    const links = [...document.querySelectorAll('[data-gsrc] a')].map(
      (a) => a.textContent + ' ' + a.getAttribute('href'),
    );
    return { first, links: links.join('|'), bad: /приложение|сайт|публичный|открытый/.test(first) };
  });
  chk(!about.bad, 'первое предложение: ' + about.first);
  chk(about.links.includes('https://sozd.duma.gov.ru'), 'нет ссылки СОЗД: ' + about.links);
  chk(about.links.includes('https://minjust.gov.ru'), 'нет ссылки Минюста');

  await p.keyboard.press('Escape');
  chk(await until(p, () => !!document.querySelector('[data-ghome]')), 'Escape из раздела не вернул к списку справки');
  await p.keyboard.press('Escape');
  chk(await until(p, () => !document.querySelector('[data-guide]'), 3000), 'Escape не закрыл справку');
  const y3 = await p.evaluate(() => document.querySelector('[data-law-scroll]').scrollTop);
  chk(Math.abs(y3 - y0) < 2, 'после выхода страница сдвинулась: ' + y0 + ' → ' + y3);

  await p.locator('[data-guidebtn]').first().click();
  chk(await until(p, () => !!document.querySelector('[data-ghome]')), 'справка не открылась повторно');
  await p.locator('[data-act="close"]').click();
  chk(await until(p, () => !document.querySelector('[data-guide]')), '«Закрыть» не закрыло справку');

  await p.locator('[data-guidebtn]').first().click();
  await until(p, () => !!document.querySelector('[data-ghome]'));
  await p.locator('[data-gpage="i"]').click();
  const plenSteps = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(plenSteps.join('|') === TABS.i.join('|'), 'шаги пленарных: ' + plenSteps.join('|'));
  await p.locator('[data-gstep="Фракции"]').click();
  chk(
    await until(p, () => ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('10 из 85')),
    'нет текста фракций',
  );
  await p.locator('[data-gstep="Открытая карточка"]').click();
  chk(
    await until(p, () => {
      const t = (document.querySelector('[data-gbody]') || {}).innerText || '';
      return t.includes('Суть') && t.includes('Поделиться') && !t.includes('Добавить в календарь');
    }),
    'текст открытой карточки',
  );

  await p.locator('[data-act="menu"]').click();
  await p.locator('[data-gpage="c"]').click();
  const orgSteps = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(orgSteps.join('|') === TABS.c.join('|'), 'шаги органов: ' + orgSteps.join('|'));
  await p.locator('[data-gstep="Документ"]').click();
  chk(
    await until(p, () => {
      const t = (document.querySelector('[data-gbody]') || {}).innerText || '';
      return (
        t.includes('Суть') &&
        t.includes('Полное название') &&
        !t.includes('Поделиться') &&
        !t.includes('Добавить в календарь')
      );
    }),
    'текст документа органа',
  );

  await p.locator('[data-act="menu"]').click();
  await p.locator('[data-gpage="d"]').click();
  const newsSteps = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(newsSteps.join('|') === TABS.d.join('|'), 'шаги новостей: ' + newsSteps.join('|'));
  await p.locator('[data-gstep="Фильтры"]').click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('Показать более ранние дни'),
    ),
    'нет строки про ранние дни',
  );

  const banned = await p.evaluate(() => {
    const t = document.querySelector('[data-guide]').innerText;
    return [
      'Мои интересы',
      'Где документ',
      'Они пересказаны простым языком',
      'Если в публикации чего-то нет',
      'К витрине обращаются с разным интересом',
    ].filter((s) => t.includes(s));
  });
  chk(banned.length === 0, 'вернулись снятые фразы: ' + banned.join('; '));
  chk(errs.length === 0, 'ошибки страницы: ' + errs.join(' | '));
  await p.close();
} finally {
  await browser.close();
  SITE.close();
}
assert.deepEqual(fails, [], 'Справка:\n  ' + fails.join('\n  '));
console.log('OK test_guide.browser: выбор страницы, пункты, без прокрутки сайта');
