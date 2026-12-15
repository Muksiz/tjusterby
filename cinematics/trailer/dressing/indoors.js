// The rooms, filled in: what lies on the tables, hangs on the walls and stands in the corners.
import {
  cup,
  pencil,
  folder,
  carafe,
  tumbler,
  bottle,
  spectacles,
  inkPad,
  bread,
  cruet,
  napkin,
  picture,
  clock,
  curtain,
  notice,
  binders,
  pottedPlant,
  sconce,
} from '../art/props.js'
import { bin, bench, crate, barrel, bucket, coil, papers, cone, stones } from '../art/kit.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  rng,
  range,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  light,
  lit,
  finish,
  surfaceMat,
  instances,
  type,
  brass,
  cream,
  black,
  red,
  iron,
  steel,
  oak,
  walnut,
} from '../art/workshop.js'

const box = new T.BoxGeometry()

// Panelled wall behind the council's table: stiles, rails, portraits and lamps.
function panelling(p, wall = -2.2) {
  const wood = surfaceMat(0x6e6756, 'oak', 2, 0.6, 0.002)
  for (let x = -7; x <= 7; x += 1.4) {
    slab(p, wood, x, 0.2, wall, 0.07, 0.62, 0.04)
    slab(p, wood, x + 0.7, 0.2, wall - 0.012, 1.02, 0.42, 0.03, 0.012)
  }
  for (const y of [-0.12, 0.52, 0.6]) slab(p, wood, 0, y, wall + 0.012, 16, 0.045, 0.05, 0.012)
}

function letters(p) {
  // a place for each member: folder, pencil and water
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const z = 0.05 - 1.35 * i
      folder(p, s * 0.55, 0, z, (s * PI) / 2 + 0.06 * sin(i * 5 + s), i % 2 ? 0x8b6f46 : 0x4a5648)
      tumbler(p, s * 0.55, 0, z - 0.24)
      pencil(p, s * 0.37, 0, z + 0.06, PI / 2 + 0.2 * sin(i * 3 + s))
    }
  for (const z of [-2.2, -6.3]) carafe(p, -0.3, 0, z)
  cup(p, -0.45, 0, -0.75, 2)
  spectacles(p, -0.34, 0, -1.05, 0.5)
  papers(p, [-0.6, -0.2, -4.6, -2.8], 14)
  // the far wall: a second window, curtains, portraits of earlier chairmen, a radiator and the clock
  for (const x of [-0.19, 1.3]) curtain(p, x, 1.92, -9.2, 0.3, 2.1)
  for (let i = 0; i < 3; i++) picture(p, -2.6 + i * 0.85, 1.25, -9.28, 0.6, 0.72, i + 1)
  picture(p, 2.6, 1.2, -9.28, 0.9, 0.62, 5)
  clock(p, 1.75, 1.85, -9.27, 0.17)
  for (let i = 0; i < 16; i++) slab(p, 0x55585a, 0.1 + i * 0.065, -0.05, -9.22, 0.042, 0.36, 0.08, 0.015)
  pottedPlant(p, 2.3, -0.6, -8.7, 1.2)
  pottedPlant(p, -2.4, -0.6, -8.6)
  for (let i = 0; i < 5; i++) {
    const art = picture(p, -2.88, 1, -0.6 - i * 1.7, 0.62, 0.44, i + 2)
    art.rotation.y = PI / 2
    sconce(p, -2.88, 1, -1.45 - i * 1.7).rotation.y = PI / 2
  }
}

function lobster(p) {
  panelling(p)
  for (const [x, i] of [
    [-3.1, 1],
    [-1.5, 3],
    [1.5, 4],
    [3.1, 2],
  ])
    picture(p, x, 1.12, -2.22, 0.92, 0.66, i)
  for (const x of [-2.3, -0.75, 0.75, 2.3]) sconce(p, x, 0.95, -2.2)
  // the rest of the dinner
  bread(p, -0.69, 0, -0.33)
  bottle(p, 0.64, 0, -0.55)
  carafe(p, -0.62, 0, -0.62)
  cruet(p, 0.62, 0, -0.27)
  napkin(p, -0.33, 0, -0.28, 0x7a2a28, 0.12)
  for (const s of [-1, 1]) {
    tumbler(p, s * 0.38, 0, -0.62)
    // a side plate with lemon
    drum(p, cream, s * 0.92, 0.006, -0.3, 0.1, 0.008)
    for (let k = 0; k < 3; k++) {
      drum(p, 0xd9bb3e, s * 0.92 + 0.035 * sin(k * 2.3), 0.016 + k * 0.002, -0.3 + 0.035 * cos(k * 2.3), 0.03, 0.006)
      drum(p, 0xeadf9a, s * 0.92 + 0.035 * sin(k * 2.3), 0.0195 + k * 0.002, -0.3 + 0.035 * cos(k * 2.3), 0.024, 0.002)
    }
  }
  // dill, crumbs and a fallen drop of wax
  const rand = rng(8)
  instances(p, box, finish(0x3f6a2a, 0.9), 90, (o) => {
    const a = rand() * tau,
      r = 0.05 + rand() * 0.12
    o.position.set(r * cos(a), 0.035, -0.3 + r * sin(a) * 0.8)
    o.scale.set(0.012, 0.0015, 0.0025)
    o.rotation.y = rand() * tau
  })
  instances(p, box, finish(0xc9a577, 0.9), 70, (o) => {
    o.position.set(-0.75 + rand() * 0.5, 0.002, -0.25 + rand() * 0.2)
    o.scale.setScalar(0.003 + rand() * 0.004)
  })
  for (const s of [-1, 1]) oval(p, cream, s * 0.46, 0.002, -0.43, 0.018, 0.003, 0.012)
}

