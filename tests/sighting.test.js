// The rare sighting in the Hindhår forest: when he is there (src/world/sighting.js), where he may sit, and his model
// (src/assets/people/watcher.js). Run with `bun test`.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { buildLand, runwayLocal, fromRunway } from '../src/world/land.js'
import { buildAirForest } from '../src/world/nature.js'
import { rng, inPoly } from '../src/world/geo.js'
import { AIR, HINDHAR_FOREST } from '../src/data.js'
import { sighting, watcherSpots, SIGHTING_CHANCE, GAP, OFF, NEAR } from '../src/world/sighting.js'
import { watcher } from '../src/assets/people/watcher.js'

// a night and a day, in steps, as the world's eased night runs
const nightfall = s => { let at = -1; for (let n = 0; n <= 1; n += .05) at = s.update(n); return at }
const daybreak = s => { let at = -1; for (let n = 1; n >= 0; n -= .05) at = s.update(n); return at }

describe('when he is there', () => {
  test('it is rare: about one nightfall in fifty, and never by day', () => {
    expect(SIGHTING_CHANCE).toBeLessThanOrEqual(1 / 40)
    const s = sighting({ spots: 12, rnd: rng(5) })
    let seen = 0
    const N = 20000
    for (let i = 0; i < N; i++) { if (nightfall(s) >= 0) seen++; expect(daybreak(s)).toBe(-1) }
    expect(seen / N).toBeGreaterThan(SIGHTING_CHANCE * .8)
    expect(seen / N).toBeLessThan(SIGHTING_CHANCE * 1.2)
  })
  test('one roll a night: he stays the whole night, at one spot, however the night flickers above dusk', () => {
    const s = sighting({ spots: 5, chance: 1, rnd: rng(2) })
    const at = nightfall(s)
    expect(at).toBeGreaterThanOrEqual(0); expect(at).toBeLessThan(5)
    for (const n of [.9, .5, .45, 1, .41, .8]) expect(s.update(n)).toBe(at)
    expect(s.update(.3)).toBe(-1)
  })
  test('a night without him stays without him; no rolls by day', () => {
    let rolls = 0
    const rnd = () => { rolls++; return .99 }
    const s = sighting({ spots: 5, chance: .5, rnd })
    for (let i = 0; i < 50; i++) s.update(.2)
    expect(rolls).toBe(0)
    expect(nightfall(s)).toBe(-1)
    for (const n of [.5, 1, .45]) expect(s.update(n)).toBe(-1)
    expect(rolls).toBe(1)
  })
  test('no spots: never there', () => {
    const s = sighting({ spots: 0, chance: 1, rnd: rng(1) })
    expect(nightfall(s)).toBe(-1)
  })
})

describe('where he may sit', () => {
  const L = buildLand()
  const forest = buildAirForest(L, new THREE.Scene(), { u0: -AIR.len / 2 - 10, u1: AIR.len / 2 + 10, v0: -82, v1: 22, local: runwayLocal, at: fromRunway }, HINDHAR_FOREST)
  const spots = watcherSpots(L, forest.trees, rng(73))
  test('a dozen gaps in the Hindhår forest, off the roads and the water, clear of every trunk', () => {
    expect(spots.length).toBe(12)
    for (const p of spots) {
      expect(HINDHAR_FOREST.some(P => inPoly(p.x, p.z, P))).toBe(true)
      expect(L.isWater(p.x, p.z)).toBe(false)
      expect(L.inField(p.x, p.z) || L.builtUp(p.x, p.z) || L.nearSite(p.x, p.z) || L.keepOut(p.x, p.z, 8)).toBeFalsy()
      expect(L.roadD(p.x, p.z)).toBeGreaterThanOrEqual(OFF)
      expect(L.roadD(p.x, p.z)).toBeLessThanOrEqual(NEAR)
      for (const t of forest.trees) expect(Math.hypot(t.x - p.x, t.z - p.z)).toBeGreaterThanOrEqual(GAP)
    }
  })
  test('none on the airport plot, where the forest is felled', () => {
    const kept = forest.trees.filter(t => t.order >= 9)
    for (const p of spots) {
      const nearest = Math.min(...forest.trees.map(t => Math.hypot(t.x - p.x, t.z - p.z)))
      const nearestKept = Math.min(...kept.map(t => Math.hypot(t.x - p.x, t.z - p.z)))
      expect(nearestKept).toBe(nearest)
    }
  })
  test('each faces the nearest road: a step that way brings him closer to it', () => {
    for (const p of spots) expect(L.roadD(p.x + Math.sin(p.a) * 3, p.z + Math.cos(p.a) * 3)).toBeLessThan(L.roadD(p.x, p.z))
  })
})

describe('his model', () => {
  const boxOf = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o) }
  test('seated on his stool at the origin, about 5.5 tall, facing +z', () => {
    const g = watcher(), b = boxOf(g)
    expect(b.min.y).toBeGreaterThan(-.5); expect(b.min.y).toBeLessThan(.5)
    expect(b.max.y).toBeGreaterThan(4.5); expect(b.max.y).toBeLessThan(6.5)
    expect(Math.abs((b.min.x + b.max.x) / 2)).toBeLessThan(1)
    // his knees and feet stick out ahead of him (+z)
    expect(b.max.z).toBeGreaterThan(-b.min.z)
  })
  test('pose(t) moves him: the right arm pumps, and pose(0) is where he starts', () => {
    const g = watcher(), at = () => g.children.flatMap(c => [c.position.toArray(), c.rotation.toArray()]).flat()
    const all = () => { const out = []; g.traverse(o => out.push(...o.position.toArray(), o.rotation.x, o.rotation.z)); return out }
    const start = all()
    g.userData.pose(.2)
    expect(all()).not.toEqual(start)
    g.userData.pose(0)
    expect(all()).toEqual(start)
    expect(at().length).toBeGreaterThan(0)
  })
})
