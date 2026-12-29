// Five character, banter & finale scenes inspired by gtavi.webm:
// - `bensaPorch`: Quiet rural Finnish porch at dusk with warm bulb, refinery worker & Bensa on the gravel
// - `jettyDeal`: Sunlit Borgå riverfront jetty handshake in front of Old Porvoo's red storehouses
// - `couchBanter`: Dimly lit 1980s Finnish living room banter with glowing CRT TV showing Säkerhetsfilmen
// - `phoneNeon`: Phone-lit silhouetted figure in a dark room (crossfades to neon double-exposure in optics.js!)
// - `kervoPrison`: Deadpan golden-hour Kervo Fängelse yard stinger after the title card
import { T, PI, node, form, slab, drum, oval, rod, finish, lit, mist, motes, instances, light, shot, type, mix, sin } from '../../trailer/art/workshop.js'
import { createBensa } from '../../bensas-day/bensa.js'
import { batch } from '../../arkivet-lib/model.js'
import { spruceGeometry, conifer, birch } from '../../trailer/art/trees.js'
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

// ---------- 1. Rural Dusk Porch with Bensa ----------
export function bensaPorch(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x161420)
  scene.fog = new T.FogExp2(0x1e1924, .028)
  key.color.setHex(0xffc07a)
  key.intensity = .55
  rim.color.setHex(0x6e8ec4)
  rim.intensity = .55
  sky.intensity = .25

  // Gravel yard & weathered Finnish red-timber cottage porch with steps and single warm bulb!
  slab(scene, finish(0x4a423a, .96), 0, -.05, 0, 60, .1, 60)
  const porch = node(scene, -2.4, 0, -2.6)
  slab(porch, finish(0x7a2822, .88), 0, 2.2, -1.6, 8.2, 4.4, 3.2) // Red timber wall
  slab(porch, finish(0xded6c6, .85), .8, 2.0, .04, 1.35, 1.45, .12) // Window frame
  slab(porch, lit(0xffcf88, 1.2), .8, 2.0, .06, 1.15, 1.22, .08) // Warm lit kitchen pane
  slab(porch, finish(0x524034, .92), 0, .42, .8, 5.4, .14, 1.8) // Wooden porch deck
  slab(porch, finish(0x3a2d24, .94), 0, .2, .76, 5.2, .36, 1.66) // Foundation skirt under deck
  slab(porch, finish(0x4a392e, .92), 0, .16, 1.85, 2.4, .32, .65) // Solid bottom step
  slab(porch, finish(0x3a2e28, .9), 0, 3.25, .8, 5.8, .18, 2.2) // Porch roof overhang
  for (const x of [-2.4, 2.4]) slab(porch, finish(0xded6c6, .85), x, 1.85, 1.6, .14, 2.8, .14)
  // Warm bare porch bulb casting golden pool over the steps & yard!
  oval(porch, lit(0xffe29c, 4.5), 0, 3.04, 1.4, .09, .12, .09)
  const bulbGlow = mist(porch, 0xffc668, 0, 3.0, 1.4, 2.6, 2.6, .65)
  bulbGlow.material.blending = T.AdditiveBlending
  light(porch, 0xffbe68, 28, 0, 2.85, 1.6)
  // Stacked old tyres & red toolbox by the porch rail (rural Finnish yard clutter!).
  for (let i = 0; i < 3; i++) form(porch, new T.TorusGeometry(.32, .11, 10, 24).rotateX(PI / 2), finish(0x1b1c20, .88), -2.2, .12 + i * .22, 2.2)
  slab(porch, finish(0xb82b24, .5), 1.6, .68, 1.1, .52, .26, .28)

  // Refinery worker seated quietly on the wooden porch steps leaning elbows on knees!
  const worker = figure(porch, { shirt: 0x3b4d62, pants: 0x262c36, cap: 0x243448, seated: true })
  worker.g.position.set(.15, .14, 1.72)
  worker.g.rotation.y = .45
  worker.armL.rotation.x = -.65
  worker.armR.rotation.x = -.65

  // Real Bensa (`createBensa()` from Bensas dag!) sitting calmly on the gravel staring up at the worker!
  const cat = createBensa()
  cat.root.position.set(1.25, .01, .65)
  cat.root.rotation.y = -2.25
  cat.root.scale.setScalar(1.35)
  scene.add(cat.root)
  batch(scene)

  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 42, o => {
    o.position.set(random() * 52 - 26, -.2, -9 - random() * 20)
    o.scale.setScalar(6 + random() * 9)
  })
  const moths = motes(porch, 0xffe49c, .025, 36, (i, t) => [
    .45 * sin(t * 2.5 + i * 1.7), 2.8 + .28 * sin(t * 3.1 + i), 1.4 + .45 * sin(t * 2.1 + i * 2.3),
  ])

  return (cam, _id, u, t) => {
    moths(t)
    cat.pose({ mode: 'loaf', leftEye: .75, rightEye: .75, headYaw: .14 * sin(t * 1.5), breath: t })
    worker.head.rotation.x = .24 + .06 * sin(t * 1.2)
    shot(cam, [mix(3.6, 2.6, u), mix(1.22, 1.45, u), mix(4.1, 3.2, u)], [-.6, .82, -.4], 42)
  }
}

