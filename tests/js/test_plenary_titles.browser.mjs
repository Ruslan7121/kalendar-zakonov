import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let browser;
try {
  const { webkit } = req(
    req.resolve('playwright', {
      paths: [process.env.PW_NODE_PATH, ROOT, '/opt/node-tools/node_modules'].filter(Boolean),
    }),
  );
  browser = await webkit.launch();
} catch (error) {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw error;
  console.log('SKIP test_plenary_titles.browser: нет WebKit');
  process.exit(0);
}

const site = await siteServer();
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 844 }, timezoneId: 'Europe/Moscow' });
    await p.goto(site.BASE + '/?tab=i&d=17.12.2026');
    for (const [title, full] of [
      ['Предлагают усилить наказание за повторное вождение без прав', 'О внесении изменений'],
      ['Предлагали отменить госпошлину за регистрацию брака', 'О внесении изменений'],
      [
        'Предлагают разрешить увольнение сотрудников банков за грубое нарушение обязанностей',
        'Ответственности работника',
      ],
    ]) {
      const tile = p.locator('[data-itile]').filter({ hasText: title }).first();
      await tile.waitFor({ timeout: 15000 });
      assert(!(await tile.innerText()).includes(full), title);
      await tile.click();
      const head = p.locator('[data-pltitle]');
      await head.waitFor();
      assert.equal((await head.innerText()).trim(), title);
      await p.keyboard.press('Escape');
      if (await head.isVisible()) await p.goto(site.BASE + '/?tab=i&d=17.12.2026');
    }
    await p.close();
  }
  console.log('OK test_plenary_titles.browser: список и карточка, два размера экрана');
} finally {
  await browser.close();
  site.close();
}
