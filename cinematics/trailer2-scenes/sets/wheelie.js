// The BMW S1000RR on the E18 in the last of the sun: it comes up on one wheel ahead of two cars, and holds it.
import { PI, node, shot, lit } from '../../trailer/art/workshop.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { buildMotorway } from '../../game-intro/film/projects.js'
import { s1000rrBike } from '../../../src/assets/vehicles/s1000rr.js'
import { contact, ease, gameCar, mix, puffs, hash } from '../art.js'

const at = t => -84 + 27 * t + 1.5 * t * t

function motorway(scene, ctx) {
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 4.2, sunDir: [.62, .2, -.76], clouds: .46, crisp: .3, fogColor: 0xd9a884, fogDensity: .0036, exposure: 1.2, envIntensity: .7, envGround: 0x625438,
    shadowSpan: 26, far: 750, keyColor: 0xffc890, keyIntensity: 4, skyIntensity: 1.5, skyGround: 0x64543a, rimColor: 0xff9f5c, rimIntensity: .7,
  })
  buildMotorway(scene, ctx.random)
  const rider = node(scene), u = gameCar(rider, s1000rrBike).userData
  u.sits(true)
  u.damageMeshes[3].material = lit(0xf2f8ff, 2.6)
  const shade = contact(scene, 0, .016, 0, 2.5, 1, .8)
  return { cinema, rider, u, shade }
}

// The six beats before the wide shot. Follow the tyre through the shadow of the overpass.
export function bakhjul(scene, ctx) {
  const { cinema, rider, u, shade } = motorway(scene, ctx)
  let last = 0
  return (cam, progress, t) => {
    const x = at(t - 2.15)
    rider.position.set(x, .01, 1.3)
    u.roll(x - last, 0)
    last = x
    shade.position.set(x, .016, 1.3)
    ctx.key.target.position.set(x, 0, 0)
    ctx.key.position.copy(ctx.key.target.position).addScaledVector(cinema.sun, 120)
    const k = ease(progress, -.08, 1.08)
    shot(cam, [x - 1.95 + 1.45 * k, .13 + .15 * k + .005 * Math.sin(37 * t), 2.48 + .22 * k],
      [x - .47, .43 - .06 * k, 1.3], 40 - 6 * k, -.08 + .1 * k)
    cinema.update(cam, t)
  }
}

export function wheelie(scene, ctx) {
  const { cinema, rider, u, shade } = motorway(scene, ctx)
  const cars = [['volvo', 0x2f5168, 1.85], ['golf', 0xa3382a, 1.85], ['lada', 0xc9b892, -17.35], ['yank', 0x2e5b4e, -21.05]].map(([kind, color, z], i) => {
    const c = oldCar(scene, kind, color, false)
    c.position.z = z; c.rotation.y = i > 1 ? PI : 0
    contact(c, 0, .018, 0, 5.4, 2.6)
    return c
  })
  // a wisp off the back tyre as the front comes up
  const smoke = puffs(scene, 130, 0xe8d5c2, (i, t) => {
    const born = .75 + i / 130 * .85, age = t - born
    if (age < 0 || age > 1.1) return null
    return [at(born) - .8 + age * 5 * (1 - age * .3), .1 + age * (.5 + .5 * hash(i)), lane(born) + (hash(i, 1) - .5) * (.2 + age * 1.2), .35 + age * 1.5, .22 * (1 - age / 1.1)]
  })
  const lane = t => mix(1.3, -1.85, ease(t, -.2, 1.5))
  let rolled = [0, 0]
  return (cam, _u, t) => {
    cinema.update(cam, t)
    const x = at(t), z = lane(t), up = .66 * ease(t, .8, 1.9) + .045 * Math.sin(t * 5.2) * ease(t, 1.6, 2.2), lean = (lane(t + .05) - lane(t - .05)) * .9 + .03 * Math.sin(t * 3)
    rider.position.set(x, .01, z)
    rider.rotation.y = -.02 * Math.sin(t * 2)
    u.tilt({ lean, tip: 0, up })
    // (the front wheel slows down once it is off the ground)
    const front = x - Math.max(0, t - 1.1) ** 2 * 3.4
    u.roll(front - rolled[0], -lean * .2, 0, x - rolled[1]); rolled = [front, x]
    shade.position.set(x - mix(0, .5, up), .016, z); shade.scale.x = mix(1, .6, up); shade.material.opacity = mix(.8, .66, up)
    smoke(t)
    cars.forEach((c, i) => { const d = i > 1 ? 70 - i * 9 - 27 * t : -101 - i * 17 + 23 * t; c.position.x = d; c.userData.roll?.(15 * t) })
    ctx.key.target.position.set(x, 0, 0)
    ctx.key.position.copy(ctx.key.target.position).addScaledVector(cinema.sun, 120)
    // low in front of it on the right, falling back beside it until it stands against the sun
    const k = ease(t, .4, 4.6), shake = .012 * Math.sin(t * 23) + .008 * Math.sin(t * 37)
    shot(cam, [x + mix(6.4, -1.2, k), .5 + shake + .15 * k, z + mix(2.5, 5.6, k)], [x + mix(.2, .15, k), mix(.72, 1.02, ease(t, .8, 2)) + shake * .5, z], mix(34, 30, k), -.03 + .05 * k)
  }
}