// ---------- 2. Jetty Handshake / Shady Local Deal at Borgå Riverfront ----------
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

// ---------- 3. 1980s Finnish Living Room Couch Banter ----------
export function couchBanter(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x161214)
  scene.fog = null
  key.color.setHex(0xffbe76)
  key.intensity = 1.2
  key.position.set(3, 3.5, 2)
  rim.color.setHex(0x64baff)
  rim.intensity = .95
  sky.intensity = .4

  // Dim 1980s Finnish living room: warm patterned back wall, brown corduroy couch, low table, lamp & glowing CRT TV!
  slab(scene, finish(0x523b2c, .85), 0, -.05, 0, 8, .1, 6)
  slab(scene, finish(0x5a4c3e, .9), 0, 2.0, -2.2, 8, 4.2, .2)
  // Framed Nordic sunset landscape painting behind the sofa.
  slab(scene, finish(0x3a281c, .7), 0, 2.05, -2.06, 1.65, 1.05, .06)
  slab(scene, finish(0x4b7454, .8), 0, 2.05, -2.02, 1.48, .88, .04)
  slab(scene, finish(0xda8a54, .8), 0, 2.24, -1.99, 1.48, .44, .02)
  slab(scene, finish(0x284534, .85), 0, 1.84, -1.98, 1.48, .32, .02)
  // Cozy wooden end table supporting the warm amber table lamp!
  slab(scene, finish(0x483020, .75), -1.9, .46, -1.4, .68, .06, .62)
  for (const dx of [-.26, .26]) for (const dz of [-.24, .24]) slab(scene, finish(0x3a2416, .8), -1.9 + dx, .22, -1.4 + dz, .06, .44, .06)
  const lampShade = form(scene, new T.CylinderGeometry(.18, .28, .36, 20), lit(0xffb862, 1.6), -1.9, 1.15, -1.4)
  void lampShade
  drum(scene, finish(0x362418, .7), -1.9, .74, -1.4, .06, .54)
  light(scene, 0xffad58, 16, -1.75, 1.25, -1.1)

  // Brown 80s sofa.
  const sofa = node(scene, 0, 0, -1.35)
  slab(sofa, finish(0x6b442c, .92), 0, .36, 0, 2.75, .44, .95, .08)
  slab(sofa, finish(0x5e3b25, .92), 0, .78, -.36, 2.75, .62, .24, .08)
  for (const s of [-1, 1]) slab(sofa, finish(0x5e3b25, .92), s * 1.28, .58, 0, .24, .48, .96, .06)

  // Two buddies on the sofa: left buddy exasperated waving both arms, right buddy deadpan shrugging with soda cup!
  const left = figure(scene, { shirt: 0xa4342e, pants: 0x2a3448, cap: 0x222630, seated: true })
  left.g.position.set(-.58, .12, -1.32)
  left.g.rotation.y = .35
  const right = figure(scene, { shirt: 0xd8c8a2, pants: 0x222834, hair: 0x5c3e26, seated: true })
  right.g.position.set(.62, .12, -1.32)
  right.g.rotation.y = -.35

  // Low coffee table with red soda cups, remote & pulla plate, plus glowing cyan CRT TV in foreground edge!
  slab(scene, finish(0x4c301c, .65), 0, .42, .12, 1.65, .06, .75)
  for (const x of [-.35, .42]) drum(scene, finish(0xd8362a, .6), x, .54, .12, .055, .17)
  // Off-screen CRT TV blue-cyan flicker lighting their faces from the front!
  const tvLight = light(scene, 0x74c6ff, 14, .1, 1.0, 2.2)

  return (cam, _id, u, t) => {
    tvLight.intensity = 10 + 7 * Math.abs(sin(t * 13))
    // Left guy gestures wildly in exasperation; right guy slowly shrugs and shakes his head.
    left.armL.rotation.set(-1.35 + .45 * sin(t * 12), 0, -.35)
    left.armR.rotation.set(-1.35 - .45 * sin(t * 12), 0, .35)
    left.head.rotation.y = .22 * sin(t * 8)
    right.armL.rotation.set(-.55, 0, -.25 - .12 * sin(t * 4))
    right.armR.rotation.set(-.55, 0, .25 + .12 * sin(t * 4))
    right.head.rotation.z = .12 * sin(t * 3.5)
    shot(cam, [mix(-.35, .45, u), 1.24, mix(2.35, 1.95, u)], [0, 1.02, -1.3], 40)
  }
}

// ---------- 4. Phone-Lit Dark Room (Crossfades Into Neon Silhouette in optics.js!) ----------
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

// ---------- 5. Kervo Fängelse Golden-Hour Stinger ----------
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
