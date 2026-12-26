// The windows in the cult's hall (src/world/oil/oilcult.js) and the hollow outside them (oilabyss.js, story/abyssworld.js).
import { describe, expect, test } from 'bun:test'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { HALL, KNEEL, WINDOW, cultGround } from '../src/world/oil/oilcult.js'
import { CLEAR, OVER, buildAbyss, turn } from '../src/world/oil/oilabyss.js'
import { lidAt } from '../src/story/abyssworld.js'

const { site } = buildPlan({ story: true }), all = buildAbyss()
// does a ray from the hall's middle (at x, y, z over its floor) hit its stone?
const tris = [...site.under.chunks.values()].flatMap(({ main: b }) => { const o = []; for (let i = 0; i < b.m; i += 3) o.push([0, 1, 2].map(k => { const v = b.idx[i + k] * 3; return [b.pos[v] - HALL.x, b.pos[v + 1] - HALL.y, b.pos[v + 2] - HALL.z] })); return o })
const minus = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const stopped = (from, a, e) => {
  const d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]
  return tris.some(([p, q, r]) => { const u = minus(q, p), v = minus(r, p), h = cross(d, v), k = dot(u, h); if (Math.abs(k) < 1e-9) return false; const s = minus(from, p), f = dot(s, h) / k; if (f < 0 || f > 1) return false; const w = cross(s, u), g = dot(d, w) / k; return g >= 0 && f + g <= 1 && dot(v, w) / k > .01 })
}

describe('the windows behind the leader', () => {
  // (from over the altar's drum and its candles)
  const eye = [.03, 3, .02]
  test('one sees out between the pillars, and nowhere else is there a hole in the hall', () => {
    let out = 0, n = 0
    for (let a = -175; a <= 180; a += 4.7) for (let e = -8; e <= 80; e += 8.3) {
      const r = a / 180 * Math.PI, open = Math.abs(r) < WINDOW.half - .06 && e < 40, hit = stopped(eye, r, e / 180 * Math.PI)
      if (open) { n++; if (!hit) out++ } else if (Math.abs(r) > WINDOW.half + .06 && Math.abs(r) < 2.9 || e > 55) expect([a, e, hit]).toEqual([a, e, true])
    }
    expect(out / n).toBeGreaterThan(.7)
    // (nor beside the way in, or over it)
    for (let d = 5.5; d < 16; d += .17) for (const e of [-6, 4, 10]) for (const k of [-1, 1]) { const at = k * (180 - d); expect([at, e, stopped(eye, at / 180 * Math.PI, e / 180 * Math.PI)]).toEqual([at, e, true]) }
  })
  test('the glass is as solid as the wall', () => {
    const env = createEnv(site, cultGround), o = { x: 0, z: 0 }
    for (let d = -72; d <= 72; d += 3) {
      const a = d / 180 * Math.PI; let r = HALL.r - 1.6
      for (let i = 0; i < 60; i++) { const x = HALL.x + Math.sin(a) * (r + .06), z = HALL.z + Math.cos(a) * (r + .06); env.push(x, z, HALL.y, o); r = Math.min(r + .06, Math.hypot(o.x - HALL.x, o.z - HALL.z)) }
      expect(r).toBeLessThan(HALL.r)
    }
    expect(KNEEL.z).toBeGreaterThan(HALL.z) // (the one who kneels has them before them)
  })
})

describe('the hollow outside', () => {
  test('nothing in it reaches into the hall', () => {
    for (const { buf, at } of all.kinds) for (const p of at) for (let i = 0; i < buf.n; i++) {
      const [x, y, z] = turn(p.q, [buf.pos[i * 3] * p.k, buf.pos[i * 3 + 1] * p.k, buf.pos[i * 3 + 2] * p.k]), h = y + p.y
      if (h > -.3 && h < 14 && Math.hypot(x + p.x, z + p.z) < CLEAR) throw new Error(`${at.length} of them: ${[x + p.x, h, z + p.z]}`)
    }
  })
  test('the refinery overhead hangs upside down, and its fires burn downwards', () => {
    const up = f => f.up[1] > .9, near = (f, p) => Math.hypot(f.x - p.x, f.z - p.z) < 130 && Math.abs(f.y - p.y) < 130, over = all.fires.filter(f => near(f, OVER) && f.h > 15 && f.y > 60)
    expect(over).toHaveLength(2); for (const f of over) { expect(f.up[1]).toBeCloseTo(-1); expect(f.y).toBeLessThan(OVER.y) }
    expect(all.fires.some(up)).toBe(true)
  })
  test('the light of the lamps is on what stands round them, and on Low there is less of it all', () => {
    for (const { buf, lit } of all.kinds) expect(lit).toHaveLength(buf.n * 4)
    expect(all.kinds[0].lit.some((v, i) => i % 4 < 3 && v > 120)).toBe(true)
    expect(buildAbyss({ low: true }).lamps.length).toBeLessThan(all.lamps.length)
  })
  test('the eye in the drop is shut at first, opens slowly, and blinks', () => {
    expect(lidAt(2)).toBe(0); expect(lidAt(9)).toBe(1); expect(lidAt(10.3)).toBe(0); expect(lidAt(13)).toBe(1); expect(lidAt(2, true)).toBe(1)
    for (let t = 0; t < 40; t += .02) expect(Math.abs(lidAt(t + .02) - lidAt(t))).toBeLessThan(.06)
  })
})
