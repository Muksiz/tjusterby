// The model itself, one long table in a museum: the ship, the bath, the furnace, the tower, the cracker, the sulphur and the road
// back. x goes with the oil, y is up and z towards the visitor. The furnace and the tower are those the player stands before in
// the game (src/world/oil/oilcrude.js), made shorter and cut open: the same order of floors, galleries, peepholes and colours.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ball, blue, box, brown, clear, cotton, cream, cyl, dark, glass, group, lathe, mesh, mustard, orange, paint, pipe, plate, red, rod, route, sage, sand, sign, steel, swarm, walnut, white } from './kit.js'
import * as fittings from './fittings.js'
import { floors, ink } from './plan.js'
import { clamp, ease, mix, ramp, random } from './studio.js'

const { sin, cos, PI, abs, min, max } = Math
export const WASH = { x: -15, y: 4.3, r: 2.6, l: 10, saddles: [-3.75, 3.75] }, OVEN = { x: 1.5, w: 11, d: 6, y: 1.6, h: 8.4 }, TOWER = { x: 18, r: 3.3, top: 25.6 }
export const CRACK = { x: 33, r: 2.7, y: 3.4, h: 9.6 }, SULPHUR = { x: 44, y: 4, r: 1.7, l: 7 }, ROAD = 8.6, LORRY = 52, PUMP = 66

// ---------- the ways the oil takes ----------
export const ways = {
  shore: route([[-46.4, 5.4, 1], [-46.4, 8.4, 1], [-37.6, 8.4, 1], [-37.6, 3, 1], [-23.4, 3, 1], [-23.4, 6, 1], [-18, 6, 1]], 1.6),
  hot: route([[-11, 6, 0.6], [-7.6, 6, 0.6], [-7.6, 3.4, 0.6], [-5.6, 3.4, 0.6], [5.4, 3.4, 0.6], [5.4, 4.9, 0.6], [-2.4, 4.9, 0.6], [-2.4, 6.4, 0.6], [5.4, 6.4, 0.6], [5.4, 8, 0.6], [10.4, 8, 0.6], [10.4, 5.2, 0.6], [15.2, 5.2, 0.6]], 0.74),
  thick: route([[20.6, 2.5, 0.6], [26.4, 2.5, 0.6], [26.4, 14.8, 0.6], [33, 14.8, 0.6], [33, 12.4, 0.6]], 1.4),
  light: route([[35.2, 5, 0.6], [38.4, 5, 0.6], [38.4, 4, 0.6], [49.4, 4, 0.6], [49.4, 7.4, 0.6], [52, 7.4, 4], [52, 6.2, ROAD]], 0.9),
}

function ground(g) {
  // (the table: a walnut cabinet with a brass plate, and what stands on it on painted board)
  box(g, paint(walnut, { rough: 0.42, coat: 0.5 }), 5, -2.2, -0.5, 150, 1.6, 28, 0.3)
  box(g, paint(0x59351f, { rough: 0.5 }), 5, -30, -0.8, 146, 28, 25, 0.1)
  for (let x = -62; x < 78; x += 14.6) box(g, paint(0x64402a, { rough: 0.5 }), x + 1, -20, 12, 12.6, 16, 0.5, 0.2)
  box(g, sage, 22, -0.7, -0.5, 112, 0.7, 25, 0.12)
  const water = mesh(g, new RoundedBoxGeometry(35, 0.9, 25, 3, 0.1), paint(0x3f7f92, { rough: 0.12, coat: 1 }), -51.6, -0.62, -0.5)
  water.castShadow = false
  box(g, sand, -34.6, -0.7, -0.5, 1.6, 0.82, 25, 0.3)
  for (const [x, w] of [[-15, 15], [2, 16], [18, 11], [33, 11], [44.5, 10]]) box(g, 0xd9cdb2, x, -0.1, -0.6, w, 0.24, 11.6, 0.08)
  // the road along the front, with its white dashes
  box(g, 0x6b655e, 22, -0.1, ROAD, 111, 0.17, 3.5, 0.05)
  for (let x = -31; x < 76; x += 3) box(g, 0xf5eedc, x, -0.1, ROAD, 1.3, 0.19, 0.12, 0.02)
  const plaque = sign(g, 'SKÖLDVIK  ·  MODELL AV ETT RAFFINADERI', 5, -1.4, 13.56, 22, 0.86, '#c79c45', '#3a2413')
  plaque.material.metalness = 0.4
  // spruces, as in a model railway
  const rnd = random(75), tree = new T.ConeGeometry(1, 1, 9), trunk = paint(0x6a4a30)
  for (let i = 0; i < 74; i++) {
    const x = -30 + rnd() * 106, z = -11.8 + rnd() * 3.4, h = 1.5 + rnd() * 1.9, green = [0x5d7547, 0x6c8350, 0x4f6a44][i % 3]
    cyl(g, trunk, x, 0, z, 0.1, 0.5, 0.1, 8)
    for (let k = 0; k < 3; k++) { const m = mesh(g, tree, green, x, 0.55 + h * (0.24 + k * 0.23), z); m.scale.set(0.95 - k * 0.24, h * 0.46, 0.95 - k * 0.24) }
  }
  // the tanks behind, each with its product's colour round it
  ;[[-28, ink.crude], [-6.4, ink.crude], [26, ink.heavy], [41, ink.diesel], [49.6, ink.jet], [58.2, ink.petrol]].forEach(([x, c], i) => {
    const r = 3.5, h = 4 + (i % 2)
    fittings.tank(g, x, h, r, c, i)
    cyl(g, white, x, 0, -7.4, r, h, r, 64)
    cyl(g, c, x, h * 0.62, -7.4, r + 0.03, h * 0.17, r + 0.03, 64)
    lathe(g, 0xe6dcc4, [[r + 0.08, 0], [r + 0.08, 0.16], [r * 0.6, 0.55], [0, 0.7]], x, h, -7.4)
  })
}