function seal(p) {
  panelling(p)
  for (const x of [-1.6, 0.2, 2]) picture(p, x, 1.1, -2.22, 0.9, 0.64, Math.round(x + 3))
  inkPad(p, -0.24, 0, -0.14)
  cup(p, 0.19, 0, -0.34, 1)
  spectacles(p, 0.5, 0, -0.3, -0.4)
  for (let i = 0; i < 6; i++) folder(p, 0.98, i * 0.012, -0.32, 0.12 * sin(i * 4), [0x8b6f46, 0x4a5648, 0x5a2a24][i % 3], 'BYGGLOV')
  pencil(p, 0.16, 0, 0.19, 0.3)
  pencil(p, 0.45, 0, 0.21, -0.25, 0x2f6a44)
  carafe(p, -0.28, 0, -0.5)
  tumbler(p, -0.14, 0, -0.45)
  const rand = rng(12)
  for (let i = 0; i < 9; i++) {
    const c = hoop(p, steel, 0.77 + rand() * 0.1, 0.001, -0.05 + rand() * 0.14, 0.009, 0.0009, 'y')
    c.scale.y = 0.45
    c.rotation.z = rand() * 3
  }
}

function chamber(p) {
  panelling(p, -2.2)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.8
    folder(p, x - 0.02, 0, -0.12, 0.05 * sin(i * 3), i % 2 ? 0x4a5648 : 0x8b6f46, 'ÄRENDE 7')
    pencil(p, x + 0.19, 0, -0.1, PI / 2 + 0.15 * sin(i))
    if (!(i % 2)) cup(p, x + 0.23, 0, -0.38, i)
    else tumbler(p, x - 0.22, 0, -0.36)
  }
  for (const x of [-2.4, -0.4, 1.2, 2.6]) carafe(p, x, 0, 0.3)
  papers(p, [-2.8, 2.8, 0.15, 0.55], 12, { y: 0.001 })
  for (const i of [-2, -1, 1, 2]) curtain(p, i * 1.54 + Math.sign(i) * 0.66, 2.04, -2.06, 0.18, 1.5)
  for (const x of [-4.6, 4.6]) pottedPlant(p, x, -0.6, -1.7, 1.3)
}

