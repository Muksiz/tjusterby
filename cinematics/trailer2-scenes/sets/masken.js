// The gravel pit after closing. Eight beats of tremors, twelve of pursuit and eight over the lip of the pit.
// The van travels towards +Z. Beat zero here is the return of the bass in trailer2/slam.
import { T, PI, tau, sin, cos, node, range, drum, form, shot, instances, finish, hoop, lit, mist, slab } from '../../trailer/art/workshop.js'
import { mill } from '../../game-intro/film/quarry.js'
import { setupCinema, gravelMat } from '../../game-intro/film/setkit.js'
import { nasteVan } from '../../../src/assets/vehicles/nasterides.js'
import { damageCar, resetCarDamage } from '../../../src/assets/vehicles/playercar.js'
import { contact, ease, gameCar, hash, lettered, mix, puffs, signboard } from '../art.js'

function pit(scene, ctx) {
  const sun = setupCinema(scene, ctx, {
    sunAlt: 3, sunDir: [.75, .32, -.67], clouds: .23, shadowSpan: 57, fogDensity: .009,
    fogColor: 0xe9a45f, envGround: 0x996134, keyColor: 0xffc777, keyIntensity: 4.2, skyIntensity: 1.25, rimIntensity: 1.1,
  })
  const sand = gravelMat({ color: 0xe3aa64, rx: 30, ry: 30 })
  const land = new T.PlaneGeometry(360, 360, 200, 200).rotateX(-PI / 2)
  const p = land.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    p.setY(i, ease(Math.abs(x), 6, 48) * (8 + 4 * sin(x * .17 + z * .07) + 2 * cos(z * .2)) + ease(-z, 40, 100) * (10 + 3 * sin(x * .11)))
  }
  land.computeVertexNormals()
  form(scene, land, sand).castShadow = false
  mill(node(scene, 23, 1, -30))
  instances(scene, new T.DodecahedronGeometry(1), sand, 550, (o, i) => {
    o.position.set((i % 2 ? -1 : 1) * (4 + 16 * hash(i)), 0, hash(i, 2) * 124 - 40)
    o.scale.setScalar(.05 + hash(i, 3) ** 4 * .88)
  })
  return sun
}

// Each overlapping collar follows the tangent of the neck. Layers of inward pointing quartz teeth
// disappear into a dark funnel. Its copper armour carries the same mineral colours as the quarry.
function worm(scene) {
  const shell = gravelMat({ color: 0x895135, rx: 5, ry: 1 })
  const bands = range(28, () => {
    const g = node(scene)
    drum(g, shell, 0, 0, 0, 7.6, 3.2, 'z')
    hoop(g, 0x442721, 0, 0, .6, 7.57, .41)
    hoop(g, 0xad6a36, 0, 0, .12, 7.63, .18)
    return g
  })
  const jaw = node(bands[0], 0, 0, 1.63)
  drum(jaw, 0x100909, 0, 0, 0, 7.5, .15, 'z')
  const rows = range(7, j => {
    const ring = node(jaw, 0, 0, 2.4 - j * .36), r = 7.6 - j * .96, n = 72 - j * 7
    hoop(ring, j === 0 ? shell : 0x4c1c13, 0, 0, 0, r, .62)
    hoop(ring, lit(0xe86a25, .6 - j * .08), 0, 0, .6, r, .042)
    instances(ring, new T.ConeGeometry(.19, 1, 6), finish(0xffdfac), n, (o, i) => {
      const a = i * tau / n, len = (.83 + hash(i, j) * 1.35) * (1 - .085 * j)
      o.position.set((r - .45 * len) * -sin(a), (r - .45 * len) * cos(a), .68)
      o.rotation.set(-.42, 0, PI + a + .21 * sin(i * 5 + j), 'ZXY')
      o.scale.y = len
      return new T.Color().setScalar((1 - j * .145) ** 2)
    })
    return ring
  })
  instances(jaw, new T.DodecahedronGeometry(1), shell, 43, (o, i) => {
    const a = i * tau / 43
    o.position.set(8.15 * sin(a), 8.15 * cos(a), 1.1)
    o.rotation.set(-.3, 0, -a, 'ZXY')
    o.scale.set(.74, .84, 1.7 + hash(i) * 1.3)
    return new T.Color().setScalar(.65 + .7 * hash(i, 5))
  })
  return b => {
    const rise = 1 - Math.exp(-Math.max(0, b + .2) * .68)
    let x = -6 + 6 * ease(b, 5, 15), y = -8.6 + 24 * rise - 9 * ease(b, 6, 12), z = -17 + 3.55 * Math.max(0, b)
    for (const [i, band] of bands.entries()) {
      const tilt = mix(-.56, .18, ease(b, 0, 8)) - 1.55 * ease(i, 0, 18)
      band.position.set(x, y, z)
      band.rotation.set(tilt, .12 * sin(b * .31), 0, 'YXZ')
      band.visible = y > -9
      band.scale.setScalar(1 - .007 * i + .025 * sin(i - b))
      y += 2.35 * sin(tilt)
      z -= 2.35 * cos(tilt)
      x -= .22 * sin(b * .31)
    }
    rows.forEach((g, j) => { g.rotation.z = .14 * b * (j % 2 ? 1 : -1) })
  }
}