function wall(g) {
  const m = plate(g, 420, 170, 4096, (c, W, H) => {
    c.fillStyle = '#eedfbf'
    c.fillRect(0, 0, W, H)
    const u = W / 420
    // (four stripes along the wall, that climb it past the tower and go on: the 1970s)
    ;['#4a2f20', '#b8472a', '#e0762c', '#e3b04a'].forEach((ink, i) => {
      const y = H / 2 - (3 - i * 3.6) * u, x = (210 + 46) * u, r = (26 - i * 3.6) * u
      c.strokeStyle = ink
      c.lineWidth = 3.05 * u
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(x, y)
      c.arc(x, y - r, r, PI / 2, 0, true)
      c.lineTo(x + r, 0)
      c.stroke()
    })
  }, 5, 10, -34)
  m.receiveShadow = false
  mesh(g, new T.PlaneGeometry(420, 260), 0xb79a6c, 5, -30, 60).rotation.x = -PI / 2
}

function ship(g) {
  const s = group(g, -54, 0, 1)
  const plan = new T.Shape()
  plan.moveTo(-13, -2.6).lineTo(6.5, -3)
  plan.quadraticCurveTo(13.5, -2.6, 15, 0).quadraticCurveTo(13.5, 2.6, 6.5, 3)
  plan.lineTo(-13, 2.6).quadraticCurveTo(-14, 0, -13, -2.6)
  const slab = (y, h, mat, k = 1) => {
    const m = mesh(s, new T.ExtrudeGeometry(plan, { depth: h, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 32 }), mat, 0, y, 0)
    m.rotation.x = -PI / 2
    m.scale.set(k, k, 1)
  }
  slab(-0.4, 1.1, red, 0.985)
  slab(0.75, 2, paint(0x263a48, { rough: 0.35, coat: 0.5 }))
  slab(2.8, 0.25, 0xa9523c, 1.004)
  // (the house, the bridge and the funnel, astern)
  box(s, white, -10.2, 3.1, 0, 4, 2.2, 4.4)
  box(s, white, -10.4, 5.3, 0, 3.2, 1.3, 3.8)
  box(s, white, -10.2, 6.6, 0, 2.8, 1.2, 5.2)
  box(s, 0x29343c, -8.82, 6.95, 0, 0.12, 0.5, 4.8, 0.03)
  for (let y = 0; y < 2; y++) for (let k = 0; k < 4; k++) ball(s, 0x29343c, -11.6 + k * 0.95, 3.9 + y * 1.55, 2.14 - y * 0.3, 0.2).scale.z = 0.4
  cyl(s, white, -12.1, 5, 0, 0.85, 3.4, 0.7)
  cyl(s, blue, -12.1, 6.7, 0, 0.8, 0.8, 0.76)
  rod(s, white, [-9.8, 7.8, 0], [-9.8, 10, 0], 0.06)
  rod(s, white, [-9.8, 9.4, -0.8], [-9.8, 9.4, 0.8], 0.05)
  rod(s, white, [11.6, 3, 0], [11.6, 5.8, 0], 0.08)
  // (the deck: pipes, small hatches, and the big one where the oil looks out)
  for (const z of [-0.8, 0.8]) rod(s, ink.crude, [-7.6, 3.5, z * 2.4], [3, 3.5, z * 2.4], 0.13)
  for (const x of [-5.4, -2.2, 9.3]) lathe(s, red, [[0.55, 0], [0.55, 0.3], [0.65, 0.3], [0.65, 0.4], [0, 0.45]], x, 3.05, 0)
  lathe(s, mustard, [[1.3, -0.2], [1.55, -0.2], [1.55, 0.62], [1.3, 0.62], [1.3, -0.2]], 3, 3.05, 0)
  const oil = mesh(s, new T.CircleGeometry(1.32, 48), paint(ink.crude, { rough: 0.08, coat: 1 }), 3, 3.42, 0)
  oil.rotation.x = -PI / 2
  sign(s, 'M/T RÅOLA', -3.4, 1.75, 2.98, 6, 0.9, '#263a48').rotation.y = -0.02
  // the jetty and the loading arm
  box(g, 0xb59a6e, -40.6, 1.2, -3.8, 9.6, 0.4, 3)
  for (const x of [-44.6, -41.4, -38.2]) for (const z of [-4.8, -2.8]) cyl(g, brown, x, -0.5, z, 0.22, 1.8)
  rod(g, blue, [-42, 1.6, -3.6], [-42, 8.4, -1], 0.24)
  rod(g, blue, [-42, 8.4, -1], [-42, 8.4, 1], 0.18)
  fittings.deck(s)
  return s
}

function lines(g) {
  const r = 0.78, over = { rings: 4.4 }
  pipe(g, clear, ways.shore, r, over)
  pipe(g, clear, ways.thick, 0.9, { rings: 5, ring: ink.heavy })
  pipe(g, clear, ways.light, 0.62, { rings: 8, ring: ink.petrol })
  lathe(g, blue, [[1.5, -0.7], [1.36, -0.7], [0.82, 0.2], [0.82, 0.5], [0.98, 0.5], [1.5, -0.7]], -46.4, 5.2, 1)
  for (const x of [-33.6, -29.4, -26]) { box(g, steel, x, 0, 1, 0.3, 2.2, 0.3); box(g, steel, x, 2, 1, 0.5, 0.2, 1.7) }
  for (const x of [23.4, 40.6]) { box(g, steel, x, 0, 0.6, 0.3, 1.8, 0.3); box(g, steel, x, 1.55, 0.6, 0.5, 0.2, 1.9) }
  rod(g, steel, [49.4, 0, 0.6], [49.4, 3.4, 0.6], 0.16)
}