function maquette(p) {
  const rand = rng(91)
  // the model's own trees, lamp posts, fences and parked cars
  const trunks = [],
    crowns = []
  for (let j = 0; j < 7; j++)
    for (const s of [-1, 1])
      for (let k = 0; k < 9; k++) {
        const x = (j - 3) * 0.233 + 0.15 + rand() * 0.06,
          z = s * (0.09 + rand() * 0.45)
        trunks.push([x, z])
        crowns.push(0.008 + rand() * 0.012)
      }
  instances(p, new T.CylinderGeometry(1, 1, 1, 6), finish(0x6a4a30, 0.9), trunks.length, (o, i) => {
    o.position.set(trunks[i][0], 0.008 + crowns[i] * 0.6, trunks[i][1])
    o.scale.set(0.0016, crowns[i] * 1.2, 0.0016)
  })
  instances(p, new T.IcosahedronGeometry(1, 1), finish(0xffffff, 0.95), trunks.length, (o, i) => {
    o.position.set(trunks[i][0], 0.01 + crowns[i] * 1.6, trunks[i][1])
    o.scale.setScalar(crowns[i])
    return new T.Color(0x4f6a2c).multiplyScalar(0.7 + rand() * 0.7)
  })
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.077 + 0.038,
      s = i % 2 ? 1 : -1
    drum(p, iron, x, 0.02, s * 0.072, 0.0008, 0.028)
    rod(p, iron, 0.0006, [x, 0.033, s * 0.072], [x - 0.038, 0.026, s * 0.072])
  }
  for (let j = 0; j < 7; j++)
    for (const s of [-1, 1]) {
      const x = (j - 3) * 0.233
      for (let k = 0; k < 16; k++) slab(p, cream, x + 0.155, 0.013, s * (0.09 + k * 0.027), 0.001, 0.008, 0.002)
      // a parked car on the side street
      const car = node(p, x + 0.006 * s, 0.011, s * (0.18 + 0.2 * rand()))
      const coat = [0x233141, 0x7d2a24, 0xb9b4a6, 0x2c3a33][(j + (s > 0 ? 1 : 0)) % 4]
      slab(car, coat, 0, 0, 0, 0.018, 0.008, 0.04, 0.003)
      slab(car, black, 0, 0.007, -0.003, 0.016, 0.007, 0.022, 0.002)
      for (const a of [-1, 1]) for (const b of [-1, 1]) drum(car, black, a * 0.009, -0.004, b * 0.013, 0.004, 0.003, 'x')
    }
  // the drawing office around the model
  pencil(p, -0.62, 0, 0.68, 0.3)
  pencil(p, -0.45, 0, 0.7, -0.2, 0x2f6a44)
  cup(p, 0.72, 0, 0.66, 2)
  for (let i = 0; i < 3; i++) {
    drum(p, 0xd9d4c2, 0.2 + i * 0.07, 0.025 + (i === 1 ? 0.042 : 0), -0.68, 0.025, 0.7, 'x')
    hoop(p, 0x7a2a28, -0.02 + i * 0.07, 0.025 + (i === 1 ? 0.042 : 0), -0.68, 0.026, 0.003, 'x')
  }
  folder(p, -0.95, 0, -0.66, 0.4, 0x4a5648, 'DETALJPLAN')
  slab(p, 0xd9c58a, 0.1, 0.002, 0.69, 0.6, 0.004, 0.045)
  for (let i = 0; i < 59; i++) slab(p, black, -0.19 + i * 0.01, 0.0045, 0.675, 0.001, 0.0005, i % 5 ? 0.008 : 0.016)
}

function clip(p) {
  const desk = node(p)
  desk.scale.setScalar(10)
  pencil(desk, 0.1, 0, -0.03, 1.7)
  // an eraser, staples, shavings and the ring a cup left
  slab(desk, 0xb86a62, -0.075, 0.004, 0.015, 0.035, 0.008, 0.018, 0.002).rotation.y = 0.5
  const rand = rng(31)
  for (let i = 0; i < 7; i++) {
    const s = node(desk, -0.05 + rand() * 0.02, 0.0008, 0.028 + rand() * 0.025)
    s.rotation.y = rand() * 3
    rod(s, steel, 0.0003, [-0.006, 0, 0], [0.006, 0, 0])
    for (const a of [-1, 1]) rod(s, steel, 0.0003, [a * 0.006, 0, 0], [a * 0.006, 0, 0.003])
  }
  instances(desk, new T.ConeGeometry(0.004, 0.001, 9, 1, true), finish(0xc9a577, 0.9, 0, { side: T.DoubleSide }), 14, (o) => {
    o.position.set(0.075 + rand() * 0.03, 0.001, -0.11 + rand() * 0.03)
    o.rotation.set(rand(), rand() * 6, rand())
  })
  const ring = hoop(desk, finish(0x7a4a22, 0.9, 0, { transparent: true, opacity: 0.35, depthWrite: false }), -0.09, 0.0001, -0.02, 0.026, 0.0016, 'y')
  ring.scale.z = 0.05
}

