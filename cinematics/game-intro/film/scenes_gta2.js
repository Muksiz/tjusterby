// The deal, the phone call and the prison yard for the opening montage.
// - `jettyDeal`: Sunlit Borgå riverfront jetty handshake in front of Old Porvoo's red storehouses
// - `phoneNeon`: Phone-lit silhouetted figure in a dark room (crossfades to neon double-exposure in optics.js!)
// - `kervoPrison`: Deadpan golden-hour Kervo Fängelse yard stinger after the title card
import { T, PI, node, form, slab, drum, oval, rod, finish, lit, mist, light, shot, type, mix, sin } from '../../trailer/art/workshop.js'
import { birch } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'

// Reusable stylized seated/standing figure matching the game's warm cartoon proportions.
function figure(parent, { shirt = 0x3a526e, pants = 0x262a34, skin = 0xd29c78, hair = 0x3a2a1e, cap = null, vest = false, seated = false } = {}) {
  const g = node(parent)
  const sMat = finish(shirt, .82), pMat = finish(pants, .88), kMat = finish(skin, .65)
  if (seated) {
    // Seated torso + bent knees.
    slab(g, sMat, 0, .74, 0, .34, .54, .22, .05)
    for (const s of [-1, 1]) {
      slab(g, pMat, s * .11, .46, .2, .13, .14, .44, .04)
      slab(g, pMat, s * .11, .22, .38, .12, .42, .13, .04)
    }
  } else {
    slab(g, sMat, 0, 1.18, 0, .38, .58, .24, .06)
    for (const s of [-1, 1]) slab(g, pMat, s * .11, .46, 0, .14, .88, .16, .04)
  }
  if (vest) {
    slab(g, finish(0xff7d1a, .75), 0, seated ? .75 : 1.19, 0, .4, .52, .26, .04)
    for (const y of [-.08, .08]) slab(g, lit(0xe8f2ff, .8), 0, (seated ? .75 : 1.19) + y, 0, .41, .045, .27)
  }
  const head = node(g, 0, seated ? 1.14 : 1.62, 0)
  oval(head, kMat, 0, 0, 0, .13, .155, .135)
  oval(head, finish(hair, .85), 0, .06, -.02, .14, .12, .14)
  if (cap) {
    oval(head, finish(cap, .7), 0, .1, 0, .145, .07, .15)
    slab(head, finish(cap, .7), 0, .08, .11, .14, .025, .11)
  }
  const armL = node(g, -.21, seated ? .94 : 1.4, 0)
  const armR = node(g, .21, seated ? .94 : 1.4, 0)
  slab(armL, sMat, 0, -.21, 0, .1, .44, .1, .03)
  slab(armR, sMat, 0, -.21, 0, .1, .44, .1, .03)
  return { g, head, armL, armR }
}

