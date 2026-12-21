// Borgå torg, filling the city block bounded by Fredsgatan, Mannerheimgatan, Sibeliusbulevarden and Alexandersgatan,
// through the year (issue #403). What stands where in each season is world/marketplan.js; this draws it.
// The square itself never changes: granite setts with lighter slab walks, a dark kerb skirt dropping into the slope, the
// fountain's basin, Ani's Café (the pink trailer with its striped awning), the wooden kiosk, planters, benches,
// lanterns and flagpoles. Over it one season at a time, each built the first time it is needed: the stalls or the
// Christmas huts with their goods and sellers, café tables, the trees' crowns (or bare branches), the fountain running,
// dry or covered under the Christmas tree, vans, the crowd, and in winter the lights.
// Meshes: the square (vertex colours), its lantern and window glass (lit at night through NIGHT_MATS), and per season
// one mesh of vertex colours, one of bulbs (their own emissive shader: lit a little by day, bright at night, each
// twinkling in its own time) and the pools of light they throw on the setts after dark.
import * as THREE from 'three/webgpu'
import { uniform, attribute, vertexColor, mix, sin, float } from 'three/tsl'
import { part, box, cyl, cone, ball, gable, merge, mesh, MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { lightPools } from './refinerysite.js'
import {
  marketPlan, catenary, MARKET_SEASONS, CAFE, KIOSK, FOUNTAIN_R, PLANTERS, BENCHES, LAMPS, FLAGS, XMAS_TREE, STALL,
} from '../../world/marketplan.js'
import { HUMAN_H } from '../people/person.js'

const LIFT = .22
const _c = new THREE.Color()

const C = {
  cream: 0xfff2d9, red: 0xc8352e, pine: 0x2f6b5c, ochre: 0xe9a93a, navy: 0x2f4e72, orange: 0xe8722c,
  dark: 0x30383c, wood: 0xa96434, granite: 0x9b958e, stone: 0x76706b, pink: 0xf2a3b4, white: 0xf1f1ec, blue: 0x3b6aa8,
  falu: 0x8a2a1f, brown: 0x5b3a26, natural: 0xb88a5a, post: 0x26332f, crate: 0xc79b62, carton: 0xdcc79b, spruce: 0x1f4a2c,
}
const COAT = {
  beige: 0xc8b48c, navy: 0x2c4166, green: 0x3f7a4a, red: 0xb8322b, grey: 0x7a7d82, yellow: 0xe2bd3a, white: 0xe9e9e4,
  blue: 0x3f6fb5, pink: 0xe58fb0, sky: 0x8cc4e6, brown: 0x6b4a33, olive: 0x6b6f3a, mustard: 0xc99a2e, black: 0x24272b,
  mustardHat: 0xc99a2e,
}
const HAIR = { dark: 0x2a2321, brown: 0x5a3a22, blond: 0xd9b46a, grey: 0xa8a8a8, red: 0xa0482a }
const SKIN = [0xf0c6a4, 0xe0b08a, 0xf3d2b8]
const WARM = 0xffd08a, GOLD = 0xffb43c

// ---------- the bulbs: one geometry of small octahedra, each with its own twinkle ----------
// blink: (phase 0..1, how deep it dims 0..1); the material turns them up after dark (uNight) and lets them twinkle
// in time (uT: the map's clock, held still when motion is reduced)
const uNight = uniform(0), uT = uniform(0)
let bulbMat = null
function bulbMaterial() {
  if (bulbMat) return bulbMat
  bulbMat = standardMat({ vertexColors: true, roughness: .4 })
  bulbMat.userData.noSnow = true
  const blink = attribute('blink', 'vec2')
  const wave = sin(uT.mul(blink.x.mul(2.2).add(1.1)).add(blink.x.mul(57))).mul(.5).add(.5)
  bulbMat.emissiveNode = vertexColor().rgb.mul(mix(float(.55), float(2.6), uNight)).mul(float(1).sub(blink.y.mul(wave)))
  return bulbMat
}
let needleMat = null
function needleMaterial() {
  if (!needleMat) { needleMat = standardMat({ vertexColors: true, roughness: .9, flatShading: true }); needleMat.userData.noSnow = true }
  return needleMat
}
const OCTA = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]]
const OCTA_FACES = [[0, 1, 2], [1, 3, 2], [3, 4, 2], [4, 0, 2], [1, 0, 5], [3, 1, 5], [4, 3, 5], [0, 4, 5]]
// list: [{ x, y, z, r, color, phase, depth, sx, sy, sz }]
export function bulbGeometry(list) {
  const n = list.length * 24, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), bl = new Float32Array(n * 2)
  let v = 0
  for (const b of list) {
    _c.set(b.color)
    const sx = (b.sx ?? 1) * b.r, sy = (b.sy ?? 1) * b.r, sz = (b.sz ?? 1) * b.r
    for (const f of OCTA_FACES) {
      const [a, c, d] = f.map(i => OCTA[i])
      const nx = Math.sign(a[0] + c[0] + d[0]), ny = Math.sign(a[1] + c[1] + d[1]), nz = Math.sign(a[2] + c[2] + d[2])
      for (const p of [a, c, d]) {
        pos[v * 3] = b.x + p[0] * sx; pos[v * 3 + 1] = b.y + p[1] * sy; pos[v * 3 + 2] = b.z + p[2] * sz
        nor[v * 3] = nx * .577; nor[v * 3 + 1] = ny * .577; nor[v * 3 + 2] = nz * .577
        col[v * 3] = _c.r; col[v * 3 + 1] = _c.g; col[v * 3 + 2] = _c.b
        bl[v * 2] = b.phase ?? 0; bl[v * 2 + 1] = b.depth ?? 0
        v++
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('blink', new THREE.BufferAttribute(bl, 2))
  return g
}

// ---------- the paving ----------
// a stable 0..1 hash of a cell
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }
function paving(w, d, groundY) {
  const nx = 48, nz = 28
  const dx = w / nx, dz = d / nz
  const x0 = -w / 2, z0 = -d / 2
  const pos = [], col = []
  const tri = (a, b, c, hex) => {
    pos.push(...a, ...b, ...c)
    _c.set(hex)
    for (let k = 0; k < 3; k++) col.push(_c.r, _c.g, _c.b)
  }
  const quad = (a, b, c, e, hex) => { tri(a, b, c, hex); tri(a, c, e, hex) }
  const yAt = (x, z) => groundY(x, z) + LIFT

  for (let i = 0; i < nx; i++) {
    const xa = x0 + i * dx, xb = xa + dx, xm = (xa + xb) / 2
    for (let j = 0; j < nz; j++) {
      const za = z0 + j * dz, zb = za + dz, zm = (za + zb) / 2
      const border = i === 0 || i === nx - 1 || j === 0 || j === nz - 1
      const walk = Math.abs(xm) < 2.4 || Math.abs(zm) < 2.2
      const r = Math.hypot(xm, zm), ring = r > FOUNTAIN_R + .4 && r < FOUNTAIN_R + 2.6
      const h = hash(i, j), k = .96 + h * .07
      // granite setts in warm and cool greys, a few rust-stained; pale slabs on the walks; a dark fan round the fountain
      const base = border ? 0x5f5b58 : ring ? 0x6f6a66 : walk ? 0xb3aca2 : h > .97 ? 0x968676 : h > .5 ? 0x8d8984 : 0x87837f
      _c.set(base).multiplyScalar(walk ? .97 + h * .06 : k)
      quad([xa, yAt(xa, za), za], [xa, yAt(xa, zb), zb], [xb, yAt(xb, zb), zb], [xb, yAt(xb, za), za], _c.getHex())
    }
  }

  // the kerb skirt, dropping into the slope so the edges never float
  const skirt = 0x7a746e, drop = 1.3, x1 = -x0, z1 = -z0
  for (let i = 0; i < nx; i++) {
    const xa = x0 + i * dx, xb = xa + dx
    quad([xb, yAt(xb, z0), z0], [xb, yAt(xb, z0) - drop, z0], [xa, yAt(xa, z0) - drop, z0], [xa, yAt(xa, z0), z0], skirt)
    quad([xa, yAt(xa, z1), z1], [xa, yAt(xa, z1) - drop, z1], [xb, yAt(xb, z1) - drop, z1], [xb, yAt(xb, z1), z1], skirt)
  }
  for (let j = 0; j < nz; j++) {
    const za = z0 + j * dz, zb = za + dz
    quad([x0, yAt(x0, za), za], [x0, yAt(x0, za) - drop, za], [x0, yAt(x0, zb) - drop, zb], [x0, yAt(x0, zb), zb], skirt)
    quad([x1, yAt(x1, zb), zb], [x1, yAt(x1, zb) - drop, zb], [x1, yAt(x1, za) - drop, za], [x1, yAt(x1, za), za], skirt)
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

// a drawing context: parts (vertex colours), glass and lamp parts, bulbs, all at heights above the draped ground
function drawer(groundY, season = 'summer') {
  const parts = [], glass = [], lamps = [], bulbs = [], needles = []
  const surf = (x, z) => groundY(x, z) + LIFT
  const put = (shape, color, x, y, z, pose) => parts.push(part(shape, color, { x, y, z, ...pose }))
  const block = (x, y, z, w, h, d, color, pose) => put(box(w, h, d), color, x, y, z, pose)
  // rotated about y round (x, z): local (lx, lz) to the lot's
  const turn = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c] }
  const bulb = (x, y, z, color = WARM, r = .06, depth = .4, more) => bulbs.push({ x, y, z, r, color, phase: hash(x * 7, z * 13 + y), depth, ...more })
  const string = (pts, colors = [WARM], r = .055, depth = .45) => pts.forEach((p, i) => bulb(p[0], p[1], p[2], colors[i % colors.length], r, depth))
  return { parts, glass, lamps, bulbs, needles, surf, put, block, turn, bulb, string, season }
}

// ---------- people ----------
function person(D, { x, z, ry = 0, scale = 1, coat, hair, hat = false, hatColor = 'red', legs = 0x34404f, seated = false, skin }, season) {
  const { put, block, surf, turn } = D
  const s = scale * HUMAN_H / 1.6, y = surf(x, z), at = turn(x, z, ry)
  const coatHex = COAT[coat] ?? coat, hairHex = HAIR[hair] ?? hair, skinHex = skin ?? SKIN[Math.floor(hash(x, z) * 3)]
  const hip = seated ? .45 * s : .74 * s
  if (!seated) for (const side of [-1, 1]) { const [lx, lz] = at(side * .085 * s, 0); block(lx, y, lz, .12 * s, hip, .14 * s, legs, { ry }) }
  else for (const side of [-1, 1]) { const [lx, lz] = at(side * .085 * s, .18 * s); block(lx, y + hip - .1 * s, lz, .12 * s, .12 * s, .42 * s, legs, { ry }) }
  // a long coat in winter and autumn, a short top in summer
  const long = season === 'winter' || season === 'autumn'
  put(cyl(.19 * s, long ? .22 * s : .17 * s, (long ? .78 : .6) * s, 8), coatHex, x, y + hip - (long ? .2 : .02) * s, z)
  for (const side of [-1, 1]) {
    const [ax, az] = at(side * .235 * s, 0)
    block(ax, y + hip + .05 * s, az, .085 * s, .52 * s, .1 * s, season === 'summer' && hash(x, z) > .5 ? skinHex : coatHex, { ry, rz: side * .08 })
  }
  if (season === 'winter') put(cyl(.13 * s, .15 * s, .09 * s, 8), hash(z, x) > .5 ? C.red : C.cream, x, y + hip + .56 * s, z)
  put(ball(.13 * s, 1), skinHex, x, y + hip + .76 * s, z)
  if (hat) {
    const hh = COAT[hatColor] ?? C.red
    if (season === 'winter' || season === 'autumn') {
      put(cyl(.13 * s, .14 * s, .16 * s, 8), hh, x, y + hip + .8 * s, z)
      if (season === 'winter') put(ball(.055 * s, 0), C.white, x, y + hip + 1.0 * s, z)
    } else {
      put(cyl(.24 * s, .24 * s, .02 * s, 10), hh, x, y + hip + .82 * s, z)
      put(cyl(.13 * s, .13 * s, .1 * s, 8), hh, x, y + hip + .82 * s, z)
    }
  } else put(ball(.14 * s, 1), hairHex, x, y + hip + .82 * s, z, { sy: .7 })
}

// ---------- the square: what stands all year ----------
function lantern(D, x, z) {
  const { put, block, surf } = D, y = surf(x, z)
  put(cyl(.13, .2, .5, 8), C.post, x, y - .2, z)
  put(cyl(.055, .075, 2.75, 8), C.post, x, y + .3, z)
  block(x, y + 2.95, z, .14, .1, .14, C.post)
  D.lamps.push(part(box(.34, .46, .34), 0xfff0c8, { x, y: y + 3.02, z }))
  for (const [dx, dz] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) block(x + dx, y + 3.0, z + dz, .035, .5, .035, C.post)
  put(cone(.33, .26, 4), C.post, x, y + 3.48, z, { ry: Math.PI / 4 })
  put(ball(.06, 0), C.post, x, y + 3.78, z)
}

function bench(D, x, z, ry = 0) {
  const { block, surf, turn } = D, y = surf(x, z), at = turn(x, z, ry)
  for (const lx of [-.75, .75]) { const [px, pz] = at(lx, 0); block(px, y - .2, pz, .1, .58, .44, C.post, { ry }) }
  for (const lz of [-.14, 0, .14]) { const [sx, sz] = at(0, lz); block(sx, y + .36, sz, 2.0, .06, .12, C.wood, { ry }) }
  for (const dy of [.5, .66]) { const [bx, bz] = at(0, .23); block(bx, y + dy, bz, 2.0, .1, .05, C.wood, { ry }) }
}

function planter(D, { x, z, s }) {
  const { put, block, surf } = D, y = surf(x, z)
  block(x, y - .35, z, 1.35, .82, 1.35, C.stone)
  block(x, y + .44, z, 1.48, .1, 1.48, C.granite)
  block(x, y + .44, z, 1.2, .05, 1.2, 0x4a3b2e)
  put(cyl(.11 * s, .16 * s, 2.1 * s, 6), 0x5c4a3c, x, y + .45, z)
}

function cafe(D) {
  const { put, block, surf } = D
  const { x: cx, z: cz } = CAFE, y = surf(cx, cz)
  for (const dx of [-1.4, 1.4]) put(cyl(.32, .32, .18, 10), C.dark, cx + dx, y + .22, cz - .78, { rx: Math.PI / 2 })
  block(cx, y - .15, cz, 5.2, .45, 2.0, C.dark)
  block(cx, y + .28, cz, 5.2, .82, 1.9, C.pink)
  block(cx, y + 1.1, cz - .08, 5.2, 1.05, 1.72, C.pink)
  D.glass.push(part(box(4.8, .9, .08), 0x9fd3ea, { x: cx, y: y + 1.18, z: cz + .82 }))
  for (const dx of [-2.45, 0, 2.45]) block(cx + dx, y + 1.1, cz + .86, .22, 1.05, .22, C.pink)
  block(cx, y + 2.15, cz, 5.38, .16, 2.08, C.cream)
  block(cx, y + 1.04, cz + 1.04, 5.1, .09, .5, C.cream)
  for (let i = 0; i < 21; i++) {
    const x = cx - 2.5 + i * .25, col = i % 2 ? C.cream : C.red
    put(box(.25, .06, 1.35), col, x, y + 2.12, cz + 1.62, { rx: .14 })
    block(x, y + 1.88, cz + 2.28, .25, .16, .06, col)
  }
  // the chalkboard menu
  const mx = cx - 3.3, mz = cz + 1.7, my = surf(mx, mz)
  block(mx, my - .15, mz, .62, 1.05, .1, C.dark)
  for (let i = 0; i < 4; i++) block(mx, my + .38 + i * .12, mz + .06, i % 2 ? .42 : .3, .03, .02, C.cream)
  person(D, { x: cx + .6, z: cz + .2, coat: 'white', hair: 'dark' }, 'summer')
}

function kiosk(D) {
  const { put, block, surf } = D
  const { x: kx, z: kz } = KIOSK, y = surf(kx, kz)
  block(kx, y - .35, kz, 7.6, .65, 4.8, C.stone)
  block(kx, y + .3, kz, 7.2, 2.5, 4.4, C.cream)
  for (const dx of [-3.55, 0, 3.55]) block(kx + dx, y + .3, kz + 2.22, .22, 2.5, .16, C.red)
  D.glass.push(part(box(5.2, 1.1, .08), 0x9fd3ea, { x: kx, y: y + 1.15, z: kz + 2.22 }))
  block(kx, y + 1.08, kz + 2.46, 5.4, .1, .52, C.wood)
  put(gable(7.8, 5.0, 1.75, .25), 0x3b4248, kx, y + 2.8, kz)
  for (let i = 0; i < 16; i++) {
    const x = kx - 2.62 + i * .35
    put(box(.35, .06, 1.1), i % 2 ? C.cream : C.pine, x, y + 2.38, kz + 2.75, { rx: .18 })
  }
  person(D, { x: kx - 1, z: kz + 1.4, ry: 0, coat: 'red', hair: 'blond' }, 'summer')
}

function square(w, d, groundY) {
  const D = drawer(groundY)
  D.parts.push(paving(w, d, groundY))
  // the fountain's octagonal granite basin
  const y = D.surf(0, 0)
  D.put(cyl(3.2, 3.4, .75, 8), C.granite, 0, y - .35, 0)
  cafe(D)
  kiosk(D)
  for (const p of PLANTERS) planter(D, p)
  for (const [x, z, ry] of BENCHES) bench(D, x, z, ry)
  for (const [x, z] of LAMPS) lantern(D, x, z)
  // the flagpoles by the Sibeliusbulevarden way in: Borgå's, Finland's
  for (const [fx, z] of FLAGS) {
    const fy = D.surf(fx, z), finn = z !== 0
    D.put(cyl(.06, .09, 6.2, 6), 0xf0f0ee, fx, fy - .3, z)
    D.put(ball(.11, 0), 0xe6b83c, fx, fy + 5.95, z)
    D.block(fx + .65, fy + 5.05, z, 1.25, .72, .06, finn ? 0xffffff : 0xb72b2b)
    if (finn) {
      D.block(fx + .65, fy + 5.34, z, 1.26, .14, .08, 0x1d4f9c)
      D.block(fx + .48, fy + 5.05, z, .14, .73, .08, 0x1d4f9c)
    } else D.block(fx + .65, fy + 5.28, z, .5, .3, .08, 0xf3c13a)
  }
  const g = new THREE.Group()
  g.add(mesh(merge(D.parts)))
  const gl = mesh(merge(D.glass), MAT.glass, { shadow: false }), lm = mesh(merge(D.lamps), MAT.lamp, { shadow: false })
  g.add(gl, lm)
  return g
}

// ---------- the seasons ----------
// a market tent: four white posts, a pyramid roof, a striped valance, a trestle counter with crates of goods
function tent(D, s) {
  const { put, block, surf } = D, { x, z, dir } = s, y = surf(x, z), canvas = C[s.canvas]
  const { w, d } = STALL.tent, hw = w / 2 - .1, hd = d / 2 - .1
  for (const dx of [-hw, hw]) for (const dz of [-hd, hd]) block(x + dx, y - .3, z + dz, .06, 2.35, .06, C.white)
  block(x, y + 2.0, z, w, .12, d, canvas)
  put(cone(2.05, .75, 4), canvas, x, y + 2.1, z, { ry: Math.PI / 4 })
  for (let i = 0; i < 8; i++) block(x - w / 2 + (i + .5) * w / 8, y + 1.8, z + dir * d / 2, w / 8, .24, .04, i % 2 ? C.cream : canvas)
  // a side wall of canvas at the back against the wind
  block(x, y + .2, z - dir * hd, w - .2, 1.7, .04, canvas)
  person(D, { x: x - .3, z: z - dir * .45, ry: dir > 0 ? 0 : Math.PI, coat: s.canvas === 'cream' ? 'navy' : 'beige', hair: hash(x, z) > .5 ? 'grey' : 'blond', hat: D.season !== 'summer', hatColor: 'white' }, D.season)
  counter(D, s, y, z + dir * .75, w - .4)
}

function counter(D, s, y, front, len) {
  const { block } = D, { x, dir } = s
  block(x, y - .25, front, len, .1, .7, C.cream)
  for (const dx of [-len / 2 + .15, len / 2 - .15]) block(x + dx, y - .28, front, .08, .9, .6, C.dark)
  block(x, y + .58, front, len, .06, .72, s.kind === 'hut' ? C.natural : 0xf1ece0)
  goods(D, s.goods, x, y + .64, front, len, dir)
  // the price board
  block(x + len / 2 - .25, y + .64, front + dir * .3, .32, .26, .03, C.white)
  block(x + len / 2 - .25, y + .72, front + dir * .32, .2, .04, .01, C.red)
}

// rows of goods on the counter (top: its height), and what stands on the ground in front
function goods(D, kind, x, top, front, len, dir) {
  const { put, block, surf } = D
  const crates = (n, color, h = .14) => { const cw = len / n - .06; for (let i = 0; i < n; i++) block(x - len / 2 + (i + .5) * len / n, top, front, cw, h, .55, color) }
  const grid = (n, m, shape, colors, size, lift = .14) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const gx = x - len / 2 + (i + .5) * len / n, gz = front + (j - (m - 1) / 2) * .5 / m
      const col = colors[(i + j) % colors.length]
      if (shape === 'ball') put(ball(size, 0), col, gx, top + lift + size * .6, gz)
      else if (shape === 'long') put(ball(size, 0), col, gx, top + lift + size * .4, gz, { sx: 2.2, sy: .6 })
      else if (shape === 'box') block(gx, top + lift, gz, size * 2, size * 1.4, size * 2, col)
      else if (shape === 'jar') put(cyl(size, size, size * 2.4, 7), col, gx, top + lift, gz)
      else if (shape === 'flat') block(gx, top + lift, gz, size * 2, size * .4, size * 1.6, col)
    }
  }
  const buckets = (colors, n = 4) => {
    for (let i = 0; i < n; i++) {
      const bx = x - len / 2 + (i + .5) * len / n, bz = front + dir * .65, by = surf(bx, bz)
      put(cyl(.17, .13, .32, 8), 0x2a4a3a, bx, by, bz)
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26 + i, r = k ? .09 : 0
        put(ball(.07, 0), colors[(i + k) % colors.length], bx + Math.cos(a) * r, by + .58 + (k ? 0 : .05), bz + Math.sin(a) * r)
      }
      put(cyl(.1, .06, .26, 6), 0x4f8a3a, bx, by + .3, bz)
    }
  }
  switch (kind) {
    case 'berries': crates(3, C.crate); grid(6, 3, 'box', [0xc81d2a, 0xd8262f, 0x48467e], .07); break
    case 'peas': crates(3, C.crate); grid(7, 3, 'long', [0x6fae3e, 0x83bf4a], .07); break
    case 'potatoes': crates(3, C.crate, .22); grid(7, 3, 'ball', [0xc9a46a, 0xd8b77c, 0xb98f56], .06, .22); break
    case 'flowers': crates(2, 0x3f3a33); grid(6, 2, 'ball', [0xe8457a, 0xf4d23c, 0x9b6bd4, 0xffffff], .1); buckets([0xf479a3, 0xf9d142, 0xe8402a, 0xffffff]); break
    case 'tulips': crates(2, 0x3f3a33); grid(6, 2, 'ball', [0xe8402a, 0xf4d23c, 0xf479a3], .08); buckets([0xe8402a, 0xf4d23c, 0xf479a3, 0xffffff, 0xd9612a], 5); break
    case 'seedlings': crates(3, 0x26262a, .06); grid(8, 4, 'ball', [0x5d9a3a, 0x77b04a, 0xd84a6a], .06, .06); break
    case 'bakery': crates(3, 0x8a5a30, .08); grid(6, 2, 'long', [0xb57a3e, 0xd9a25c, 0x6b4426], .09, .08); break
    case 'fish': crates(2, 0xe8eef2, .1); grid(6, 2, 'long', [0xa9b4bc, 0xc98a4a, 0x8c979f], .09, .1); break
    case 'apples': crates(3, C.crate, .22); grid(7, 3, 'ball', [0xc8282a, 0x9cbc3a, 0xd84a2a], .065, .22); break
    case 'lingon': crates(3, C.carton); grid(6, 3, 'jar', [0xa8141e, 0xb81c24], .07); break
    case 'mushrooms': crates(3, 0x9a7a4a, .12); grid(7, 3, 'ball', [0xe0a83a, 0xd99a2e, 0x8a6a3a], .06, .12); break
    case 'pumpkins':
      crates(2, C.crate); grid(5, 2, 'ball', [0xe8722c, 0xd9a03a, 0x6a8a3a], .11)
      for (let i = 0; i < 5; i++) { const px = x - len / 2 + (i + .5) * len / 5, pz = front + dir * .75; put(ball(.26 + hash(px, 1) * .1, 1), i % 3 ? 0xe8722c : 0xe39a2c, px, surf(px, pz) + .2, pz, { sy: .75 }) }
      break
    case 'woollens': crates(3, 0x7a5a3a, .1); grid(6, 2, 'flat', [0xc8352e, 0xffffff, 0x2f4e72, 0x6b6f3a], .13, .1); break
    case 'glogg':
      crates(1, 0x5b3a26, .08)
      for (const dx of [-.45, .45]) { put(cyl(.24, .22, .4, 10), 0x2a2a2e, x + dx, top + .08, front); put(cyl(.2, .2, .02, 10), 0x7a1420, x + dx, top + .47, front) }
      grid(6, 1, 'jar', [0xf1f1ec, 0xc8352e], .045, .08); break
    case 'gingerbread': crates(3, C.natural, .06); grid(6, 3, 'flat', [0x8a4a22, 0x9a5a2a], .09, .06); break
    case 'candles': crates(3, 0x3a2a22, .06); grid(7, 3, 'jar', [0xf4efe2, 0xc8352e, 0xe9c76a], .05, .06); break
    case 'ornaments': crates(2, 0x2a3a32, .08); grid(7, 2, 'ball', [0xc8352e, 0xe9b33a, 0xf1f1ec, 0x2f6b5c], .07, .08); break
    case 'sausage': crates(1, 0x26262a, .2); grid(8, 2, 'long', [0x8a3a22, 0xa04a2a], .05, .2); break
    case 'honey': crates(3, C.natural, .06); grid(7, 3, 'jar', [0xe9a32a, 0xd88a1a], .06, .06); break
  }
}