function counter(p) {
  notice(p, ['ÖPPETTIDER', 'mån–fre 10–10.15', 'Lunchstängt', 'Ta en kölapp'], -1.25, 2.05, -0.93, 0.46, 0.62)
  notice(p, ['KÖA HÄR', 'Byggnadstillsyn', 'Lucka 1', 'Väntetid: okänd'], 1.28, 2.1, -0.93, 0.46, 0.62, '#e8dfa8')
  clock(p, 0.62, 2.5, -0.92, 0.16)
  binders(p, -1.45, 1.35, -0.8, 1.1, 3)
  binders(p, 1.45, 1.35, -0.8, 1.1, 9)
  pottedPlant(p, -1.05, 1.033, -0.05, 0.55)
  // the ticket machine, the bell, the forms and a pen on its chain
  const dispenser = node(p, -0.55, 1.033, 0.2)
  slab(dispenser, red, 0, 0.09, 0, 0.14, 0.18, 0.11, 0.03)
  slab(dispenser, cream, 0, 0.11, 0.075, 0.07, 0.07, 0.004).rotation.x = -0.2
  drum(p, brass, 0.33, 1.045, 0.27, 0.06, 0.015)
  oval(p, brass, 0.33, 1.055, 0.27, 0.05, 0.035, 0.05)
  oval(p, steel, 0.33, 1.093, 0.27, 0.01)
  for (let i = 0; i < 3; i++) {
    slab(p, iron, 0.78, 1.05 + i * 0.055, 0.05, 0.27, 0.008, 0.34)
    for (let k = 0; k < 3; k++) slab(p, cream, 0.78, 1.058 + i * 0.055 + k * 0.004, 0.05, 0.22, 0.002, 0.3).rotation.y = 0.03 * sin(k + i)
  }
  pencil(p, 0.06, 1.035, 0.29, 0.4, 0x23477a)
  tube(p, steel, 0.002, [0.13, 1.038, 0.26], [0.24, 1.035, 0.34], [0.16, 1.035, 0.38], [0.22, 1.035, 0.42])
  for (let i = 0; i < 40; i++) oval(p, steel, -1.7 + i * 0.087, 0.93 - 0.05 * sin((i % 10) * 0.31), 0.47, 0.012)
  for (const x of [-1.7, -0.83, 0.04, 0.91, 1.74]) {
    drum(p, brass, x, 0.5, 0.47, 0.022, 1)
    oval(p, brass, x, 1.0, 0.47, 0.035)
  }
}

function poolrooms(p, env) {
  // lane ropes, a ladder, towels, a ring and a sign or two
  for (const x of [-1.2, 1.2])
    for (let i = 0; i < 100; i++)
      oval(p, i % 12 < 2 ? red : i % 2 ? cream : 0x3a6a8a, x, 0.015, 3 - i * 0.16, 0.035, 0.035, 0.07)
  for (const z of [1.2, -7.8]) {
    for (const s of [-0.18, 0.18])
      tube(p, steel, 0.022, [-4.4, -0.4, z + s], [-4.4, 0.55, z + s], [-4.28, 0.85, z + s], [-4.12, 0.6, z + s])
    for (let k = 0; k < 3; k++) slab(p, steel, -4.38, 0.12 + k * 0.2, z, 0.1, 0.025, 0.36)
  }
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1,
      z = 2.2 - i * 3.6
    drum(p, steel, s * 4.42, 1.5, z, 0.012, 0.7, 'z')
    slab(p, [0xc9bfa8, 0x7f929a, 0xa8605a][i % 3], s * 4.4, 1.22, z, 0.04, 0.58, 0.5, 0.012)
  }
  for (const z of [-1.5, -9.6, -12.6]) type(p, 'DJUP 1,40 M', 0.9, 0.2, 4.4, 2.1, z, '#1d4b80', '#e7ece2').rotation.y = -PI / 2
  clock(p, -4.4, 2.6, -4.4, 0.34).rotation.y = PI / 2
  // drain slots and grout lines along the walls
  for (const s of [-1, 1]) {
    slab(p, 0xe7ede4, s * 4.42, 0.09, -22, 0.16, 0.09, 70, 0.02)
    slab(p, 0x2f6a70, s * 4.45, 0.62, -22, 0.02, 0.09, 70)
  }
  const ring = hoop(p, finish(0xd9a23a, 0.4), 0.7, 0.05, -3.4, 0.28, 0.09, 'y')
  env.tick.push((t) => {
    ring.position.set(0.7 + 0.12 * sin(t * 0.4), 0.05 + 0.008 * sin(t * 1.7), -3.4 - 0.15 * cos(t * 0.3))
    ring.rotation.z = t * 0.12
  })
}

