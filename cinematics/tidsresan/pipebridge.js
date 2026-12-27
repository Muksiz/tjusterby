// Ageing pipe trestles in decay.js. The locations and broken spans follow oilforest.js, leaning().
import * as T from 'three'
import { group, bar, box, steel, dark } from '../arkivet-lib/model.js'
import { site } from '../arkivet-lib/site.js'
import { ease } from '../arkivet-lib/reel.js'
import { when } from './build.js'

export function bridge(g) {
  const trestles = site.portals.map(([x, z], i) => {
    const frame = when(group(g, x - site.pump[0], 0, z - site.pump[1]), 3.6 + i * .14, 4.6 + i * .14)
    for (const side of [-1, 1]) {
      box(frame, steel, 0, 3.5, side * 1.4, .26, 7, .26)
      box(frame, dark, 0, .28, side * 1.4, .67, .56, .67)
      bar(frame, steel, [0, 5.78, side * 1.4], [0, 6.87, side * .34], .075)
    }
    box(frame, steel, 0, 6.87, 0, .41, .26, 3.5)
    return frame
  })
  const pipes = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 12),
    new T.MeshStandardMaterial({ roughness: .61 }), (trestles.length - 1) * 8)
  pipes.frustumCulled = false
  pipes.userData.own = true
  g.add(pipes)
  const up = new T.Vector3(0, 1, 0), direction = new T.Vector3(), span = new T.Object3D()
  const a = new T.Vector3(), b = new T.Vector3(), mid = new T.Vector3()
  const color = new T.Color(), oxide = new T.Color(0x75391e)
  const lines = [[-.94, .26, 0xebe1c6], [-.24, .16, 0x9ca6ad], [.4, .2, 0xf3b12b], [1, .12, 0xcbddcf]]
  let count
  function section(start, end, r) {
    direction.subVectors(end, start)
    if (direction.lengthSq() < .000001) return
    span.scale.set(r, direction.length() + .04, r)
    span.position.lerpVectors(start, end, .5)
    span.quaternion.setFromUnitVectors(up, direction.normalize())
    span.updateMatrix()
    pipes.setMatrixAt(count, span.matrix)
    pipes.setColorAt(count++, color)
  }
  // laid: how much of the pipes is up yet, 0 to 1
  return (age, laid = 1) => {
    for (const [i, frame] of trestles.entries()) {
      frame.rotation.z = age * Math.sin(i * 24 + .7) * .32
      frame.scale.y = 1 - age * (.48 + .1 * Math.sin(i * 14))
      frame.updateMatrix()
    }
    count = 0
    for (const [z, r, paint] of lines) {
      color.set(paint).lerp(oxide, age * .93)
      for (let i = 1; i < trestles.length; i++) {
        a.set(0, 7 + r, z).applyMatrix4(trestles[i - 1].matrix)
        b.set(0, 7 + r, z).applyMatrix4(trestles[i].matrix)
        mid.lerpVectors(a, b, .5)
        mid.y -= age * (.6 + r)
        if (z > 0 && i === 5) {
          const snap = ease((age - .72) / .04)
          mid.y += (r - mid.y) * snap
          mid.z += 1.4 * snap
          b.lerp(mid, snap)
        }
        section(a, mid, r)
        section(mid, b, r)
      }
    }
    pipes.count = Math.floor(count * laid)
    pipes.instanceMatrix.needsUpdate = pipes.instanceColor.needsUpdate = true
  }
}
