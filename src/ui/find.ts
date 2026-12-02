// Поиск в браузере через MiniSearch (MIT): один индекс на набор карточек, а не просмотр всего текста на каждую букву.
// Слова запроса — все сразу (И). Поле ищется целиком, опечатка в слове длиннее трёх букв прощается.
import MiniSearch, { type SearchOptions } from 'minisearch';
import { normQ } from './filters';

const searchOptions: SearchOptions = {
  combineWith: 'AND',
  prefix: true,
  fuzzy: (term) => (term.length > 3 ? 0.2 : false),
};

export function indexDocs(fields: string[], docs: Record<string, string>[]): MiniSearch<Record<string, string>> {
  const ms = new MiniSearch<Record<string, string>>({
    fields,
    storeFields: [],
    searchOptions,
    processTerm: (term) => normQ(term) || null,
  });
  if (docs.length) ms.addAll(docs);
  return ms;
}

const cache = new WeakMap<MiniSearch<Record<string, string>>, Map<string, Set<string>>>();

/* null — пустой запрос, список не сужается */
export function idsFor(index: MiniSearch<Record<string, string>>, q: string): Set<string> | null {
  const n = normQ((q || '').trim());
  if (!n) return null;
  let box = cache.get(index);
  if (!box) cache.set(index, (box = new Map()));
  const have = box.get(n);
  if (have) return have;
  let rows: { id: unknown }[] = [];
  try {
    rows = index.search(n);
  } catch {
    rows = [];
  }
  const set = new Set(rows.map((r) => String(r.id)));
  box.set(n, set);
  return set;
}