function sauna(p) {
  // the stove with its stones
  const stove = node(p, -1.62, 0.73, -0.25)
  slab(stove, iron, 0, 0.2, 0, 0.44, 0.4, 0.44, 0.03)
  for (let k = 0; k < 4; k++) slab(stove, black, 0, 0.09 + k * 0.07, 0.224, 0.32, 0.025, 0.01)
  const rand = rng(5)
  for (let i = 0; i < 40; i++)
    oval(stove, [0x55524d, 0x6d6862, 0x3f3c39][i % 3], (rand() - 0.5) * 0.36, 0.42 + rand() * 0.11, (rand() - 0.5) * 0.36, 0.045 + rand() * 0.03, 0.035, 0.045).rotation.set(rand(), rand(), rand())
  light(stove, 0xff7a30, 0.5, 0, 0.3, 0.35)
  // pail, ladle, thermometer, whisk and towels
  bucket(p, 1.4, 0.73, -0.1, 0x8a6036)
  rod(p, oak, 0.013, [1.42, 0.86, -0.1], [1.66, 1.22, -0.14])
  oval(p, oak, 1.4, 0.85, -0.09, 0.05, 0.03, 0.05)
  const gauge = node(p, 1.36, 2.05, -0.7)
  drum(gauge, walnut, 0, 0, 0, 0.13, 0.035, 'z')
  drum(gauge, cream, 0, 0, 0.02, 0.1, 0.006, 'z')
  rod(gauge, red, 0.005, [0, 0, 0.028], [0.06, 0.055, 0.028])
  for (let i = 0; i < 9; i++) slab(gauge, black, 0.083 * sin(-2 + i * 0.5), 0.083 * cos(-2 + i * 0.5), 0.025, 0.006, 0.018, 0.002).rotation.z = 2 - i * 0.5
  const whisk = node(p, -1.42, 2.02, -0.66)
  for (let i = 0; i < 22; i++) rod(whisk, 0x5a4a2a, 0.004, [0, 0.14, 0], [0.16 * sin(i * 2.4) * rand(), -0.2 - rand() * 0.14, 0.04 * cos(i)])
  rod(whisk, 0x5a4a2a, 0.02, [0, 0.11, 0], [0, 0.3, -0.01])
  instances(whisk, new T.SphereGeometry(1, 8, 6), finish(0x5f7028, 0.9), 420, (o) => {
    const a = rand() * tau,
      r = Math.sqrt(rand())
    o.position.set(0.17 * r * cos(a), -0.19 + 0.19 * r * sin(a), 0.03 + (rand() - 0.5) * 0.09)
    o.scale.set(0.017, 0.028, 0.005)
    o.rotation.set(rand(), rand(), rand() * 3)
  })
  hoop(whisk, red, 0, 0.13, 0, 0.022, 0.008, 'y')
  // slats on the walls and benches
  for (const s of [-1, 1]) for (let y = 0.9; y < 3; y += 0.13) slab(p, 0x6a4326, s * 1.99, y, -0.1, 0.012, 0.012, 1.4)
  for (let z = -0.34; z < 0.4; z += 0.105) slab(p, 0x5a3720, 0, 0.732, z, 5, 0.003, 0.012)
  for (let z = 0.45; z < 1.4; z += 0.11) slab(p, 0x5a3720, 0, 0.276, z, 5, 0.003, 0.012)
  slab(p, walnut, -1.2, 0.77, 0.22, 0.42, 0.05, 0.2, 0.01)
}

function garage(p) {
  const rand = rng(6)
  // the tool board
  slab(p, 0x8a7350, -3.6, 1.9, -3.72, 2.6, 1.3, 0.04)
  for (let i = 0; i < 11; i++) {
    const x = -4.7 + i * 0.22,
      l = 0.22 + 0.03 * i
    rod(p, steel, 0.018, [x, 2.3, -3.68], [x, 2.3 - l, -3.68])
    hoop(p, steel, x, 2.33, -3.68, 0.035, 0.012)
  }
  for (let i = 0; i < 5; i++) {
    const x = -4.6 + i * 0.5
    rod(p, oak, 0.02, [x, 1.75, -3.68], [x, 1.35, -3.68])
    slab(p, iron, x, 1.77, -3.68, 0.14 + 0.03 * (i % 2), 0.06, 0.05, 0.01)
  }
  // shelves of cans and boxes
  for (const y of [1.2, 1.85, 2.5]) {
    slab(p, iron, 4.6, y, -3.5, 2.6, 0.04, 0.45)
    for (let x = 3.45; x < 5.8; x += 0.27) {
      if (rand() < 0.3) slab(p, [0x9a7246, 0x6a5a44][Math.floor(rand() * 2)], x, y + 0.13, -3.5, 0.23, 0.22, 0.3, 0.01)
      else {
        const h = 0.16 + rand() * 0.18
        drum(p, [0x9b291d, 0x23477a, 0x2f5a3a, 0xbbb9ae, 0xc59a2a][Math.floor(rand() * 5)], x, y + 0.02 + h / 2, -3.48, 0.09, h)
        drum(p, iron, x, y + 0.03 + h, -3.48, 0.04, 0.025)
      }
    }
  }
  for (const x of [3.3, 5.9]) slab(p, iron, x, 1.4, -3.5, 0.05, 2.8, 0.45)
  for (const [x, z, c] of [
    [-5.6, -2.9, 0x23477a],
    [-4.9, -3.1, 0x9b291d],
    [-5.7, -2.1, 0x2f3a3c],
  ])
    barrel(p, x, 0, z, c, 0.3, 0.9)
  notice(p, ['SERVICE', 'Kuopio Däck', 'Juni 2016', '1  2  3  4  5  6'], 1.7, 2.0, -3.68, 0.6, 0.8)
  type(p, 'RÖKNING FÖRBJUDEN', 1.5, 0.3, -1.3, 2.6, -3.66, '#9b291d', '#f0ece0')
  // extinguisher, rags, jerrycan, parts and spills on the floor
  drum(p, red, 2.4, 0.95, -3.6, 0.11, 0.55)
  tube(p, black, 0.015, [2.4, 1.25, -3.6], [2.55, 1.2, -3.55], [2.52, 0.9, -3.52])
  for (const [x, z, c] of [
    [1.9, 1.3, 0x7a3a2a],
    [-3.2, 0.6, 0x55664a],
  ])
    for (let i = 0; i < 6; i++) oval(p, c, x + 0.09 * sin(i * 2.4), 0.02, z + 0.07 * cos(i * 3), 0.12, 0.022, 0.1).rotation.y = i
  slab(p, 0x55664a, 2.9, 0.23, -2.2, 0.34, 0.45, 0.17, 0.03)
  crate(p, -3.9, 0, -2.6, 0.55, 0.3)
  crate(p, -3.85, 0.4, -2.62, 0.4, -0.2)
  bucket(p, 3.9, 0, -0.4)
  coil(p, -2.9, 0, 1.7, 0.3, 0x1d1d20)
  for (let i = 0; i < 60; i++) {
    const x = -2.6 + rand() * 5.5,
      z = 0.4 + rand() * 1.8
    hoop(p, i % 3 ? steel : iron, x, 0.006, z, 0.012 + rand() * 0.012, 0.005, 'y')
  }
  cone(p, 3.2, 1.8)
}

