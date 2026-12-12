// Wrist to fingertips is +X, back of hand +Y. The thumb has a separate pivot for the phone tap.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const nail = new T.MeshStandardMaterial({ color: 0xe9b59c, roughness: 0.48 })

export function buildHand(skin, side, pose = 'grip') {
  const hand = new T.Group()
  hand.name = 'hand'
  hand.scale.z = side
  function piece(p, g, x, y, z, m = skin) {
    const mesh = new T.Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    p.add(mesh)
    return mesh
  }
  const pad = (p, x, y, z, w, h, d, m) => {
    const mesh = piece(p, new T.SphereGeometry(1, 16, 12), x, y, z, m)
    mesh.scale.set(w, h, d)
    return mesh
  }
  piece(hand, new RoundedBoxGeometry(0.079, 0.029, 0.074, 4, 0.014), 0, 0, 0)
  pad(hand, -0.006, -0.008, 0.021, 0.036, 0.014, 0.021)
  // Three tapered phalanges. Radii overlap at the pivots, with a flatter pad and nail on the last.
  function digit(root, length, r, angles) {
    let parent = root
    for (let i = 0; i < angles.length; i++) {
      const joint = new T.Group()
      parent.add(joint)
      joint.rotation.z = -angles[i]
      const l = length * (angles.length === 2 ? [0.55, 0.45] : [0.46, 0.31, 0.23])[i]
      const end = r * (i === 0 ? 0.91 : 0.84)
      pad(joint, 0, 0, 0, r, r * 1.04, r)
      piece(joint, new T.CylinderGeometry(end, r, l, 14).rotateZ(-Math.PI / 2), l / 2, 0, 0)
      parent = new T.Group()
      joint.add(parent)
      parent.position.x = l
      r = end
    }
    pad(parent, 0, 0, 0, r * 0.94, r * 0.96, r)
    piece(parent, new RoundedBoxGeometry(0.012, 0.002, r * 1.5, 3, 0.001), -0.003, r * 0.9, 0, nail).name = 'nail'
  }
  for (let i = 0; i < 4; i++) {
    const base = new T.Group()
    hand.add(base)
    base.position.set([0.03, 0.036, 0.038, 0.035][i], 0.002, (i - 1.5) * 0.0185)
    base.rotation.y = (1.5 - i) * (pose === 'relaxed' ? 0.074 : 0.016)
    const bend =
      pose === 'gesture'
        ? i === 2
          ? [-0.06, 0.04, 0.05]
          : [0.83, 1.66, 1.03]
        : pose === 'relaxed'
          ? [0.27 - i * 0.04, 0.38 - i * 0.05, 0.18]
          : [0.43, 1.07, 0.69]
    digit(base, [0.052, 0.07, 0.079, 0.069][i], [0.008, 0.009, 0.0096, 0.009][i], bend)
  }
  const thumb = new T.Group()
  hand.add(thumb)
  thumb.position.set(-0.014, -0.006, 0.032)
  const base = new T.Group()
  thumb.add(base)
  base.rotation.y = -0.48
  base.rotation.x = pose === 'relaxed' ? 0.24 : 1.18
  digit(base, 0.061, 0.012, pose === 'relaxed' ? [0.21, 0.38] : [0.86, 0.94])
  return { hand, thumb }
}
