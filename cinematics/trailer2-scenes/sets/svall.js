// The little fishing boat catches Eagle S's wake: off it on beat two and down again about beat five.
import { T, PI, tau, node, shot, sin, cos, form, slab, drum, finish, instances, lit } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { ripples } from '../../trailer/art/weather.js'
import { eagle } from '../../trailer/art/port.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { playerBoat } from '../../../src/assets/vehicles/outboard.js'
import { clamp, ease, gameCar, hash, mix, puffs } from '../art.js'

// Eagle S's wake: one big swell lying aslant the boat's course, gentle where the boat comes up it and steep behind, with
// foam breaking along its crest. It is along the line x = -z / 2.
const CREST = .85
const across = (x, z) => (x + z / 2) * .894
// smooth chance over the plane: no two stretches of the crest look the same
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j)
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b)
}
const height = (x, z, t) => {
  const d = across(x, z), along = z * .894 - x * .447
  const roll = .68 + .5 * noise(along * .45 + t * .5, 3) + .16 * noise(along * 1.4 - t, 7)
  const size = (1 - .35 * ease(z, 1.5, 5)) * (1 - ease(Math.abs(along), 24, 44))
  const main = Math.exp(-((d / (d < 0 ? 2.2 : 1.1)) ** 2))
  const next = .34 * Math.exp(-(((d - 5.2) / 1.2) ** 2)) + .18 * Math.exp(-(((d - 9.4) / 1.4) ** 2))
  const chop = (noise(x * 1.3 + t, z * 1.3) - .5) * .17 + (noise(x * 3.6, z * 3.6 - t * 2) - .5) * .06
  return size * roll * CREST * (main + next) + chop * ease(main + next, .02, .4)
}
function swell(scene) {
  const geo = new T.PlaneGeometry(26, 62, 190, 420).rotateX(-PI / 2), p = geo.attributes.position
  // the sheet leans as the crest does
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - p.getZ(i) / 2)
  const col = new T.BufferAttribute(new Float32Array(p.count * 4), 4)
  geo.setAttribute('color', col)
  const o = form(scene, geo, finish(0xffffff, .3, .1, { vertexColors: true, transparent: true }))
  o.castShadow = false
  o.frustumCulled = false
  const deep = new T.Color(0x23454f), green = new T.Color(0x356a70), foam = new T.Color(0xdcebee), c = new T.Color()
  return t => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z, t), d = across(x, z)
      p.setY(i, y - .01)
      // torn foam on the crest, thinning into lace down the faces
      const torn = noise(d * 3.4 - t * 2.2, z * 2.6) * .65 + noise(d * 9, z * 8 + t) * .35
      const white = ease(torn + ease(y, CREST * .45, CREST * 1.05) * .5, .72, .98) * ease(y, .12, .45)
      c.copy(deep).lerp(green, ease(y, .1, CREST)).lerp(foam, white)
      // (where it lies flat it is not there: the sea itself shows)
      col.setXYZW(i, c.r, c.g, c.b, ease(y, .03, .3) * ease(13 - Math.abs(x + z / 2), 0, 3))
    }
    p.needsUpdate = col.needsUpdate = true
    geo.computeVertexNormals()
  }
}

// The jump, in seconds from leaving the water: up the face of the wave under the motor's push, off it just short of the
// top, a fall as anything falls, stern first into the sea, and a few dips before it runs on.
const SPEED = 10, LIP = -.8, UP = 2.8
const ride = (x, t) => height(x, 0, t) * .55 + height(x - 1.2, 0, t) * .22 + height(x + 1.2, 0, t) * .23
const LAUNCH = height(LIP, 0, 0) * .92
const AIR = (UP + Math.sqrt(UP * UP + 19.6 * LAUNCH)) / 9.8
const NOSE = s => .23 + .3 * s - .58 * s * s
function motion(dt, t) {
  const x = LIP + SPEED * dt
  if (dt < 0) {
    const near = ease(dt, -.25, 0)
    return { x, y: mix(ride(x, t), LAUNCH, near), pitch: mix(Math.atan2(height(x + 1.4, 0, t) - height(x - 1.4, 0, t), 2.8), NOSE(0), near), air: false }
  }
  if (dt < AIR) return { x, y: LAUNCH + dt * (UP - 4.9 * dt), pitch: NOSE(dt), air: true }
  const s = dt - AIR, die = Math.exp(-4.5 * s)
  return { x, y: ride(x, t) * (1 - die) - .22 * die * sin(s * 11), pitch: NOSE(AIR) * die * cos(s * 10) - .08 * die * sin(s * 10), air: false }
}

