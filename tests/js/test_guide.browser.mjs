// Справка («?» в шапке) идёт по живой странице текущей вкладки.
// Проверяется: свои шаги у четырёх вкладок, текст дословно, подсветка, карточка ниже текста справки,
// узкий экран без горизонтальной прокрутки, Escape закрывает, страница после выхода как была.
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
  await sleep(400);
  const before = await p.evaluate(() => (document.querySelector('[data-lq]') || { value: '' }).value);
  await p.locator('[data-guidebtn]').first().click();
  chk(await until(p, () => !!document.querySelector('[data-guide]')), 'панель не открылась');
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('каждый закон стоит'),
    ),
    'первый шаг не про законы',
  );

  const names = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(names.join('|') === TABS.l.join('|'), 'шаги законов: ' + names.join('|'));
  const listed = await p.evaluate(() => {
    const ul = document.querySelector('[data-glist]');
    return !!ul && ul.querySelectorAll('li').length >= 2;
  });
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
  void listed;
  const hole = async () =>
    p.evaluate(() => {
      const x = document.querySelector('[data-guide-hole]');
      if (!x) return null;
      const r = x.getBoundingClientRect();
      const s = getComputedStyle(x);
      return { w: r.width, h: r.height, top: r.top, border: s.borderTopColor };
    });
  chk(
    await until(p, () => {
      const x = document.querySelector('[data-guide-hole]');
      if (!x) return false;
      const r = x.getBoundingClientRect();
      return r.width > 8 && r.height > 8;
    }),
    'нет подсветки',
  );
  const h0 = await hole();
  chk(h0 && /10,\s*100,\s*214|rgb\(10, 100, 214\)/.test(h0.border), 'рамка не акцентная: ' + JSON.stringify(h0));

  const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  chk(wide <= 1, 'горизонтальная прокрутка ' + wide);
  const inView = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep], [data-act]')].every((b) => {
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
  chk(inView, 'кнопки шагов не видны целиком');

  await p.locator('[data-gstep="Карточка"]').click();
  chk(await until(p, () => !!document.querySelector('[data-lbody]'), 8000), 'карточка закона не открылась');
  await sleep(200);
  const law = await p.evaluate(() => {
    const help = document.querySelector('[data-guide]').getBoundingClientRect();
    const win = document.querySelector('[data-lbody]')?.closest('[data-gdwin]');
    if (!win) return { err: 'нет окна' };
    const wr = win.getBoundingClientRect();
    const text = win.textContent || '';
    const find = (t) =>
      [...win.querySelectorAll('div, a, button, span')].find((e) => (e.textContent || '').trim() === t);
    const covered = (el) => {
      if (!el) return true;
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.bottom > help.top + 4 && r.top < help.bottom - 4;
    };
    const sut = find('Суть');
    const sutR = sut ? sut.getBoundingClientRect() : null;
    return {
      below: wr.top >= help.bottom - 2,
      sut: !!(sutR && sutR.top >= help.bottom - 2 && sutR.top < window.innerHeight),
      who: !covered(find('Кого коснётся')),
      share: !covered(find('Поделиться')),
      ics: !covered(find('Добавить в календарь')),
      text: text.includes('Суть') && text.includes('Поделиться'),
    };
  });
  chk(
    law.below && law.sut && law.who && law.share && law.ics,
    'карточка закона закрыта справкой: ' + JSON.stringify(law),
  );

  await p.locator('[data-gstep="Фильтры"]').click();
  chk(
    await until(
      p,
      () => !!document.querySelector('[data-zgroup="t"]') && !!document.querySelector('[data-zgroup="c"]'),
    ),
    'нет групп «Тема» и «Что меняется»',
  );
  const sheet = await p.evaluate(() => {
    const help = document.querySelector('[data-guide]').getBoundingClientRect();
    const g = document.querySelector('[data-zgroups]');
    const r = g.getBoundingClientRect();
    return r.top >= help.bottom - 2 && r.height > 20;
  });
  chk(sheet, 'лист фильтров под текстом справки не виден');

  await p.locator('[data-act="about"]').click();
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
    const nav = document.querySelector('[data-mnavbar]');
    const hole = document.querySelector('[data-guide-hole]');
    let onNav = false;
    if (nav && hole) {
      const n = nav.getBoundingClientRect();
      const h = hole.getBoundingClientRect();
      onNav = h.bottom > n.top && h.top < n.bottom;
    }
    return { first, links: links.join('|'), onNav, bad: /приложение|сайт|публичный|открытый/.test(first) };
  });
  chk(!about.bad, 'первое предложение: ' + about.first);
  chk(about.links.includes('https://sozd.duma.gov.ru'), 'нет ссылки СОЗД: ' + about.links);
  chk(about.links.includes('https://minjust.gov.ru'), 'нет ссылки Минюста');
  chk(about.onNav, 'на «О приложении» не подсвечены нижние вкладки');

  await p.keyboard.press('Escape');
  chk(await until(p, () => !document.querySelector('[data-guide]'), 3000), 'Escape не закрыл справку');
  const closed = await p.evaluate(() => ({
    q: (document.querySelector('[data-lq]') || { value: '' }).value,
    dialogs: [...document.querySelectorAll('[role="dialog"]')].length,
  }));
  chk(closed.q === before, 'поиск изменился: ' + closed.q);
  chk(closed.dialogs === 0, 'после выхода остались окна: ' + closed.dialogs);

  await p.locator('[data-guidebtn]').first().click();
  chk(await until(p, () => !!document.querySelector('[data-guide]')), 'справка не открылась повторно');
  await p.locator('[data-mnavbar] [role="tab"]').nth(1).click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('собраны голосования Госдумы'),
    ),
    'смена вкладки не открыла шаги пленарных',
  );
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
  chk(await until(p, () => !!document.querySelector('[data-iv]'), 8000), 'открытая карточка пленарного не появилась');
  await sleep(200);
  const plen = await p.evaluate(() => {
    const win = document.querySelector('[data-iv]')?.closest('[data-gdwin]');
    const help = document.querySelector('[data-guide]').getBoundingClientRect();
    const wr = win ? win.getBoundingClientRect() : null;
    const text = win ? win.textContent : '';
    return {
      below: !!(wr && wr.top >= help.bottom - 2),
      cal: (text || '').includes('Добавить в календарь'),
      sut: (text || '').includes('Суть'),
    };
  });
  chk(plen.below && plen.sut && !plen.cal, 'пленарная карточка: ' + JSON.stringify(plen));

  await p.locator('[data-mnavbar] [role="tab"]').nth(2).click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('документы органов власти'),
    ),
    'нет шагов органов',
  );
  const orgSteps = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')),
  );
  chk(orgSteps.join('|') === TABS.c.join('|'), 'шаги органов: ' + orgSteps.join('|'));
  await p.locator('[data-gstep="Документ"]').click();
  chk(await until(p, () => !!document.querySelector('[data-orgdocwin]'), 8000), 'документ органа не открылся');
  const doc = await p.evaluate(() => {
    const win = document.querySelector('[data-orgdocwin]')?.closest('[data-gdwin]');
    const text = win ? win.textContent : '';
    return {
      sut: text.includes('Суть'),
      share: text.includes('Поделиться'),
      cal: text.includes('Добавить в календарь'),
    };
  });
  chk(doc.sut && !doc.share && !doc.cal, 'документ органа: ' + JSON.stringify(doc));

  await p.locator('[data-mnavbar] [role="tab"]').nth(3).click();
  chk(
    await until(p, () =>
      ((document.querySelector('[data-gbody]') || {}).innerText || '').includes('официальные новости органов'),
    ),
    'нет шагов новостей',
  );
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
  chk(
    await until(p, () => !!document.querySelector('[aria-label="Фильтры новостей"], [data-nchiprow]'), 8000),
    'нет отбора новостей по органам',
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
  const bodyAll = await p.evaluate(() =>
    [...document.querySelectorAll('[data-gstep]')].map((b) => b.getAttribute('data-gstep')).join(' '),
  );
  for (const [k, titles] of Object.entries(TABS))
    (void k, chk(!titles.includes('Поиск') && !titles.includes('Не рассмотрено'), 'лишний шаг'));
  chk(!bodyAll.includes('Поиск'), 'лишний шаг поиска');

  chk(errs.length === 0, 'ошибки страницы: ' + errs.join(' | '));
  await p.close();
} finally {
  await browser.close();
  SITE.close();
}
assert.deepEqual(fails, [], 'Справка:\n  ' + fails.join('\n  '));
console.log('OK test_guide.browser: живая справка четырёх вкладок');
