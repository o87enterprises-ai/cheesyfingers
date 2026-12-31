// Hidden game: the opener keeps rolling and you ride it. Same hand, board and ledge, painted by rider.js.
// Distances are board units (the board is about 190 long), measured from the rider, so it plays the same on any screen.
import { noisePlayer } from './sound.js';

const MOVES = { // a kickflip pays double, but pops lower and comes down sooner
  ollie: { air: .72, pop: 170, points: 100 },
  kickflip: { air: .6, pop: 140, points: 200 },
};
const KINDS = [
  { kind: 'ledge', w: 60, h: 34 }, { kind: 'cheese', w: 70, h: 46 },
  { kind: 'stack', w: 44, h: 62 }, { kind: 'ledge', w: 120, h: 34 },
];
const START = 420, TOP = 780, WHEELS = 52, FORGIVE = 6, STEP_UP = 4, MAX_COMBO = 5;

// seconds you can be early or late and still clear it
const margin = ({ air, pop }, { w, h }, v) => air * (1 - 2 * Math.asin((h - FORGIVE) / pop) / Math.PI) - (w + WHEELS * 2) / v;

export function createGame(rider, { onScore, onPop, onEnd }) {
  let state = 'off', t, v, gone, blocks, cracks, next, nextCrack, trick, queued, score, clears, bail, fell;
  let ctx, hit, roll;

  function begin() {
    state = 'ready'; t = 0; v = START; gone = 0; score = 0; clears = 0; trick = null; queued = null; bail = 0;
    blocks = []; cracks = [200, 560]; next = 900; nextCrack = 500;
    onScore(0, 1);
  }
  const combo = () => Math.min(MAX_COMBO, 1 + (clears / STEP_UP | 0));
  const ahead = () => { const { W, S } = rider.size; return W * (1 - place()) / S; };
  const place = () => rider.size.W < rider.size.H ? .27 : .3;

  function press(name) {
    if (state === 'ready') { state = 'riding'; hum(true); }
    if (state !== 'riding') return;
    if (trick) { queued = { name, at: t }; return; } // pressed a touch early: goes off on landing
    trick = { name, at: t }; queued = null;
    if (ctx) { hit('highpass', 1800, ctx.currentTime, .09, 1.2); hum(false); }
  }
  function land() {
    trick = null;
    if (ctx) { hit('lowpass', 420, ctx.currentTime, .35, 2.4); hum(true); }
    if (queued && t - queued.at < .16) press(queued.name);
    queued = null;
  }
  function crash(from) {
    state = 'bailed'; bail = 0; fell = from;
    if (ctx) { hum(false); hit('lowpass', 260, ctx.currentTime, .5, 4); hit('bandpass', 1500, ctx.currentTime + .28, .16, 1.6); }
  }
  const hum = on => ctx && roll.g.gain.setTargetAtTime(on && state === 'riding' ? .55 : .0001, ctx.currentTime, .03);

  function ride(dt) {
    t += dt;
    // speeds up for about a minute, but never beyond what the screen gives you time to see
    v = Math.min(v + dt * 6.5, TOP, Math.max(START, ahead() / .85));
    const step = v * dt;
    gone += step; next -= step; nextCrack -= step;
    for (const b of blocks) b.x -= step;
    cracks = cracks.map(x => x - step).filter(x => x > -900);
    if (nextCrack < 0) { cracks.push(ahead() + 60); nextCrack = 260 + Math.random() * 500; }
    if (next < 0) {
      // only what can be ollied fairly at this speed
      const fair = KINDS.filter(k => margin(MOVES.ollie, k, v) > .19), k = fair[Math.random() * fair.length | 0];
      blocks.push({ ...k, x: ahead() + 100 });
      next = v * (1.25 + Math.random() * Math.max(.35, 1.2 - t / 60));
    }
    let lift = 0;
    if (trick) {
      const { air, pop } = MOVES[trick.name], p = (t - trick.at) / air;
      if (p >= 1) land(); else lift = Math.sin(p * Math.PI) * pop;
    }
    for (const b of blocks) {
      if (b.done) continue;
      const near = Math.abs(b.x) < b.w / 2 + WHEELS;
      if (near && lift < b.h - FORGIVE) return crash(lift);
      if (near && trick) b.by = trick.name;
      if (b.x < -b.w / 2 - WHEELS) {
        b.done = true;
        const by = b.by || 'ollie', points = MOVES[by].points * combo(), was = combo();
        score += points; clears++;
        onScore(score, combo());
        onPop(by, points, was);
      }
    }
    blocks = blocks.filter(b => b.x > -900);
  }

  return {
    get active() { return state !== 'off'; },
    get state() { return state; },
    get view() { return { v, trick, blocks, score }; }, // for the console and tests
    press,
    open: begin, retry: begin,
    close() { state = 'off'; ctx?.close(); ctx = null; },
    sound(on) { // call from a tap or key press, or the browser keeps it silent
      if (!on) { ctx?.close(); ctx = null; return; }
      if (ctx) return;
      ctx = new AudioContext(); hit = noisePlayer(ctx);
      roll = hit('lowpass', 620, ctx.currentTime, 36000, .001);
      roll.g.gain.cancelScheduledValues(0); roll.g.gain.value = .0001;
      hum(state === 'riding' && !trick);
    },
    update(dt) {
      dt = Math.min(dt, .05); // a stutter slows the ride instead of skipping a ledge
      const { W, S } = rider.size, x = W * place();
      let move = {};
      if (state === 'ready') { t += dt; gone += START * dt; cracks = cracks.map(c => c - START * dt).map(c => c < -900 ? c + 900 + ahead() + 60 : c); }
      if (state === 'riding') ride(dt);
      if (trick && state === 'riding') move = rider.pose(trick.name, Math.min(1, (t - trick.at) / MOVES[trick.name].air), MOVES[trick.name].pop);
      else if (state !== 'bailed') {
        const c = cracks.find(d => d < 0 && d > -.14 * v); // jolt over each crack
        if (c) move.lift = Math.sin(c / (-.14 * v) * Math.PI) * 9;
      }
      if (state === 'bailed' || state === 'over') { // the board bounces back off it and lands on its grip
        bail += dt;
        const p = Math.min(1, bail / .62);
        move = { lift: fell * (1 - p) + Math.sin(p * Math.PI) * 120 + p * 2, dx: -80 * p, tilt: -p * Math.PI * 2, flip: Math.cos(p * Math.PI * 3), hand: fell + (60 - fell) * Math.min(1, bail / .25) };
        if (state === 'bailed' && bail > 1) { state = 'over'; onEnd(score, clears); }
      }
      rider.paint({
        x, scroll: gone * S, alpha: Math.min(1, t * 3 + .2), pump: Math.sin(t * 7) * 3,
        cracks: cracks.map(c => x + c * S), blocks: blocks.map(b => ({ ...b, x: x + b.x * S })), ...move,
      });
    },
  };
}
