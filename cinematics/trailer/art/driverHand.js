// The driver's palm faces -Y, with the steering rim running across it along Z.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildHand } from '../../intro/gfx/hand.js'

export const GRIP = new T.Vector3(0.029, -0.032, 0)

export function driverHand(skin, side, pose = 'grip') {
  if (pose === 'relaxed') return buildHand(skin, -side, pose)
  const hand = new T.Group()
  hand.name = 'hand'
  hand.scale.z = -side
  const parts = []
  // Coordinates in millimetres. Blend the cuff into the heel of the palm.
  const pad = (x, y, z, a, b = a, c = a) => parts.push(new T.SphereGeometry(1, 16, 10).scale(a, b, c).translate(x, y, z))
  pad(-19, 0, 0, 32, 19, 32)
  parts.push(new RoundedBoxGeometry(68, 32, 81, 4, 15).translate(3, 0, 0))
  pad(-2, -11, 21, 28, 16, 20)

  // Taper from the knuckle to the fingertip, rounding each joint.
  function finger(...joints) {
    let last, radius
    for (const [x, y, z, r] of joints) {
      const centre = new T.Vector3(x, y, z)
      if (last) {
        const axis = centre.clone().sub(last)
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
        const mid = last.lerp(centre, 0.5)
        parts.push(new T.CylinderGeometry(r, radius, axis.length(), 16, 1, true).applyQuaternion(q).translate(mid.x, mid.y, mid.z))
      }
      pad(x, y, z, r)
      last = centre
      radius = r
    }
  }
  const fist = pose === 'gesture'
  for (const [z, x, r] of [[-30, 27, 9], [-11, 34, 10], [10, 36, 11], [31, 33, 10]]) {
    if (fist && z === 10) {
      finger([x, 5, z, r], [75, 6, 8, 10], [100, 3, 6, 8.6], [118, 0, 4, 8])
    } else if (fist) {
      finger([x, 4, z, r], [x + 13, -26, z, r], [x - 10, -33, z, r - 1], [x - 25, -19, z, r - 2])
    } else {
      finger([x, 0, z, r], [54, -19, z, r], [52, -47, z, r - 1], [z === -30 ? 41 : 31, -57, z, r - 2])
    }
  }
  if (fist) finger([-7, -12, 28, 15], [5, -31, 39, 13], [17, -45, 24, 12], [22, -46, 3, 10])
  else finger([-9, -11, 23, 15], [0, -31, 37, 13], [8, -49, 37, 12], [23, -58, 31, 10])

  const geometry = mergeGeometries(parts.map((part) => part.index ? part.toNonIndexed() : part))
  geometry.scale(0.001, 0.001, 0.001)
  hand.add(new T.Mesh(geometry, skin))
  return { hand, thumb: new T.Group() }
}
