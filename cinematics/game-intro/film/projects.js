// The Tycoon routes. The E18, TR express and Googol all run down the same axis.
// A city of racks closes round the 745 on the cut from the data centre.
import { ville } from '../../../src/assets/vehicles/ville.js'
import { skoldvik } from '../../trailer/art/skoldvik.js'
import { T, PI, node, range, lit, form, slab, finish, bitmap, shot, type, sin, cos, instances, mist, drum, rod } from '../../trailer/art/workshop.js'
import { naste } from '../../trailer/art/convoy.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { trTrain } from '../../trailer/art/trTrain.js'
import * as machine from '../../../src/assets/vehicles/traktor.js'
import { gupiMast } from '../../../src/assets/buildings/gupiMast.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { perch } from '../../trailer/art/shore.js'
import { contact } from './shadow.js'

function tractor(p) {
  const q = node(p)
  form(q, machine.rest, finish(0xffffff, .52, .12, { vertexColors: true }))
  form(q, machine.front, lit(0xffedb5))
  form(q, machine.rear, lit(0xff361b))
  form(q, machine.blink, lit(0xfd8c11))
  contact(q, 0, .012, 0, 7.3, 4)
  return q
}

function sunset(p, random, water) {
  const bg = bitmap(8, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    for (const [k, c] of [[0, '#11244f'], [.35, '#5682a6'], [.44, '#f48d6a'], [.5, '#ffdc9b'], [1, '#e47859']]) grad.addColorStop(k, c)
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  })
  form(p, new T.SphereGeometry(290, 40, 32), new T.MeshBasicMaterial({ side: T.BackSide, map: bg, fog: false }))
  p.fog = new T.FogExp2(0xf8b78a, .011)
  const sun = form(p, new T.SphereGeometry(9, 48, 24), new T.MeshBasicMaterial({ color: 0xfffedd, fog: false }), -51, 15, -131)
  const glow = mist(p, 0xffc15b, sun.position.x, 15, -120, 74, 74, .55)
  glow.material.fog = false
  const pines = range(410, () => {
    const a = random() * 2 * PI, r = (water ? 67 : 28) + 54 * random()
    return [cos(a) * r, sin(a) * r, 4 + random() ** 2 * 15]
  }).filter(([, z]) => z > 10 || z < -28)
  instances(p, new T.ConeGeometry(1, 1, 6), finish(0x16333d), pines.length * 3, (o, i) => {
    const [x, z, h] = pines[Math.floor(i / 3)], k = i % 3
    o.position.set(x, h * (.22 + k * .22), z)
    o.scale.setScalar(h * (.25 - .055 * k))
    o.scale.y = h * .62
  })
}
// Finnish divided motorway: +X is forward, +Z is right. Two lanes per carriageway
// separated by a wide grassy median, with oncoming (-X) traffic further away at z = -19.2.
const OPP_Z = -19.2
function runway(p, random) {
  slab(p, 0xb18742, 0, -.26, -10, 360, .3, 270)
  const verge = node(p)
  instances(p, new T.BoxGeometry(.046, .54, .046), 0xe9bf65, 6600, (o, i) => {
    const band = i % 3
    const z = band === 0 ? 5.2 + random() * 19 : band === 1 ? -5.2 - random() * 9 : -24.2 - random() * 19
    o.position.set(random() * 120 - 60, .08, z)
    o.rotation.z = (random() - .5) * .85
  })
  for (const cz of [0, OPP_Z]) {
    slab(verge, 0x484255, 0, -.1, cz, 340, .2, 8.6)
    for (const s of [-1, 1]) {
      slab(verge, 0xf1dfd2, 0, .002, cz + s * 3.72, 340, .01, .17)
      slab(verge, 0x827d78, 0, .66, cz + s * 4.5, 340, .25, .085)
      instances(verge, new T.BoxGeometry(.1, .71, .1), 0x69636a, 110, (o, i) => o.position.set(i * 3 - 165, .3, cz + s * 4.5))
    }
    // Single dashed lane divider: two lanes per direction.
    instances(verge, new T.BoxGeometry(3.2, .01, .14), 0xfff9ec, 55, (o, i) => o.position.set(i * 6 - 162, .004, cz))
  }
  for (let i = 0; i < 42; i++) {
    const bale = drum(p, i % 5 ? 0xeee7d6 : 0xe7a342, 70 * sin(i * 3), 1.01, -27 - 14 * Math.abs(cos(i * 9)), 1.12, 1.9, 'z')
    bale.rotation.y = sin(i * 7) * .32
  }
  // Roadside green E18 sign on the right verge (+Z), facing -X toward approaching +X traffic.
  for (const dz of [-.9, .9]) slab(verge, 0x535f7e, 13, 2.0, 6.2 + dz, .15, 4.0, .15)
  const g = node(verge, 13, 3.55, 6.2)
  g.rotation.y = -PI / 2
  type(g, 'E18', 2.8, 1.75, 0, 0, .1, '#fff', '#10804b')
  return verge
}
function trains(p) {
  const { train } = trTrain(p, { cars: 4, wires: false })
  slab(p, 0x6a5856, 0, -.33, 0, 340, .42, 4.7)
  for (const z of [-.77, .77]) slab(p, 0xbbc5c6, 0, -.05, z, 340, .1, .097)
  instances(p, new T.BoxGeometry(.22, .12, 2.65), 0x363037, 420, (o, i) => o.position.set(i * .71 - 149, -.11, 0))
  for (let i = -8; i <= 8; i++) {
    const x = i * 18
    slab(p, 0x404c62, x, 3.7, -3.2, .18, 7.4, .18)
    rod(p, 0x414953, .062, [x, 7, -3.2], [x, 6.2, .6])
    rod(p, 0x414953, .045, [x, 5, -3.2], [x, 6.2, -.15])
  }
  slab(p, 0x191b22, 0, 6.2, 0, 320, .036, .036)
  for (const x of [-1.4, 5.4]) slab(p, 0x42495a, x, 2.5, -4.25, .14, 5, .14)
  type(p, 'ÖSTBANAN', 9, 2, 2, 5, -4.1, '#fff', '#16529c')
  return train
}