function bath(g) {
  const w = group(g, WASH.x, WASH.y, 0.8), { r, l } = WASH
  for (const x of WASH.saddles) box(w, blue, x, -WASH.y, 0, 1, WASH.y - 1.7, 4, 0.12)
  for (const x of WASH.saddles) { const m = mesh(w, new T.TorusGeometry(r + 0.05, 0.16, 12, 64), blue, x, 0, 0); m.rotation.y = PI / 2 }
  const shell = mesh(w, new T.CylinderGeometry(r, r, l, 64, 1, true), clear)
  shell.rotation.z = PI / 2
  for (const s of [-1, 1]) lathe(w, white, [[r + 0.14, -0.3], [r + 0.14, 0.16], [r, 0.16], [r * 0.82, 0.8], [r * 0.45, 1.12], [0, 1.22]], (s * l) / 2, 0, 0).rotation.z = (-s * PI) / 2
  const gauge = fittings.washer(w, WASH)
  // the water: a slice of the drum's round, lying down
  const a = 0.13, bow = new T.Shape()
  bow.absarc(0, 0, r - 0.09, PI - a, 2 * PI + a, false)
  const water = mesh(w, new T.ExtrudeGeometry(bow, { depth: l - 0.1, bevelEnabled: false, curveSegments: 48 }), glass(ink.water, 0.4, 0.3), -l / 2 + 0.05, 0, 0)
  water.rotation.y = PI / 2
  // showers under the roof
  rod(w, steel, [-3.6, r - 0.42, 0], [3.6, r - 0.42, 0], 0.09)
  for (let i = 0; i < 4; i++) lathe(w, steel, [[0.09, 0.2], [0.34, -0.1], [0.34, -0.18], [0, -0.18]], -3 + i * 2, r - 0.56, 0)
  const drainage = swarm(w, new T.SphereGeometry(1, 12, 8), paint(ink.water, { coat: 1 }), 12)
  const rain = swarm(w, new T.SphereGeometry(1, 8, 6), paint(0x9cc6e6, { rough: 0.1, coat: 1 }), 110), rnd = random(4)
  const at = Array.from({ length: 110 }, (_, i) => [-3 + (i % 4) * 2, rnd() * 2 - 1, rnd() * 2 - 1, rnd()])
  const salt = swarm(w, new RoundedBoxGeometry(1, 1, 1, 2, 0.12), paint(0xffffff, { rough: 0.25, coat: 0.6 }), 60)
  const fall = Array.from({ length: 60 }, () => [rnd(), rnd() * 2 - 1, rnd() * 2 - 1, 0.7 + rnd() * 0.6])
  // The crystals dissolve as they reach the water. Brine drains out below.
  rod(w, ink.water, [1.2, -r, 0], [1.2, -3.2, 0], 0.32)
  rod(w, ink.water, [1.2, -3.2, 0], [1.2, -3.2, 2.7], 0.32)
  const bowl = group(g, WASH.x + 1.2, 0.1, 4.9)
  lathe(bowl, blue, [[0, 0], [0.9, 0], [1.55, 0.8], [1.42, 0.8], [0.8, 0.16], [0, 0.16]])
  const brine = cyl(bowl, paint(ink.water, { coat: 1 }), 0, 0.24, 0, 0.87, 0.54, 1.41)
  sign(g, 'SALTVATTEN', WASH.x + 1.2, 0.72, 6.42, 3.2, 0.5)
  // hero: where the drop is, in the drum's own metres
  return (t, hero) => {
    gauge(t)
    at.forEach(([x, u, v, k], i) => {
      const f = (t * 1.7 + k) % 1, on = t > 11.6 && t < 18.4
      rain.set(i, x + u * 0.32 * (1 + f * 1.6), mix(r - 0.75, 0.32, f * (0.4 + 0.6 * f)), v * 0.32 * (1 + f * 1.6), on ? 0.05 : 0)
    })
    fall.forEach(([k, u, v, s], i) => {
      const born = 13 + (i / 60) * 3.4, f = t - born
      if (f < 0 || f > 1.6) return salt.set(i, 0, 0, 0, 0)
      const h = hero(born)
      const x = h[0] - w.position.x + u * (0.55 + f * 0.9), z = h[2] - w.position.z + v * 0.7
      const y = max(-sqrt0(r - 0.25, z), h[1] - WASH.y - 0.1 - f * 1.5 + 0.5 * f * (1 - f))
      salt.set(i, x, y, z, 0.2 * s * min(1, f * 8) * min(1, (1.6 - f) * 3, max(0, y + 0.45) * 2), k * 6 + f * 3)
    })
    for (let i = 0; i < 12; i++) {
      const f = (t * 2.4 + i / 12) % 1
      drainage.set(i, 1.2, -3.18 - f * 0.62, 2.7 + f * 1.08, t > 13.5 && t < 17.4 ? 0.16 : 0)
    }
    brine.scale.y = max(0.01, ramp(t, 13.6, 17.4))
  }
}
const sqrt0 = (r, z) => Math.sqrt(max(0, r * r - z * z))

