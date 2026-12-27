// The canteen cat on her crate at the refinery. Use the mission rig, including its fine coat.
import * as T from 'three/webgpu'
import { createCat } from '../../src/assets/oil/cat.js'
import { bufGeometry } from '../../src/assets/oil/geometry.js'
import { ground } from '../../src/world/oil/oilground.js'
import { ease } from './plan.js'

// (set.js builds it: it stands in the film only)
export const crate = { x: -52, z: 166, y: 1.25 }
export function bensa(scene, air) {
  const cat = createCat(parts => {
    const group = new T.Group()
    for (const part of parts) if (part.m) group.add(new T.Mesh(bufGeometry(part), air.solid))
    return group
  })
  const { x, y, z } = crate
  scene.add(cat.root)
  cat.root.position.set(x, ground(x, z) + y + .009, z)
  cat.root.rotation.y = -1.02
  return (t, shot) => {
    const turn = shot.name === 'bensa' ? ease((shot.u - .19) * 2.8) : 0
    cat.pose({ t: t + 1.91, look: -.24 + .95 * turn, near: true })
  }
}
