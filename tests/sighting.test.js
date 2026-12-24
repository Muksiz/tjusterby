// The rare sighting in the Hindhår forest: when he is there (src/world/sighting.js) and his model
// (src/assets/people/watcher.js); where he may sit on the main map is in worldtable.test.js. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { rng } from '../src/world/geo.js'
import { sighting, SIGHTING_CHANCE } from '../src/world/sighting.js'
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
