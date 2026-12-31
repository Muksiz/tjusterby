// How high the car parks' asphalt lies as drawn: Borgå's lots and their ways in (cityaprons.js), the industry's yards, Kungsporten's, Snigel's,
// Biltema's, Kullo åkeri's..., whatever is laid in the roads' asphalt (kit.js asphaltLot), so that a car's wheels and a walker's feet stand on it
// (walk.js createSurface) and not in it, on the ground under it. Found in the scene the first time it is asked about, and again when a place is
// built or moved: top(x, z, max), as roadfloor.js's, or -Infinity off them. root: the scene
import { createRoadFloor } from './roadfloor.js'
import { isLotAsphalt } from './kit.js'

// how often it looks again at which of them are there and showing (ms), while it is asked
const AGAIN = 1500
export function createLotFloor(root, { now = () => performance.now() } = {}) {
  const floor = createRoadFloor(), laid = new Map()
  let due = -Infinity
  function look() {
    const there = new Set()
    // (a place put away is not gone into)
    const walk = o => {
      if (!o.visible) return
      if (o.isMesh && !o.isInstancedMesh && isLotAsphalt(o.material) && o.geometry.attributes.position) there.add(o)
      for (const c of o.children) walk(c)
    }
    walk(root)
    for (const [o, l] of laid) if (!there.has(o) || l.geo !== o.geometry || l.y !== o.matrixWorld.elements[13] || l.x !== o.matrixWorld.elements[12] || l.z !== o.matrixWorld.elements[14]) { floor.remove(o); laid.delete(o) }
    for (const o of there) {
      if (laid.has(o)) continue
      o.updateWorldMatrix(true, false)
      const e = o.matrixWorld.elements
      floor.set(o, [{ pos: o.geometry.attributes.position.array, idx: o.geometry.index?.array ?? null, e: e.slice() }])
      laid.set(o, { geo: o.geometry, x: e[12], y: e[13], z: e[14] })
    }
  }
  return {
    top(x, z, max) {
      const t = now()
      if (t > due) { due = t + AGAIN; look() }
      return floor.top(x, z, max)
    },
    get size() { return laid.size },
  }
}
