// Page transitions: cover the screen, swap what's behind, uncover. Cycles through three shapes.
const SHAPES = [
  // diagonal slash
  ['polygon(0 0, 0 0, -30% 100%, -30% 100%)', 'polygon(0 0, 130% 0, 100% 100%, -30% 100%)', 'polygon(130% 0, 130% 0, 100% 100%, 100% 100%)'],
  // wheel iris
  ['circle(0% at 50% 50%)', 'circle(75% at 50% 50%)', 'circle(0% at 50% 50%)'],
  // drop-in shutter
  ['inset(0 0 100% 0)', 'inset(0 0 0 0)', 'inset(100% 0 0 0)'],
];
let turn = 0, busy = false;

export function wipe(swap) {
  if (busy) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
  busy = true;
  const [from, full, to] = SHAPES[turn++ % SHAPES.length];
  const el = document.body.appendChild(document.createElement('div'));
  el.style.cssText = 'position:fixed;inset:0;z-index:20;background:repeating-linear-gradient(-45deg,#ffb81c 0 46px,#07070a 46px 92px)';
  const run = (a, b) => el.animate([{ clipPath: a }, { clipPath: b }], { duration: 340, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished;
  run(from, full).then(() => { swap(); return run(full, to); }).finally(() => { el.remove(); busy = false; });
}