function furnace(g) {
  const { x, w, d, y, h } = OVEN, o = group(g, x, y, 0), brick = 0xa8583a
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(o, steel, a * (w / 2 - 0.5), -y, b * (d / 2 - 0.5), 0.6, y + 0.1, 0.6)
  // the box: floor, back, sides and roof, brick inside
  box(o, cream, 0, 0, 0, w, 0.4, d); box(o, cream, 0, h - 0.4, 0, w, 0.4, d)
  box(o, cream, 0, 0.2, -d / 2 + 0.15, w, h - 0.4, 0.3)
  // (the sides leave holes where the pipe goes through: above and below it)
  for (const [s, hole] of [[-1, 3.4 - y], [1, 8 - y]]) for (const [a, b] of [[0.3, hole - 0.8], [hole + 0.8, h - 0.3]]) { if (b > a) { box(o, cream, s * (w / 2 - 0.15), a, 0, 0.3, b - a, d); box(o, brick, s * (w / 2 - 0.36), a, 0, 0.14, b - a, d - 0.5) } }
  const lining = plate(o, w - 0.6, h - 0.8, 1024, (c, W, H) => {
    c.fillStyle = '#7a3a22'
    c.fillRect(0, 0, W, H)
    const rnd = random(9), row = H / 22
    for (let j = 0; j < 22; j++) for (let i = -1; i < 14; i++) { c.fillStyle = `hsl(${15 + rnd() * 7} ${46 + rnd() * 12}% ${36 + rnd() * 9}%)`; c.fillRect((i + (j % 2) / 2) * (W / 13) + 2, j * row + 2, W / 13 - 4, row - 4) }
  }, 0, h / 2, -d / 2 + 0.34)
  lining.receiveShadow = true
  box(o, blue, 0, h, 0, w + 0.3, 0.3, d + 0.3)
  lathe(o, cream, [[2.4, 0], [1.05, 1.5], [0.95, 8.6], [1.15, 8.6], [1.15, 9], [0.8, 9]], 1.4, h + 0.3, -0.6)
  for (const k of [0, 1]) lathe(o, red, [[1.0, 0], [0.99, 0.7]], 1.4, h + 6 + k * 1.5, -0.6)
  fittings.firebox(o, h)
  // two doors along its front, each with a row of peepholes
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0xff9a35).multiplyScalar(1.2) })
  const doors = [-1, 1].map(s => {
    const leaf = group(o, (s * w) / 2, 0, d / 2 + 0.1), p = group(leaf, (-s * w) / 4, 0, 0)
    box(p, cream, 0, 0.05, 0, w / 2 - 0.05, h - 0.1, 0.3)
    for (const k of [-1.75, 0, 1.75]) {
      const ring = mesh(p, new T.TorusGeometry(0.42, 0.11, 12, 36), blue, k, 2.3, 0.18)
      ring.castShadow = false
      mesh(p, new T.CircleGeometry(0.4, 32), glow, k, 2.3, 0.17)
      box(p, 0xe2d5b8, k, 3.6, 0.17, 0.2, 3.8, 0.12)
    }
    return { leaf, s }
  })
  // burners and their flames
  const fire = [], tongue = new T.LatheGeometry([[0, 0], [0.34, 0.12], [0.5, 0.42], [0.42, 0.85], [0.2, 1.35], [0, 1.75]].map(p => new T.Vector2(...p)), 24)
  const flame = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })
  const outer = flame(0xff6208, 1), inner = flame(0xffc02a, 1.15)
  for (let i = 0; i < 6; i++) for (const z of [-1.3, 1.5]) {
    const f = group(o, -4 + i * 1.6, 0.42, z)
    lathe(f, dark, [[0.5, 0], [0.5, 0.2], [0.3, 0.3]])
    const a = mesh(f, tongue, outer, 0, 0.2, 0), b = mesh(f, tongue, inner, 0, 0.22, 0.3)
    fire.push([a, b, i * 1.7 + z, z > 0 ? 0.38 : 1])
  }
  pipe(g, clear, ways.hot, 0.62, { rings: 5.2, ring: steel })
  const heat = new T.PointLight(0xff7a2a, 0, 26, 1.4)
  heat.position.set(0, 2.2, 2.4)
  o.add(heat)
  return t => {
    const open = ramp(t, 17.4, 19) * (1 - ramp(t, 56.6, 57.8) * 0.999)
    for (const { leaf, s } of doors) leaf.rotation.y = s * open * 2.05
    const on = 0.35 + 0.65 * ramp(t, 18, 20)
    heat.intensity = open * on * (30 + 3 * sin(t * 17) + 2.5 * sin(t * 29.3))
    for (const [a, b, k, height] of fire) {
      const q = height * (1 + 0.16 * sin(t * 13 + k) + 0.1 * sin(t * 23.7 + k * 3))
      a.scale.set(1, on * q * 1.15, 1); b.scale.set(0.55, on * q * 0.62, 0.55)
      a.rotation.z = 0.06 * sin(t * 9 + k * 2)
    }
  }
}

