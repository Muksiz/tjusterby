// Reversing lights (issue #300): #FEFEFE in a Tinkercad body (model-import.js REVERSE) drawn apart from it
// (parts.js splitReverse, reverseLamp), lit while the vehicle backs up (reversing), its trailer's too.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { part, merge, box, MAT } from '../src/world/kit.js'
import { splitReverse, reversing, REV_ON, vehicle } from '../src/assets/vehicles/parts.js'
import { legTo } from '../src/world/vehicles.js'
import { dumper } from '../src/assets/vehicles/dumpTruck.js'
import { lastbil, dragbil, hitch } from '../src/assets/vehicles/tanker.js'
import { lavett } from '../src/assets/vehicles/lavett.js'
import { buss } from '../src/assets/vehicles/bus.js'
import { sopbil } from '../src/assets/vehicles/rubbishTruck.js'

const lamps = o => { const L = []; o.traverse(q => { if (q.userData.revLamp) L.push(q) }); return L }
const tris = g => (g.attributes.position?.count ?? 0) / 3

describe('reversing lights', () => {
  test('split out of a body by their colour, the rest left as it was; the same split each time', () => {
    const body = merge([part(box(4, 2, 2), 0xc8312a), part(box(.1, .3, .4), 0xfefefe, { x: -2 }), part(box(.1, .3, .4), 0xffffff, { x: 2 })])
    const S = splitReverse(body)
    expect(tris(S.rev)).toBe(12); expect(tris(S.body)).toBe(tris(body) - 12)
    expect(S.body.attributes.color.count).toBe(S.body.attributes.position.count)
    expect(splitReverse(body)).toBe(S)
    // (one with none: the body itself, and nothing to light)
    const plain = merge([part(box(4, 2, 2), 0xc8312a)])
    expect(splitReverse(plain).body).toBe(plain); expect(tris(splitReverse(plain).rev)).toBe(0)
  })
  test('every vehicle drawn with them has them apart: the dump truck, the Skaanja and its trailer, the low-loader, the bus, the rubbish truck', () => {
    for (const [name, make] of Object.entries({ dumper, dragbil, lastbil, lavett, buss, sopbil })) {
      const L = lamps(make())
      expect(L.length, name).toBeGreaterThan(0)
      expect(L.some(q => tris(q.geometry) > 0), name).toBe(true)
    }
    // (the Skaanja with its tank trailer: the tractor's and the trailer's)
    expect(lamps(lastbil()).filter(q => tris(q.geometry) > 0).length).toBe(2)
  })
  test('lit while it backs up, its trailer too, dark again after', () => {
    const g = lastbil(), L = lamps(g)
    reversing(g, true)
    expect(L.every(q => q.material === REV_ON)).toBe(true)
    reversing(g, false)
    expect(L.every(q => q.material === MAT.vcShiny)).toBe(true)
  })
  test('a trailer hitched while it backs lights up with it; one left behind goes dark', () => {
    const g = dragbil(), tr = lavett(), parent = new THREE.Group()
    reversing(g, true)
    hitch(g, tr)
    expect(lamps(tr).every(q => q.material === REV_ON)).toBe(true)
    hitch(g, null, parent)
    expect(lamps(tr).every(q => q.material === MAT.vcShiny)).toBe(true)
    expect(lamps(g).every(q => q.material === REV_ON)).toBe(true)
  })
  test("a Jokerit truck's are its own, not IFK's", async () => {
    const jok = await import('../src/assets/vehicles/dumper-jokerit.js')
    const ifk = await import('../src/assets/vehicles/dumper-ifk.js'), g = dumper()
    expect(g.userData.revMesh.geometry).toBe(splitReverse(ifk.rest).rev)
    g.userData.setSponsor(true)
    expect(g.userData.revMesh.geometry).toBe(splitReverse(jok.rest).rev)
    expect(tris(g.userData.revMesh.geometry)).toBeGreaterThan(0)
  })
  test('a plain vehicle without them: nothing lit, no harm', () => {
    const g = vehicle(merge([part(box(4, 2, 2), 0xc8312a)]))
    reversing(g, true)
    expect(lamps(g).every(q => tris(q.geometry) === 0)).toBe(true)
  })
  test('a leg backwards says so, a leg forwards not (what lights them in the turns)', () => {
    const A = { x: 0, y: 0, z: 0, yaw: 0 }, B = { x: -10, y: 0, z: 4, yaw: .3 }
    expect(legTo(A, B, true).at(1).back).toBe(true)
    expect(legTo(A, B).at(1).back).toBe(false)
  })
})
