// Jumping in the cabin on Emsalö and its yard (src/world/cabin/cabinwalk.js): what a jump takes and what a crouch-jump
// takes, over the railings and down unhurt, nobody through a wall, out to sea or stuck, and every thing one stands on as
// high as it is seen
import { describe, expect, test } from 'bun:test'
import '../scripts/lib/canvas-stub.js'
import { BOUNDS, DECK, HOUSE, LEAVES, PORCH, ROOMS, SAUNA, SPAWN, STAIR, WATER, YARD, floorAt, groundAt, roofAt, roomAt } from '../src/world/cabin/cabinplan.js'
import { WALKER, createEnv, groundSolids, stepWalk, upperSolids } from '../src/world/cabin/cabinwalk.js'
import { trunks } from '../src/world/cabin/cabinvista.js'

const env = createEnv(trunks()), PI = Math.PI, N = 0, S = PI, W = PI / 2, E = -PI / 2, L = HOUSE.loft
// one jump from where somebody stands (tuck: a crouch-jump), walking on for `walk` seconds, down on their feet again
function leap(x, z, y, yaw, { jump = true, tuck = true, run = false, walk = .75, secs = 2, dt = 1 / 60, f = 1 } = {}) {
  const me = { x, y, z, yaw, pitch: 0 }; let top = 0, landed = false, eye = 0
  for (let t = 0; t < secs; t += dt) {
    stepWalk(me, { f: t < walk ? f : 0, run, jump: jump && t < .05, crouch: tuck && t > .08 && t < 1 }, dt, env)
    top = Math.max(top, me.y + me.legs.h - y); landed ||= me.legs.landed; eye = Math.max(eye, me.y + WALKER.eye + me.lift)
  }
  return { me, top, landed, eye }
}
const plain = { tuck: false }

