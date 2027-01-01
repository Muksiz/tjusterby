// The dark over the parts of the map not open yet: where it is (src/story/regions.js) and how Tycoon's map wears it
// (src/world/unseen.js); and how one comes out on that map (src/story/outside.js)
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { cornersOf, townRoofs } from '../src/story/mapink.js'
import { REGIONS, RECT, allDark, darkAt, darkness, regionAt } from '../src/story/regions.js'
import { CASTER_LAYER, walkMatrices } from '../src/world/scenewalk.js'
import { createTerrain } from '../src/world/terrain.js'
import { createUnseen, lit } from '../src/world/unseen.js'
import { PLACES } from '../src/story/places.js'
import { goOutside } from '../src/story/outside.js'

const HOME = PLACES.home.at, NASTE = PLACES.raffinaderi.at, HALL = PLACES.simmaren.at

test('what is not open is all black, what is open is clear, with a soft edge between', () => {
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

test('an open region is clear, and with all of them open nothing is dark', () => {
  const d = darkness(['vast', 'skoldvik'])
  expect(darkAt(d, ...NASTE)).toBe(0); expect(darkAt(d, ...HALL)).toBe(1)
  // (no seam between two that are open)
  expect(darkAt(d, 400, 1252)).toBe(0)
  expect(darkness(REGIONS.map(r => r.id))).toBeNull(); expect(darkAt(null, ...HALL)).toBe(0)
})

test('a box is all dark only when every bit of it is', () => {
  const d = darkness(['vast']), all = allDark(d)
  expect(all(2000, 600, 2500, 1200)).toBe(true); expect(all(800, 400, 1000, 600)).toBe(false)
  for (let x = 1000; x < 1400; x += 17) for (const w of [5, 60, 300]) if (all(x, 480, x + w, 540)) for (let u = 0; u <= w; u += 5) for (const z of [480, 510, 540]) expect(darkAt(d, x + u, z)).toBe(1)
  expect(all(1100, 480, 3000, 540)).toBe(false)
  expect(all(5000, 500, 6000, 600)).toBe(true); expect(allDark(null)(2000, 600, 2500, 1200)).toBe(false)
})

// a scene with a thing at each place, as index.js has it: { mesh, turn(n frames) }
function dim(...places) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 10, 100)
  const unseen = createUnseen(scene, darkness(['vast']))
  const things = places.map(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4)); m.position.set(x, 0, z); m.castShadow = true; scene.add(m); return m })
  const turn = (on, n = 3) => { let t = false; while (n--) { walkMatrices(scene); t = unseen.show(on) || t } return t }
  return { scene, unseen, things, turn }
}
const drawn = m => m.layers.test(new THREE.Layers()), casts = m => !!(m.layers.mask & 1 << CASTER_LAYER)

test('the 3D map is dark only from above', () => {
  const { scene, unseen, turn } = dim()
  expect(scene.fogNode).toBeTruthy(); expect(unseen.at(...HALL)).toBe(false)
  expect(turn(true)).toBe(true); expect(turn(true)).toBe(false)
  expect(unseen.at(...HALL)).toBe(true); expect(unseen.black(...HALL)).toBe(true); expect(unseen.at(...HOME)).toBe(false)
  expect(unseen.all(2000, 600, 2500, 1200)).toBe(true)
  expect(turn(false)).toBe(true); expect(unseen.at(...HALL)).toBe(false); expect(unseen.all(2000, 600, 2500, 1200)).toBe(false)
  expect(lit().isNode).toBe(true)
})

test('what stands in the dark is not drawn and casts no shadow, and is all back in first person', () => {
  const { things: [home, hall], turn } = dim(HOME, HALL)
  turn(true)
  expect([drawn(home), casts(home), drawn(hall), casts(hall)]).toEqual([true, true, false, false])
  expect(hall.visible).toBe(true) // (its owner's to say)
  // it drives out into the light, and the other one in
  hall.position.set(HOME[0], 0, HOME[1]); home.position.set(HALL[0], 0, HALL[1]); turn(true)
  expect([drawn(home), drawn(hall), casts(hall)]).toEqual([false, true, true])
  turn(false, 1)
  expect([drawn(home), casts(home)]).toEqual([true, true])
})

test('what is taken out of the scene in the dark and put back in first person is drawn', () => {
  const { scene, things: [hall], turn } = dim(HALL)
  turn(true); expect(drawn(hall)).toBe(false)
  scene.remove(hall); turn(true); scene.add(hall); turn(false, 1)
  expect([drawn(hall), casts(hall)]).toEqual([true, true])
  // (and is dark again from above)
  turn(true); expect(drawn(hall)).toBe(false)
})

test('the ground in a dark region is all there after a look at the map from above', () => {
  const { scene, unseen } = dim(), w = RECT.x1 - RECT.x0, h = RECT.z1 - RECT.z0
  const terrain = createTerrain(scene, { rect: RECT, tex: { image: null, x0: RECT.x0, z0: RECT.z0, w, h }, yAt: () => 5, unseen: unseen.all })
  const missing = () => terrain.group.children.filter(m => !drawn(m)).map(m => m.name)
  const look = (y, above, n) => { while (n--) { terrain.update({ x: 640, y, z: 1300 }); walkMatrices(scene); if (unseen.show(above)) terrain.relook() } }
  look(8, false, 80); expect(missing()).toEqual([])
  // (the camera rises from there: the ground is still in fine chunks at first, then in coarse ones)
  look(60, true, 60); expect(missing().some(n => n.startsWith('chunk'))).toBe(true)
  look(1500, true, 60)
  look(8, false, 80); expect(terrain.chunks.size).toBeGreaterThan(0); expect(missing()).toEqual([])
})

test('instances are judged together, and what is drawn wherever it is stays', () => {
  const { scene, turn } = dim(), at = (...ps) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial(), ps.length); ps.forEach(([x, z], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z))); scene.add(m); return m }
  const dark = at(HALL, [1900, 500]), both = at(HALL, HOME), cars = at(HALL); cars.frustumCulled = false
  turn(true)
  expect([dark, both, cars].map(drawn)).toEqual([false, true, true])
})

test('developer mode and the tools have no dark, and no shader for it', () => {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 10, 100)
  const unseen = createUnseen(scene, null)
  unseen.show(true); expect(unseen.at(...HALL)).toBe(false); expect(scene.fogNode ?? null).toBeNull()
})

test('the house opens the map and the refinery returns to its door', () => {
  const entries = []
  const world = { host() {}, prepareCars() {}, setCars() {}, setBoat() {}, enterWalk(...args) { entries.push(args) } }
  goOutside(world, new URLSearchParams('at=hem'))
  expect(entries).toHaveLength(0)
  goOutside(world, new URLSearchParams('at=hal'))
  expect(entries).toHaveLength(1)
})

test('the simple map keeps old houses and turns and scales the cathedral with its site', () => {
  const old = [{ x: 4, z: 7 }]
  const site = [25, 30, Math.PI / 2]
  const [house, church] = townRoofs(old, site, .5)
  expect(house).toEqual(old[0])
  const full = townRoofs([], site, 1)[0]
  const [[x, z]] = cornersOf(church.x, church.z, church.w, church.d, church.a)
  expect(x).toBeCloseTo(site[0] - full.d / 4)
  expect(z).toBeCloseTo(site[1] + full.w / 4)
  expect(townRoofs(old, null)).toEqual(old)
})