function station(p) {
  for (const z of [3, -8, -19]) {
    bin(p, -3.55, z, 0x55585a)
    const sheet = notice(p, ['TIDTABELL', '22.16  Helsingfors', '22.46  Kotka', '23.16  Lovisa'], -3.94, 1.55, z - 2.2, 0.8, 1.1)
    sheet.rotation.y = PI / 2
    slab(p, iron, -3.96, 1.55, z - 2.2, 0.02, 1.18, 0.88)
    const ad = picture(p, -3.93, 1.55, z - 4.4, 1.2, 0.85, Math.round(-z) % 3)
    ad.rotation.y = PI / 2
  }
  // ticket and snack machines
  for (const [z, c, words] of [
    [-1.6, 0x1d4b80, 'BILJETTER'],
    [-13.4, 0x7a2a28, 'KAFFE'],
  ]) {
    const m = node(p, -3.62, 0, z)
    slab(m, c, 0, 0.95, 0, 0.62, 1.9, 0.9, 0.04)
    type(m, words, 0.7, 0.16, 0.316, 1.72, 0, '#f2f2ec', '#20262c').rotation.y = PI / 2
    slab(m, lit(0x9fc4cc, 0.55), 0.315, 1.3, 0, 0.012, 0.42, 0.56)
    for (let i = 0; i < 12; i++) slab(m, steel, 0.318, 0.88 - Math.floor(i / 3) * 0.08, -0.12 + (i % 3) * 0.09, 0.012, 0.055, 0.065, 0.008)
    slab(m, black, 0.318, 0.38, 0, 0.012, 0.16, 0.42)
  }
  // trackside cables, conduits, emergency post and floor grime
  for (const y of [1.1, 1.25, 2.8]) rod(p, black, 0.022, [7.4, y, 12], [7.4, y, -60])
  instances(p, box, iron, 50, (o, i) => {
    o.position.set(7.41, 1.18, 12 - i * 1.5)
    o.scale.set(0.05, 0.34, 0.07)
  })
  rod(p, iron, 0.03, [6.9, -0.95, 12], [6.9, -0.95, -60])
  type(p, 'NÖDTELEFON', 0.62, 0.15, -3.93, 1.9, 0.6, '#f2f2ec', '#1f6a44').rotation.y = PI / 2
  slab(p, 0x1f6a44, -3.9, 1.5, 0.6, 0.12, 0.5, 0.34, 0.03)
  const rand = rng(3)
  instances(p, new T.CircleGeometry(1, 8).rotateX(-PI / 2), finish(0x3a3833, 0.6), 340, (o) => {
    o.position.set(-3.8 + rand() * 6.4, 0.008, 8 - rand() * 40)
    o.scale.setScalar(0.012 + rand() ** 4 * 0.05)
  }).castShadow = false
  papers(p, [-3.3, 2, -9, 3], 6, { y: 0.008, w: 0.14, h: 0.2 })
}

