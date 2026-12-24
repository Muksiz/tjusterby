// The dark over the parts of the map not found yet: where it is (src/story/regions.js) and how Tycoon's map wears it
// (src/world/unseen.js); and how one comes out on that map (src/story/outside.js)
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { REGIONS, RECT, darkAt, darkness, regionAt } from '../src/story/regions.js'
import { createUnseen, lit } from '../src/world/unseen.js'
import { PLACES } from '../src/story/places.js'
import { goOutside } from '../src/story/outside.js'

const HOME = PLACES.home.at, NASTE = PLACES.raffinaderi.at, HALL = PLACES.simmaren.at

test('what is not found is all black, what is found is clear, with a soft edge between', () => {
  const d = darkness(['vast']), seen = new Set()
  expect(darkAt(d, ...HOME)).toBe(0)
  for (const at of [NASTE, HALL, PLACES.emsalo.at, [3000, 100]]) expect(darkAt(d, ...at)).toBe(1)
  // (across the border by Borgå: never lighter on the way in, and not at one step)
  let was = 0
  for (let x = 900; x < 1400; x += 6) { const v = darkAt(d, x, 500); expect(v).toBeGreaterThanOrEqual(was); seen.add(v); was = v }
  expect(was).toBe(1); expect(seen.size).toBeGreaterThan(6)
  // (all of every dark region but the winding rim of it)
  for (let x = RECT.x0 + 40; x < RECT.x1; x += 90) for (let z = RECT.z0 + 40; z < RECT.z1; z += 90) {
    const rim = [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].some(([a, b]) => regionAt(x + a, z + b)?.id === 'vast')
    if (!rim) expect(darkAt(d, x, z)).toBeGreaterThan(.99)
  }
  // past the board it goes on as at its edge
  expect(darkAt(d, 9999, 500)).toBe(1); expect(darkAt(d, -9999, 0)).toBe(0)
})

test('a region found is clear, and with all of them found nothing is dark', () => {
  const d = darkness(['vast', 'skoldvik'])
  expect(darkAt(d, ...NASTE)).toBe(0); expect(darkAt(d, ...HALL)).toBe(1)
  // (no seam between two that are found)
  expect(darkAt(d, 400, 1252)).toBe(0)
  expect(darkness(REGIONS.map(r => r.id))).toBeNull(); expect(darkAt(null, ...HALL)).toBe(0)
})

test('the 3D map is dark only from above, and lights up as regions are found', () => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 10, 100)
  const unseen = createUnseen(scene, darkness(['vast']))
  expect(scene.fogNode).toBeTruthy()
  expect(unseen.at(...HALL)).toBe(false)
  unseen.show(true); expect(unseen.at(...HALL)).toBe(true); expect(unseen.at(...HOME)).toBe(false)
  unseen.show(false); expect(unseen.at(...HALL)).toBe(false)
  unseen.show(true); unseen.set(darkness(['vast', 'borga'])); expect(unseen.at(...HALL)).toBe(false); expect(unseen.at(...NASTE)).toBe(true)
  unseen.set(null); expect(unseen.at(...NASTE)).toBe(false)
  expect(lit().isNode).toBe(true)
})

test('developer mode and the tools have no dark, and no shader for it', () => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 10, 100)
  const unseen = createUnseen(scene, null)
  unseen.show(true); expect(unseen.at(...HALL)).toBe(false); expect(scene.fogNode ?? null).toBeNull()
})

test('driving into a region finds it, once', () => {
  const was = [globalThis.parent, globalThis.window, globalThis.location], told = []
  globalThis.window = {}; globalThis.location = { origin: '' }; globalThis.parent = { postMessage: m => told.push(m) }
  try {
    let guest = null
    const nothing = () => {}, world = { host(make) { guest = make({ scene: new THREE.Scene(), emit: { add: q => q }, ground: () => 0, board: () => 'main', renew: nothing }) }, setCars: nothing, enterWalk: nothing, cars: () => ({}) }
    const open = ['vast'], found = []
    goOutside(world, new URLSearchParams('at=hem'), { open, found: list => found.push([...list]) })
    const body = { x: HOME[0], y: 0, z: HOME[1], h: 0 }, fp = { body, mode: 'walk', state: () => ({ mode: 'walk', me: { yaw: 0 } }) }
    const go = at => { [body.x, body.z] = at; for (let i = 0; i < 6; i++) guest.update(.1, fp) }
    go(HOME); expect(found).toEqual([])
    go([1500, 480]); go([1520, 480]); go(HOME)
    expect(found).toEqual([['vast', 'borga']])
    expect(told.filter(m => m.found).map(m => m.found)).toEqual(['borga'])
  } finally { [globalThis.parent, globalThis.window, globalThis.location] = was }
})

test('the house opens the map and the refinery returns to its door', () => {
  const entries = []
  const world = { host() {}, setCars() {}, enterWalk(...args) { entries.push(args) } }
  goOutside(world, new URLSearchParams('at=hem'))
  expect(entries).toHaveLength(0)
  goOutside(world, new URLSearchParams('at=hal'))
  expect(entries).toHaveLength(1)
})
