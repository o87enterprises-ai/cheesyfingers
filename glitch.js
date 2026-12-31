// Scratched-DVD glitch: the scene renders to a texture, then short bursts tear, block up and hue-shift it.
import * as THREE from 'three';

const fragment = `
uniform sampler2D map; uniform float time, amount;
varying vec2 vUv;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 hue(vec3 c, float a) { // rotate around the grey axis
  const vec3 k = vec3(.57735);
  return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a));
}
void main() {
  vec2 uv = vUv;
  float t = floor(time * 12.); // stutter like dropped frames, not smooth motion
  // torn horizontal bands
  float band = rnd(vec2(floor(uv.y * 22.), t));
  float torn = step(1. - .3 * amount, band);
  uv.x += torn * (rnd(vec2(band, t)) - .5) * .18 * amount;
  // stuck macroblocks: smeared into big squares, some copied from the wrong place
  vec2 grid = vec2(28., 18.), cell = floor(uv * grid);
  float bad = step(1. - .09 * amount, rnd(cell + t * 1.7));
  vec2 blocky = (floor(uv * grid * 8.) + .5) / (grid * 8.);
  blocky.x += (rnd(cell.yx + t) - .5) * .12;
  uv = mix(uv, blocky, bad);
  // colour channels drift apart
  float d = .012 * amount * (1. + 2. * torn);
  vec3 c = vec3(texture2D(map, uv + vec2(d, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(d, 0.)).b);
  c = hue(c, (torn * 2.4 + bad * 4.) * amount * (rnd(vec2(t, band)) - .3) * 2.);
  // crushed colour depth and scanlines
  c = mix(c, floor(c * 9. + .5) / 9., bad * amount);
  c *= 1. - .22 * amount * step(.5, fract(gl_FragCoord.y / 4.));
  gl_FragColor = vec4(max(c, 0.), 1.);
  #include <colorspace_fragment>
}`;

export function createGlitch(renderer) {
  const off = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: target.texture }, time: { value: 0 }, amount: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: fragment, depthTest: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  const flat = new THREE.OrthographicCamera(), size = new THREE.Vector2();
  let left = 0, strength = 0, next = 6, last = performance.now();

  function burst(power = 1, seconds = .4) { if (!off) { strength = power; left = seconds; } }

  const glitchy = {
    burst,
    auto: true, // now and then by itself
    render(scene, camera) {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000);
      last = now;
      if (glitchy.auto && (next -= dt) < 0) { burst(.5 + Math.random() * .5, .2 + Math.random() * .4); next = 4 + Math.random() * 6; }
      left = Math.max(0, left - dt);
      const amount = left > 0 ? strength : 0;
      document.body.classList.toggle('glitching', amount > 0);
      renderer.getDrawingBufferSize(size);
      if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y);
      material.uniforms.time.value = now / 1000;
      material.uniforms.amount.value = amount;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quad, flat);
    },
  };
  return glitchy;
}
