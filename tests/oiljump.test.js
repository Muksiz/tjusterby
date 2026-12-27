// Jumping in the refinery (src/world/oil/oilwalk.js): what a jump takes, what a crouch-jump takes, down from any height
// unhurt, nobody stuck between things, out over the fence or past what the mission has shut (src/story/nasteworld.js)
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { GATE_AT, buildPlan, ground, inside, lift } from '../src/world/oil/oilplan.js'
import { JUMP, createClimber, createEnv, stepClimber } from '../src/world/oil/oilwalk.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { X, Z, nearRack, plotOf, storyGround } from '../src/world/oil/oilground.js'
import { createNaste, freshNaste } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { HATCH, STORE, THEFT, rackStairs, screens } from '../src/world/oil/oilstory.js'
import { VAPOUR, fenceRuns } from '../src/world/refineryplan.js'
import { dSeg, rng } from '../src/world/geo.js'

const { PI, cos, sin } = Math, DT = 1 / 60
// one jump in a direction (tuck: a crouch-jump) from where somebody stands, down on their feet again
function leap(env, x, y, z, yaw, { jump = true, tuck = true, run = true, secs = 12, dt = DT, f = 1 } = {}) {
  const me = createClimber({ x, y, z, yaw }); let landed = false, top = 0
  for (let t = 0; t < secs; t += dt) {
    const e = stepClimber(me, { f, run, jump: jump && t < .05, crouch: tuck && t > .08 && (me.legs.up || t < .2) }, dt, env)
    top = Math.max(top, me.y + me.legs.h - y); landed ||= e === 'land'
    if (t > .3 && !me.legs.up && (jump || t > 1)) break
  }
  return { me, landed, top }
}
// a place of its own: flat ground and what fn builds on it
const place = fn => { const s = createSite(); s.chunk('t'); fn(s); return createEnv(s, () => 0) }

describe('what a jump takes', () => {
  // (a thing h high two metres off, to the north: how high one stands after a jump at it, and what is come past)
  const at = (h, tuck, fn) => leap(place(s => fn(s, h)), 0, 0, 0, 0, { tuck, run: false }).me
  const block = (s, h) => s.wall(0, -2, 4, 2.6, 0, h)
  test('a table with a jump, a barrel on its pallet only with a crouch-jump, a container with neither', () => {
    for (const [h, plain, tucked] of [[.6, true, true], [.85, true, true], [1.16, false, true], [1.45, false, true], [2.6, false, false]]) {
      for (const [tuck, up] of [[false, plain], [true, tucked]]) { const me = at(h, tuck, block); expect([h, tuck, me.y]).toEqual([h, tuck, up ? h : 0]) }
    }
  })
  test('a railing: no walking and no jumping through it, but over it with a crouch-jump, and down', () => {
    const env = place(s => s.floor(-3, -1.5, 3, 3, 9, { rail: { n: true } }))
    expect(leap(env, 0, 9, 0, 0, { jump: false }).me).toMatchObject({ y: 9 }); expect(leap(env, 0, 9, 0, 0, { tuck: false }).me.z).toBeGreaterThan(-1.5)
    const { me, landed } = leap(env, 0, 9, 0, 0); expect(me.y).toBe(0); expect(me.z).toBeLessThan(-1.5); expect(landed).toBe(true)
    // (unhurt: on their feet, and off again at once)
    stepClimber(me, { f: 1 }, DT, env); expect(me.legs).toMatchObject({ up: false, h: 0 }); expect(leap(env, me.x, me.y, me.z, 0).landed).toBe(true)
  })
  test('the same at any frame rate', () => {
    const env = place(s => { s.floor(-3, -1.5, 3, 3, 9, { rail: { n: true } }) })
    for (const dt of [1 / 30, 1 / 60, 1 / 144]) { expect(leap(env, 0, 9, 0, 0, { dt }).me.y).toBe(0); expect(leap(env, 0, 9, 0, 0, { dt, tuck: false }).me.y).toBe(9) }
  })
  test('an open edge stops a walker, not somebody who jumps; off what one has jumped up on one walks', () => {
    const env = place(s => { s.floor(-3, -1.5, 3, 3, 4, { rail: {} }); s.wall(10, 0, 3, 3, 0, 1.2) })
    expect(leap(env, 0, 4, 0, 0, { jump: false }).me.y).toBe(4); expect(leap(env, 0, 4, 0, 0, { tuck: false }).me.y).toBe(0)
    const on = createClimber({ x: 10, y: 1.2, z: 0 }); let land = false; for (let t = 0; t < 1; t += DT) land ||= stepClimber(on, { f: 1 }, DT, env) === 'land'
    expect(on.y).toBe(0); expect(land).toBe(true)
  })
  test('a round vessel is stood on along its top, a thin pole and a greased pipe never', () => {
    const env = place(s => { s.wall(0, 0, 8, 2, 0, 3, { along: 'x' }); s.post(20, 0, .1, 0, 1); s.line(30, 0, 38, 0, 0, 1.2, .6, 8, true); s.wall(50, 0, .1, 6, 0, 1) })
    expect(env.standAt(0, 0, 3.1)).toBe(3); expect(env.standAt(0, .7, 3.1)).toBeCloseTo(2 + Math.sqrt(1 - .49), 1)
    for (const x of [20, 34, 50]) expect(env.standAt(x, 0, 2)).toBe(0)
  })
  test('a roof overhead stops the jump, and nobody is thrown out of it', () => {
    const env = place(s => s.wall(0, 0, 20, 20, 2.2, 2.5)), { me, top } = leap(env, 0, 0, 0, 0, { f: 0 })
    expect(top).toBeLessThan(1.2); expect(Math.hypot(me.x, me.z)).toBeLessThan(.01); expect(me.y).toBe(0)
  })
})

