// Chimney smoke in winter: some houses keep a fire going, and the ones nearest the camera puff. No DOM or three.js:
// the drawing (scenery.js) says where the chimneys are, the particles (particles.js) draw the smoke.

// the share of houses with a chimney that have a fire lit
export const LIT_SHARE = .4
const POOL = 30, RANGE = 350, EVERY = .5
const SMOKE = { rate: .9, size: 1.4, grow: 5, life: 4.5, color: 0xd5d9de, rise: 2.2, drift: .7, spread: .2, alpha: .5 }

// whether the house at (x, z) has its fire lit: the same houses every time
export function hasFire(h) {
  const n = Math.sin(h.x * 12.9898 + h.z * 78.233) * 43758.5453
  return n - Math.floor(n) < LIT_SHARE
}

// smokers: [{ at() }], at giving the chimney top now ([x, y, z]), or null while it can't smoke (under the sea)
export function buildChimneySmoke(emit, smokers) {
  const pool = []
  let wait = 0, on = false
  return (dt, eye, winter) => {
    if (!winter) {
      if (on) for (const e of pool) e.on = false
      on = false
      wait = 0
      return
    }
    if ((wait -= dt) > 0) return
    wait = EVERY
    on = true
    const near = []
    for (const s of smokers) {
      const p = s.at()
      if (!p) continue
      const d = (p[0] - eye.x) ** 2 + (p[1] - eye.y) ** 2 + (p[2] - eye.z) ** 2
      if (d < RANGE ** 2) near.push([d, p])
    }
    near.sort((a, b) => a[0] - b[0])
    const n = Math.min(POOL, near.length)
    while (pool.length < n) pool.push(emit.add({ x: 0, y: 0, z: 0, ...SMOKE }))
    pool.forEach((e, i) => {
      e.on = i < n
      if (e.on) [e.x, e.y, e.z] = near[i][1]
    })
  }
}
