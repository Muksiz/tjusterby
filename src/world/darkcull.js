// What stands wholly in the dark (unseen.js) isn't drawn: seen from above, most of the map is black at the start of the
// game. A mesh there is taken off the camera's layer and the shadows' (scenewalk.js CASTER_LAYER), so three passes it by at
// a bit test, and `visible` is left to whoever owns the mesh. The scene is gone through a few hundred meshes a frame, over
// and over, as things are built and drive about; a mesh counts as in the dark only with MARGIN units of it all round, more
// than anything drives before its next turn. A lid of black over the dark ground hides what still lies there (the sea).
// Back in first person all of it is there again at once. What its owner takes out of the scene meanwhile is let go as it was:
// it may be put back later (terrain.js, the ground's chunks as the view nears and leaves), when nothing here would show it.
import * as THREE from 'three/webgpu'
import { RECT } from '../story/regions.js'
import { CASTER_LAYER } from './scenewalk.js'

export const MARGIN = 20, A_FRAME = 300
const LAYERS = 1 | 1 << CASTER_LAYER

// all(x0, z0, x1, z1): whether all of a box is black (regions.js allDark); dark: the picture itself
export function createDarkCull(scene, all, dark) {
  const hidden = new Set(), ball = new THREE.Sphere()
  const lid = lidOf(dark, all)
  scene.add(lid)
  let list = [], at = 0, next = 0
  // where a mesh is, in its own space: as three's own culling has it
  function sphereOf(o) {
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); return o.boundingSphere }
    const g = o.geometry
    if (!g.boundingSphere && g.attributes.position) g.computeBoundingSphere()
    return g.boundingSphere
  }
  function look(o) {
    let out = false
    // (what three itself is told not to cull, by where it is, can't be judged here either)
    const b = o.userData.dynamic || !o.frustumCulled ? null : sphereOf(o)
    if (b && b.radius >= 0) {
      ball.copy(b).applyMatrix4(o.matrixWorld)
      const { x, z } = ball.center, r = ball.radius + MARGIN
      out = all(x - r, z - r, x + r, z + r)
    }
    if (out === !!o.inDark) return
    if (out) { if (!(o.layers.mask & 1)) return; o.inDark = true; o.layers.mask &= ~LAYERS; hidden.add(o) } else free(o)
  }
  const free = o => { o.inDark = false; o.layers.mask |= 1; if (o.castShadow) o.layers.enable(CASTER_LAYER); hidden.delete(o) }
  // (still in the scene? A group taken out keeps its meshes)
  const within = o => { while (o.parent) o = o.parent; return o === scene }
  // (what is hidden isn't placed either, scenewalk.js: its turn comes once it shows)
  const gather = o => { if (!o.visible) return; if (o.isMesh && !o.isSkinnedMesh && o.geometry) list.push(o); for (const c of o.children) gather(c) }
  return {
    hidden,
    step() {
      lid.visible = true
      for (let n = 0; n < A_FRAME; n++) {
        if (at >= list.length) {
          if (next >= scene.children.length) { next = 0; for (const o of hidden) if (!within(o)) free(o) }
          list = []; at = 0
          gather(scene.children[next++])
          continue
        }
        look(list[at++])
      }
    },
    clear() {
      for (const o of hidden) free(o)
      list = []; at = next = 0; lid.visible = false
    },
  }
}

// the lid: a strip for each run of squares that are black, a little over the sea, and on past the board's edges
function lidOf({ w, h }, all) {
  const pos = [], idx = [], Y = 1.2, FAR = 9000, dx = (RECT.x1 - RECT.x0) / w, dz = (RECT.z1 - RECT.z0) / h
  for (let j = 0; j < h; j++) {
    const z = RECT.z0 + j * dz, black = i => all(RECT.x0 + i * dx + .1, z + .1, RECT.x0 + (i + 1) * dx - .1, z + dz - .1)
    for (let i = 0; i < w; i++) {
      if (!black(i)) continue
      const from = i
      while (i + 1 < w && black(i + 1)) i++
      const a = from ? RECT.x0 + from * dx : RECT.x0 - FAR, b = i < w - 1 ? RECT.x0 + (i + 1) * dx : RECT.x1 + FAR, n = pos.length / 3
      const c = j ? z : z - FAR, d = j < h - 1 ? z + dz : z + dz + FAR
      pos.push(a, Y, c, b, Y, c, b, Y, d, a, Y, d); idx.push(n, n + 2, n + 1, n, n + 3, n + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const lid = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0, fog: false, toneMapped: false }))
  lid.name = 'dark lid'; lid.frustumCulled = false; lid.visible = false; lid.raycast = () => {}
  // (first of all: what lies under it is then passed over by its depth)
  lid.renderOrder = -100
  return lid
}
