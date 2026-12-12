// The driver from the intro film passes Googol's data centre. His opinion of it is out of the window all the way.
import { buildCar } from '../../intro/gfx/car.js'
import { buildDriver } from '../../intro/gfx/driver.js'
import { mood } from '../art/dream.js'
import { highway } from '../art/transport.js'
import { spruceGeometry, conifer } from '../art/trees.js'
import { birch } from '../art/weather.js'
import { shot, node, slab, drum, rod, form, light, lit, finish, instances, mist, range } from '../art/workshop.js'
import { T, V, PI, tau, sin, cos, E, mix, rng, black, cream, iron, steel } from '../art/workshop.js'

const box = new T.BoxGeometry()
const YARD = -44
const aimAt = V(0, 9, YARD + 12)

// The game's data centre (src/assets/buildings/dataCentre.js) at full size, with its details.
function dataCentre(p) {
  const g = node(p, 0, 0, YARD)
  const wall = finish(0xc3c9cc, 0.55, 0.15),
    dark = finish(0x525c62, 0.6, 0.2),
    trim = finish(0x99a2a6, 0.5, 0.3)
  slab(g, wall, 0, 7.5, 0, 72, 15, 26)
  slab(g, dark, 0, 1.6, 0, 72.2, 3.2, 26.2)
  slab(g, trim, 0, 15.3, 0, 72.8, 0.8, 26.8)
  slab(g, wall, 8, 6, -24, 54, 12, 24)
  slab(g, trim, 8, 12.3, -24, 54.8, 0.7, 24.8)
  // standing seams, louvres, doors and downpipes
  instances(g, box, finish(0xb1b8bb, 0.5, 0.2), 143, (o, i) => {
    o.position.set(i * 0.5 - 35.5, 9.1, 13.02)
    o.scale.set(0.06, 11.6, 0.06)
  })
  for (const x of [-30, -22, 18, 26]) {
    slab(g, dark, x, 6.2, 13.06, 5.4, 3.4, 0.14)
    instances(g, box, trim, 12, (o, i) => {
      o.position.set(x, 4.7 + i * 0.27, 13.2)
      o.scale.set(5.2, 0.07, 0.2)
      o.rotation.x = 0.5
    })
  }
  for (const x of [-12, -4, 4]) {
    slab(g, trim, x, 2.1, 13.16, 4, 4.2, 0.16)
    for (let i = 0; i < 8; i++) slab(g, dark, x, 0.4 + i * 0.5, 13.26, 3.8, 0.04, 0.04)
  }
  for (const x of [-35, 12, 35]) drum(g, trim, x, 7.5, 13.2, 0.14, 15)
  slab(g, lit(0x8cc4ee, 1.1), 0, 3.4, 13.14, 71, 0.1, 0.06)
  // the sign: letters drawn as in the game, standing out from the wall
  const ring = (a0, a1) => {
    const s = new T.Shape()
    s.absarc(0, 0, 1, a0, a1, false)
    s.absarc(0, 0, 0.58, a1, a0, true)
    return s
  }
  const bar = (x0, y0, x1, y1) => new T.Shape([V(x0, y0), V(x1, y0), V(x1, y1), V(x0, y1)])
  const O = { w: 2, at: 1, shapes: [ring(0, tau)] },
    G = { w: 2, at: 1, shapes: [ring(0.75, tau), bar(0.1, -0.2, 1, 0.2)] },
    L = { w: 1.3, at: 1, shapes: [bar(-1, -1, -0.58, 1), bar(-1, -1, 0.3, -0.6)] }
  const sign = node(g, 0, 10.4, 13.1)
  sign.scale.setScalar(2.7)
  let x = -6.4
  for (const [l, c] of [
    [G, 0x3f74c9],
    [O, 0xc2412f],
    [O, 0xd9a521],
    [G, 0x3f74c9],
    [O, 0x3a8a4c],
    [L, 0xc2412f],
  ]) {
    const geo = new T.ExtrudeGeometry(l.shapes, { depth: 0.2, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 40 })
    form(sign, geo, finish(c, 0.35, 0, { emissive: c, emissiveIntensity: 0.22 }), x + l.at, 0, 0)
    x += l.w + 0.3
  }
  // cooling on the roof
  const fans = []
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) {
      const unit = node(g, i * 8.4 - 29.4, 15.7, s * 6)
      slab(unit, trim, 0, 1.6, 0, 6.6, 3.2, 5)
      for (let j = 0; j < 7; j++) slab(unit, dark, 0, 0.6 + j * 0.36, 2.52, 6.2, 0.1, 0.06)
      for (const k of [-1.6, 1.6]) {
        drum(unit, black, k, 3.3, 0, 1.35, 0.3)
        const f = node(unit, k, 3.5, 0)
        for (let b = 0; b < 4; b++) slab(f, steel, 0, 0, 0, 2.5, 0.04, 0.3).rotation.y = (b * PI) / 4
        fans.push(f)
      }
    }
  for (const z of [-11, 0.4]) rod(g, steel, 0.28, [-34, 16.4, z], [34, 16.4, z])
  // generators, transformers and the power line
  for (let i = 0; i < 4; i++) {
    const n = node(g, -47, 0, 8 - i * 7)
    slab(n, 0x46535c, 0, 2, 0, 11, 4, 4)
    for (let j = 0; j < 9; j++) slab(n, black, -4 + j, 2, 2.03, 0.6, 2.4, 0.04)
    drum(n, iron, -4, 5.4, 0, 0.35, 3.4)
    slab(n, steel, 0, 0.1, 0, 12, 0.2, 5)
  }
  for (const [tx, tz] of [
    [46, 4],
    [46, -6],
    [56, 4],
  ]) {
    slab(g, 0x5d686d, tx, 2.2, tz, 5, 4, 4)
    for (let i = 0; i < 7; i++) slab(g, 0x4c575c, tx - 2.1 + i * 0.7, 2.2, tz + 2.4, 0.14, 3.2, 0.9)
    for (const k of [-1.4, 0, 1.4]) for (let j = 0; j < 5; j++) drum(g, 0x7a4a38, tx + k, 4.4 + j * 0.28, tz, 0.26 - 0.1 * (j % 2), 0.16)
  }
  // the fence
  slab(g, 0x8d8a84, 0, 0.12, 22, 130, 0.24, 0.4)
  instances(g, box, steel, 53, (o, i) => {
    o.position.set(i * 2.5 - 65, 1.3, 22)
    o.scale.set(0.07, 2.6, 0.07)
  })
  const mesh = finish(0xa2abac, 0.6, 0.4, { transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })
  slab(g, mesh, 0, 1.35, 22, 130, 2.3, 0.01).castShadow = false
  for (const y of [0.3, 2.55, 2.75]) rod(g, steel, 0.018, [-65, y, 22], [65, y, 22])
  for (const px of [-60, -20, 20, 60]) {
    drum(g, steel, px, 4, 21, 0.09, 8)
    slab(g, iron, px, 8, 20.4, 0.4, 0.12, 1.3)
  }
  slab(g, 0x6c6f70, 0, 0.04, 17, 132, 0.08, 9)
  return fans
}

