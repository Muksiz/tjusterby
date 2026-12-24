// The butterflies and the bees in the garden at home (world/home/gardenlife.js): where they fly, and that a bee goes from
// flower to flower without a jump.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { BEES, BUTTERFLIES, beeAt, beeFlowers, butterflyAt } from '../src/world/home/gardenlife.js'
import { HOME_LAYOUT } from '../src/world/home/homelayout.js'
import { buildHomeBackyard } from '../src/assets/home/backyard.js'
import { homeClimate } from '../src/world/home/homeclimate.js'

const FLOWERS = [[0, .5, 0], [.4, .45, .1], [.1, .5, .6], [-.5, .42, .2], [.2, .47, -.4]]

describe('the insects of the garden', () => {
  test('a bee moves smoothly, sits on each flower for a while and never flies to the one it is on', () => {
    for (const flowers of [FLOWERS, FLOWERS.slice(0, 2), FLOWERS.slice(0, 3)]) for (let k = 0; k < 5; k++) {
      const visits = []
      let last = null, sat = 0, n = 0
      for (let t = 0; t < 90; t += 1 / 60) {
        const p = beeAt(k, flowers, t)
        for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true)
        if (last) {
          expect(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z)).toBeLessThan(.05)
          expect(Math.abs(Math.sin((p.yaw - last.yaw) / 2))).toBeLessThan(.2)
        }
        const on = flowers.findIndex(([x, y, z]) => Math.hypot(p.x - x, p.y - y, p.z - z) < .012)
        n++
        if (p.fly === 0) { sat++; expect(on).toBeGreaterThanOrEqual(0); if (!last || last.fly > 0) visits.push(on) }
        last = p
      }
      expect(sat / n).toBeGreaterThan(.4); expect(sat / n).toBeLessThan(.8)
      expect(visits.length).toBeGreaterThan(10)
      for (let i = 1; i < visits.length; i++) expect(visits[i]).not.toBe(visits[i - 1])
    }
  })

  test('each bee keeps to the flowers near its own spot, and there are some for each of them in the garden', () => {
    expect(beeFlowers([[0, 1, 0], [.5, 1, 0], [9, 1, 0]], [[0, 0]])).toEqual([[[0, 1, 0], [.5, 1, 0]]])
    expect(beeFlowers([], [[0, 0]])).toEqual([[]])
    const yard = buildHomeBackyard(), bees = yard.group.getObjectByName('bees'), climate = homeClimate({}, { sun: [0, .8, .6] })
    expect(bees.count).toBe(BEES.length)
    yard.update(10, climate, { x: 0, y: 1.7, z: -10 })
    expect(bees.visible).toBe(true)
    // (none by night)
    climate.night = 1
    yard.update(11, climate, { x: 0, y: 1.7, z: -10 })
    expect(bees.visible).toBe(false)
    yard.dispose()
  })

  test('the butterflies stay over the garden, their wings beating both ways', () => {
    const { fence } = HOME_LAYOUT
    for (const b of BUTTERFLIES) {
      let low = 9, high = -9
      for (let t = 0; t < 200; t += .05) {
        const p = butterflyAt(b, t)
        expect(p.x).toBeGreaterThan(fence.x0 + 1); expect(p.x).toBeLessThan(fence.x1 - 1)
        expect(p.z).toBeGreaterThan(fence.z0 + 1); expect(p.z).toBeLessThan(HOME_LAYOUT.backDeck.z0 + .5)
        expect(p.y).toBeGreaterThan(.5)
        low = Math.min(low, p.flap); high = Math.max(high, p.flap)
      }
      expect(low).toBeLessThan(0); expect(high).toBeGreaterThan(.8); expect(high).toBeLessThan(Math.PI / 2)
    }
  })
})
