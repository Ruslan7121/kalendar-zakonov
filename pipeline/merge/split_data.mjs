#!/usr/bin/env node
// Сборка календаря из src/data.ts. Узлы интерфейса читают одни и те же
// именованные экспорты в тестах и в браузере. В браузере их предоставляет
// web/gen/data.ts через загрузчик месяцев, без включения архива в app.js.
// --check сверяет data/ с источником. --dist DIR пишет файлы для публикации.
import { orgPub, orgNoText, onDocumentMap } from '../../src/ui/documents.mjs';
import { referenceMatcher } from './references.mjs';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CANVAS = path.resolve(process.env.CANVAS || path.join(ROOT, 'src', 'data.ts'));
// data/ — рядом с каноном: <клон>/src/data.ts → <клон>/data (как $GD_ROOT/data у run_daily.sh); web/gen — в этом клоне
const DATA_DIR = path.join(path.dirname(path.dirname(CANVAS)), 'data');

// ---------- что выносится ----------
const DAYREC = ['DATA', 'SUM', 'FULL', 'GOVA', 'SFN']; // ключ — день ДД.ММ.ГГГГ → месяц
const BILLREC = ['SHORT', 'TX', 'VT', 'TRACK', 'INFO', 'BP']; // ключ — голосование/законопроект → месяцы, где он упомянут
const ARR = { 'CAL.p': (x) => x.d, 'CAL.g': (x) => x[0], ORG: (x) => x.d, ORGNEWS: (x) => x.d };
const CORE = ['DEP_RAW', 'DEP8', 'PLAIN', 'PROC', 'LAWS', 'RES_T', 'ZTAG', 'BUDGET', 'SFM'];
export const NAMES = [...DAYREC, ...BILLREC, 'CAL', 'ORG', 'ORGNEWS', ...CORE];

const INDEX = ['DAYS', 'COUNT', 'BDAYS'];
const LABELS = ['ZW', 'ZT', 'ZC', 'ORGN'];

// Модуль данных не зависит от React, DOM или Telegram.
async function readArchive(file) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-split-'));
  const out = path.join(dir, 'archive.mjs');
  try {
    await build({
      entryPoints: [file],
      bundle: true,
      outfile: out,
      platform: 'node',
      format: 'esm',
      charset: 'utf8',
      logLevel: 'error',
    });
    const archive = await import(pathToFileURL(out).href);
    for (const key of [...NAMES, ...INDEX, ...LABELS, 'AUTOZ']) {
      if (archive[key] === undefined) throw new Error('Нет данных ' + key + ' в ' + file);
    }
    return archive;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function browserData(archive) {
  const rules = archive.AUTOZ.map(
    ([group, label, pattern]) => `[${group},${JSON.stringify(label)},${pattern.toString()}]`,
  );
  return (
    [
      '// Сгенерировано split_data.mjs. Загрузчик уже выполнил boot().',
      'type Archive = typeof import("../../src/data");',
      'const loader = (globalThis as any).__GDX as { S: Archive; M: Archive };',
      `export const { ${NAMES.join(', ')} } = loader.S;`,
      `export const { ${INDEX.join(', ')} } = loader.M;`,
      `export const { ${LABELS.join(', ')} } = loader.M;`,
      `export const AUTOZ: Archive["AUTOZ"] = [${rules.join(',')}];`,
    ].join('\n') + '\n'
  );
}

const mkOf = (d) => {
  if (!/^\d\d\.\d\d\.\d{4}$/.test(d || '')) throw new Error('split_data: не дата ДД.ММ.ГГГГ: ' + JSON.stringify(d));
  return d.slice(3);
};
const mkSort = (a, b) => (a.slice(3) + a.slice(0, 2)).localeCompare(b.slice(3) + b.slice(0, 2));
const mkFile = (mk) => `${mk.slice(3)}-${mk.slice(0, 2)}`;
const j = (x) => JSON.parse(JSON.stringify(x));
// один ключ верхнего уровня на строку: читаемые диффы в git, почти без лишних байт
const dump = (o) =>
  '{\n' +
  Object.entries(o)
    .map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v))
    .join(',\n') +
  '\n}\n';
