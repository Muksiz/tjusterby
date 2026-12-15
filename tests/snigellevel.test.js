// Snigel (issue #316): the lot levelled at its roundabout's height, so Snigels infart runs level from the ring to the lot;
// the price sign wholly on the lot's green island
import './canvas-stub.js'
import { describe, test, expect, beforeAll } from 'bun:test'
import { buildMain } from './mainmap.js'
import { SNIGEL_YARD, ROAD_UP, snigelLevel } from '../src/world/land.js'
import { SIGN } from '../src/world/sites.js'

describe('Snigel', () => {
  let M
  beforeAll(() => { M = buildMain() })
  test('its lot at its roundabout height, the infart level from the ring to it', () => {
    const l = M.laid.find(q => q?.name === 'Snigels infart')
    expect(l?.ring).toBeTruthy()
    const ringY = M.N.nodes[l.ring].y
    expect(snigelLevel(M.laid, M.N)).toBeCloseTo(ringY - ROAD_UP, 5)
    // (the lot's pads at the ring's road height)
    for (const p of M.N.pads) expect(p.line[0].y).toBeCloseTo(ringY, 3)
    // (the infart's road: no grade from the ring up to the lot)
    const ys = Object.values(M.N.segs).filter(s => s.name === 'Snigels infart' || s.pts?.some(q => l.line.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < .01))).flatMap(s => s.pts.map(q => q[2])).filter(y => y != null)
    expect(ys.length).toBeGreaterThan(2)
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(.3)
  })
  test('the price sign wholly on the green island (its legs and boards turned 45°: 1.94 each way)', () => {
    const [x0, x1, z0, z1] = SNIGEL_YARD.grass[0], r = 1.94
    expect(SIGN[0] - r).toBeGreaterThan(x0); expect(SIGN[0] + r).toBeLessThan(x1)
    expect(SIGN[1] - r).toBeGreaterThan(z0); expect(SIGN[1] + r).toBeLessThan(z1)
  })
})
