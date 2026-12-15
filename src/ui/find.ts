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
  if (box.size >= 24) box.delete(box.keys().next().value);
  box.set(n, set);
  return set;
}

// Один запрос применяется ко всему списку. Разбор строки и поиск повторяются
// только при смене запроса или замене индекса после загрузки данных.
export function rowMatcher<T>(getIndex: () => ReturnType<typeof indexDocs>, idOf: (row: T) => string | undefined) {
  let previous: ReturnType<typeof indexDocs> | undefined;
  let query: string | undefined;
  let matches: Set<string> | null = null;
  return (row: T, q: string) => {
    if (!q) return true;
    if (q !== query && !q.trim()) return true;
    const index = getIndex();
    if (query !== q || previous !== index) {
      matches = idsFor(index, q);
      previous = index;
      query = q;
    }
    return !matches || matches.has(idOf(row) || '');
  };
}

export function wordMatcher(query: string) {
  const words = normQ(query).split(/\s+/).filter(Boolean);
  return (text: string) => {
    const haystack = normQ(text);
    return words.every((word) => haystack.includes(word));
  };
}
