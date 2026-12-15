// DOM-only motion primitives; no React state or layout reads during painting.
export function paintSwipe(active: HTMLElement | null, incoming: HTMLElement | null, width: number, x: number, direction: number, transition: string) {
  if (active) {
    if (active.style.transition !== transition) active.style.transition = transition;
    active.style.transform = `translate3d(${x}px,0,0)`;
  }
  if (incoming) {
    if (incoming.style.transition !== transition) incoming.style.transition = transition;
    incoming.style.transform = `translate3d(${direction * width + x}px,0,0)`;
  }
}
export function shouldCommitSwipe(x: number, velocity: number, width: number) {
  return Math.abs(x) > Math.min(110, width * .28) ||
    (Math.abs(x) > 30 && Math.abs(velocity) > .4 && Math.sign(velocity) === Math.sign(x));
}