export function masken(scene, ctx) {
  const sun = pit(scene, ctx), breach = worm(scene)
  const van = nasteVan(), driver = van.userData
  driver.sits(true)
  gameCar(scene, () => van)
  const shade = contact(scene, 0, .02, 0, 3.5, 6.8)
  for (const s of [-1, 1]) mist(van, 0xffe6bc, 2.68, .8, s * .76, 1.1, .7, .85).material.blending = T.AdditiveBlending
  // The cut to the bank is from the other side of the ramp, as the front axle leaves it.
  const ramp = slab(scene, gravelMat({ color: 0xbe8a52 }), 2, -.47, 39.6, 8, 4.2, 8)
  ramp.rotation.x = -.46
  slab(scene, 0x905837, 2, .57, 40, 7.3, 1.14, 3.8)
  const dust = puffs(scene, 1700, 0xeeb370, (i, b) => {
    const born = -9 + hash(i) * 28, age = b - born
    if (age < 0 || age > 5) return null
    const a = hash(i, 2) * tau, r = (born < 0 ? 1.6 : 8) + age * 1.7
    return [-6 + cos(a) * r, age * hash(i, 4) * (born < 0 ? .4 : 2.6), -17 + born * 3.5 + sin(a) * r,
      (born < 0 ? 2 : 5) + age, .54 * (1 - age / 5)]
  })
  const gravel = puffs(scene, 1500, 0x633824, (i, b) => {
    const t = (b - hash(i, 2) * 2) * .36
    if (t < 0) return null
    const a = hash(i) * tau, r = 7 + t * (2 + 6 * hash(i, 1)), y = t * (8 + 14 * hash(i, 3) - 4.9 * t)
    return y > 0 ? [-6 + r * cos(a), y, -16 + r * sin(a), .07 + hash(i, 4) ** 3 * .55, 1] : null
  })
  const trail = puffs(scene, 450, 0xf2bc80, (i, b) => {
    const age = i / 150, birth = b - age
    if (birth > 12) return null
    return [2 + (hash(i) - .5) * (2 + age * 2), age * .8 + 3 * ease(birth, 9.5, 12),
      6 + birth * 3 - 2, .65 + age * 1.5, .44 * (1 - age / 3)]
  })
  return (cam, u, t) => {
    const b = u * 28 - 8, air = Math.max(0, b - 12) * .21, z = 6 + 3 * b
    const h = Math.max(0, z - 35) * .49
    const y = b < 12 ? h : 3.43 + air * (7 - 4.9 * air)
    van.position.set(2, y + .025 + .14 * ease(b, 9.3, 10.1), z)
    van.rotation.set(.025 * cos(t * 19), -PI / 2, .46 * ease(b, 9.1, 10.22) - air * .55, 'YZX')
    for (const w of driver.wheels) w.userData.spin.rotation.z = -z / driver.wheelRadius
    shade.position.z = z
    shade.position.x = 2
    shade.material.opacity = .8 * (1 - ease(y, 0, 1))
    breach(b)
    dust(b); gravel(b); trail(b)
    const reveal = ease(b, -2, 3), kick = Math.exp(-Math.abs(b) * .9)
    if (b < 7) {
      shot(cam, [mix(6, 3, reveal), 1.05 + .23 * kick * sin(t * 67), z + 8 + reveal * 6],
        [mix(2, -.55, reveal), 1.16 + reveal * (3.4 - 1.4 * ease(b, 6, 11)) + y, z - 3], 40 + 15 * reveal, -.05 * kick)
    } else if (b < 12) {
      shot(cam, [14, 1 + .68 * (b - 7), z + 6], [1, y + 1.8, z - 2], 39, .07)
    } else {
      const pass = ease(b, 12, 20)
      shot(cam, [mix(11, 4.2, pass), 1.2, 62], [2, y + 1.2, Math.min(60, z)], 43 + 29 * pass, -.09)
    }
    sun.update(cam, t)
  }
}