// A steel launch ramp on the approach to the blockade. The airborne
// parabola leaves the lip with the same slope as the last section of deck.
const lip = -11, run = 8, rise = 2.4, speed = 14
const deck = x => rise * Math.max(0, 1 + (x - lip) / run) ** 2
function launchRamp(road) {
  const ramp = node(road, 0, 0, 1.7)
  const beam = (a, b, y, z, width, colour) => {
    const dy = deck(b) - deck(a)
    slab(ramp, colour, (a + b) / 2, (deck(a) + deck(b)) / 2 + y, z, Math.hypot(b - a, dy) + .018, .13, width).rotation.z = Math.atan2(dy, b - a)
  }
  for (let i = 0; i < 16; i++) {
    const b = lip - i * .5, a = b - .5
    beam(a, b, -.065, 0, 3.8, 0x4a4b55)
    for (const z of [-1.84, 1.84]) {
      beam(a, b, .008, z, .15, i % 2 ? 0x181a24 : 0xffac20)
      if (i % 2 === 0) {
        slab(ramp, 0x373643, b, deck(b) / 2, z, .13, deck(b), .12)
        rod(ramp, 0x5d5660, .058, [b, deck(b), z], [b - 1, 0, z])
      }
    }
  }
  return ramp
}

export function crossings(p, { random, key, rim }) {
  sunset(p, random, false)
  key.color.setHex(0xffe6c1)
  rim.color.setHex(0xffb363)
  const verge = runway(p, random)
  const road = node(p), rail = node(p)
  const ramp = launchRamp(road)
  const fleet = range(3, () => {
    const drive = naste(road)
    const footprint = contact(road, 0, .023, 1.5, 24, 4.3)
    return x => { drive(x); footprint.position.x = x - 1.5 }
  })
  const line = range(4, i => {
    const q = tractor(road)
    q.position.set(-2 + (i % 2) * 1.1, .013, (i - 1.5) * 2.1)
    q.rotation.y = PI + .17 * sin(i * 6.7)
    return mist(q, 0xff8616, 0, 3.6, 0, 1.4, 1.4, 1)
  })
  // Oncoming traffic across the wide median on the -X carriageway.
  const oncoming = range(4, i => {
    const m = oldCar(road, ['volvo', 'golf', 'lada', 'yank'][i], [0x3d5570, 0x8e2b20, 0xc9b892, 0x2e5b4e][i], false)
    m.rotation.y = PI
    contact(m, 0, .018, 0, 5.4, 2.6)
    return m
  })
  const taxi = forFilm(ville())
  road.add(taxi)
  contact(taxi, 0, .018, 0, 5.2, 2.8)
  const train = trains(rail), car = oldCar(road, 'volvo', 0x962138, true)
  const shadow = contact(road, 0, .03, 0, 7.6, 3.3)
  return (cam, id, u, t) => {
    oncoming.forEach((m, i) => {
      const ox = 85 - 165 * u - i * 36
      m.position.set(ox, .012, OPP_Z + (i % 2 ? 1.85 : -1.85))
      m.userData.roll?.(165 * u)
    })
    ramp.visible = id === 'jump'
    taxi.visible = id === 'ville'
    if (taxi.visible) {
      const x = -54 + 104 * u
      taxi.position.set(x, .01, -1.8)
      fleet.forEach((drive, i) => drive(-28 + 66 * u - i * 23))
      for (const lamp of line) lamp.parent.visible = false
      car.visible = shadow.visible = rail.visible = false
      road.visible = verge.visible = true
      return shot(cam, [x + 5.6 - 8 * u, 1.55 + .85 * u, -6.5], [x, .95, -.4], 44, -.06 + .12 * u)
    }
    rail.visible = id === 'express'
    road.visible = verge.visible = !rail.visible
    car.visible = shadow.visible = id === 'jump'
    line.forEach((lamp, i) => {
      lamp.parent.visible = id !== 'depot' && id !== 'edvin'
      lamp.material.opacity = (.5 + .5 * cos(i * 3 + t * 9)) ** 4
    })
    const x = -24 + u * 38
    fleet.forEach((drive, i) => drive((id === 'depot' ? x : id === 'edvin' ? 14 + u * 56 : -31) - 23 * i))
    if (id === 'depot') shot(cam, [x + 14 - 10 * u, 1.25 + 4 * u, 9.5 + u * 7], [x - 3, 1.7, 1.5], 40, -.07)
    if (id === 'edvin') shot(cam, [10 + 26 * u, 1.6 + u, 15], [12 + 29 * u, 1.9, 1.5], 41, .05 - .08 * u)
    if (id === 'blockade') shot(cam, [-11 - 5 * u, .83 + 6.4 * u, -1.6 + u * 7], [-2, 1.74, 0], 48, .09 * (1 - u))
    if (id === 'jump') {
      const x = -20 + u * 29, dt = (x - lip) / speed
      const vy = speed * 2 * rise / run
      const y = dt < 0 ? deck(x) : rise + vy * dt - 4.905 * dt ** 2
      car.position.set(x, y + .05, 1.7)
      car.rotation.z = Math.atan(dt < 0 ? 2 * rise * Math.max(0, run + x - lip) / run ** 2 : (vy - 9.81 * dt) / speed)
      car.userData.roll(x)
      shadow.position.set(x, .023, 1.7)
      shadow.visible = x < lip - run || dt > .12
      shot(cam, [x + 6 - 10 * u, 1.65 + 4.4 * u, 12], [x + 1.3 * (1 - u), y + .8, 1.7], 45, -.065)
    }
    if (id === 'express') {
      train.position.x = x
      shot(cam, [x + 10 - 13 * u, 1.32 + u * 4.1, 4.84 + 9 * u], [x - 6, 1.9, 0], 39)
    }
  }
}

