import { Recovery } from '../src/ui/recovery';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { boot, upd } from './gdx';
// 10.12.2026: признак, что app.<hash>.js загрузился (index.html без него сверяется с version.json и берет свежую сборку)
(window as any).__KZ_APP = 1;
// 12.11.2026 (пункт 10): данные — в data/*.json (pipeline/merge/split_data.mjs). Код сайта (web/gen/app.tsx = src/canvas.tsx
// без встроенных данных) выполняется только после загрузки общего файла и месяца первой отрисовки.
const root = document.getElementById('root')!;
/* 15.11.2026: внутри Telegram — дождаться скрипта Telegram (index.html, не дольше 2,5 с), чтобы сайт открылся с темой и кнопками Telegram */
const tgP: Promise<unknown> = (window as any).__tgP || Promise.resolve();
Promise.all([boot(), tgP])
  .then(() => import('./gen/app.tsx'))
  .then(({ default: App }) => {
    createRoot(root).render(
      <Recovery label="календарь" fatal>
        <App />
      </Recovery>,
    );
    const splash = document.getElementById('gd-splash');
    if (splash) {
      const drop = () => {
        if (splash.isConnected) splash.remove();
      };
      const go = () => {
        if (root.childElementCount === 0) return requestAnimationFrame(go);
        // 05.12.2026: заставка проявляется только если загрузка длиннее 0,45 с. Готовый экран её не показывает.
        // Снимаем сразу, без затухания: затухание оставляет заставку поверх интерфейса, это и есть моргание.
        drop();
      };
      requestAnimationFrame(go);
    }
  })
  .catch(async (e) => {
    console.error(e);
    if (await upd()) return; // файл данных старой сборки удален — уже перезагружаемся на свежую
    document.getElementById('gd-splash')?.remove();
    root.innerHTML =
      '<div role="alert" data-gd-load="fatal" style="max-width:640px;margin:40px auto;padding:16px 18px;border:1px solid #F0ABAB;border-radius:12px;background:#FDECEC;color:#1D1D1F;font:15px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif"><b>Календарь законов: не удалось загрузить данные.</b><div style="margin-top:6px;color:#4E4E55"></div><button type="button" style="margin-top:10px;min-height:40px;padding:0 16px;border-radius:10px;border:1px solid #D9D9DE;background:#fff;color:#0A66D6;font-weight:600">Обновить страницу</button></div>';
    // элементы могут отсутствовать, если страницу в этот момент перезагружают или закрывают
    const msg = root.querySelector('[data-gd-load=fatal] > div');
    if (msg) msg.textContent = String((e && e.message) || e);
    const btn = root.querySelector('button');
    if (btn) btn.onclick = () => upd().then((ok) => ok || location.reload());
  });
