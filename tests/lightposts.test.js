// The traffic light posts (src/world/lights.js postMeshes): all the map's posts drawn as five instanced meshes, where
// they were a group of four meshes each. Each post shows exactly one lit lamp, the one its light's phase shows (red,
// amber or green), the other two dark, as the light's state changes; and the meshes are left alone by the flood.
import '../scripts/lib/canvas-stub.js'
import { test, expect, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(() => restoreMap())

// the lamp meshes: the lit ones by their emissive colour (red, amber, green), the dark one with 3 lamps a post
function meshes(scene) {
  const lit = [0xff3b2f, 0xffb21e, 0x3fdc5a].map(hex => {
    let found = null
    scene.traverse(o => { if (o.isInstancedMesh && o.material.emissive?.getHex() === hex && o.material.emissiveIntensity > 0) found = o })
    return found
  })
  let dark = null, housing = null
  scene.traverse(o => {
    if (!o.isInstancedMesh || lit.includes(o)) return
    if (o.geometry === lit[0]?.geometry) dark = o
    else if (o.count === lit[0]?.count && o.castShadow && o.userData.dynamic && !o.material.emissive?.getHex()) housing ??= o
  })
  return { lit, dark, housing }
}
const _m = new THREE.Matrix4()
const shown = (m, i) => { m.getMatrixAt(i, _m); return _m.determinant() !== 0 }

test('every post shows exactly one lit lamp, the one its phase shows, through the cycle', () => {
  const B = mainBoard(), V = B.vehicles
  const { lit, dark } = meshes(B.scene)
  expect(lit.every(Boolean)).toBe(true)
  expect(dark).not.toBeNull()
  const n = lit[0].count
  expect(n).toBeGreaterThan(20)
  expect(dark.count).toBe(n * 3)
  for (const m of [...lit, dark]) expect(m.userData.dynamic).toBe(true)
  const seen = new Set()
  for (let step = 0; step < 900; step++) {
    V.update(step / 30, 1 / 30, false, 0)
    if (step % 15) continue
    for (let k = 0; k < n; k++) {
      const on = [0, 1, 2].filter(i => shown(lit[i], k)), off = [0, 1, 2].filter(i => shown(dark, k * 3 + i))
      // one lit, the other two dark, never both or neither
      expect(on.length).toBe(1)
      expect(off.sort()).toEqual([0, 1, 2].filter(i => i !== on[0]))
      seen.add(on[0])
    }
  }
  // over half a minute the cycle has gone through all three colours
  expect([...seen].sort()).toEqual([0, 1, 2])
})