describe('up on things', () => {
  // [what, from x, z, its floor, the way to it, how high it is, does a jump do, does a crouch-jump]
  const THINGS = [
    ['the sofa table', -4.8, -.6, 0, N, .43, true, true], ['the dining table', -1.4, -1.85, 0, N, .75, true, true], ['the kitchen table', -5.6, 2.55, 0, W, .74, true, true],
    ['the worktop', -4, 3.6, 0, S, .9, false, true], ['the piano', -1.5, -1.6, 0, E, 1.22, false, true], ['the bed', 4.6, -1.3, 0, -.7, .62, true, true], ['the loft\'s sewing table', 4.9, 3.5, L, N, .75, true, true],
    ['the bath\'s rim', 3.3, 3.3, 0, E, .6, true, true], ['the sauna\'s lower bench', 12.8, -18.6, SAUNA.y, N, .55, true, true],
    ['the beehive', YARD.bikupor[0][0], YARD.bikupor[0][1] + .9, null, N, .97, false, true], ['the bench on the jetty', 1.6, -43, -2.28, N, .45, true, true],
  ]
  test('a table takes a jump, what is chest high a crouch in the air, and nothing is walked up on', () => {
    for (const [what, x, z, floor, yaw, h, one, two] of THINGS) {
      const y = floor ?? groundAt(x, z), base = what === 'the beehive' ? groundAt(...YARD.bikupor[0]) : y
      // (stopped at once when up there, so as not to walk off it again)
      const best = o => { let up = -9; for (const walk of [.25, .35, .45, .55, .65]) { const { me } = leap(x, z, y, yaw, { ...o, walk }); if (Math.abs(me.y - base - h) < .03) up = h } return up === h }
      expect([what, best({ jump: false, tuck: false }), best(plain), best({})]).toEqual([what, false, one, two])
    }
  })
  test('the same at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 60, 1 / 144]) { expect(leap(-4, 3.6, 0, S, { dt }).me.y).toBeCloseTo(.9, 2); expect(leap(-4, 3.6, 0, S, { dt, tuck: false }).me.y).toBeCloseTo(0, 2) }
  })
  test('up on the car: the bonnet with a crouch, up its windscreen on foot, and the roof', () => {
    const { x, z, ry } = YARD.bil, me = { x: x - Math.sin(ry) * 3.2, z: z - Math.cos(ry) * 3.2, yaw: ry + PI, pitch: 0 }
    me.y = groundAt(me.x, me.z)
    const g = groundAt(x, z); let bonnet = false, roof = 0
    for (let t = 0; t < 3; t += 1 / 60) { stepWalk(me, { f: 1, jump: t > .2 && t < .25, crouch: t > .3 && t < .9 }, 1 / 60, env); if (!me.legs.up) { bonnet ||= me.y - g > .55 && me.y - g < 1; roof = Math.max(roof, me.y - g) } }
    expect(bonnet).toBe(true); expect(roof).toBeGreaterThan(1.2)
  })
  test('off a thing one walks and falls, down on one\'s feet', () => {
    const { me, landed } = leap(-4, 4.3, .9, N, { jump: false, tuck: false })
    expect(landed).toBe(true); expect(me.y).toBeCloseTo(0, 2); expect(me.legs.up).toBe(false)
  })
  test('nothing low holds the head: under the ceiling one stoops', () => {
    for (const o of [plain, {}]) { expect(leap(-4, 3.4, 0, S, o).eye).toBeLessThan(HOUSE.ceil); expect(leap(12.8, -18.6, SAUNA.y, N, o).eye).toBeLessThan(1.2); expect(leap(1, 5.7, PORCH.y, N, { ...o, f: 0 }).eye).toBeLessThan(2.98) }
    // (the sofa's back stands under the big room's beam, and nothing is over the piano)
    expect(leap(-4.8, -3.08, .89, N, { ...plain, f: 0 }).eye).toBeLessThan(3.19); for (const z of [-1.05, -.6]) expect(leap(-.4, z, 1.22, N, { ...plain, f: 0 }).eye).toBeGreaterThan(3.4)
    // (and by the loft's low wall one stoops under the rafters, not into them)
    for (const z of [-3.7, 3.7]) expect(leap(1.3, z, L, N, { jump: false, tuck: false, f: 0 }).eye).toBeLessThan(roofAt(z) - .2)
  })
})

describe('over the railings', () => {
  const tries = (x, z, y, yaw, gone) => [{ jump: false, tuck: false }, plain, {}].map(o => { const r = leap(x, z, y, yaw, { ...o, run: true, secs: 2.5 }); return gone(r.me) })
  test('the terrace\'s and the porches\': a crouch-jump, nothing less', () => {
    expect(tries(3.2, -5.6, DECK.y, E, m => m.x > DECK.x1 + .1)).toEqual([false, false, true])
    expect(tries(-.6, -7.2, DECK.y, N, m => m.z < DECK.z0 - .1)).toEqual([false, false, true])
    expect(tries(1.4, 5.8, PORCH.y, E, m => m.x > PORCH.x1 + .1)).toEqual([false, false, true])
    expect(tries(8.6, -20, SAUNA.y, W, m => m.x < SAUNA.x0 - SAUNA.porch - .1)).toEqual([false, false, true])
  })
  test('from the loft over the balcony\'s, down in the big room, unhurt', () => {
    const over = m => m.x < -.3 && m.y < 1.3
    for (const z of [-2, -1, 0, .5]) expect([z, ...tries(.9, z, L, W, over)]).toEqual([z, false, false, true])
    const { me, landed } = leap(.9, -2, L, W, { run: true, secs: 2.5 })
    expect(landed).toBe(true); expect(me.legs.up).toBe(false); expect(roomAt(me.x, me.z, me.y)).toBe('stuga')
  })
  test('and over the one by the stairs, down on them', () => {
    const { me } = leap(.9, 2.2, L, E, { run: true, secs: 2.5 })
    expect(me.x).toBeGreaterThan(STAIR.x0); expect(me.x).toBeLessThan(STAIR.x1); expect(me.y).toBeLessThan(L - .5)
  })
})

