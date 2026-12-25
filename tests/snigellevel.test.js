// Snigel (issue #316): the lot levelled at its roundabout's height, so Snigels infart runs level from the ring to the lot;
// the price sign wholly on the lot's green island; its asphalt reaching right to the rectangle that clips the infart
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect, beforeAll } from 'bun:test'
import { buildMain } from '../scripts/lib/mainmap.js'
import { SNIGEL_YARD, SNIGEL_TANK, ROAD_UP, snigelLevel, snigelAt } from '../src/world/land.js'
import { SIGN, snigel } from '../src/world/sites.js'

describe('Snigel', () => {
  let M
  beforeAll(() => { M = buildMain() })
  test('its lot at its roundabout height, the infart level from the ring to it', () => {
    const l = M.laid.find(q => q?.name === 'Snigels infart')
    expect(l?.ring).toBeTruthy()
    const ringY = M.N.nodes[l.ring].y
    expect(snigelLevel(M.laid, M.N)).toBeCloseTo(ringY - ROAD_UP, 5)
    // (the lot's pads at the ring's road height)
    const [sx, sz] = snigelAt(0, 0), mine = M.N.pads.filter(p => Math.hypot(p.line[0][0] - sx, p.line[0][1] - sz) < 60)
    expect(mine.length).toBeGreaterThan(4)
    for (const p of mine) expect(p.line[0].y).toBeCloseTo(ringY, 3)
    // (the infart's road: no grade from the ring up to the lot)
    const ys = Object.values(M.N.segs).filter(s => s.name === 'Snigels infart' || s.pts?.some(q => l.line.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < .01))).flatMap(s => s.pts.map(q => q[2])).filter(y => y != null)
    expect(ys.length).toBeGreaterThan(2)
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(.3)
  })
  test('its asphalt reaches the edges of the rectangle the roads under it are clipped to (no strip of ground at the infart)', () => {
    // (the lot's clip is its top's bounding box, kit.js lotMesh; the apron's rounded corners slid out past its edge once
    // stretched that box 0.11 past where the asphalt along the infart ended, and the ground showed between them)
    let top = null
    snigel(M.L).traverse(o => { if (!top && o.isMesh && o.material?.polygonOffset) top = o })
    top.geometry.computeBoundingBox()
    const b = top.geometry.boundingBox, [x0, , z0, z1] = SNIGEL_TANK.lot, [, ax1] = SNIGEL_TANK.apron
    expect(b.min.x).toBeCloseTo(x0, 3); expect(b.max.x).toBeCloseTo(ax1, 3)
    expect(b.min.z).toBeCloseTo(z0, 3); expect(b.max.z).toBeCloseTo(z1, 3)
    // (and along the infart, the apron's asphalt runs right out to that edge)
    const P = top.geometry.attributes.position
    let reach = -Infinity
    for (let k = 0; k < P.count; k++) if (Math.abs(P.getZ(k) - 1) < 2) reach = Math.max(reach, P.getX(k))
    expect(reach).toBeCloseTo(b.max.x, 3)
  })
  test('the price sign wholly on the green island (its legs and boards turned 45°: 1.94 each way)', () => {
    const [x0, x1, z0, z1] = SNIGEL_YARD.grass[0], r = 1.94
    expect(SIGN[0] - r).toBeGreaterThan(x0); expect(SIGN[0] + r).toBeLessThan(x1)
    expect(SIGN[1] - r).toBeGreaterThan(z0); expect(SIGN[1] + r).toBeLessThan(z1)
  })
})