export function servers(p, { random, rim, sky }) {
  p.background = new T.Color(0x061226)
  p.fog = new T.FogExp2(0x0d2751, .035)
  rim.color.setHex(0x46ffff)
  sky.intensity = .84
  const face = bitmap(384, 1024, (g, w, h) => {
    g.fillStyle = '#091220'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < 1020; y += 40) {
      g.fillStyle = '#283945'
      g.fillRect(5, y + 2, 374, 32)
      for (let i = 0; i < 32; i++) {
        g.fillStyle = '#0a101d'
        g.fillRect(23 + i * 8, y + 7, 5, 22)
      }
      for (let k = 0; k < 5; k++) {
        g.fillStyle = random() < .18 ? '#ff9444' : random() < .54 ? '#35ffcd' : '#102734'
        g.fillRect(300 + k * 13, y + 16, 8, 6)
      }
    }
  })
  const panel = new T.MeshBasicMaterial({ map: face })
  for (let i = -12; i <= 12; i++) {
    const x = i * 3
    for (const s of [-1, 1]) {
      slab(p, 0x0d1729, x, 3.93, s * 6.1, 2.97, 8, 2)
      form(p, new T.PlaneGeometry(2.94, 7.9), panel, x, 3.98, s * 5.08).rotation.y = s === 1 ? PI : 0
      slab(p, lit(0x44f2d5), x, .01, s * 4.7, 2.4, .018, .08)
    }
    slab(p, lit(i % 4 ? 0x44f2d5 : 0xff6935), x, 7.96, 0, .15, .12, 10.4)
  }
  for (const y of [-.12, 8.13]) slab(p, 0x173149, 0, y, 0, 90, .22, 10.3)
  // The door belongs to the car on the ceiling. At the end of the roll its
  // name reads the right way up, framed between the two cars.
  const door = node(p, 26, 3.94, 0)
  door.rotation.y = -PI / 2
  door.rotation.z = PI
  slab(door, 0x08142c, 0, 0, -.26, 10.2, 8, .45)
  const logo = type(door, 'GOOGOL', 8, 2.5, 0, 0, 0, '#eafcff', '#076593')
  logo.material.emissiveMap = logo.material.map
  logo.material.emissive.setHex(0x8feaff)
  for (const s of [-1, 1]) {
    slab(door, lit(0x30ddff), 0, 1.4 * s, 0, 8, .06, .08)
    for (let i = 0; i < 10; i++) slab(door, lit(i % 3 ? 0x2ef5e1 : 0xff6935), 4.45 * s, .61 * (i - 4.5), 0, .14, .35, .08)
  }
  const car = oldCar(p, 'volvo', 0x922030, true)
  contact(car, 0, .01, 0, 7, 3)
  const inverted = node(p)
  const other = oldCar(inverted, 'volvo', 0x922030, true)
  inverted.rotation.x = PI
  inverted.position.y = 7.88
  return (cam, id, u) => {
    const x = 26 * u - 13
    car.position.x = other.position.x = x
    car.userData.roll(x)
    other.userData.roll(x)
    shot(cam, [x - 10, 3.94, .36], [x + 2.8, 3.94, 0], 61, PI * u)
  }
}