function driveBy(env) {
  const p = env.set('clear', 'field', 62, 150)
  mood(env, 'sunny', 0.0022)
  env.noDOF = true
  highway(p)
  const fans = dataCentre(p)
  const rand = rng(31)
  instances(p, spruceGeometry(4), conifer, 260, (o, i) => {
    o.position.set((i % 2 ? 1 : -1) * (72 + rand() * 120), 0, -22 - rand() * 80)
    o.scale.setScalar(9 + 9 * rand())
    o.rotation.y = rand() * 6
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
  for (let i = -8; i < 9; i++) birch(p, i * 14 + 4 * sin(i * 3), 13 + 4 * cos(i * 5), 9 + sin(i))
  for (const s of [-1, 1])
    instances(p, box, cream, 40, (o, i) => {
      o.position.set(i * 8 - 160, 0.5, s * 5)
      o.scale.set(0.1, 1, 0.1)
    })
  const steam = range(40, () => mist(p, 0xd5d8d8, 0, 0, 0, 1, 1, 0.1))

  const car = buildCar({ env: null })
  p.add(car)
  const { cabin, steerPivot, spots, mats, body } = car.userData
  for (const s of spots) s.removeFromParent()
  mats.head_l.emissiveIntensity = 1
  // his window is down
  body.traverse((o) => {
    if (o.material !== mats.glass || o.geometry.index || o.geometry.attributes.position.count < 600) return
    const a = o.geometry.attributes.position,
      kept = []
    for (let i = 0; i < a.count; i += 3) {
      const z = (a.getZ(i) + a.getZ(i + 1) + a.getZ(i + 2)) / 3,
        x = (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3
      const side = z < -0.6 && x > -1.2 && x < 0.22
      if (!side) for (let k = 0; k < 3; k++) kept.push(a.getX(i + k), a.getY(i + k), a.getZ(i + k))
    }
    o.geometry = new T.BufferGeometry()
    o.geometry.setAttribute('position', new T.Float32BufferAttribute(kept, 3))
    o.geometry.computeVertexNormals()
  })
  const driver = buildDriver({ env: null })
  driver.position.set(0.1, 0.03, -0.1)
  cabin.add(driver)
  const { head, handL } = driver.userData
  // The same hand, closed, with one finger left up. +x runs along the finger, +y is the back of the hand.
  const skin = handL.children[0].material
  handL.children.forEach((c, i) => (c.visible = i === handL.children.length - 1))
  const cuff = handL.children.at(-1)
  cuff.position.x -= 0.022
  const fist = node(handL)
  const digit = (r, path) => {
    const line = new T.CatmullRomCurve3(path.map((q) => V(...q)))
    form(fist, new T.TubeGeometry(line, 24, r, 14), skin)
    for (const q of [path[0], path.at(-1)]) form(fist, new T.SphereGeometry(r, 14, 10), skin, ...q)
  }
  const palm = form(fist, new T.SphereGeometry(1, 28, 20), skin)
  palm.scale.set(0.046, 0.018, 0.04)
  form(fist, new T.CapsuleGeometry(0.023, 0.04, 6, 14).rotateZ(PI / 2), skin, -0.045, 0, 0)
  for (const [i, z] of [-0.03, -0.0105, 0.0105, 0.029].entries()) {
    if (i === 2) digit(0.0098, [[0.034, 0.005, z], [0.066, 0.007, z], [0.098, 0.006, z], [0.126, 0.003, z]])
    else digit(0.0098, [[0.03, 0.006, z], [0.052, 0.003, z], [0.056, -0.016, z], [0.036, -0.027, z], [0.014, -0.023, z]])
  }
  digit(0.0108, [[-0.012, -0.008, 0.038], [0.016, -0.024, 0.043], [0.036, -0.036, 0.022], [0.034, -0.038, -0.002]])
  const nail = form(fist, new T.SphereGeometry(1, 12, 8), finish(0xe3b5a0, 0.35), 0.127, 0.0105, 0.0105)
  nail.scale.set(0.0075, 0.0022, 0.0062)
  fist.traverse((o) => {
    o.castShadow = o.receiveShadow = true
  })
  light(body, 0xfff0dc, 0.25, 0.3, 1.15, 0.2)

  const target = V(),
    up = V(),
    side = V(),
    back = V(),
    basis = new T.Matrix4()
  const reachOut = V()
  return (cam, u, t) => {
    const x = -62 + 126 * u
    const z = -1.85
    for (const [i, f] of fans.entries()) f.rotation.y = t * 9 + i
    steam.forEach((m, i) => {
      const a = (i / 40 + t * 0.09) % 1
      m.position.set(((i * 13) % 16) * 4.2 - 31 + 6 * a, 20 + 11 * a, YARD + (i % 2 ? 6 : -6))
      m.scale.setScalar(2 + 6 * a)
      m.material.opacity = 0.1 * (1 - a) * Math.min(1, a * 6)
    })
    const pose = {
      pos: [x, 0.07 + 0.006 * sin(t * 7), z],
      yaw: 0.004 * sin(t * 0.9),
      roll: 0.006 * sin(t * 2.3),
      pitch: 0.004 * sin(t * 3.1),
      steer: 0.012 * sin(t * 1.3),
      spin: x / 0.34,
    }
    car.userData.update(pose, { rpm: 2600, kmh: 48 })
    // Before the phone comes out in the intro his right hand is on the wheel; stay there.
    const still = 3 + 2 * sin(t * 0.35)
    // Where the data centre is, seen from the car: ahead, abeam, then behind.
    target.copy(aimAt).sub(V(x - 0.4, 1.35, z - 1)).normalize()
    reachOut.set(-0.4 + 0.06 * target.x, 1.13 + 0.006 * sin(t * 6.3), -0.885)
    driver.userData.update(still, { steerPivot, accelKick: 0, reachOut })
    up.set(0.42 * target.x, 1, 0.5 * target.z).normalize()
    back.copy(target).addScaledVector(up, -target.dot(up)).normalize()
    side.crossVectors(up, back)
    handL.quaternion.setFromRotationMatrix(basis.makeBasis(up, back, side))
    const yaw = Math.atan2(-target.z, target.x)
    head.rotation.y = Math.min(1.25, yaw * 0.85) + 0.03 * sin(t * 1.1)
    head.rotation.z = 0.06
    const rel = (a, b, fov, roll = 0) =>
      shot(cam, [x + a[0], a[1], z + a[2]], [x + b[0], b[1], z + b[2]], fov, roll)
    if (u < 0.27) {
      const k = u / 0.27
      rel([-4.4 + 0.9 * k, 1.62, -1.7 - 0.15 * k], [3.8, 1.8, -3 - 0.5 * k], 46)
    } else if (u < 0.52) {
      const k = (u - 0.27) / 0.25
      rel([0.22 - 0.05 * k, 0.93, 0.44], [-0.36, 1.16, -1], 54)
    } else if (u < 0.77) {
      const k = (u - 0.52) / 0.25
      rel([1.5 - 0.2 * k, 1.44, -0.25 - 0.2 * k], [-0.6, 1.62, -2], 45)
    } else {
      const k = E(u, 0.77, 1)
      shot(cam, [72, 1.9 + 0.7 * k, 4.6], [mix(34, 50, k), 4.8 - 2.7 * k, -12 + 8 * k], 38)
    }
  }
}
export const googol = (env, id) => (id === 'googol' ? driveBy(env) : undefined)