// Islands with their spruces, spar buoys and gulls.
function skerries(scene) {
  const rock = finish(0x6d6a66, .95, 0, { flatShading: true }), fir = spruceGeometry(3)
  const islands = [[-75, -70, 17], [-30, -105, 24], [42, -100, 20], [85, -45, 15], [-95, 5, 14], [-60, 55, 18], [20, 85, 22]]
  for (const [i, [x, z, r]] of islands.entries()) {
    const o = form(scene, new T.IcosahedronGeometry(1, 2), rock, x, -.5, z)
    o.scale.set(r, r * .16, r * .6)
    instances(scene, fir, conifer, 46, (tree, k) => {
      const a = hash(k, i) * tau, q = Math.sqrt(hash(k, i + 9)) * .75
      tree.position.set(x + cos(a) * q * r, r * .08, z + sin(a) * q * r * .6)
      tree.scale.setScalar(2 + hash(k, i + 3) * 3.5)
    }).castShadow = false
  }
  const buoys = [[10, -8, 0xd8361c], [24, 5, 0x1e8b4c], [-14, -14, 0x1e8b4c]].map(([x, z, color]) => {
    const g = node(scene, x, 0, z)
    drum(g, color, 0, .7, 0, .09, 2)
    drum(g, 0xf2f2ec, 0, 1.45, 0, .1, .22)
    slab(g, lit(0xfff2b0, 3), 0, 1.78, 0, .1, .1, .1)
    return g
  })
  const white = finish(0xf4f6f8, .7), birds = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const g = node(scene)
    const body = form(g, new T.SphereGeometry(.13, 10, 6), white)
    body.scale.set(2, .8, .8)
    const wings = [-1, 1].map(side => {
      const w = node(g)
      slab(w, white, 0, 0, side * .33, .17, .02, .62)
      slab(w, 0x22262b, 0, 0, side * .7, .11, .02, .14)
      return w
    })
    return { g, wings, i }
  })
  return t => {
    buoys.forEach((b, i) => { b.rotation.set(.13 * sin(t * 2 + i), 0, .16 * sin(t * 2.7 + i * 2)) })
    for (const { g, wings, i } of birds) {
      g.position.set(-9 + i * 3.1 + t * 2.5, 2.6 + hash(i) * 3.4 + .2 * sin(t * 3 + i), -7 - hash(i, 2) * 9)
      wings.forEach((w, k) => { w.rotation.x = (k ? -1 : 1) * .55 * sin(t * 11 + i * 2) })
    }
  }
}

// What a fisherman has aboard, and a life jacket on the fisherman. In the boat's own coordinates (bow +x).
function tackle(boat) {
  const { driver } = boat.userData
  const jacket = finish(0xff6a13, .7), strap = finish(0x15171b, .6), shine = lit(0xe8f4ff, .8)
  const who = node(driver.children[0] ?? driver)
  for (const [x, w] of [[.11, .1], [-.13, .09]]) {
    const pad = slab(who, jacket, x, 1.02, 0, w, .38, .34, .035)
    pad.rotation.z = -.06
    slab(who, shine, x * 1.5, 1.1, 0, .012, .03, .3)
  }
  for (const y of [.9, 1.02]) slab(who, strap, .17, y, 0, .012, .03, .35)
  const wood = finish(0x9a6b3c, .8)
  for (const [x, z] of [[.15, .22], [.6, -.18]]) {
    slab(boat, finish(0x2468a8, .6), x, .37, z, .42, .2, .3, .02)
    for (let i = 0; i < 5; i++) {
      const fish = form(boat, new T.SphereGeometry(.055, 10, 6), finish(0xb9c9d4, .25, .7), x - .13 + i * .065, .48, z + (hash(i, x * 10) - .5) * .16)
      fish.scale.set(1.9, .55, .6); fish.rotation.y = hash(i, 3) * 3
    }
  }
  for (const s of [-1, 1]) {
    const rod = drum(boat, 0x22262c, -.75, .95, s * .42, .012, 1.5)
    rod.rotation.z = .75
    drum(boat, 0xd8b23c, -1.15, .6, s * .42, .045, .03, 'z')
    slab(boat, wood, .35, .45, s * .4, 1.5, .025, .035)
    slab(boat, wood, 1.18, .45, s * .4, .28, .012, .11)
    for (const x of [-.35, .75]) form(boat, new T.TorusGeometry(.1, .038, 10, 20), finish(0xf2f2ee, .6), x, .36, s * .58)
  }
  form(boat, new T.SphereGeometry(.15, 14, 10), finish(0xe8421c, .5), 1.05, .46, 0)
  for (let i = 0; i < 4; i++) form(boat, new T.TorusGeometry(.13 - i * .014, .016, 8, 24).rotateX(PI / 2), finish(0xd8c79a, .9), 1.35, .36 + i * .028, 0)
  const pole = drum(boat, 0xd5dbe0, -1.72, .9, 0, .012, .9)
  pole.rotation.z = .18
  const flag = slab(boat, 0xf4f4f4, -1.98, 1.26, 0, .34, .2, .008)
  slab(flag, 0x1a4ea3, 0, 0, 0, .35, .05, .01)
  slab(flag, 0x1a4ea3, .07, 0, 0, .055, .21, .01)
  return t => { flag.rotation.y = .35 * sin(t * 17) }
}

