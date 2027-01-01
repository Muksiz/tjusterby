// The player's boat on the map (src/world/boatride.js): it goes, turns, stops at the shore and lets one off there.
import { describe, expect, test } from 'bun:test'
import { BOAT_MOORED, BOAT_OUT, CABIN_GATE, createOuting } from '../src/story/drive.js'
import { BOAT, afloat, boatStep, byBoat, createBoat, landing } from '../src/world/boatride.js'
import { createSurface, solidGrid } from '../src/world/walk.js'
import { mainMap } from '../scripts/lib/mainmap.js'

// a sea with a shore at x = 40, and a rock in it
const ROCK = { x: 0, z: -60, r: 4 }
const env = (() => {
  const ground = x => x > 40 ? 1 : -3
  return { water: x => x < 39.5, level: x => x < 39.5 ? 0 : -Infinity, solids: solidGrid([ROCK]), surface: createSurface({ ground }), bounds: { x0: -2000, z0: -2000, x1: 200, z1: 2000 } }
})()
const go = (b, input, secs, e = env, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) boatStep(b, { f: 0, s: 0, ...input }, dt, e); return b }

describe('under way', () => {
  test('it gathers speed up to its top, slows by itself, and backs slowly', () => {
    const b = go(createBoat(0, 0, Math.PI), { f: 1 }, 12)
    expect(b.v).toBeGreaterThan(BOAT.top * .9); expect(b.v).toBeLessThanOrEqual(BOAT.top * 1.01); expect(b.x).toBeLessThan(-80); expect(b.z).toBeCloseTo(0, 3)
    go(b, {}, 12); expect(b.v).toBeLessThan(.6)
    go(b, { f: -1 }, 6); expect(b.v).toBeLessThan(-1); expect(b.v).toBeGreaterThan(-BOAT.astern * 1.05)
  })
  test('right is to the right of the bow, and not at all when it lies still', () => {
    const still = go(createBoat(0, 0, 0), { s: 1 }, 3); expect(still.h).toBeCloseTo(0, 6)
    // (bow to +x: starboard is +z)
    const b = go(createBoat(-500, 0, 0), { f: 1, s: 1 }, 2); expect(b.h).toBeLessThan(0); expect(b.z).toBeGreaterThan(0); expect(b.roll).toBeGreaterThan(0)
  })
  test('it goes the same at 20 and at 120 frames a second', () => {
    const a = go(createBoat(0, 0, Math.PI), { f: 1, s: .4 }, 4, env, 1 / 20), b = go(createBoat(0, 0, Math.PI), { f: 1, s: .4 }, 4, env, 1 / 120)
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1.5)
  })
})

describe('the shore', () => {
  test('it stops at land and at what stands in the water, and gets off again', () => {
    for (const b of [createBoat(0, 0, 0), createBoat(0, -20, Math.PI / 2)]) {
      let hit = 0; for (let i = 0; i < 300; i++) { boatStep(b, { f: 1, s: 0 }, 1 / 30, env); hit = Math.max(hit, b.bumped); expect(afloat(b.x, b.z, b.h, env)).toBe(true) }
      expect(hit).toBeGreaterThan(3)
      const { x, z } = b; go(b, { f: -1 }, 4); expect(Math.hypot(b.x - x, b.z - z)).toBeGreaterThan(3)
    }
  })
  test('one steps ashore only near it, onto land, and is by the boat there', () => {
    expect(landing(createBoat(0, 0, 0), env)).toBeNull()
    const b = createBoat(36, 0, 0), at = landing(b, env)
    expect(at.x).toBeGreaterThan(39); expect(byBoat(b, at.x, at.z)).toBe(true); expect(byBoat(b, 60, 0)).toBe(false)
  })
})

describe('on the real map', () => {
  const m = mainMap(), ground = (x, z) => m.L.height(x, z)
  const sea = { water: (x, z) => ground(x, z) < -.5, level: () => 0, solids: solidGrid([]), surface: createSurface({ ground }), bounds: null }
  test('it comes out afloat off the cabin and can go straight out to sea; where it is moored one can get at it from land', () => {
    expect(afloat(BOAT_OUT.x, BOAT_OUT.z, BOAT_OUT.h, sea)).toBe(true)
    const b = go(createBoat(BOAT_OUT.x, BOAT_OUT.z, BOAT_OUT.h), { f: 1 }, 6, sea); expect(BOAT_OUT.x - b.x).toBeGreaterThan(40)
    expect(afloat(BOAT_MOORED.x, BOAT_MOORED.z, BOAT_MOORED.h, sea)).toBe(true)
    const on = landing(BOAT_MOORED, { ...sea, water: (x, z) => ground(x, z) < .1 }); expect(on).not.toBeNull()
  })
  test('the cabin is gone in to at its gate once it has been lent, on foot or by car', () => {
    const { x, z } = CABIN_GATE, before = createOuting({ done: true }), lent = createOuting({ done: true, cabin: 'hit' }), after = createOuting({ done: true, cabin: 'oppen' })
    expect(ground(x, z)).toBeGreaterThan(0)
    expect(before.placeAt(x, z)).toBeNull(); expect(before.driveAt(x, z, 0)).toBeNull()
    expect(lent.placeAt(x + 4, z)).toMatchObject({ id: 'emsalo', near: true, enter: false }); expect(lent.placeAt(x, z).enter).toBe(true); expect(lent.driveAt(x + 2, z, 0)).toMatchObject({ id: 'emsalo', enter: true })
    expect(lent.target).toEqual(CABIN_GATE); expect(after.target).toBeNull(); expect(after.placeAt(x, z).enter).toBe(true)
  })
})
