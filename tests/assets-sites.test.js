// The building, machine and people models (src/assets/buildings.js, machines.js, people.js): each builds on its own,
// at the origin, standing on the ground.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { dataCentre, runwayTexture, slab, towerModel, snigelLogo, benkku, gupiMast, strom, rink, PITCH, pitch, swimHall, busStop } from '../src/assets/buildings.js'
import { crane, excavator, loader } from '../src/assets/machines.js'
import { person, envelope, skin } from '../src/assets/people.js'
import { NIGHT_MATS } from '../src/world/kit.js'

const boxOf = o => new THREE.Box3().setFromObject(o.isObject3D ? o : o.obj ?? o.group ?? o.g)
const grounded = o => { const b = boxOf(o); expect(b.isEmpty()).toBe(false); expect(b.min.y).toBeGreaterThan(-3); return b }

describe('building assets', () => {
  test('both data centres, the towers, and the rest of the buildings build at the origin', () => {
    for (const brand of ['googol', 'microslop']) grounded(dataCentre(brand))
    const tall = [0, 1, 2].map(k => grounded(towerModel(k)).max.y)
    expect(Math.max(...tall)).toBeGreaterThan(60)
    for (const f of [benkku, gupiMast, strom, rink, pitch, swimHall, busStop]) {
      const o = f(), b = grounded(o)
      expect(Math.hypot((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)).toBeLessThan(60)
    }
  })
  test('the towers light their glass at night, and the slabs and textures come out', () => {
    expect(NIGHT_MATS.some(([m]) => m.color?.getHex() === 0x7fa6c2)).toBe(true)
    expect(slab(4, 4, 10).length).toBeGreaterThan(0)
    expect(runwayTexture().isTexture).toBe(true)
    expect(snigelLogo()).toBeTruthy()
    expect(PITCH.length).toBe(2)
  })
})

describe('machine and people assets', () => {
  test('crane, excavator and loader stand on the ground', () => {
    for (const f of [crane, excavator, loader]) grounded(f())
  })
  test('a person with and without a sign, in the skin tones the pitch shares, and an envelope', () => {
    const a = grounded(person(0, true)), b = grounded(person(0, false))
    expect(a.max.y).toBeGreaterThanOrEqual(b.max.y)
    expect(skin.length).toBeGreaterThan(1)
    expect(envelope()).toBeTruthy()
  })
})
