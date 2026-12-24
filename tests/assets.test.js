// The model assets in src/assets/: each builds on its own, with no land or scene, stands at the origin and has
// the parts the world relies on.
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { crownGeos, LEAVES, TRUNK_H, TRUNK_R, BARK, trunkGeo, crownMat, wind } from '../src/assets/nature/tree.js'
import { rockGeo, ROCK } from '../src/assets/nature/rock.js'
import { sailboat, HULLS } from '../src/assets/nature/sailboat.js'
import { motorboat } from '../src/assets/nature/motorboat.js'
import { deck, shell } from '../src/assets/nature/hull.js'
import { gull } from '../src/assets/nature/gull.js'
import { bodyGeo, bodyMats, roofGeo, chimneyGeo, HOUSE_KINDS } from '../src/assets/buildings/house.js'
import { cathedral, BELL_TOWER_POS } from '../src/assets/buildings/cathedral.js'
import { MAT } from '../src/world/kit.js'
import { manor } from '../src/assets/buildings/manor.js'
import { KUNGS_STORES } from '../src/assets/buildings/kungsporten.js'
import { processUnits, COLUMNS, pipeRack, flareStack, FLARE_H, flame, chimney, CHIMNEY_H, pier } from '../src/assets/buildings/refinery.js'
import { baleGeo, BALE_R } from '../src/assets/nature/bale.js'

const boxOf = o => new THREE.Box3().setFromObject(o)

describe('tree assets', () => {
  test('three kinds, each with a crown, leaves, a trunk size and bark', () => {
    const g = crownGeos()
    expect(g.length).toBe(3)
    for (const list of [LEAVES, TRUNK_H, TRUNK_R, BARK]) expect(list.length).toBe(3)
    for (const geo of g) {
      geo.computeBoundingBox()
      const b = geo.boundingBox
      // crowns stand on the ground at the origin, taller than wide
      expect(b.min.y).toBeGreaterThanOrEqual(-.01)
      expect(Math.abs((b.min.x + b.max.x) / 2)).toBeLessThan(1)
      expect(b.max.y).toBeGreaterThan(5)
    }
  })
  test('a unit trunk and rock, and a crown material that sways with the wind', () => {
    const t = trunkGeo(); t.computeBoundingBox()
    expect(t.boundingBox.min.y).toBeCloseTo(0); expect(t.boundingBox.max.y).toBeCloseTo(1)
    const r = rockGeo(); r.computeBoundingSphere()
    expect(r.boundingSphere.radius).toBeCloseTo(1)
    expect(ROCK.length).toBeGreaterThan(1)
    const m = crownMat()
    expect(m.isWorldStandardMaterial).toBe(true)
    expect(m.fx.sway?.key).toBe('tree-inst-sway')
    expect(typeof m.fx.sway?.post).toBe('function')
    expect(wind.isUniformNode).toBe(true)
  })
})

describe('boat assets', () => {
  test('a sailboat in each hull colour, and a motorboat, bows along +x at the waterline', () => {
    for (const c of HULLS) {
      const b = boxOf(sailboat(c))
      expect(b.max.y).toBeGreaterThan(10) // the mast and sail
      expect(b.max.x).toBeGreaterThan(-b.min.x) // the bow ahead
      expect(b.min.y).toBeLessThan(0)
    }
    const m = boxOf(motorboat())
    expect(m.max.y).toBeLessThan(3)
    expect(m.max.x).toBeGreaterThan(-m.min.x)
  })
  test('a hull shaped from its lines faces outwards on both sides, its deck up and its bottom down', () => {
    const at = (y, w) => [[-2, y, w], [0, y, w], [2, y, 0]], facing = (g, f) => {
      const p = g.attributes.position, n = g.attributes.normal
      for (let i = 0; i < p.count; i++) expect(f([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)])).toBeGreaterThan(0)
    }
    const [right, left, stern] = shell([at(0, 1), at(1, 1.2)], [0xffffff])
    facing(right, (_, n) => n[2]); facing(left, (_, n) => -n[2]); facing(stern, (_, n) => -n[0])
    facing(deck(at(1, 1), 0xffffff), (_, n) => n[1]); facing(deck(at(0, 1), 0xffffff, { under: true }), (_, n) => -n[1])
  })
  test('the decks taper towards the bow and the curved sails share one mesh', () => {
    const yacht = sailboat(HULLS[0]), cruiser = motorboat()
    expect(cruiser.isMesh).toBe(true)
    expect(yacht.children).toHaveLength(2)
    for (const boat of [cruiser, yacht.children[0]]) {
      const p = boat.geometry.attributes.position
      let beam = 0, bow = 0
      for (let i = 0; i < p.count; i++) {
        const width = Math.abs(p.getZ(i))
        beam = Math.max(beam, width)
        if (p.getX(i) > 3.6) bow = Math.max(bow, width)
      }
      expect(beam).toBeGreaterThan(1)
      expect(bow).toBeLessThan(beam * .65)
    }
    const cloth = yacht.children[1]
    expect(cloth.material.side).toBe(THREE.DoubleSide)
    expect(boxOf(cloth).max.z).toBeGreaterThan(.4)
  })
  test('the same colour builds the same boat', () => {
    const pos = o => { const a = []; o.traverse(m => m.isMesh && a.push(...m.geometry.attributes.position.array)); return a }
    expect(pos(sailboat(HULLS[1]))).toEqual(pos(sailboat(HULLS[1])))
  })
})

