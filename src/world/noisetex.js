// A tiling picture of smooth noise, a different one in each of its four channels (0..1, .5 on average), CELLS cells across:
// for the northern lights (nightfx.js) and the houses' walls and roofs (facade.js).
import * as THREE from 'three/webgpu'
import { rng } from './geo.js'

const SIZE = 256
export const CELLS = 32

export function noiseTexture({ mipmaps = false } = {}) {
  const rand = rng(5821), lattice = Array.from({ length: CELLS * CELLS * 4 }, () => rand()), data = new Uint8Array(SIZE * SIZE * 4)
  const at = (x, y, c) => lattice[((y % CELLS) * CELLS + x % CELLS) * 4 + c]
  const ease = t => t * t * (3 - 2 * t)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const gx = x * CELLS / SIZE, gy = y * CELLS / SIZE, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = ease(gx - x0), fy = ease(gy - y0)
    for (let c = 0; c < 4; c++) {
      const top = at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx, bottom = at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx
      data[(y * SIZE + x) * 4 + c] = 255 * (top * (1 - fy) + bottom * fy)
    }
  }
  const t = new THREE.DataTexture(data, SIZE, SIZE)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter
  t.generateMipmaps = mipmaps
  t.needsUpdate = true
  return t
}