const h10 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);

export async function split(file = CANVAS) {
  const archive = await readArchive(file);
  const bindings = browserData(archive);
  const app = fs
    .readFileSync(path.join(ROOT, 'src', 'canvas.tsx'), 'utf8')
    .replaceAll("from './pages/", "from '../../src/pages/")
    .replaceAll("from './ui/", "from '../../src/ui/")
    .replaceAll("from './data-merge'", "from '../../src/data-merge'");
  const T = j(Object.fromEntries([...NAMES, ...INDEX].map((key) => [key, archive[key]])));
  const months = new Set();
  for (const n of DAYREC) Object.keys(T[n]).forEach((d) => months.add(mkOf(d)));
  for (const [p, f] of Object.entries(ARR)) {
    const a = p === 'CAL.p' ? T.CAL.p : p === 'CAL.g' ? T.CAL.g : T[p];
    a.forEach((x) => months.add(mkOf(f(x))));
  }
  const MS = [...months].sort(mkSort);
  const mi = Object.fromEntries(MS.map((m, i) => [m, i]));
  const M = Object.fromEntries(MS.map((m) => [m, {}]));
  const core = {};
  const ko = {},
    ord = {};
  for (const n of DAYREC) {
    ko[n] = Object.keys(T[n]);
    for (const m of MS) M[m][n] = {};
    for (const [d, v] of Object.entries(T[n])) M[mkOf(d)][n][d] = v;
  }
  const arrOf = (p) => (p === 'CAL.p' ? T.CAL.p : p === 'CAL.g' ? T.CAL.g : T[p]);
  for (const [p, f] of Object.entries(ARR)) {
    const a = arrOf(p);
    ord[p] = a.map((x) => mi[mkOf(f(x))].toString(36)).join('');
    for (const m of MS) M[m][p] = [];
    a.forEach((x) => M[mkOf(f(x))][p].push(x));
  }
  if (MS.length > 36) throw new Error('split_data: больше 36 месяцев — расширьте кодировку порядка');
  core.CAL = { ...T.CAL, p: [], g: [] }; // p, g — по месяцам; порядок ключей CAL как в canvas
  for (const n of CORE) core[n] = T[n];
  // 05.12.2026: последний день с голосованиями лежит в core (HOT). «Пленарные» рисуют его сразу,
  // не дожидаясь файла месяца. В DATA и CAL.p его не вливаем — пока файл месяца не пришёл,
  // в этих объектах не должно быть чужих дней (так проверяет test_data_split).
  const hotDay = [...T.DAYS].reverse().find((d) => (T.COUNT[d] || 0) > 0);
  if (hotDay && T.DATA[hotDay]) {
    const ids = [];
    for (const line of String(T.DATA[hotDay]).split('\n')) {
      const id = line.split('|')[0];
      if (id) ids.push(id);
    }
    const pick = (obj, keys) => {
      const o = {};
      for (const k of keys) if (obj && Object.prototype.hasOwnProperty.call(obj, k)) o[k] = obj[k];
      return o;
    };
    // Резервные заголовки последнего заседания не должны зависеть от загруженных месяцев.
    const agenda = T.CAL.p.filter((x) => x.d === hotDay);
    const bills = new Set(agenda.flatMap((p) => (p.a || []).map((a) => a[0])));
    const priorTitles = {};
    for (const day of [...T.DAYS].reverse()) {
      if (day === hotDay) continue;
      for (const line of (T.DATA[day] || '').split('\n')) {
        const [id, doc, , reading] = line.split('|', 4);
        if (bills.has(doc) && T.SHORT[id] && !/таб\./.test(reading)) {
          priorTitles[doc] = T.SHORT[id];
          bills.delete(doc);
        }
      }
    }
    core.HOT = {
      d: hotDay,
      DATA: { [hotDay]: T.DATA[hotDay] },
      SHORT: pick(T.SHORT, ids),
      VT: pick(T.VT, ids),
      p: agenda,
      priorTitles,
    };
  }
  // записи о голосованиях/законопроектах: в месяц, где ключ встречается в данных месяца; в core — если он есть в общих данных или коде (или нигде)
  // «общими» считаются только ссылки из кода и из данных, которые показываются без месяца (законы месяца LAWS, CAL.u/w/n);
  // ZTAG, PLAIN, PROC, RES_T, BUDGET — справочники по ключу: их записи показываются только в карточках дней, т. е. вместе с месяцем.
  // код интерфейса вынесен в src/ui/*: ключи (номера законопроектов и голосований), которые в нем упомянуты, считаются «общими» так же, как в app
  const uiDir = path.join(path.dirname(CANVAS), 'ui');
  const uiText = fs.existsSync(uiDir)
    ? fs
        .readdirSync(uiDir)
        .sort()
        .map((f) => fs.readFileSync(path.join(uiDir, f), 'utf8'))
        .join('\n')
    : '';
  const findReferences = referenceMatcher(BILLREC.flatMap((name) => Object.keys(T[name])));
  const coreRefs = findReferences(app + bindings + uiText + JSON.stringify([core.LAWS, core.CAL]));
  const monthRefs = Object.fromEntries(MS.map((m) => [m, findReferences(JSON.stringify(M[m]))]));
  for (const n of BILLREC) {
    core[n] = {};
    for (const m of MS) M[m][n] = {};
    for (const [k, v] of Object.entries(T[n])) {
      const ms = coreRefs.has(k) ? [] : MS.filter((m) => monthRefs[m].has(k));
      if (!ms.length) core[n][k] = v;
      else
        ms.forEach((m) => {
          M[m][n][k] = v;
        });
    }
  }
  for (const m of MS)
    for (const n of Object.keys(M[m]))
      if (Array.isArray(M[m][n]) ? !M[m][n].length : !Object.keys(M[m][n]).length) delete M[m][n];
  // счётчики месяца для переключателя месяцев, пока сам месяц не загружен (та же формула, что calCnt в canvas).
  // Счётчик календаря учитывает и строки без текста. Стрелкам карты нужны только видимые документы.
  const cnt = Object.fromEntries(
    MS.map((m) => {
      const o = {};
      const documents = M[m].ORG || [];
      documents
        .filter((x) => orgPub(x) || orgNoText(x))
        .forEach((x) => {
          o[x.o] = o[x.o] || [];
          if (!o[x.o].includes(x.d)) o[x.o].push(x.d);
        });
      return [
        m,
        {
          p: T.CAL.p.filter((x) => x.s !== 'off' && mkOf(x.d) === m).length,
          g: T.CAL.g.filter((x) => mkOf(x[0]) === m).length,
          o,
          documentDays: [...new Set(documents.filter(onDocumentMap).map((x) => x.d))],
        },
      ];
    }),
  );
  const files = { core: dump(core) };
  const LITE_SKIP = new Set(['ORG']);
  for (const m of MS) {
    files[m] = dump(M[m]);
    const lite = {};
    for (const [k, v] of Object.entries(M[m])) if (!LITE_SKIP.has(k)) lite[k] = v;
    if (Object.keys(lite).length) files['v:' + m] = dump(lite);
  }
  const hash = Object.fromEntries(Object.entries(files).map(([k, s]) => [k, h10(s)]));
  const idx = {
    v: 1,
    src: 'src/data.ts',
    months: MS,
    file: Object.fromEntries([
      ['core', 'core.json'],
      ...MS.map((m) => [m, `months/${mkFile(m)}.json`]),
      ...MS.filter((m) => files['v:' + m]).map((m) => ['v:' + m, `months/${mkFile(m)}-v.json`]),
    ]),
    hash,
    DAYS: T.DAYS,
    COUNT: T.COUNT,
    BDAYS: T.BDAYS,
    ko,
    ord,
    cnt,
    split: { day: DAYREC, bill: BILLREC, arr: Object.keys(ARR), core: CORE },
  };
  return { app, bindings, idx, files, T, labels: Object.fromEntries(LABELS.map((k) => [k, archive[k]])) };
}

