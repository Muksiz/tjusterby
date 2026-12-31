// Jumping in the simhall (src/world/bath/bathsolids.js, bathwalker.js stepBather): everything's top is where it is drawn, what a
// jump takes and what a crouch-jump takes, down from any height unhurt or into the water, and nobody stuck or out of the building
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { BATHER, ITEMS, PORTALS, ROOM_IDS, STAIRS, UP, floorAt, roomAt, waterAt } from '../src/world/bath/bathplan.js'
import { createBather, stepBather } from './bathwalker.js'
import { JUMP, PARTS, RAILS, createBathEnv, heightOf, partsOf } from '../src/world/bath/bathsolids.js'
import { Mesher } from '../src/assets/bath/kit.js'
import { furnish } from '../src/assets/bath/furniture.js'
import { plantUp } from '../src/assets/bath/tropic.js'
import { rng } from '../src/world/geo.js'

const PI = Math.PI, DT = 1 / 60, env = createBathEnv()
// one jump in a direction (tuck: a crouch-jump) from where somebody stands, until they are down or in the water
function leap(x, y, z, yaw, { jump = true, tuck = true, run = false, dt = DT, f = 1, secs = 6 } = {}) {
  const me = Object.assign(createBather({ x, y, z, yaw, pitch: 0 }), { loose: env.standAt(x, z, y) > floorAt(x, z, y) }), seen = []
  let top = 0
  for (let t = 0; t < secs; t += dt) {
    const e = stepBather(me, { f, run, jump: jump && t < .05, crouch: tuck && t > .08 && (me.legs.up || t < .2) }, dt, env)
    if (e) seen.push(e)
    top = Math.max(top, me.y + me.legs.h - y)
    if (e === 'exit' || t > .3 && !me.legs.up && (jump || t > 1)) break
  }
  return { me, seen, top }
}
const settle = me => { for (let i = 0; i < 30; i++) stepBather(me, {}, DT, env); return me }
const clear = (x, z, y) => { const o = {}; env.push(x, z, BATHER.r, o, y); return Math.hypot(o.x - x, o.z - z) < 1e-6 }
// at the kind's things from the free floor beside them, near and further off: how high one comes to stand at most
function onto(kind, tuck) {
  let best = 0
  for (const it of ITEMS.filter(i => i.kind === kind).slice(0, 4)) for (let i = 0; i < 8; i++) for (const d of [.6, 1.1, 1.6, 2.1]) {
    const a = i * PI / 4, y = heightOf(it), p = partsOf(it)[0], out = (p.r ?? Math.min(p.w, p.d) / 2) + d, x = p.x + Math.sin(a) * out, z = p.z + Math.cos(a) * out
    if (floorAt(x, z, y) !== y || !clear(x, z, y) || env.standAt(x, z, y) !== y) continue
    const { me } = leap(x, y, z, a, { tuck, secs: 1.2 })
    if (!me.legs.up) best = Math.max(best, me.y - y)
  }
  return best
}

