// A flag hanging limp from its pole in the game's light breeze (world/breeze.js), as the pennant in the player's garden does
// (vimpel.js). Before Näste's gate: refinerygate.js.
import * as THREE from 'three/webgpu'
import { breath } from '../../world/breeze.js'

const AROUND = 20, DOWN = 5, TURN = Math.PI / 2
// how far the folds swing to either side, and how many times they do from the hoist round to the flag's upper edge
const FOLD = .125, FOLDS = 3

// w along, h down the pole. All of the cloth hangs from its upper corner by the pole: what lies at an angle round that corner
// is folded to and fro till it points almost straight down, no part of it stretched. +x: away from the pole. phase: its own
// place in the breeze. Returns { cloth, wave(t) }
export function hangingFlag(w, h, mat, phase = 0) {
  const n = (AROUND + 1) * (DOWN + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [], far = new Float32Array(AROUND + 1)
  for (let i = 0; i <= AROUND; i++) {
    // (from straight down the pole, 0, to out along the upper edge; one ray goes to the lower corner)
    const corner = Math.atan2(w, h), k = Math.round(AROUND * corner / TURN), a = i <= k ? corner * i / k : corner + (TURN - corner) * (i - k) / (AROUND - k), s = Math.sin(a), c = Math.cos(a)
    far[i] = i <= k ? h / c : w / s
    for (let j = 0; j <= DOWN; j++) {
      const v = i * (DOWN + 1) + j, r = far[i] * j / DOWN
      uv[v * 2] = r * s / w; uv[v * 2 + 1] = 1 - r * c / h
      if (i < AROUND && j < DOWN) { const q = v + DOWN + 1; idx.push(v, v + 1, q + 1, v, q + 1, q) }
    }
  }
  const geo = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(pos, 3)
  geo.setAttribute('position', at); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(w, h) * 1.05)
  const cloth = new THREE.Mesh(geo, mat)
  cloth.name = 'flag'; cloth.castShadow = cloth.receiveShadow = true
  function wave(at0) {
    const t = at0 + phase, air = breath(t), sway = .035 * Math.sin(t * .47) + .015 * Math.sin(t * 1.1)
    for (let i = 0; i <= AROUND; i++) {
      const k = i / AROUND, free = Math.min(1, k * 4)
      for (let j = 0; j <= DOWN; j++) {
        const v = (i * (DOWN + 1) + j) * 3, q = j / DOWN, r = far[i] * q
        // (the folds wander a little, more so low down, and the free edge leans out with a breath)
        const x = k * (.1 + .07 * air) + free * .012 * Math.sin(t * .83 + k * 5 + q * 3), z = FOLD * Math.sin(k * FOLDS * 2 * Math.PI + free * .3 * Math.sin(t * .55 + q * 2)) + free * sway * q, l = Math.hypot(x, z, 1)
        pos[v] = .1 + r * x / l; pos[v + 1] = -r / l; pos[v + 2] = r * z / l
      }
    }
    at.needsUpdate = true
    geo.computeVertexNormals()
  }
  wave(0)
  return { cloth, wave }
}
