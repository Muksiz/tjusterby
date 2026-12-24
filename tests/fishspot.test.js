// Headless tests for the fishing spot's plan in src/world/fishspot.js, on the main map: run with `bun test`.
import { describe, expect, test, afterAll } from 'bun:test'
import { rng } from '../src/world/geo.js'
import { fishingPlan, shoreAngler, FISH_SPOT, FISH } from '../src/world/fishspot.js'
import { mainSea, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const { L } = mainSea()
const P = fishingPlan(L.sdf, rng(31))
const near = (p, d) => Math.hypot(p.x - FISH_SPOT.x, p.z - FISH_SPOT.z) <= d
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

describe('fishing spot', () => {
  test('the spot is in open water on the main map', () => {
    expect(L.isWater(FISH_SPOT.x, FISH_SPOT.z)).toBe(true)
    expect(L.sdf(FISH_SPOT.x, FISH_SPOT.z)).toBeLessThan(-5)
  })

  test('summer: every boat is in deep enough water, inside the spot, apart from the others, with an angler or two', () => {
    expect(P.boats.length).toBe(FISH.boats)
    for (const b of P.boats) {
      expect(L.sdf(b.x, b.z)).toBeLessThan(FISH.boatSdf)
      expect(near(b, FISH_SPOT.r)).toBe(true)
      expect([1, 2]).toContain(b.anglers)
    }
    for (let i = 0; i < P.boats.length; i++) for (let j = i + 1; j < P.boats.length; j++) expect(gap(P.boats[i], P.boats[j])).toBeGreaterThanOrEqual(FISH.boatGap)
  })

  test('summer: the shore angler stands on land by the water, facing the spot', () => {
    expect(P.shore).not.toBeNull()
    expect(L.sdf(P.shore.x, P.shore.z)).toBeGreaterThan(0)
    expect(L.sdf(P.shore.x, P.shore.z)).toBeLessThan(4)
    expect(L.roadD(P.shore.x, P.shore.z)).toBeGreaterThan(3)
    const to = Math.atan2(FISH_SPOT.z - P.shore.z, FISH_SPOT.x - P.shore.x)
    expect(Math.abs(Math.atan2(Math.sin(to - P.shore.a), Math.cos(to - P.shore.a)))).toBeLessThan(.2)
  })

  test('winter: every hole and its fisher are on the ice, the holes apart, each fisher sitting by their hole facing it', () => {
    expect(P.holes).toHaveLength(3)
    for (const h of P.holes) {
      expect(L.sdf(h.x, h.z)).toBeLessThan(FISH.holeSdf)
      expect(L.sdf(h.fisher.x, h.fisher.z)).toBeLessThan(FISH.holeSdf)
      expect(near(h, FISH_SPOT.r)).toBe(true)
      expect(gap(h, h.fisher)).toBeCloseTo(FISH.seat, 6)
      // facing the hole: a step ahead of the fisher is closer to it
      const ahead = { x: h.fisher.x + Math.cos(h.fisher.a) * FISH.seat, z: h.fisher.z + Math.sin(h.fisher.a) * FISH.seat }
      expect(gap(ahead, h)).toBeLessThan(1e-6)
    }
    for (let i = 0; i < P.holes.length; i++) for (let j = i + 1; j < P.holes.length; j++) expect(gap(P.holes[i], P.holes[j])).toBeGreaterThanOrEqual(FISH.holeGap)
  })

  test('winter: the sled is on the ice and clear of the holes and fishers', () => {
    expect(P.sled).toBeTruthy()
    expect(L.sdf(P.sled.x, P.sled.z)).toBeLessThan(FISH.holeSdf)
    for (const h of P.holes) { expect(gap(P.sled, h)).toBeGreaterThanOrEqual(1.8); expect(gap(P.sled, h.fisher)).toBeGreaterThanOrEqual(1.8) }
  })

  test('winter: someone drills a new hole, on the ice, clear of the other holes, standing by the auger facing it', () => {
    const d = P.drill
    expect(d).toBeTruthy()
    expect(L.sdf(d.x, d.z)).toBeLessThan(FISH.holeSdf)
    expect(L.sdf(d.person.x, d.person.z)).toBeLessThan(FISH.holeSdf)
    expect(near(d, FISH_SPOT.r)).toBe(true)
    for (const h of P.holes) { expect(gap(d, h)).toBeGreaterThanOrEqual(FISH.holeGap); expect(gap(d.person, h.fisher)).toBeGreaterThan(1) }
    expect(gap(d, d.person)).toBeCloseTo(FISH.stand, 6)
    const ahead = { x: d.person.x + Math.cos(d.person.a) * FISH.stand, z: d.person.z + Math.sin(d.person.a) * FISH.stand }
    expect(gap(ahead, d)).toBeLessThan(1e-6)
    expect(gap(P.sled, d)).toBeGreaterThanOrEqual(1.8)
    expect(gap(P.sled, d.person)).toBeGreaterThanOrEqual(1.8)
  })

  test('winter: no tent on the ice', () => {
    expect(P.tent).toBeUndefined()
  })

  test('the same plan every time for the same seed, another for another', () => {
    expect(fishingPlan(L.sdf, rng(31))).toEqual(P)
    expect(fishingPlan(L.sdf, rng(32))).not.toEqual(P)
  })

  test('with no water anywhere there is nothing to fish from, and no shore to stand on in open sea', () => {
    const dry = fishingPlan(() => 10, rng(1))
    expect(dry.boats).toEqual([])
    expect(dry.holes).toEqual([])
    expect(dry.sled).toBeNull()
    expect(dry.drill).toBeNull()
    expect(shoreAngler(() => -50)).toBeNull()
  })
})
