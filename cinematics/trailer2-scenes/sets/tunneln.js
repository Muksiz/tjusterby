// Four inserts for the chase in trailer2/slam. Cars travel along +X, past a speed display facing back up the tunnel.
import { T, PI, node, drum, slab, finish, light, lit, mist, shot, instances } from '../../trailer/art/workshop.js'
import { setupInteriorCinema, concreteMat } from '../../game-intro/film/setkit.js'
import { s1000rrBike } from '../../../src/assets/vehicles/s1000rr.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { playerCar } from '../../../src/assets/vehicles/m5.js'
import { contact, ease, face, gameCar, gloss, lettered } from '../art.js'

function tunnel(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { exposure: 1.24, envIntensity: 1.1 })
  scene.background = new T.Color(0x102038)
  scene.fog = new T.FogExp2(0x152037, .017)
  ctx.key.position.set(6, 12, 4)
  ctx.rim.position.set(-5, 4, -2)
  ctx.key.color.set(0xa6c8ff)
  ctx.rim.color.set(0xff9f59)
  ctx.sky.intensity = .55
  const concrete = concreteMat({ rx: 42, ry: 1, color: 0x505568 })
  slab(scene, 0x171723, 0, 6, 0, 340, .3, 14)
  const strip = lit(0xffe6c6, 4)
  for (const side of [-1, 1]) {
    slab(scene, concrete, 0, 3, 6 * side, 340, 6, .3)
    slab(scene, lit(0x1c98ac), 0, 1.7, 5.84 * side, 340, .22, .02)
    slab(scene, 0xe9e9cf, 0, 0, 4.1 * side, 340, .01, .1)
    instances(scene, new T.BoxGeometry(3.2, .08, .27), strip, 42, (o, i) => o.position.set(i * 8 - 164, 5.72, side * 3.8))
    instances(scene, new T.BoxGeometry(.2, 5.7, .2), 0x343448, 42, (o, i) => o.position.set(i * 8 - 164, 2.85, side * 5.76))
  }
  instances(scene, new T.BoxGeometry(3, .01, .12), 0xe9e9cf, 42, (o, i) => o.position.set(i * 8 - 164, 0, 0))
  gloss(scene, ctx, 340, 14, finish(0x171b26, .4, .18, { transparent: true, opacity: .63 }))
  room.bakeEnv()
}

export function signalen(scene, ctx) {
  tunnel(scene, ctx)
  const post = node(scene, 0, 2, 4.8)
  post.rotation.y = -PI / 2
  drum(post, 0x585868, 0, -.8, -.2, .09, 2.4)
  slab(post, 0x131320, 0, 0, 0, .54, 1.48, .3, .06)
  const bulbs = [0xff250d, 0xffae0a, 0x1aff93].map((c, i) => {
    const y = .46 * (1 - i)
    drum(post, 0x050509, 0, y, .18, .213, .1, 'z')
    const lens = drum(post, lit(c), 0, y, .25, .182, .02, 'z')
    const halo = mist(post, c, 0, y, .37, 1.6, 1.6, .5)
    halo.material.blending = T.AdditiveBlending
    return { lens, halo, c }
  })
  return (cam, u) => {
    const beat = 4 * u
    bulbs.forEach(({ lens, halo, c }, i) => {
      const on = i === 0 ? beat < 3 : i === 1 ? beat >= 2 && beat < 3 : beat >= 3
      lens.material.color.setHex(c).multiplyScalar(on ? 3 : .045)
      halo.material.opacity = on ? .85 : 0
    })
    shot(cam, [-3.6 + u, 1 + .6 * u, 3.6], [0, 2, 4.6], 34, -.12 + .12 * u)
  }
}

function race(scene, ctx) {
  tunnel(scene, ctx)
  const cars = [supraCar, playerCar].map((make, i) => {
    const car = gameCar(scene, make)
    car.position.z = i ? -1.86 : 1.86
    car.userData.damageMeshes[4].material = lit(0xf0faff, 3)
    contact(car, 0, .018, 0, 6.4, 3)
    return car
  })
  const lamp = light(scene, 0xffebcd, 100, 0, 5, 0)
  return u => {
    const x = 128 * u - 64, gain = ease(u, .1, .95)
    cars.forEach((car, i) => {
      car.position.x = x + (i ? 1 : -1) * (5 * gain - 2.5)
      const { wheels, wheelRadius } = car.userData
      for (const wheel of wheels) wheel.userData.spin.rotation.z = -car.position.x / wheelRadius
    })
    lamp.position.x = x + 3
    lamp.intensity = 140 + 70 * Math.cos(PI * 16 * u)
    return { x, gain }
  }
}

export function duellen(scene, ctx) {
  const drive = race(scene, ctx)
  return (cam, u) => {
    const { x, gain } = drive(u)
    shot(cam, [x + 11 - 1.5 * u, .48 + .85 * gain, 4.5 - 8 * u], [x, .72, 0], 32, -.05 + .1 * u)
  }
}

export function farten(scene, ctx) {
  tunnel(scene, ctx)
  const board = node(scene, 0, 2.25, 4.79)
  board.rotation.y = -PI / 2
  drum(board, 0x8e9488, 0, -1.1, -.15, .075, 2.3)
  slab(board, 0x0d111b, 0, 0, 0, 1.8, 1.8, .18, .09)
  face(board, lettered(800, 200, [['DIN FART', 148, '#162030']], { bg: '#ffc135' }), 0, .55, .1, 1.67, .42, .65)
  const readings = ['128', '167', '240', 'OJ!'].map((value, i) => face(board,
    lettered(768, 384, [[value, 288, i === 3 ? '#ff4411' : '#ffb314']], { bg: '#060810' }), 0, -.18, .11, 1.64, .82, 1.8))
  return (cam, u) => {
    const reading = Math.min(3, Math.floor(u * 4))
    readings.forEach((r, i) => r.visible = i === reading)
    shot(cam, [-6 + 2.2 * u, 1.7, 3.3 + .8 * u], [0, 2.25, 4.7], 34)
  }
}

// Two beats to close the gap. The camera swings out of the way as the bike clears the cars.
export function omkorning(scene, ctx) {
  const drive = race(scene, ctx)
  const bike = gameCar(scene, s1000rrBike), rider = bike.userData
  rider.sits(true)
  rider.damageMeshes[3].material = lit(0xf2f8ff, 3)
  const shade = contact(scene, 0, .016, 0, 2.5, 1, .8)
  const beam = light(scene, 0x9ceaff, 14, 0, 1.5, 0)
  let last = 0
  return (cam, u) => {
    const { x } = drive(u)
    const b = u * 8 - 2, pull = ease(b, .6, 5.2), up = .84 * ease(b, 0, 1.9) - .14 * ease(b, 2, 4)
    const at = x + b * 3.4
    bike.position.x = at
    rider.tilt({ lean: .04 * Math.sin(b), tip: 0, up })
    rider.roll(at - last, 0, 0, at - last)
    last = at
    shade.position.x = at - up * .45
    beam.position.set(at + 1.6, 1.5, .3)
    shot(cam, [at + 5.2 - 6.4 * pull - Math.min(0, b) * 3, .39 + .27 * pull, .5 + 4.12 * pull],
      [at + .15, .81 + .36 * up, 0], 38 - 5 * pull + 4 * Math.sin(pull * PI), -.115 * Math.sin(pull * PI))
  }
}
