// The refinery's lecture hall, full of white helmets seen from behind. One seat in front is free, and it has a sign on it.
// As we come down the aisle they turn round, row by row.
import { T, V, PI, sin, rng, range, slab, drum, rod, oval, tube, bitmap, finish, light, E, mix } from '../../trailer/art/workshop.js'
import { stage, look, rail, hand, spot, glassOfWater, lathe, form } from '../art/stage.js'
import { skin, wood, cloth } from '../art/skin.js'
import { mould } from '../art/many.js'
import { crown, shell, overall } from './ringen.js'

const ROWS = 8, SIDE = 6, FRONT = -4.4, PITCH = 1.06, STEP = 0.24
const rowZ = (j) => FRONT + j * PITCH, floor = (j) => Math.max(0, j) * STEP
const seatX = (i) => (i < SIDE ? -1 : 1) * (0.98 + 0.64 * (i % SIDE))
const free = 0

function hall(p, dressStage) {
  const back = rowZ(ROWS) + 1.5, wide = 5.6
  const step = skin({ color: 0x39302a, rough: 0.92, high: 'float high(vec3 p,vec2 q){return .0012*vn(p*300.);}', fine: 0.003, paint: 'c*=.7+.5*vn(p*160.)*(.7+.5*fb(p*3.));' })
  for (let j = 0; j <= ROWS; j++) slab(p, step, 0, floor(j) - 0.4, rowZ(j) + (j === ROWS ? 0.9 : 0), 2 * wide, 0.8, j === ROWS ? 2.9 : PITCH + 0.001)
  slab(p, step, 0, -0.41, FRONT - 2.6, 2 * wide, 0.8, 4.4)
  // a strip of brass on every step of the aisle, and a small lamp
  const brass = finish(0xb58a45, 0.3, 0.9), glow = new T.MeshBasicMaterial({ color: new T.Color(3.4, 2.1, 0.9) })
  for (let j = 1; j <= ROWS; j++) {
    slab(p, brass, 0, floor(j) + 0.002, rowZ(j) - PITCH / 2 + 0.02, 1.2, 0.006, 0.045)
    for (const s of [-1, 1]) form(p, new T.PlaneGeometry(0.05, 0.02), glow, s * 0.5, floor(j) - 0.1, rowZ(j) - PITCH / 2 - 0.004).rotation.y = PI
  }
  const board = wood(0x8a5a30, { along: 'y', across: 'z', width: 0.19, rough: 0.42, sheen: 0.2, gap: 0.008 }), board2 = wood(0x8a5a30, { along: 'y', across: 'x', width: 0.19, rough: 0.42, sheen: 0.2, gap: 0.008 })
  for (const s of [-1, 1]) {
    slab(p, board, s * wide, 2.6, 0, 0.1, 6.4, 24)
    for (let z = -6; z < back; z += 2.2) {
      const a = lathe(p, finish(0xe8d8b8, 0.7, 0, { emissive: 0xffb868, emissiveIntensity: 1.3 }), s * (wide - 0.1), 2.6 + 0.24 * Math.max(0, z - FRONT), z, [[0.05, 0], [0.1, 0.24]], 32)
      a.castShadow = false
      light(p, 0xffb060, 1.5, s * (wide - 0.35), 2.9 + 0.24 * Math.max(0, z - FRONT), z)
    }
  }
  slab(p, board2, 0, 3, FRONT - 4.6, 2 * wide, 7, 0.1)
  slab(p, board2, 0, 3, back, 2 * wide, 7, 0.1)
  slab(p, finish(0x2c2622, 0.95), 0, 5.7, 0, 2 * wide, 0.1, 24)
  for (let z = -7; z < back; z += 1.5) slab(p, wood(0x6b4424, { along: 'x', across: 'y' }), 0, 5.5, z, 2 * wide, 0.36, 0.09)
  if (dressStage) return dressStage(p)
  // the stage: a lectern, a screen
  const sz = FRONT - 3.2
  slab(p, wood(0x7a4e2a, { along: 'x', across: 'z', width: 0.14, rough: 0.35 }), 0, 0.17, sz - 0.2, 7.6, 0.34, 2.4)
  slab(p, wood(0x5a3318, { along: 'y', across: 'x', rough: 0.4 }), 1.9, 0.88, sz + 0.1, 0.62, 1.1, 0.44, 0.01)
  slab(p, wood(0x5a3318, { along: 'x', across: 'z', rough: 0.4 }), 1.9, 1.46, sz + 0.1, 0.72, 0.04, 0.54, 0.01).rotation.x = -0.25
  tube(p, finish(0x111111, 0.5), 0.007, [1.9, 1.48, sz - 0.05], [1.9, 1.7, sz - 0.06], [1.88, 1.79, sz - 0.14])
  oval(p, finish(0x1a1a1a, 0.7), 1.87, 1.8, sz - 0.17, 0.02, 0.02, 0.034)
  const words = bitmap(1024, 512, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6)
    g.addColorStop(0, '#fff4da')
    g.addColorStop(1, '#a8916a')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#2a2620'
    c.textAlign = 'center'
    c.font = '600 92px Rubik'
    c.fillText('VÄLKOMMEN', w / 2, 220)
    c.fillText('TILL FAMILJEN', w / 2, 334)
  })
  const screen = form(p, new T.PlaneGeometry(3.7, 1.85), new T.MeshBasicMaterial({ map: words, color: new T.Color(1.25, 1.18, 1.0) }), -0.5, 2.35, FRONT - 4.52)
  screen.castShadow = false
  light(p, 0xffeccb, 26, -0.5, 2.3, FRONT - 3.4)
}
const seat = mould((g) => {
  const velvet = cloth(0x6b1512, { weave: 520, own: true }), iron = finish(0x1d1f20, 0.5, 0.5), oak = finish(0x6b4122, 0.45)
  slab(g, velvet, 0, 0.43, 0.02, 0.5, 0.1, 0.46, 0.04)
  slab(g, velvet, 0, 0.76, 0.26, 0.5, 0.6, 0.09, 0.04).rotation.x = 0.12
  slab(g, oak, 0, 0.74, 0.315, 0.54, 0.62, 0.02, 0.008).rotation.x = 0.12
  for (const s of [-1, 1]) {
    slab(g, iron, s * 0.29, 0.31, 0.08, 0.03, 0.62, 0.3, 0.01)
    slab(g, oak, s * 0.29, 0.635, 0.02, 0.055, 0.03, 0.42, 0.012)
  }
})

