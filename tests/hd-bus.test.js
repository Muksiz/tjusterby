// The high-detail bus (src/assets-hd/bus.js) against the old one (assets/vehicles/bus10.js): the same frame and size, the old lamps
// left uncovered, every surface facing out, a triangle budget.
import { test, expect, describe } from 'bun:test'
import { hdBus, BUS } from '../src/assets-hd/bus.js'
import { rest, front, rear, sign, AXLES } from '../src/assets/vehicles/bus10.js'

const M = { carPaint: { key: 'carPaint' }, carRest: { key: 'carRest' }, metal: { key: 'metal' }, glass: { key: 'glass' } }
const geos = hdBus(M)
const all = [...geos.values()]
const tris = g => g.attributes.position.count / 3
const box = g => { g.computeBoundingBox(); return g.boundingBox }

describe('the high-detail bus', () => {
  test('the same frame and size as the old bus: nose to +x, wheels on the ground, the old length and height', () => {
    const o = box(rest), n = all.reduce((b, g) => b.union(box(g)), box(all[0]).clone())
    expect(n.min.y).toBeGreaterThan(-.02); expect(n.min.y).toBeLessThan(.02)
    expect(Math.abs(n.max.x - o.max.x)).toBeLessThan(.2); expect(Math.abs(n.min.x - o.min.x)).toBeLessThan(.25)
    expect(Math.abs(n.max.y - o.max.y)).toBeLessThan(.2)
    expect(n.max.z).toBeLessThan(o.max.z + .01); expect(n.max.z).toBeGreaterThan(1.3)
    expect(n.max.z + n.min.z).toBeCloseTo(0, 1)
  })
  test('its wheels run on the old axles', () => {
    expect(BUS.axles).toEqual(AXLES)
  })
  test('the old lamps and displays stand proud of the new body', () => {
    const body = geos.get(M.carPaint), bb = box(body)
    expect(bb.max.x).toBeLessThanOrEqual(box(front).max.x - .1)    // the headlamps (x 5.25–5.40) begin at its face
    expect(bb.min.x).toBeGreaterThanOrEqual(box(rear).min.x + .2)  // the tail lamps stand out behind it
    const s = box(sign)
    expect(s.min.z).toBeGreaterThan(-1.2); expect(s.max.y).toBeLessThan(3)
  })
  test('every body surface faces out, nothing is NaN, and it stays within a triangle budget', () => {
    const g = geos.get(M.carPaint), p = g.attributes.position, nrm = g.attributes.normal, c = box(g).getCenter(new (box(g).min.constructor)())
    let bad = 0
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 - c.x, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - c.y, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 - c.z
      if (nrm.getX(i) * cx + nrm.getY(i) * cy + nrm.getZ(i) * cz < 0) bad++
    }
    expect(bad).toBe(0)
    for (const geo of all) for (const v of geo.attributes.position.array) expect(Number.isFinite(v)).toBe(true)
    expect(all.reduce((n, geo) => n + tris(geo), 0)).toBeLessThan(9000)
  })
})
