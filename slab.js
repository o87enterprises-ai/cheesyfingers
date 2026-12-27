// A clip as a solid object: a thick block with shaded sides, a bevelled cheese frame and the video set into it.
import * as THREE from 'three';

export const DEPTH = .32;
const BORDER = .075;

// bevel painted once: lit from the top left, shadowed bottom right, dark lip around the screen
const bevel = (() => {
  const c = document.createElement('canvas'); c.width = 180; c.height = 320;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 180, 320);
  gr.addColorStop(0, '#ffe08a'); gr.addColorStop(.45, '#ffb81c'); gr.addColorStop(1, '#8a5f00');
  g.fillStyle = gr; g.fillRect(0, 0, 180, 320);
  g.lineWidth = 2; g.strokeStyle = '#fff3c4'; g.strokeRect(1, 1, 178, 318);
  g.lineWidth = 4; g.strokeStyle = '#1a1200'; g.strokeRect(8, 8, 164, 304);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

// no lights in the scene, so each side gets its own shade: right, left, top, bottom
const SIDES = ['#8c6000', '#c98d0c', '#ffd766', '#553a00'];

export function createSlab(videoMaterial, w, h, backVideo = false) {
  const mats = SIDES.map(color => new THREE.MeshBasicMaterial({ color }));
  const front = new THREE.MeshBasicMaterial({ map: bevel });
  mats.push(front, front);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, DEPTH), mats);
  const screen = new THREE.PlaneGeometry(w - BORDER * 2, h - BORDER * 2);
  for (const side of backVideo ? [1, -1] : [1]) {
    const face = new THREE.Mesh(screen, videoMaterial);
    face.position.z = side * (DEPTH / 2 + .003);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    slab.add(face);
  }
  const all = [...new Set([...mats, videoMaterial])], base = all.map(m => m.color.clone());
  slab.userData.light = v => all.forEach((m, i) => m.color.copy(base[i]).multiplyScalar(v));
  slab.userData.dispose = () => { all.forEach(m => m.dispose()); slab.geometry.dispose(); screen.dispose(); };
  return slab;
}
