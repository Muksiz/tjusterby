// Neste's contracts on the map: as many trains run as freight as the contract lends (game.js busyTrains), each its own
// Lok pulling the freight car with a pantograph and freight wagons (train.js freightKind)
import '../scripts/lib/canvas-stub.js'
import * as THREE from 'three/webgpu'
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { fresh, busyTrains } from '../src/tycoon/game.js'
import { freightShown, MAP_CAP } from '../src/tycoon/caps.js'
import { OpenPath } from '../src/world/geo.js'
import { poseOnPath } from '../src/world/vehicles.js'

describe("Neste's freight trains on the map", () => {
  let B
  // (a straight railway, long enough for the trains: all they need of it)
  const rail = { path: new OpenPath(Array.from({ length: 101 }, (_, i) => [i * 10, 0]), () => 0), portalS: 20 }
  beforeAll(() => { B = mainBoard({ rail }); B.vehicles.trains.set(5) })
  afterAll(() => restoreMap?.())
  test('exactly as many trains run as freight as the contract lends, no more, no fewer; all back after', () => {
    const T = B.vehicles.trains
    const freight = () => B.vehicles.all.filter(o => o.userData.kind === 'gods' && o.userData.look === 'lok').length
    // (the map draws MAP_CAP.tag trains at most: here 4 of the 5)
    for (const n of [0, 1, 2, 3, 4]) { T.setFreight(n); expect(freight()).toBe(n) }
    T.setFreight(5); expect(freight()).toBe(MAP_CAP.tag)
    T.setFreight(0); expect(freight()).toBe(0)
  })
  test("a lent train: its Lok, the freight car with a pantograph, freight wagons; still its length", () => {
    const T = B.vehicles.trains
    T.setFreight(3)
    const lent = B.vehicles.all.filter(o => o.userData.kind === 'gods')
    const byTrain = new Map(); for (const o of lent) { if (!byTrain.has(o.userData.train)) byTrain.set(o.userData.train, []); byTrain.get(o.userData.train).push(o.userData.look) }
    expect(byTrain.size).toBe(3)
    for (const L of byTrain.values()) {
      expect(L[0]).toBe('lok'); expect(L[1]).toBe('godsp')
      expect(L.slice(2).every(k => k === 'godsvagn')).toBe(true); expect(L.length).toBeGreaterThanOrEqual(4)
    }
    T.setFreight(0)
  })
  test('the displays: Helsingfors going west, Lovisa going east (Kotka once the fast train runs), EJ I TRAFIK on freight', () => {
    const T = B.vehicles.trains, leads = B.vehicles.all.filter(o => o.userData.carKind === 'lok'), seen = leads.map(() => new Set())
    leads.forEach((o, i) => { o.userData.route = text => seen[i].add(text) })
    T.setFreight(0)
    for (let t = 0; t < 2000; t += 3) T.update(t, false)
    for (const S of seen) { expect(S.has('HELSINGFORS')).toBe(true); expect(S.has('LOVISA')).toBe(true); expect(S.has('KOTKA')).toBe(false) }
    T.setEast('KOTKA'); seen.forEach(S => S.clear())
    for (let t = 0; t < 2000; t += 3) T.update(t, false)
    for (const S of seen) { expect(S.has('KOTKA')).toBe(true); expect(S.has('LOVISA')).toBe(false) }
    T.setFreight(1); seen.forEach(S => S.clear())
    T.update(1, false)
    expect(seen.filter(S => S.has('EJ I TRAFIK')).length).toBe(1)
    T.setFreight(0); T.setEast('LOVISA')
  })
  test('the map shows as many freight trains as the contract lends (it asked for 3 of 5: 3, not 1), one passenger train left at least', () => {
    const S = fresh(); S.own.tag = 5; S.contract = { n: 3, left: 10, pay: 1, cargo: 'diesel' }
    expect(busyTrains(S)).toBe(3)
    expect(freightShown(3, 5)).toBe(3)
    expect(freightShown(2, 4)).toBe(2); expect(freightShown(3, 4)).toBe(3)
    // (more lent than the map draws: all it draws but one, as some still carry passengers)
    expect(freightShown(4, 10)).toBe(MAP_CAP.tag - 1); expect(freightShown(6, 10)).toBe(MAP_CAP.tag - 1)
    expect(freightShown(0, 5)).toBe(0)
  })
})

test('a car leaving the map keeps its heading and goes on past the end of the track', () => {
  const P = new OpenPath(Array.from({ length: 41 }, (_, i) => [i * 2, Math.sin(i / 12) * 9]), () => 1), o = new THREE.Object3D()
  for (const dir of [1, -1]) for (const end of [0, P.len]) {
    let was = null
    for (let k = -12; k <= 12; k += .5) {
      poseOnPath(o, P, end + k, 2 * dir, 9, dir)
      if (was) {
        expect(Math.abs(Math.atan2(Math.sin(o.rotation.y - was.a), Math.cos(o.rotation.y - was.a)))).toBeLessThan(.12)
        expect(Math.hypot(o.position.x - was.x, o.position.z - was.z)).toBeGreaterThan(.3)
      }
      was = { a: o.rotation.y, x: o.position.x, z: o.position.z }
    }
  }
})
