type Index = {
  split: { day: string[]; bill: string[]; arr: string[]; core: string[] };
  blocks: Record<string, Record<string, number>>;
};

function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

function validDate(d: unknown, month?: string) {
  if (typeof d !== 'string' || !/^\d{2}\.\d{2}\.\d{4}$/.test(d) || (month && d.slice(3) !== month)) return false;
  const [day, m, year] = d.split('.').map(Number);
  const date = new Date(Date.UTC(year, m - 1, day));
  return date.getUTCDate() === day && date.getUTCMonth() === m - 1;
}

// Empty tables are omitted by the exporter. Check the exact inventory for this particular file.
export function checkData(value: unknown, key: string, index: Index) {
  if (!record(value)) throw new Error('ожидался объект');
  const expected = index.blocks[key];
  if (!expected || !Object.keys(value).length) throw new Error('нет данных');
  for (const [name, block] of Object.entries(value)) {
    if (!Object.hasOwn(expected, name)) throw new Error(name);
    if (index.split.arr.includes(name)) {
      if (!Array.isArray(block)) throw new Error(name);
      for (const row of block) {
        const d = name === 'CAL.g' ? Array.isArray(row) && row[0] : record(row) && row.d;
        if (!validDate(d, key.replace(/^v:/, ''))) throw new Error(name);
      }
    } else if (index.split.day.includes(name) || index.split.bill.includes(name)) {
      if (!record(block)) throw new Error(name);
      if (index.split.day.includes(name) && Object.keys(block).some((d) => !validDate(d, key.replace(/^v:/, ''))))
        throw new Error(name);
    }
    if (record(block) && Object.hasOwn(block, '__proto__')) throw new Error(name);
  }
  for (const [name, size] of Object.entries(expected)) {
    const block = value[name];
    const count = Array.isArray(block) ? block.length : record(block) ? Object.keys(block).length : -1;
    if (!Object.hasOwn(value, name) || count !== size) throw new Error(name);
  }
  if (key === 'core') {
    const lookup = value.lookup;
    if (
      !record(lookup) ||
      !record(lookup.guide) ||
      !Array.isArray(lookup.guide.PAGES) ||
      !record(lookup.ko) ||
      !record(lookup.ord) ||
      !record(lookup.cnt) ||
      !record(lookup.ORGN) ||
      !['ZW', 'ZT', 'ZC'].every((k) => Array.isArray(lookup[k]))
    )
      throw new Error('справочники');
    if (!record(value.CAL) || !record(value.LAWS) || !record(value.LAWS.months)) throw new Error('календарь');
    for (const [month, rows] of Object.entries(value.LAWS.months)) {
      if (!Array.isArray(rows) || rows.some((x) => !record(x) || typeof x.title !== 'string' || !validDate(x.d, month)))
        throw new Error('законы ' + month);
    }
  }
}
