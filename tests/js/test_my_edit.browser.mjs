// Мобильные «Мои интересы»: редактирование сохраняет набор на месте, отмена не меняет сохранённые метки.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw, browser;
for (const dir of [process.env.PW_NODE_PATH, ROOT, '/opt/node-tools/node_modules'].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [dir] }));
    browser = await pw.webkit.launch();
    break;
  } catch {}
}
if (!browser) {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit не запускается');
  console.log('SKIP test_my_edit.browser: нет WebKit');
  process.exit(0);
}
const site = await siteServer();
try {
  const context = await browser.newContext({ ...pw.devices['iPhone 13'], locale: 'ru-RU', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const initial = [
    { id: 'one', w: [], t: ['Суды и правосудие'], c: [], on: false },
    { id: 'two', w: [], t: [], c: ['Изменение порядка и процедур'], on: true },
  ];
  await page.addInitScript((sets) => localStorage.setItem('kz_my_v1', JSON.stringify({ t: 999, sets })), initial);
  const sets = () => page.evaluate(() => JSON.parse(localStorage.getItem('kz_my_v1')).sets);
  await page.goto(site.BASE + '/?my=1');
  const sheet = page.locator('[data-gdwin="my"]');
  await sheet.waitFor();
  await page.waitForFunction(() => {
    const header = document.querySelector('[data-gdbar]');
    const panel = document.querySelector('[data-gdwin="my"]');
    return header && panel && Math.abs(header.getBoundingClientRect().bottom - panel.getBoundingClientRect().top) < 2;
  });

  const edit = () => page.getByRole('button', { name: 'Изменить набор 1' }).tap();
  const tag = (name) => sheet.locator('[data-mygrp=t]').getByRole('button', { name });
  const save = sheet.getByRole('button', { name: 'Сохранить', exact: true });
  const original = /^Суды и правосудие/;
  const replacement = /^Образование/;
  const reset = sheet.locator('[data-myreset]');
  assert.equal(await reset.evaluate((e) => getComputedStyle(e).borderColor), 'rgb(50, 133, 223)');
  assert.match(await reset.evaluate((e) => getComputedStyle(e, '::before').backgroundImage), /%3Csvg/);

  await edit();
  await tag(original).tap();
  assert.ok(await save.isDisabled(), 'пустой набор не сохраняется');
  await tag(replacement).tap();
  await page.waitForTimeout(650);
  assert.deepEqual(await sets(), initial, 'черновик редактирования не сохраняется автоматически');
  await sheet.getByRole('button', { name: 'Отмена', exact: true }).tap();
  assert.deepEqual(await sets(), initial, 'отмена не меняет набор');

  await edit();
  await tag(original).tap();
  await tag(replacement).tap();
  await save.tap();
  const updated = await sets();
  assert.deepEqual(
    updated,
    [{ ...initial[0], t: updated[0].t }, initial[1]],
    'не изменились идентификатор, порядок, тумблер и второй набор',
  );
  assert.equal(updated[0].t.length, 1);
  assert.match(updated[0].t[0], replacement);
  await sheet.getByRole('button', { name: 'Закрыть', exact: true }).tap();
  await sheet.waitFor({ state: 'detached' });
  await page.locator('[data-myfab]').tap();
  await page.locator('[data-myedit]').tap();
  await sheet.waitFor();
  assert.match(await sheet.locator('[data-mysrow="1"]').innerText(), /Образование/);
} finally {
  site.close();
  await browser.close();
}
console.log('OK test_my_edit.browser: верхняя граница, кнопка сброса, отмена, обновление набора на месте');
