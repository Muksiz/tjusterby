// The distillation unit where the bridge from warehouse 5 ends (src/world/oil/oilcrude.js): down its column from the bridge to
// the ground and out, its barred flight, what is taken out where, and its model on its own for the film
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildPlan, whereAt } from '../src/world/oil/oilplan.js'
import { BRIDGE, STORE, rackStairs } from '../src/world/oil/oilstory.js'
import { COLUMN, CRUDE, CRUDE_PLOT, CRUDE_STAIRS, FILM_AT, HEATER, PRODUCTS, inCrude } from '../src/world/oil/oilcrude.js'
import { buildCrudeUnit } from '../src/assets/oil/crudeunit.js'
import { createEnv } from '../src/world/oil/oilwalk.js'
import { createNaste, freshNaste } from '../src/story/naste.js'
import { createNasteWorld } from '../src/story/nasteworld.js'
import { cultGround } from '../src/world/oil/oilcult.js'
import { where } from '../src/world/oil/oilmap.js'
import { reach } from '../src/world/oil/oilreach.js'

const { site } = buildPlan({ story: true }), env = createEnv(site, cultGround), area = [CRUDE_PLOT[0] - 6, CRUDE_PLOT[1] - 4, CRUDE_PLOT[2] + 4, -10]
const M = createNaste(freshNaste()), world = createNasteWorld(M, { line() {}, photo() {}, out() {} })
world.gateAt(rackStairs(site))
const foot = [CRUDE_STAIRS.x + 1.2, .05, CRUDE_STAIRS.z]

describe('the way through', () => {
  const { at } = reach(env, { from: [BRIDGE.x, STORE.h, -15], area })
  test('from the bridge round the column, past every product, over the film\'s spot and down to the furnace', () => {
    for (const q of PRODUCTS) for (const a of [.4, 2.4, 3.9, 5.5]) expect([q.id, a, at(CRUDE.x + Math.cos(a) * 3.45, CRUDE.z + Math.sin(a) * 3.45, q.y)]).toEqual([q.id, a, true])
    expect(at(FILM_AT.x, FILM_AT.z, FILM_AT.y)).toBe(true); expect(at(foot[0], foot[2], foot[1])).toBe(true)
  })
  test('to the peepholes, the pumps, the board and what else has something to say', () => {
    const spots = site.spots.filter(s => inCrude(s.x, s.z)); expect(spots.map(s => s.id).sort()).toEqual(['crudeboard', 'crudepumps', 'film', 'peephole'])
    for (const s of spots) expect([s.id, at(s.x, s.z, s.y)]).toEqual([s.id, true])
    for (const e of [-1, 1]) expect(at(CRUDE.x + HEATER.x + 2, CRUDE.z + e * (HEATER.d / 2 + .8), HEATER.gallery)).toBe(true)
  })
  test('and out, west to the road and south under the pipe rack', () => { expect(at(236, -33, 0)).toBe(true); expect(at(262, -14, 0)).toBe(true) })
  test('one lands on the film\'s spot whichever way one goes down', () => {
    // (without it, the ground isn't come to)
    const shut = { ...env, floorAt: (x, z, y, ...r) => Math.abs(y - FILM_AT.y) < 2 && Math.hypot(x - FILM_AT.x, z - FILM_AT.z) < FILM_AT.r ? -Infinity : env.floorAt(x, z, y, ...r) }
    expect(reach(shut, { from: [BRIDGE.x, STORE.h, -15], area }).at(foot[0], foot[2], foot[1])).toBe(false)
  })
})
describe('the barred flight', () => {
  const up = y => env.floorAt(CRUDE_STAIRS.x - 2, CRUDE_STAIRS.z, y)
  test('nobody comes up it from the ground before the bridge is found, nor any other way', () => {
    const o = { x: 0, z: 0 }, kept = { ...env, push(x, z, y, p, ...r) { env.push(x, z, y, p, ...r); if (world.shut(p, y, .26)) { p.x = 1e4; p.z = 1e4 } } }
    M.begin(); expect(M.barred).toBe(true); expect(world.push(CRUDE_STAIRS.x - .5, CRUDE_STAIRS.z, .4, .26, o)).toBeTruthy(); expect(o.x).toBeGreaterThan(CRUDE_STAIRS.x)
    const { at } = reach(kept, { from: foot, area }); expect(at(236, -33, 0)).toBe(true)
    for (const q of PRODUCTS) expect([q.id, at(CRUDE.x + 3.4, CRUDE.z - 1, q.y)]).toEqual([q.id, false])
  })
  test('and it is open to whoever has been on the roof', () => {
    const N = createNaste({ ...freshNaste(), step: 'tak' }), w = createNasteWorld(N, { line() {}, photo() {}, out() {} }), o = { x: 0, z: 0 }
    expect(N.barred).toBe(false); expect(w.push(CRUDE_STAIRS.x - .5, CRUDE_STAIRS.z, .4, .26, o)).toBeFalsy(); expect(up(2)).toBeGreaterThan(1)
  })
})
test('the lighter a product, the higher and cooler it is taken out; the hot oil comes in between the two lowest', () => {
  for (let k = 1; k < PRODUCTS.length; k++) { expect(PRODUCTS[k].y).toBeLessThan(PRODUCTS[k - 1].y); expect(PRODUCTS[k].t).toBeGreaterThan(PRODUCTS[k - 1].t) }
  expect(COLUMN.feed).toBeLessThan(PRODUCTS.at(-2).y); expect(COLUMN.feed).toBeGreaterThan(PRODUCTS.at(-1).y)
})
test('the place has its name on the map, and the bridge keeps its own', () => {
  const at = (x, z, y) => where({ x, z, y, room: whereAt(x, z, y) })
  expect(at(foot[0], foot[2], foot[1])).toEqual({ id: 'crude' }); expect(at(CRUDE.x + 3.4, CRUDE.z, 24)).toEqual({ id: 'crude' }); expect(at(BRIDGE.x, -20, STORE.h)).toEqual({ id: 'bridge' })
})
test('its model stands alone round its own foot, for the film', () => {
  const m = new THREE.MeshBasicNodeMaterial(), g = buildCrudeUnit(m), names = g.children.map(c => c.name), box = new THREE.Box3()
  for (const c of g.children) { c.geometry.computeBoundingBox(); box.union(c.geometry.boundingBox); expect(c.material).toBe(m) }
  for (const n of ['crudecolumn', 'crudeheater', 'crudepumps', 'crudecracker']) expect(names).toContain(n)
  expect(names).not.toContain('crudeyard'); expect(box.min.x).toBeGreaterThan(-12); expect(box.max.x).toBeLessThan(42); expect(box.max.y).toBeLessThan(42); expect(g.userData.site.fires ?? g.userData.site.flames).toHaveLength(5)
})
