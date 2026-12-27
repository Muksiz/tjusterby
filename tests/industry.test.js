// The industry's yards (src/world/industry.js): the ground level under a yard's paving and untouched away from it and on the
// roads, and the dump trucks' tips in the yards running from the road's edge to a pile on the yard itself.
import { describe, expect, test } from 'bun:test'
import { YARDS, PAVED, onYard, outside, yardAt, yardGround, yardTips, yardUV } from '../src/world/industry.js'
import { tipEnd } from '../src/world/land.js'

const far = () => 50, hill = (x, z) => 4 + Math.sin(x / 9) + Math.cos(z / 7)
const plant = YARDS.find(y => y.poly && !y.dump), ground = road => yardGround(hill, { [plant.id]: 12 }, road)

describe("the industry's yards", () => {
  test("a yard's frame and back", () => {
    const [u, v] = yardUV(plant, ...yardAt(plant, 7, -11))
    expect(u).toBeCloseTo(7, 6); expect(v).toBeCloseTo(-11, 6)
  })
  test('how far outside a yard a point is', () => {
    const P = [[0, 0], [10, 0], [10, 10], [0, 10]]
    expect(outside(P, 5, 7)).toBeCloseTo(-3, 6); expect(outside(P, 13, 5)).toBeCloseTo(3, 6); expect(outside(P, 13, 14)).toBeCloseTo(5, 6)
  })
  test('the ground is level under the paving, eases out to the land round it, and leaves the rest alone', () => {
    const h = ground(far), xs = plant.poly.map(p => p[0]), right = Math.max(...xs)
    for (const [u, v] of plant.poly) expect(h(...yardAt(plant, u * .9, v * .9))).toBeCloseTo(12 - PAVED, 6)
    const near = h(...yardAt(plant, right + 5, 0)), here = hill(...yardAt(plant, right + 5, 0))
    expect(near).toBeGreaterThan(here); expect(near).toBeLessThan(12)
    const p = yardAt(plant, right + 40, 0)
    expect(h(...p)).toBe(hill(...p))
  })
  test('a road beside a yard keeps its ground', () => {
    const p = yardAt(plant, Math.max(...plant.poly.map(q => q[0])) + 4, 0)
    expect(ground(() => 0)(...p)).toBe(hill(...p))
  })
  test('each tip starts at the edge of the road and the trucks stop on the yard', () => {
    // (the road: what lies more than 6 outside every yard)
    const roadD = (x, z) => onYard(x, z, 6) ? 1 : 0, tips = yardTips(roadD)
    expect(Object.keys(tips).sort()).toEqual(YARDS.filter(y => y.dump).map(y => y.dump.key).sort())
    for (const sp of Object.values(tips)) {
      expect(roadD(...sp[0])).toBe(1); expect(onYard(...sp[0])).toBe(false)
      expect(onYard(...tipEnd(sp))).toBe(true); expect(onYard(...sp[1])).toBe(true); expect(sp.paved).toBe(true)
    }
  })
  test("a quay's ground is not spread out over the sea beside it", () => {
    const quay = YARDS.find(y => y.quay), sea = () => 0, h = yardGround(sea, { [quay.id]: 1 }, far), left = Math.min(...quay.poly.map(p => p[0]))
    expect(h(...yardAt(quay, left - 4, 20))).toBe(0)
  })
})
