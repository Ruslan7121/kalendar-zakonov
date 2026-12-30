// 22.11.2026: ключевые сценарии телефона в WebKit (движок Safari/Telegram на iPhone) через Playwright.
// Остальные браузерные тесты идут в Chrome (CDP) и не ловят поломки, которые бывают только на iPhone.
// Проверяется: загрузка без ошибок, нет горизонтальной прокрутки на четырех вкладках, поле поиска не теряет фокус на первой
// букве (в том числе в «Новостях»), нижняя панель скрыта при наборе и возвращается, поиск сбрасывается при смене вкладки,
// карточка по ссылке ?d=&v= открывается один раз, у кнопок звёздочки/«Наверх»/панели нет лишнего сдвига.
// Без Playwright/WebKit — SKIP (при GD_REQUIRE_WEBKIT=1 — падает; так в CI). Запуск: node tests/js/test_webkit.browser.mjs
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
  console.log('SKIP test_webkit.browser: ' + why);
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
const rep = [];
const chk = (c, m) => {
  if (!c) fails.push(m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const ctx = await browser.newContext({
    ...pw.devices['iPhone 13'],
    colorScheme: 'dark',
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
  });
  const openOnce = async (url, fixedDate) => {
    const p = await ctx.newPage();
    if (fixedDate) await p.clock.setFixedTime(new Date(fixedDate));
    const errs = [];
    let listening = false; // ошибки считаются только после повторной загрузки: при перезагрузке страница, которую закрывают, может выдавать лишнее
    p.on('pageerror', (e) => {
      if (listening && !/access control checks/.test(e.message)) errs.push(e.message);
    });
    /* локальный сервер отвечает 404 на live.json и отсутствующие месяцы — WebKit пишет это как «access control checks» */ p.__errs =
      errs;
    try {
      await p.goto(SITE.BASE + url, { waitUntil: 'load' });
      await p.evaluate(() => {
        try {
          localStorage.removeItem('kz_state_v1');
          localStorage.removeItem('kz_my_v1');
        } catch (e) {}
      });
      await p.reload({ waitUntil: 'load' });
    } catch (e) {
      await p.close().catch(() => {});
      throw e;
    }
    listening = true;
    return p;
  };
  // WebKit при нагрузке (весь набор тестов идет параллельно с другими браузерами) иногда сообщает о внутренней ошибке загрузки — пробуем заново
  const open = async (url, fixedDate) => {
    for (let k = 1; ; k++) {
      try {
        return await openOnce(url, fixedDate);
      } catch (e) {
        if (k >= 3 || !/internal error|Target (page|closed)|Timeout/.test(String(e.message))) throw e;
        await sleep(500);
      }
    }
  };
  const tab = (p, name) =>
    p.evaluate((n) => {
      const b = [...document.querySelectorAll('[role=tab]')]
        .reverse()
        .find((e) => e.textContent.replace(/\s+/g, '') === n.replace(/\s+/g, ''));
      if (!b) return false;
      b.click();
      return true;
    }, name);
  const until = async (p, fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await p.evaluate(fn)) return true;
      await sleep(100);
    }
    return false;
  };
  const focused = (p, sel) => p.evaluate((s) => document.activeElement === document.querySelector(s), sel);

  // Поиск по меткам не меняет сами фильтры, в том числе когда выбранная метка скрыта запросом.
  {
    const p = await open('/?tab=l');
    await p.locator('[data-zbar-open]:visible').first().click();
    const fields = p.locator('[data-tag-search] input');
    await fields.first().waitFor();
    chk((await fields.count()) === 3, 'Видны три поля поиска по меткам');
    const total = p.locator('[data-zapply]');
    const before = await total.innerText();
    await fields.first().fill('СЕМ');
    const family = p.locator('[data-zgroup=w] [data-zv="Семьи с детьми"]');
    await family.locator('mark').waitFor();
    chk(await focused(p, '[data-tag-search=w] input'), 'Фокус остался в поле поиска меток');
    chk((await total.innerText()) === before, 'При вводе запроса число законов не меняется');
    await family.click();
    await p.waitForSelector('[data-zgroup=w] [data-group-reset]');
    const selected = await total.innerText();
    await fields.first().fill('нет такой метки');
    await fields.nth(1).fill('жильё');
    await p.waitForSelector('[data-zgroup=t] mark');
    chk(
      (await p.locator('[data-zgroup=w] [role=status]').count()) === 1 && (await total.innerText()) === selected,
      'Независимый поиск по всем меткам с учётом е и ё',
    );
    await p.locator('[data-tag-search=w] button').click();
    await p.waitForSelector('[data-zgroup=w] [data-chip=on]');
    chk(
      (await fields.nth(1).inputValue()) === 'жильё' && (await total.innerText()) === selected,
      'Очистка сохраняет выбор и другие запросы',
    );
    await p.locator('[data-zreset]').click();
    chk(
      (await fields.nth(1).inputValue()) === '' && (await total.innerText()) === before,
      'Сброс очищает запросы и выбор',
    );
    chk(!p.__errs.length, 'Поиск меток без ошибок WebKit');
    await p.close();
  }

  // Fix the calendar date for this scenario: both future and past lists must be
  // long enough to scroll Today fully off-screen. Late in the month Today can
  // stay visible even at scrollTop=0, where the down arrow must not appear.
  // The active button must not paint a second tile over the animated selection.
  {
    const p = await open('/?tab=l', '2026-12-15T12:00:00+03:00');
    await p.waitForSelector('[data-lmonth]');
    await p.waitForSelector('[data-law-scroll] [data-ltoday]');
    const gutter = await p.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const feed = rect('[data-law-scroll]');
      const card = rect('[data-lo] .gd-row');
      const header = rect('[data-gdbar]');
      return {
        space: feed.right - card.right,
        alignment: Math.abs(card.right - header.right),
        right: innerWidth - feed.right,
      };
    });
    chk(
      gutter.space >= 10 && gutter.alignment < 2 && gutter.right >= 0,
      'Полоса прокрутки за пределами карточек: ' + JSON.stringify(gutter),
    );
    const centered = () => {
      const row = document.querySelector('[data-ltoday]').getBoundingClientRect();
      const top = document.querySelector('[data-lmonth]').getBoundingClientRect().bottom;
      const bottom = document.querySelector('[data-mnav]').getBoundingClientRect().top;
      const feed = document.querySelector('[data-law-scroll]').getBoundingClientRect();
      return (
        Math.abs(feed.bottom - bottom) < 2 &&
        Math.abs((row.top + row.bottom - top - bottom) / 2) < 2 &&
        window.scrollY === 0 &&
        !document.querySelector('[data-totop][data-direction]')
      );
    };
    chk(await until(p, centered), 'При открытии «Сегодня» должно быть по центру');
    await p.evaluate(() => {
      const feed = document.querySelector('[data-law-scroll]');
      feed.scrollTop = feed.scrollHeight;
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      feed.scrollTop = feed.scrollHeight;
    });
    chk(await until(p, centered), 'При восстановлении вкладки «Сегодня» должно быть по центру');
    await p.evaluate(() => {
      const feed = document.querySelector('[data-law-scroll]');
      feed.scrollTop = 0;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    chk(await until(p, centered), 'При возврате из фона «Сегодня» должно быть по центру');
    for (const direction of ['down', 'up']) {
      await p.evaluate((dir) => {
        const feed = document.querySelector('[data-law-scroll]');
        // A user scroll stops the restore anchor. WebKit can otherwise keep
        // aligning Today while the programmatic scroll is still settling.
        feed.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        feed.scrollTop = dir === 'down' ? 0 : feed.scrollHeight;
      }, direction);
      const arrow = p.locator('[data-totop][data-direction="' + direction + '"]');
      await arrow.waitFor({ state: 'visible', timeout: 8000 });
      await arrow.tap({ timeout: 4000 });
      chk(await until(p, centered, 4000), 'Возврат к центру по стрелке ' + direction);
    }
    // Manual scrolling can stop anywhere in the visible feed, far from its centre.
    for (const fraction of [0.85, 0.2]) {
      await p.evaluate((part) => {
        const feed = document.querySelector('[data-law-scroll]');
        const top = document.querySelector('[data-lmonth]').getBoundingClientRect().bottom;
        const bottom = document.querySelector('[data-mnav]').getBoundingClientRect().top;
        const row = document.querySelector('[data-ltoday]').getBoundingClientRect();
        feed.scrollTop += (row.top + row.bottom) / 2 - top - part * (bottom - top);
      }, fraction);
      chk(
        await until(p, () => {
          const row = document.querySelector('[data-ltoday]').getBoundingClientRect();
          const top = document.querySelector('[data-lmonth]').getBoundingClientRect().bottom;
          const bottom = document.querySelector('[data-mnav]').getBoundingClientRect().top;
          const button = document.querySelector('[data-totop]');
          return (
            row.top >= top &&
            row.bottom <= bottom &&
            Math.abs(row.top + row.bottom - top - bottom) > 20 &&
            !button.dataset.direction &&
            button.tabIndex === -1 &&
            getComputedStyle(button).visibility === 'hidden'
          );
        }),
        'Стрелка скрыта, пока «Сегодня» видно в ленте',
      );
    }
    const styles = await p.evaluate(() => {
      const css = (selector, pseudo) => getComputedStyle(document.querySelector(selector), pseudo);
      const tab = '[data-mnav] [aria-selected=true]';
      return {
        month: css('[data-lmonth]').backgroundColor,
        page: getComputedStyle(document.body).backgroundColor,
        tab: css(tab).backgroundColor,
        shadows: [
          css(tab).boxShadow,
          css('[data-mnav] [data-slide]', '::before').boxShadow,
          css('[data-myfab]').boxShadow,
          css('[data-totop]>span').boxShadow,
          css('[data-calfab]').boxShadow,
        ],
      };
    });
    chk(styles.month === styles.page, 'Фон месяца отличается от фона страницы');
    chk(styles.tab === 'rgba(0, 0, 0, 0)' || styles.tab === 'transparent', 'Двойная подложка вкладки');
    chk(
      styles.shadows.every((x) => x === 'none'),
      'Тени нижних кнопок в тёмной теме',
    );
    for (const key of ['i', 'l', 'c', 'i', 'd', 'l']) {
      let result = false;
      // На загруженном раннере первый кадр перехода иногда не успевает. Повтор не меняет листание.
      for (let attempt = 0; attempt < 3 && !result; attempt++) {
        result = await p.evaluate(
          (k) =>
            new Promise((resolve) => {
              const start = performance.now();
              const list = k === 'l' || k === 'i';
              const star = document.querySelector('[data-myfab]');
              let height,
                incoming,
                stable = true,
                frames = 0;
              function sample() {
                const next = document.querySelector('[data-swpeek]');
                const active = document.querySelector('[data-swipe]');
                if (next) {
                  if (incoming && incoming !== next) stable = false;
                  incoming = next;
                  height = next.offsetHeight;
                }
                if (list && star && window.scrollY !== 0) stable = false;
                if (list && star && document.querySelector('[data-myfab]') !== star) stable = false;
                if (list && incoming && !next && Math.abs(active.offsetHeight - height) > 1) stable = false;
                const pane = next || active;
                if (!pane || !pane.childElementCount || getComputedStyle(pane).opacity !== '1') stable = false;
                if (incoming) {
                  const layer = incoming.closest('[data-swlayer]') || incoming;
                  if (getComputedStyle(layer).willChange !== 'transform') stable = false;
                  if (layer !== incoming && getComputedStyle(incoming).transform !== 'none') stable = false;
                }
                if (incoming && !next && ++frames >= 4) return resolve(stable && incoming === active);
                if (performance.now() - start > 4000) return resolve(false);
                requestAnimationFrame(sample);
              }
              document
                .querySelector('[data-mnavic="' + k + '"]')
                .closest('button')
                .click();
              const prepared = document.querySelector('[data-swpeek]');
              if (!prepared || prepared.closest('[data-tab]')?.dataset.tab !== k) stable = false;
              requestAnimationFrame(() => {
                if (document.querySelector('[data-swpeek]') !== prepared) stable = false;
                sample();
              });
            }),
          key,
        );
      }
      chk(result, 'При переходе меняется слой или содержимое вкладки ' + key);
    }
    await p.close();
    rep.push('6 переходов без пересоздания страницы и скачка высоты списков, фон месяца и тени');
  }

  // 1–2. загрузка и горизонтальная прокрутка на всех вкладках
  for (const [t, sel] of [
    ['l', '[data-lq]'],
    ['i', '[data-iq]'],
    ['c', '[data-cq]'],
    ['d', '[data-nq]'],
  ]) {
    const p = await open('/?tab=' + t);
    await p.waitForSelector(sel, { timeout: 15000 });
    await sleep(600);
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    chk(w[0] <= w[1] + 1, `вкладка ${t}: горизонтальная прокрутка (${w[0]} > ${w[1]})`);
    chk(p.__errs.length === 0, `вкладка ${t}: ошибки страницы: ${p.__errs.slice(0, 2).join(' | ')}`);
    const arrows = await p.evaluate(() => {
      const icons = [...document.querySelectorAll('[data-date-arrow]')].filter((el) => el.getClientRects().length);
      return (
        icons.length >= 2 &&
        icons.every((icon) => {
          const box = icon.parentElement.getBoundingClientRect();
          const mark = icon.querySelector('g').getBoundingClientRect();
          return (
            Math.abs(mark.left + mark.right - box.left - box.right) < 1 &&
            Math.abs(mark.top + mark.bottom - box.top - box.bottom) < 1 &&
            (icon.dataset.dateArrow !== 'jump' || getComputedStyle(icon).stroke === 'rgb(50, 133, 223)')
          );
        })
      );
    });
    chk(arrows, `вкладка ${t}: центрирование стрелок и цвет двойной стрелки`);
    // 3. фокус не теряется на первой букве; нижняя панель скрыта при наборе и возвращается
    await p.tap(sel);
    await p.keyboard.type('б', { delay: 40 });
    await sleep(500);
    chk(await focused(p, sel), `вкладка ${t}: поле поиска потеряло фокус после первой буквы`);
    chk(
      await p.evaluate(
        () =>
          document.documentElement.hasAttribute('data-kb') &&
          getComputedStyle(document.querySelector('[data-mnavbar]')).visibility === 'visible' &&
          document.documentElement.style.getPropertyValue('--gd-kbo') === '0px',
      ),
      `вкладка ${t}: при наборе (без изменения высоты окна) нижняя панель пропала или сдвинута`,
    );
    await p.evaluate(() => document.activeElement.blur());
    chk(
      await until(
        p,
        () =>
          !document.documentElement.hasAttribute('data-kb') &&
          getComputedStyle(document.querySelector('[data-mnavbar]')).visibility === 'visible',
        3000,
      ),
      `вкладка ${t}: после поиска нижняя панель не на месте за 3 с`,
    );
    if (t === 'c') {
      // Deterministically reproduce a lost focusout: the input is no longer
      // focused, but the viewport controller must recover on its own.
      await p.tap(sel);
      chk(await focused(p, sel), 'госорганы: повторный фокус поиска');
      await p.evaluate(() => {
        window.addEventListener('focusout', (e) => e.stopImmediatePropagation(), { capture: true, once: true });
        document.activeElement.blur();
      });
      chk(
        await until(
          p,
          () =>
            document.activeElement?.tagName !== 'INPUT' &&
            !document.documentElement.hasAttribute('data-kb') &&
            !document.documentElement.hasAttribute('data-kbf'),
          3000,
        ),
        'госорганы: пропущенный focusout оставил нижнюю панель скрытой',
      );
    }
    await p.close();
  }
  rep.push('4 вкладки: нет горизонтальной прокрутки и ошибок, фокус и нижняя панель при наборе');

  // 4. поиск сбрасывается при смене вкладки; панель на своем месте (прижата к низу видимой области)
  {
    const p = await open('/?tab=i');
    await p.waitForSelector('[data-iq]', { timeout: 15000 });
    await sleep(500);
    await p.fill('[data-iq]', 'Республикой Беларусь');
    await sleep(1500);
    chk(
      await p.evaluate(() => document.body.innerText.includes('Счета Минюста Белоруссии')),
      'поиск «Пленарных» не нашел законопроект другого дня',
    );
    await p.evaluate(() => document.activeElement.blur());
    await sleep(900);
    chk(await tab(p, 'Новости'), 'нет вкладки «Новости»');
    await p.waitForSelector('[data-nq]', { timeout: 8000 });
    await sleep(400);
    chk(await p.$eval('[data-nq]', (e) => e.value === ''), 'поиск «Новостей» не пустой после смены вкладки');
    chk(await tab(p, 'Пленарные заседания'), 'нет вкладки «Пленарные»');
    await p.waitForSelector('[data-iq]', { timeout: 8000 });
    await sleep(400);
    chk(await p.$eval('[data-iq]', (e) => e.value === ''), 'поиск «Пленарных» не сбросился');
    const g = await p.evaluate(() => {
      const b = document.querySelector('[data-mnavbar]').getBoundingClientRect();
      const v = window.visualViewport;
      return [Math.round(b.bottom), Math.round(v.height + v.offsetTop)];
    });
    chk(Math.abs(g[0] - g[1]) <= 2, `нижняя панель не у нижнего края видимой области (${g[0]} против ${g[1]})`);
    await p.close();
    rep.push('поиск по всем дням и сброс при смене вкладки, панель у нижнего края');
  }

  // 5. карточка по ссылке открывается один раз
  {
    const p = await open('/?d=17.11.2026&v=136467');
    await p.waitForSelector('[data-gdwin], [data-vid]', { timeout: 15000 });
    await sleep(1200);
    const had = await p.evaluate(() => !!document.querySelector('[data-gdwin]'));
    chk(had, 'карточка по ссылке ?d=&v= не открылась');
    await p.keyboard.press('Escape');
    await sleep(600);
    chk(await tab(p, 'Работа госорганов'), 'нет вкладки «Работа госорганов»');
    await sleep(900);
    chk(await tab(p, 'Пленарные заседания'), 'нет вкладки «Пленарные»');
    await sleep(1200);
    chk(await p.evaluate(() => !document.querySelector('[data-gdwin]')), 'карточка из ссылки открылась повторно');
    await p.close();
    rep.push('карточка из ссылки открывается один раз');
  }

  // 6. звёздочка и «Наверх» не заходят на нижнюю панель
  {
    const p = await open('/?tab=i');
    await p.waitForSelector('[data-myfab]', { timeout: 15000 });
    await sleep(800);
    const r = await p.evaluate(() => {
      const f = document.querySelector('[data-myfab]').getBoundingClientRect(),
        n = document.querySelector('[data-mnavbar]').getBoundingClientRect();
      return [Math.round(f.bottom), Math.round(n.top)];
    });
    chk(r[0] <= r[1], `звёздочка заходит на нижнюю панель (${r[0]} > ${r[1]})`);
    await p.close();
    rep.push('звёздочка над панелью');
  }

  // 7. имитация экранной клавиатуры: окно становится ниже, пока поле в фокусе; панель и «Наверх» скрыты, поле видно; потом все возвращается
  {
    const p = await open('/?tab=i');
    await p.waitForSelector('[data-iq]', { timeout: 15000 });
    await sleep(600);
    const full = p.viewportSize();
    await p.tap('[data-iq]');
    // в момент фокуса (до подъема клавиатуры) кнопки внизу прозрачны, чтобы не мигать над клавиатурой
    chk(
      await p.evaluate(
        () =>
          document.documentElement.hasAttribute('data-kbf') &&
          getComputedStyle(document.querySelector('[data-mnavbar]')).opacity === '0',
      ),
      'при фокусе нижняя панель не стала прозрачной (мигание при подъеме клавиатуры)',
    );
    const kbH = Math.round(full.height * 0.45);
    await p.setViewportSize({ width: full.width, height: full.height - kbH }); // как будто поднялась клавиатура
    // В WebKit изменение viewport и событие resize приходят раздельно.
    // Дожидаемся обработки события, затем проверяем точное положение панели.
    await until(p, () => parseInt(document.documentElement.style.getPropertyValue('--gd-kbo')) > 0);
    const under = () =>
      p.evaluate(() => {
        const b = document.querySelector('[data-mnavbar]').getBoundingClientRect();
        return {
          top: Math.round(b.top),
          ih: window.innerHeight,
          kbo: parseInt(document.documentElement.style.getPropertyValue('--gd-kbo')) || 0,
        };
      });
    let u = await under();
    chk(
      u.kbo >= kbH - 4 && u.top >= u.ih,
      `с клавиатурой: панель должна быть под клавиатурой (сдвиг ${u.kbo}, верх ${u.top}, окно ${u.ih})`,
    );
    chk(
      await p.evaluate(() => {
        const r = document.querySelector('[data-iq]').getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight;
      }),
      'с клавиатурой: поле поиска вышло за видимую область',
    );
    // «Готово/Найти»: Enter в поле снимает фокус, окно еще низкое (клавиатура уезжает) — панель по-прежнему под клавиатурой, а не появляется позже
    await p.keyboard.press('Enter');
    await sleep(150);
    chk(
      await p.evaluate(() => getComputedStyle(document.querySelector('[data-mnavbar]')).opacity === '1'),
      'после снятия фокуса панель осталась прозрачной (должна быть видна под уходящей клавиатурой)',
    );
    u = await under();
    chk(u.top >= u.ih, `клавиатура уходит: панель не под ней (верх ${u.top}, окно ${u.ih})`);
    // окно вернулось: панель сразу на своем месте (у нижнего края), без задержки
    await p.setViewportSize(full);
    await sleep(120);
    const g = await p.evaluate(() => {
      const b = document.querySelector('[data-mnavbar]').getBoundingClientRect();
      return [Math.round(b.bottom), window.innerHeight, !document.documentElement.hasAttribute('data-kb')];
    });
    chk(
      Math.abs(g[0] - g[1]) <= 2 && g[2],
      `после клавиатуры панель не сразу у нижнего края (${g[0]} против ${g[1]}, data-kb снят: ${g[2]})`,
    );
    await p.close();
    rep.push('имитация клавиатуры: панель под ней, при закрытии уже на месте');
  }

  // 7б. клавиатура закрылась прокруткой (не кнопкой «Готово»): пока окно не вернулось, кнопки внизу прозрачны (иначе на секунду мелькают по центру экрана)
  {
    const p = await open('/?tab=i');
    await p.waitForSelector('[data-iq]', { timeout: 15000 });
    await sleep(600);
    const full = p.viewportSize();
    await p.tap('[data-iq]');
    await p.setViewportSize({ width: full.width, height: Math.round(full.height * 0.55) });
    await sleep(400);
    await p.evaluate(() => document.activeElement.blur()); // как при прокрутке: без Enter
    let seen = false;
    for (let k = 0; k < 8; k++) {
      await sleep(50);
      if (await p.evaluate(() => getComputedStyle(document.querySelector('[data-mnavbar]')).opacity !== '0'))
        seen = true;
    }
    chk(!seen, 'клавиатура закрыта прокруткой: панель мелькнула, пока окно еще низкое');
    await p.setViewportSize(full);
    chk(
      await until(
        p,
        () =>
          getComputedStyle(document.querySelector('[data-mnavbar]')).opacity === '1' &&
          !document.documentElement.hasAttribute('data-kbf'),
        2500,
      ),
      'после прокрутки панель не вернулась, когда окно стало прежним',
    );
    await p.close();
    rep.push('закрытие прокруткой: без мелькания, возврат после восстановления окна');
  }

  // 7в. Telegram: окно после клавиатуры осталось низким (так бывает на iPhone до следующего касания) — кнопки внизу
  // видны и сдвинуты к нижнему краю экрана, а не висят посреди экрана; когда окно вернулось — на месте без сдвига
  {
    const tctx = await browser.newContext({
      ...pw.devices['iPhone 13'],
      colorScheme: 'dark',
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
    });
    await tctx.addInitScript(() => {
      const noop = () => {};
      const deep = (o) =>
        new Proxy(o, {
          get: (t, k) =>
            k in t
              ? t[k]
              : k === 'then'
                ? undefined
                : (...a) => (a.length === 1 && typeof a[0] === 'function' ? undefined : noop),
        });
      window.Telegram = {
        WebApp: deep({
          platform: 'ios',
          version: '7.0',
          initData: '',
          initDataUnsafe: {},
          themeParams: {},
          colorScheme: 'dark',
          isVersionAtLeast: () => false,
          BackButton: deep({ show: noop, hide: noop, onClick: noop, offClick: noop }),
          onEvent: (name, callback) => window.addEventListener(name, callback),
          offEvent: (name, callback) => window.removeEventListener(name, callback),
        }),
      };
    });
    const launch = await tctx.newPage();
    // The pixel check needs published cards both before and after Today.
    // Use the same mid-month fixture as the scroll/anchor scenario above.
    await launch.clock.setFixedTime(new Date('2026-12-15T12:00:00+03:00'));
    await launch.setViewportSize({ width: 320, height: 440 });
    await launch.goto(SITE.BASE + '/', { waitUntil: 'load' });
    await launch.waitForSelector('[data-law-scroll] [data-ltoday]');
    const aligned = () => {
      const rect = (key) => document.querySelector('[data-' + key + ']').getBoundingClientRect();
      const row = rect('ltoday');
      return (
        Math.abs(row.top + row.bottom - rect('lmonth').bottom - rect('mnav').top) < 4 &&
        !document.querySelector('[data-totop][data-direction]')
      );
    };
    // Check painted pixels away from the sticky header, date column and floating controls.
    const checkCards = async () => {
      const clip = await launch.evaluate(() => {
        const y = Math.ceil(document.querySelector('[data-lmonth]').getBoundingClientRect().bottom);
        const end = document.querySelector('[data-mnav]').getBoundingClientRect().top;
        return { x: 80, y, width: innerWidth - 160, height: Math.floor(end - y) };
      });
      const png = await launch.screenshot({ clip, scale: 'css' });
      const painted = await launch.evaluate(
        async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return [0, 0.6].every((start) => {
            const data = ctx.getImageData(0, img.height * start, img.width, img.height * 0.4).data;
            let bright = 0;
            for (let i = 0; i < data.length; i += 4)
              if (data[i] > 165 && data[i + 1] > 165 && data[i + 2] > 165) bright++;
            return bright > 40;
          });
        },
        'data:image/png;base64,' + png.toString('base64'),
      );
      chk(painted, 'Telegram: на снимке должны быть видны заголовки карточек выше и ниже отметки');
    };
    chk(await until(launch, aligned), 'Telegram: старт в маленьком окне');
    await checkCards();
    await launch.setViewportSize({ width: 402, height: 774 });
    chk(await until(launch, aligned), 'Telegram: центр после разворачивания');
    await checkCards();
    await launch.evaluate(() => {
      window.dispatchEvent(new Event('pointerdown'));
      document.querySelector('[data-law-scroll]').scrollTop = 0;
      window.dispatchEvent(new Event('viewportChanged'));
    });
    await launch.setViewportSize({ width: 402, height: 740 });
    await sleep(250);
    chk(
      await launch.evaluate(() => document.querySelector('[data-law-scroll]').scrollTop === 0),
      'Telegram: сохранять ручную прокрутку',
    );
    await launch.evaluate(() => {
      window.dispatchEvent(new Event('activated'));
      document.querySelector('[data-law-scroll]').scrollTop += 800;
    });
    chk(await until(launch, aligned), 'Telegram: центр при повторном открытии');
    await checkCards();
    await launch.close();
    const p = await tctx.newPage();
    await p.goto(SITE.BASE + '/?tab=i', { waitUntil: 'load' });
    await p.waitForSelector('[data-iq]', { timeout: 15000 });
    await sleep(800);
    const full = p.viewportSize();
    await p.tap('[data-iq]');
    const kbH = Math.round(full.height * 0.45);
    await p.setViewportSize({ width: full.width, height: full.height - kbH });
    await sleep(400);
    await p.evaluate(() => document.activeElement.blur()); // закрыли прокруткой
    await sleep(2300); // окно так и не вернулось
    const st = await p.evaluate(() => {
      const b = document.querySelector('[data-mnavbar]').getBoundingClientRect();
      return {
        op: getComputedStyle(document.querySelector('[data-mnavbar]')).opacity,
        top: Math.round(b.top),
        ih: window.innerHeight,
        kbo: parseInt(document.documentElement.style.getPropertyValue('--gd-kbo')) || 0,
      };
    });
    chk(st.op === '1', 'Telegram, окно осталось низким: панель должна быть видна');
    chk(
      st.kbo >= kbH - 4 && st.top >= st.ih,
      `Telegram, окно осталось низким: панель не сдвинута к нижнему краю экрана (${JSON.stringify(st)})`,
    );
    await p.setViewportSize(full);
    chk(
      await until(p, () => parseInt(document.documentElement.style.getPropertyValue('--gd-kbo')) === 0, 2000),
      'Telegram: когда окно вернулось, сдвиг панели не снялся',
    );
    await p.close();
    await tctx.close();
    rep.push('Telegram, окно осталось низким: панель у нижнего края экрана');
  }

  // Light theme is tested independently, with clean browser storage.
  {
    const light = await browser.newContext({
      ...pw.devices['iPhone 13'],
      colorScheme: 'light',
      locale: 'ru-RU',
      timezoneId: 'Europe/Moscow',
    });
    try {
      const page = await light.newPage();
      const errors = [];
      page.on('pageerror', (e) => {
        if (!/access control checks/.test(e.message)) errors.push(e.message);
      });
      for (const [key, selector] of [
        ['l', '[data-lq]'],
        ['i', '[data-iq]'],
        ['c', '[data-cq]'],
        ['d', '[data-nq]'],
      ]) {
        await page.goto(SITE.BASE + '/?tab=' + key, { waitUntil: 'load' });
        await page.waitForSelector(selector, { timeout: 15000 });
        chk(
          (await page.locator('[data-theme-switch]').first().getAttribute('aria-label')) === 'Темная тема',
          'Светлая тема не применена: ' + key,
        );
        chk(
          await page.evaluate(
            () =>
              matchMedia('(prefers-color-scheme: light)').matches &&
              document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          'Светлая тема, вкладка ' + key + ': горизонтальная прокрутка или неверная системная тема',
        );
        chk(
          (await page.locator('[data-recovery],[data-gd-load=err]').count()) === 0,
          'Светлая тема: ошибка загрузки ' + key,
        );
      }
      chk(errors.length === 0, 'Светлая тема: ' + errors.slice(0, 2).join(' | '));
      rep.push('светлая тема: 4 вкладки без ошибок и горизонтального скролла');
    } finally {
      await light.close();
    }
  }

  // 8. стек слоев: Escape закрывает только верхний слой (документ → лента органа → карта)
  {
    const p = await open('/?tab=c');
    await p.waitForSelector('[data-omtile]', { timeout: 15000 });
    await sleep(500);
    await p.evaluate(() => document.querySelector('[data-omtile]').click());
    await p.waitForSelector('[data-orgmap="feed"]', { timeout: 8000 });
    await p.waitForSelector('[data-omdoc]', { timeout: 8000 });
    await p.evaluate(() => document.querySelector('[data-omdoc]').click());
    await p.waitForSelector('[data-gdwin]', { timeout: 8000 });
    await sleep(400);
    await p.keyboard.press('Escape');
    chk(await until(p, () => !document.querySelector('[data-gdwin]'), 2500), 'Escape не закрыл окно документа');
    chk(
      await p.evaluate(() => !!document.querySelector('[data-orgmap="feed"]')),
      'Escape закрыл ленту органа вместе с окном документа',
    );
    await p.keyboard.press('Escape');
    chk(
      await until(p, () => !document.querySelector('[data-orgmap="feed"]'), 2500),
      'второй Escape не вернул из ленты органа на карту',
    );
    // Telegram sends Escape as a document event. Exercise the handoff at the exact
    // commit where the document disappears, before a passive effect could restore the feed.
    await p.waitForSelector('[data-omtile]', { timeout: 8000 });
    await p.evaluate(() => document.querySelector('[data-omtile]').click());
    await p.waitForSelector('[data-orgmap="feed"]', { timeout: 8000 });
    await p.waitForSelector('[data-omdoc]', { timeout: 8000 });
    await p.evaluate(() => document.querySelector('[data-omdoc]').click());
    await p.waitForSelector('[data-gdwin]', { timeout: 8000 });
    await sleep(400);
    await p.evaluate(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector('[data-gdwin]')) return;
        observer.disconnect();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await p.keyboard.press('Escape');
    chk(
      await until(p, () => !!document.querySelector('[data-orgmap="map"]'), 2500),
      'Escape сразу после удаления окна документа не вернул на карту',
    );
    await p.close();
    rep.push('Escape закрывает слои по одному, включая быстрый возврат');
  }
} finally {
  await browser.close();
  SITE.close();
}
assert.deepEqual(fails, [], 'WebKit:\n  ' + fails.join('\n  '));
console.log('OK test_webkit.browser: ' + rep.join('; '));
