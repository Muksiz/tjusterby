// The building, machine and people models (src/assets/buildings/, machines/, people/): each builds on its own,
// at the origin, standing on the ground.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { dataCentre } from '../src/assets/buildings/dataCentre.js'
import { runwayTexture } from '../src/assets/buildings/runway.js'
import { slab, towerModel } from '../src/assets/buildings/tower.js'
import { snigelLogo } from '../src/assets/buildings/snigelLogo.js'
import { benkku } from '../src/assets/buildings/benkku.js'
import { gupiMast } from '../src/assets/buildings/gupiMast.js'
import { strom } from '../src/assets/buildings/strom.js'
import { rink } from '../src/assets/buildings/rink.js'
import { PITCH, pitch } from '../src/assets/buildings/pitch.js'
import { swimHall } from '../src/assets/buildings/swimHall.js'
import { busStop } from '../src/assets/buildings/busStop.js'
import { busTerminal, busCanopy, busBikeShelter } from '../src/assets/buildings/busStation.js'
import { crane } from '../src/assets/machines/crane.js'
import { excavator } from '../src/assets/machines/excavator.js'
import { loader } from '../src/assets/machines/loader.js'
import { person, skin } from '../src/assets/people/person.js'
import { envelope } from '../src/assets/people/envelope.js'
import { NIGHT_MATS } from '../src/world/kit.js'

const boxOf = o => new THREE.Box3().setFromObject(o.isObject3D ? o : o.obj ?? o.group ?? o.g)
const grounded = o => { const b = boxOf(o); expect(b.isEmpty()).toBe(false); expect(b.min.y).toBeGreaterThan(-3); return b }

describe('building assets', () => {
  test('both data centres, the towers, and the rest of the buildings build at the origin', () => {
    for (const brand of ['googol', 'microslop']) grounded(dataCentre(brand))
    const tall = [0, 1, 2].map(k => grounded(towerModel(k)).max.y)
    expect(Math.max(...tall)).toBeGreaterThan(60)
    for (const f of [benkku, gupiMast, strom, rink, pitch, swimHall, busStop, busTerminal, busCanopy, busBikeShelter]) {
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
