// Эти преобразования выполняются один раз при подготовке данных.
export const isResDoc = (doc: string) => /^Пост\.\s*\d+-\d+$/.test(doc || '');

type Bill = { ini?: string; com?: string; t?: string };
export function mergeInitiators(info: Record<string, Bill>, extra: Record<string, Bill>) {
  for (const [key, source] of Object.entries(extra)) {
    const target = (info[key] ??= {});
    for (const field of ['ini', 'com', 't'] as const)
      if (!target[field] && source[field]) target[field] = source[field];
  }
}

type Card = { sut?: string };
export function applyLawPatches(months: Record<string, Card[]>, patches: Record<string, Record<string, Card>>) {
  for (const [month, changes] of Object.entries(patches)) {
    for (const [i, patch] of Object.entries(changes)) {
      const card = months[month][Number(i)];
      const keep = typeof card.sut === 'string' ? card.sut : '';
      Object.assign(card, patch);
      if (keep.trim() && typeof patch.sut === 'string' && patch.sut.trim().length < keep.trim().length) card.sut = keep;
    }
  }
}

type Event = { o: string; u: string; d: string; ty: string };
export function prepareAgencies(
  events: Event[],
  details: Record<string, object>,
  meetings: Record<string, object>,
  items: Event[],
) {
  const news: Event[] = [];
  let count = 0;
  for (const event of events) {
    const extra = details[event.o + ':' + event.u + '#' + event.d];
    if (extra) Object.assign(event, extra);
    if (event.ty === 'новость') news.push(event);
    else if (event.o !== 'sf' || !meetings[event.d]) events[count++] = event;
  }
  events.length = count;
  events.push(...items);
  return news;
}

// Дополняем повестку фактическими голосованиями с сохранением их порядка.
export function mergeAgenda(
  CAL: { p: any[] },
  DATA: Record<string, string>,
  INFO: Record<string, Bill>,
  SHORT: Record<string, string>,
  RES_T: Record<string, string>,
) {
  const byD: Record<string, any> = Object.fromEntries(CAL.p.map((p: any) => [p.d, p]));
  const yo0 = (x: string) => (x || '').replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  for (const d of Object.keys(DATA)) {
    const raw = DATA[d];
    if (!raw) continue;
    const rows = raw.split('\n').map((l) => l.split('|'));
    let p = byD[d];
    if (!p) {
      p = { d, s: 'held', t: null, src: 'vote.duma.gov.ru', a: [] };
      CAL.p.push(p);
      byD[d] = p;
    }
    if (!p.a) p.a = [];
    const have = new Set<string>(p.a.map((x: any) => x[0]));
    const seq: string[] = [];
    rows.forEach((r) => {
      if (/^\d+-\d+$/.test(r[1] || '') && !seq.includes(r[1])) seq.push(r[1]);
    });
    let vx = 0;
    seq.forEach((b, i) => {
      if (have.has(b)) return;
      const r = rows.find((z) => z[1] === b)!;
      const inf: any = INFO[b] || {};
      const e = [b, SHORT[r[0]] || r[2], '', 'https://sozd.duma.gov.ru/bill/' + b, yo0(inf.t || r[2]), 'v'];
      let at = -1;
      for (let k = i - 1; k >= 0 && at < 0; k--) if (have.has(seq[k])) at = p.a.findIndex((x: any) => x[0] === seq[k]);
      p.a.splice(at + 1, 0, e);
      have.add(b);
      vx++;
    });
    p.vx = vx;
    const R: any[] = [];
    rows.forEach((r) => {
      if (!isResDoc(r[1])) return;
      const n = r[1].replace(/^Пост\.\s*/, '');
      let g = R.find((z) => z.n === n);
      if (!g) {
        g = { n, t: yo0(RES_T[n] || r[2]), ids: [] as string[] };
        R.push(g);
      }
      g.ids.push(r[0]);
    });
    p.r = R;
    p.pv = rows
      .filter((r) => r[1] === '—')
      .map((r) => ({ id: r[0], t: yo0(r[2]), st: r[3], ok: r[4] === '1', tot: r[5] }));
  }
  CAL.p.sort((x: any, y: any) =>
    (x.d.slice(6, 10) + x.d.slice(3, 5) + x.d.slice(0, 2)).localeCompare(
      y.d.slice(6, 10) + y.d.slice(3, 5) + y.d.slice(0, 2),
    ),
  );
}