function workers(p, count) {
  const skinTone = finish(0xb08a72, 0.7), white = finish(0xf2eee4, 0.25), pupil = finish(0x0c0908, 0.15), band = finish(0xd9d6a0, 0.35, 0.1)
  const bodies = mould((g) => {
    const t = lathe(g, overall, 0, 0, 0, [[0.17, 0.46], [0.19, 0.6], [0.18, 0.8], [0.215, 0.98], [0.205, 1.08], [0.13, 1.16], [0.066, 1.2]], 36)
    t.scale.z = 0.62
    lathe(g, band, 0, 0, 0, [[0.196, 0.83], [0.2, 0.88]], 36).scale.z = 0.64
    drum(g, skinTone, 0, 1.22, 0, 0.055, 0.1)
    for (const s of [-1, 1]) tube(g, overall, 0.055, [s * 0.2, 1.08, 0], [s * 0.255, 0.86, -0.02], [s * 0.2, 0.7, -0.14], [s * 0.1, 0.64, -0.24])
  })(p, count, () => {})
  // (a head looks along -z; under the helmet there is a face, but no more than that)
  const heads = mould((g) => {
    oval(g, skinTone, 0, 0.09, 0, 0.078, 0.112, 0.092)
    oval(g, skinTone, 0, 0.066, -0.094, 0.0135, 0.022, 0.02)
    for (const s of [-1, 1]) {
      oval(g, skinTone, s * 0.078, 0.085, 0.005, 0.012, 0.026, 0.017)
      // eyes that are wide open
      oval(g, white, s * 0.031, 0.093, -0.0775, 0.0165, 0.0135, 0.012)
      oval(g, pupil, s * 0.03, 0.093, -0.0865, 0.0066, 0.0072, 0.0042)
    }
    oval(g, pupil, 0, 0.026, -0.0765, 0.021, 0.0022, 0.006)
    const hat = form(g, crown, shell(0xeeece2, 0.12), 0, 0.158, -0.002)
    hat.rotation.y = PI
    hat.scale.setScalar(0.95)
  })(p, count, () => {})
  return { bodies, heads }
}