function spiral(p, env) {
  // portraits down the well, lamps between them
  for (let i = 0; i < 26; i++) {
    const a = i * 2.05 + 1.2,
      y = -1.2 - i * 1.5
    const at = node(p, 2.95 * sin(a), y, 2.95 * cos(a))
    at.rotation.y = a + PI
    picture(at, 0, 0, 0, 0.55, 0.42, i)
    if (i % 3 === 0) sconce(at, 0.62, 0, 0.01)
  }
  // things that went over the rail with him
  const rand = rng(17)
  const loose = range(46, (i) => {
    const q = node(p)
    if (i < 34) slab(q, i % 3 ? 0xe9e3d2 : 0xc9bfa8, 0, 0, 0, 0.14, 0.003, 0.2)
    else if (i < 40) slab(q, i % 2 ? 0x7a2a28 : 0x23477a, 0, 0, 0, 0.17, 0.045, 0.23, 0.01)
    else oval(q, 0x8a6036, 0, 0, 0, 0.055, 0.035, 0.14)
    return { q, a: rand() * tau, r: 0.3 + rand() * 0.66, y: -1 - rand() * 24, w: 0.6 + rand() * 2 }
  })
  env.tick.push((t) =>
    loose.forEach(({ q, a, r, y, w }, i) => {
      q.position.set(r * sin(a + t * 0.2), y - ((t * w) % 5), r * cos(a + t * 0.2))
      q.rotation.set(t * w + i, i, t * w * 0.6)
    }),
  )
}

function lift(p, env) {
  const rand = rng(21)
  // a kick sled, a suitcase, skis and a bench that have been waiting a while
  const sled = node(p, 2.65, 0, -0.5)
  sled.rotation.y = -0.5
  for (const s of [-0.24, 0.24]) {
    tube(sled, iron, 0.012, [s, 0.02, -0.8], [s, 0.02, 0.45], [s, 0.08, 0.62], [s, 0.2, 0.68])
    rod(sled, oak, 0.022, [s, 0.03, 0], [s, 0.92, -0.08])
    rod(sled, oak, 0.018, [s, 0.03, 0.3], [s, 0.42, 0.26])
  }
  for (let i = 0; i < 4; i++) slab(sled, oak, 0, 0.44, 0.12 + i * 0.09, 0.52, 0.025, 0.07)
  rod(sled, oak, 0.022, [-0.3, 0.93, -0.085], [0.3, 0.93, -0.085])
  slab(p, 0x6a3a26, -2.25, 0.24, 0.45, 0.66, 0.44, 0.22, 0.05).rotation.y = 0.3
  for (const s of [-0.16, 0.16]) slab(p, black, -2.25 + s, 0.25, 0.46, 0.05, 0.46, 0.24, 0.01).rotation.y = 0.3
  for (const s of [-0.06, 0.08]) rod(p, 0x9b291d, 0.026, [-1.55 + s, 0.02, 0.45], [-1.36 + s, 1.78, 0.18])
  bench(p, -4.1, -1.6, 0.5)
  const drift = surfaceMat(0xe4edfc, 'powder', 4, 0.97, 0.03)
  oval(p, drift, -4.1, 0.5, -1.62, 0.92, 0.045, 0.22).rotation.y = 0.5
  // a leaning snow fence and footprints leading up to the doors
  for (let i = -46; i <= 46; i++) {
    if (Math.abs(i) < 5) continue
    const x = i * 0.34
    rod(p, 0x7a5a3a, 0.02, [x, 0, -5 - 0.6 * sin(i * 0.21)], [x + 0.06 * sin(i * 3), 0.86 + 0.08 * sin(i * 5), -5 - 0.6 * sin(i * 0.21)])
  }
  instances(p, new T.CircleGeometry(1, 12).rotateX(-PI / 2), finish(0x93a0b4, 1), 34, (o, i) => {
    o.position.set(1.6 + 0.12 * (i % 2 ? 1 : -1) + i * 0.09 * sin(i * 0.05), 0.006, 1.3 + i * 0.34)
    o.scale.set(0.075, 1, 0.13)
  }).castShadow = false
  for (let i = 0; i < 60; i++) {
    const x = (rand() - 0.5) * 30,
      z = -2 - rand() * 14
    if (Math.abs(x) > 2.2) oval(p, drift, x, -0.06, z, 0.4 + rand(), 0.08 + rand() * 0.12, 0.3 + rand() * 0.5)
  }
  stones(p, [-9, 9, -12, -5.6], 90, { r: 0.09, color: 0x55504a })
  const flakes = new T.BufferGeometry()
  flakes.setAttribute('position', new T.BufferAttribute(new Float32Array(2600 * 3), 3))
  const snow = new T.Points(flakes, new T.PointsMaterial({ color: 0xf4f6ff, size: 0.024, transparent: true, depthWrite: false }))
  snow.frustumCulled = false
  p.add(snow)
  env.tick.push((t) => {
    const at = flakes.attributes.position
    for (let i = 0; i < 2600; i++)
      at.setXYZ(
        i,
        ((i * 0.618) % 1) * 18 - 9 + 0.2 * sin(t + i),
        5 - ((t * (0.35 + 0.2 * ((i * 0.37) % 1)) + i * 0.0191) % 5),
        ((i * 0.414) % 1) * 18 - 8,
      )
    at.needsUpdate = true
  })
}

