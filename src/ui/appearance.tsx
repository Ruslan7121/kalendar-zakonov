import { SYS, SYS_D, SYS_L, INK, INK_D, INK_L, DARK, LIGHT } from './theme';
import { T } from 'grok/canvas';
import { nvMix, NV_STG } from './nv';
export let DK = false;
export function setPal(d: boolean) {
  DK = d;
  SYS.splice(0, 4, ...(d ? SYS_D : SYS_L));
  INK.splice(0, 4, ...(d ? INK_D : INK_L));
}
export function useGrokTheme(): any {
  return { ...T, ...(DK ? DARK : LIGHT), kind: DK ? 'dark' : 'light' };
}
export const nvSh = () => (DK ? 'rgba(0,0,0,.45)' : 'rgba(20,30,50,.09)');
export const nvGlow = (c: string, soft = false) =>
  DK
    ? `inset 0 0 9px 0 ${nvMix(c, soft ? 14 : 45)}, inset 0 0 0 var(--pl-rim,1px) ${nvMix(c, 45)}, 0 10px 20px ${nvSh()}`
    : `inset 0 0 4px 0 ${nvMix(c, soft ? 12 : 38)}, inset 0 0 0 var(--pl-rim,1px) ${nvMix(c, 53)}, 0 8px 18px rgba(20,30,50,.08)`;
export const nvGlowA = (c: string) =>
  DK
    ? `inset 0 0 14px 0 ${nvMix(c, 70)}, inset 0 0 0 2px ${nvMix(c, 80)}, 0 6px 14px ${nvSh()}`
    : `inset 0 0 7px 0 ${nvMix(c, 55)}, inset 0 0 0 1.5px ${nvMix(c, 75)}, 0 6px 14px rgba(20,30,50,.08)`;
export const nvTile = (c?: string, soft = false): any => ({
  ['--kz-press-color' as any]: c || '#3285DF',
  ['--gd-ga' as any]: c ? nvGlowA(c) : `0 4px 10px ${nvSh()}`,
  border: 'none',
  borderRadius: 14,
  background: DK ? 'linear-gradient(#262C36,#1A1E25)' : 'linear-gradient(#FFFFFF,#EEF0F4)',
  boxShadow: c ? nvGlow(c, soft) : `0 10px 20px ${nvSh()}, 0 2px 4px ${nvSh()}`,
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  minWidth: 0,
  boxSizing: 'border-box',
});
export const nvBlk = (): any => ({
  background: DK ? '#262C37' : '#EDF1F7',
  boxShadow: `inset 0 0 0 1px ${DK ? '#353C49' : '#DCE3EE'}`,
  border: 'none',
  borderRadius: 14,
});
export const NVH = () =>
  ({
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    color: DK ? '#409CFF' : 'rgb(10,100,214)',
    marginBottom: 6,
  }) as const;
export const NVLK = (t: any) =>
  ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    height: 28,
    padding: '0 11px',
    borderRadius: 14,
    border: 'none',
    background: DK ? '#2F3642' : '#DFE6F0',
    fontFamily: t.font.family,
    fontSize: 13,
    color: t.text.accent,
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  }) as any;
export const card = (t: any) =>
  ({
    background: t.bg.base,
    borderTop: `1px solid ${t.border.subtle}`,
    borderRight: `1px solid ${t.border.subtle}`,
    borderBottom: `1px solid ${t.border.subtle}`,
    borderLeft: `1px solid ${t.border.subtle}`,
    borderRadius: 16,
    boxShadow: DK ? 'none' : `0 1px 2px ${t.border.subtle}, 0 8px 24px ${t.border.subtle}`,
  }) as const;
export const BLUE_ = () => (DK ? '#409CFF' : 'rgb(10,100,214)');
export const nvStg = (ty: string) => {
  const k = /^1/.test(ty) ? 'r1' : /^2/.test(ty) ? 'r2' : /^3/.test(ty) ? 'r3' : /ратиф/i.test(ty) ? 'rat' : 'o';
  return NV_STG[k][DK ? 1 : 0];
};