// ---------- the tower ----------
const HALF = PI
function tower(g) {
  const o = group(g, TOWER.x, 0, 0), { r, top } = TOWER, skin = paint(cream, { rough: 0.42, coat: 0.3, side: T.DoubleSide })
  lathe(o, blue, [[r * 1.14, 0], [r * 1.14, 0.5], [r * 1.04, 0.9], [r * 1.04, 1.2], [0, 1.2]])
  // its back half stands still; the front is two doors, as on a doll's house
  lathe(o, skin, [[r, 1], [r, top]], 0, 0, 0, PI / 2, HALF, 48)
  lathe(o, skin, [[r + 0.04, 0], [r * 0.94, r * 0.3], [r * 0.62, r * 0.54], [0.5, r * 0.62], [0.5, r * 0.62 + 1]], 0, top, 0)
  const rails = (into, from, turn) => floors.slice(1).forEach(({ y }) => {
    lathe(into, blue, [[r, -0.28], [r + 1.15, -0.28], [r + 1.15, -0.06], [r, -0.06]], 0, y, 0, from, turn, 24)
    for (const h of [0.55, 1.05]) { const m = mesh(into, new T.TorusGeometry(r + 1.08, 0.045, 8, 40, turn), mustard, 0, y + h, 0); m.rotation.set(PI / 2, 0, PI / 2 - from - turn, 'XYZ') }
    for (let k = 0; k <= 6; k++) { const a = from + (turn * k) / 6; rod(into, mustard, [sin(a) * (r + 1.08), y - 0.1, cos(a) * (r + 1.08)], [sin(a) * (r + 1.08), y + 1.05, cos(a) * (r + 1.08)], 0.04) }
  })
  rails(o, PI / 2, PI)
  const doors = [-1, 1].map(s => {
    const hinge = group(o, s * r, 0, 0), leaf = group(hinge, -s * r, 0, 0), from = s > 0 ? 0 : -PI / 2
    lathe(leaf, skin, [[r + 0.02, 1.2], [r + 0.02, top]], 0, 0, 0, from, PI / 2, 28)
    fittings.hinges(leaf, r, top, s)
    rails(leaf, from, PI / 2)
    return { hinge, s }
  })
  const downflow = fittings.trays(o, floors, r)
  // the rooms: a wall in the product's own colour, a floor with a hole in the middle, a pool that fills
  const rooms = floors.map((f, i) => {
    const up = floors[i + 1]?.y ?? top, tone = new T.Color(ink[f.id]).lerp(new T.Color(cream), i ? 0.45 : 0.3)
    const back = new T.MeshStandardMaterial({ color: tone, roughness: 0.8, side: T.DoubleSide, emissive: tone, emissiveIntensity: 0 })
    lathe(o, back, [[r - 0.07, f.y], [r - 0.07, up - 0.3]], 0, 0, 0, PI / 2, HALF, 40).castShadow = false
    const disc = new T.Shape().absarc(0, 0, r - 0.05, 0, PI * 2, false)
    if (i) disc.holes.push(new T.Path().absarc(0, 0, 1, 0, PI * 2, true))
    const plank = mesh(o, new T.ExtrudeGeometry(disc, { depth: 0.3, bevelEnabled: false, curveSegments: 48 }), white, 0, f.y - 0.3, 0)
    plank.rotation.x = -PI / 2
    if (i) lathe(o, white, [[1, 0], [1.12, 0], [1.12, 0.5], [1, 0.5], [1, 0]], 0, f.y, 0)
    const pool = lathe(o, paint(ink[f.id], { rough: 0.08, coat: 1 }), i ? [[1.14, 0], [1.14, 1], [r - 0.12, 1], [r - 0.12, 0]] : [[0, 1], [r - 0.12, 1], [r - 0.12, 0]], 0, f.y, 0)
    return { f, back, pool, toy: toys[f.id](group(o, 1.75, f.y, 1.15)) }
  })
  // coloured pipes from the floors, down its back and away to the right
  rooms.slice(1).forEach(({ f }, i) => {
    if (f.id === 'gas') return
    pipe(o, ink[f.id], route([[r - 0.2, f.y + 0.7, -1.2], [5.6 + i * 0.9, f.y + 0.7, -1.2], [5.6 + i * 0.9, 1 + i * 0.7, -1.2], [5.6 + i * 0.9, 1 + i * 0.7, -4.2], [38, 1 + i * 0.7, -4.2]], 0.6), 0.24, { rings: 6, ring: cream })
  })
  pipe(o, ink.gas, route([[0, top + 2.9, 0], [0, top + 4, 0], [5, top + 4, -1], [5, 3.4, -1.2], [5, 3.4, -4.2], [38, 3.4, -4.2]], 0.9), 0.36, { rings: 6, ring: blue })
  // the vapour: little balls in the colours of what they will be, and cotton wool between them
  const N = 300, rnd = random(31), fog = swarm(o, new T.SphereGeometry(1, 14, 10), paint(0xffffff, { rough: 0.25, coat: 0.8 }), N)
  const each = Array.from({ length: N }, (_, i) => { const k = i % 5; fog.tint(i, ink[floors[k].id]); return { k, born: 27 + rnd() * 9.6, a: rnd() * 6.3, s: 0.1 + rnd() * 0.09, w: rnd() } })
  const wool = swarm(o, cotton, paint(0xfffdf6, { rough: 1 }), 90)
  const puffs = Array.from({ length: 90 }, () => ({ a: rnd() * 6.3, d: rnd(), k: rnd(), s: 0.3 + rnd() * 0.42 }))
  return t => {
    downflow(t)
    const open = ramp(t, 27.8, 29.6) * (1 - ramp(t, 56.8, 58.2))
    for (const { hinge, s } of doors) hinge.rotation.y = s * open * 2.25
    for (const { f, back, pool, toy } of rooms) {
      const lit = ramp(t, f.at - 0.5, f.at + 0.3), here = t - f.at
      back.emissiveIntensity = 0.42 * lit * (1 + 0.35 * max(0, 1 - abs(here - 0.2) * 2))
      pool.scale.y = max(0.004, 0.42 * ramp(t, f.at - 0.2, f.at + 4)) * (f.id === 'gas' ? 0.01 : 1)
      pool.visible = f.id !== 'gas'
      toy(t, max(0, here + 0.3))
    }
    each.forEach((b, i) => {
      const f = floors[b.k], age = t - b.born, rise = 4.2, start = 4.6, up = f.y + 1.5 - start
      if (age < 0 || t > 41.6) return fog.set(i, 0, 0, 0, 0)
      const long = max(0.4, abs(up) / rise), u = age / long
      if (u < 1) {
        const y = start + up * u, d = 0.62 * sin(min(1, u * 6) * PI / 2), a = b.a + age * 2.2, into = clamp(1 - u * 5)
        fog.set(i, mix(cos(a) * d, -2.6, into), y + 0.12 * sin(age * 7 + b.a), sin(a) * d * 0.8 + 0.2, b.s)
      } else {
        const q = age - long, out = min(1, q * 1.6), d = mix(0.62, 1.4 + b.w * 1.5, out), a = b.a + long * 2.2 + q
        if (f.id === 'gas') return fog.set(i, cos(a) * d * (1 - out * 0.8), f.y + 1.5 + q * 3.2, sin(a) * d * 0.4, q < 2 ? b.s : 0)
        fog.set(i, cos(a) * d, f.y + 1.5 + 0.8 * out - 5 * max(0, q - 0.35) ** 2, sin(a) * d * 0.85, f.y + 2.3 - 5 * max(0, q - 0.35) ** 2 > f.y + 0.2 ? b.s : 0)
      }
    })
    puffs.forEach((p, i) => {
      const head = mix(4, 24.5, clamp((t - 28) / 8)), f = (t * 0.32 + p.k) % 1, y = mix(4.2, 25, f)
      const near = clamp((head - y) / 1.5) * (1 - ramp(t, 37, 39)) * (t > 26.9 ? 1 : 0)
      wool.set(i, cos(p.a) * p.d * 0.85, y, sin(p.a) * p.d * 0.6 - 0.35, near * p.s * sin(f * PI) ** 0.5, p.a)
    })
  }
}
// What each product is for, a toy on every floor. toy(g) returns move(t, here): here is how long its product has been there
const toys = {
  heavy(o) {
    const g = group(o), hull = new T.Shape().moveTo(-1, 0.1).lineTo(1.2, 0.1).lineTo(0.85, -0.5).lineTo(-0.85, -0.5).lineTo(-1, 0.1)
    mesh(g, new T.ExtrudeGeometry(hull, { depth: 0.6, bevelSize: 0.04, bevelThickness: 0.04 }), red, 0, 1, -0.3)
    box(g, white, -0.55, 1.1, 0, 0.55, 0.65, 0.5); cyl(g, blue, -0.6, 1.75, 0, 0.14, 0.4)
    box(g, dark, -0.55, 1.51, 0.26, 0.45, 0.13, 0.035)
    for (let i = 0; i < 5; i++) ball(g, cream, -0.66 + i * 0.34, 0.91, 0.345, 0.062)
    for (let i = 0; i < 3; i++) box(g, [mustard, blue, orange][i], 0.05 + i * 0.36, 1.12, 0, 0.32, 0.32, 0.5, 0.03)
    return (t, here) => { g.position.y = -0.4 + 0.3 * min(1, here / 4) + 0.05 * sin(t * 3); g.rotation.z = 0.06 * sin(t * 2.3) }
  },
  diesel(o) {
    const g = lorry(group(o, 0, 0.42, 0), mustard, null); g.scale.setScalar(0.4)
    return (t, here) => { g.position.x = 0.12 * sin(t * 2.2); g.position.y = 0.42 * min(1, here / 4) + 0.02 * abs(sin(t * 17)) * min(1, here) }
  },
  jet(o) {
    const g = group(o, 0, 1.9, 0), hull = mesh(g, new T.CapsuleGeometry(0.27, 1.5, 8, 24), paint(white, { rough: 0.25, coat: 0.7 }))
    hull.rotation.z = PI / 2
    const wing = new T.Shape().moveTo(-0.35, 0).lineTo(0.2, 0).lineTo(-0.3, 1.3).lineTo(-0.6, 1.3).lineTo(-0.35, 0)
    for (const s of [-1, 1]) { const m = mesh(g, new T.ExtrudeGeometry(wing, { depth: 0.07, bevelEnabled: false }), blue, 0, -0.05, 0); m.rotation.x = (s * PI) / 2 }
    for (const s of [-1, 1]) {
      cyl(g, steel, -0.24, -0.39, s * 0.73, 0.118, 0.42).rotation.z = PI / 2
      ball(g, dark, -0.028, -0.18, s * 0.73, 0.088).scale.x = 0.2
      ball(g, s > 0 ? red : sage, -0.42, -0.05, s * 1.29, 0.057)
    }
    const fin = new T.Shape().moveTo(-1, 0.1).lineTo(-0.55, 0.1).lineTo(-0.95, 0.75).lineTo(-1.2, 0.75).lineTo(-1, 0.1)
    mesh(g, new T.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: false }), blue, 0, 0.1, -0.04)
    for (let i = 0; i < 5; i++) ball(g, dark, -0.45 + i * 0.25, 0.08, 0.25, 0.055)
    return (t, here) => { const k = min(1, here * 1.4); g.position.y = 0.8 + 1.4 * ease(k) + 0.1 * sin(t * 2.4); g.rotation.set(0.14 * sin(t * 1.9), 0.35 * sin(t * 1.1), 0.12 * k) }
  },
  petrol(o) {
    const g = car(group(o, 0, 0.4, 0), 0xc23b2a).g; g.scale.setScalar(0.62)
    return (t, here) => { g.position.y = 0.4 * min(1, here / 4) + 0.03 * abs(sin(t * 15)) * min(1, here); g.position.x = 0.15 * sin(t * 2.5) }
  },
  gas(o) {
    const g = group(o); cyl(g, blue, 0, 0, 0, 0.62, 0.9, 0.62); lathe(g, blue, [[0.62, 0], [0.4, 0.2], [0.14, 0.26], [0.14, 0.5]], 0, 0.9, 0)
    lathe(g, dark, [[0.5, 0], [0.55, 0.12], [0, 0.12]], 0, 1.35, 0)
    const fire = [], m = new T.MeshBasicMaterial({ color: new T.Color(0x4aa3ff).multiplyScalar(1.7) }), geo = new T.ConeGeometry(0.1, 0.55, 12)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, f = mesh(g, geo, m, cos(a) * 0.36, 1.7, sin(a) * 0.36); fire.push(f) }
    return (t, here) => fire.forEach((f, i) => { const k = max(0.001, min(1, here * 3)) * (1 + 0.2 * sin(t * 21 + i * 2)); f.scale.set(1, k, 1); f.position.y = 1.47 + 0.27 * k; f.visible = here > 0.05 })
  },
}

