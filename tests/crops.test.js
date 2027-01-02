// Headless tests for the tractors' own fields: which they are and when each plant is cut (world/cropplan.js), the
// tractors that cut them (vehicles.js tractors) and the crops' meshes (world/crops.js). Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { fieldsOf, fieldRows, rowPlan } from '../src/world/game.js'
import { tendedFields, onTended, roomOn, overlap, plantField, growth, paintField, CROPS, CUT_AHEAD, GROW } from '../src/world/cropplan.js'
import { createCrops, roundOf, CROP_REACH } from '../src/world/crops.js'
import { createPlants } from '../src/world/plants.js'
import { Path } from '../src/world/geo.js'

afterAll(restoreMap)

const field = (o = {}) => ({ x: 100, z: 50, w: 46, d: 30, a: .3, ...o })
const plantsOf = list => Array.from({ length: list.length / 5 }, (_, i) => list.slice(i * 5, i * 5 + 5))
const local = (f, x, z) => { const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dz = z - f.z; return [dx * c + dz * s, -dx * s + dz * c] }

describe('which fields', () => {
  test('the nearest that are big enough, none over another, each a crop of its own', () => {
    const all = fieldsOf({ x0: 0, z0: 0, x1: 900, z1: 900 }, { farm: () => true, ok: () => true, max: 200 }), home = [450, 450]
    const T = tendedFields(all, home, 8), far = q => Math.hypot(q.f.x - home[0], q.f.z - home[1])
    expect(T.length).toBe(8)
    for (let i = 0; i < T.length; i++) {
      expect(T[i].P.length).toBeGreaterThan(8)
      if (i) { expect(far(T[i])).toBeGreaterThanOrEqual(far(T[i - 1])); expect(T[i].crop).not.toBe(T[i - 1].crop) }
      for (let j = 0; j < i; j++) expect(overlap(T[i].f, T[j].f)).toBe(false)
    }
    expect(tendedFields([field({ w: 20 })], home)).toEqual([])
  })
  test('overlap: turned rectangles that only their corners\' box would join are apart', () => {
    expect(overlap(field(), field({ x: 120 }))).toBe(true)
    expect(overlap(field({ a: 0 }), field({ a: 0, x: 148 }))).toBe(false)
    expect(overlap(field({ x: 0, z: 0, a: Math.PI / 4 }), field({ x: 30, z: -30, a: Math.PI / 4 }))).toBe(false)
  })
  test('onTended: on a field, or within the margin of it', () => {
    const T = [{ f: field({ a: 0 }) }]
    expect(onTended(T, 122, 50)).toBe(true)
    expect(onTended(T, 124, 50)).toBe(false)
    expect(onTended(T, 124, 50, 2)).toBe(true)
  })
})

describe('the plants of a field', () => {
  test('every crop stands on the field in every size, its headlands bare', () => {
    for (const crop of CROPS) for (const o of [{}, { w: 29, d: 21 }, { w: 50, d: 32, a: -.5 }]) {
      const f = field(o), R = rowPlan(f), P = plantsOf(plantField({ f, crop }))
      expect(P.length).toBeGreaterThan(80)
      for (const [x, z] of P) { const [u, v] = local(f, x, z); expect(Math.abs(u)).toBeLessThan(R.a - R.r + 1.2); expect(Math.abs(v)).toBeLessThan(f.d / 2) }
    }
  })
  test('each is cut as the header, ahead of the tractor, passes over it', () => {
    for (const o of [{}, { w: 32, d: 24 }]) {
      const f = field(o), pts = fieldRows(f), P = new Path([...pts, pts[0]], null), R = rowPlan(f)
      for (const [x, z, , , s] of plantsOf(plantField({ f, crop: 'wheat' }))) {
        // (the header's middle: on the row the tractor is on, straight ahead)
        const at = P.at(((s + CUT_AHEAD) % P.len + P.len) % P.len)
        expect(Math.hypot(at[0] - x, at[2] - z)).toBeLessThan(R.g / 2 + 1)
      }
    }
  })
  test('none where something stands, the same every time', () => {
    const q = { f: field(), crop: 'rape' }
    for (const [x] of plantsOf(plantField(q, { free: x => x > 100 }))) expect(x).toBeGreaterThan(100)
    expect(plantField(q)).toEqual(plantField(q))
    expect(plantField(q, { free: () => false })).toEqual([])
  })
  test('grows from stubble through green sprouts to ripe before the tractor is back', () => {
    expect(growth(0)).toEqual({ height: GROW.cut, young: 0 })
    expect(growth(GROW.stubble + .01).young).toBe(1)
    expect(growth(.5).height).toBeGreaterThan(growth(.3).height)
    expect(growth(.99)).toEqual({ height: 1, young: 0 })
  })
  test('the ground is tilled on the field and nowhere else', () => {
    const f = field({ x: 40, z: 40 }), px = new Uint8Array(80 * 80 * 4).fill(200)
    paintField(px, 80, 80, 0, 0, f)
    for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) {
      const [u, v] = local(f, i + .5, j + .5), out = Math.max(Math.abs(u) - f.w / 2, Math.abs(v) - f.d / 2), red = px[(j * 80 + i) * 4]
      if (out > 1) expect(red).toBe(200)
      if (out < -1) expect(red).toBeLessThan(185)
    }
  })
})

