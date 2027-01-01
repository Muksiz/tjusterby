// Everything one can drive, in a dark hall: the lamps come on over one after the other as the camera goes by, the 745 last.
import { T, PI, node, lit, mist, shot, slab, finish, light } from '../../trailer/art/workshop.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { setupInteriorCinema, concreteMat, corrugatedMat } from '../../game-intro/film/setkit.js'
import { s1000rrBike } from '../../../src/assets/vehicles/s1000rr.js'
import { avantCar } from '../../../src/assets/vehicles/avant.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { playerCar } from '../../../src/assets/vehicles/m5.js'
import { nasteBike, nasteTruck, nasteVan } from '../../../src/assets/vehicles/nasterides.js'
import { contact, ease, gameCar, gloss, mix } from '../art.js'

const game = make => p => {
  const u = gameCar(p, make).userData
  return u.damageMeshes?.[4] ? u.damageMeshes[4].material = lit(0xe9f4ff, 0) : null
}
// [the vehicle, how long it is, how much room it takes beside the last one, how far back it stands]
const ROW = [
  [game(nasteBike), 1.8, 0, 0], [game(s1000rrBike), 2.1, 3, 0], [game(avantCar), 4.5, 3.9, 0], [game(supraCar), 4.4, 4.2, 0],
  [game(playerCar), 4.9, 4.3, 0], [game(nasteVan), 5.3, 4.6, 0], [p => { oldCar(p, 'volvo', 0x7c2a27); return null }, 4.8, 5, .6], [game(nasteTruck), 7, 6.4, -1.5],
]
export function garaget(scene, ctx) {
  const { key, rim, sky } = ctx
  const room = setupInteriorCinema(scene, ctx, { exposure: 1.08, envIntensity: .5, middle: new T.Vector3(16, 3, 4) })
  scene.background = new T.Color(0x06080b)
  scene.fog = new T.FogExp2(0x080b10, .016)
  const total = ROW.reduce((s, r) => s + r[2], 0), long = total + 40, cx = total / 2
  gloss(scene, ctx, long, 60, finish(0x15181c, .32, .1, { transparent: true, opacity: .84 }), { x: cx, z: 2 })
  const wall = concreteMat({ color: 0x59616b, rx: 14, ry: 2, seed: 9 }), rib = finish(0x20262d, .6, .5)
  slab(scene, wall, cx, 4, -9.5, long, 8, .3)
  slab(scene, corrugatedMat({ color: 0x2b323a, rx: 20, ry: 4 }), cx, 8.1, 7, long, .2, 36)
  for (let x = -12; x < total + 14; x += 4.6) { slab(scene, rib, x, 4, -9.2, .3, 8, .35); slab(scene, rib, x, 7.7, 7, .25, .5, 34) }
  slab(scene, lit(0x1f6f63, .9), cx, 1.25, -9.33, long, .12, .03)
  let x = 0
  const bays = ROW.map(([make, size, gap, back]) => {
    x += gap
    const p = node(scene, x, 0, back)
    p.rotation.y = -PI / 2 + .36
    const lamps = make(p)
    contact(p, 0, .012, 0, size * 1.32, Math.min(size * .8, 3.1), .9)
    const tubeMat = lit(0xfff1dc, 1), tubes = [-.75, .75].map(dx => slab(scene, tubeMat, x + dx, 6.6, 1, .16, .08, 4.2))
    const glow = mist(scene, 0xffe2b8, x, 6.5, 1.5, 5, 2.2, .5); glow.material.blending = T.AdditiveBlending
    const spot = new T.SpotLight(0xffe9cf, 0, 26, .78, .9, 1.7)
    spot.position.set(x + .4, 6.9, 3.6); spot.target.position.set(x, .2, -.2)
    scene.add(spot, spot.target)
    return { x, lamps, tubeMat, tubes, glow, spot }
  })
  key.intensity = 0; key.castShadow = false
  rim.color.set(0x5f8fd0); rim.position.set(-10, 6, -12); rim.intensity = .25
  sky.color.set(0x8fa6c4); sky.groundColor.set(0x20242a); sky.intensity = .45
  const follow = light(scene, 0xbcd4ff, 16, 0, 1.6, 7)
  // (the reflections as the hall is when everything is on)
  for (const b of bays) b.spot.intensity = 700
  room.bakeEnv()
  const beat = .56
  return (cam, _u, t) => {
    bays.forEach((b, i) => {
      const s = t - .35 - i * beat
      // a tube that strikes: a blink, and then on
      const on = s < 0 ? 0 : s < .05 ? .8 : s < .11 ? .1 : Math.min(1, .55 + s * 2.4)
      b.tubeMat.color.setHex(0xfff1dc).multiplyScalar(.02 + 2.1 * on)
      b.glow.material.opacity = .42 * on
      b.spot.intensity = 640 * on
      b.lamps?.color.setHex(0xe9f4ff).multiplyScalar(s > .45 ? 2.6 : .12)
    })
    scene.environmentIntensity = .16 + .55 * Math.min(1, t / 5)
    // past them one by one, then back until all of them are in the picture
    const k = ease(t, -.5, 5.6), all = ease(t, 4.7, 7.4), at = mix(-1.4, total - 9, k)
    follow.position.x = at + 1; follow.intensity = 16 * (1 - all)
    shot(cam, [mix(at - .6, cx - 2, all), mix(1.05, 2.5, all), mix(6.6, 21, all)], [mix(at + 1.9, cx, all), mix(.8, 2.5, all), -.4], mix(40, 50, all))
  }
}