// ---------- vehicles ----------
function wheel(g, x, z, r, w = 0.3) {
  const o = group(g, x, r, z), m = mesh(o, new T.CylinderGeometry(r, r, w, 32), dark); m.rotation.x = PI / 2
  const hub = mesh(o, new T.CylinderGeometry(r * 0.5, r * 0.5, w + 0.05, 24), cream); hub.rotation.x = PI / 2
  for (const a of [0, PI / 2]) { const b = mesh(o, new T.BoxGeometry(r * 0.8, r * 0.14, w + 0.07), steel); b.rotation.z = a }
  return o
}
export function car(g, color) {
  const body = group(g), coat = paint(color, { rough: 0.25, coat: 1 })
  const side = new T.Shape().moveTo(-1.95, 0.42).lineTo(-2, 0.98)
  side.quadraticCurveTo(-1.95, 1.12, -1.7, 1.14).lineTo(-1.12, 1.16).lineTo(-0.72, 1.74).quadraticCurveTo(-0.62, 1.84, -0.45, 1.85).lineTo(0.42, 1.85).quadraticCurveTo(0.6, 1.84, 0.7, 1.72)
  side.lineTo(1.08, 1.18).lineTo(1.82, 1.08).quadraticCurveTo(2.02, 1.02, 2.02, 0.85).lineTo(2, 0.42).lineTo(-1.95, 0.42)
  mesh(body, new T.ExtrudeGeometry(side, { depth: 1.5, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 4 }), coat, 0, 0, -0.75)
  const pane = paint(0x2b4350, { rough: 0.08, coat: 1 })
  for (const s of [-1, 1]) {
    const a = new T.Shape().moveTo(-0.86, 1.2).lineTo(-0.56, 1.68).lineTo(-0.06, 1.68).lineTo(-0.06, 1.2), b = new T.Shape().moveTo(0.06, 1.2).lineTo(0.06, 1.68).lineTo(0.5, 1.68).lineTo(0.84, 1.2)
    for (const q of [a, b]) mesh(body, new T.ExtrudeGeometry(q, { depth: 0.02, bevelEnabled: false }), pane, 0, 0, s * 0.85 - 0.01)
    ball(body, paint(0xfff1c4, { rough: 0.15, coat: 1 }), 2.06, 0.84, s * 0.55, 0.17).scale.x = 0.45
    ball(body, paint(0xc22a1e, { rough: 0.2, coat: 1 }), -2.05, 0.9, s * 0.58, 0.13).scale.x = 0.45
  }
  const front = mesh(body, new T.BoxGeometry(0.04, 0.62, 1.3), pane, 0.97, 1.47, 0); front.rotation.z = 0.6
  const rear = mesh(body, new T.BoxGeometry(0.04, 0.6, 1.3), pane, -1.0, 1.46, 0); rear.rotation.z = -0.6
  for (const x of [-2.08, 2.1]) box(body, steel, x, 0.42, 0, 0.14, 0.18, 1.8, 0.05)
  fittings.trim(body)
  const wheels = [-1.2, 1.24].flatMap(x => [-0.78, 0.78].map(z => wheel(g, x, z, 0.42)))
  return { g, body, wheels }
}
export function lorry(g, color, label) {
  box(g, dark, -0.4, 0.6, 0, 6.8, 0.3, 1.3)
  box(g, paint(color, { rough: 0.3, coat: 0.8 }), 2.55, 0.7, 0, 1.7, 1.95, 2, 0.25)
  box(g, paint(0x2b4350, { rough: 0.1, coat: 1 }), 2.62, 1.75, 0, 1.62, 0.62, 2.06, 0.08)
  box(g, steel, 3.42, 0.9, 0, 0.08, 0.5, 1.3, 0.03)
  const t = mesh(g, new T.CapsuleGeometry(1.02, 3.6, 12, 40), paint(white, { rough: 0.25, coat: 0.8 }), -1.35, 1.95, 0); t.rotation.z = PI / 2
  for (const x of [-2.9, 0.2]) { const m = mesh(g, new T.TorusGeometry(1.03, 0.05, 8, 48), color, x, 1.95, 0); m.rotation.y = PI / 2 }
  lathe(g, steel, [[0.5, 0], [0.5, 0.25], [0.38, 0.25], [0.38, 0]], -1.35, 2.88, 0)
  if (label) sign(g, label, -1.35, 1.98, 1.045, 2.4, 0.6, '#fbf4e4', '#1f4f9c')
  fittings.tanker(g)
  g.userData.wheels = [-3, -1.9, 2.5].flatMap(x => [-0.85, 0.85].map(z => wheel(g, x, z, 0.5, 0.36)))
  return g
}