// Jetty Handshake / Shady Local Deal at Borgå Riverfront
export function jettyDeal(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x6fa8dc)
  scene.fog = new T.FogExp2(0xb8d4e8, .0055)
  key.color.setHex(0xfff0d2)
  key.intensity = 2.5
  key.position.set(24, 34, 22)
  rim.color.setHex(0x9ed8ff)
  rim.intensity = 1.0
  sky.intensity = 1.2

  // Sparkling Borgå å river + Old Porvoo's iconic red wooden riverside storehouses on the opposite bank!
  slab(scene, finish(0x1f5a74, .18, .32), 0, -.12, -16, 220, .2, 160)
  slab(scene, finish(0x4f723c, .92), 0, .5, -44, 220, 1.8, 42)
  for (let i = -4; i <= 4; i++) {
    const x = i * 9.5, h = 5.4 + (i % 2) * 1.4
    slab(scene, finish(0x9c2e26, .82), x, h / 2, -26, 7.8, h, 7.5)
    form(scene, new T.ConeGeometry(6.2, 3.2, 4).rotateY(PI / 4), finish(0x2a2528, .85), x, h + 1.6, -26)
    for (const dx of [-2.0, 2.0]) slab(scene, finish(0xf0ece0, .7), x + dx, h * .55, -22.2, 1.1, 1.4, .12)
  }
  // White Borgå Cathedral grounded on its green hill behind the red storehouses!
  slab(scene, finish(0x446632, .92), -6, 3.2, -40, 26, 5.2, 18)
  slab(scene, finish(0xf2efe6, .8), -6, 9.2, -40, 12, 8.2, 10)
  form(scene, new T.ConeGeometry(9.2, 6.2, 4).rotateY(PI / 4), finish(0x26242a, .8), -6, 16.4, -40)

  // Weathered timber jetty & moored motorboat in foreground.
  const jetty = node(scene, 0, .35, 1.2)
  slab(jetty, finish(0x886c52, .9), 0, 0, 0, 7.6, .22, 3.4)
  for (const x of [-3.4, 0, 3.4]) for (const z of [-1.4, 1.4]) drum(jetty, finish(0x4a3d32, .9), x, -.8, z, .16, 1.6)
  // Docked blue-and-white boat moored alongside the jetty.
  const boat = node(scene, 2.4, .12, -2.5)
  slab(boat, finish(0xf2f4f5, .35), 0, .4, 0, 6.2, .9, 2.2, .22)
  slab(boat, finish(0x1f6aa6, .35), 0, .62, 0, 6.25, .28, 2.24)
  slab(boat, finish(0x203442, .2), -.6, 1.25, 0, 2.2, .9, 1.7)

  // Two local characters shaking hands on the jetty (hi-vis contractor + shady cap buddy with brown briefcase)!
  const left = figure(jetty, { shirt: 0x2c4258, pants: 0x252830, vest: true, cap: 0xf0b822 })
  left.g.position.set(-.52, .12, .15)
  left.g.rotation.y = PI / 2 - .15
  const right = figure(jetty, { shirt: 0x3b2c32, pants: 0x1e2228, cap: 0x8e242a })
  right.g.position.set(.52, .12, .15)
  right.g.rotation.y = -PI / 2 + .15
  // Crisp brown briefcase held by the shady buddy!
  slab(right.g, finish(0x7c4a26, .6), -.26, .76, .08, .09, .34, .46, .02)
  slab(right.g, finish(0xd8b262, .4, .5), -.26, .95, .08, .04, .06, .14)

  return (cam, _id, u, t) => {
    boat.position.y = .12 + .06 * sin(t * 2.2)
    boat.rotation.z = .025 * sin(t * 1.9)
    // Energetic double-pump handshake right in the middle of the frame!
    const pump = .18 * sin(t * 11)
    left.armR.rotation.x = -1.1 + pump
    right.armL.rotation.x = -1.1 - pump
    left.head.rotation.x = .08 * sin(t * 5.5)
    right.head.rotation.x = -.08 * sin(t * 5.5)
    shot(cam, [mix(-1.1, .9, u), mix(1.65, 1.85, u), mix(4.2, 3.6, u)], [0, 1.48, -.4], 40)
  }
}

// Phone-Lit Dark Room (Crossfades Into Neon Silhouette in optics.js!)
export function phoneNeon(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x05070e)
  scene.fog = null
  key.intensity = .08
  rim.color.setHex(0xff52a8)
  rim.intensity = 1.15
  rim.position.set(-4, 2.5, -3)
  sky.intensity = .08

  // Pitch-dark room with one standing silhouetted figure checking a glowing smartphone screen!
  const person = figure(scene, { shirt: 0x161922, pants: 0x11131a, skin: 0xb88668, hair: 0x181518 })
  person.g.position.set(0, 0, 0)
  person.g.rotation.y = -.55
  person.armL.rotation.set(-.95, .28, .22)
  person.armR.rotation.set(-.95, -.28, -.22)
  person.head.rotation.x = .32

  // Glowing smartphone held in front of chest, casting crisp cyan-white light onto chin & eyes!
  const phone = node(person.g, 0, 1.16, .34)
  phone.rotation.x = -.62
  slab(phone, finish(0x161820, .3, .6), 0, 0, 0, .09, .17, .014)
  slab(phone, lit(0x9eeeff, 3.8), 0, 0, -.01, .078, .15, .004)
  const glow = mist(phone, 0x72d8ff, 0, 0, -.08, .55, .55, .55)
  glow.material.blending = T.AdditiveBlending
  const faceLight = light(person.g, 0x88e6ff, 12, 0, 1.32, .38)

  return (cam, _id, u, t) => {
    faceLight.intensity = 10 + 3 * sin(t * 9)
    person.head.rotation.x = .3 + .05 * sin(t * 2.5)
    shot(cam, [mix(.95, .72, u), 1.48, mix(1.55, 1.38, u)], [0, 1.36, 0], 34)
  }
}

