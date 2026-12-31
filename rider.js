// Side-scroller opener: a hand rides a fingerboard along a ledge. Drawing and sound share the beats below.
export const APPROACH = 3.2, FILL = 5;
export const CRACKS = [];
for (let s = .5; s < APPROACH - .25; s += .65 - s * .12) CRACKS.push(s);
export const AIR = .5; // seconds from pop to landing
export const TRICKS = [
  { land: APPROACH + .32, name: 'ollie' },
  { land: APPROACH + 1.9, name: 'kickflip' },
  { land: APPROACH + 3.4, name: 'shuvit' },
  { land: APPROACH + 4.7, name: 'kickflip' },
];

const INK = '#07070a', CHEESE = '#ffb81c';

// speckle tile: pores on skin, grit on grip tape and concrete
function speckle(dark, light) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = i % 3 ? dark : light;
    x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random(), 1 + Math.random());
  }
  return c;
}

export function createRider(canvas) {
  const g = canvas.getContext('2d');
  let W, H, S;
  function resize() {
    const d = Math.min(devicePixelRatio, 1.5); // redrawn and re-uploaded every frame, so capped
    W = innerWidth; H = innerHeight; S = Math.min(1.5, Math.max(.6, Math.min(W / 760, H / 620)));
    canvas.width = W * d; canvas.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  const smooth = x => x * x * (3 - 2 * x);
  // where the board is on screen: rolls in, cruises, rolls out as the wall completes
  function riderX(t) {
    const inP = Math.min(1, t / APPROACH), out = Math.max(0, t - (APPROACH + FILL - .5));
    return W * (-.15 + .53 * (1 - (1 - inP) ** 2)) + W * out * out * 1.6;
  }
  const speed = () => 320 * S;
  // world position that sits under the board at time `at`
  const world = at => riderX(at) + speed() * at;

  const pores = g.createPattern(speckle('#6b2f1a30', '#ffe4d028'), 'repeat');
  const grit = g.createPattern(speckle('#000c', '#ffffff55'), 'repeat');
  const stone = g.createPattern(speckle('#0007', '#ffffff1c'), 'repeat');
  const off = document.createElement('canvas'), h = off.getContext('2d'); // the hand is painted here, then stamped
  const HW = 340, HH = 330, HX = 170, HY = 312;

  const fillGrad = (x, stops, x0, y0, x1, y1) => {
    const gr = x.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
    x.fillStyle = gr;
    return gr;
  };
  const blot = (x, cx, cy, r, color) => {
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, color); gr.addColorStop(1, color.slice(0, 7) + '00');
    x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  };

  // one tapered, rounded length of flesh: [x, y, radius] to [x, y, radius], lit from the upper left
  function limb([ax, ay, ar], [bx, by, br], tone = 0) {
    const a = Math.atan2(by - ay, bx - ax), spread = Math.acos((ar - br) / Math.max(Math.hypot(bx - ax, by - ay), Math.abs(ar - br) + 1));
    const shape = new Path2D();
    shape.arc(ax, ay, ar, a + spread, a - spread + Math.PI * 2);
    shape.arc(bx, by, br, a - spread, a + spread);
    shape.closePath();
    let nx = -Math.sin(a), ny = Math.cos(a);
    if (nx + ny > 0) { nx = -nx; ny = -ny; } // point the normal toward the light
    const mx = (ax + bx) / 2, my = (ay + by) / 2, r = Math.max(ar, br);
    target.save();
    fillGrad(target, tone ? ['#b9805f', '#a86c4c', '#80492f', '#54291a'] : ['#dca282', '#f2c4a4', '#cd8a66', '#86482e'],
      mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
    target.fill(shape);
    target.clip(shape);
    target.fillStyle = pores; target.fill(shape);
    target.restore();
  }

  function finger(joints, tone) {
    h.save();
    h.shadowColor = '#0008'; h.shadowBlur = 9; h.shadowOffsetY = 3;
    h.drawImage(layer(() => joints.slice(1).forEach((j, i) => limb(joints[i], j, tone))), -HX, -HY, HW, HH);
    h.restore();
    for (const [x, y, r] of joints.slice(1, -1)) { // flushed knuckle with creases
      blot(h, x, y, r * 1.1, '#b8503866');
      h.strokeStyle = '#6e341f66'; h.lineWidth = 1.2;
      for (const o of [-3, 2]) { h.beginPath(); h.moveTo(x - r * .6, y + o); h.quadraticCurveTo(x, y + o + 4, x + r * .6, y + o - 1); h.stroke(); }
    }
  }
  const spare = document.createElement('canvas'), s2 = spare.getContext('2d');
  function layer(paint) { // paint limbs onto their own sheet so a finger casts one shadow, not one per joint
    spare.width = off.width; spare.height = off.height;
    const k = off.width / HW;
    s2.setTransform(k, 0, 0, k, HX * k, HY * k);
    const main = target; target = s2; paint(); target = main;
    return spare;
  }
  let target = h;

  function nail(x, y, lean) {
    h.save(); h.translate(x, y); h.rotate(lean);
    fillGrad(h, ['#f6cfc0', '#e39a8a', '#c9776a'], -8, -11, 8, 12);
    h.beginPath(); h.ellipse(0, 0, 7.5, 11, 0, 0, 7); h.fill();
    h.strokeStyle = '#8d4a3666'; h.lineWidth = 1; h.stroke();
    h.fillStyle = '#ffffff88'; h.beginPath(); h.ellipse(-2.5, -4, 1.8, 4, 0, 0, 7); h.fill();
    h.restore();
  }

  function paintHand(lift, pump) {
    const k = Math.min(devicePixelRatio, 2) * S;
    if (off.width !== Math.round(HW * k)) { off.width = HW * k; off.height = HH * k; }
    h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, off.width, off.height);
    h.setTransform(k, 0, 0, k, HX * k, HY * k);
    // fingers first, then the palm over their roots so they grow out of it
    finger([[30, -168, 21], [66, -128, 16], [58, -96, 11]], 1);
    finger([[20, -172, 22], [52, -138, 17], [42, -108, 12]], 1);
    finger([[-28, -162, 21], [-60, -124, 17], [-56, -82 - pump, 12]]);
    finger([[-19, -128, 21], [-47 - pump, -74, 17], [-42, -40, 14], [-35, -13, 12.5]]);
    finger([[20, -126, 22], [50 + pump, -70, 17.5], [43, -38, 14.5], [34, -13, 13]]);
    const palm = layer(() => { limb([-44, -292, 38], [-6, -196, 33]); limb([-6, -196, 36], [2, -146, 43]); });
    s2.globalCompositeOperation = 'destination-out'; // melt the lower edge into the finger roots
    fillGrad(s2, ['#0000', '#000f'], 0, -132, 0, -101);
    s2.fillRect(-HX, -132, HW, 140);
    s2.globalCompositeOperation = 'source-over';
    h.drawImage(palm, -HX, -HY, HW, HH);
    blot(h, -2, -162, 46, '#f7d0b455');
    for (const x of [-20, 20]) { blot(h, x, -130, 20, '#b8503855'); }
    h.strokeStyle = '#ffe0c844'; h.lineWidth = 3; // tendons
    for (const x of [-18, 16]) { h.beginPath(); h.moveTo(x * .25, -200); h.lineTo(x, -134); h.stroke(); }
    nail(-36, -18, .28); nail(35, -18, -.28);
    // no sleeve: the forearm just dissolves into the dark
    h.globalCompositeOperation = 'destination-out';
    fillGrad(h, ['#000f', '#0000'], 0, -296, 0, -196);
    h.fillRect(-HX, -HY, HW, HY - 196);
    h.globalCompositeOperation = 'source-over';
    g.drawImage(off, -HX, -HY - lift, HW, HH);
  }

  function wheel(x, roll, far) {
    const y = far ? 13 : 19, r = far ? 9 : 11.5;
    const gr = g.createRadialGradient(x - r * .35, y - r * .4, 1, x, y, r);
    gr.addColorStop(0, far ? '#b8862a' : '#ffe9a8'); gr.addColorStop(.55, far ? '#8a6215' : CHEESE); gr.addColorStop(1, '#6b4800');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = far ? '#444' : '#d9d9e2'; g.beginPath(); g.arc(x, y, r * .34, 0, 7); g.fill();
    g.strokeStyle = '#333'; g.lineWidth = 1.4; g.beginPath(); // bearing marks turn as it rolls
    for (const a of [roll, roll + 2.1, roll + 4.2]) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .32, y + Math.sin(a) * r * .32); }
    g.stroke();
  }

  function deck(lift, thick) { // the board's long outline, kicktails up, offset by `lift` and `thick`
    const p = new Path2D();
    p.moveTo(-96, -19 - lift); p.quadraticCurveTo(-80, -4 - lift, -62, -3 - lift);
    p.lineTo(62, -3 - lift); p.quadraticCurveTo(80, -4 - lift, 96, -19 - lift);
    p.quadraticCurveTo(101, -18 - lift + thick / 2, 95, -19 - lift + thick);
    p.quadraticCurveTo(80, -4 - lift + thick, 62, -3 - lift + thick);
    p.lineTo(-62, -3 - lift + thick); p.quadraticCurveTo(-80, -4 - lift + thick, -95, -19 - lift + thick);
    p.quadraticCurveTo(-101, -18 - lift + thick / 2, -96, -19 - lift);
    return p;
  }

  function board(flip, spin, tilt, roll) {
    g.save();
    g.rotate(tilt);
    g.scale(Math.abs(spin) < .1 ? .1 : spin, Math.abs(flip) < .1 ? .1 : flip);
    for (const x of [-52, 52]) wheel(x + 9, roll, true);
    for (const x of [-52, 52]) { // metal trucks
      fillGrad(g, ['#f4f4fa', '#9a9aa8', '#4c4c58'], 0, 2, 0, 18);
      g.beginPath(); g.moveTo(x - 17, 3); g.lineTo(x + 17, 3); g.lineTo(x + 7, 11); g.lineTo(x + 5, 20); g.lineTo(x - 5, 20); g.lineTo(x - 7, 11); g.fill();
    }
    // seven-ply maple edge, grip tape seen slightly from above
    fillGrad(g, ['#e8c48e', '#b98a52', '#e8c48e', '#8f5f30', '#e8c48e', '#b98a52', '#e8c48e'], 0, -3, 0, 8);
    g.fill(deck(0, 11));
    g.fillStyle = flip < 0 ? CHEESE : '#1b1b20'; g.fill(deck(9, 10));
    if (flip < 0) { // printed underside
      g.strokeStyle = INK; g.lineWidth = 2.5;
      for (let x = -54; x < 60; x += 22) { g.beginPath(); g.arc(x, -7, 3.5, 0, 7); g.stroke(); }
    } else { g.fillStyle = grit; g.fill(deck(9, 10)); }
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.stroke(deck(9, 10));
    for (const x of [-60, -46, 46, 60]) { g.fillStyle = '#c9c9d2'; g.beginPath(); g.arc(x, -7, 1.7, 0, 7); g.fill(); }
    for (const x of [-52, 52]) wheel(x, roll, false);
    g.restore();
  }

  // things to clear, `x` in pixels, `w` and `h` in board units. The opener only uses the ledge.
  function obstacle({ x, w, h: tall, kind = 'ledge' }, ground) {
    const left = x - w / 2 * S, top = ground - tall * S;
    if (kind === 'cheese') { // a wedge with holes
      const wedge = new Path2D();
      wedge.moveTo(left, ground); wedge.lineTo(left + w * .12 * S, top + tall * .45 * S);
      wedge.lineTo(left + w * .8 * S, top); wedge.lineTo(left + w * S, top + tall * .2 * S); wedge.lineTo(left + w * S, ground); wedge.closePath();
      fillGrad(g, ['#ffe08a', CHEESE, '#a87208'], 0, top, 0, ground); g.fill(wedge);
      g.save(); g.clip(wedge);
      for (const [cx, cy, r] of [[.3, .72, .11], [.62, .42, .13], [.86, .78, .15], [.55, .92, .08]]) {
        g.fillStyle = '#8a5f00'; g.beginPath(); g.arc(left + w * cx * S, top + tall * cy * S, w * r * S, 0, 7); g.fill();
        g.fillStyle = '#c98d0c'; g.beginPath(); g.arc(left + (w * cx + 1.5) * S, top + (tall * cy + 2) * S, w * r * .82 * S, 0, 7); g.fill();
      }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 2; g.stroke(wedge);
      return;
    }
    fillGrad(g, ['#8d8d98', '#3c3c45'], 0, top, 0, ground); g.fillRect(left, top, w * S, tall * S);
    g.fillStyle = stone; g.fillRect(left, top, w * S, tall * S);
    if (kind === 'stack') { g.fillStyle = INK; g.fillRect(left, top + tall / 2 * S, w * S, 2.5 * S); }
    g.fillStyle = CHEESE; g.fillRect(left, top, w * S, 6 * S);
  }

  // paints one frame on black. The opener's timeline and the game both feed this.
  // x: board on screen, scroll: ground travelled (both pixels); lift, dx: board units
  function paint({ x, scroll, alpha = 1, cracks = [], blocks = [], lift = 0, flip = 1, spin = 1, tilt = 0, pump = 0, dx = 0, hand = lift }) {
    g.globalAlpha = 1;
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    const ground = H * .82;
    g.globalAlpha = alpha;

    // platform
    const shade = g.createLinearGradient(0, ground - 200 * S, 0, H);
    shade.addColorStop(0, '#0000'); shade.addColorStop(.6, '#000c');
    g.fillStyle = shade; g.fillRect(0, ground - 200 * S, W, H);
    fillGrad(g, ['#4a4a52', '#2b2b31', '#101014'], 0, ground, 0, H); g.fillRect(0, ground, W, H - ground);
    g.save(); g.translate(-(scroll % 128), 0); g.fillStyle = stone; g.fillRect(0, ground, W + 128, H - ground); g.restore();
    g.fillStyle = CHEESE; g.fillRect(0, ground, W, 6 * S);
    g.fillStyle = '#17171c';
    for (let d = -(scroll % 90); d < W; d += 90) g.fillRect(d, ground + 28 * S, 46, 8 * S);
    g.strokeStyle = INK; g.lineWidth = 5;
    for (const c of cracks) { g.beginPath(); g.moveTo(c, ground); g.lineTo(c - 8 * S, ground + 16 * S); g.lineTo(c + 3 * S, ground + 34 * S); g.stroke(); }
    for (const b of blocks) obstacle(b, ground);

    // soft contact shadow, tighter the closer the wheels are to the ground
    g.save(); g.translate(x + dx * S, ground + 3 * S); g.scale(1, .12);
    blot(g, 0, 0, Math.max(1, 120 - lift * .35) * S, '#000000cc');
    g.restore();

    g.translate(x, ground - 30.5 * S);
    g.scale(S, S);
    g.save(); g.translate(dx, -lift); board(flip, spin, tilt, scroll / 14); g.restore();
    paintHand(hand + (flip !== 1 || spin !== 1 ? 26 : 0) + 9, pump);
    const d = Math.min(devicePixelRatio, 1.5);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.globalAlpha = 1;
  }

  // the board's pose `p` = 0..1 through a trick
  function pose(name, p, height = 130) {
    const turn = Math.cos(smooth(p) * Math.PI * 2);
    return {
      lift: Math.sin(p * Math.PI) * height, tilt: -Math.sin(p * Math.PI * 2) * .35,
      flip: name === 'kickflip' ? turn : 1, spin: name === 'shuvit' ? turn : 1,
    };
  }

  // the opener at `t` seconds; returns false outside the intro
  function draw(t) {
    const end = APPROACH + FILL + .6;
    if (t < 0 || t > end) return false;
    const scroll = speed() * t;
    let move = { lift: 0 };
    for (const trick of TRICKS) {
      const p = (t - (trick.land - AIR)) / AIR;
      if (p > 0 && p < 1) move = pose(trick.name, p);
    }
    for (const at of CRACKS) { // jolt over each crack
      const since = t - at;
      if (since > 0 && since < .14) move.lift += Math.sin(since / .14 * Math.PI) * 9;
    }
    paint({
      x: riderX(t), scroll, alpha: Math.min(1, t * 3, (end - t) / .6), pump: Math.sin(t * 7) * 3,
      cracks: CRACKS.map(at => world(at) - scroll),
      // a little ledge to clear under each trick
      blocks: TRICKS.map(trick => ({ x: world(trick.land - AIR / 2) - scroll, w: 68, h: 34 })),
      ...move,
    });
    return true;
  }
  return { draw, paint, pose, get size() { return { W, H, S }; } };
}