function cracker(g) {
  const o = group(g, CRACK.x, 0, 0.6), { r, y, h } = CRACK, skin = paint(cream, { rough: 0.42, coat: 0.3, side: T.DoubleSide })
  for (const a of [0.7, 2.44, 3.84, 5.58]) rod(o, blue, [cos(a) * r, 0, sin(a) * r], [cos(a) * r, y + 1, sin(a) * r], 0.2)
  // (its front is glass)
  lathe(o, skin, [[r, 0], [r, h]], 0, y, 0, PI / 2, PI, 44)
  lathe(o, clear, [[r, 0], [r, h]], 0, y, 0, -PI / 2, PI, 44)
  lathe(o, skin, [[0.75, -1.3], [r + 0.05, 0]], 0, y, 0)
  lathe(o, skin, [[r + 0.05, 0], [r * 0.9, 0.9], [0.95, 1.5], [0.95, 1.8]], 0, y + h - 0.2, 0)
  for (const k of [0, h]) lathe(o, blue, [[r, -0.16], [r + 0.2, -0.16], [r + 0.2, 0.16], [r, 0.16]], 0, y + k, 0)
  const lining = new T.MeshStandardMaterial({ color: 0xb0603c, roughness: 0.85, side: T.DoubleSide, emissive: 0xff5a1c, emissiveIntensity: 0 })
  lathe(o, lining, [[r - 0.06, 0], [r - 0.06, h]], 0, y, 0, PI / 2, PI, 40)
  const gauge = fittings.reactor(o, r, y, h)
  // the anvil in the middle: a warm iron
  lathe(o, paint(0x3a3434, { rough: 0.4, metal: 0.5 }), [[0, 0], [1.2, 0], [0.7, 0.6], [0.7, 1], [1.5, 1.4], [1.5, 1.8], [0, 1.8]], 0, y - 0.1, 0)
  // hot grains: what the oil is cracked on
  const N = 420, rnd = random(12), sandy = swarm(o, new T.IcosahedronGeometry(1, 1), paint(0xff9a3c, { rough: 0.6, glow: 0.35 }), N)
  const grain = Array.from({ length: N }, () => ({ a: rnd() * 6.3, d: 0.55 + rnd() * 1.9, k: rnd(), v: 0.5 + rnd() * 0.7, s: 0.05 + rnd() * 0.06 }))
  sign(g, 'KRACKERN', CRACK.x, 1.35, 3.9, 3.6, 0.8)
  for (const x of [-1.5, 1.5]) rod(g, brown, [CRACK.x + x, 0, 3.8], [CRACK.x + x, 1.2, 3.8], 0.09)
  return t => {
    gauge(t)
    const on = ramp(t, 40.6, 42)
    lining.emissiveIntensity = 0.16 * on + 0.8 * max(0, 1 - abs(t - 45) * 2.4)
    grain.forEach((q, i) => {
      const f = (t * 0.42 * q.v + q.k) % 1, a = q.a + t * (2.4 - q.d * 0.6), burst = t > 45 ? 0.5 * Math.exp(-(t - 45) * 3) : 0
      const d = min(r - 0.2, q.d + burst)
      sandy.set(i, cos(a) * d, y + 0.3 + f * (h - 0.6), sin(a) * d, on * q.s * min(1, min(f, 1 - f) * 8))
    })
  }
}