describe('the meshes', () => {
  const tended = () => [field(), field({ x: 200 })].map((f, i) => ({ f, P: fieldRows(f), crop: CROPS[i] }))
  const make = (free = () => true) => createCrops(new THREE.Scene(), tended(), { free, yAt: () => 2 })
  const at = { x: 100, z: 50 }

  test('one field planted a frame, only near ones, put away from far off and in winter', () => {
    const C = make()
    C.update(at, 100)
    expect(C.group.children.length).toBe(1)
    C.update(at, 100)
    expect(C.group.children.length).toBe(2)
    for (const m of C.group.children) { expect(m.castShadow).toBe(false); expect(m.count).toBeGreaterThan(0) }
    const full = C.fields[0].mesh.count
    C.update(at, CROP_REACH.high.thin[1])
    expect(C.fields[0].mesh.count).toBeLessThan(full)
    C.update({ x: 5000, z: 0 }, 100)
    expect(C.fields[0].mesh.visible).toBe(false)
    C.update(at, CROP_REACH.high.far + 1)
    expect(C.group.visible).toBe(false)
    C.update(at, 100, true)
    expect(C.group.visible).toBe(false)
  })
  test('ripe until a tractor starts there, then timed by where it started, and ripe again when it is gone', () => {
    const C = make(), born = i => C.fields[i].mesh.geometry.attributes.crop.getY(0)
    C.update(at, 100); C.update(at, 100)
    C.drive(500, [])
    expect(born(0)).toBeGreaterThan(1e8)
    C.drive(500, [{ s0: 7, from: [500, null, null] }])
    expect(born(0)).toBe(500)
    expect(born(1)).toBeGreaterThan(1e8)
    const A = C.fields[0].mesh.geometry.attributes.crop
    for (let i = 0; i < 20; i++) expect(A.getX(i)).toBeCloseTo(7 - C.fields[0].s[i] + C.fields[0].len, 2)
    // (a second one: cut by it a third of the round on, from when it started; no third)
    C.drive(550, [{ s0: 7, from: [500, 550, null] }])
    const M = C.fields[0].mesh.geometry.attributes.more
    expect(born(0)).toBe(500); expect([M.getX(0), M.getZ(0)]).toEqual([550, Math.fround(C.fields[0].len / roomOn(C.fields[0].f))]); expect(M.getY(0)).toBeGreaterThan(1e8)
    C.drive(600, [])
    expect(born(0)).toBeGreaterThan(1e8)
  })
  test('a field tilled later, for a tractor put down there, is planted like the rest', () => {
    const C = make(), q = C.fields[0]
    C.add({ f: { ...q.f, x: q.f.x, z: q.f.z + 60 }, P: fieldRows({ ...q.f, z: q.f.z + 60 }), crop: q.crop })
    C.update(at, 100); C.update(at, 100); C.update(at, 100)
    expect(C.fields[2].mesh.count).toBeGreaterThan(0)
  })
  test('ground changed near a field plants it again, through the plants that carry it', () => {
    let taken = false
    const C = make(x => !taken || x < 100), P = createPlants(new THREE.Scene(), { grows: () => -1, free: () => true, yAt: () => 2, crops: C })
    P.update(at, 100); P.update(at, 100)
    const was = C.fields.map(q => q.n)
    taken = true
    P.refresh(90, 40, 110, 60)
    P.update(at, 100); P.update(at, 100)
    expect(C.fields[0].n).toBeLessThan(was[0])
    expect(C.fields[1].n).toBe(was[1])
  })
})

describe('the tractors', () => {
  test('one bought later cuts its field from where it starts; those there from the start have been round', () => {
    const [hx, hz] = mainMap().L.map.home, f = field({ x: hx + 60, z: hz + 40 }), g = field({ x: hx + 160, z: hz + 40 })
    const B = mainBoard({ on: mainMap(), fields: [f, g] }), T = B.vehicles.tractors
    T.set(1)
    expect(T.starts[0].from[0]).toBeCloseTo(-roundOf(fieldRows(f)), 2)
    B.vehicles.update(100, .1, false, 0)
    T.set(2)
    expect(T.starts[1].from[0]).toBeCloseTo(T.round, 5)
    // (driven a round and a bit on: where the crops say the header is, the tractor is)
    B.vehicles.update(190, .1, false, 0)
    const o = B.vehicles.all.filter(q => q.userData.kind === 'traktor')[1], pts = fieldRows(g), P = new Path([...pts, pts[0]], null)
    const p = P.at((T.starts[1].s0 + T.round) % P.len)
    expect(Math.hypot(o.position.x - p[0], o.position.z - p[2])).toBeLessThan(.01)
    T.set(0)
    expect(T.starts).toEqual([])
  })
  test('two or three work one field, by its rows, well clear of each other, and no more than it has room for', () => {
    const [hx, hz] = mainMap().L.map.home
    for (const [d, room] of [[21, 3], [31, 2]]) {
      const f = field({ x: hx + 60, z: hz + 40, d }), B = mainBoard({ on: mainMap(), fields: [f] }), T = B.vehicles.tractors
      const spots = [1, 2, 3, 4].map(id => ({ x: f.x + id * 3, z: f.z, id })), out = () => B.vehicles.all.filter(q => q.userData.kind === 'traktor')
      expect(roomOn(f)).toBe(room)
      B.vehicles.update(50, .1, false, 0)
      for (let n = 1; n <= 4; n++) { T.set(n, spots.slice(0, n)); expect(out()).toHaveLength(Math.min(n, room)) }
      for (let t = 50; t < 130; t += .5) {
        T.update(t, false, .5)
        const at = out().map(o => o.position)
        for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z)).toBeGreaterThan(4)
      }
      // (the first one gone: the others go on)
      const left = out()[1], was = left.position.clone()
      T.set(1, [spots[1]]); T.update(130, false, .5)
      expect(out()).toEqual([left]); expect(left.position.distanceTo(was)).toBeLessThan(3)
      T.set(0)
    }
  })
})