// a Christmas hut: a wooden cabin with its front shutter propped up as an awning, a spruce garland, lights on the eave
function hut(D, s) {
  const { put, block, surf, turn } = D, { x, z, dir } = s, y = surf(x, z), wall = C[s.canvas]
  const { w, d } = STALL.hut, ry = dir > 0 ? 0 : Math.PI, at = turn(x, z, ry)
  const box3 = (lx, ly, lz, bw, bh, bd, color, pose = {}) => { const [px, pz] = at(lx, lz); block(px, y + ly, pz, bw, bh, bd, color, { ry, ...pose }) }
  box3(0, -.3, 0, w + .1, .34, d + .1, 0x4a3a2c)
  box3(0, 0, -d / 2 + .05, w, 2.2, .1, wall)
  for (const sx of [-1, 1]) box3(sx * (w / 2 - .05), 0, 0, .1, 2.2, d, wall)
  box3(0, 0, d / 2 - .05, w, .95, .1, wall)
  box3(0, 1.85, d / 2 - .05, w, .35, .1, wall)
  for (const sx of [-1, 1]) box3(sx * (w / 2 - .12), 0, d / 2 - .02, .14, 2.2, .14, C.cream)
  // the shutter propped up over the counter
  box3(0, 1.98, d / 2 + .38, w - .1, .06, .8, wall, { rx: -.38 * dir })
  const [rx, rz] = at(0, 0)
  put(gable(w + .4, d + .5, .95, 0), 0x3a3330, rx, y + 2.2, rz, { ry })
  // the sign over the front and the spruce garland along the counter with red bows
  box3(0, 2.4, d / 2 + .2, 1.6, .32, .05, C.cream)
  box3(0, 2.46, d / 2 + .23, 1.1, .06, .02, wall)
  box3(0, .82, d / 2 + .06, w - .1, .16, .16, C.spruce)
  for (const sx of [-1, 0, 1]) box3(sx * (w / 2 - .4), .78, d / 2 + .15, .16, .16, .06, C.red)
  person(D, { x: at(.3, -.25)[0], z: at(.3, -.25)[1], ry, coat: 'red', hair: 'grey', hat: true, hatColor: 'red' }, 'winter')
  // the counter's goods, seen through the open front
  const [fx, fz] = at(0, d / 2 - .45)
  block(fx, y + .92, fz, w - .3, .06, .6, C.natural, { ry })
  goods(D, s.goods, fx, y + .98, fz, w - .5, dir)
  // the lights along the eave and up the gable's edge
  for (let i = 0; i <= 9; i++) { const [bx, bz] = at(-w / 2 - .15 + (w + .3) * i / 9, d / 2 + .28); D.bulb(bx, y + 2.17, bz, WARM, .05, .3) }
  for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) { const [bx, bz] = at(sx * (w / 2 + .18) * (1 - i / 4), d / 2 + .28); D.bulb(bx, y + 2.2 + .95 * i / 4, bz, WARM, .05, .3) }
}