describe('the refinery', () => {
  storyGround(true); afterAll(() => storyGround(false))
  const { site } = buildPlan({ story: true }), env = createEnv(site, ground), r = rng(7)

  test('the flight behind the barred gate is not come down on from the walkway over it, but climbed once the gate is open', () => {
    const M = createNaste(freshNaste()), w = createNasteWorld(M, { line() {}, photo() {}, out() {} }), q = rackStairs(site), out = {}, y0 = lift(q.x, q.z)
    w.gateAt(q)
    const shut = createEnv(site, ground), plain = shut.push
    shut.push = (x, z, y, o, r2, knee, head) => { plain(x, z, y, o, r2, knee, head); if (w.push(o.x, o.z, y, r2, out)) { o.x = out.x; o.z = out.z } return o }
    const tries = e => { let n = 0; for (let x = q.x - 4; x < q.x + 4; x += .8) for (let z = q.z - 26; z < q.z - 13; z += .8) { const y = env.standAt(x, z, y0 + 17); if (y < y0 + 15) continue; for (let i = -3; i < 4; i++) { const { me } = leap(e, x, y, z, PI + i * .16, { dt: 1 / 30 }); if (Math.abs(me.x - q.x) < 2.5 && me.z > q.z - 9 && me.z < q.z && me.y > y0 + 1.8) n++ } } return n }
    expect(tries(shut)).toBe(0); M.begin(); expect(M.barred).toBe(true); Object.assign(M.kept, { step: 'tak' }); expect(M.barred).toBe(false); expect(tries(shut)).toBeGreaterThan(0)
  }, 30000)

  test('nobody jumps off warehouse 5\'s roof, nor over the cat to the bridge, before the pictures are taken', () => {
    const kept = { ...freshNaste(), step: 'tak' }, w = createNasteWorld(createNaste(kept), { line() {}, photo() {}, out() {} }), out = {}, E = createEnv(site, ground), plain = E.push
    E.push = (x, z, y, o, r2, knee, head) => { plain(x, z, y, o, r2, knee, head); w.bensa.see({ z: THEFT.z + 3 }); if (w.bensa.push(Object.assign(out, o), y, r2)) { o.x = out.x; o.z = out.z } return o }
    const { x0, x1, z0, z1, h } = STORE, off = m => m.y < h - .5 || m.z < z0 - .6 || m.z > z1 + .6 || m.x < x0 - .6 || m.x > x1 + .6, bad = []
    const go = (x, z, yaw) => { for (const run of [true, false]) { const { me } = leap(E, x, h, z, yaw, { run, dt: 1 / 30 }); if (off(me)) bad.push([x, z, yaw]) } }
    for (let x = x0 + 1; x < x1; x += 2.3) for (const i of [-.6, 0, .6]) { go(x, z0 + 1.2, i); go(x, z1 - 1.2, PI + i) } for (let z = z0 + 1; z < z1; z += 2.3) for (const i of [-.6, 0, .6]) { go(x0 + 1.2, z, PI / 2 + i); go(x1 - .8, z, -PI / 2 + i) }
    for (let x = -.7; x < .8; x += .1) go(THEFT.x + x, z0 + 1, 0)
    expect(bad).toEqual([])
    // (the hatch down is the way back, and once both are taken she runs and the bridge is open)
    expect(E.floorAt((HATCH[0] + HATCH[2]) / 2, (HATCH[1] + HATCH[3]) / 2, h)).toBeLessThan(1); kept.photos = { fat: 'x', skepp: 'x' }; expect(leap(E, THEFT.x, h, z0 + 1, 0, { jump: false }).me.z).toBeLessThan(z0 - 2)
  }, 30000)

  test('every high railing with nothing beyond it is crouch-jumped over, not walked or jumped through', () => {
    let n = 0, over = 0, through = 0
    for (const q of site.rails) {
      const l = Math.hypot(q.bx - q.ax, q.bz - q.az), x = (q.ax + q.bx) / 2, z = (q.az + q.bz) / 2
      if (q.h || Math.abs(q.a - STORE.h) < .1 && z > STORE.z0 - .5 || Math.abs(q.a - q.b) > .01 || l < 2 || q.a - ground(x, z) < 5 || r() > .25 || ground(x, z) < JUMP.none) continue // (none over the sea: nobody comes down in that; nor warehouse 5's, with wires over it)
      for (const e of [-1, 1]) {
        const nx = -(q.bz - q.az) / l * e, nz = (q.bx - q.ax) / l * e, sx = x - nx * .8, sz = z - nz * .8, o = { x: 0, z: 0 }
        const clear = d => { env.push(x + nx * d, z + nz * d, q.a, o); return Math.hypot(o.x - x - nx * d, o.z - z - nz * d) < 1e-6 }
        if (Math.abs(env.floorAt(sx, sz, q.a) - q.a) > .05 || ![-.8, -.4, 0, .4, .8, 1.3, 2, 3, 4].every(clear) || [.4, 1.2, 2, 3, 4].some(d => q.a - env.standAt(x + nx * d, z + nz * d, q.a, 0, 1.6) < 1.5) || env.ceilingAt(sx, sz, q.a) - q.a < 3.4) continue
        const yaw = Math.atan2(-nx, -nz), down = m => m.y < q.a - 1
        n++; if (down(leap(env, sx, q.a, sz, yaw, { jump: false, secs: 1 }).me) || down(leap(env, sx, q.a, sz, yaw, { tuck: false }).me)) through++
        const { me, landed } = leap(env, sx, q.a, sz, yaw); if (down(me) && landed) over++
      }
    }
    expect(n).toBeGreaterThan(20); expect(through).toBe(0); expect(over).toBe(n)
  }, 60000)

  test('from the harbour plant nobody jumps over to the rack\'s walkway, whose stairs are barred', () => {
    const [x0, z0, x1, z1] = plotOf(VAPOUR), tops = site.decks.filter(d => d.y > 5 && (d.x ?? d.x0) > x0 && (d.x ?? d.x1) < x1 && (d.z ?? d.z0) > z0 && (d.z ?? d.z1) < z1)
    expect(tops.length).toBeGreaterThan(5)
    for (const d of tops) for (let k = 0; k < 5; k++) for (const yaw of [PI / 2 - .5, PI / 2, PI / 2 + .5]) {
      const a = PI / 2 + k * PI / 4, R = d.r1 ? d.r1 - .4 : 0, x = d.r1 ? d.x + cos(a) * R : d.x0 + .5, z = d.r1 ? d.z + sin(a) * R : d.z0 + .4 + (d.z1 - d.z0 - .8) * k / 4
      const { me } = leap(env, x, d.y, z, yaw)
      expect(nearRack(me.x, me.z, 3.7) && me.y - lift(me.x, me.z) > 5).toBe(false)
    }
  }, 30000)
  test('nobody comes over the fence or into the sea, however high the start', () => {
    let far = 0
    for (let k = 0; k < 1500; k++) {
      const s = site.solids[Math.floor(r() * site.solids.length)], x = s.x ?? s.ax, z = s.z ?? s.az, y = env.standAt(x, z, 400)
      if (!inside(x, z) || y < 0) continue
      const { me } = leap(env, x, y, z, r() * 2 * PI, { dt: 1 / 30, secs: 20 })
      expect(me.y).toBeGreaterThan(JUMP.none); 
      // (out through the main gate is a way: oilworld.js turns the player round there)
      if (me.x < GATE_AT.x && me.z > GATE_AT.z0 && me.z < GATE_AT.z1) continue
      if (inside(me.x, me.z) || Math.hypot(me.x - x, me.z - z) < 1) far++; else throw new Error(`out at ${me.x}, ${me.z} from ${x}, ${y}, ${z}`)
    }
    expect(far).toBeGreaterThan(300)
  }, 60000)

  test('wherever somebody comes down, they get away again', () => {
    // (not in the 75 cm between the fence and the steel sheets inside it: both are shut to 300 m up, so nobody comes there)
    const fence = fenceRuns().map(([a, b]) => [[X(a[0]), Z(a[1])], [X(b[0]), Z(b[1])]]), between = (x, z) => fence.some(([a, b]) => dSeg(x, z, a, b) < .75) && screens().some(([ax, az, bx, bz]) => dSeg(x, z, [ax, az], [bx, bz]) < .75)
    let n = 0
    for (let k = 0; k < 4000; k++) {
      const s = site.solids[Math.floor(r() * site.solids.length)], a = r() * 2 * PI, d = (s.r ?? s.hw ?? .1) + .4, x = (s.x ?? s.ax) + Math.cos(a) * d, z = (s.z ?? s.az) + Math.sin(a) * d
      // (nor on the sliver of land outside the fence, where nobody comes)
      if (![0, 1, 2, 3, 4, 5, 6, 7].every(i => inside(x + Math.cos(i * PI / 4) * .6, z + Math.sin(i * PI / 4) * .6)) || between(x, z)) continue
      const me = createClimber({ x, y: env.standAt(x, z, 400), z }); for (let t = 0; t < .2; t += DT) stepClimber(me, {}, DT, env)
      const seen = new Set(), q = [[me.x, me.y, me.z]]; let free = false
      while (q.length && !free) { const [bx, by, bz] = q.shift(); for (let i = 0; i < 12 && !free; i++) { const { me: m } = leap(env, bx, by, bz, i * PI / 6 + .1, { dt: 1 / 30 }), key = `${Math.round(m.x * 2)},${Math.round(m.y * 2)},${Math.round(m.z * 2)}`; free = Math.hypot(m.x - me.x, m.z - me.z) > 6 || !!env.ladderAt(m.x, m.z, m.y) || seen.size > 80; if (!seen.has(key)) { seen.add(key); q.push([m.x, m.y, m.z]) } } }
      if (!free) throw new Error(`stuck at ${me.x}, ${me.y}, ${me.z}`)
      n++
    }
    expect(n).toBeGreaterThan(1500)
  }, 60000)
})
