// The industry's yards (src/world/industry.js): the ground level under a yard's paving and untouched away from it and on the
// roads, the dump trucks' tips in the yards running from the road's edge to a pile on the yard itself, and Dansholmen's model.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { YARDS, PAVED, onYard, outside, yardAt, yardBox, yardGround, yardSights, yardTips, yardUV } from '../src/world/industry.js'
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
  test('Dansholmen builds cleanly with walkable courtyard solids and spaced parked cars', async () => {
    const y = YARDS.find(o => o.id === 'dansholmen')
    expect(y).toBeTruthy()
    expect(yardSights().find(s => s.id === 'dansholmen')).toMatchObject({ name: 'Dansholmen' })
    const { dansholmen } = await import('../src/assets/buildings/industry.js')
    const g = dansholmen()
    const meshes = []
    g.traverse(m => { if (m.isMesh) meshes.push(m) })
    expect(meshes.length).toBeGreaterThan(2)
    expect(meshes.length).toBeLessThanOrEqual(8)
    for (const m of meshes) expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    // Parked cars sit inside the yard and do not overlap each other
    const { x0, x1, z0, z1 } = yardBox(y), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    const cars = g.userData.cars ?? []
    expect(cars.length).toBeGreaterThanOrEqual(3)
    for (let i = 0; i < cars.length; i++) {
      expect(outside(y.poly, cars[i].x + cx, cars[i].z + cz)).toBeLessThan(0)
      for (let j = i + 1; j < cars.length; j++) expect(Math.hypot(cars[i].x - cars[j].x, cars[i].z - cars[j].z)).toBeGreaterThan(2)
    }
    // First-person solids block buildings while keeping the entrance/courtyard clear
    const solids = g.userData.solids ?? []
    expect(solids.length).toBeGreaterThanOrEqual(3)
    const blocked = (u, v) => solids.some(s => Math.abs(u - (s.x + cx)) < s.w / 2 && Math.abs(v - (s.z + cz)) < s.d / 2)
    expect(blocked(-9, -8.4)).toBe(false)
    expect(blocked(-5, 0)).toBe(false)
    expect(blocked(7.4, 0)).toBe(true)
  })
  test('what blocks the way in a yard is what stands there, never the whole yard as one wall', async () => {
    const { YARD_MODELS } = await import('../src/assets/buildings/industry.js')
    const { meshFootprints } = await import('../src/world/firstperson.js')
    for (const y of YARDS) {
      const { x0, x1, z0, z1 } = yardBox(y), boxes = meshFootprints([YARD_MODELS[y.id]()], () => 0)
      // (in the yard's own frame round its middle)
      for (const b of boxes) expect([y.id, (b.w ?? 0) * (b.d ?? 0) < (x1 - x0) * (z1 - z0) * .4]).toEqual([y.id, true])
    }
  })
})
