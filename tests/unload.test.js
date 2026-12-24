// Scenery let go of (src/world/unload.js), and Lovisa built again after it has been (src/world/lovisa.js).
import '../scripts/lib/canvas-stub.js'
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { held, freeSteps, dropMesh } from '../src/world/unload.js'
import { finish } from '../src/world/slices.js'
import { clipCounts } from '../src/world/kit.js'
import { windowMats, forgetWindows } from '../src/assets/buildings/house.js'
import { BOARD, setBoard } from '../src/world/geo.js'
import { buildBoard } from './lovisaboard.js'

const heard = (...xs) => { const n = new Map(xs.map(x => [x, 0])); for (const x of xs) x.addEventListener('dispose', () => n.set(x, n.get(x) + 1)); return x => n.get(x) }

test('frees each geometry, texture and instance buffer once, but for what is drawn elsewhere, and can be drawn again', () => {
  const geo = new THREE.BoxGeometry(), own = new THREE.BoxGeometry(), shared = new THREE.Texture(), tex = new THREE.Texture()
  const a = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: shared })), b = new THREE.Mesh(own, [new THREE.MeshStandardMaterial({ map: tex }), a.material]), c = new THREE.InstancedMesh(own, b.material[0], 3)
  const other = new THREE.Scene().add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: shared }))), root = new THREE.Group().add(a, new THREE.Group().add(b, c))
  const n = heard(geo, own, shared, tex, a, b, c, c.instanceMatrix), at = own.attributes.position.array.slice()
  const mats = finish(freeSteps([root], { kept: held([other]) }))
  expect([geo, shared].map(n)).toEqual([0, 0]); expect([own, tex, a, b, c, c.instanceMatrix].map(n)).toEqual([1, 1, 1, 1, 1, 1])
  expect(mats).toEqual(new Set([a.material, b.material[0]])); expect(own.attributes.position.array).toEqual(at); expect(a.parent).toBe(root)
  dropMesh(a); expect(a.parent).toBe(null); expect(n(a)).toBe(2)
})
test('Lovisa can be built, let go of and built again, with nothing piling up', async () => {
  const was = { ...BOARD }
  let first = null
  for (let k = 0; k < 2; k++) {
    const lv = await buildBoard(), n = lv.scene.children.length, layers = windowMats.length
    lv.dispose()
    expect(lv.forest.count).toBe(0)
    forgetWindows(finish(freeSteps(lv.scene.children)))
    const now = { n, layers, windows: windowMats.length, ...clipCounts() }
    first ??= now
    expect(now).toEqual(first)
  }
  expect(first.windows).toBeLessThan(first.layers)
  setBoard(was)
}, 120000)
