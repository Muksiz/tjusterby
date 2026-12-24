// Borgå busstation (land.js BUS_ST, assets/buildings/busStation.js, sites.js busStation):
// every building, canopy, bike rack, parking bay and entrance pylon stays clear of buses sweeping
// BUS_ST.inn and BUS_ST.outt, and the 3D assets fit their declared footprints with night lighting.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { Path, sampleCurve } from '../src/world/geo.js'
import { BUS_ST, SITES, busStAt } from '../src/world/land.js'
import { dLine } from '../src/world/geo.js'
import { mainMap, mainRoutes } from '../scripts/lib/mainmap.js'
import { MAT } from '../src/world/kit.js'
import { busTerminal, busCanopy, busBikeShelter } from '../src/assets/buildings/busStation.js'

// Bus collision footprint (vehicles.js BOX.buss * BIG_SIZE)
const HL = 7 * .7, HW = 1.6 * .7

// Distance inside an axis-aligned rectangle [x0, x1, z0, z1] (> 0 inside, < 0 outside)
const inRect = ([x, z], [x0, x1, z0, z1]) => Math.min(x - x0, x1 - x, z - z0, z1 - z)

function busSweep(pts) {
  const P = new Path(sampleCurve(pts, .5).map(p => [p[0], p[1]]))
  const out = []
  for (let s = 0; s <= P.len; s += .25) {
    const a = P.at(s), d = P.dir(s)
    const fx = d[0], fz = d[1], rx = -fz, rz = fx
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      out.push([a[0] + fx * HL * sx + rx * HW * sz, a[2] + fz * HL * sx + rz * HW * sz])
    }
  }
  return out
}

const hasMat = (obj, mat) => {
  let found = false
  obj.traverse(o => { if (o.isMesh && o.material === mat) found = true })
  return found
}

describe('Borgå busstation', () => {
  test('buses sweeping inn, outt and outE stay clear of the terminal, platform, bike rack, parking and pylon', () => {
    const swept = [...busSweep(BUS_ST.inn), ...busSweep(BUS_ST.outt), ...busSweep(BUS_ST.outE)]
    const parkingRect = [BUS_ST.parking.x[0] - 1.3, BUS_ST.parking.x.at(-1) + 1.3, BUS_ST.parking.z - 2.2, BUS_ST.parking.z + 2.2]
    const obstacles = [
      ['terminal', BUS_ST.terminal],
      ['platform', BUS_ST.platform],
      ['bikeRack', BUS_ST.bikeRack],
      ['parking', parkingRect],
      ['pylon', BUS_ST.pylon],
    ]
    for (const [name, rect] of obstacles) {
      const worst = Math.max(...swept.map(p => inRect(p, rect)))
      expect(worst, `bus clips ${name}`).toBeLessThan(0)
    }
  })

  test('terminal, canopy and bike shelter fit their footprints and carry night-lit lamps', () => {
    const term = busTerminal()
    const tb = new THREE.Box3().setFromObject(term)
    // Placed at (0, -6.7) in BUS_ST frame
    expect(tb.min.x).toBeGreaterThanOrEqual(BUS_ST.terminal[0] - .05)
    expect(tb.max.x).toBeLessThanOrEqual(BUS_ST.terminal[1] + .05)
    expect(tb.min.z - 6.7).toBeGreaterThanOrEqual(BUS_ST.terminal[2] - .05)
    expect(tb.max.z - 6.7).toBeLessThanOrEqual(BUS_ST.terminal[3] + .05)
    expect(hasMat(term, MAT.lamp)).toBe(true)

    const canopy = busCanopy()
    const cb = new THREE.Box3().setFromObject(canopy)
    const [px0, px1, pz0, pz1] = BUS_ST.platform
    const sx = (px0 + px1) / 2, sz = (pz0 + pz1) / 2 + .1
    expect(cb.min.x + sx).toBeGreaterThanOrEqual(px0 - .05)
    expect(cb.max.x + sx).toBeLessThanOrEqual(px1 + .05)
    expect(cb.min.z + sz).toBeGreaterThanOrEqual(pz0 - .05)
    expect(cb.max.z + sz).toBeLessThanOrEqual(pz1 + .05)
    expect(hasMat(canopy, MAT.lamp)).toBe(true)

    const bikes = busBikeShelter()
    const bb = new THREE.Box3().setFromObject(bikes)
    expect(bb.min.x - 12.0).toBeGreaterThanOrEqual(BUS_ST.bikeRack[0] - .1)
    expect(bb.max.x - 12.0).toBeLessThanOrEqual(BUS_ST.bikeRack[1] + .1)
    expect(bb.min.z - 6.4).toBeGreaterThanOrEqual(BUS_ST.bikeRack[2] - .1)
    expect(bb.max.z - 6.4).toBeLessThanOrEqual(BUS_ST.bikeRack[3] + .1)
  })
})

// The way in off Industrivägen, on the main map: the road runs 14 out along the lot only from x = -7 on, then bends
// away, so the buses leave it where it bends, on asphalt all the way (the road, the apron, the slab), without a hook
describe('into Borgå busstation from the road', () => {
  const M = mainMap(), R = mainRoutes(M)
  const road = Object.values(M.L.net.graph.roads).find(r => r.id === 'Industrivägen').line
  const local = (x, z) => { const dx = x - SITES.busSt[0], dz = z - SITES.busSt[1], c = Math.cos(SITES.busStA), s = Math.sin(SITES.busStA); return [dx * c - dz * s, dx * s + dz * c] }
  const innW = BUS_ST.inn.slice(BUS_ST.APRON).map(p => busStAt(...p))
  test('its first point is in the lane on the road (1.3 out from its middle)', () => {
    expect(Math.abs(dLine(...busStAt(...BUS_ST.inn[0]), road) - 1.3)).toBeLessThan(.3)
  })
  test('every bus home comes in on asphalt and never doubles back', () => {
    expect(R.bussHem.length).toBeGreaterThan(0)
    for (const P of R.bussHem) {
      const i0 = P.ids.indexOf('lot'), s0 = P.s[Math.max(0, i0 - 8)], s1 = P.s[i0] + 40
      for (let s = s0; s < s1; s += 1) {
        const p = P.at(s), [lx, lz] = local(p[0], p[2])
        const onSlab = inRect([lx, lz], BUS_ST.slab) > -.3, onRoad = dLine(p[0], p[2], road) < 2.6, onApron = dLine(p[0], p[2], innW) < BUS_ST.apron
        expect(onSlab || onRoad || onApron).toBe(true)
        const a = P.dir(s - 3, 3), b = P.dir(s + 3, 3)
        expect(a[0] * b[0] + a[1] * b[1]).toBeGreaterThan(.5)
      }
    }
  })
  // (the station's points start in the lane: not blended towards the road's middle across the join, infra.js route's laid)
  test('in its own lane on the road right up to the turn in, and back into it straight out', () => {
    const lane = M.L.net.graph.roads.Industrivägen?.lane ?? 1.3
    let n = 0
    for (const P of R.bussHem) {
      const i0 = P.ids.indexOf('lot')
      for (let s = P.s[i0] - 14; s <= P.s[i0 - 1]; s += .5) { expect(Math.abs(P.laneAt(s))).toBeGreaterThan(lane - .05); n++ }
    }
    for (const P of R.buss) {
      const i1 = P.ids.lastIndexOf('lot') + 1
      for (let s = P.s[i1]; s < P.s[i1] + 14; s += .5) { expect(Math.abs(P.laneAt(s))).toBeGreaterThan(lane - .05); n++ }
    }
    expect(n).toBeGreaterThan(100)
  })
})
