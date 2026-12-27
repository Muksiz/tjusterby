// The water's look: its TSL shader (colour by depth, foam, ripples, the sky, the ice), the ripples' normal map,
// and the clock and sky colour the shader reads. water.js puts it on the map's water.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, float, vec2, vec3, vec4, sin, dot, pow, smoothstep, mix, max, length, saturate,
  uv, texture, normalMap, materialOpacity, materialReference,
  positionWorld, cameraPosition, reflect, normalWorld, normalView, positionViewDirection, diffuseColor,
} from 'three/tsl'
import { rng } from './geo.js'

// (the picture is drawn once; each board moves a texture of its own over it)
let ripples = null
export function waterNormals() {
  const t = new THREE.CanvasTexture(ripples ??= drawRipples())
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
function drawRipples() {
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
  return cv
}

// ---------- water ----------
// The clock that moves the ripples and foam, and the sky colour the water reflects at low angles (index.js sets both
// every frame)
export const waterTime = uniform(0).setGroup(renderGroup)
export const waterSky = uniform(new THREE.Color(0xcfe6ff)).setGroup(renderGroup)
export const waterSun = uniform(new THREE.Vector3()).setGroup(renderGroup)
export const waterGlow = uniform(new THREE.Color(0)).setGroup(renderGroup)
export const DEPTH_MAX = 12
// which way v points over the ground, as normalize(v.xz) but nothing, not NaN, straight up or down (0 / 0): one such pixel is black
export const flatWay = v => v.xz.div(max(length(v.xz), 1e-5))

// The water's shader, on top of WorldStandardMaterial: colour by depth (turquoise shallows, deep blue further out), a
// soft edge where the depth runs out, wide enough that the terrain's triangles don't show along the shore, a band of foam along
// it, two ripple layers sliding across each other, and the sky reflected at low angles (Fresnel). uIce (winter.js)
// fades all of it into the material's own colour: the ice. depth: the depth map, nx by nz texels, 0…DEPTH_MAX units in one
// byte (water.js depthGrid); frame: the area it covers, { x0, z0, w, d }
export function waterShader(mat, depth, nx, nz, frame) {
  const uIce = uniform(0).setGroup(renderGroup)
  mat.userData.uIce = uIce
  const key = `water1|${frame.x0}|${frame.z0}|${frame.w}|${frame.d}|${nx}|${nz}`
  mat.fx.water = {
    key,
    diffuse(_builder, st) {
      const gx = positionWorld.x.sub(frame.x0).div(frame.w).mul(nx - 1)
      const gz = positionWorld.z.sub(frame.z0).div(frame.d).mul(nz - 1)
      const dUv = vec2(gx.add(0.5).div(nx), gz.add(0.5).div(nz))
      const waterD = texture(depth, dUv).r.mul(DEPTH_MAX).toVar()
      st.waterD = waterD

      let col = mix(vec3(0.20, 0.60, 0.62), vec3(0.12, 0.44, 0.57), smoothstep(0.1, 1.6, waterD))
      col = mix(col, vec3(0.07, 0.27, 0.40), smoothstep(2.5, 9.0, waterD))
      col = pow(col, vec3(2.2)) // written as sRGB, the shader works in linear

      // foam: a broken band along the shore that breathes in and out
      const n = texture(mat.normalMap, positionWorld.xz.mul(0.021).add(waterTime.mul(vec2(0.004, 0.003)))).r
      const band = smoothstep(1.0, 0.35, waterD).mul(smoothstep(0.12, 0.35, waterD))
      const waterFoam = band.mul(smoothstep(0.5, 0.75, n.add(sin(waterTime.mul(1.4).sub(waterD.mul(9.0))).mul(0.2)))).mul(float(1.0).sub(uIce))
      col = mix(col, vec3(0.95, 0.97, 0.96), waterFoam.mul(0.7))

      diffuseColor.rgb.assign(mix(col, diffuseColor.rgb, uIce))
      const a = materialOpacity.mul(mix(0.9, 1.0, smoothstep(0.3, 3.0, waterD))).mul(smoothstep(0.1, 0.9, waterD))
      diffuseColor.a.assign(mix(max(a, waterFoam.mul(0.7)), materialOpacity.mul(smoothstep(0.0, 0.15, waterD)), uIce))
    },
    normal() {
      const wn = mat.normalMap
      const baseUv = uv().mul(vec2(wn.repeat.x, wn.repeat.y)).add(waterTime.mul(vec2(0.006, 0.0035)))
      const n1 = texture(wn, baseUv.add(waterTime.mul(vec2(0.011, 0.006)))).xyz.mul(2.0).sub(1.0)
      const n2 = texture(wn, baseUv.mul(1.63).add(waterTime.mul(vec2(-0.008, 0.012)))).xyz.mul(2.0).sub(1.0)
      const mapN = n1.add(n2).normalize()
      return normalMap(mapN.mul(0.5).add(0.5), materialReference('normalScale', 'vec2'))
    },
    fresnel(_builder, outputNode, st) {
      const fr = pow(float(1.0).sub(saturate(dot(normalView, positionViewDirection))), 5.0)
        .mul(float(1.0).sub(uIce))
        .mul(smoothstep(0.1, 0.9, st.waterD))
      // The visible disc sits lower than the light that casts shadows. Reflect
      // its direction in the rippled normal to break its path into glints.
      const ray = reflect(positionWorld.sub(cameraPosition).normalize(), normalWorld)
      const glint = pow(saturate(dot(ray, waterSun)), 540).mul(fr)
      // On the ice the ripples are gone: a broad, dull sheen towards the sun or moon.
      const flat = reflect(positionWorld.sub(cameraPosition).normalize(), vec3(0, 1, 0))
      const sheen = pow(saturate(dot(flatWay(flat), flatWay(waterSun))), 45)
        .mul(pow(float(1.0).sub(saturate(flat.y.sub(waterSun.y))), 3.0)).mul(uIce).mul(0.22)
      return vec4(
        mix(outputNode.rgb, waterSky, fr.mul(0.35)).add(waterGlow.mul(glint.add(sheen))),
        mix(outputNode.a, float(1.0), fr.mul(0.4))
      )
    },
  }
}