// Kervo Fängelse Golden-Hour Stinger
export function kervoPrison(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x884836)
  scene.fog = new T.FogExp2(0xb86a46, .0085)
  key.color.setHex(0xffbc68)
  key.intensity = 2.8
  key.position.set(16, 16, -50)
  rim.color.setHex(0xff8442)
  rim.intensity = 1.9
  sky.intensity = 1.05

  // Blazing golden-orange sunset disc glowing right beside the Kervo Fängelse watchtower!
  const disc = form(scene, new T.SphereGeometry(9, 32, 20), new T.MeshBasicMaterial({ color: 0xffd27a, fog: false }), 16, 11.5, -72)
  const sun = mist(scene, 0xffa652, disc.position.x, 11.5, -66, 78, 52, .78)
  sun.material.fog = false

  // Gravel yard, concrete cellblock wall, guard watchtower & chain-link perimeter fence!
  slab(scene, finish(0x6e6052, .94), 0, -.15, 0, 160, .3, 160)
  slab(scene, finish(0x8c8478, .88), -14, 5.2, -16, 36, 10.4, 12) // Main cellblock
  for (let i = -3; i <= 3; i++) {
    for (const y of [3.2, 6.8]) {
      slab(scene, finish(0x28262b, .6), -14 + i * 4.5, y, -9.94, 1.8, 1.3, .12)
      for (let b = -2; b <= 2; b++) rod(scene, finish(0x1a1c20, .7), .03, [-14 + i * 4.5 + b * .32, y - .65, -9.84], [-14 + i * 4.5 + b * .32, y + .65, -9.84])
    }
  }
  // Tall silhouetted watchtower on the right horizon!
  const wt = node(scene, 14, 0, -24)
  for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.8]) rod(wt, finish(0x2a2426, .8), .18, [x * 1.4, 0, z * 1.4], [x, 12, z])
  slab(wt, finish(0x3a3234, .8), 0, 13.4, 0, 4.6, 2.8, 4.6)
  slab(wt, lit(0xffcc78, 1.8), 0, 13.8, 0, 4.72, 1.1, 4.72)
  form(wt, new T.ConeGeometry(3.8, 1.8, 4).rotateY(PI / 4), finish(0x241e20, .8), 0, 15.6, 0)

  // Chain-link perimeter fence + bold KERVO FÄNGELSE sign!
  for (let x = -28; x <= 28; x += 4) slab(scene, finish(0x464446, .7), x, 2.1, -9, .1, 4.2, .1)
  for (const y of [4.2, 4.55]) rod(scene, finish(0x525052, .7), .03, [-28, y, -9], [28, y, -9])
  type(scene, 'KERVO FÄNGELSE', 8.2, 1.5, -2, 3.6, -8.85, '#fff6dd', '#2b2426')

  // Wooden yard picnic tables & orange-shirted inmates sitting calmly in the golden evening sun!
  const tables = [[-4.5, 1.2], [3.8, .2]]
  for (const [tx, tz] of tables) {
    slab(scene, finish(0x6e523a, .9), tx, .78, tz, 2.6, .09, 1.0)
    for (const s of [-1, 1]) slab(scene, finish(0x6e523a, .9), tx, .44, tz + s * .85, 2.6, .08, .35)
  }
  const inmates = [
    [-5.1, 2.05, PI], [-3.8, 2.05, PI - .2], [-4.4, .35, .15],
    [3.2, 1.05, PI + .1], [4.4, -.65, -.15],
  ].map(([x, z, ry], i) => {
    const f = figure(scene, { shirt: 0xd96b27, pants: 0x3b3532, cap: i === 0 ? 0x26262a : null, seated: true })
    f.g.position.set(x, .05, z)
    f.g.rotation.y = ry
    contact(f.g, 0, .02, 0, .9, .9)
    return f
  })
  for (let i = -5; i <= 5; i++) birch(scene, i * 11, -36 - random() * 8, 9 + random() * 3)

  return (cam, _id, u, t) => {
    inmates.forEach((f, i) => { f.head.rotation.y = .18 * sin(t * 1.4 + i * 1.7) })
    shot(cam, [mix(-8.5, 4.5, u), mix(2.2, 3.6, u), mix(9.2, 10.6, u)], [mix(-2, 1, u), mix(1.9, 3.2, u), -8], 44)
  }
}