function umbrellaTable(D, { x, z, top }) {
  const { put, surf } = D, y = surf(x, z)
  put(cyl(.5, .5, .06, 10), C.cream, x, y + .62, z)
  put(cyl(.05, .05, .7, 6), C.dark, x, y - .1, z)
  put(cyl(.035, .035, 2.4, 6), C.dark, x, y + .6, z)
  if (top) put(cone(1.25, .45, 8), C[top], x, y + 2.15, z)
  else put(cyl(.12, .06, 1.1, 8), C.cream, x, y + 1.6, z)
  for (const a of [0, 1.6, 3.2, 4.7]) {
    const cx = x + Math.cos(a) * .8, cz = z + Math.sin(a) * .8
    put(cyl(.2, .2, .05, 8), C.dark, cx, y + .38, cz)
    for (const k of [-1, 1]) put(cyl(.02, .02, .6, 4), C.dark, cx + Math.cos(a + k) * .12, y - .2, cz + Math.sin(a + k) * .12)
  }
  if (top && hash(x, z) > .35) person(D, { x: x + .8, z, ry: -Math.PI / 2, coat: D.season === 'summer' ? 'sky' : 'beige', hair: 'blond', seated: true }, D.season)
}

function van(D, { x, z, color }) {
  const { put, block, surf } = D, y = surf(x, z), body = color === 'blue' ? 0x2f5a9a : 0xeeeeea
  block(x - .4, y + .1, z, 3.4, 1.9, 1.9, body)
  block(x + 1.75, y + .1, z, 1.0, 1.25, 1.85, body)
  block(x + 1.6, y + 1.0, z, .7, .55, 1.8, 0x22303a, { rz: .45 })
  block(x + 1.75, y + .7, z, 1.02, .4, 1.87, 0x22303a)
  for (const wx of [-1.5, 1.6]) for (const wz of [-.85, .85]) put(cyl(.32, .32, .22, 10), 0x1d1d1f, x + wx, y + .32, z + wz - .11 * Math.sign(wz), { rx: Math.PI / 2 })
}