test('nobody jumps through the wall over a door, but one walks in, and jumps on inside it no higher than the lintel', () => {
  for (const [x, z, y, yaw, inside] of [[.85, 6, PORCH.y, N, m => m.z < 4.6], [-2.65, 2, 0, N, m => m.z < .8], [3.9, .6, 0, N, m => m.z < -.6], [9.1, -18.77, SAUNA.y, E, m => m.x > 9.9]]) {
    expect(inside(leap(x, z, y, yaw, { jump: false, tuck: false, walk: 1.5 }).me)).toBe(true)
    // (in the air through the opening the eyes stay under its lintel)
    const me = { x, y, z, yaw, pitch: 0 }; let was = false, high = -9
    for (let t = 0; t < 2.5; t += 1 / 60) { stepWalk(me, { f: 1, run: true, jump: true }, 1 / 60, env); const now = inside(me); if (!was && !now) high = me.y + WALKER.eye + me.lift; was ||= now }
    expect(was).toBe(true); expect(high - y).toBeLessThan(2.2)
  }
})

// Everywhere one gets by walking, jumping and crouch-jumping: a flood, and the ways between its places
function flood(G = .5, dt = 1 / 30) {
  const key = m => `${Math.round(m.x / G)},${Math.round(m.y / .4)},${Math.round(m.z / G)}`, start = { ...SPAWN, y: groundAt(SPAWN.x, SPAWN.z) }, seen = new Map([[key(start), 0]]), at = [start], back = [[]]
  for (let i = 0; i < at.length; i++) for (let k = 0; k < 24; k++) {
    const p = at[i], mode = k >> 3, me = { x: p.x, y: p.y, z: p.z, yaw: (k & 7) * PI / 4 + mode * .2, pitch: 0 }
    for (let t = 0; t < (mode ? 3 : .3); t += dt) { stepWalk(me, { f: t < .7 ? 1 : 0, run: mode > 0, jump: mode && t < .04, crouch: mode === 2 && t > .1 && t < .9 }, dt, env); if (mode && t > .7 && !me.legs.up && me.legs.duck < .01) break }
    delete me.legs; delete me.lift
    const id = key(me); let j = seen.get(id)
    if (j === undefined) { seen.set(id, j = at.length); at.push(me); back.push([]) }
    if (j !== i) back[j].push(i)
  }
  return { at, back }
}
test('wherever one jumps one stays in the place, out of what is shut, and gets back', () => {
  const { at, back } = flood(), shut = [YARD.vedbod, YARD.dass, YARD.bathus, YARD.vaxthus], out = []
  for (const p of at) {
    const inside = shut.some(b => Math.abs(p.x - b.x) < b.w / 2 - .1 && Math.abs(p.z - b.z) < b.d / 2 - .1), sea = p.y < WATER - .36, off = p.x < BOUNDS.x0 || p.x > BOUNDS.x1 || p.z < BOUNDS.z0 || p.z > BOUNDS.z1, sunk = p.y < floorAt(p.x, p.z, p.y) - .1
    if (inside || sea || off || sunk) out.push([p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), inside, sea, off, sunk].join(' '))
  }
  expect(out).toEqual([])
  for (const id of Object.keys(ROOMS)) expect([id, at.some(p => roomAt(p.x, p.z, p.y) === id)]).toEqual([id, true])
  const home = new Set([0]), queue = [0]
  for (const j of queue) for (const i of back[j]) if (!home.has(i)) { home.add(i); queue.push(i) }
  expect(at.filter((_, i) => !home.has(i)).map(p => [p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2)].join(' '))).toEqual([])
}, 120000)

