// The water's look: its shader (colour by depth, foam, ripples, the sky, the ice), the ripples' normal map, and the
// clock and sky colour the shader reads. water.js puts it on the map's water.
import * as THREE from 'three'
import { rng } from './geo.js'

export function waterNormals() {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n
  const g = cv.getContext('2d'), img = g.createImageData(n, n), r = rng(3)
  // sum of a few tileable waves -> height -> normals
  const waves = Array.from({ length: 14 }, () => ({ kx: r.int(-6, 6), ky: r.int(-6, 6), p: r() * 7, a: r.range(.3, 1) })).filter(w => w.kx || w.ky)
  const H = new Float32Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let h = 0
    for (const w of waves) h += Math.sin((w.kx * x + w.ky * y) / n * Math.PI * 2 + w.p) * w.a / Math.hypot(w.kx, w.ky)
    H[y * n + x] = h
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]
    const l = Math.hypot(dx * 6, dy * 6, 1), k = (y * n + x) * 4
    img.data[k] = (-dx * 6 / l * .5 + .5) * 255; img.data[k + 1] = (-dy * 6 / l * .5 + .5) * 255; img.data[k + 2] = (1 / l * .5 + .5) * 255; img.data[k + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

// ---------- water ----------
// The clock that moves the ripples and foam, and the sky colour the water reflects at low angles (index.js sets both
// every frame)
export const waterTime = { value: 0 }
export const waterSky = { value: new THREE.Color(0xcfe6ff) }
export const DEPTH_MAX = 12
// The water's shader, on top of MeshStandardMaterial: colour by depth (turquoise shallows, deep blue further out), a
// soft edge where the depth runs out, wide enough that the terrain's triangles don't show along the shore, a band of foam along
// it, two ripple layers sliding across each other, and the sky reflected at low angles (Fresnel). uIce (winter.js)
// fades all of it into the material's own colour: the ice. depth: the depth map, nx by nz texels, 0…DEPTH_MAX units in one
// byte (water.js depthGrid); frame: the area it covers, { x0, z0, w, d }
export function waterShader(mat, depth, nx, nz, frame) {
  const uIce = { value: 0 }
  mat.userData.uIce = uIce
  mat.customProgramCacheKey = () => `water1|${frame.x0}|${frame.z0}|${frame.w}|${frame.d}|${nx}|${nz}`
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uDepth: { value: depth }, uWT: waterTime, uSky: waterSky, uIce })
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWaterW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWaterW;
uniform sampler2D uDepth;
uniform float uWT, uIce;
uniform vec3 uSky;
float waterD, waterFoam;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 g = vec2((vWaterW.x - (${frame.x0.toFixed(2)})) / ${frame.w.toFixed(2)} * ${nx - 1}.0, (vWaterW.z - (${frame.z0.toFixed(2)})) / ${frame.d.toFixed(2)} * ${nz - 1}.0);
  waterD = texture2D(uDepth, (g + .5) / vec2(${nx}.0, ${nz}.0)).r * ${DEPTH_MAX.toFixed(1)};
  vec3 col = mix(vec3(.20, .60, .62), vec3(.12, .44, .57), smoothstep(.1, 1.6, waterD));
  col = mix(col, vec3(.07, .27, .40), smoothstep(2.5, 9.0, waterD));
  col = pow(col, vec3(2.2)); // written as sRGB, the shader works in linear
  // foam: a broken band along the shore that breathes in and out
  float n = texture2D(normalMap, vWaterW.xz * .021 + uWT * vec2(.004, .003)).r;
  float band = smoothstep(1.0, .35, waterD) * smoothstep(.12, .35, waterD);
  waterFoam = band * smoothstep(.5, .75, n + .2 * sin(uWT * 1.4 - waterD * 9.0)) * (1.0 - uIce);
  col = mix(col, vec3(.95, .97, .96), waterFoam * .7);
  diffuseColor.rgb = mix(col, diffuseColor.rgb, uIce);
  float a = opacity * mix(.9, 1.0, smoothstep(.3, 3.0, waterD)) * smoothstep(.1, .9, waterD);
  diffuseColor.a = mix(max(a, waterFoam * .7), opacity * smoothstep(.0, .15, waterD), uIce);
}`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        `vec3 mapN = normalize(texture2D( normalMap, vNormalMapUv + uWT * vec2(.011, .006) ).xyz * 2.0 - 1.0
      + texture2D( normalMap, vNormalMapUv * 1.63 + uWT * vec2(-.008, .012) ).xyz * 2.0 - 1.0);`)
      .replace('#include <opaque_fragment>', `{
  float fr = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 5.0) * (1.0 - uIce) * smoothstep(.1, .9, waterD);
  outgoingLight = mix(outgoingLight, uSky, fr * .35);
  diffuseColor.a = mix(diffuseColor.a, 1.0, fr * .4);
}
#include <opaque_fragment>`)
  }
}
