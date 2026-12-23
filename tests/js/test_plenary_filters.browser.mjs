// Проверяем мобильную панель фильтров и поиск по архиву «Пленарных заседаний».
// Экранную клавиатуру iPhone в headless WebKit имитируем событиями visualViewport.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let playwright;
for (const dir of [process.env.PW_NODE_PATH, ROOT, '/opt/node-tools/node_modules'].filter(Boolean)) {
  try {
    playwright = req(req.resolve('playwright', { paths: [dir] }));
    break;
  } catch {}
}
const skip = (why) => {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit: ' + why);
  console.log('SKIP test_plenary_filters.browser: ' + why);
  process.exit(0);
};
if (!playwright) skip('нет playwright');
let b;
try {
  b = await playwright.webkit.launch();
} catch (e) {
  skip('WebKit не запускается: ' + String(e.message).split('\n')[0]);
}
const site = await siteServer();
try {
  for (const [width, height] of [
    [320, 667],
    [390, 844],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      colorScheme: width === 320 ? 'light' : 'dark',
      timezoneId: 'Europe/Moscow',
    });
    const errors = [];
    p.on('pageerror', (e) => {
      if (!/access control checks/.test(e.message)) errors.push(e.message);
    });
    await p.addInitScript(() => {
      const original = window.visualViewport;
      const viewport = new EventTarget();
      let next = null;
      Object.defineProperties(viewport, {
        height: { get: () => next?.height ?? original.height },
        offsetTop: { get: () => next?.top ?? original.offsetTop },
        scale: { get: () => original.scale },
      });
      Object.defineProperty(window, 'visualViewport', { value: viewport });
      window.setTestKeyboard = (height, top) => {
        next = height === null ? null : { height, top };
        viewport.dispatchEvent(new Event('resize'));
        viewport.dispatchEvent(new Event('scroll'));
      };
    });
    // Stable large sitting: a short sitting can legitimately fit all tags without a more button.
    await p.goto(site.BASE + '/?tab=i&d=22.12.2026', { waitUntil: 'domcontentloaded' });
    const tiles = p.locator('[data-swipe] [data-itile]');
    await tiles.first().waitFor();
    const gutter = await tiles.first().evaluate((tile) => {
      const pane = tile.closest('[data-swscroll]');
      const rightmost = Math.max(
        ...[...pane.querySelectorAll('[data-itile]')].map((el) => el.getBoundingClientRect().right),
      );
      return {
        extra:
          parseFloat(getComputedStyle(pane).paddingInlineEnd) -
          parseFloat(getComputedStyle(pane).getPropertyValue('--law-gutter')),
        room: pane.getBoundingClientRect().right - rightmost,
      };
    });
    assert(gutter.extra >= 3 && gutter.extra <= 5 && gutter.room >= 12, JSON.stringify(gutter));
    const beforeFilters = await tiles.allTextContents();
    await p.locator('[data-ifopen]').click();
    const pane = p.locator('[data-ifpanel]');
    await pane.locator('[data-ifmore="0"]').waitFor({ timeout: 30000 });
    await pane.locator('[data-ifapply]:enabled').waitFor();
    const periodTotal = Number((await pane.locator('[data-ifapply]').innerText()).match(/\d+/)?.[0]);
    assert.equal(periodTotal, beforeFilters.length, 'filter counts should match the selected day');
    assert.deepEqual(await tiles.allTextContents(), beforeFilters, 'opening filters must preserve day tiles');
    const geom = () =>
      pane.evaluate((e) => ({
        y: e.getBoundingClientRect().top,
        bottom: e.getBoundingClientRect().bottom,
        header: +getComputedStyle(document.documentElement).getPropertyValue('--gd-top').replace('px', ''),
        scroll: window.scrollY,
        top: getComputedStyle(e).top,
        transform: getComputedStyle(e).transform,
        animation: getComputedStyle(e).animation,
        outer: e.outerHTML.slice(0, 450),
        visual: visualViewport.height,
        keyboard: document.documentElement.hasAttribute('data-filter-kb'),
        visualHeightStyle: document.documentElement.style.getPropertyValue('--gd-vh'),
        visualTopStyle: document.documentElement.style.getPropertyValue('--gd-vtop'),
      }));
    const before = await geom();
    assert(Math.abs(before.y - before.header) <= 1, JSON.stringify(before));
    const visibleButton = async (button) => {
      await button.scrollIntoViewIfNeeded();
      return button.evaluate((e) => {
        const r = e.getBoundingClientRect(),
          parent = e.closest('[data-ifbody]').getBoundingClientRect();
        return (
          r.height >= 34 &&
          r.top >= parent.top - 1 &&
          r.bottom <= parent.bottom + 1 &&
          e === document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        );
      });
    };
    for (const i of [0, 1, 2]) {
      const x = pane.locator('[data-ifmore="' + i + '"]');
      assert.equal(await x.count(), 1);
      assert(await visibleButton(x), 'cropped more button ' + i);
      const buttonLook = await x.evaluate((e) => {
        const chip = e.closest('[data-igroup]').querySelector('[data-chip]');
        const style = getComputedStyle(e),
          reference = getComputedStyle(chip);
        return [
          style.borderRadius === reference.borderRadius,
          style.paddingInline === reference.paddingInline,
          style.fontSize === reference.fontSize,
          style.whiteSpace,
          style.borderColor,
          style.backgroundColor,
          style.color,
        ];
      });
      assert.deepEqual(buttonLook, [
        true,
        true,
        true,
        'nowrap',
        'rgb(50, 133, 223)',
        width === 320 ? 'rgb(237, 245, 255)' : 'rgb(52, 63, 80)',
        width === 320 ? 'rgb(7, 91, 181)' : 'rgb(119, 186, 255)',
      ]);
      await x.click();
      assert.equal(await x.getAttribute('aria-expanded'), 'true');
      assert(await visibleButton(x), 'cropped collapse button ' + i);
      await x.click();
      assert.equal(await x.getAttribute('aria-expanded'), 'false');
    }
    for (const i of [0, 1, 2]) {
      const f = pane.locator('[data-iqtag' + i + ']');
      await f.tap();
      const keyboardHeight = height - 330;
      const pan = i === 0 ? 0 : 78;
      await p.evaluate(([h, t]) => window.setTestKeyboard(h, t), [keyboardHeight, pan]);
      await p.waitForFunction(() => document.documentElement.hasAttribute('data-filter-kb'));
      let focused = await geom();
      for (let n = 0; n < 15 && Math.abs(focused.y - pan - 8) > 1; n++) {
        await p.waitForTimeout(33);
        focused = await geom();
      }
      assert(Math.abs(focused.y - pan - 8) <= 1, JSON.stringify(focused));
      assert(Math.abs(focused.bottom - (keyboardHeight + pan - 8)) <= 1, JSON.stringify(focused));
      assert(focused.bottom - focused.y >= keyboardHeight - 18, JSON.stringify(focused));
      assert.equal(focused.scroll, before.scroll);
      await p.waitForFunction(
        (i) => {
          const e = document.querySelector('[data-iqtag' + i + ']');
          if (!e || document.activeElement !== e) return false;
          const r = e.getBoundingClientRect(),
            parent = e.closest('[data-ifbody]').getBoundingClientRect();
          return r.top >= parent.top - 1 && r.bottom <= parent.bottom + 1;
        },
        i,
        { timeout: 4500 },
      );
      await f.fill(i === 1 ? 'налог' : 'тест');
      assert.equal(await f.inputValue(), i === 1 ? 'налог' : 'тест');
      await f.press('Enter');
      // Enter is also sent before Safari finishes dismissing its keyboard.
      assert(Math.abs((await geom()).y - pan - 8) <= 1);
      await p.evaluate(() => window.setTestKeyboard(null, 0));
      await p.waitForFunction(() => !document.documentElement.hasAttribute('data-filter-kb'));
      // WebKit updates the viewport flag before its next rendered layout. Wait only for
      // the next few frames, retaining the original exact geometry checks (1px).
      let restored = await geom();
      for (
        let frame = 0;
        frame < 4 && (Math.abs(restored.y - before.y) > 1 || Math.abs(restored.bottom - before.bottom) > 1);
        frame++
      ) {
        await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
        restored = await geom();
      }
      assert(Math.abs(restored.y - before.y) <= 1, JSON.stringify({ before, restored }));
      assert(Math.abs(restored.bottom - before.bottom) <= 1, JSON.stringify({ before, restored }));
    }
    assert.deepEqual(await tiles.allTextContents(), beforeFilters, 'tag search must preserve day tiles');
    await pane.locator('[data-zclose]').click();
    await pane.waitFor({ state: 'detached' });
    await p.locator('[data-ifopen]').click();
    await pane.locator('[data-reset]').click();
    const tag = pane.locator('[data-igroup="0"] [data-zc]:enabled').first();
    const tagCount = Number(await tag.getAttribute('data-zc'));
    await tag.click();
    const apply = pane.locator('[data-ifapply]:enabled');
    await apply.waitFor();
    assert.equal(Number((await apply.innerText()).match(/\d+/)?.[0]), tagCount);
    await apply.click();
    await pane.waitFor({ state: 'detached' });
    const days = p.locator('[data-swipe] [data-ifday]');
    await days.first().waitFor();
    assert.equal(await tiles.count(), tagCount);
    assert.equal(await days.count(), 1);
    const day = await days.first().getAttribute('data-ifday');
    for (const unit of ['week', 'month', 'year', 'day']) {
      await p.locator('[data-immode="' + unit + '"]').click();
      await p.waitForFunction(
        (day) =>
          !!document.querySelector('[data-ifday="' + day + '"]') &&
          !document.querySelector('[data-itogi]').innerText.includes('Данные догружаются'),
        day,
      );
      const labels = await days.evaluateAll((nodes) => nodes.map((el) => el.dataset.ifday));
      assert.equal(await p.locator('[data-iarchive]').count(), 0);
      assert.equal(await days.locator('[data-itile]').count(), await tiles.count());
      const dates = labels.map((s) => s.split('.').reverse().join('-'));
      assert.deepEqual(dates, [...dates].sort().reverse());
      if (unit === 'day') assert.deepEqual(labels, [day]);
      if (unit === 'month') assert(labels.every((d) => d.slice(3) === day.slice(3)));
      if (unit === 'year') assert(labels.every((d) => d.slice(6) === day.slice(6)));
      if (unit === 'week') {
        const start = new Date(dates[0] + 'T00:00:00Z');
        start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
        assert(dates.every((d) => Date.parse(d) >= +start && Date.parse(d) < +start + 7 * 86400000));
      }
    }
    await p.locator('[data-ifopen]').click();
    await pane.locator('[data-reset]').click();
    await apply.click();
    await pane.waitFor({ state: 'detached' });
    assert.deepEqual(await tiles.allTextContents(), beforeFilters);
    const q = p.locator('[data-iq]');
    for (const query of ['33897-9', '№ 33897 ‑ 9', '33897–9', 'https://sozd.duma.gov.ru/bill/33897-9']) {
      await q.fill(query);
      await p.locator('[data-iarchive]').getByText('Найдено: 1', { exact: true }).waitFor();
      assert.equal(await tiles.count(), 1);
      await tiles.filter({ hasText: /антикризисн/i }).waitFor();
      await q.fill('33897-99');
      await p.locator('[data-iarchive]').getByText('Ничего не найдено', { exact: true }).waitFor();
    }
    await q.fill('налог');
    await q.press('Enter');
    const months = p.locator('[data-immonth]');
    await months.nth(1).waitFor({ timeout: 30000 });
    assert.equal(await months.nth(1).evaluate((e) => getComputedStyle(e).fontSize), '22px');
    assert.equal(await months.nth(1).evaluate((e) => getComputedStyle(e.querySelector('span')).fontSize), '15px');
    assert.equal(await months.nth(1).evaluate((e) => getComputedStyle(e).marginTop), '10px');
    assert.deepEqual(errors, []);
    console.log(
      width + '×' + height,
      'mobile WebKit: controls, all 3 search focus fields, simulated keyboard pan/open/close, archive typography pass',
    );
    await p.close();
  }
} finally {
  await b.close();
  site.close();
}
