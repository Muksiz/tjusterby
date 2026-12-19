// Lovisa built as the car drives there (src/world/lovisa.js buildLovisa, its real files): a little of each frame, and
// with what first person needs to drive on (index.js fpBoard).
import { test, expect, beforeAll, afterAll } from 'bun:test'
import { buildBoard } from './lovisaboard.js'
import { BOARD, setBoard } from '../src/world/geo.js'
import { ENTRY, roadY, LEN } from '../src/world/e18trip.js'
import { createSurface, solidGrid } from '../src/world/walk.js'
import { walkMatrices, CASTER_LAYER } from '../src/world/scenewalk.js'

let lv, frames = 0
const was = { ...BOARD }, raf = globalThis.requestAnimationFrame
beforeAll(async () => {
  globalThis.requestAnimationFrame = fn => { frames++; setTimeout(fn, 0) }
  lv = await buildBoard({ sliceMs: () => 4 })
}, 60000)
afterAll(() => { globalThis.requestAnimationFrame = raf; setBoard(was) })

test('is spread over many frames', () => { expect(frames).toBeGreaterThan(100) })
test('the E18 comes in level with the corridor, with nothing in its way', () => {
  const surface = createSurface({ ground: lv.L.height, roads: lv.L.roads, segments: lv.L.net.N.segs }), solids = solidGrid(lv.solids()), contact = {}
  expect(solids.count).toBeGreaterThan(500)
  expect(Math.abs(surface.at(ENTRY.x + .5, ENTRY.z + .05, Infinity, contact) - roadY(LEN))).toBeLessThan(.15)
  expect(contact.surface).toBe('asphalt')
  for (let d = 1; d < 60; d += 2) for (const u of [-5.3, 5.3]) {
    const x = ENTRY.x + d * Math.cos(ENTRY.h) - u * Math.sin(ENTRY.h), z = ENTRY.z + d * Math.sin(ENTRY.h) + u * Math.cos(ENTRY.h)
    expect(solids.hit(x, z, 1.2)).toBe(false); expect(lv.water(x, z)).toBe(false)
  }
})
test('its houses and landmarks stand in the way, its sea is deep, and its traffic is there to meet', () => {
  const grid = solidGrid(lv.solids()), [cx, cz] = lv.SITES.church
  expect(grid.hit(cx, cz, 1)).toBe(true)
  let deep = 0
  for (let x = 2000; x < 3100; x += 50) for (let z = 1500; z < 2450; z += 50) if (lv.water(x, z)) deep++
  expect(deep).toBeGreaterThan(20)
  lv.vehicles.update(0, .1, false, 0)
  const c = lv.vehicles.cars.find(c => c.P && c.on && !(c.wait > 0)), out = []
  lv.vehicles.nearVehicles(c.x, c.z, c.y, 4, out)
  expect(out.length).toBeGreaterThan(0)
})
test('before Östbanan reaches it there are no trains', () => {
  const G = { tag: 3, freight: 2, lovisa: {} }, count = there => { lv.sync(G, there); return lv.vehicles.all.length }, none = count(false)
  expect(count(true)).toBeGreaterThan(none + 5); expect(count(false)).toBe(none)
})
test('its matrices are walked as three would, its shadow casters on their layer', () => {
  walkMatrices(lv.scene)
  const shown = [], go = o => { if (!o.visible) return; shown.push([o, o.matrixWorld.clone()]); o.children.forEach(go) }
  go(lv.scene)
  lv.scene.matrixWorldAutoUpdate = true; lv.scene.updateMatrixWorld(true); lv.scene.matrixWorldAutoUpdate = false
  expect(shown.length).toBeGreaterThan(200)
  for (const [o, m] of shown) { if (!m.equals(o.matrixWorld)) throw new Error('another matrix: ' + (o.name || o.type)); if (o.castShadow !== !!(o.layers.mask & 1 << CASTER_LAYER)) throw new Error('layer: ' + o.name) }
})
test('at rest nothing of it is shown, and it comes back as it was', () => {
  const was = lv.scene.children.map(o => o.visible)
  lv.rest.set(true)
  expect(lv.scene.children.filter(o => o.visible && !o.userData.roams)).toEqual([])
  expect(lv.scene.children.some(o => o.visible && o.userData.roams)).toBe(true)
  expect(lv.update(1, .1, 0, false, {})).toBe(0)
  lv.rest.set(false)
  expect(lv.scene.children.map(o => o.visible)).toEqual(was)
})
