// The fire of a backfire: soft ragged puffs bursting out of each exhaust tip and a few sparks, all one instanced mesh of
// camera-facing quads, and after dark the light they throw. fireAt is the animation, the same for the same bang.
import * as THREE from 'three/webgpu'
import { attribute, texture, uv, vec4 } from 'three/tsl'
import { amberGlow, noPick } from './lights.js'

const PUFFS = 9, SPARKS = 5, EACH = PUFFS + SPARKS
// how long the flame burns, and the sparks fly on (s)
export const FLAME = .155, SPARK = .265

const hash = n => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s) }
// white hot, yellow, orange, dull red: by heat 0..1
const HEAT = [[0, .5, .07, .02], [.3, .95, .25, .03], [.6, 1, .58, .08], [.85, 1, .86, .42], [1, 1, .97, .86]]
function colour(heat, out) {
  let i = 1
  while (i < HEAT.length - 1 && HEAT[i][0] < heat) i++
  const a = HEAT[i - 1], b = HEAT[i], k = Math.min(1, Math.max(0, (heat - a[0]) / (b[0] - a[0])))
  for (let c = 0; c < 3; c++) out[c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k
}

const _c = [0, 0, 0]
// particle i (of tips.length * 14), age s after bang number n, written into out: x, y, z, width, height, turn, alpha,
// r, g, b. tips: [[x, y, z]] the pipes' mouths, the flame going towards -x
export function fireAt(out, i, age, n, tips, energy = 1) {
  const [x, y, z] = tips[Math.floor(i / EACH)], k = i % EACH, seed = n * 97 + i
  const r1 = hash(seed), r2 = hash(seed + .37), r3 = hash(seed + .71)
  if (k < PUFFS) {
    const p = Math.min(1, age / FLAME), u = k / (PUFFS - 1)
    // (it shoots out fast and slows, swelling and cooling as it goes; no two bangs as long)
    const reach = (.33 + .36 * hash(n + Math.floor(i / EACH) * .13)) * (1 - (1 - p) ** 3) * energy
    const curl = Math.sin(n + 11 * u - 8 * p) * u * .04
    out[0] = x - .03 - u * reach
    out[1] = y + energy * ((r1 - .5) * .069 * u + u * u * p * .094 + curl)
    out[2] = z + (r2 - .5) * .092 * u * energy
    const size = (.086 + .148 * Math.sin(Math.PI * (u * .9 + .1))) * (.85 + .32 * p) * (1 - .44 * u)
    out[3] = size * (.8 + .5 * r3); out[4] = size * (.8 + .4 * r1)
    out[5] = r2 * Math.PI * 2 + p * (r3 - .5) * 5
    out[6] = age < FLAME ? (1 - p) ** .8 * (1 - .5 * u) : 0
    colour(1 - .73 * u - .71 * p, _c)
    // A brief blue base where hot gas meets air, cooling to amber.
    const core = Math.max(0, 1 - u * 3 - p * 1.6)
    _c[0] *= 1 - .72 * core
    _c[1] *= 1 - .4 * core
    _c[2] += (1 - _c[2]) * core
  } else {
    const t = Math.min(age, SPARK)
    out[0] = x - t * (1.7 + 2.2 * r1) * energy
    out[1] = y + t * (r2 - .3) * 1.6 - 3 * t * t
    out[2] = z + t * (r3 - .5) * 1.8
    out[3] = .026 + .019 * r2; out[4] = .012
    out[5] = 0
    out[6] = age < SPARK && energy > .52 ? (1 - age / SPARK) ** 2 : 0
    colour(.85 - age, _c)
  }
  out[7] = _c[0]; out[8] = _c[1]; out[9] = _c[2]
}

// a round puff, ragged with noise, faded to nothing before its edge
function puff() {
  const S = 64, data = new Uint8Array(S * S * 4)
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, at = (a, b) => hash(a * 57 + b)
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = (i + .5) / S * 2 - 1, y = (j + .5) / S * 2 - 1, r = Math.hypot(x, y)
    const n = .65 * noise(i / 9, j / 9) + .35 * noise(i / 4, j / 4)
    const a = Math.max(0, 1 - r - (n - .5) * .9) * Math.min(1, Math.max(0, (1 - r) * 4))
    const o = (j * S + i) * 4
    data[o] = data[o + 1] = data[o + 2] = 255
    data[o + 3] = Math.min(255, a * 430)
  }
  const map = new THREE.DataTexture(data, S, S)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

export function fireMaterial() {
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false })
  const look = attribute('look', 'vec4')
  m.positionNode = attribute('at', 'vec3')
  m.scaleNode = look.xy
  m.rotationNode = look.z
  m.colorNode = vec4(attribute('tint', 'vec3'), texture(puff(), uv()).a.mul(look.w))
  return m
}

// createBackfire(tips) → { mesh, glow (to add to the car), burn(age, n, night) }
export function createBackfire(tips) {
  const count = tips.length * EACH, geo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1)
  geo.index = quad.index
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('uv', quad.attributes.uv)
  const [at, look, tint] = [['at', 3], ['look', 4], ['tint', 3]].map(([name, size]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  })
  geo.instanceCount = count
  // (drawn from the start, every quad of no size: its shader is then ready before the first backfire)
  const mesh = new THREE.Mesh(geo, fireMaterial())
  mesh.frustumCulled = false
  mesh.raycast = noPick

  const light = { map: amberGlow(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }
  const [x, y] = tips[0]
  const halos = [-1, 1].map(s => {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial(light))
    halo.position.set(x - .25, y, s * .555)
    halo.scale.set(.9, .7, 1)
    return halo
  })
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...light, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  pool.position.set(x - 1.3, .12, 0)
  const glow = [...halos, pool]
  for (const g of glow) g.raycast = noPick

  const out = new Float32Array(10)
  let lit = false
  return {
    mesh, glow,
    burn(age, n, night, strength = 1) {
      const energy = Math.sqrt(strength)
      age /= .56 + .44 * energy
      const on = age < SPARK
      // (the light flickers out with the flame)
      const shine = age < FLAME ? (1 - age / FLAME) * (.75 + .25 * hash(n + Math.floor(age * 60))) * night * strength : 0
      halos[0].material.opacity = halos[1].material.opacity = shine * .8
      pool.material.opacity = shine * .4
      if (!on && !lit) return
      lit = on
      const grow = (.76 + .42 * night) * energy
      const brightness = (.087 + .85 * night) * energy
      for (let i = 0; i < count; i++) {
        fireAt(out, i, age, n, tips, energy)
        at.setXYZ(i, out[0], out[1], out[2])
        look.setXYZW(i, on ? out[3] * grow : 0, on ? out[4] * grow : 0, out[5], out[6] * brightness)
        tint.setXYZ(i, out[7], out[8], out[9])
      }
      at.needsUpdate = look.needsUpdate = tint.needsUpdate = true
    },
  }
}