test('what one stands on is seen there: the models are as high as the solids say', async () => {
  const { Builder } = await import('../src/assets/cabin/kit.js'), { buildCabinShell } = await import('../src/assets/cabin/architecture.js'), { FURNISH } = await import('../src/assets/cabin/furnish.js')
  const B = new Builder(), C = .25, cells = new Map(), T = []
  buildCabinShell(B); for (const [, fn] of FURNISH) fn(B)
  for (const { list, geo } of B.finish()) {
    if (list === 'leaf' || list === 'glow') continue
    const P = geo.attributes.position.array, I = geo.index.array
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], n = T.push([P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]]) - 1
      for (let u = Math.floor(Math.min(P[a], P[b], P[c]) / C); u <= Math.max(P[a], P[b], P[c]) / C; u++) for (let v = Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) / C); v <= Math.max(P[a + 2], P[b + 2], P[c + 2]) / C; v++) { const k = u * 4096 + v; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(n) }
    }
  }
  // is something seen at (x, z) as high as y, give or take
  const seen = (x, z, y, near) => (cells.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) ?? []).some(n => {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = T[n], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
    if (Math.abs(d) < 1e-12) return false
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d
    return u >= 0 && v >= 0 && u + v <= 1 && Math.abs(u * ay + v * by + (1 - u - v) * cy - y) < near
  })
  const wrong = []
  for (const o of [...groundSolids(), ...upperSolids()]) {
    // (the wall under the balcony is the loft's floor, and one stands in the bath's water)
    // (nor is the player's car one of the yard's own things: tests/cars.test.js has it at home)
    if (!(o.top < Infinity) || o.top === L || o.top === .2 || Math.hypot(o.x - YARD.bil.x, o.z - YARD.bil.z) < 2.4) continue
    const c = Math.cos(o.a ?? 0), s = Math.sin(o.a ?? 0), hw = o.w ? o.w / 2 : o.r * .75, hd = o.d ? o.d / 2 : o.r * .75; let n = 0, ok = 0
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const u = ((i + .5) / 4.5 - 1) * hw, v = ((j + .5) / 4.5 - 1) * hd; n++; if (seen(o.x + c * u + s * v, o.z - s * u + c * v, o.top, .11)) ok++ }
    if (ok / n < .3) wrong.push(`${roomAt(o.x, o.z, o.top)} ${o.x.toFixed(2)} ${o.z.toFixed(2)} ${(o.w ?? o.r).toFixed(2)} top ${o.top.toFixed(2)}: ${(ok / n).toFixed(2)}`)
  }
  expect(wrong).toEqual([])
}, 120000)

test('nobody walks through an open door, from either side and anywhere along it', () => {
  for (const { id, x, y, z, ry, w } of LEAVES) {
    // u: along the leaf from its hinge, v: out from its face
    const c = Math.cos(ry), s = Math.sin(ry), to = (u, v) => [x + c * u + s * v, z - s * u + c * v], off = (px, pz) => (px - x) * s + (pz - z) * c, along = (px, pz) => (px - x) * c - (pz - z) * s
    let tried = 0
    for (const side of [-1, 1]) for (let u = .1; u < w; u += .1) {
      const [px, pz] = to(u, side * .5), me = { x: px, z: pz, y: floorAt(px, pz, y), yaw: Math.atan2(side * s, side * c), pitch: 0 }, at = { x: px, z: pz }
      ;(y > L ? env.upper : env.ground).push(px, pz, WALKER.r, at, me.y + .1)
      if (Math.hypot(at.x - px, at.z - pz) > .01) continue // (something stands there, or a wall)
      tried++
      for (let t = 0; t < .6; t += 1 / 60) {
        const before = off(me.x, me.z); stepWalk(me, { f: 1, run: true }, 1 / 60, env)
        const a = along(me.x, me.z); if (a > 0 && a < w) expect([id, u.toFixed(1), Math.sign(before) === Math.sign(off(me.x, me.z))]).toEqual([id, u.toFixed(1), true])
      }
    }
    expect([id, tried > 0]).toEqual([id, true])
  }
})