function crown(D, { x, z, s }, look) {
  const { put, surf } = D, y = surf(x, z) + .45
  const tone = look === 'autumn' ? [0xd99a2c, 0xe0b23a, 0xc8642a] : look === 'blossom' ? [0x8cbf55, 0xa6d066, 0x7aae48] : [0x4f7f3a, 0x6b9a45, 0x3f6e33]
  const k = look === 'blossom' ? .82 : look === 'autumn' ? .92 : 1
  put(ball(1.2 * s * k, 1), tone[2], x, y + 2.0 * s, z, { sy: .78 })
  put(ball(1.05 * s * k, 1), tone[0], x, y + 2.75 * s, z, { sy: .9, ry: .5 })
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + x
    put(ball(.45 * s * k, 0), tone[i % 2 ? 1 : 0], x + Math.cos(a) * .85 * s * k, y + 2.4 * s, z + Math.sin(a) * .85 * s * k)
  }
  // the four trees by Mannerheimgatan and Alexandersgatan blossom in spring
  if (look === 'blossom' && Math.abs(x) < 20) for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = .8 + hash(i, x) * .5
    put(ball(.22 * s, 0), i % 3 ? 0xf6d4e0 : 0xffffff, x + Math.cos(a) * r * s, y + (2.2 + hash(x, i) * 1.2) * s, z + Math.sin(a) * r * s)
  }
}

