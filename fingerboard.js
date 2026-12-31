// A fingerboard as a real 3D model: pressed deck with kicks and concave, trucks, bearings and wheels.
// Long side runs along x, grip faces +y, underside faces -y.
import * as THREE from 'three';

export const LENGTH = 3.2;
const WIDTH = 1.06, THICK = .085, KICK = .98, AXLE = .72, NX = 72, NZ = 12;

const halfWidth = (x, shape) => {
  const straight = LENGTH / 2 - WIDTH * .5, over = Math.max(0, Math.abs(x) - straight) / (LENGTH / 2 - straight);
  const round = WIDTH / 2 * Math.max(0, 1 - over ** 2.2) ** (1 / 2.2);
  return shape === 'cruiser' ? round * (.86 + .14 * Math.cos((x + .35) * 1.5)) * (x > 0 ? 1 - .22 * (x / (LENGTH / 2)) ** 2 : 1) : round;
};
const height = (x, z) => {
  const k = Math.max(0, Math.abs(x) - KICK);
  return .46 * (Math.sqrt(k * k + .04) - .2) + .07 * (z / (WIDTH / 2)) ** 2;
};

function surface(shape, under) {
  const pos = [], uv = [], index = [];
  for (let i = 0; i <= NX; i++) {
    const x = LENGTH / 2 * Math.sin(Math.PI * (i / NX - .5)), w = halfWidth(x, shape); // packed tighter at the round ends
    for (let j = 0; j <= NZ; j++) {
      const z = w * (j / NZ * 2 - 1);
      pos.push(x, height(x, z) - (under ? THICK : 0), z);
      uv.push(x / LENGTH + .5, z / WIDTH + .5);
      if (i < NX && j < NZ) {
        const a = i * (NZ + 1) + j, b = a + NZ + 1;
        index.push(...(under ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]));
      }
    }
  }
  return geometry(pos, uv, index);
}
function edge(shape) {
  const pos = [], uv = [], index = [], rim = [];
  for (const side of [1, -1]) for (let i = 0; i <= NX; i++) {
    const x = side * LENGTH / 2 * Math.sin(Math.PI * (i / NX - .5));
    rim.push([x, side * halfWidth(x, shape)]);
  }
  rim.forEach(([x, z], i) => {
    const y = height(x, z);
    pos.push(x, y, z, x, y - THICK, z);
    uv.push(0, 1, 0, 0);
    if (i < rim.length - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  return geometry(pos, uv, index);
}
function geometry(pos, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

// shapes shared by every board
const shapes = {};
const deck = shape => shapes[shape] ??= { top: surface(shape, false), under: surface(shape, true), edge: edge(shape) };
const across = g => g.rotateX(Math.PI / 2); // cylinders and lathes point along the axle
const tyre = across(new THREE.LatheGeometry([[.055, -.1], [.12, -.1], [.165, -.075], [.18, -.035], [.18, .035], [.165, .075], [.12, .1], [.055, .1]].map(p => new THREE.Vector2(...p)), 36));
const bearing = across(new THREE.CylinderGeometry(.075, .075, .17, 24));
const nut = across(new THREE.CylinderGeometry(.03, .03, .235, 6));
const axle = across(new THREE.CylinderGeometry(.022, .022, 1.02, 10));
const hanger = across(new THREE.CylinderGeometry(.062, .062, .56, 16));
const yoke = new THREE.CylinderGeometry(.07, .13, .17, 4).rotateY(Math.PI / 4);
const plate = new THREE.BoxGeometry(.46, .045, .32);
const bushing = new THREE.CylinderGeometry(.075, .075, .07, 18);
const screw = new THREE.CylinderGeometry(.02, .02, .014, 10);

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.repaint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.save(); paint(g, w, h); g.restore(); t.needsUpdate = true; };
  t.userData.repaint();
  return t;
}
const gripTexture = color => {
  const t = canvasTexture(256, 256, g => {
    g.fillStyle = color; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? '#0007' : '#ffffff3a'; g.fillRect(Math.random() * 256, Math.random() * 256, 1.3, 1.3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2);
  return t;
};
const plyTexture = color => canvasTexture(4, 70, g => // seven plies, one dyed
  ['#e8c48e', '#b98a52', '#e8c48e', color, '#e8c48e', '#b98a52', '#e8c48e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 10, 4, 10); }));

export function createFingerboard(spec) {
  const board = new THREE.Group(), body = deck(spec.shape || 'popsicle'), wheels = [];
  const art = spec.image ? new THREE.TextureLoader().load(spec.image) : canvasTexture(1536, 512, spec.paint);
  art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = 8;
  const mat = o => new THREE.MeshStandardMaterial(o);
  const metal = mat({ color: spec.trucks, metalness: .85, roughness: .34 }), steel = mat({ color: '#e4e4ec', metalness: .9, roughness: .25 });
  const rubber = mat({ color: spec.wheels, roughness: .42 });
  const put = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m;
  };
  put(board, body.top, mat({ map: gripTexture(spec.grip || '#1b1b20'), roughness: .95 }));
  put(board, body.under, mat({ map: art, roughness: .36 }));
  put(board, body.edge, mat({ map: plyTexture(spec.ply), roughness: .6 }));
  for (const end of [-1, 1]) {
    const x = end * AXLE, y = -THICK;
    put(board, plate, metal, x, y - .015);
    put(board, bushing, rubber, x, y - .07);
    put(board, yoke, metal, x, y - .13);
    put(board, hanger, metal, x, y - .23);
    put(board, axle, steel, x, y - .23);
    for (const side of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(x, y - .23, side * .4); board.add(w); wheels.push(w);
      put(w, tyre, rubber); put(w, bearing, steel); put(w, nut, steel);
      for (const dx of [-.17, .17]) put(board, screw, steel, x + dx, height(x + dx, .11) + .004, side * .11);
    }
  }
  board.userData = { wheels, repaint: () => art.userData.repaint?.() };
  return board;
}
