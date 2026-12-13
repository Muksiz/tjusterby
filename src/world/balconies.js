// A few people out on their balconies for a smoke at night. No DOM or three.js: the models say where the balconies
// are (homes.js, block.js), scenery.js where they stand on the map and what the smoker looks like, and particles.js
// draws the smoke.

// the share of buildings with balconies that have a smoker
export const SMOKER_SHARE = .2
// at most this many at once, the nearest the camera; NIGHT: how dark it must be for them to step out
export const POOL = 8, NIGHT = .6
const RANGE = 220, EVERY = .5
const SMOKE = { rate: 1.1, size: .3, grow: .8, life: 2.6, color: 0xc4c9cf, rise: .4, drift: .2, spread: .04, alpha: .45 }
// the mouth, from the feet: up and forward (person.js at its size, the cigarette held to it)
export const MOUTH = { y: 1.17, z: .26 }

const hash = (x, z, k) => { const n = Math.sin(x * k + z * 39.346) * 24634.6345; return n - Math.floor(n) }

// whether the building at (x, z) has its smoker, and on which of its n balconies: the same every night
export const hasSmoker = h => hash(h.x, h.z, 11.135) < SMOKER_SHARE
export const balconyOf = (h, n) => Math.floor(hash(h.x, h.z, 73.156) * n)

// spots: [{ at() }], at giving where the smoker stands now ([x, y, z, ry]), or null while they can't (under the sea).
// make(i) makes the i:th figure: anything with position.set(x, y, z), rotation.y and visible
export function buildBalconySmokers(emit, spots, make) {
  const pool = []
  let wait = 0, out = false
  return (dt, eye, night) => {
    if (night < NIGHT) {
      if (out) for (const p of pool) p.figure.visible = p.smoke.on = false
      out = false
      wait = 0
      return
    }
    if ((wait -= dt) > 0) return
    wait = EVERY
    out = true
    const near = []
    for (const s of spots) {
      const p = s.at()
      if (!p) continue
      const d = (p[0] - eye.x) ** 2 + (p[1] - eye.y) ** 2 + (p[2] - eye.z) ** 2
      if (d < RANGE ** 2) near.push([d, p])
    }
    near.sort((a, b) => a[0] - b[0])
    const n = Math.min(POOL, near.length)
    while (pool.length < n) pool.push({ figure: make(pool.length), smoke: emit.add({ x: 0, y: 0, z: 0, ...SMOKE }) })
    pool.forEach(({ figure, smoke }, i) => {
      figure.visible = smoke.on = i < n
      if (i >= n) return
      const [x, y, z, ry] = near[i][1]
      figure.position.set(x, y, z)
      figure.rotation.y = ry
      smoke.x = x + Math.sin(ry) * MOUTH.z
      smoke.y = y + MOUTH.y
      smoke.z = z + Math.cos(ry) * MOUTH.z
    })
  }
}