// a bare tree: branches spreading from the trunk's top, each with two twigs; in winter fairy lights along them
function bareTree(D, { x, z, s }) {
  const { put, surf } = D, y = surf(x, z) + .45, top = y + 2.0 * s
  for (let i = 0; i < 6; i++) {
    const yaw = i * 1.047 + x * .3, tilt = .55 + hash(i, z) * .3, len = (1.5 + hash(z, i) * .5) * s
    const dir = [-Math.sin(tilt) * Math.cos(yaw), Math.cos(tilt), Math.sin(tilt) * Math.sin(yaw)]
    put(cyl(.035 * s, .07 * s, len, 5), 0x4e3f33, x, top - .2 * s, z, { rz: tilt, ry: yaw })
    const ex = x + dir[0] * len, ey = top - .2 * s + dir[1] * len, ez = z + dir[2] * len
    for (const k of [-1, 1]) {
      const t2 = tilt * .6, y2 = yaw + k * .5, l2 = len * .6
      put(cyl(.02 * s, .035 * s, l2, 4), 0x4e3f33, ex - dir[0] * len * .3, ey - dir[1] * len * .3, ez - dir[2] * len * .3, { rz: t2, ry: y2 })
      const d2 = [-Math.sin(t2) * Math.cos(y2), Math.cos(t2), Math.sin(t2) * Math.sin(y2)]
      for (let j = 1; j <= 4; j++) {
        const f = j / 4
        D.bulb(ex - dir[0] * len * .3 + d2[0] * l2 * f, ey - dir[1] * len * .3 + d2[1] * l2 * f, ez - dir[2] * len * .3 + d2[2] * l2 * f, WARM, .045, .55)
      }
    }
    for (let j = 1; j <= 5; j++) { const f = j / 5; D.bulb(x + dir[0] * len * f, top - .2 * s + dir[1] * len * f, z + dir[2] * len * f, WARM, .045, .55) }
  }
  // lights wound round the trunk
  for (let j = 0; j < 18; j++) { const a = j * 1.1; D.bulb(x + Math.cos(a) * .15 * s, y + .2 + j * .1 * s, z + Math.sin(a) * .15 * s, WARM, .04, .5) }
}

