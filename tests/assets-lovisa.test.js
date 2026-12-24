// Lovisa's and the tabletop's models (src/assets/lovisa/, tabletop/): each builds on its own, at the origin.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { church } from '../src/assets/lovisa/church.js'
import { townhall } from '../src/assets/lovisa/townhall.js'
import { pernaChurch } from '../src/assets/lovisa/pernaChurch.js'
import { fort } from '../src/assets/lovisa/fort.js'
import { plant } from '../src/assets/lovisa/plant.js'
import { crane, craneSlew, REACH } from '../src/assets/lovisa/harbourCrane.js'
import { ship } from '../src/assets/lovisa/ship.js'
import { dataCentre } from '../src/assets/lovisa/dataCentre.js'
import { bags } from '../src/assets/lovisa/bags.js'
import { dieFace } from '../src/assets/tabletop/die.js'
import { note } from '../src/assets/tabletop/note.js'
import { houseGeo } from '../src/assets/tabletop/spareHouse.js'

const boxOf = o => new THREE.Box3().setFromObject(o)

describe('Lovisa assets', () => {
  test('the landmarks, the harbour and the data centre build standing on the ground', () => {
    for (const o of [church(), townhall(), pernaChurch(), fort(), plant(), crane(0xc8312a), ship(), dataCentre(), dataCentre(true)]) {
      const b = boxOf(o)
      expect(b.isEmpty()).toBe(false)
      expect(b.max.y).toBeGreaterThan(0)
    }
  })
  test("Valkom's cargo ship: its bow at +x, afloat, its timber a mesh of its own on the hatches, inside the ship's sides", () => {
    const s = ship(), b = boxOf(s), t = boxOf(s.userData.timber)
    expect(s.children).toHaveLength(2)
    expect(b.max.x).toBeGreaterThan(-b.min.x)
    expect(b.min.y).toBeLessThan(-.9)
    expect(t.min.x).toBeGreaterThan(b.min.x); expect(t.max.x).toBeLessThan(b.max.x)
    expect(t.max.z).toBeLessThan(4); expect(-t.min.z).toBeLessThan(4)
    expect(t.max.y).toBeGreaterThan(3)
  })
  test("Valkom's harbour crane (Tinkercad): its top slews on the portal about the ring's axis, its boom out along +x; the paint its own colour", () => {
    const c = crane(0x2f6fb3), jib = c.userData.jib
    const b = boxOf(c)
    expect(b.min.y).toBeCloseTo(0, 1); expect(b.max.y).toBeGreaterThan(20)
    // (the boom reaches out well past the portal; turned half round, it reaches the other way the same)
    const reach = boxOf(jib).max.x
    expect(reach).toBeGreaterThan(15)
    jib.rotation.y = Math.PI; c.updateMatrixWorld(true)
    expect(-boxOf(jib).min.x).toBeCloseTo(reach, 1)
    // (the portal's on the axis)
    const portal = boxOf(c.children[0])
    expect(Math.abs(portal.min.x + portal.max.x) / 2).toBeLessThan(.5); expect(Math.abs(portal.min.z + portal.max.z) / 2).toBeLessThan(.5)
    expect(c.children[1].material.color.getHex()).toBe(0x2f6fb3)
  })
  test("Valkom's two cranes, 16 apart on the quay, never swing their booms across each other's", () => {
    // (as lovisa.js stands them: the red at z -10, side -1, the blue at z 6, side 1; rotation.y turns +x towards -z)
    const tip = (z, r) => z - REACH * Math.sin(r), mid = -2
    let closest = Infinity
    for (let t = 0; t < 200; t += .25) {
      const a = tip(-10, craneSlew(-1, t, -10)), b = tip(6, craneSlew(1, t, 6))
      expect(a).toBeLessThan(mid - 2); expect(b).toBeGreaterThan(mid + 2)
      closest = Math.min(closest, b - a)
    }
    expect(closest).toBeGreaterThan(8)
    // (and each still swings well out over the water and back)
    const rs = Array.from({ length: 400 }, (_, i) => craneSlew(-1, i * .5))
    expect(Math.max(...rs) - Math.min(...rs)).toBeGreaterThan(1)
  })
  test('a heap of rubbish bags: the same seed lays the same heap', () => {
    const pos = o => { const m = []; o.traverse(x => x.isInstancedMesh && m.push(...x.instanceMatrix.array)); return m }
    expect(pos(bags(20, 6, 3))).toEqual(pos(bags(20, 6, 3)))
  })
})

describe('tabletop assets', () => {
  test('die faces, a note and a spare house', () => {
    for (let n = 1; n <= 6; n++) expect(dieFace(n)).toBeTruthy()
    expect(note(100, '#2f6fb3', '#dfe8f2')).toBeTruthy()
    const h = houseGeo(); h.computeBoundingBox()
    expect(h.boundingBox.min.y).toBeGreaterThanOrEqual(-.01)
  })
})
