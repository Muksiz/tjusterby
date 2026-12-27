// Näste's tankers in the refinery (assets/oil/tankers.js, levels.js): the same model near and far, with fewer triangles the
// farther off it is and never so few that it shows.
import '../scripts/lib/canvas-stub.js'
import { beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { pickLevel, weld } from '../src/assets/oil/levels.js'
import { SCALE, buildTankers, tankerLevels } from '../src/assets/oil/tankers.js'
import { bakeModel } from '../src/assets/oil/geometry.js'
import { cutWheels } from '../src/assets/oil/truckrig.js'
import { KINGPIN, lastbil } from '../src/assets/vehicles/tanker.js'
import { TRUCK } from '../src/world/oil/oiltrucks.js'

// what one sees of a metre a metre off, at 68 degrees on a screen 900 pixels high, times the half pixel that is allowed
const SEEN = 2 * Math.tan(68 * Math.PI / 360) / 900 * .5
const corners = g => new Set(g.index.array).size, tris = g => g.index.count / 3
const boxOf = g => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (const i of g.index.array) b.expandByPoint(v.fromBufferAttribute(g.attributes.position, i)); return b }
let L
beforeAll(async () => { L = await tankerLevels() })

describe('Näste\'s tankers', () => {
  test('sharing corners changes nothing that is drawn', () => {
    const g = bakeModel(lastbil(0)), w = weld(g)
    expect(w.attributes.position.count).toBeLessThan(g.attributes.position.count * .7)
    expect(w.index.count).toBe(g.index.count)
    let off = 0
    for (let i = 0; i < g.index.count; i++) for (const k in g.attributes) { const a = g.attributes[k], b = w.attributes[k], s = a.itemSize; for (let j = 0; j < s; j++) if (a.array[g.index.array[i] * s + j] !== b.array[w.index.array[i] * s + j]) off++ }
    expect(off).toBe(0)
  })
  test('each level is plainer than the one before, and has the size and the colours of the model', () => {
    for (const levels of Object.values(L)) {
      expect(levels.length).toBe(4)
      const full = boxOf(levels[0].geo), colours = g => { const s = new Set(), c = g.attributes.col.array; for (const i of g.index.array) s.add(c.slice(i * 4, i * 4 + 3).join()); return s }
      levels.forEach((l, i) => {
        if (i) { expect(tris(l.geo)).toBeLessThan(tris(levels[i - 1].geo)); expect(corners(l.geo)).toBeLessThan(corners(levels[i - 1].geo)); expect(l.stray).toBeGreaterThan(levels[i - 1].stray) }
        const b = boxOf(l.geo)
        expect(b.min.distanceTo(full.min)).toBeLessThan(.15); expect(b.max.distanceTo(full.max)).toBeLessThan(.15)
      })
      const most = colours(levels[0].geo), least = colours(levels.at(-1).geo)
      expect(least.size).toBeGreaterThan(most.size * .6)
      for (const c of least) expect(most.has(c)).toBe(true)
    }
    // (some way off, a third of the triangles or less)
    expect(tris(L.whole[1].geo)).toBeLessThan(tris(L.whole[0].geo) * .4)
  })
  test('one in line is the tractor with the trailer at its kingpin, where a driving one has it', () => {
    expect(Math.abs(KINGPIN * SCALE - TRUCK.kingpin)).toBeLessThan(.01)
    L.whole.forEach((l, i) => {
      expect(tris(l.geo)).toBe(tris(L.cab[i].geo) + tris(L.tank[i].geo))
      const b = boxOf(L.cab[i].geo).union(boxOf(L.tank[i].geo).translate(new THREE.Vector3(KINGPIN, 0, 0))), w = boxOf(l.geo)
      expect(w.min.distanceTo(b.min)).toBeLessThan(1e-4); expect(w.max.distanceTo(b.max)).toBeLessThan(1e-4)
    })
  })
  test('a plainer one is taken only where its straying can\'t be seen, and never when one zooms in on it', () => {
    let last = 0
    for (let d = 0; d < 400; d += .5) {
      const k = pickLevel(L.whole, d, SCALE, SEEN)
      expect(k).toBeGreaterThanOrEqual(last); last = k
      expect(L.whole[k].stray * SCALE).toBeLessThanOrEqual(d * SEEN)
      expect(pickLevel(L.whole, d, SCALE, SEEN / 4)).toBeLessThanOrEqual(k)
    }
    expect(pickLevel(L.whole, 0, SCALE, SEEN)).toBe(0); expect(last).toBe(3)
  })
  test('exactly one level of each part is shown at any distance', async () => {
    const T = await buildTankers({ solid: new THREE.MeshBasicMaterial() })
    for (const r of [T.driving(), T.parked()]) for (const d of [0, 20, 60, 120, 900]) { T.detail(r, d, SEEN); for (const u of r.units) expect(u.children.filter(m => m.visible).length).toBe(1) }
    T.dispose()
  })
  test('the wheels are cut out of the model whole, and nothing is lost of it', () => {
    for (const [g, axles, n] of [[L.cab[0].geo, [5.725, 2.147], 1616], [L.tank[0].geo, [-4.727 - KINGPIN, -5.946 - KINGPIN], 1616]]) {
      const { rest, wheels } = cutWheels(g, axles), all = wheels.flat()
      expect(tris(rest) + all.reduce((k, w) => k + tris(w), 0)).toBe(tris(g)); expect(all.reduce((k, w) => k + tris(w), 0)).toBeGreaterThanOrEqual(n)
      wheels.forEach((pair, i) => pair.forEach((w, e) => { const b = boxOf(w); expect(Math.abs((b.min.x + b.max.x) / 2 - axles[i])).toBeLessThan(.01); expect(b.min.y).toBeLessThan(.02); expect(Math.sign(b.min.z)).toBe(e ? 1 : -1) }))
    }
  })
})
