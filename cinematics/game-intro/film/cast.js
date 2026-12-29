// Reused scenes from other in-game cinematics: Bensas dag, Under raffinaderiet,
// and Så funkar ett raffinaderi, lit and posed for reel.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, shot, mix } from '../../trailer/art/workshop.js'
import { mould } from '../../trailer2/art/many.js'
import { robeMesh } from '../../under-the-refinery/cult.js'
import { ceremony } from '../../under-the-refinery/career.js'
import { buildAbyss, greatDrop } from '../../under-the-refinery/abyss.js'
import { createBensa } from '../../bensas-day/bensa.js'
import { buildBasket, buildConsole } from '../../bensas-day/sets.js'
import { table, TOWER, ways } from '../../how-a-refinery-works/table.js'
import { drop, speedOf } from '../../how-a-refinery-works/drop.js'
import { floors, ink } from '../../how-a-refinery-works/plan.js'

// Fit the same anonymous robes as the council to the hall's seated poses.
// The aisle camera turns each hood independently of its shoulders.
export function congregation(p, count) {
  // Cool spill from the back of the hall gives the dark hoods a rim as they turn.
  const spill = new T.DirectionalLight(0xb9cafa, 1.8)
  spill.position.set(-2, 4, 5)
  p.add(spill)
  const robe = robeMesh({ empty: true })
  const hood = robe.userData.hood
  hood.removeFromParent()
  const cast = (part, neck) => mould(g => {
    part.rotation.y = Math.PI
    part.scale.setScalar(.81)
    part.position.set(0, neck, 0)
    g.add(part)
  })(p, count, () => {})
  return { bodies: cast(robe, 0), heads: cast(hood, -.04) }
}

export function winner(scene) {
  const award = ceremony(() => scene)
  batch(scene)
  return (cam, _id, u) => award({
    name: 'award', p: u, t: 53.8 + 2.6 * u,
    view: (_hall, eye, target, fov) => shot(cam, eye, [0, target[1] - .44 * u, 0], fov - 21 * u),
  })
}

// The cosmic subterranean abyss with the floating upside-down 1966 refinery from Under raffinaderiet.
export function abyss(scene, { key, rim, sky }) {
  scene.background = new T.Color(0x1b1438)
  scene.fog = new T.FogExp2(0x1b1438, .0021)
  key.color.setHex(0xffd7b0)
  key.intensity = 1.1
  key.position.set(24, 14, -36)
  rim.color.setHex(0x88b4ff)
  rim.intensity = 1.3
  sky.intensity = .88
  const hollow = new T.Group()
  scene.add(hollow)
  const world = buildAbyss(hollow, 720)
  const eye = greatDrop(hollow)
  batch(hollow)
  return (cam, _id, u, t) => {
    world.update({ t, breath: 1 })
    eye(false, 0, 0, t)
    const from = [mix(26, -3.8, u), mix(12, 18, u), mix(17, 29, u)]
    const to = [mix(1, -4, u), mix(16, 22, u), mix(53, 48, u)]
    shot(cam, from, to, 49)
  }
}

// The miniature museum model of Sköldvik refinery from Så funkar ett raffinaderi.
export function museum(scene, { key, rim, sky }) {
  scene.background = new T.Color(0xeedfbf)
  scene.fog = null
  key.color.setHex(0xfff1d6)
  key.intensity = 2.1
  key.position.set(16, 36, 42)
  rim.color.setHex(0xd4e8ff)
  rim.intensity = .9
  sky.intensity = 1.15
  const model = new T.Group()
  scene.add(model)
  const crudeAt = s => ways.hot.getPointAt(Math.min(1, Math.max(0, (s - 18) / 6))).toArray()
  const lights = Array.from({ length: 5 }, () => () => [33, 5, .6])
  const move = table(model, crudeAt, lights)
  const hero = drop(model, ink.crude, { gloss: .1 })
  const five = floors.map((f, i) => drop(model, ink[f.id], { brows: !i, gloss: i ? .2 : .12 }))
  return (cam, _id, u) => {
    const s = 31.5 + u * 6.5
    move(s)
    hero.pose(s, { p: crudeAt(21 + u * 2), v: speedOf(crudeAt, 21 + u * 2), r: 0 })
    floors.forEach((f, i) => {
      const y = f.y + .72 + .06 * Math.sin(s * 4 + i)
      five[i].pose(s, {
        p: [TOWER.x - 1.75, y, 1.35],
        v: [0, 0, 0],
        r: i ? .62 : .86,
        look: [Math.sin(s * 2 + i) * .5, .1],
      })
    })
    shot(cam, [mix(12, 23, u), mix(8.5, 16, u), mix(26, 38, u)], [mix(16, 19, u), mix(9, 13.5, u), 0], 36)
  }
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
