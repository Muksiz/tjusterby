// The shadows of fair-weather clouds drifting over the land. They dim the sun itself (its colorNode), so every lit
// material takes them with no patch of its own: one sample of a small tiling texture, no draw call, no shadow pass.
// The sky's light (the hemisphere and the environment) stays, so the shade is soft and blue like the real one.
import { fairClouds } from './cloudswitch.js'
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, texture, positionWorld, smoothstep, float } from 'three/tsl'
import { clamp, smooth, rng } from './geo.js'

// the texture's side in texels, and how many units of land it covers before it repeats
export const SIZE = 256, TILE = 2600
// how much of the sunlight a cloud takes, and the wind (units a second, x and z)
export const DARK = .58, WIND = [13, 5]
// the part of the sky that is cloud: the field is spread evenly over 0..1, so 1 - COVER of it lies in the sun
export const COVER = .36, EDGE = .13

// Tiling noise, its values spread evenly over 0..255 (so a threshold gives a known cover)
export function cloudField(size = SIZE, seed = 4171) {
  const rand = rng(seed), sum = new Float32Array(size * size)
  for (const [n, amp] of [[5, 1], [11, .5], [23, .24], [47, .11]]) {
    const grid = Float32Array.from({ length: n * n }, () => rand())
    const ease = new Float32Array(size), at = new Uint16Array(size)
    for (let i = 0; i < size; i++) { const u = i * n / size, f = u % 1; at[i] = Math.floor(u); ease[i] = f * f * (3 - 2 * f) }
    for (let j = 0; j < size; j++) {
      const a = at[j] * n, b = (at[j] + 1) % n * n, v = ease[j]
      for (let i = 0; i < size; i++) {
        const l = at[i], r = (l + 1) % n, u = ease[i]
        sum[j * size + i] += amp * ((grid[a + l] * (1 - u) + grid[a + r] * u) * (1 - v) + (grid[b + l] * (1 - u) + grid[b + r] * u) * v)
      }
    }
  }
  // spread evenly: each value's rank, by a histogram
  const BINS = 2048, bins = new Uint32Array(BINS), out = new Uint8Array(sum.length)
  let lo = Infinity, hi = -Infinity
  for (const v of sum) { if (v < lo) lo = v; if (v > hi) hi = v }
  const bin = v => Math.min(BINS - 1, Math.floor((v - lo) / (hi - lo) * BINS))
  for (const v of sum) bins[bin(v)]++
  for (let i = 1; i < BINS; i++) bins[i] += bins[i - 1]
  for (let i = 0; i < sum.length; i++) out[i] = Math.round(bins[bin(sum[i])] / sum.length * 255)
  return out
}

// How strong the shadows are, 0..1: none in a clear or an overcast sky, in mist, or with the sun low or down
export function shadeStrength(weather, sinE) {
  if (weather.mode === 'clear' || !fairClouds.on) return 0
  return clamp((1 - weather.cloud) * (1 - weather.mist) * smooth(.12, .4, sinE), 0, 1)
}

// sun: the map's DirectionalLight. Its colour and strength still come from sky.js: update() passes them on each frame
export function createCloudShade(sun) {
  const map = new THREE.DataTexture(cloudField(), SIZE, SIZE, THREE.RedFormat, THREE.UnsignedByteType)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const light = uniform(new THREE.Color(sun.color).multiplyScalar(sun.intensity)).setGroup(renderGroup)
  const drift = uniform(new THREE.Vector2()).setGroup(renderGroup), strength = uniform(0).setGroup(renderGroup)
  const cloud = smoothstep(1 - COVER - EDGE, 1 - COVER + EDGE, texture(map, positionWorld.xz.div(TILE).sub(drift)).r)
  sun.colorNode = light.mul(float(1).sub(cloud.mul(strength).mul(DARK)))
  const origin = [0, 0]
  return {
    light, drift, strength,
    // where this board's (0, 0) lies in the main map's coordinates, so the clouds stand still as the boards change (tripdrive.js)
    origin,
    update(clock, weather, sinE) {
      light.value.copy(sun.color).multiplyScalar(sun.intensity)
      strength.value = shadeStrength(weather, sinE)
      drift.value.set((clock * WIND[0] - origin[0]) / TILE % 1, (clock * WIND[1] - origin[1]) / TILE % 1)
    },
  }
}