function fountain(D, running) {
  const { put, surf } = D, y = surf(0, 0)
  put(cyl(2.65, 2.65, .14, 8), running ? 0x5e98ad : 0x6a655f, 0, y + .26, 0)
  put(cyl(.65, .9, 1.8, 8), C.stone, 0, y + .35, 0)
  put(cyl(1.15, .35, .36, 8), C.granite, 0, y + 2.0, 0)
  put(cyl(.22, .32, 1.0, 8), C.stone, 0, y + 2.3, 0)
  if (running) {
    put(cyl(1.12, 1.12, .06, 8), 0x7fb4c6, 0, y + 2.33, 0)
    put(cyl(1.18, 1.28, 1.75, 10), 0xbfe0ea, 0, y + .45, 0)
    put(cyl(.05, .09, 1.4, 6), 0xd8eef4, 0, y + 3.25, 0)
    put(ball(.2, 0), 0xe6f4f8, 0, y + 4.6, 0, { sy: .7 })
  } else {
    put(ball(.36, 0), 0xb3aca2, 0, y + 3.5, 0)
    for (let i = 0; i < 9; i++) put(ball(.12, 0), i % 2 ? 0xd99a2c : 0xc8642a, Math.cos(i * 2.2) * (1.2 + i * .13), y + .36, Math.sin(i * 2.2) * (1.2 + i * .13), { sy: .25 })
  }
}

// the Christmas tree on the fountain, boarded over for the winter: a spruce in tiers, red and gold baubles, a spiral of
// warm lights and a star
function christmasTree(D) {
  const { put, surf } = D, y = surf(0, 0)
  put(cyl(3.25, 3.25, .1, 8), 0x6e4e32, 0, y + .38, 0)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8
    D.block(Math.cos(a) * 3.0, y + .48, Math.sin(a) * 3.0, .5, .5, .5, i % 2 ? C.red : 0xe9b33a, { ry: -a })
  }
  put(cyl(.3, .38, 1.2, 8), 0x4a3528, 0, y + .45, 0)
  const tiers = 8, base = y + 1.1, step = (XMAS_TREE.h - 2.6) / tiers, th = 2.4
  const radius = i => XMAS_TREE.r * (1 - i / (tiers + .6))
  // (the needles in a material of their own that the snow leaves green: on tiers this shallow it would cover them all;
  // a thin white rim on each tier's top is the snow they hold)
  for (let i = 0; i < tiers; i++) {
    D.needles.push(part(cone(radius(i), th, 10), [0x1d4529, 0x22502f, 0x1a3f26][i % 3], { y: base + i * step, ry: i * .4 }))
    if (i < tiers - 1) D.needles.push(part(cone(radius(i) * .62, th * .2, 10), 0xe8edf2, { y: base + i * step + th * .62, ry: i * .4 }))
  }
  // the surface's radius at height h (the widest tier there)
  const at = h => { let r = 0; for (let i = 0; i < tiers; i++) { const t = (h - base - i * step) / th; if (t >= 0 && t <= 1) r = Math.max(r, radius(i) * (1 - t)) } return r }
  for (let i = 0; i < 44; i++) {
    const h = base + .4 + hash(i, 3) * (XMAS_TREE.h - 2.4), a = i * 2.39996, r = at(h) * .92
    D.needles.push(part(ball(.13, 0), [C.red, 0xe9b33a, 0xc8c8cc][i % 3], { x: Math.cos(a) * r, y: h, z: Math.sin(a) * r }))
  }
  const n = 300, turns = 11
  for (let i = 0; i < n; i++) {
    const t = i / n, h = base + .25 + t * (XMAS_TREE.h - 1.8), a = t * turns * Math.PI * 2, r = at(h) + .05
    D.bulb(Math.cos(a) * r, h, Math.sin(a) * r, i % 9 ? WARM : GOLD, .07, .5)
  }
  const sy = y + XMAS_TREE.h + .55
  D.bulb(0, sy, 0, GOLD, .26, 0)
  for (const [sx, sY, sz] of [[2.6, .45, .45], [.45, 2.6, .45], [.45, .45, 2.6]]) D.bulb(0, sy, 0, 0xffe08a, .26, .08, { sx, sy: sY, sz })
}