export function aulan(audience = workers, dressStage) {
  const set = stage(0x1a130e, 0.012)
  const { world: p } = set
  Object.assign(set, { middle: V(0, 2.6, 0), ambient: 0.85, exposure: 1.25, bloom: 0.16, corners: 1, live: true })
  hall(p, dressStage)
  const seats = range(ROWS * SIDE * 2, (i) => [i % (SIDE * 2), Math.floor(i / (SIDE * 2))])
  seat(p, seats.length, (o, n) => {
    const [i, j] = seats[n]
    o.position.set(seatX(i), floor(j), rowZ(j))
  })
  // everybody but one
  const folk = seats.filter(([i, j]) => !(j === 0 && i === free)), rand = rng(7)
  const each = folk.map(() => [rand(), rand(), rand(), rand()])
  const { bodies, heads } = audience(p, folk.length)

  // the free seat: a helmet waits on it, a sign, and the glass on the arm
  const fx = seatX(free), fz = rowZ(0)
  const sign = form(p, new T.PlaneGeometry(0.27, 0.19), finish(0xffffff, 0.8, 0, { side: T.DoubleSide, map: bitmap(512, 360, (c, w, h) => {
    c.fillStyle = '#efe6cc'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#9b2a1f'
    c.lineWidth = 12
    c.strokeRect(20, 20, w - 40, h - 40)
    c.fillStyle = '#2a2620'
    c.textAlign = 'center'
    c.font = '600 58px Rubik'
    c.fillText('RESERVERAD', w / 2, 158)
    c.font = '600 96px Rubik'
    c.fillText('DIG', w / 2, 276)
  }) }), fx, 0.83, fz + 0.195)
  sign.rotation.set(0.12, PI, 0.03, 'YXZ')
  for (const s of [-1, 1]) rod(p, finish(0xcfc5a8, 0.8), 0.0018, [fx + s * 0.11, 0.92, fz + 0.195], [fx + s * 0.16, 1.08, fz + 0.28])
  glassOfWater(p, fx + 0.29, 0.65, fz - 0.08)

  const key = spot(p, 0xffe2b4, 130, [0.4, 5.2, FRONT - 3.4], [fx * 0.6, 0.7, fz + 0.4], 0.42, { blur: 0.9, shadow: 4096 })
  key.shadow.camera.near = 1
  const wash = spot(p, 0xffcf98, 46, [0, 5.3, 3.4], [0, 0.9, -2.5], 0.85, { blur: 1, shadow: 4096 })
  wash.shadow.camera.near = 1
  const top = floor(ROWS)
  const eye = rail([0, top + 1.45, rowZ(ROWS) + 0.5], [0, floor(6) + 1.4, rowZ(6)], [0, floor(3) + 1.38, rowZ(3)], [0.03, 1.5, rowZ(0) - 0.2], [-0.12, 1.42, rowZ(0) - 1.7])
  const way = (u) => mix(u, E(u, 0, 0.92), 0.7)
  // when the camera is nearly at a row, it turns (the last ones not until they have been seen from behind)
  const turnAt = range(ROWS, (j) => {
    for (let k = 0; k <= 1; k += 0.004) if (eye(way(k))[2] < rowZ(j) + 4.1) return Math.max(k * 6.75, 0.75 + 0.2 * (ROWS - 1 - j))
    return 6
  })
  const near = light(p, 0xffdcb0, 1.1)
  set.pose = (cam, u, s) => {
    const k = way(u), from = eye(k)
    near.position.set(from[0], from[1] + 0.25, from[2])
    const place = (n) => {
      const [i, j] = folk[n], [a, b] = each[n], x = seatX(i) + 0.02 * (a - 0.5), z = rowZ(j) + 0.06
      const t0 = turnAt[j] + 0.16 * a, go = E(s, t0, t0 + 0.42 + 0.12 * b)
      let to = Math.atan2(-(from[0] - x), -(from[2] - z))
      // round over the shoulder nearest the aisle
      if (i < SIDE && to > 0) to -= 2 * PI
      if (i >= SIDE && to < 0) to += 2 * PI
      return { x, y: floor(j) + 0.03 * (b - 0.5), z, yaw: to * go, go, a, b }
    }
    bodies((o, n) => {
      const q = place(n)
      o.position.set(q.x, q.y, q.z)
      o.rotation.y = Math.max(-0.75, Math.min(0.75, q.yaw * 0.34))
    })
    heads((o, n) => {
      const q = place(n)
      o.position.set(q.x, q.y + 1.255, q.z)
      o.rotation.set(-0.04 + 0.03 * sin(q.b * 9) + q.go * 0.12, Math.max(-2.75, Math.min(2.75, q.yaw)) + 0.06 * (q.a - 0.5), 0, 'YXZ')
    })
    // down the aisle looking at the screen, and at the end round to face them
    const turn = E(u, 0.62, 0.84), a = mix(0, -PI * 0.985, turn), down = mix(-0.16, -0.17, turn)
    look(cam, from, [from[0] + sin(a), from[1] + down, from[2] - Math.cos(a)], mix(46, 50, turn), { sharp: mix(4, 1.8, turn), aperture: 0.0005 })
    hand(cam, s, 1.2)
  }
  return set
}
