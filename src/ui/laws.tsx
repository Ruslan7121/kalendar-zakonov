// Законы «Вступают в силу»: идентификаторы, ссылки, поиск.
// Вынесено из src/canvas.tsx (рефакторинг 22.11.2026): код не зависит от данных сайта.
import { isOfficialActUrl, isOfficialSource, lawId, lawSearch } from './sources.mjs';
export { lawId, lawSearch };
import { MONN } from './misc';
import { SITE } from './telegram';

export const LCUR = (() => {
  const n = new Date();
  return `${String(n.getMonth() + 1).padStart(2, '0')}.${n.getFullYear()}`;
})();
export const lawLinks = (x: any): { t: string; u: string }[] => {
  const off = (x.src || []).filter((l: any) => l && isOfficialSource(l.u));
  const act = off.find((l: any) => isOfficialActUrl(l.u));
  if (act) return [{ t: 'Официальный текст', u: act.u }, ...off.filter((l: any) => !isOfficialActUrl(l.u))];
  if (off.length) return off;
  const q = lawSearch(x);
  return q ? [{ t: 'Найти официальный текст', u: q }] : [];
};
/* страница закона со своим адресом (web/extras.mjs: law/<lawId>/) */
/* 15.11.2026: «Поделиться» у закона — ссылка в приложение: вкладка «Вступают в силу» с открытой карточкой закона (как ссылка на карточку календаря); статическая страница law/<id>/ остается для поисковиков */
export const lawShare = (x: any) => `${SITE}/law/${lawId(x)}/`;
export const lmname = (k: string) => `${MONN[+k.slice(0, 2) - 1]} ${k.slice(3)}`;
export const MPR = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
];
export const plz = (n: number, a: string, b: string, c: string) => {
  const d = n % 100,
    e = n % 10;
  return d >= 11 && d <= 14 ? c : e === 1 ? a : e >= 2 && e <= 4 ? b : c;
};