describe('how high things are', () => {
  test('everything that stands there has a height, or is known to be walked through', () => {
    const through = new Set(['rug', 'trough', 'ladder', 'rail', 'buoy', 'shower', 'cage'])
    expect([...new Set(ITEMS.map(i => i.kind))].filter(k => !PARTS[k] && !through.has(k))).toEqual([])
  })
  // the models' own triangles under each part's middle: its top is there, not over it or under it
  test('one stands on things where they are drawn', () => {
    const off = []
    for (const id of ROOM_IDS) {
      const mine = ITEMS.filter(i => i.room === id && i.kind !== 'bed' && partsOf(i).some(p => p.stand && p.top < Infinity))
      if (!mine.length) continue
      const m = new Mesher(id); furnish(m, id, true); plantUp(m, id, true)
      const P = Object.entries(m.lists).filter(([k]) => k !== 'card' && k !== 'leaf').map(([, l]) => l.pos)
      const spots = mine.flatMap(it => partsOf(it).filter(p => p.stand && p.top < Infinity).map(p => ({ it, p, x: p.x, z: p.z, seen: [] })))
      // (a part's own middle, and four places round it)
      const at = spots.flatMap(s => [[0, 0], [.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].map(([a, b]) => { const w = s.p.r ? s.p.r * 1.4 : s.p.w, d = s.p.r ? s.p.r * 1.4 : s.p.d, c = Math.cos(s.p.a ?? 0), n = Math.sin(s.p.a ?? 0); return { s, x: s.x + c * a * w + n * b * d, z: s.z - n * a * w + c * b * d, y: -9 } }))
      const C = 2, cells = new Map(); for (const q of at) { const k = `${Math.floor(q.x / C)},${Math.floor(q.z / C)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q) }
      for (const pos of P) for (let i = 0; i < pos.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = [pos[i], pos[i + 1], pos[i + 2], pos[i + 3], pos[i + 4], pos[i + 5], pos[i + 6], pos[i + 7], pos[i + 8]], den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
        if (Math.abs(den) < 1e-10) continue
        for (let u = Math.floor(Math.min(ax, bx, cx) / C); u <= Math.floor(Math.max(ax, bx, cx) / C); u++) for (let v = Math.floor(Math.min(az, bz, cz) / C); v <= Math.floor(Math.max(az, bz, cz) / C); v++) for (const q of cells.get(`${u},${v}`) ?? []) {
          const s = ((bz - cz) * (q.x - cx) + (cx - bx) * (q.z - cz)) / den, t = ((cz - az) * (q.x - cx) + (ax - cx) * (q.z - cz)) / den
          if (s < 0 || t < 0 || s + t > 1) continue
          const y = s * ay + t * by + (1 - s - t) * cy
          if (y < q.s.p.top + .35 && y > q.y) q.y = y
        }
      }
      for (const q of at) q.s.seen.push(q.y)
      for (const { it, p, seen } of spots) if (Math.min(...seen.map(y => Math.abs(y - p.top))) > .12) off.push(`${it.kind} in ${id}: ${p.top.toFixed(2)}, drawn at ${seen.map(v => v.toFixed(2))}`)
    }
    expect([...new Set(off)]).toEqual([])
  }, 60000)
})

describe('what a jump takes', () => {
  test('benches, tables and loungers with a jump; the café\'s counter and the glass case only with a crouch-jump; a locker never', () => {
    for (const [kind, plain, tucked] of [['bench', .46, .46], ['curvebench', .46, .46], ['viewbench', .5, .5], ['lowtable', .4, .4], ['table', .775, .775], ['bed', .5, .5], ['cube', .45, .45], ['counter', 0, 1.01], ['glasscase', 0, 1.48], ['toybox', .55, .55], ['boards', 0, 1.08], ['lockers', 0, 0], ['coral', 0, 0], ['kiuas', 0, 0]]) {
      expect([kind, +onto(kind, false).toFixed(2)]).toEqual([kind, +plain.toFixed(2)]); expect([kind, +onto(kind, true).toFixed(2)]).toEqual([kind, +tucked.toFixed(2)])
    }
  })
  test('nothing is walked up on without a jump, but for a slide\'s foot and the white slope', () => {
    for (const it of ITEMS) for (const p of partsOf(it)) if (p.top < Infinity && !['minislide', 'wedge'].includes(it.kind)) expect([it.kind, p.top - heightOf(it) > JUMP.kerb]).toEqual([it.kind, true])
  })
  const mid = ([x0, z0, x1, z1, y]) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y, nx: x0 === x1 ? 1 : 0, nz: x0 === x1 ? 0 : 1, l: Math.hypot(x1 - x0, z1 - z0) })
  test('every railing: not walked through, not jumped over, but crouch-jumped over, at any frame rate, down unhurt', () => {
    let n = 0
    for (const q of RAILS.map(mid)) for (const e of [-1, 1]) {
      const sx = q.x - q.nx * e * .9, sz = q.z - q.nz * e * .9
      if (q.l < 2 || floorAt(sx, sz, q.y) !== q.y || !clear(sx, sz, q.y) || floorAt(q.x + q.nx * e, q.z + q.nz * e, q.y) > q.y - 1) continue
      const yaw = Math.atan2(-q.nx * e, -q.nz * e), past = ({ me }) => (me.x - q.x) * q.nx * e + (me.z - q.z) * q.nz * e > 0
      n++
      for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
        expect(past(leap(sx, q.y, sz, yaw, { jump: false, secs: 1.5, dt }))).toBe(false); expect(past(leap(sx, q.y, sz, yaw, { tuck: false, dt, run: true }))).toBe(false)
        const over = leap(sx, q.y, sz, yaw, { dt }); expect([q.x, q.z, e, past(over)]).toEqual([q.x, q.z, e, true])
        expect(over.me.legs).toMatchObject({ up: false, h: 0 }); expect(over.seen.length).toBeGreaterThan(0)
      }
    }
    expect(n).toBeGreaterThan(10)
  })
  test('the wall along the sun stair\'s terrace: up on it, and down into the water from there', () => {
    const at = [-59.5, 2.6, -84.8]
    expect(leap(...at, PI, { tuck: false }).me.y).toBeCloseTo(2.6, 1)
    const { me } = leap(...at, PI); expect(me.y).toBeCloseTo(3.55, 1)
    for (let t = 0; t < 2; t += DT) stepBather(me, { f: 1 }, DT, env)
    expect(me.pool.id).toBe('sol')
  })
  test('off a table one walks as one likes', () => {
    const it = ITEMS.find(i => i.kind === 'table' && i.room === 'aula'), me = createBather({ x: it.x, y: UP + .775, z: it.z, yaw: .5, pitch: 0 })
    settle(me); expect(me.y).toBeCloseTo(UP + .775, 2)
    for (let t = 0; t < 1.5; t += DT) stepBather(me, { f: 1 }, DT, env)
    expect(me.legs.up).toBe(false); expect(me.y).toBeLessThan(UP + .6)
  })
  test('under a low ceiling and in a doorway a jump stops at the head, and nobody is thrown anywhere', () => {
    const p = PORTALS.find(q => q.b === 'dOmk'), x = p.c, z = (p.lo + p.hi) / 2, { me, top } = leap(x, UP, z, 0, { f: 0, tuck: false })
    expect(top).toBeLessThan(p.h - 1.7); expect(Math.hypot(me.x - x, me.z - z)).toBeLessThan(.01)
  })
  test('up the slide\'s tube from the tower, and along it', () => {
    const { me } = leap(84.4, 7.6, 4.95, PI / 2); expect(me.y).toBeLessThan(7.6)
    const tube = env.list.find(o => o.r === .72 && o.x < 72 && o.top > 6); settle(Object.assign(me, createBather({ x: tube.x, y: tube.top, z: tube.z, yaw: 0, pitch: 0 }))); expect(me.y).toBeGreaterThan(tube.top - .1)
  })
})

describe('into the water', () => {
  test('from the balcony into the lagoon: through the air, with a splash, under and up again', () => {
    const me = createBather({ x: -38.9, y: 9, z: -52, yaw: -PI / 2, pitch: 0 }), seen = []; let under = false, high = 0
    for (let t = 0; t < 4; t += DT) { const e = stepBather(me, { f: t < 1 ? 1 : 0, jump: t < .05, crouch: t > .08 && t < .6 }, DT, env); if (e) seen.push([e, t]); under ||= me.under; if (me.legs.up && me.pool) high = Math.max(high, me.legs.h); if (me.legs.up && me.y + me.legs.h > 1) expect(me.wade).toBe(0) }
    expect(high).toBeGreaterThan(5); expect(seen.filter(([e]) => e === 'splash').length).toBe(1); expect(seen[0][1]).toBeGreaterThan(1)
    expect(under).toBe(true); expect(me.swim).toBe(true); expect(me.under).toBe(false); expect(me.pool.id).toBe('lagun')
  })
  test('off a starting block', () => {
    const it = ITEMS.find(i => i.kind === 'start' && i.x < 0), me = settle(createBather({ x: it.x, y: .52, z: it.z, yaw: -PI / 2, pitch: 0 })); expect(me.y).toBeCloseTo(.52, 2)
    for (let t = 0; t < 2; t += DT) stepBather(me, { f: 1, jump: t < .05 }, DT, env)
    expect(me.swim).toBe(true); expect(me.pool.id).toBe('tavling')
  })
  test('out of waist-deep water with a crouch-jump', () => {
    const x = 6, z = 6.6, me = settle(createBather({ x, y: -.95, z, yaw: 0, pitch: 0 })); expect(me.wade).toBeGreaterThan(.6); expect(me.swim).toBe(false)
    expect(leap(x, -.95, z, 0).me.y).toBeGreaterThan(-.95)
  })
})

describe('all over the hall', () => {
  const inside = me => roomAt(me.x, me.z, me.y + 1.6) || PORTALS.some(({ box: [a, b, c, d] }) => me.x > a - .3 && me.x < b + .3 && me.z > c - .3 && me.z < d + .3)
  const r = rng(11), places = env.list.map(o => ({ o, a: r() * 2 * PI })).filter(() => r() < .9)
  // where one can be beside or on a thing: on every floor there is
  function* starts(n) {
    for (let k = 0; k < n; k++) {
      const { o } = places[Math.floor(r() * places.length)], a = r() * 2 * PI, d = r() * ((o.r ?? Math.max(o.w, o.d) / 2) + .6), x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d
      for (const from of [0, 1.7, 3.3, UP + .1, 9.2]) { const y = env.standAt(x, z, from, 0, 1.3); if (y > -2.5 && clear(x, z, y) && roomAt(x, z, y + .6)) { yield [x, y, z]; break } }
    }
  }
  test('a jump from anywhere never ends outside the building, nor under its floor', () => {
    let n = 0
    for (const [x, y, z] of starts(5000)) {
      const { me } = leap(x, y, z, r() * 2 * PI, { dt: 1 / 30, run: r() < .5 }); n++
      if (!inside(me) || me.y < -2.6 || !Number.isFinite(me.x + me.y + me.z)) throw new Error(`out at ${me.x}, ${me.y}, ${me.z} from ${x}, ${y}, ${z}`)
    }
    expect(n).toBeGreaterThan(2500)
  }, 60000)
  test('wherever somebody comes down, they get away again', () => {
    let n = 0
    for (const at of starts(900)) {
      const { me: s } = leap(...at, r() * 2 * PI, { dt: 1 / 30 }), seen = new Set(), q = [[s.x, s.y, s.z]]; let free = false
      while (q.length && !free) {
        const [x, y, z] = q.shift()
        for (let i = 0; i < 12 && !free; i++) {
          const { me } = leap(x, y, z, i * PI / 6 + .1, { dt: 1 / 30, secs: 1.5 }), key = `${Math.round(me.x * 2)},${Math.round(me.y * 2)},${Math.round(me.z * 2)}`
          free = Math.hypot(me.x - s.x, me.z - s.z) > 5 || me.swim || !!waterAt(me.x, me.z, me.y) && me.wade > .5 || seen.size > 60
          if (!seen.has(key)) { seen.add(key); q.push([me.x, me.y, me.z]) }
        }
      }
      if (!free) throw new Error(`stuck at ${s.x}, ${s.y}, ${s.z}`)
      n++
    }
    expect(n).toBeGreaterThan(400)
  }, 60000)
  test('every stair is still walked up', () => {
    for (const s of STAIRS) {
      const [x0, x1, z0, z1] = s.box, up = s.up === 's', me = createBather({ x: (x0 + x1) / 2, z: up ? z0 - .5 : z1 + .5, y: Math.max(s.y0, -1.2), yaw: up ? PI : 0, pitch: 0 })
      for (let t = 0; t < 9 && me.y < s.y1 - .05; t += DT) stepBather(me, { f: 1 }, DT, env)
      expect([s.id, me.y > s.y1 - .06]).toEqual([s.id, true])
    }
  })
})