describe('bird assets', () => {
  test('a gull has two wings to flap, mirrored, and shares its wing and material', () => {
    const a = gull(), b = gull()
    expect(a.L.isMesh && a.R.isMesh).toBe(true)
    // (the right wing is the left one's mirror image: its own geometry, not a scale of -1, see tests/gull.test.js)
    expect(a.R.scale.z).toBe(1)
    expect(a.L.position.z).toBeCloseTo(-a.R.position.z)
    expect(a.L.geometry).toBe(b.L.geometry)
    expect(a.L.material).toBe(b.L.material)
    expect(a.position.length()).toBe(0)
  })
})

// (the models with painted textures, the walls, signs and bales' wrap, need a browser's canvas: their shapes are tested here)
describe('town assets', () => {
  test('a house is a unit body, gable roof and chimney, scaled per house, in four kinds', () => {
    expect(HOUSE_KINDS).toEqual(['house', 'red', 'block', 'barn'])
    const b = bodyGeo(); b.computeBoundingBox()
    expect(b.boundingBox.min.toArray()).toEqual([-.5, 0, -.5]); expect(b.boundingBox.max.toArray()).toEqual([.5, 1, .5])
    // walls on the sides, the flat roof on top and bottom (BoxGeometry's face order: +x, -x, +y, -y, +z, -z)
    expect(bodyMats('w', 'r')).toEqual(['w', 'w', 'r', 'r', 'w', 'w'])
    const r = roofGeo(); r.computeBoundingBox()
    expect(r.boundingBox.min.y).toBeCloseTo(0); expect(r.boundingBox.max.y).toBeCloseTo(1)
    const c = chimneyGeo(); c.computeBoundingBox()
    expect(c.boundingBox.min.y).toBeCloseTo(0)
  })
  test('the cathedral has its bell tower apart, and the manor stands at the origin', () => {
    const g = cathedral()
    expect(g.children.length).toBe(2)
    expect(g.children[1].position.toArray()).toEqual(BELL_TOWER_POS)
    expect(boxOf(g).max.y).toBeGreaterThan(32)
    const m = boxOf(manor())
    expect(Math.abs(m.min.x + m.max.x)).toBeLessThan(1)
    expect(KUNGS_STORES.map(s => s[6])).toEqual(['KORVKUNGEN', 'BYGG-BOSSE', 'MOTONET'])
  })
  test('the manor has exposed night-lit panes on every wall and both dormers', () => {
    const house = manor()
    const ray = new THREE.Raycaster()
    function checkPane(x, y, z, dx, dz) {
      ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz))
      expect(ray.intersectObject(house)[0]?.object.material).toBe(MAT.glass)
    }
    for (const side of [-1, 1]) {
      checkPane(5.7, 3, 12 * side, 0, -side)
      checkPane(12 * side, 3, 2.4, -side, 0)
      checkPane(12 * side, 7.6, .25, -side, 0)
      checkPane(3.25 * side, 8.1, 12, 0, -1)
    }
  })
  test('the refinery parts: columns, a pipe rack its length, the flare and the chimney their heights', () => {
    expect(boxOf(processUnits()).max.y).toBeCloseTo(Math.max(...COLUMNS.map(c => c[2])), 1)
    const p = boxOf(pipeRack(40))
    expect(p.max.x - p.min.x).toBeCloseTo(40, 0)
    expect(boxOf(flareStack()).max.y).toBeCloseTo(FLARE_H, 1)
    expect(boxOf(chimney()).max.y).toBeCloseTo(CHIMNEY_H, 1)
    const { outer, inner } = flame()
    expect(outer.material.transparent && !inner.material.transparent).toBe(true)
    expect(boxOf(pier()).max.x).toBeCloseTo(22)
  })
  test('a bale lies on its side', () => {
    const g = baleGeo(); g.computeBoundingBox()
    expect(g.boundingBox.max.y).toBeCloseTo(BALE_R)
    expect(g.boundingBox.max.z).toBeCloseTo(1.1)
  })
})