// The server halls: raised floor, cable trays, labels and a crash cart or two.
function hall(p, odd) {
  const seams = finish(0x6f7479, 0.4)
  for (let x = -27; x <= 27; x += 1.34) if (!odd || Math.abs(x) < 1.5) slab(p, seams, x, 0.003, -47, 0.008, 0.002, 140)
  for (let z = 22; z > -110; z -= 1.34) slab(p, seams, 0, 0.0035, z, odd ? 3 : 54, 0.002, 0.008)
  instances(p, box, finish(0x3f464c, 0.6), odd ? 560 : 0, (o, i) => {
    // vent slots in the middle of every fourth tile
    const n = Math.floor(i / 14)
    o.position.set(-0.45 + (i % 14) * 0.07, 0.005, 9 - n * 2.68)
    o.scale.set(0.028, 0.002, 0.5)
  })
  for (const s of odd ? [-1, 1] : [-4, -2, 2, 4]) {
    const x = odd ? s * 0.55 : s * 3.11
    const y = odd ? 3.02 : 3.5
    for (const dx of [-0.18, 0.18]) rod(p, steel, 0.014, [x + dx, y, 20], [x + dx, y, -70])
    for (let z = 20; z > -70; z -= 0.5) slab(p, steel, x, y, z, 0.36, 0.012, 0.035)
    ;[0xc8902b, 0x2358a2, 0x23282c].forEach((c, k) => rod(p, c, 0.022, [x - 0.08 + k * 0.08, y + 0.035, 20], [x - 0.08 + k * 0.08, y + 0.035, -70]))
  }
  if (odd) {
    for (const s of [-1, 1]) {
      slab(p, 0xc9a13a, s * 0.93, 0.004, -20, 0.06, 0.003, 70)
      for (let i = 0; i < 8; i++) {
        const z = 8 - i * 6.7
        type(p, `RAD ${'ABCDEFGH'[i]}${s < 0 ? 1 : 2}`, 0.42, 0.13, s * 0.955, 2.64, z, '#20262c', '#e4ddca').rotation.y = (-s * PI) / 2
      }
    }
    return
  }
  for (const [x, z] of [
    [-3.2, 6],
    [4.6, 1],
    [1.4, -6],
  ]) {
    const cart = node(p, x * 0.97, 0, z)
    for (const y of [0.3, 0.92]) slab(cart, 0x3a3d40, 0, y, 0, 0.55, 0.035, 0.45)
    for (const a of [-0.25, 0.25]) for (const b of [-0.2, 0.2]) rod(cart, steel, 0.015, [a, 0.04, b], [a, 0.92, b])
    slab(cart, black, 0, 1.18, -0.05, 0.46, 0.3, 0.03, 0.01)
    slab(cart, lit(0x6fd0a0, 0.6), 0, 1.18, -0.03, 0.42, 0.26, 0.006)
    slab(cart, black, 0, 0.95, 0.1, 0.36, 0.02, 0.14)
  }
  const rand = rng(4)
  for (let i = 0; i < 26; i++) {
    const s = 0.28 + rand() * 0.2
    slab(p, 0x9a7246, -13 + rand() * 24, s / 2, 12 + rand() * 5, s, s, s, 0.01).rotation.y = rand() * 3
  }
  for (let i = -4; i <= 4; i++) {
    drum(p, red, i * 3.11, 0.3, 12.4, 0.09, 0.5)
    drum(p, black, i * 3.11, 0.6, 12.4, 0.03, 0.1)
  }
}

export const indoors = {
  letters,
  lobster,
  seal,
  chamber,
  maquette,
  clip,
  counter,
  poolrooms,
  sauna,
  garage,
  station,
  spiral,
  lift,
  racks: (p) => hall(p, false),
  pulse: (p) => hall(p, true),
}
