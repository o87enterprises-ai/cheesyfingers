// Each clip plays a little off-colour, drifting like a worn tape. AMOUNT is the dial (radians of hue).
const AMOUNT = .35;
const time = { value: 0 };
export const tick = seconds => { time.value = seconds; };

export function tint(material, clip) {
  const shift = { value: (clip % 2 ? -1 : 1) * AMOUNT * (.7 + (clip % 3) * .25) };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { hueShift: shift, hueTime: time });
    shader.fragmentShader = 'uniform float hueShift, hueTime;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float ha = hueShift + .09 * sin(hueTime * 1.3 + hueShift * 9.);
      const vec3 grey = vec3(.57735);
      diffuseColor.rgb = max(diffuseColor.rgb * cos(ha) + cross(grey, diffuseColor.rgb) * sin(ha)
        + grey * dot(grey, diffuseColor.rgb) * (1. - cos(ha)), 0.);`);
  };
  return material;
}
