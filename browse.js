// Browse mode: clips float in a ring. Orbit and zoom the ring, pick one, then tumble that frame in any direction.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { tint } from './hue.js';
import { createSlab } from './slab.js';

const W = 2.25, H = 4, FOV = 45;
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;

export function createBrowse(renderer, textures, videos, clips, onChange, draw) {
  const dom = renderer.domElement;
  const scene = new THREE.Scene();
  // library backdrop: royalty-free aerial skate park (pexels.com/video/31716464), dimmed so the clips stand out
  const park = Object.assign(document.createElement('video'), { src: 'assets/skatepark.mp4', muted: true, loop: true, playsInline: true, preload: 'auto' });
  const sky = new THREE.VideoTexture(park);
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
  scene.backgroundIntensity = .3;
  // crop to fill the screen, like CSS object-fit: cover
  const cover = () => {
    const a = innerWidth / innerHeight / (16 / 9);
    sky.repeat.set(Math.min(1, a), Math.min(1, 1 / a));
    sky.offset.set((1 - sky.repeat.x) / 2, (1 - sky.repeat.y) / 2);
  };
  cover();
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, .05, 500);
  const controls = new OrbitControls(camera, dom);
  Object.assign(controls, { enableDamping: true, enablePan: false, enabled: false, autoRotateSpeed: .7 });

  const n = clips.length, R = Math.max(8, n * .7);
  const panels = clips.map((_, i) => {
    const face = tint(new THREE.MeshBasicMaterial({ map: textures[i] }), i);
    const m = createSlab(face, W, H, true); // video on front and back
    const a = i / n * Math.PI * 2;
    m.userData = { i, home: new THREE.Vector3(Math.sin(a) * R, i % 2 ? 2.3 : -2.3, Math.cos(a) * R), angle: a };
    m.position.copy(m.userData.home);
    m.rotation.y = a;
    scene.add(m);
    return m;
  });

  let active = false, selected = null, flight = null;
  const half = () => Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const libraryDistance = () => R + Math.max(11, (R + 1) / (half() * Math.max(camera.aspect, .9)));

  function fly(position, target, done) {
    controls.enabled = false;
    flight = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: position, t1: target, done };
  }
  const restore = () => panels.forEach(p => { p.visible = true; p.rotation.set(0, p.userData.angle, 0); });

  function showAll() {
    selected = null;
    restore();
    onChange(null);
    const dir = camera.position.clone().setY(0).normalize();
    fly(dir.multiplyScalar(libraryDistance()).setY(4), new THREE.Vector3(), () => {
      Object.assign(controls, { enableRotate: true, autoRotate: true, minDistance: 1, maxDistance: 90 });
    });
  }

  function select(i) {
    const p = panels[(i + n) % n], { home, angle } = p.userData;
    selected = p;
    restore();
    onChange(p.userData.i);
    videos[p.userData.i].currentTime = 0;
    const d = Math.max(H / .66, W / (.9 * camera.aspect)) / (2 * half());
    const at = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(d).add(home);
    controls.autoRotate = false;
    fly(at, home.clone(), () => {
      p.rotation.set(0, angle, 0);
      panels.forEach(o => o.visible = o === p); // one video at a time
      Object.assign(controls, { enableRotate: false, minDistance: .3, maxDistance: 70 });
    });
    flight.spin = p; // the chosen clip flips on its way to you
  }

  // drag tumbles the chosen frame around the screen's axes, so it turns any way, without stopping at the poles
  const q = new THREE.Quaternion(), axis = new THREE.Vector3(), ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const fingers = new Map();
  let travelled = 0;
  const hit = e => {
    mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(panels, false)[0]?.object;
  };
  dom.addEventListener('pointerdown', e => {
    if (!active) return;
    if (!fingers.size) travelled = 0; else travelled = 99; // a pinch is never a click
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    controls.autoRotate = false;
  });
  dom.addEventListener('pointermove', e => {
    if (!active) return;
    const last = fingers.get(e.pointerId);
    if (!last) { dom.style.cursor = !selected && hit(e) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    travelled += Math.hypot(dx, dy);
    if (!selected || flight || fingers.size > 1) return;
    for (const [column, amount] of [[1, dx], [0, dy]]) {
      axis.setFromMatrixColumn(camera.matrixWorld, column);
      selected.quaternion.premultiply(q.setFromAxisAngle(axis, amount * .01));
    }
  });
  const lift = e => {
    if (!active || !fingers.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && !selected && !flight && travelled < 8) {
      const p = hit(e);
      if (p) select(p.userData.i);
    }
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);

  return {
    get active() { return active; },
    open() {
      active = true;
      park.play().catch(() => {});
      camera.position.set(0, 14, libraryDistance() * 1.6);
      controls.target.set(0, 0, 0);
      showAll();
    },
    close() { park.pause(); active = false; selected = null; flight = null; controls.enabled = false; fingers.clear(); dom.style.cursor = ''; },
    showAll,
    step: d => select((selected ? selected.userData.i : d > 0 ? -1 : 0) + d),
    reset: () => selected ? select(selected.userData.i) : showAll(),
    back() { if (!selected) return false; showAll(); return true; },
    resize() { cover(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); },
    update(dt) {
      if (flight) {
        flight.t = Math.min(1, flight.t + dt / 1.1);
        camera.position.lerpVectors(flight.p0, flight.p1, ease(flight.t));
        controls.target.lerpVectors(flight.t0, flight.t1, ease(flight.t));
        camera.lookAt(controls.target);
        if (flight.spin) flight.spin.rotation.y = flight.spin.userData.angle + ease(flight.t) * Math.PI * 2;
        if (flight.t === 1) { const { done } = flight; flight = null; controls.enabled = true; done(); }
      } else controls.update(dt);
      draw(scene, camera);
    },
  };
}
