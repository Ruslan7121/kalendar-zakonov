export const MY_PREFIX: 'my_';
export const MY_START_MAX: 64;
export const BOT_TG: 'https://t.me/kalendar_zakonov_bot';
export const MY_ZW: string[];
export const MY_ZT: string[];
export const MY_ZC: string[];
export type MyPackedSet = { w: string[]; t: string[]; c: string[]; on: boolean };
export function normMySets(sets: unknown): MyPackedSet[];
export function packMyStart(
  sets: unknown,
): { start: string; packed: number; total: number; url: string } | null;
export function unpackMyStart(raw: string): MyPackedSet[] | null;
