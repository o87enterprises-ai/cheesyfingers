// Shop mode: a wall of the site's blocks with a fingerboard turning in each. Open one and its tile swallows
// the screen, leaving the board free to tumble any way you drag it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createSlab, DEPTH } from './slab.js';
import { createFingerboard, LENGTH } from './fingerboard.js';

const W = 1.95, H = 3, GAP = .22, FOV = 45, TOP = 118, BOTTOM = 84; // pixels kept clear for the title and buttons
const FACE = [480, 750], FRONT = 3.4; // where an opened board floats
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pose = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
const UPRIGHT = pose(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)); // nose up, graphic to the front
const turned = (q, x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)).multiply(q);
const SHOWN = turned(pose(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)), -.42, .4, .14);

export function createShop(renderer, boards, onChange, draw) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dom = renderer.domElement, scene = new THREE.Scene();
  scene.background = new THREE.Color('#07070a');
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 200);
  const key = new THREE.DirectionalLight('#fff1d6', 2.2); key.position.set(-4, 6, 9);
  scene.add(key);
  const wall = new THREE.Group(); scene.add(wall);
  let items = [];

  function face(spec) { // what's printed on the tile behind the board
    const c = document.createElement('canvas'); [c.width, c.height] = FACE;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.userData.repaint = named => {
      const g = c.getContext('2d'), [w, h] = FACE, y = h * (named ? .42 : .5);
      const glow = g.createRadialGradient(w / 2, y, 0, w / 2, y, named ? h * .62 : 190); // a tighter spotlight once opened
      glow.addColorStop(0, spec.glow); glow.addColorStop(1, '#07070a');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      t.needsUpdate = true;
      if (!named) return;
      g.textAlign = 'center'; g.font = "400 62px 'Metal Mania', serif"; g.fillStyle = '#ffb81c';
      g.fillText(spec.name, w / 2, h - 44, w - 50);
    };
    t.userData.repaint(true);
    return t;
  }

  function stock() { // built on the first visit, so the landing page doesn't pay for it
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = .75;
    pmrem.dispose();
    items = boards.map((spec, i) => {
      const print = face(spec), slab = createSlab(new THREE.MeshBasicMaterial({ map: print }), W, H), board = createFingerboard(spec);
      slab.userData.i = i;
      wall.add(slab, board);
      return { i, slab, board, print, home: new THREE.Vector3(), angle: i * .8, speed: .5, lit: 0 };
    });
    // the name font may land after the first paint
    document.fonts.load("62px 'Metal Mania'").then(() => items.forEach(t => { t.print.userData.repaint(t !== selected); t.board.userData.repaint(); }));
  }

  let active = false, selected = null, open = 0, opening = false, hover = null, view = {}, clock = 0, flip = 0, turns = 1, sway = 0;
  let zoom = 1, touched = false;
  const facing = SHOWN.clone(), spin = new THREE.Vector2(), q = new THREE.Quaternion(), axis = new THREE.Vector3();

  // the column count that gives the biggest tiles, and the distance that fits them between title and buttons
  function layout() {
    const n = items.length, room = Math.max(160, innerHeight - TOP - BOTTOM), wide = innerWidth * .94;
    let best = { px: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), px = Math.min(wide / (cols * (W + GAP)), room / (rows * (H + GAP)));
      if (px > best.px) best = { px, cols, rows };
    }
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), d = innerHeight / best.px / (2 * tan);
    camera.aspect = innerWidth / innerHeight;
    camera.position.set(0, 0, d + 1); // +1: the boards stand proud of the tiles
    view = { d, tan };
    items.forEach((t, i) => {
      const row = i / best.cols | 0, inRow = Math.min(best.cols, n - row * best.cols);
      t.home.set((i % best.cols - (inRow - 1) / 2) * (W + GAP), ((best.rows - 1) / 2 - row) * (H + GAP) + (BOTTOM - TOP) / 2 / best.px, 0);
    });
  }

  function show(i) {
    const next = items[(i + items.length) % items.length], jump = !!selected;
    selected?.print.userData.repaint(true);
    selected = next; opening = true;
    if (!jump) open = 0; // stepping between boards stays inside the tile
    next.print.userData.repaint(false);
    flip = 1; turns = 1;
    reset();
    onChange(next.i);
  }
  function showAll() {
    selected?.print.userData.repaint(true);
    opening = false; zoom = 1; spin.set(0, 0);
    dom.style.cursor = '';
    onChange(null);
  }
  function reset() { zoom = 1; touched = false; sway = 0; spin.set(0, 0); facing.copy(SHOWN); }
  function turn(dx, dy) { // around the screen's axes, so it never sticks at the poles
    facing.premultiply(q.setFromAxisAngle(axis.set(0, 1, 0), dx)).premultiply(q.setFromAxisAngle(axis.set(1, 0, 0), dy));
  }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), fingers = new Map();
  let travelled = 0, pinch = 0;
  const hit = e => {
    mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    ray.setFromCamera(mouse, camera);
    const found = ray.intersectObjects(items.map(t => t.slab), false)[0];
    return found ? items[found.object.userData.i] : null;
  };
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const zoomBy = f => { zoom = clamp(zoom * f, .7, 5); };
  dom.addEventListener('pointerdown', e => {
    if (!active) return;
    travelled = fingers.size ? 99 : 0; // a pinch is never a click
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) pinch = spread();
    if (opening) { touched = true; spin.set(0, 0); dom.style.cursor = 'grabbing'; }
  });
  addEventListener('pointermove', e => {
    if (!active) return;
    const last = fingers.get(e.pointerId);
    if (!last) {
      hover = !opening && e.target === dom && e.pointerType === 'mouse' ? hit(e) : null;
      dom.style.cursor = opening ? 'grab' : hover ? 'pointer' : '';
      return;
    }
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    travelled += Math.hypot(dx, dy);
    if (!opening) return;
    if (fingers.size === 2) { const now = spread(); zoomBy(now / (pinch || now)); pinch = now; }
    if (fingers.size === 1) { spin.set(dx, dy).multiplyScalar(.009 / Math.sqrt(zoom)); turn(spin.x, spin.y); spin.multiplyScalar(60); }
  });
  const lift = e => {
    if (!active || !fingers.delete(e.pointerId)) return;
    if (opening) dom.style.cursor = 'grab';
    if (e.type === 'pointerup' && !opening && open < .3 && travelled < 8) { const t = hit(e); if (t) show(t.i); }
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  dom.addEventListener('wheel', e => { if (active && opening) { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0015)); } }, { passive: false });

  const at = new THREE.Vector3(), upright = new THREE.Quaternion(), roll = new THREE.Quaternion();
  return {
    get active() { return active; },
    open() {
      if (!items.length) stock();
      active = true; selected = null; open = 0; clock = 0;
      layout(); showAll();
    },
    close() { active = false; opening = false; hover = null; fingers.clear(); dom.style.cursor = ''; },
    showAll, reset,
    step: d => show((opening ? selected.i : d > 0 ? -1 : 0) + d),
    flip() { // a kickflip and a half, so it lands with the other side showing
      if (!opening || flip) return;
      flip = 1; turns = 1.5;
      facing.multiply(q.setFromAxisAngle(axis.set(1, 0, 0), Math.PI));
    },
    back() { if (!opening) return false; showAll(); return true; },
    resize() { if (items.length) layout(); },
    update(dt) {
      clock += dt;
      open = clamp(open + (opening ? 1 : -1) * dt / (calm ? .01 : .8));
      if (!opening && open === 0) selected = null;
      flip = calm ? 0 : Math.max(0, flip - dt / .75);
      const k = ease(open);
      if (opening && !fingers.size) { // coast after a flick; sway until touched
        turn(spin.x * dt + (touched || calm ? 0 : dt * .35 * Math.cos(sway += dt * .7)), spin.y * dt);
        spin.multiplyScalar(Math.exp(-dt * 2.6));
      }
      // an opened board spans most of the narrower side
      const depth = view.d + 1 - FRONT, tall = 2 * depth * view.tan;
      const size = Math.min(tall * camera.aspect * .8, tall * .8) / LENGTH, back = FRONT - size * LENGTH / 2 - .6;
      const cover = 2 * (view.d + 1 - back) * view.tan * Math.max(1 / H, camera.aspect / W) * 1.6;
      for (const t of items) {
        const { slab, board } = t, mine = t === selected, land = clamp((clock - .1 - t.i * .07) / .35), punch = calm ? 0 : (1 - land) ** 2;
        t.lit += ((t === hover ? 1 : 0) - t.lit) * Math.min(1, dt * 9);
        if (!calm) t.angle += dt * (.55 + t.lit * 2.2);
        const shown = (calm || land > 0) && (mine || k < .7), shrink = mine ? 1 : clamp(1 - k * 1.45, .001);
        slab.visible = board.visible = shown;
        slab.position.copy(t.home); slab.position.z = punch * 1.6 + t.lit * .25;
        slab.rotation.set(calm ? 0 : .05 * Math.cos(clock * .45 + t.i), (calm ? 0 : .09 * Math.sin(clock * .55 + t.i * .8)) + punch * 1.4, 0);
        slab.scale.setScalar(shrink * (1 + punch * .12));
        // board stands in front of its tile, leaning with it
        const s = H * .7 / LENGTH;
        at.set(0, .16, DEPTH / 2 + .42).applyEuler(slab.rotation).multiplyScalar(shrink);
        board.position.copy(slab.position).add(at);
        board.quaternion.copy(slab.quaternion).multiply(roll.setFromAxisAngle(axis.set(0, 0, 1), -.2))
          .multiply(roll.setFromAxisAngle(axis.set(0, 1, 0), t.angle)).multiply(UPRIGHT);
        board.scale.setScalar(s * shrink * (1 + punch * .3));
        slab.userData.light(.85 + t.lit * .25 + punch * .9);
        if (mine) {
          slab.position.lerp(at.set(0, 0, back), k);
          slab.quaternion.slerp(roll.identity(), k);
          slab.scale.setScalar(THREE.MathUtils.lerp(slab.scale.x, cover, k ** 2));
          slab.scale.z = 1; // only the face grows, or its bulk would swallow the board
          upright.copy(facing);
          const f = ease(1 - flip); // a kickflip about the long side
          if (flip) upright.multiply(roll.setFromAxisAngle(axis.set(1, 0, 0), (f - 1) * turns * Math.PI * 2));
          board.position.lerp(at.set(0, Math.sin(f * Math.PI) * .35 * size * (flip ? 1 : 0), FRONT), k);
          board.quaternion.slerp(upright, k);
          board.scale.setScalar(THREE.MathUtils.lerp(board.scale.x, size, k));
        }
        board.userData.wheels.forEach(w => { w.rotation.z -= dt * (calm ? 0 : 1.5 + (mine ? spin.length() * 2 + flip * 20 : t.lit * 8)); });
      }
      camera.zoom += (zoom - camera.zoom) * Math.min(1, dt * 12);
      camera.updateProjectionMatrix();
      draw(scene, camera);
    },
  };
}
