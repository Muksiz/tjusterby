// Bugs the game has had, kept in a museum: each on its own plinth of the world it was in, with the day it was put right on the
// plaque (git log). The wheels that stood across the car go round as they did.
import { T, PI, form, node, lit, shot, slab, drum, finish, light, surfaceMat, rod } from '../../trailer/art/workshop.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { birch, ground } from '../../trailer/art/trees.js'
import { tufts } from '../../trailer/art/kit.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { setupInteriorCinema, asphaltMat } from '../../game-intro/film/setkit.js'
import { person } from '../../../src/assets/people/person.js'
import { SLAB, contact, ease, face, gloss, lettered } from '../art.js'

const STEP = 8.4
export function buggar(scene, ctx) {
  const { key, rim, sky } = ctx
  const room = setupInteriorCinema(scene, ctx, { exposure: 1.16, envIntensity: .55, middle: new T.Vector3(12, 2, 4) })
  scene.background = new T.Color(0xcfd2d0)
  const long = 52, cx = STEP * 1.5
  const white = surfaceMat(0xe4e0d6, 'stucco', 8, .95, .003), plinthMat = finish(0xf2efe8, .6), dark = finish(0x24292c, .5)
  gloss(scene, ctx, long, 24, surfaceMat(0xa57c52, 'oak', 9, .38, .003), { x: cx, z: 3, color: 0x9a9a9a }).material.opacity = .86
  scene.children.at(-1).material.transparent = true
  slab(scene, white, cx, 3.5, -4.6, long, 7, .3); slab(scene, white, cx, 7, 3, long, .2, 20)
  slab(scene, dark, cx, .09, -4.42, long, .18, .06)
  for (let i = -2; i < 7; i++) slab(scene, lit(0xffffff, 1.25), i * 6, 6.87, 1.2, 4.2, .05, 1.4)
  const big = face(scene, lettered(2400, 340, [['BUGGMUSEET', 250, '#8c2f26', SLAB]], { bg: '#e4e0d6' }), -2.4, 4.9, -4.42, 8.4, 1.19); big.receiveShadow = true

  const plinth = (i, title, date, turf) => {
    const g = node(scene, i * STEP, .55, 0)
    drum(g, plinthMat, 0, -.275, 0, 2.75, .55); drum(g, turf, 0, .03, 0, 2.62, .06)
    contact(scene, i * STEP, .012, 0, 6.9, 6.9, .75)
    const stand = node(scene, i * STEP + 3.15, 0, 2.5); stand.rotation.y = -.12
    slab(stand, dark, 0, .48, -.05, .07, .96, .07); slab(stand, dark, 0, .01, -.05, .5, .03, .36)
    const q = node(stand, 0, 1.06, 0); q.rotation.x = -.62
    slab(q, dark, 0, 0, -.02, 1.72, .74, .03)
    face(q, lettered(1000, 420, [[title, 104, '#20262a', SLAB], [`Rättad ${date}`, 76, '#8c2f26']], { bg: '#f6f2e6', pad: .05 }), 0, 0, 0, 1.66, .7)
    const spot = new T.SpotLight(0xfff0d8, 130, 16, .5, .7, 1.6); spot.position.set(i * STEP + 1, 6.6, 4.4); spot.target.position.set(i * STEP, .8, 0)
    scene.add(spot, spot.target)
    return g
  }
  const grass = () => ground(0x5d7d34, 0x86a046, 0xa79a57, 2)

  // 1: the axles ran along the car
  const a = plinth(0, 'Hjul på tvären', '7.12', asphaltMat({ rx: 2, ry: 2 })), table = node(a, 0, .06, 0)
  const car = oldCar(table, 'golf', 0xd69a2b); car.scale.setScalar(.86)
  const hubs = car.children.filter(c => c.isGroup && Math.abs(c.position.y - .32) < .02 && Math.abs(c.position.x) > 1)
  for (const h of hubs) h.visible = false
  const rubber = finish(0x17191c, .85), alloy = finish(0xb9c0c4, .3, .7), wheels = []
  for (const x of [-1.2, 1.2]) for (const s of [-1, 1]) {
    const w = node(car, x, .34, s * .78); drum(w, rubber, 0, 0, 0, .35, .24, 'x'); drum(w, alloy, 0, 0, 0, .21, .25, 'x'); for (const r of [0, 1, 2]) { const k = slab(w, rubber, .127, 0, 0, .012, .36, .05); k.rotation.x = r * PI / 3 }
    wheels.push(w)
  }
  // 2: a sign read from behind, and a tree through it
  const b = plinth(1, 'Spegelvänd skylt', '7.12', grass()), sign = node(b, 0, .06, .5)
  for (const s of [-1, 1]) drum(sign, finish(0x8b9296, .4, .6), s * 1.05, .95, -.05, .045, 1.9)
  slab(sign, finish(0x8b9296, .4, .6), 0, 1.72, -.04, 3.05, 1.2, .05)
  const text = face(sign, lettered(1000, 380, [['Tjusterby', 150, '#fff'], ['Tyysteri', 120, '#fff']], { bg: '#1f3f86', border: '#fff' }), 0, 1.72, 0, 3, 1.14, .05)
  text.material.map.wrapS = T.RepeatWrapping; text.material.map.repeat.x = -1
  birch(b, .7, .46, 5)
  tufts(b, [-1.5, 1.5, -1.5, 1.6], 200, { h: .2, y: .05 })
  // 3: the guest in the sausage table
  const c = plinth(2, 'Gäst i korvbordet', '7.12', grass()), plank = surfaceMat(0xb98a56, 'oak', 1, .8, .006), top = node(c, 0, .06, 0)
  for (const z of [-.42, -.14, .14, .42]) slab(top, plank, 0, .78, z, 3.1, .06, .26, .01)
  for (const s of [-1, 1]) { for (const e of [-1, 1]) rod(top, plank, .05, [s * 1.2, .76, e * .1], [s * 1.2, 0, e * .5]); slab(top, plank, 0, .44, s * .98, 3, .05, .28); for (const e of [-1, 1]) slab(top, plank, e * 1.1, .21, s * .98, .07, .42, .22) }
  const guest = forFilm(person(2, false), { shadows: true }); guest.position.set(.12, .0, 0); guest.scale.setScalar(1.16); top.add(guest)
  for (const [i, x, z, r] of [[1, -1.75, .9, 1.9], [4, 1.85, .7, -2]]) { const p = forFilm(person(i, false), { shadows: true }); p.position.set(x, 0, z); p.rotation.y = r; p.scale.setScalar(1.16); top.add(p) }
  const dish = finish(0xf4f1ea, .35), meat = finish(0x9c4524, .42), bun = finish(0xd9a55b, .8)
  for (const [x, z] of [[-.95, .1], [.95, -.05], [-.5, -.3]]) { drum(top, dish, x, .82, z, .24, .025); for (const d of [-.07, .03, .13]) { const k = form(top, new T.CapsuleGeometry(.036, .26, 6, 12), meat, x + d, .87, z); k.rotation.x = PI / 2; k.rotation.z = d } }
  for (const x of [.55, .72]) { const k = form(top, new T.CapsuleGeometry(.06, .16, 6, 12), bun, x, .86, .33); k.rotation.z = PI / 2 }
  drum(top, finish(0xd13b22, .4), -.15, .93, .38, .04, .22); drum(top, finish(0xe8b326, .4), -.28, .93, .36, .04, .22)
  // 4: signs that stood on nothing
  const d = plinth(3, 'Svävande skylt', '26.12', grass()), float = node(d, 0, 1.5, 0)
  slab(float, finish(0x8b9296, .4, .6), 0, .82, -.03, 2.5, 1.25, .05); face(float, lettered(800, 400, [['Borgå', 170, '#fff'], ['Porvoo', 130, '#fff']], { bg: '#1f3f86', border: '#fff' }), 0, .82, 0, 2.44, 1.2, .05)
  for (const s of [-1, 1]) drum(float, finish(0x8b9296, .4, .6), s * .85, .2, -.06, .045, 1.7)
  for (const s of [-1, 1]) drum(d, finish(0x5b4630, 1), s * .85, .065, -.06, .1, .02)
  tufts(d, [-1.5, 1.5, -1.5, 1.6], 200, { h: .2, y: .05 })
  const shadow = contact(d, 0, .075, -.05, 2.9, .9, .5)

  key.color.set(0xfff4e2); key.position.set(cx - 8, 16, 12); key.target.position.set(cx, 0, 0); key.castShadow = true; key.intensity = 1.1
  key.shadow.mapSize.set(4096, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 9, bottom: -9, near: 1, far: 45 }); key.shadow.camera.updateProjectionMatrix()
  // (the ceiling lets the lamps' light through)
  scene.traverse(o => { if (o.isMesh && o.position.y > 6.5) o.castShadow = false })
  rim.color.set(0xdfeaff); rim.position.set(20, 8, 10); rim.intensity = .3
  sky.color.set(0xffffff); sky.groundColor.set(0xc9b394); sky.intensity = .75
  light(scene, 0xfff0dc, 14, -3, 3, 5)
  room.bakeEnv()
  return (cam, _u, t) => {
    table.rotation.y = -.5 + .32 * t
    for (const w of wheels) w.rotation.x = t * 9
    guest.position.y = .012 * Math.sin(t * 5)
    float.position.y = .75 + .12 * Math.sin(t * 2.1); float.rotation.set(0, .14 * Math.sin(t * .9), .035 * Math.sin(t * 1.6))
    shadow.material.opacity = .5 - .15 * Math.sin(t * 2.1)
    // from one to the next, slower before each
    const s = Math.min(3, Math.max(0, t / 1.95)), i = Math.min(2, Math.floor(s)), x = (i + ease(s - i, .18, 1)) * STEP + .12 * t
    shot(cam, [x + 1.5, 1.95, 8.6], [x + .75, 1.5, 0], 38, 0)
  }
}
