// The bicycle's wheelie at the refinery (oilwheelie.js, oildrive.js): Shift lifts the front wheel, held too long the bicycle
// goes over, and it gets up by itself with the rider still on it.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GATE_AT, buildPlan, ground } from '../src/world/oil/oilplan.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { createRides } from '../src/world/oil/oildrive.js'
import { FALL, WHEELIE } from '../src/world/oil/oilwheelie.js'

let env
beforeAll(() => { env = createEnv(buildPlan().site, ground) })
afterAll(() => { env = null })
const start = (kind = 'bike') => { const R = createRides({ env }), q = R.list.find(o => o.kind === kind); q.home = { x: -140, z: GATE_AT.z, h: 0 }; R.park(q); R.enter(q); return [R, q] }
// (seen: the highest the front came, how often it fell and landed, each frame)
const go = (R, input, secs, dt = 1 / 60, each) => { const seen = { up: 0, fell: 0, land: 0 }; for (let t = 0; t < secs; t += dt) { const q = R.on, e = R.drive(typeof input === 'function' ? input(q) : input, dt); seen.up = Math.max(seen.up, q.up); seen.fell += e.fell; seen.land += e.land > 0; each?.(q) } return seen }

test('Shift lifts the front wheel, and it comes down again when let go in time', () => {
  const [R, q] = start(); go(R, { f: 1 }, 2)
  expect(go(R, { f: 1, run: true }, .8).fell).toBe(0); expect(q.up).toBeGreaterThan(.4); expect(q.up).toBeLessThan(WHEELIE.over)
  const seen = go(R, { f: 1 }, 1.5)
  expect(q.up).toBe(0); expect(seen.land).toBe(1); expect(seen.fell).toBe(0); expect(q.v).toBeGreaterThan(3)
})
test('held too long it goes over, falls, and gets up with the rider on it, ready to ride', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
    const [R, q] = start(); go(R, { f: 1 }, 2)
    let t = 0; while (!q.fall && t < 5) { R.drive({ f: 1, run: true }, dt); t += dt }
    expect(t).toBeGreaterThan(1.2); expect(t).toBeLessThan(2.6)
    // (nothing jumps from one frame to the next, on the way down or up)
    let up = q.up, tip = q.tip
    const seen = go(R, { f: 1, run: true }, FALL.rise, dt, o => { expect(Math.abs(o.up - up)).toBeLessThan(5.5 * dt + .02); expect(Math.abs(o.tip - tip)).toBeLessThan(5 * dt + .02); up = o.up; tip = o.tip })
    expect(seen.fell).toBe(1); expect(Math.abs(q.tip)).toBeGreaterThan(1); expect(q.v).toBeLessThan(.2)
    // (Shift still down: it rides off, but does not go over again until it is pressed anew)
    const after = go(R, { f: 1, run: true }, 4, dt)
    expect([R.on, q.up, q.tip, q.fall, after.fell]).toEqual([q, 0, 0, 0, 0]); expect(q.v).toBeGreaterThan(3)
    go(R, { f: 1 }, .1, dt); go(R, { f: 1, run: true }, .5, dt); expect(q.up).toBeGreaterThan(.2)
  }
})
test('pressed and let go in turn, the wheelie can be held for long', () => {
  const [R] = start(); go(R, { f: 1 }, 2); go(R, { f: 1, run: true }, .7)
  let low = 9
  const seen = go(R, q => ({ f: 1, run: q.up < .6 }), 6, 1 / 60, q => { low = Math.min(low, q.up) })
  expect(seen.fell).toBe(0); expect(low).toBeGreaterThan(.3); expect(seen.up).toBeLessThan(.9)
})
test('standing still, or having just got on with Shift down, nothing is lifted; the brake brings it down', () => {
  const [R, q] = start()
  expect(go(R, { f: 0, run: true }, 2).up).toBe(0)
  expect(go(R, { f: 1, run: true }, 3).up).toBe(0)
  go(R, { f: 1 }, .1); go(R, { f: 1, run: true }, .9); const { up } = q; expect(up).toBeGreaterThan(.4)
  go(R, { f: 1, run: true, jump: true }, .5); expect(q.up).toBe(0)
})
test('a bicycle is no faster with Shift, and a van never lifts', () => {
  const [A, a] = start(), [B, b] = start(); go(A, { f: 1 }, 5); go(B, { f: 1 }, 4.5); go(B, { f: 1, run: true }, .5)
  expect(b.v).toBeLessThan(a.v + .05)
  const [V, v] = start('van'); go(V, { f: 1 }, 2); expect(go(V, { f: 1, run: true }, 3).up).toBe(0); expect(v.tip).toBe(0)
})
test('left in the middle of a wheelie or a fall, it comes to stand', () => {
  for (const secs of [.8, 2.6]) {
    const [R, q] = start(); go(R, { f: 1 }, 2); go(R, { f: 1, run: true }, secs); expect(q.up + Math.abs(q.tip)).toBeGreaterThan(.3)
    expect(R.exit()).not.toBe(null)
    for (let i = 0; i < 90; i++) R.update(1 / 60, { x: q.x + 1, z: q.z })
    expect([q.up, q.tip, q.fall]).toEqual([0, 0, 0])
    R.enter(q); expect(go(R, { f: 1 }, 2).fell).toBe(0); expect(q.v).toBeGreaterThan(2)
  }
})
test('it falls to the side where there is room', () => {
  const [R, q] = start(), { pushWide } = env
  try {
    for (const [side, wall] of [[-1, o => o < GATE_AT.z - .3], [1, o => o > GATE_AT.z + .3]]) {
      R.park(q); R.enter(q); env.pushWide = pushWide; go(R, { f: 1 }, 2)
      env.pushWide = (x, z, _lo, _hi, o) => { o.x = x; o.z = wall(z) ? z + side * -.5 : z; return o }
      let t = 0; while (!q.fall && t++ < 300) R.drive({ f: 1, run: true }, 1 / 60)
      expect(q.side).toBe(side)
    }
  } finally { env.pushWide = pushWide }
})
// (as the game goes on after the player looked at another window: oildrive.js drive)
test('a frame with no time in it changes nothing, up on one wheel or falling', () => {
  const [R, q] = start(); go(R, { f: 1 }, 2)
  const still = () => { const before = structuredClone({ ...q, K: null }); R.drive({ f: 1, run: true }, 0); expect({ ...q, K: null }).toEqual(before) }
  go(R, { f: 1, run: true }, .8); expect(q.up).toBeGreaterThan(.4); still()
  for (let t = 0; !q.fall && t < 5; t += 1 / 60) R.drive({ f: 1, run: true }, 1 / 60)
  expect(q.fall).toBeGreaterThan(0); still()
  go(R, {}, FALL.up + .5)
  for (const k of ['up', 'upV', 'tip', 'fall', 'v', 'x', 'z', 'lean']) expect([k, Number.isFinite(q[k])]).toEqual([k, true])
})
