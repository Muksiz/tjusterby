// The BMW S1000RR on the E18 in the last of the sun: it comes up on one wheel ahead of two cars, and holds it.
import { T, PI, node, shot, lit, finish, slab, drum, instances } from '../../trailer/art/workshop.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { buildMotorway } from '../../game-intro/film/projects.js'
import { contact, ease, mix, hash } from '../art.js'
import { dressedBike } from '../rider.js'
import { resurface } from '../road.js'

const FAR = -19.2
const at = t => -84 + 27 * t + 1.5 * t * t

// The road at sunset, without anyone on it. follow(x): the sun's shadows fall round x.
export function e18(scene, ctx) {
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 4.2, sunDir: [.62, .2, -.76], clouds: .46, crisp: .3, fogColor: 0xd9a884, fogDensity: .0036, exposure: 1.2, envIntensity: .7, envGround: 0x625438,
    shadowSpan: 26, far: 750, keyColor: 0xffc890, keyIntensity: 4, skyIntensity: 1.5, skyGround: 0x64543a, rimColor: 0xff9f5c, rimIntensity: .7,
  })
  const verge = buildMotorway(scene, ctx.random)
  roadside(scene)
  // (the far carriageway lies where projects.js has it: OPP_Z)
  resurface(verge, scene, [0, FAR])
  // (in whole texels of the shadow map, or the shadows' edges crawl as it moves along)
  const right = new T.Vector3(0, 1, 0).cross(cinema.sun).normalize(), up = new T.Vector3().crossVectors(cinema.sun, right)
  const texel = 52 / ctx.key.shadow.mapSize.x
  return {
    update: cinema.update,
    follow(x) {
      const to = ctx.key.target.position.set(x, 0, 0)
      for (const axis of [right, up]) { const d = to.dot(axis); to.addScaledVector(axis, Math.round(d / texel) * texel - d) }
      ctx.key.position.copy(ctx.key.target.position).addScaledVector(cinema.sun, 120)
    },
  }
}

function motorway(scene, ctx) {
  const road = e18(scene, ctx)
  const rider = node(scene), u = dressedBike(rider).userData
  u.sits(true)
  u.damageMeshes[3].material = lit(0xf2f8ff, 2.6)
  const shade = contact(scene, 0, .016, 0, 2.5, 1, .8)
  return { road, rider, u, shade }
}

// What stands and lies along the road: marker posts with reflectors, lamps, grit and tufts.
function roadside(scene) {
  const post = finish(0xe8ecef, .6), dark = finish(0x2b2f36, .6, .4)
  const row = (geo, mat, n, at) => { instances(scene, geo, mat, n, at).castShadow = false }
  for (const z of [4.3, -4.6]) {
    row(new T.BoxGeometry(.11, 1, .11), post, 40, (o, i) => o.position.set(-130 + i * 7, .5, z))
    row(new T.BoxGeometry(.13, .14, .13), lit(0xffa640, 2.5), 40, (o, i) => o.position.set(-130 + i * 7, .86, z))
  }
  // grit and stones on the shoulder, dry tufts beyond the rail
  row(new T.DodecahedronGeometry(1), finish(0x8a7f70, .9), 900, (o, i) => {
    o.position.set(-110 + hash(i) * 200, .02, 2.9 + hash(i, 1) * 1.4); o.scale.setScalar(.008 + hash(i, 2) ** 3 * .045)
  })
  row(new T.ConeGeometry(.04, .5, 4).translate(0, .25, 0), finish(0x9a8238, .9), 2400, (o, i) => {
    o.position.set(-110 + hash(i, 3) * 200, 0, 7 + hash(i, 4) * 2.6)
    o.rotation.set((hash(i, 5) - .5) * .7, 0, (hash(i, 6) - .5) * .7); o.scale.setScalar(.5 + hash(i, 7))
  })
  for (let x = -104; x < 60; x += 26) {
    drum(scene, dark, x, 4.5, -6.2, .09, 9)
    slab(scene, dark, x, 9, -5.4, .14, .12, 1.7)
    slab(scene, lit(0xffd9a0, 4), x, 8.9, -4.65, .45, .1, .35)
  }
}

// The six beats before the wide shot. Follow the tyre through the shadow of the overpass.
export function bakhjul(scene, ctx) {
  const { road, rider, u, shade } = motorway(scene, ctx)
  let last = 0
  return (cam, progress, t) => {
    const x = at(t - 2.15)
    rider.position.set(x, .01, 1.3)
    u.roll(x - last, 0)
    last = x
    shade.position.set(x, .016, 1.3)
    road.follow(x)
    const k = ease(progress, -.08, 1.08)
    shot(cam, [x - 1.95 + 1.45 * k, .13 + .15 * k + .005 * Math.sin(37 * t), 2.48 + .22 * k],
      [x - .47, .43 - .06 * k, 1.3], 40 - 6 * k, -.08 + .1 * k)
    road.update(cam, t)
  }
}

export function wheelie(scene, ctx) {
  const { road, rider, u, shade } = motorway(scene, ctx)
  const cars = [['volvo', 0x2f5168, 1.85], ['golf', 0xa3382a, 1.85], ['lada', 0xc9b892, -17.35], ['yank', 0x2e5b4e, -21.05]].map(([kind, color, z], i) => {
    const c = oldCar(scene, kind, color, false)
    c.position.z = z; c.rotation.y = i > 1 ? PI : 0
    contact(c, 0, .018, 0, 5.4, 2.6)
    return c
  })
  const lane = t => mix(1.3, -1.85, ease(t, -.2, 1.5))
  let rolled = [0, 0]
  return (cam, _u, t) => {
    road.update(cam, t)
    const x = at(t), z = lane(t), up = .66 * ease(t, .8, 1.9) + .045 * Math.sin(t * 5.2) * ease(t, 1.6, 2.2), lean = (lane(t + .05) - lane(t - .05)) * .9 + .03 * Math.sin(t * 3)
    rider.position.set(x, .01, z)
    rider.rotation.y = -.02 * Math.sin(t * 2)
    u.tilt({ lean, tip: 0, up })
    // (the front wheel slows down once it is off the ground)
    const front = x - Math.max(0, t - 1.1) ** 2 * 3.4
    u.roll(front - rolled[0], -lean * .2, 0, x - rolled[1]); rolled = [front, x]
    shade.position.set(x - mix(0, .5, up), .016, z); shade.scale.x = mix(1, .6, up); shade.material.opacity = mix(.8, .66, up)
    cars.forEach((c, i) => { const d = i > 1 ? 70 - i * 9 - 27 * t : -101 - i * 17 + 23 * t; c.position.x = d; c.userData.roll?.(15 * t) })
    road.follow(x)
    // low in front of it on the right, falling back beside it until it stands against the sun
    const k = ease(t, .4, 4.6), shake = .012 * Math.sin(t * 23) + .008 * Math.sin(t * 37)
    shot(cam, [x + mix(6.4, -1.2, k), .5 + shake + .15 * k, z + mix(2.5, 5.6, k)], [x + mix(.2, .15, k), mix(.72, 1.02, ease(t, .8, 2)) + shake * .5, z], mix(34, 30, k), -.03 + .05 * k)
  }
}