export function archipelago(p, { random, key }) {
  sunset(p, random, true)
  key.color.setHex(0xffcd93)
  const hill = form(p, new T.IcosahedronGeometry(1, 2), finish(0x584b42, .94, 0, { flatShading: true }), 0, -3, 0)
  hill.scale.set(14, 8, 12)
  const { group } = gupiMast()
  p.add(forFilm(group))
  group.position.y = 5
  const red = mist(p, 0xff2808, 0, 41.3, .46, 5, 5, 1)
  type(p, 'RADIO GUPI', 12, 3.2, 0, 14, 2.4, '#fff3cb', '#ac2015')
  type(p, '104,2', 6, 2.6, 0, 11, 2.4, '#fff3cb', '#17152b')
  const waves = range(4, () => {
    const ring = form(p, new T.RingGeometry(.992, 1, 128), new T.MeshBasicMaterial({ color: 0xfff0a3, transparent: true, side: T.DoubleSide }), 0, 41, 0)
    ring.rotation.x = PI / 2
    return ring
  })
  // Only the upper storeys of Hammars now show. Many small bright facets catch
  // the sunset. The long streaks travel towards the shore with the swell.
  const sea = new T.PlaneGeometry(230, 230, 155, 155)
  sea.rotateX(-PI / 2)
  form(p, sea, finish(0x165876, .27, .21, { flatShading: true }))
  const pos = sea.attributes.position
  const glints = instances(p, new T.BoxGeometry(1, .02, .08), lit(0xffdcb4), 960, o => {
    o.position.set(random() * 110 - 55, .045, random() * 100 - 50)
    o.scale.x = .18 + random() ** 3 * 1.8
  })
  const triangle = new T.Shape()
  triangle.moveTo(-3, 0)
  triangle.lineTo(3, 0)
  triangle.lineTo(0, 1.64)
  const gable = new T.ExtrudeGeometry(triangle, { depth: 7, bevelEnabled: false })
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4, r = 18 + 1.18 * i
    // Leave open water for the fish and the camera as it climbs backwards.
    const x = r * cos(a), z = r * sin(a)
    const h = node(p, z > 34 && Math.abs(x) < 5 ? 6 : x, -.7 - random(), z)
    h.rotation.y = .3 * sin(i)
    const walls = finish([0x9c351e, 0xf0b95c, 0xe7d2ab][i % 3])
    slab(h, walls, 0, 0, 0, 6, 5, 7)
    form(h, gable, walls, 0, 2.48, -3.5)
    for (const s of [-1, 1]) {
      slab(h, 0xf6e9d8, 0, 2.84, s * 3.5, 1.01, .94, .08)
      slab(h, 0xffc15a, 0, 2.84, s * 3.52, .82, .76, .09)
      slab(h, 0xeee4d3, 0, 2.84, s * 3.58, .08, .83, .05)
      slab(h, 0x322c34, 1.65 * s, 3.22, 0, 4.1, .24, 8).rotation.z = -s * .5
      for (let j = -1; j <= 1; j++) {
        slab(h, 0xe9e0ca, 3.03 * s, 1.36, j * 2, .14, 1.51, 1.24)
        slab(h, 0x1e3547, 3.04 * s, 1.36, j * 2, .15, 1.27, 1.01)
      }
    }
    slab(h, 0x603a31, 1.4, 3.67, -1.5, .82, 2.68, .87)
    slab(h, 0x302631, 1.4, 5, -1.5, .96, .18, 1.01)
  }
  const jump = node(p, -10, 0, 27.1)
  jump.scale.setScalar(5)
  const { fish, move } = perch(jump)
  return (cam, id, u, t) => {
    red.material.opacity = .18 + .82 * Math.max(0, sin(t * PI * 2)) ** 4
    for (let i = 0; i < pos.count; i++) pos.setY(i, .09 * sin(pos.getX(i) * 1.8 + t * 1.6) * cos(pos.getZ(i) * 1.25 - t * 2))
    pos.needsUpdate = true
    glints.position.z = sin(t) * .63
    glints.position.y = .018 * sin(t * 3)
    waves.forEach((w, i) => {
      const k = ((t * .55 + i * .25) % 1)
      w.scale.setScalar(1 + 29 * k)
      w.material.opacity = (1 - k) ** 2
    })
    jump.visible = id === 'island'
    if (id === 'coast') return shot(cam, [-19 + 34 * u, 5 + 6 * u, 48], [0, 7, 0], 38)
    if (jump.visible) {
      const a = (u - .25) * 1.56
      fish.position.set(.89 + 3.15 * a, .93 - 9.81 * a * a, .35)
      fish.rotation.z = Math.atan2(-19.62 * a, 3.15)
      move(t, u + .05)
      shot(cam, [-6 + u * 7, 1.9 + 13 * u ** 3, 34 + 13 * u], [-5 + 6 * u, 2.4 + 8 * u ** 2, 19 - 19 * u], 45, -.08 * (1 - u))
    } else {
      shot(cam, [-11 + u * 24, 11 + 42 * u, 23 + 4 * u], [0, 13 + 26 * u, 0], 38, .11 * u)
    }
  }
}

// A travelling shot of the game's refinery through the walls of Lager 5.
export function refinery(p, { random }) {
  sunset(p, random, true)
  p.fog.density = .003
  const site = node(p)
  site.scale.setScalar(.36)
  const burn = skoldvik(site)
  slab(p, 0x564350, 0, -.2, 0, 400, .35, 400)
  return (cam, id, u, t) => {
    burn(t)
    shot(cam, [-54 + 88 * u, 7 + 21 * u, 86 - u * 22], [0, 6, 0], 31)
  }
}