// a light arch over a way in: two posts and a semicircle, with lights all along it
function arch(D, { x, z, w, along }) {
  const { put, surf } = D, y = surf(x, z), post = 2.8, R = w / 2
  const p = (u, h) => along === 'z' ? [x, y + h, z + u] : [x + u, y + h, z]
  for (const k of [-1, 1]) { const [px, py, pz] = p(k * R, 0); put(cyl(.07, .1, post, 6), C.post, px, py - .2, pz) }
  const pts = []
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * i / 14, [px, py, pz] = p(-Math.cos(a) * R, post + Math.sin(a) * R)
    pts.push([px, py, pz])
    if (i) {
      const [qx, qy, qz] = pts[i - 1], mid = [(px + qx) / 2, (py + qy) / 2, (pz + qz) / 2], len = Math.hypot(px - qx, py - qy, pz - qz)
      const tilt = Math.atan2(py - qy, along === 'z' ? pz - qz : px - qx)
      put(box(along === 'z' ? .06 : len + .02, .06, along === 'z' ? len + .02 : .06), C.post, mid[0], mid[1] - .03, mid[2], along === 'z' ? { rx: -tilt } : { rz: tilt })
    }
  }
  for (let k = -1; k <= 1; k += 2) for (let i = 0; i <= 6; i++) { const [px, py, pz] = p(k * R, post * i / 6); D.bulb(px, py, pz, WARM, .06, .4) }
  for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28, [px, py, pz] = p(-Math.cos(a) * R, post + Math.sin(a) * R); D.bulb(px, py, pz, i % 4 ? WARM : 0xff5a4a, .07, .5) }
  // the star hung at its top
  const [sx, sy, sz] = p(0, post + R - .5)
  D.bulb(sx, sy, sz, GOLD, .13, .1, { sx: 1.5, sy: 1.5, sz: .5 })
}

function fireBasket(D, { x, z }) {
  const { put, surf } = D, y = surf(x, z)
  for (let i = 0; i < 3; i++) { const a = i * 2.094; put(cyl(.03, .03, .8, 4), C.dark, x + Math.cos(a) * .28, y - .05, z + Math.sin(a) * .28, { rz: Math.cos(a) * .25, rx: -Math.sin(a) * .25 }) }
  put(cyl(.42, .22, .32, 10), 0x2a2622, x, y + .6, z)
  for (let i = 0; i < 4; i++) put(box(.6, .1, .1), 0x3a2618, x, y + .9, z, { ry: i * .8 })
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = hash(i, x) * .25; D.bulb(x + Math.cos(a) * r, y + .95 + hash(x, i) * .25, z + Math.sin(a) * r, i % 3 ? 0xff6a1a : 0xffb030, .1, .75, { sy: 1.6 }) }
}

function snowPile(D, { x, z, r }) {
  const { put, surf } = D, y = surf(x, z)
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, d = i ? r * .45 : 0; put(ball(r * (i ? .7 : 1), 1), 0xf4f6f8, x + Math.cos(a) * d, y - .1, z + Math.sin(a) * d, { sy: .55 }) }
}

function extra(D, e) {
  const { put, block, surf } = D, y = surf(e.x, e.z)
  if (e.kind === 'balloons') {
    // the May Day balloon seller: a bunch on strings from the hand
    person(D, { x: e.x, z: e.z, coat: 'yellow', hair: 'dark', hat: true, hatColor: 'white' }, 'spring')
    const cols = [0xe8402a, 0xf4d23c, 0x3f6fb5, 0xf1f1ec, 0x6fbf4a, 0xe58fb0, 0xc0c4c8]
    put(cyl(.012, .012, 1.4, 3), 0xdddddd, e.x + .35, y + 1.0, e.z)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = .2 + (i % 4) * .14
      put(ball(.22, 1), cols[i % cols.length], e.x + .35 + Math.cos(a) * r, y + 2.6 + (i % 3) * .3, e.z + Math.sin(a) * r, { sy: 1.2 })
    }
  } else if (e.kind === 'icecream') {
    block(e.x, y + .1, e.z, 1.7, .95, .9, C.white)
    block(e.x, y + .55, e.z + .46, 1.7, .16, .02, C.blue)
    for (const k of [-1, 1]) put(cyl(.28, .28, .08, 10), C.dark, e.x + k * .6, y + .1, e.z - .47, { rx: Math.PI / 2 })
    put(cyl(.035, .035, 2.2, 6), C.dark, e.x, y + 1.05, e.z)
    put(cone(1.25, .4, 8), 0xf4d23c, e.x, y + 2.25, e.z)
    person(D, { x: e.x, z: e.z - .8, coat: 'white', hair: 'red', hat: true, hatColor: 'white' }, 'summer')
  } else if (e.kind === 'santa') {
    // Santa on his sleigh by the Christmas tree, a reindeer in front and two children come to see him
    const sx = e.x - .4
    block(sx, y + .05, e.z, 2.0, .5, 1.1, 0xb8202a)
    block(sx - .75, y + .55, e.z, .5, .8, 1.1, 0xb8202a)
    for (const k of [-1, 1]) {
      block(sx, y - .15, e.z + k * .45, 2.4, .08, .08, 0xe9b33a)
      block(sx + 1.15, y + .0, e.z + k * .45, .1, .35, .08, 0xe9b33a, { rz: .5 })
    }
    person(D, { x: sx - .2, z: e.z, ry: -Math.PI / 2, coat: 0xc8202a, legs: 0xc8202a, hair: 0xf4f4f0, hat: true, hatColor: 'red', seated: true, skin: 0xf0c6a4 }, 'winter')
    put(ball(.16, 1), 0xf4f4f0, sx - .05, y + 1.2, e.z, { sy: 1.2 })
    const rx = e.x + 1.9
    block(rx, y + .6, e.z, 1.1, .5, .42, 0x7a5236)
    for (const dx of [-.4, .4]) for (const dz of [-.14, .14]) block(rx + dx, y - .2, e.z + dz, .1, .85, .1, 0x5a3a26)
    block(rx + .6, y + .95, e.z, .18, .55, .2, 0x7a5236, { rz: -.4 })
    put(ball(.17, 0), 0x7a5236, rx + .8, y + 1.45, e.z, { sx: 1.4 })
    put(ball(.06, 0), 0xd81e1e, rx + 1.02, y + 1.42, e.z)
    for (const k of [-1, 1]) {
      put(cyl(.02, .03, .45, 4), 0xd9c8a8, rx + .75, y + 1.55, e.z + k * .1, { rx: k * -.6 })
      put(cyl(.015, .02, .2, 4), 0xd9c8a8, rx + .75, y + 1.8, e.z + k * .3, { rz: .7 })
    }
    person(D, { x: e.x + .3, z: e.z + 1.5, ry: Math.PI, scale: .62, coat: 'pink', hair: 'blond', hat: true, hatColor: 'white' }, 'winter')
    person(D, { x: e.x - .6, z: e.z + 1.6, ry: Math.PI, scale: .7, coat: 'blue', hair: 'brown', hat: true, hatColor: 'red' }, 'winter')
  }
}

