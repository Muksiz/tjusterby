// The main scene's world matrices, worked out once a frame by the world itself (index.js) in place of three's own walk
// (Object3D.updateMatrixWorld), which the renderer runs on every render of the scene: the frame, and again for the sun's
// shadow map. Three's walk goes into every object, hidden ones and their children too, and into a group even with its
// matrixWorldAutoUpdate off. This one gives the same world matrices for everything drawn, and passes by:
//  - a hidden object and all under it (marked matrixWorldNeedsUpdate if what it hangs from moved, so it is put right
//    the frame it shows again): nothing draws it, so nothing needs its matrix this frame;
//  - a frozen group (matrixWorldAutoUpdate off: index.js's static scenery) and all under it, unless what it hangs from
//    moved.
// The root should keep its matrix by hand (matrixAutoUpdate off): three's updateMatrix marks an object moved every time,
// which would make everything under it be worked out again every frame, frozen groups too.
// Objects with their own updateMatrixWorld (a camera, a skinned mesh, helpers) are handed to it as three would.
// Code that reads a hidden object's matrixWorld directly gets last frame's, as it does from three between renders:
// getWorldPosition and the like update it themselves.
// It also keeps every walked object's caster layer in step with its castShadow: shadow casters are on CASTER_LAYER as
// well as layer 0, and the sun's shadow camera sees only that layer, so three's shadow pass passes the rest (most of the
// scene: terrain, roads, small props) by at a bit test instead of a frustum test and a place in its render list.
// (inDark: taken off both by darkcull.js, as nothing of it is seen)
// markCasters does the same for a whole subtree, hidden and frozen parts too (index.js, every 2 s and on a quality change).
import { Object3D } from 'three/webgpu'

const BASE = Object3D.prototype.updateMatrixWorld
export const CASTER_LAYER = 1
const CAST = 1 << CASTER_LAYER
function castLayer(o) {
  const L = o.layers, m = o.castShadow && !o.inDark ? L.mask | CAST : L.mask & ~CAST
  if (m !== L.mask) L.mask = m
}
export function markCasters(root) { root.traverse(castLayer) }

export function walkMatrices(o, force = false) {
  castLayer(o)
  if (o.matrixAutoUpdate) o.updateMatrix()
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate === true) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix)
      else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix)
    }
    o.matrixWorldNeedsUpdate = false
    force = true
  }
  const ch = o.children
  for (let i = 0, n = ch.length; i < n; i++) {
    const c = ch[i]
    if (c.visible === false) { if (force) c.matrixWorldNeedsUpdate = true; continue }
    if (c.matrixWorldAutoUpdate === false && !force && !c.matrixWorldNeedsUpdate) continue
    if (c.updateMatrixWorld !== BASE) c.updateMatrixWorld(force)
    else walkMatrices(c, force)
  }
}
