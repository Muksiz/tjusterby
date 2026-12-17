// The right glove and the fob share a pivot at contact. Local +X points
// along the fingers, +Y out of the back of the hand and -Z towards the thumb.
import { T, V, E, PI, node, finish, form, slab, oval, tube, turn, hoop } from './workshop.js'
import { carKeys } from './introProps.js'

function winterGlove(parent) {
  const leather = finish(0x423e39, 0.54)
  const welt = finish(0x463d34, 0.71)
  const seam = finish(0x665848, 0.92)
  const hand = node(parent)
  slab(hand, leather, 0, 0, 0, 0.098, 0.044, 0.093, 0.021)
  oval(hand, leather, -0.011, -0.009, -0.021, 0.043, 0.019, 0.029)
  oval(hand, leather, -0.045, 0, 0, 0.04, 0.029, 0.041)
  for (const z of [-0.023, 0, 0.023]) {
    tube(hand, welt, 0.0016, [-0.043, 0.023, z * 0.74], [0, 0.022, z], [0.032, 0.021, z])
    tube(hand, seam, 0.00055, [-0.042, 0.024, z * 0.74], [0, 0.0235, z], [0.032, 0.022, z])
  }

  function digit(base, lengths, radius) {
    let joint = base
    return lengths.map((length, i) => {
      const pivot = node(joint)
      const r = radius * (1 - 0.08 * i)
      oval(pivot, leather, 0, 0, 0, r * 1.12, r, r)
      form(pivot, new T.CylinderGeometry(r * 0.95, r, length, 14).rotateZ(-PI / 2), leather, length / 2, 0, 0)
      joint = node(pivot, length, 0, 0)
      if (i === lengths.length - 1) oval(joint, leather, 0, 0, 0, r, r, r)
      return pivot
    })
  }
  const fingers = [0.072, 0.079, 0.073, 0.058].map((length, i) => {
    const base = node(hand, [0.038, 0.041, 0.037, 0.032][i], 0.004, (i - 1.5) * 0.022)
    const joints = digit(base, [0.45 * length, 0.31 * length, 0.24 * length], i === 3 ? 0.011 : 0.0124)
    return { base, joints }
  })
  const thenar = node(hand, -0.02, -0.011, -0.034)
  const thumb = digit(thenar, [0.035, 0.029], 0.015)
  function curl(grasp, lift) {
    for (let i = 0; i < fingers.length; i++) {
      const { base, joints } = fingers[i]
      const k = E(grasp, 0.05 * i, 0.83 + 0.05 * i)
      base.rotation.y = (1.5 - i) * (0.13 - 0.106 * k)
      joints[0].rotation.z = -0.12 - 0.04 * i - 0.26 * k
      joints[1].rotation.z = -0.18 - 0.83 * k - 0.59 * lift
      joints[2].rotation.z = -0.14 - 0.52 * k - 0.72 * lift
    }
    thenar.rotation.y = 0.96 - 0.65 * grasp
    thenar.rotation.x = -0.36 - 0.89 * grasp
    thumb[0].rotation.z = -0.36 - 0.22 * grasp
    thumb[1].rotation.z = -0.3 - 0.56 * grasp - 0.19 * lift
  }
  return { hand, curl }
}

function jacket(parent) {
  const cloth = finish(0x47535d, 0.92)
  const knit = finish(0x202935, 0.98)
  const thread = finish(0x687480, 0.91)
  const sleeve = node(parent)
  // The cuff overlaps the glove inside the sleeve, even at full extension.
  turn(sleeve, knit, 0, 0, 0, [[0.033, -0.019], [0.044, -0.01], [0.047, 0.068], [0.041, 0.077]])
  for (let i = 0; i < 7; i++) hoop(sleeve, knit, 0, 0.008 * i, 0, 0.044 + 0.0005 * i, 0.002, 'y')
  turn(sleeve, cloth, 0, 0, 0, [
    [0.045, 0.038], [0.059, 0.043], [0.061, 0.051], [0.062, 0.092], [0.069, 0.1],
    [0.075, 0.13], [0.072, 0.14], [0.082, 0.165], [0.077, 0.22], [0.085, 0.26],
    [0.081, 0.28], [0.09, 0.32], [0.095, 0.47], [0.096, 1.25],
  ])
  for (const y of [0.052, 0.087]) hoop(sleeve, thread, 0, y, 0, 0.061, 0.0013, 'y')
  return sleeve
}

export function buildPickup(parent, x, y, z) {
  const pose = node(parent)
  const { hand, curl } = winterGlove(pose)
  const sleeve = jacket(parent)
  const keys = carKeys(parent)
  const ground = V(x, y, z)
  const rest = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.38)
  const wrist = V()
  const arm = V()
  const up = V(0, 1, 0)
  const yaw = 2.16
  hand.rotation.y = yaw
  hand.position.set(0.018, 0.058, 0.026)

  return (cam, time, t) => {
    const reach = E(time, 15.58, 17.25)
    const close = E(time, 17.05, 17.54)
    const lift = E(time, 17.54, 18.33)
    const lower = E(time, 18.49, 19.47)
    const held = time >= 17.54
    const blink = 0.5 + 0.5 * Math.sin(t * 5.2)
    keys.ledMat.emissiveIntensity = 1.8 + 2.6 * blink
    keys.glintMat.opacity = (0.15 + 0.31 * blink) * (1 - close)
    keys.key.rotation.x = lift * (-0.62 + 0.39 * Math.sin((time - 17.68) * 11))
    keys.root.visible = time < 19.47
    pose.visible = sleeve.visible = time > 15.58 && time < 19.47
    if (!pose.visible) {
      keys.root.position.copy(ground)
      keys.root.quaternion.copy(rest)
      return
    }

    pose.position.copy(ground)
    if (!held) {
      pose.position.x += 0.57 * (1 - reach)
      pose.position.y += (cam.position.y - y - 0.47) * (1 - reach) + 0.062 * Math.sin(PI * reach)
      pose.position.z += 0.63 * (1 - reach)
    } else {
      pose.position.x += -0.037 * lift + 0.42 * lower
      pose.position.y += (cam.position.y - 0.43 - y) * lift - 0.38 * lower
      pose.position.z += 0.34 * lift + 0.36 * lower
    }
    pose.rotation.set(0, yaw, 0)
    pose.rotateZ(-0.19 * (1 - reach) + 0.27 * lift)
    pose.rotateX(0.21 * (1 - reach) + 1.16 * lift - 0.54 * lower)
    pose.rotateY(-yaw)
    curl(close, lift)
    keys.root.position.copy(held ? pose.position : ground)
    keys.root.quaternion.copy(rest)
    if (held) keys.root.quaternion.premultiply(pose.quaternion)

    // Start the sleeve on the wrist. Its other end stays below the lens
    // while the hand rotates independently to show the keys.
    wrist.set(-0.055, 0, 0).applyQuaternion(hand.quaternion).add(hand.position)
    sleeve.position.copy(wrist).applyQuaternion(pose.quaternion).add(pose.position)
    arm.set(0.59, -0.62, 0.12).add(cam.position).sub(sleeve.position)
    sleeve.quaternion.setFromUnitVectors(up, arm.normalize())
  }
}
