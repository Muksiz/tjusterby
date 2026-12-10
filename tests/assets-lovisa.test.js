// Lovisa's and the tabletop's models (src/assets/lovisa/, tabletop/): each builds on its own, at the origin.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { church } from '../src/assets/lovisa/church.js'
import { townhall } from '../src/assets/lovisa/townhall.js'
import { pernaChurch } from '../src/assets/lovisa/pernaChurch.js'
import { fort } from '../src/assets/lovisa/fort.js'
import { plant } from '../src/assets/lovisa/plant.js'
import { crane } from '../src/assets/lovisa/harbourCrane.js'
import { ship } from '../src/assets/lovisa/ship.js'
import { dataCentre } from '../src/assets/lovisa/dataCentre.js'
import { bags } from '../src/assets/lovisa/bags.js'
import { dieFace } from '../src/assets/tabletop/die.js'
import { note } from '../src/assets/tabletop/note.js'
import { houseGeo } from '../src/assets/tabletop/spareHouse.js'
import { R, buildCompass } from '../src/assets/tabletop/compass.js'

const boxOf = o => new THREE.Box3().setFromObject(o)

describe('Lovisa assets', () => {
  test('the landmarks, the harbour and the data centre build standing on the ground', () => {
    for (const o of [church(), townhall(), pernaChurch(), fort(), plant(), crane(0xc8312a), ship(), dataCentre(), dataCentre(true)]) {
      const b = boxOf(o)
      expect(b.isEmpty()).toBe(false)
      expect(b.max.y).toBeGreaterThan(0)
    }
  })
  test('a heap of rubbish bags: the same seed lays the same heap', () => {
    const pos = o => { const m = []; o.traverse(x => x.isInstancedMesh && m.push(...x.instanceMatrix.array)); return m }
    expect(pos(bags(20, 6, 3))).toEqual(pos(bags(20, 6, 3)))
  })
})

describe('tabletop assets', () => {
  test('die faces, a note, a spare house and the compass', () => {
    for (let n = 1; n <= 6; n++) expect(dieFace(n)).toBeTruthy()
    expect(note(100, '#2f6fb3', '#dfe8f2')).toBeTruthy()
    const h = houseGeo(); h.computeBoundingBox()
    expect(h.boundingBox.min.y).toBeGreaterThanOrEqual(-.01)
    const c = buildCompass(false)
    expect(c.group.isObject3D && c.needle.isObject3D).toBe(true)
    const b = boxOf(c.group)
    // (its case R across the face, a little more with the rim and the ring on top)
    const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z)
    expect(w).toBeGreaterThanOrEqual(2 * R)
    expect(w).toBeLessThan(3 * R)
  })
})
