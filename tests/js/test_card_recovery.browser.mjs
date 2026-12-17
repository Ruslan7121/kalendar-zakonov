// Faults are inserted in a temporary test bundle only. Verify the real card
// boundaries, not just that a stand-alone ErrorBoundary can catch an error.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { ROOT } from './load_canvas.mjs';
import { siteServer } from './site_server.mjs';

const req = createRequire(import.meta.url);
let pw;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [p] }));
    break;
  } catch {}
}
if (!pw) {
  if (process.env.GD_REQUIRE_BROWSER === '1' || process.env.GD_REQUIRE_WEBKIT === '1')
    throw Error('Playwright required');
  console.log('SKIP card recovery (Playwright unavailable)');
  process.exit(0);
}
const inject = (source, signature, statement) => {
  assert.equal(source.split(signature).length, 2, 'test fault must target one function');
  return source.replace(signature, signature + '\n' + statement);
};
const site = await siteServer();
try {
  await build({
    entryPoints: [path.join(ROOT, 'web/main.tsx')],
    bundle: true,
    minify: true,
    charset: 'utf8',
    format: 'iife',
    jsx: 'automatic',
    alias: { 'grok/canvas': path.join(ROOT, 'web/grok-canvas.tsx') },
    define: { 'process.env.NODE_ENV': '"production"' },
    outfile: path.join(site.dir, 'app.js'),
    plugins: [
      {
        name: 'inject-card-faults',
        setup(builder) {
          builder.onLoad({ filter: /web\/gen\/app\.tsx$/ }, ({ path: file }) => {
            let source = fs.readFileSync(file, 'utf8');
            source = inject(
              source,
              'function OrgItemBody({ x, m, noOrg }: OrgItemProps) {',
              'if ((window as any).__testFault === "org" && ((window as any).__testFirstOrg ??= x.u) === x.u) throw Error("test card fault: org");',
            );
            source = inject(
              source,
              'function OrgDocWinBody({ x, m, onClose }: OrgDocWinProps) {',
              'if ((window as any).__testFault === "doc") throw Error("test card fault: doc");',
            );
            source = inject(
              source,
              'function VotePanelBody({ v, m, day, inl, pilotTitle }: VotePanelProps) {',
              'if ((window as any).__testFault === "vote") throw Error("test card fault: vote");',
            );
            return { contents: source, loader: 'tsx', resolveDir: path.dirname(file) };
          });
          builder.onLoad({ filter: /src\/ui\/plenary-cards\.tsx$/ }, ({ path: file }) => {
            const source = inject(
              fs.readFileSync(file, 'utf8'),
              'function BillTileBody({ rc, za, ty, name, meta, nr, onClick, title, attr, star }: BillTileProps) {',
              'if ((window as any).__testFault === "bill" && attr?.["data-itile"] && ((window as any).__testFirstBill ??= title) === title) throw Error("test card fault: bill");',
            );
            return { contents: source, loader: 'tsx', resolveDir: path.dirname(file) };
          });
        },
      },
    ],
    logLevel: 'error',
  });
  for (const [name, type, options, required, colorScheme] of [
    [
      'Chrome',
      pw.chromium,
      { executablePath: process.env.CHROME, args: ['--no-sandbox'] },
      process.env.GD_REQUIRE_BROWSER,
      'light',
    ],
    ['WebKit', pw.webkit, {}, process.env.GD_REQUIRE_WEBKIT, 'dark'],
  ]) {
    let b;
    try {
      if (name === 'Chrome' && !process.env.CHROME) throw Error('CHROME unavailable');
      b = await type.launch(options);
    } catch (e) {
      if (required === '1') throw e;
      console.log('SKIP card recovery ' + name);
      continue;
    }
    try {
      const open = async (url, fault) => {
        const p = await b.newPage({
          ...pw.devices['iPhone 13'],
          locale: 'ru-RU',
          timezoneId: 'Europe/Moscow',
          colorScheme,
          reducedMotion: 'reduce',
        });
        const unexpected = [];
        p.on('pageerror', (e) => {
          if (!/test card fault:|access control checks/.test(e.message)) unexpected.push(e.message);
        });
        p.__unexpected = unexpected;
        await p.addInitScript((value) => {
          window.__testFault = value;
        }, fault);
        await p.goto(site.BASE + url);
        return p;
      };
      const finish = async (p) => {
        assert.deepEqual(p.__unexpected, []);
        assert.equal(await p.locator('[data-swipe]').count(), 1);
        await p.close();
      };
      const retry = async (p, recovery) => {
        await p.evaluate(() => {
          window.__testFault = '';
        });
        await recovery.getByRole('button', { name: 'Повторить' }).click();
        await recovery.waitFor({ state: 'detached' });
      };
      {
        const p = await open('/?tab=c&q=б', 'org');
        const recovery = p.locator('[data-cpane="days"] [data-recovery]').first();
        await recovery.waitFor();
        await p.waitForSelector('[data-cpane="days"] [data-orgitem]');
        assert.ok((await p.locator('[data-orgitem]').count()) > 0, 'sibling documents remain');
        await retry(p, recovery);
        await finish(p);
      }
      {
        const p = await open('/?tab=i', 'bill');
        const recovery = p.locator('[data-tab="i"] [data-recovery]').first();
        await recovery.waitFor();
        assert.ok((await p.locator('[data-tab="i"] [data-itile]').count()) > 0, 'sibling bills remain');
        await retry(p, recovery);
        await finish(p);
      }
      {
        const p = await open('/?tab=c&d=11.11.2026&v=136361', 'vote');
        const recovery = p.locator('[data-recovery]').filter({ hasText: 'результаты голосования' }).first();
        await recovery.waitFor();
        await retry(p, recovery);
        await finish(p);
      }
      {
        const p = await open('/?tab=c', 'doc');
        await p.locator('[data-omtile]').first().click();
        const doc = p.locator('[data-omdoc]').first();
        await doc.click();
        const recovery = p.locator('[data-cpane="map"] [data-recovery]').first();
        await recovery.waitFor();
        await recovery.getByRole('button', { name: 'Закрыть' }).click();
        await recovery.waitFor({ state: 'detached' });
        await p.evaluate(() => {
          window.__testFault = '';
        });
        await doc.click();
        await p.locator('[data-orgdocwin]').waitFor();
        await finish(p);
      }
      console.log('OK card recovery', name, colorScheme, 'org, bill, vote, document dialog');
    } finally {
      await b.close();
    }
  }
} finally {
  site.close();
}
