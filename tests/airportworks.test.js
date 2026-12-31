// The airport's building site (issue #345): the ground under it flat once its earthworks start, its excavators clear of
// where the runway, taxiway and apron go, and its dirt roads and digs gone, with the dump trucks, once the terminal stands.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { flatPlot, plotD, FLAT, PLOT } from '../src/world/airport.js'
import { fromRunway } from '../src/world/land.js'
import { AIR } from '../src/world/data.js'
import { haulsShown, AIR_DONE } from '../src/world/infra.js'
import { AIR_DIGGERS } from '../src/world/airportsite.js'
import { BIG_SIZE } from '../src/world/vehicles.js'
import { excavatorStatic } from '../src/assets/vehicles/excavator.js'

describe('the airport site', () => {
  test("the plot flat all over once its earthworks start, under all of the airport's dirt (len + 40 by 112), the ground beyond as it was", () => {
    // (a bumpy ground: an old street's bank and hills across the plot)
    const bumpy = (x, z) => 3 + Math.sin(x * .07) * 2 + Math.cos(z * .05) * 1.5
    const airH = 2.5, flat = flatPlot(bumpy, airH)
    for (let u = -AIR.len / 2 - 20; u <= AIR.len / 2 + 20; u += 5) for (let v = -30; v <= 108; v += 4) expect(flat(...fromRunway(u, v))).toBeCloseTo(airH, 6)
    // (far off it: untouched)
    const far = fromRunway(0, PLOT.v1 + FLAT.out + FLAT.blend + 5)
    expect(plotD(...far)).toBeGreaterThan(FLAT.out + FLAT.blend)
    expect(flat(...far)).toBe(bumpy(...far))
    // (in the blend beyond, a road keeps its bed)
    const mid = fromRunway(0, PLOT.v1 + FLAT.out + FLAT.blend / 2)
    expect(flatPlot(bumpy, airH, () => 0)(...mid)).toBeCloseTo(bumpy(...mid), 6)
    expect(Math.abs(flat(...mid) - bumpy(...mid))).toBeGreaterThan(.01)
  })
  test("its excavators stand clear of the runway and its lights, the taxiway and the apron, wherever their arms reach", () => {
    for (const [x, z, a, p] of AIR_DIGGERS) {
      const e = excavatorStatic(...p); e.position.set(x, 0, z); e.rotation.y = a; e.scale.setScalar(BIG_SIZE); e.updateMatrixWorld(true)
      const b = new THREE.Box3().setFromObject(e)
      // (the runway: across ±11, its edge lights ±11.5)
      const offRunway = b.min.z > 12.5 || b.max.z < -12.5 || b.min.x > AIR.len / 2 || b.max.x < -AIR.len / 2
      expect(offRunway).toBe(true)
      // (the taxiway along z 16..24, its links at x -88 and 50, the apron before the terminal and the hangar's pad: airportsite.js LAYOUT)
      const hits = ([x0, x1, z0, z1]) => b.max.x > x0 && b.min.x < x1 && b.max.z > z0 && b.min.z < z1
      for (const r of [[-93, 54, 16, 24], [-92, -84, 7, 20], [46, 54, 7, 20], [-40, 44, 24, 55.5], [-93, -63, 16, 47]]) expect(hits(r)).toBe(false)
    }
  })
  test("the dirt roads to the airport shown with their projects, and all gone once the terminal stands; others stay", () => {
    const ids = ['p_air1', 'p_air2', 'p_air3', 'p_air4', 'p_kylning']
    expect(haulsShown(ids, ['p_air1', 'p_air2', 'p_kylning'])).toEqual(['p_air1', 'p_air2', 'p_kylning'])
    expect(haulsShown(ids, ['p_air1', 'p_air2', AIR_DONE, 'p_air4', 'p_kylning'])).toEqual(['p_kylning'])
  })
  test("another project's dirt road and dig only while the trucks work at it, the airport's from stage to stage", () => {
    const ids = ['p_air1', 'p_kylning', 'p_station'], done = ['p_air1', 'p_kylning', 'p_station']
    expect(haulsShown(ids, done, id => id === 'p_station')).toEqual(['p_air1', 'p_station'])
    expect(haulsShown(ids, done, () => false)).toEqual(['p_air1'])
    // (nothing for one not bought)
    expect(haulsShown(ids, [], () => true)).toEqual([])
  })
})
