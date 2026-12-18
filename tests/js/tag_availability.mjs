import assert from 'node:assert/strict';

// Независимо от zHit считаем сочетания по карточкам. Новые публикации меняют доступность тем.
export function tagAvailability({ LAWS, ZTAG, ZT }) {
  const laws = Object.values(LAWS.months)
    .flat()
    .map((x) => x.tg)
    .filter(Boolean);
  const groups = laws.concat(Object.values(ZTAG).filter(Boolean));
  for (const audience of new Set(['Семьи с детьми', ...laws.flatMap((g) => g[0])])) {
    const counts = new Map(
      ZT.map((topic) => [topic, groups.filter((g) => g[0].includes(audience) && g[1].includes(topic)).length]),
    );
    const off = ZT.find((t) => !counts.get(t) && laws.some((g) => g[1].includes(t)));
    const on = ZT.find((t) => laws.some((g) => g[0].includes(audience) && g[1].includes(t)));
    if (off && on) return { audience, counts, off, on };
  }
  assert.fail('В данных нет аудитории с доступной и недоступной темами для проверки фильтров');
}