// After surviving the worm, the van meets the one unbreakable bollard in the quarry.
export function smallen(scene, ctx) {
  const sun = pit(scene, ctx), van = nasteVan()
  van.userData.sits(true)
  gameCar(scene, () => van)
  const { wheels, wheelRadius } = van.userData
  const { damageMeshes, glassOf } = van.userData
  van.traverse(o => { if (o.geometry === glassOf) damageMeshes.push(o) })
  const shade = contact(scene, 0, .02, 0, 7, 3.3)
  const loose = wheels[0].userData.spin.children[0].clone()
  scene.add(loose)
  const tire = contact(scene, 0, .03, 0, 1, .6)
  signboard(scene, lettered(920, 420, [['KÖR', 164], ['FÖRSIKTIGT', 153]], { bg: '#ffcb20', border: '#bf2015' }),
    3, 1.8, PI - .35, 2.85, 1.3, { y: 1.94 })
  drum(scene, 0xbc1d0c, 1.6, .59, 0, .2, 1.18)
  for (const y of [.42, .94]) drum(scene, 0xfff5dc, 1.6, y, 0, .21, .19)
  contact(scene, 1.6, .02, 0, 1, 1)
  const dust = puffs(scene, 470, 0xdbc2a4, (i, t) => {
    const age = t - hash(i, 1) * 2.4
    if (age < 0 || age > 1.6) return null
    return [.95 - t * .46 + (hash(i) - .5) * (1 + age), .73 + age * 1.6, (hash(i, 2) - .44) * (1 + age * 1.5),
      .37 + age * 2, .28 * (1 - age / 1.6)]
  })
  const sparks = puffs(scene, 320, 0xffde6a, (i, t) => {
    const dt = t - .22 * hash(i, 1)
    if (dt < 0) return null
    const y = .64 + dt * (5 * hash(i) - 7 * dt)
    return y > 0 ? [1.32 + dt * (hash(i, 2) - .45) * 9, y, dt * (hash(i, 3) - .6) * 12, .09, 1] : null
  })
  return (cam, u, t) => {
    const b = u * 12 - 2.5, dt = Math.max(0, b * .27)
    if (b < 0) resetCarDamage(van)
    else if (!van.userData.damaged) damageCar(van, { lx: 2.6, lz: -.1, severity: 1, fatal: true })
    const bounce = Math.max(0, dt - 1.12)
    const pitch = Math.max(0, dt * (1.84 - 1.64 * dt)) + Math.max(0, bounce * (.65 - 2 * bounce))
    const x = -1.24 + 3.6 * Math.min(b, 0) + .32 * ease(dt, 0, .09) - 1.32 * ease(dt, .09, 1.65)
    const lift = Math.max(0, -b - 1) * .68
    van.position.set(x, lift + 1.78 * sin(pitch), 0)
    van.rotation.z = -.16 * lift - pitch
    shade.position.x = x
    shade.material.opacity = .85 - .42 * (pitch + lift)
    for (const w of wheels) w.userData.spin.rotation.z = -x / wheelRadius
    wheels[0].visible = b < 0
    loose.visible = tire.visible = b >= 0
    const hop = Math.max(0, dt - 1.4)
    const h = Math.max(0, dt * (6.86 - 4.9 * dt)) + Math.max(0, hop * (3.4 - 4.9 * hop))
    loose.position.set(.5 + dt * 1.46, wheelRadius + h, -.86 - dt * 1.48)
    loose.rotation.set(.35 * cos(dt * 8), PI - .62, dt * 10)
    tire.position.set(loose.position.x, .03, loose.position.z)
    tire.material.opacity = .8 / (1 + h)
    dust(b * .27); sparks(b * .27)
    const shake = b < 0 ? 0 : .29 * Math.exp(-dt * 4)
    const follow = Math.min(0, b) * 2.5
    shot(cam, [follow + 4.7 - 1.8 * u, 1.22 + shake * sin(t * 67), -8.7 + 1.2 * u],
      [follow, 1.34 + pitch + shake * cos(t * 53), 0], 38, .1 * (1 - u) + shake * .33 * sin(t * 41))
    sun.update(cam, t)
  }
}
