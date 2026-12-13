// Borgå busstation (land.js BUS_ST, assets/buildings/busStation.js, sites.js busStation):
// every building, canopy, bike rack, parking bay and entrance pylon stays clear of buses sweeping
// BUS_ST.inn and BUS_ST.outt, and the 3D assets fit their declared footprints with night lighting.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { Path, sampleCurve } from '../src/world/geo.js'
import { BUS_ST } from '../src/world/land.js'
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
  test('buses sweeping inn and outt stay clear of the terminal, platform, bike rack, parking and pylon', () => {
    const swept = [...busSweep(BUS_ST.inn), ...busSweep(BUS_ST.outt)]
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