export function svall(scene, ctx) {
  const sun = setupCinema(scene, ctx, { sunAlt: 11, sunDir: [.4, .26, -.8], skyIntensity: 1.6, fogDensity: .006, shadowSpan: 47 })
  const tick = []
  ripples({ sky: { uniforms: { uSun: { value: sun.sun } } }, tick }, scene, new T.PlaneGeometry(460, 460), 0, 0, 0)
  eagle(node(scene, -4, 0, -38))
  const wave = swell(scene), life = skerries(scene)
  const boat = gameCar(scene, playerBoat)
  boat.userData.driver.visible = true
  const gear = tackle(boat)
  // thrown off both bows while the hull is in the water, and in two sheets where it comes down
  const spray = puffs(scene, 2600, 0xe7fbff, (i, t) => {
    const landing = i % 2 === 0, side = i % 4 < 2 ? 1 : -1
    const born = landing ? AIR + hash(i) * .14 : hash(i) * 3 - 1.3
    const age = t - born, life = landing ? .9 : .6
    if (age < 0 || age > life || (!landing && born > -.04 && born < AIR)) return null
    const from = motion(born, 0), out = (landing ? 1.4 + 3.8 * hash(i, 1) : .6 + 1.6 * hash(i, 1))
    const y = from.y + age * (hash(i, 2) * (landing ? 4.6 : 2) - 4.9 * age)
    if (y < 0) return null
    return [from.x + (landing ? hash(i, 3) * 3 - 1.8 + age * SPEED * .45 : hash(i, 3) * .8 + age * SPEED * .25), y, side * (.6 + age * out),
      .04 + hash(i, 4) ** 3 * (landing ? .5 : .3), (landing ? .85 : .6) * (1 - age / life)]
  })
  // the white road the propeller leaves, broken where the boat was in the air
  const trail = puffs(scene, 900, 0xe2f6f8, (i, t) => {
    const born = t - hash(i) * 1.6
    if (born > -.04 && born < AIR) return null
    const age = t - born, x = LIP + SPEED * born - 1.9, z = (hash(i, 1) - .5) * (.5 + age * 2.4)
    return [x, height(x, z, t) + .06, z, .18 + age * .5 + hash(i, 2) * .2, .55 * (1 - age / 1.6)]
  })
  const surf = puffs(scene, 2400, 0xf4ffff, (i, t) => {
    const along = hash(i) * 40 - 26, age = (t * (.8 + hash(i, 1) * .5) + hash(i, 2)) % 1
    const z = along * .894, x = -z / 2, top = height(x, z, t)
    const y = top + age * (.9 + hash(i, 3) * .9) * (top / CREST) - 1.5 * age * age
    return y > 0 ? [x + age * .8 + (hash(i, 4) - .5) * .4, y, z + (hash(i, 5) - .5) * .4, .03 + hash(i, 6) ** 3 * .22, .55 * (1 - age) * clamp(top / CREST)] : null
  })
  const foam = puffs(scene, 720, 0xd7fcfc, (i, t) => {
    const x = hash(i) * 2 - 1, z = hash(i, 1) * 22 - 14
    return [x - z * .5, .04 + .28 * hash(i, 3) + .1 * sin(t * 9 + z), z, .38 + .47 * hash(i, 2), .43]
  })
  return (cam, u, t) => {
    const b = u * 8 - 2, dt = .3 * b
    const { x, y, pitch, air } = motion(dt, t)
    const turn = ease(b, -.5, 5)
    boat.position.set(x, y + (air ? 0 : .025 * sin(t * 19)), 0)
    boat.rotation.z = pitch
    // (it heels a little while nothing holds it level)
    boat.rotation.x = .06 * sin(t * 2.3) + (air ? .09 * sin(PI * dt / AIR) : 0)
    for (const move of tick) move(t)
    wave(t); surf(t); life(t); gear(t)
    foam(dt); spray(dt); trail(dt)
    // (the camera keeps to its own height, so the jump shows against it)
    shot(cam, [x + 5.2 - turn * 6.9, 1.75 - turn * .3 + y * .25, 5.6 + 2 * turn], [x, .75 + y * .55, 0], 38, .06 * sin(3 * dt))
    sun.update(cam, t)
  }
}
