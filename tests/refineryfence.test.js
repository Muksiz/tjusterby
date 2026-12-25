// Nobody gets into the map's refinery in first person (src/world/refinery.js shut and solids, walk.js): not on foot or
// by car, round the fence, at its gate or out of a parked car; and the hole in the fence still lets one into the level
// (src/story/drive.js). On flat dry ground, so that neither the sea nor a slope helps.
import { describe, expect, test } from 'bun:test'
import { planRefinery } from '../src/world/refinery.js'
import { FENCE, GATE, inFence } from '../src/world/refineryplan.js'
import { HOLE, SMOKERS, inHole } from '../src/story/drive.js'
import { solidGrid, createSurface, createWalker, walkStep, createCar, driveStep, exitSpot, freeSpot, WALKER } from '../src/world/walk.js'
import { shoreSpot } from '../src/world/sink.js'

const plan = planRefinery({ holes: [HOLE] })
const envOf = (more = [], shut = plan.shut) => ({
  solids: solidGrid([...plan.solids(), ...more]), surface: createSurface({ ground: () => 0 }),
  bounds: { x0: 0, z0: 0, x1: 2000, z1: 2000, shut },
})
const env = envOf()
// points every `step` along the fence, `off` outside it: { x, z, a (the way in, as atan2(dz, dx)) }
function round(step, off) {
  const out = []
  FENCE.forEach((a, i) => {
    const b = FENCE[(i + 1) % FENCE.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    for (let s = step / 2; s < l; s += step) {
      const x = a[0] + ux * s + uz * off, z = a[1] + uz * s - ux * off
      if (!inFence(x, z)) out.push({ x, z, a: Math.atan2(ux, -uz) })
    }
  })
  return out
}
// walks from (x, z) towards the angle a for t seconds, running and jumping; whether it ever got in
function walk(E, x, z, a, t = 3) {
  const me = createWalker(x, z, 0, Math.atan2(-Math.cos(a), -Math.sin(a)))
  for (let k = 0; k < t * 30; k++) { walkStep(me, { f: 1, s: 0, run: true, jump: k % 20 === 0 }, 1 / 30, E); if (inFence(me.x, me.z)) return true }
  return false
}

describe('the map\'s refinery is shut in first person', () => {
  test('on foot: not over or through the fence anywhere, straight or slanting', () => {
    for (const p of round(3, 2)) for (const d of [-1, 0, 1]) if (walk(env, p.x, p.z, p.a + d)) throw new Error(`in at ${p.x.toFixed(1)},${p.z.toFixed(1)}`)
  })

  test('at the gate, open as it looks: not between its pillars or round them, and the solids alone hold it', () => {
    const bare = envOf([], undefined)
    for (const E of [env, bare]) for (let z = GATE.z0 - 3; z <= GATE.z1 + 3; z += .5) for (const a of [-1.2, -.7, 0, .7, 1.2]) {
      const me = createWalker(GATE.x - 4, z, 0, Math.atan2(-Math.cos(a), -Math.sin(a)))
      // (in, then along whatever it met, both ways)
      for (const s of [0, 1, -1]) for (let k = 0; k < 90; k++) {
        walkStep(me, { f: 1, s, run: true }, 1 / 30, E)
        if (inFence(me.x, me.z)) throw new Error(`in at ${me.x.toFixed(1)},${me.z.toFixed(1)}`)
      }
    }
  })

  test('by car: not at any speed, forwards or backwards', () => {
    for (const p of [...round(12, 14), { x: GATE.x - 14, z: GATE.z - GATE.lane, a: 0 }, { x: GATE.x - 14, z: GATE.z + GATE.lane, a: 0 }]) for (const v of [6, 60, -7]) for (const kind of ['m5', 'supra']) {
      const car = createCar(p.x, p.z, 0, -p.a + (v < 0 ? Math.PI : 0), kind)
      car.v = v
      for (let k = 0; k < 60; k++) {
        driveStep(car, { f: Math.sign(v), s: 0 }, 1 / 20, env)
        if (inFence(car.x, car.z)) throw new Error(`in at ${car.x.toFixed(1)},${car.z.toFixed(1)}`)
      }
    }
  })

  test('nobody steps out of a car, or is set down, on the inside of the fence', () => {
    for (const p of round(5, 1.3)) for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const at = exitSpot(createCar(p.x, p.z, 0, -p.a + h), env)
      expect(at).not.toBeNull()
      expect(inFence(at.x, at.z)).toBe(false)
    }
    // (nor swims ashore there from a car that sank by the fence)
    for (const p of round(12, 4)) {
      const at = shoreSpot({ x: p.x, z: p.z, sunk: { shore: { x: p.x + Math.cos(p.a) * 8, z: p.z + Math.sin(p.a) * 8 } } }, env)
      expect(inFence(at.x, at.z)).toBe(false)
    }
    const near = freeSpot(env, GATE.x + 20, GATE.z, WALKER.r)
    expect(inFence(near.x, near.z)).toBe(false)
  })

  test('a passing truck cannot shove one in through the gate', () => {
    const me = createWalker(GATE.x - 1.2, GATE.z + GATE.lane, 0), truck = { x: me.x - 12, y: 0, z: me.z, hx: 1, hz: 0, half: 5, hw: 1.2, vx: 8, vz: 0 }
    const E = { ...env, vehicles: [truck] }
    for (let k = 0; k < 120; k++) { truck.x += .25; walkStep(me, { f: 0, s: 0 }, 1 / 30, E); expect(inFence(me.x, me.z)).toBe(false) }
  })
})

describe('the hole in the fence', () => {
  test('one can step into it, far enough for the level, and no further', () => {
    const me = createWalker(HOLE.x, HOLE.z + 4, 0, 0)
    let entered = false
    for (let k = 0; k < 90; k++) { walkStep(me, { f: 1, s: 0 }, 1 / 30, env); entered ||= inHole(me.x, me.z) }
    expect(entered).toBe(true)
    expect(inFence(me.x, me.z)).toBe(false)
    for (const x of [-1, -.5, 0, .5, 1]) for (const a of [-2.2, -1.57, -.9]) expect(walk(env, HOLE.x + x, HOLE.z + 3, a)).toBe(false)
  })

  test('the men who smoke there by day keep one out of it', () => {
    const day = envOf([...SMOKERS, { x: HOLE.x, z: HOLE.z, w: HOLE.w + .4, d: .4, a: 0 }])
    for (const x of [-1.5, -.5, 0, .5, 1.5]) for (const a of [-2.2, -1.57, -.9]) {
      const me = createWalker(HOLE.x + x, HOLE.z + 4, 0, Math.atan2(-Math.cos(a), -Math.sin(a)))
      for (let k = 0; k < 90; k++) { walkStep(me, { f: 1, s: 0, run: true }, 1 / 30, day); expect(inHole(me.x, me.z)).toBe(false) }
    }
  })
})