function desulphur(g, light) {
  const o = group(g, SULPHUR.x, SULPHUR.y, 0.6), { r, l } = SULPHUR
  const shell = mesh(o, new T.CylinderGeometry(r, r, l, 56, 1, true), clear); shell.rotation.z = PI / 2
  for (const s of [-1, 1]) lathe(o, mustard, [[r + 0.12, -0.3], [r + 0.12, 0.14], [r, 0.14], [r * 0.8, 0.5], [0.72, 0.7], [0.72, 0.9]], (s * l) / 2, 0, 0).rotation.z = (-s * PI) / 2
  for (const x of [-2.4, 2.4]) { box(o, blue, x, -SULPHUR.y, 0, 0.7, SULPHUR.y - 1.2, 2.6, 0.1); const m = mesh(o, new T.TorusGeometry(r + 0.04, 0.13, 12, 56), blue, x, 0, 0); m.rotation.y = PI / 2 }
  fittings.recovery(o, r, l)
  // a chute out of its roof, and the yellow heap it makes
  const chute = route([[0, r - 0.1, 0], [0, r + 1.7, 0], [0, r + 1.7, 3.6], [0, r + 0.4, 3.9]], 0.8)
  pipe(o, clear, chute, 0.4, { rings: 2.2, ring: mustard })
  const heap = lathe(g, paint(ink.sulphur, { rough: 0.9 }), [[1.7, 0], [1.2, 0.5], [0.6, 1.15], [0.2, 1.5], [0, 1.55]], SULPHUR.x, 0.1, 4.5)
  sign(g, 'SVAVEL', SULPHUR.x, 0.5, 6.5, 2.4, 0.7, '#4a2f20', '#f2d21b')
  const N = 90, rnd = random(16), spark = swarm(g, new T.IcosahedronGeometry(1, 0), paint(ink.sulphur, { rough: 0.7, glow: 0.12 }), N)
  const each = Array.from({ length: N }, (_, i) => ({ who: i % light.length, born: 47.3 + (i / N) * 2.6, s: 0.09 + rnd() * 0.08, a: rnd() * 6.3 }))
  return t => {
    each.forEach((e, i) => {
      const f = t - e.born
      if (f < 0 || f > 1.55) return spark.set(i, 0, 0, 0, 0)
      const from = light[e.who](e.born), mouth = [SULPHUR.x, SULPHUR.y + r - 0.1, 0.6]
      if (abs(from[0] - SULPHUR.x) > l / 2 - 0.3) return spark.set(i, 0, 0, 0, 0)
      let p
      if (f < 0.5) p = from.map((a, j) => mix(a, mouth[j], ease(f / 0.5)) + 0.14 * sin(e.a + j * 2 + f * 9) * (1 - f))
      else if (f < 1.25) { const q = chute.getPointAt(min(1, (f - 0.5) / 0.75)); p = [q.x + SULPHUR.x + 0.16 * cos(e.a), q.y + SULPHUR.y + 0.16 * sin(e.a), q.z + 0.6] }
      else p = [SULPHUR.x + (f - 1.25) * 2 * cos(e.a), SULPHUR.y + r + 0.4 - (f - 1.25) * 14, 4.5 + (f - 1.25) * 2 * sin(e.a)]
      spark.tint(i, f < 0.72 ? 0xf3ebd2 : ink.sulphur)
      spark.set(i, ...p, e.s, e.a + f * 6)
    })
    const k = max(0.01, ramp(t, 48.2, 51)); heap.scale.set(k ** 0.5, k, k ** 0.5)
  }
}

function station(g) {
  const o = group(g, PUMP, 0, 3.6)
  box(o, 0xcfc6b4, 0, 0, 0.6, 13, 0.16, 7.4)
  box(o, white, 1.6, 0.1, -5.6, 7.4, 3.2, 3.6); box(o, 0x2b4350, 1.6, 0.9, -3.8, 5.4, 1.5, 0.1, 0.03); box(o, red, 1.6, 3.2, -5.4, 7.9, 0.5, 4.1)
  for (const x of [-3.4, 3.4]) cyl(o, white, x, 0, 0.4, 0.2, 5.2)
  box(o, 0xffd21f, 0, 5.1, 0.6, 10, 0.75, 5.6, 0.12); box(o, 0xe1251b, 0, 5.02, 0.6, 10.1, 0.16, 5.7, 0.05)
  sign(o, 'SNIGEL', 0, 5.5, 3.44, 4.6, 0.62, '#ffd21f', '#e1251b')
  // the pump
  box(o, red, 0, 0.1, 1.2, 1.2, 2.3, 0.8, 0.12); box(o, cream, 0, 1.35, 1.63, 0.9, 0.7, 0.06, 0.02); box(o, 0xffd21f, 0, 2.4, 1.2, 1.3, 0.4, 0.9, 0.1)
  fittings.forecourt(o)
  // the snail on its pole by the road
  const s = group(o, -8.6, 0, 1.6); cyl(s, white, 0, 0, 0, 0.16, 7)
  plate(s, 2.7, 2.7, 512, c => {
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, 512, 512)
    // (after src/assets/buildings/snigelLogo.js)
    c.fillStyle = c.strokeStyle = '#e1251b'; c.lineCap = 'round'
    c.beginPath(); c.ellipse(245, 318, 175, 29, 0, 0, 7); c.fill()
    c.lineWidth = 13
    for (const dx of [-15, 15]) { c.beginPath(); c.moveTo(104, 300); c.lineTo(68 + dx, 194); c.stroke(); c.beginPath(); c.arc(68 + dx, 190, 12, 0, 7); c.fill() }
    c.fillStyle = '#ffe680'; c.beginPath(); c.arc(282, 205, 117, 0, 7); c.fill(); c.lineWidth = 17; c.stroke(); c.beginPath()
    for (let a = 0; a < PI * 5.2; a += 0.05) { const q = 106 * (1 - a / (PI * 5.6)); c.lineTo(282 + cos(a) * q, 205 + sin(a) * q) }
    c.stroke(); c.fillStyle = '#e1251b'; c.font = '600 92px Rubik'; c.textAlign = 'center'; c.fillText('SNIGEL', 256, 462)
  }, 0, 7.6, 0.17)
  box(s, 0xe1251b, 0, 6.15, 0, 2.95, 2.95, 0.26, 0.08)
}

// builds it all on g; hero(t) and light (functions of time) say where the drops are, for what falls off them
export function table(g, hero, light) {
  ground(g); wall(g); ship(g); lines(g); station(g)
  const moves = [bath(g), furnace(g), tower(g), cracker(g), desulphur(g, light)]
  return t => moves.forEach(m => m(t, hero))
}
