import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { buildSync } from 'esbuild';

// В HTML нужны только имена файлов и дни заседаний, без остального оглавления.
export function preloadScript({ DAYS, file }) {
  const result = buildSync({
    stdin: {
      resolveDir: import.meta.dirname,
      contents: `
      import {initialMonths} from './initial-months';
      const manifest = ${JSON.stringify({ DAYS, file })};
      for (const key of ['core', ...initialMonths(manifest, location)]) {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'fetch';
        link.crossOrigin = 'anonymous';
        link.href = 'data/' + manifest.file[key];
        document.head.appendChild(link);
      }
    `,
    },
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
  });
  return result.outputFiles[0].text;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = JSON.parse(fs.readFileSync('web/gen/manifest.json', 'utf8'));
  const path = 'web/dist/index.html';
  const html = fs.readFileSync(path, 'utf8');
  fs.writeFileSync(
    path,
    html.replace('</head>', () => `<script>${preloadScript(manifest)}</script></head>`),
  );
}