// a season's own meshes: { group, pools }
function seasonLayer(plan, groundY) {
  const D = drawer(groundY, plan.season), winter = plan.season === 'winter'
  for (const s of plan.stalls) (s.kind === 'hut' ? hut : tent)(D, s)
  for (const t of plan.tables) umbrellaTable(D, t)
  for (const v of plan.vans) van(D, v)
  for (const f of plan.fires) fireBasket(D, f)
  for (const p of plan.piles) snowPile(D, p)
  for (const e of plan.extras) extra(D, e)
  for (const a of plan.arches) arch(D, a)
  for (const p of PLANTERS) {
    if (plan.trees === 'bare') bareTree(D, p)
    else crown(D, p, plan.trees)
  }
  if (plan.centre === 'christmasTree') christmasTree(D)
  else fountain(D, plan.centre === 'fountain')
  for (const l of plan.leaves) D.block(l.x, D.surf(l.x, l.z) + .005, l.z, l.s, .025, l.s * .7, l.tone > .6 ? 0xc8642a : l.tone > .3 ? 0xd99a2c : 0x9a6a2a, { ry: l.tone * 6 })
  for (const p of plan.people) person(D, p, plan.season)
  // the lamps dressed for the season: flower baskets in summer, spruce wreaths with red bows in winter
  for (const [x, z] of LAMPS) {
    const y = D.surf(x, z)
    if (plan.season === 'summer') {
      D.put(cyl(.32, .18, .28, 8), 0x3a3a34, x, y + 2.3, z)
      for (let i = 0; i < 7; i++) D.put(ball(.13, 0), [0xe8457a, 0xf4d23c, 0xffffff, 0xd8262f][i % 4], x + Math.cos(i * .9) * .25, y + 2.62, z + Math.sin(i * .9) * .25)
    } else if (winter) {
      D.put(cyl(.3, .3, .1, 10), C.spruce, x, y + 2.4, z)
      D.block(x, y + 2.25, z + .3, .16, .24, .05, C.red)
    }
  }
  // the café's awning and the kiosk's eave hung with lights in winter
  if (winter) {
    const cy = D.surf(CAFE.x, CAFE.z)
    for (let i = 0; i <= 18; i++) D.bulb(CAFE.x - 2.55 + i * 5.1 / 18, cy + 1.82, CAFE.z + 2.34, i % 3 ? WARM : 0xff5a4a, .05, .4)
    const ky = D.surf(KIOSK.x, KIOSK.z)
    for (let i = 0; i <= 22; i++) D.bulb(KIOSK.x - 3.9 + i * 7.8 / 22, ky + 2.72, KIOSK.z + 2.75, WARM, .05, .35)
    for (const s of plan.strings) {
      const a = [s.a[0], D.surf(s.a[0], s.a[2]) + s.a[1], s.a[2]], b = [s.b[0], D.surf(s.b[0], s.b[2]) + s.b[1], s.b[2]]
      D.string(catenary(a, b, s.sag), [WARM, WARM, GOLD], .06, .5)
    }
  }
  const g = new THREE.Group()
  g.name = `torg-${plan.season}`
  g.add(mesh(merge(D.parts)))
  if (D.needles.length) g.add(mesh(merge(D.needles), needleMaterial()))
  if (D.bulbs.length) {
    const lights = mesh(bulbGeometry(D.bulbs), bulbMaterial(), { shadow: false, receive: false })
    lights.name = 'lights'
    g.add(lights)
  }
  // pools of light after dark: under the lanterns all year; in winter round the tree, the fires, the arches and huts
  const pool = (x, z, r, k) => ({ x, z, r, k, y: D.surf(x, z) + .03 })
  const list = LAMPS.map(([x, z]) => pool(x, z, 4.2, .7))
  if (winter) {
    list.push(pool(0, 0, 10, 1.1))
    for (const f of plan.fires) list.push(pool(f.x, f.z, 3.4, 1))
    for (const a of plan.arches) list.push(pool(a.x, a.z, 3.6, .7))
    for (const s of plan.stalls) list.push(pool(s.x, s.z + s.dir * 2.2, 2.6, .6))
  }
  const pools = lightPools(list, 0)
  g.add(pools)
  return { group: g, pools, bulbs: D.bulbs.length }
}

// Borgå torg as a group: the square, and the season's layer on it. group.setSeason(season) shows a season (built the
// first time); group.update(t, night) turns the lights up after dark and lets them twinkle (t: seconds; 0 holds them).
export function marketSquare(w, d, groundY = () => 0, { season = 'summer' } = {}) {
  const group = new THREE.Group()
  group.add(square(w, d, groundY))
  const layers = {}
  let shown = null, night = 0
  group.setSeason = s => {
    if (!MARKET_SEASONS.includes(s) || s === shown) return
    if (!layers[s]) { layers[s] = seasonLayer(marketPlan(s), groundY); group.add(layers[s].group) }
    for (const [k, l] of Object.entries(layers)) l.group.visible = k === s
    shown = s
    layers[s].pools.userData.setNight(night)
  }
  group.update = (t, n) => {
    uT.value = t; uNight.value = n
    if (n !== night) { night = n; layers[shown]?.pools.userData.setNight(n) }
  }
  group.layer = s => layers[s] ?? null
  Object.defineProperty(group, 'season', { get: () => shown })
  group.setSeason(season)
  return group
}
