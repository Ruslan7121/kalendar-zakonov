import { F, DEF } from './loader';

export type Fr = { v: number[]; size: number };
export type Vote = {
  id: string;
  doc: string;
  q: string;
  full: string;
  reading: string;
  ok: boolean;
  total: number[];
  fr: Record<string, Fr> | null;
};
const nums = (s: string) => s.split('/').map(Number);

function decodeVote(row: string, titles: Record<string, string>): Vote {
  const [id, doc, full, reading, result, total, groups] = row.split('|');
  let fr: Record<string, Fr> | null = null;
  if (groups) {
    fr = {};
    for (const [i, group] of groups.split(';').entries()) {
      const [counts, size] = group.split(':');
      fr[F[i]] = { v: nums(counts), size: size ? Number(size) : DEF[F[i]] };
    }
  }
  return { id, doc, full, q: titles[id] || full, reading, ok: result === '1', total: nums(total), fr };
}

function indexDay(raw: string, titles: Record<string, string>) {
  const all: Vote[] = [];
  const byId = new Map<string, Vote>();
  const byBill = new Map<string, Vote[]>();
  if (raw) {
    for (const row of raw.split('\n')) {
      const vote = decodeVote(row, titles);
      all.push(vote);
      if (!byId.has(vote.id)) byId.set(vote.id, vote);
      const group = byBill.get(vote.doc);
      if (group) group.push(vote);
      else byBill.set(vote.doc, [vote]);
    }
  }
  return { all, byId, byBill };
}

// Данные дня могут сначала прийти в HOT, затем в файле месяца.
// Одинаковый текст используем повторно. При обновлении SHORT сбрасываем и готовые названия.
export function createVoteIndex(titles: Record<string, string>) {
  const days = new Map<string, ReturnType<typeof indexDay>>();
  function read(raw: string) {
    let day = days.get(raw);
    if (!day) {
      day = indexDay(raw, titles);
      days.set(raw, day);
    }
    return day;
  }
  return {
    parse: (raw: string) => read(raw).all,
    byId: (raw: string, id: string) => read(raw).byId.get(id),
    byBill: (raw: string, bill: string) => read(raw).byBill.get(bill) ?? [],
    clear: () => days.clear(),
  };
}

// Выбор пользователя и ссылка на конкретное голосование имеют приоритет.
// При их отсутствии берём последнее голосование, кроме таблиц поправок.
export function selectedVote(votes: Vote[], pin?: string) {
  const pinned = pin && votes.find((v) => v.id === pin);
  if (pinned) return pinned;
  for (let i = votes.length - 1; i >= 0; i--) {
    if (!/таб\./.test(votes[i].reading)) return votes[i];
  }
  return votes[votes.length - 1];
}
