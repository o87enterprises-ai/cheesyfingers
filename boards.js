// Fingerboards shown in the shop. Swap in the real line-up here.
//   name, info   shown when a board is opened
//   price, url   optional: a price to show, and where the button goes (default: ask on Instagram)
//   paint        draws the underside graphic on a 1536x512 canvas (nose to the right), or
//   image        a picture file to use instead, same 3:1 shape
//   wheels, trucks, ply, grip, glow   colours; shape: 'popsicle' (default) or 'cruiser'
const INK = '#07070a', CHEESE = '#ffb81c', BONE = '#f3e9d2';
const W = 1536, H = 512;

// repeatable scatter, so a board looks the same on every visit
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const fill = (g, color) => { g.fillStyle = color; g.fillRect(0, 0, W, H); };
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function word(g, text, size, color, edge, x = W / 2, y = H / 2) {
  g.font = `400 ${size}px 'Metal Mania', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * .14; g.strokeStyle = edge; g.strokeText(text, x, y, W * .74);
  g.fillStyle = color; g.fillText(text, x, y, W * .74);
}
function drips(g, color, depth, seed) { // melted edge hanging from the top
  const r = dice(seed);
  g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, depth);
  for (let x = 0; x < W;) {
    const w = 46 + r() * 50, d = depth + 30 + r() * 170;
    g.lineTo(x, depth); g.lineTo(x, d - w / 2); g.arc(x + w / 2, d - w / 2, w / 2, Math.PI, 0, true); g.lineTo(x + w, depth + 20);
    g.arc(x + w + 16, depth + 20, 16, Math.PI, 0); x += w + 32;
  }
  g.lineTo(W, 0); g.fill();
}
function grain(g, base, line, seed) {
  const r = dice(seed);
  fill(g, base); g.strokeStyle = line;
  for (let i = 0; i < 70; i++) {
    const y = r() * H, bend = (r() - .5) * 50;
    g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + bend, W * .7, y - bend, W, y); g.stroke();
  }
}

export default [
  {
    name: 'The Meltdown', info: 'BLACK GRIP · CHEESE WHEELS · RAW TRUCKS', glow: '#6b4500',
    wheels: CHEESE, trucks: '#d5d5de', ply: '#ffb81c',
    paint(g) { fill(g, '#15110a'); word(g, 'Cheesy Fingers', 210, BONE, INK, W / 2, H * .62); drips(g, '#b87c08', 44, 7); drips(g, CHEESE, 26, 7); },
  },
  {
    name: 'Swiss Miss', info: 'BLACK GRIP · BONE WHEELS · BLACK TRUCKS', glow: '#5c4a10',
    wheels: BONE, trucks: '#34343c', ply: '#d94a2b',
    paint(g) {
      const r = dice(41); fill(g, '#ffd35a');
      for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, s = 18 + r() * 62; dot(g, x, y, s, '#c98d0c'); dot(g, x + 5, y + 7, s * .88, '#8a5f00'); }
    },
  },
  {
    name: 'Hazard Pay', info: 'BLACK GRIP · BLACK WHEELS · RAW TRUCKS', glow: '#59400a',
    wheels: '#26262c', trucks: '#d5d5de', ply: '#1b1b20',
    paint(g) {
      fill(g, CHEESE); g.fillStyle = INK;
      for (let x = -H; x < W + H; x += 150) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H, 0); g.lineTo(x + H + 75, 0); g.lineTo(x + 75, H); g.fill(); }
      g.fillRect(W * .24, H * .28, W * .52, H * .44); word(g, 'Drop In', 200, CHEESE, INK);
    },
  },
  {
    name: 'Blue Cheese', info: 'BLACK GRIP · BLUE WHEELS · RAW TRUCKS', glow: '#173a5e',
    wheels: '#3b7fc4', trucks: '#d5d5de', ply: '#3b7fc4',
    paint(g) {
      const r = dice(99); fill(g, '#efe8d3'); g.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        let x = r() * W, y = r() * H, a = r() * 7; g.strokeStyle = ['#2d5f97', '#5b8fc0', '#1c3f69'][i % 3]; g.lineWidth = 3 + r() * 15; g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 9; j++) { a += (r() - .5) * 1.7; x += Math.cos(a) * 32; y += Math.sin(a) * 32; g.lineTo(x, y); } g.stroke();
      }
    },
  },
  {
    name: 'Smoked Gouda', info: 'BLACK GRIP · AMBER WHEELS · BRASS TRUCKS · CRUISER SHAPE', glow: '#4e2a10', shape: 'cruiser',
    wheels: '#c9701c', trucks: '#c79a4a', ply: '#8f5f30',
    paint(g) { grain(g, '#b5793f', '#6e431d66', 17); word(g, 'Since', 170, '#3b1f0b', '#b5793f', W / 2, H * .34); word(g, '2003', 200, '#3b1f0b', '#b5793f', W / 2, H * .68); },
  },
  {
    name: 'Pepper Jack', info: 'RED GRIP · RED WHEELS · BLACK TRUCKS', glow: '#5a1a12',
    wheels: '#d8321f', trucks: '#34343c', ply: '#d8321f', grip: '#6e1c14',
    paint(g) {
      const r = dice(5); fill(g, '#fff0c2');
      for (let i = 0; i < 230; i++) {
        g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 7); g.fillStyle = ['#d8321f', '#3f8f3a', '#8f1d12', '#1b1b20'][r() * 4 | 0];
        g.beginPath(); g.ellipse(0, 0, 9 + r() * 17, 5 + r() * 8, 0, 0, 7); g.fill(); g.restore();
      }
    },
  },
  {
    name: 'Scratched Disc', info: 'BLACK GRIP · MAGENTA WHEELS · RAW TRUCKS', glow: '#3d1457',
    wheels: '#e23ad0', trucks: '#d5d5de', ply: '#22d3ee',
    paint(g) {
      const r = dice(23); fill(g, '#0c0a18');
      g.globalCompositeOperation = 'lighter';
      word(g, 'No Signal', 250, '#00d9ff', '#0000', W / 2 - 14); word(g, 'No Signal', 250, '#ff2020', '#0000', W / 2 + 14);
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 26; i++) { // torn bands, like the page's own glitch
        const y = r() * H | 0, h = 6 + r() * 26 | 0, by = (r() - .5) * 56;
        g.drawImage(g.canvas, 0, y, W, h, by, y, W, h);
        if (i % 3 === 0) { g.fillStyle = ['#22d3ee', '#e23ad0', CHEESE][i % 9 / 3]; g.fillRect(r() * W, y, 60 + r() * 220, h / 2); }
      }
    },
  },
  {
    name: 'Midnight Snack', info: 'BLACK GRIP · GLOW WHEELS · BLACK TRUCKS', glow: '#24304a',
    wheels: '#c8f5a0', trucks: '#34343c', ply: '#5a4fcf',
    paint(g) {
      const r = dice(77); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#0b0f24'); gr.addColorStop(1, '#3a2f7a');
      fill(g, gr); for (let i = 0; i < 150; i++) dot(g, r() * W, r() * H, 1 + r() * 3.5, '#ffffffcc');
      dot(g, W * .72, H * .5, 170, CHEESE); // the moon is made of it
      for (const [x, y, s] of [[.67, .36, 34], [.77, .42, 24], [.71, .66, 42], [.79, .66, 18], [.64, .58, 16]]) dot(g, W * x, H * y, s, '#c98d0c');
    },
  },
];
