// The Family's money, the two routes through Tycoon and the price of Googol. See trailer2/slam/cut.py.
import { T, PI, node, range, drum, slab, finish, light, lit, mist, shot, instances, bitmap, hoop, walnut } from '../../trailer/art/workshop.js'
import { cup, pencil, folder } from '../../trailer/art/props.js'
import { receipt } from '../../game-intro/film/council.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { ease, face, gloss, hash, lettered, mix, pop } from '../art.js'

function desk(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(0, .8, 0) })
  scene.background = new T.Color(0x231e21)
  ctx.key.position.set(-2, 4, -1)
  ctx.key.color.set(0xffdb9c)
  ctx.rim.position.set(1, 1, 2)
  ctx.rim.color.set(0x89bfff)
  slab(scene, walnut, 0, -.05, 0, 4, .1, 2.8)
  folder(scene, -1.29, 0, -.14, .2, 0x375146, 'BORGÅ STAD')
  pencil(scene, -.59, 0, .42, -.86)
  cup(scene, .74, 0, .46, -.1)
  light(scene, 0xffc575, 1.8, .26, .8, -.46)
  room.bakeEnv()
}

// Start on one note. On each beat a new ring of bundles rises around it.
export function sedlar(scene, ctx) {
  desk(scene, ctx)
  const note = bitmap(1536, 714, receipt)
  const stacks = range(91, i => {
    const x = i % 13 - 6, z = Math.floor(i / 13) - 3
    const pile = node(scene, x * .17, 0, z * .089)
    pile.rotation.y = (hash(i) - .5) * .1
    slab(pile, 0xb9c59e, 0, .5, 0, .154, 1, .072)
    face(pile, note, 0, 1.002, 0, .154, .072).rotation.x = -PI / 2
    for (const dir of [-1, 1]) slab(pile, 0xf2c578, dir * .051, .501, 0, .012, 1.01, .073)
    const delay = Math.abs(x) + Math.abs(z) * .6
    return { pile, delay, height: .03 + hash(i, 1) * .135 }
  })
  return (cam, u) => {
    const pan = ease(u, 0, 1)
    for (const { pile, delay, height } of stacks) {
      const beat = 8 * u - Math.ceil(delay * .76)
      pile.visible = beat >= 0
      pile.scale.y = .001 + height * pop(beat, 0, .76)
    }
    shot(cam, [.5 * pan, .315 + 1.24 * pan, .105 + 1.48 * pan], [0, .02 + .075 * ease(u, 0, .07), 0], 32 + 5 * u, -.09 + .16 * u)
  }
}

// The same console appears twice. The second time the other button goes down.
export function valet(scene, ctx) {
  desk(scene, ctx)
  slab(scene, finish(0x273446, .42, .32), 0, .07, 0, 1.04, .14, .52, .035)
  for (const x of [-.47, .47]) for (const z of [-.21, .21]) drum(scene, 0x758697, x, .14, z, .011, .005)
  const buttons = ['ÖSTBANAN', 'GOOGOL'].map((name, i) => {
    const x = i ? .24 : -.24, color = i ? 0xff4a17 : 0x25d594
    const label = lettered(800, 176, [[name, 142, '#121624', 'Rubik', 800]], { bg: '#e8e2cc' })
    face(scene, label, x, .141, -.155, .39, .086, .24).rotation.x = -PI / 2
    drum(scene, 0x080c10, x, .15, .065, .15, .035)
    hoop(scene, 0x82858b, x, .164, .065, .136, .008, 'y')
    const cap = drum(scene, finish(color, .2, .22, { emissive: color }), x, .184, .065, .119, .061)
    return { cap, lamp: light(scene, color, 0, x, .31, .06) }
  })
  return (cam, u) => {
    buttons.forEach(({ cap, lamp }, i) => {
      const press = ease(8 * u - 4 * i, 1.58, 2) - ease(8 * u - 4 * i, 3.8, 4.25)
      cap.position.y = .19 - press * .042
      cap.material.emissiveIntensity = .1 + press
      lamp.intensity = .18 * press
    })
    const x = .057 * (2 * ease(u, .3, .7) - 1)
    shot(cam, [x, 1.18, .56], [x, .16, 0], 36)
  }
}

export function serverhallen(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx)
  scene.background = new T.Color(0x070b19)
  scene.fog = new T.FogExp2(0x0b1628, .045)
  ctx.key.intensity = .26
  ctx.key.position.set(0, 3, 5)
  ctx.rim.position.set(0, 3, -6)
  ctx.rim.color.set(0x3458af)
  ctx.sky.intensity = .35
  gloss(scene, ctx, 8, 92, finish(0x151b29, .45, .05, { transparent: true, opacity: .63 }), { z: -35 })
  slab(scene, 0x10142b, 0, 3.55, -34, 8, .1, 90)
  const rows = range(22, i => {
    const z = 4 - 3 * i, strip = lit(0x55edff)
    for (const side of [-1, 1]) {
      slab(scene, 0x252b39, side * 2, 1.55, z, 1.1, 3.1, 2.96)
      slab(scene, strip, side * 1.43, 1.55, z + 1.46, .05, 3.1, .05)
      instances(scene, new T.BoxGeometry(.04, .023, .087), strip, 96, (o, k) => {
        o.position.set(side * 1.44, .24 + (k % 16) * .163, z + Math.floor(k / 16) * .47 - 1.21)
        return new T.Color().setScalar(.1 + hash(k, i) ** 2)
      })
    }
    slab(scene, strip, 0, 3.42, z + 1.46, 2.9, .06, .08)
    return strip
  })
  room.bakeEnv()
  const red = light(scene, 0xff3011, 0, 0, 1, -28)
  const iris = node(scene, 0, 1.6, -32)
  for (const r of [.49, .63, .67]) hoop(iris, lit(0xff5d19, 3), 0, 0, 0, r, .016)
  const glow = mist(iris, 0xff4510, 0, 0, .1, 3, 3, .65)
  glow.material.blending = T.AdditiveBlending
  return (cam, u) => {
    const beat = u * 8, z = mix(5, -30, u)
    rows.forEach((strip, i) => {
      strip.color.setHex(beat >= 4 + (11 - i) * .25 ? 0xff3411 : 0x55edff)
      strip.color.multiplyScalar(1 + 2 * Math.exp(-6 * (beat % 1)))
    })
    red.intensity = 18 * ease(beat, 4, 6)
    shot(cam, [0, 1.6, z], [0, 1.6, -32], 65, PI * ease(u, .12, .92))
  }
}
