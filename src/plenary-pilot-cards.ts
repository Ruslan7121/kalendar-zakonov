/* Мобильный пилот; тексты загружаются отдельно, только при открытии карточки. */
export function plenaryPilot(mobile: boolean | undefined, day: string, vote: { id: string } | null) {
  return mobile && day === '09.12.2026' && !!vote && /^(13684[39]|13685[37]|136868|136916)$/.test(vote.id);
}

type Copy = { short: string; sut: string[]; label: string; comparison: [string, string][] };
let request: Promise<Record<string, Copy>> | undefined;
export function loadPlenaryPilotCopy(id: string): Promise<Copy | undefined> {
  request ??= fetch('pilot/plenary-2026-12-09-v1.json').then(r => r.json() as Promise<Record<string, Copy>>);
  return request.then(cards => cards[id]);
}
