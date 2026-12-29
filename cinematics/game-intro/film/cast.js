// The trailer's driver, the mission cat and the prize ceremony, lit by reel.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, shot } from '../../trailer/art/workshop.js'
import { ceremony } from '../../under-the-refinery/career.js'
import { createBensa } from '../../bensas-day/bensa.js'
import { buildBasket, buildConsole } from '../../bensas-day/sets.js'

export function winner(scene) {
  const award = ceremony(() => scene)
  batch(scene)
  return (cam, id, u) => award({
    name: 'award', p: u, t: 53.8 + 2.6 * u,
    view: (_hall, eye, target, fov) => shot(cam, eye, [0, target[1] - .44 * u, 0], fov - 21 * u),
  })
}

// Use the close-up rig and the two sets from Bensas dag.
export function bensa(scene) {
  const cat = createBensa()
  const stage = () => {
    const group = new T.Group()
    scene.add(group)
    return group
  }
  const basket = buildBasket(stage), desk = buildConsole(stage)
  scene.add(cat.root)
  batch(scene)
  return (cam, id, u, t) => {
    basket.g.visible = id === 'bensa'
    desk.g.visible = !basket.g.visible
    if (basket.g.visible) {
      cat.root.position.set(0, .12, .02)
      cat.root.rotation.y = -.42
      const left = T.MathUtils.smoothstep(u, .09, .32), right = T.MathUtils.smoothstep(u, .39, .62)
      cat.pose({ mode: 'oneEye', amount: left, leftEye: left, rightEye: right, headYaw: .18 * left, breath: t })
      shot(cam, [1.04 - .13 * u, .93 - .32 * u, 1.17 - .37 * u], [-.16, .32, .12], 41)
    } else {
      const pulse = 1 + Math.sin(t * 11)
      desk.beaconMat.emissiveIntensity = 2 * pulse
      desk.alarmLight.intensity = pulse
      desk.op.g.position.set(-.32, 0, .92)
      cat.root.position.set(.04, .85, .02)
      cat.root.rotation.y = -.35
      cat.pose({ mode: 'loaf', leftEye: .42, rightEye: .42, headYaw: .3 * Math.sin(t), breath: t })
      shot(cam, [1.25 - .3 * u, 1.19, 1.3], [.12, 1.04, -.14], 44)
    }
  }
}