async function main() {
  const a = process.argv.slice(2);
  const dist = a.includes('--dist') ? a[a.indexOf('--dist') + 1] : null;
  const check = a.includes('--check');
  const { app, bindings, idx, files, labels } = await split();
  const DD = DATA_DIR;
  const want = { 'index.json': JSON.stringify(idx, null, 1) + '\n' };
  for (const [k, s] of Object.entries(files)) want[idx.file[k]] = s;
  // код сайта и оглавление для сборки (web/gen в git не идёт)
  const G = path.join(ROOT, 'web', 'gen');
  fs.mkdirSync(G, { recursive: true });
  // Browser-only lookup tables travel as JSON. Keep the canonical archive and its hashes unchanged.
  const { ko, ord, cnt, hash, ...startup } = idx;
  const guide = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/guide.json'), 'utf8'));
  files.core = dump({ ...JSON.parse(files.core), lookup: { ko, ord, cnt, ...labels, guide } });
  const coreHash = h10(files.core);
  const pub = (k) =>
    k === 'core'
      ? `core.${coreHash}.json`
      : k.startsWith('v:')
        ? `m-${mkFile(k.slice(2))}-v.${hash[k]}.json`
        : `m-${mkFile(k)}.${hash[k]}.json`;
  const blocks = Object.fromEntries(
    Object.entries(files).map(([k, json]) => [
      k,
      Object.fromEntries(
        Object.entries(JSON.parse(json)).map(([name, value]) => [
          name,
          Array.isArray(value) ? value.length : value && typeof value === 'object' ? Object.keys(value).length : -1,
        ]),
      ),
    ]),
  );
  const man = { ...startup, blocks, file: Object.fromEntries(Object.keys(files).map((k) => [k, pub(k)])) };
  fs.writeFileSync(path.join(G, 'data.ts'), bindings);
  fs.writeFileSync(path.join(G, 'app.tsx'), app);
  fs.writeFileSync(path.join(G, 'manifest.json'), JSON.stringify(man));
  if (check) {
    const bad = Object.entries(want)
      .filter(([f, s]) => {
        try {
          return fs.readFileSync(path.join(DD, f), 'utf8') !== s;
        } catch {
          return true;
        }
      })
      .map(([f]) => f);
    const extra = fs.existsSync(path.join(DD, 'months'))
      ? fs
          .readdirSync(path.join(DD, 'months'))
          .map((f) => 'months/' + f)
          .filter((f) => !(f in want))
      : [];
    if (bad.length || extra.length) {
      console.error(
        `split_data --check: data/ не совпадает с src/data.ts: ${[...bad, ...extra.map((f) => f + ' (лишний)')].join(', ')} — запустите node pipeline/merge/split_data.mjs`,
      );
      process.exit(1);
    }
    console.log(
      `split_data --check: data/ совпадает с ${path.relative(process.cwd(), CANVAS) || CANVAS} (${Object.keys(want).length} файлов)`,
    );
    return;
  }
  fs.mkdirSync(path.join(DD, 'months'), { recursive: true });
  for (const f of fs.readdirSync(path.join(DD, 'months')))
    if (!('months/' + f in want)) fs.rmSync(path.join(DD, 'months', f));
  for (const [f, s] of Object.entries(want)) {
    const p = path.join(DD, f);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) fs.writeFileSync(p, s);
  }
  if (dist) {
    const O = path.join(dist, 'data');
    fs.rmSync(O, { recursive: true, force: true });
    fs.mkdirSync(O, { recursive: true });
    for (const [k, s] of Object.entries(files)) fs.writeFileSync(path.join(O, pub(k)), s);
  }
  const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(0) + ' КБ';
  console.log(
    `split_data: core ${kb(files.core)}; ${idx.months.map((m) => `${m} ${kb(files[m])}${files['v:' + m] ? `/${kb(files['v:' + m])}` : ''}`).join(', ')}; web/gen/app.tsx ${kb(app)}${dist ? `; ${dist}/data/` : ''}`,
  );
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
