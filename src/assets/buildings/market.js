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
import { uniform, attribute, vertexColor, mix, sin, float, vec2, vec3, uv, positionLocal, length, abs, exp, fract, floor, smoothstep, max } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { part, box, cyl, cone, ball, gable, merge, mesh, MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { lightPools } from './refinerysite.js'
import {
  marketPlan, catenary, MARKET_SEASONS, CAFE, KIOSK, FOUNTAIN_R, PLANTERS, BENCHES, LAMPS, FLAGS, XMAS_TREE, STALL, BINS, RACK,
} from '../../world/marketplan.js'
import { HUMAN_H } from '../people/person.js'

const LIFT = .22
const _c = new THREE.Color(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler()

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
  // (clean(fn): what fn draws goes on the material the snow leaves alone, as the Christmas tree's needles)
  let into = parts
  const clean = fn => { into = needles; try { fn() } finally { into = parts } }
  const put = (shape, color, x, y, z, pose) => into.push(part(shape, color, { x, y, z, ...pose }))
  const block = (x, y, z, w, h, d, color, pose) => put(box(w, h, d), color, x, y, z, pose)
  // rotated about y round (x, z): local (lx, lz) to the lot's
  const turn = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c] }
  const bulb = (x, y, z, color = WARM, r = .06, depth = .4, more) => bulbs.push({ x, y, z, r, color, phase: hash(x * 7, z * 13 + y), depth, ...more })
  const string = (pts, colors = [WARM], r = .055, depth = .45) => pts.forEach((p, i) => bulb(p[0], p[1], p[2], colors[i % colors.length], r, depth))
  // a round rod from a to b ([x, y, z]), r0 thick at a and r1 at b
  const rod = (a, b, r0, r1, color, seg = 6) => {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = _d.length()
    _q.setFromUnitVectors(_up, _d.divideScalar(len)); _e.setFromQuaternion(_q, 'XYZ')
    into.push(part(cyl(r1, r0, len, seg), color, { x: a[0], y: a[1], z: a[2], rx: _e.x, ry: _e.y, rz: _e.z }))
  }
  // a rod through several points
  const bend = (pts, r, color, seg = 5) => { for (let i = 1; i < pts.length; i++) rod(pts[i - 1], pts[i], r, r, color, seg) }
  return { parts, glass, lamps, bulbs, needles, surf, put, block, turn, bulb, string, rod, bend, clean, season }
}

// ---------- people ----------
function person(D, { x, z, ry = 0, scale = 1, coat, hair, hat = false, hatColor = 'red', legs = 0x34404f, seated = false, skin }, season) {
  const { put, block, surf, turn } = D
  const s = scale * HUMAN_H / 1.6, y = surf(x, z), at = turn(x, z, ry)
  const coatHex = COAT[coat] ?? coat, hairHex = HAIR[hair] ?? hair, skinHex = skin ?? SKIN[Math.floor(hash(x, z) * 3)]
  const hip = seated ? .45 * s : .74 * s
  const shoe = season === 'winter' ? 0x3a2a20 : season === 'summer' && hash(z, x) > .6 ? 0xeeeeea : 0x2a2622
  for (const side of [-1, 1]) {
    // standing: legs and shoes; seated: thighs forward, shins down to the shoes
    const toe = seated ? .38 * s : .03 * s
    if (!seated) { const [lx, lz] = at(side * .085 * s, 0); block(lx, y, lz, .12 * s, hip, .14 * s, legs, { ry }) }
    else {
      const [tx, tz] = at(side * .085 * s, .18 * s); block(tx, y + hip - .1 * s, tz, .12 * s, .12 * s, .42 * s, legs, { ry })
      const [sx, sz] = at(side * .085 * s, toe); block(sx, y + .04 * s, sz, .11 * s, hip - .08 * s, .12 * s, legs, { ry })
    }
    const [fx, fz] = at(side * .085 * s, toe + .04 * s); block(fx, y, fz, .13 * s, .07 * s, .22 * s, shoe, { ry })
  }
  // a long coat in winter and autumn, a short top in summer
  const long = season === 'winter' || season === 'autumn'
  put(cyl(.19 * s, long ? .22 * s : .17 * s, (long ? .78 : .6) * s, 8), coatHex, x, y + hip - (long ? .2 : .02) * s, z)
  for (const side of [-1, 1]) {
    const [ax, az] = at(side * .235 * s, 0)
    block(ax, y + hip + .05 * s, az, .085 * s, .52 * s, .1 * s, season === 'summer' && hash(x, z) > .5 ? skinHex : coatHex, { ry, rz: side * .08 })
    const [hx, hz] = at(side * .255 * s, 0)
    put(ball(.045 * s, 0), season === 'winter' ? (hash(x, side) > .5 ? C.red : 0x2a2a2e) : skinHex, hx, y + hip + .03 * s, hz)
  }
  // some carry what they bought: a paper bag or a tote
  if (!seated && scale > .8 && hash(x * 3, z) > .7) {
    const [bx, bz] = at(.3 * s, 0)
    block(bx, y + hip - .32 * s, bz, .1 * s, .3 * s, .24 * s, [0xc8a46a, 0xe9e2d0, 0x2f6b5c, C.red][Math.floor(hash(z, 3) * 4)], { ry })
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
  for (const lx of [-.95, .95]) { const [px, pz] = at(lx, -.02); block(px, y + .42, pz, .06, .2, .06, C.post, { ry }); block(px, y + .62, pz, .08, .04, .42, C.post, { ry }) }
}

// a litter bin: a green drum on a post with a domed lid
function bin(D, x, z) {
  const { put, surf } = D, y = surf(x, z)
  put(cyl(.04, .04, .5, 5), C.post, x, y - .1, z)
  put(cyl(.24, .22, .62, 10), 0x2f5a44, x, y + .25, z)
  put(cyl(.25, .25, .04, 10), 0x24332e, x, y + .86, z)
  put(ball(.24, 1), 0x24332e, x, y + .88, z, { sy: .35 })
  put(cyl(.25, .25, .05, 10), 0xc8c2b4, x, y + .45, z)
}

// the bike rack by the kiosk: low steel hoops
function rack(D) {
  const { surf, bend } = D
  for (let i = 0; i < 5; i++) {
    const z = RACK.z - RACK.len / 2 + i * RACK.len / 4, y = surf(RACK.x, z)
    bend([[RACK.x - .35, y - .1, z], [RACK.x - .35, y + .55, z], [RACK.x - .25, y + .72, z], [RACK.x + .25, y + .72, z], [RACK.x + .35, y + .55, z], [RACK.x + .35, y - .1, z]], .025, 0x9aa0a4, 4)
  }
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
  basin(D)
  cafe(D)
  kiosk(D)
  for (const p of PLANTERS) planter(D, p)
  for (const [x, z, ry] of BENCHES) bench(D, x, z, ry)
  for (const [x, z] of LAMPS) lantern(D, x, z)
  for (const [x, z] of BINS) bin(D, x, z)
  rack(D)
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
  for (const dx of [-hw, hw]) for (const dz of [-hd, hd]) {
    block(x + dx, y - .3, z + dz, .06, 2.35, .06, C.white)
    // (the legs held down by weights: market tents blow over without them)
    block(x + dx, y - .02, z + dz, .24, .14, .24, 0x8c8a84)
  }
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
  // the boarding's seams on the sides and the back, a wreath on one side, and a stove pipe where something is cooked
  _c.set(wall).multiplyScalar(.72)
  const seam = _c.getHex()
  for (const h of [.45, .9, 1.35, 1.8]) {
    for (const sx of [-1, 1]) box3(sx * (w / 2 + .005), h, 0, .02, .03, d - .1, seam)
    box3(0, h, -d / 2 - .005, w - .1, .03, .02, seam)
  }
  const side = hash(x, z) > .5 ? 1 : -1, [wx, wz] = at(side * (w / 2 + .05), .1)
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; put(ball(.08, 0), C.spruce, wx, y + 1.55 + Math.sin(a) * .2, wz + Math.cos(a) * .2 * (dir > 0 ? 1 : -1)) }
  put(ball(.06, 0), C.red, wx, y + 1.36, wz)
  if (s.goods === 'glogg' || s.goods === 'sausage') {
    const [cx, cz] = at(-w / 2 + .5, -d / 2 + .5)
    put(cyl(.07, .07, 1.0, 6), 0x2a2a2e, cx, y + 2.6, cz)
    put(cyl(.12, .1, .08, 6), 0x2a2a2e, cx, y + 3.58, cz)
  }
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

// ---------- the fountain ----------
// An octagonal granite basin (walls, a lighter coping, a step round it: the square's, all year) and, but in winter, a
// two-tier fountain in it: a pedestal with four spouts, a wide lower bowl on a column, a small upper bowl and a finial.
// In spring and summer it runs (fountainWater): a jet crowning over the upper bowl, curtains falling from both bowls,
// four jets arching from the spouts into the pool, and the pool ringing with ripples where the water lands, all moved
// in the shader. In autumn it is turned off and the pool lies still, leaves on it; in winter the tree stands on boards
// over it.
// heights above the ground at the middle: the basin's floor, the water, the coping's top; the walls' inner apothem;
// the bowls' levels and rims; where the curtain and the jets land
const F = {
  floor: .12, water: .46, coping: .64, inner: 2.85, wall: .3,
  lowY: 1.62, lowR: 1.45, lowWater: .4, upY: 2.62, upR: .78, upWater: .22, top: 3.02,
  curtainR: 1.62, jetR: 2.3, jetFrom: .98,
}
const OCT = Math.cos(Math.PI / 8)
const BOWL = [[.001, -.06], [.42, -.06], [.95, .1], [1.32, .32], [1.45, .44], [1.4, .5], [1.28, .44], [.9, .36], [.32, .3], [.001, .3]]

function basin(D) {
  const { put, block, surf } = D, y = surf(0, 0)
  const apo = F.inner + F.wall / 2, cop = F.inner + F.wall / 2
  put(cyl((F.inner + F.wall + .55) / OCT, (F.inner + F.wall + .6) / OCT, .2, 8), C.stone, 0, y - .1, 0)
  put(cyl(F.inner / OCT, F.inner / OCT, .5, 8), 0x55606a, 0, y + F.floor - .5, 0)
  for (let k = 0; k < 8; k++) {
    const m = k * Math.PI / 4 + Math.PI / 8, ry = -(m + Math.PI / 2), c = Math.cos(m), sn = Math.sin(m)
    const edge = 2 * Math.tan(Math.PI / 8)
    block(c * apo, y - .3, sn * apo, edge * (apo + F.wall / 2) + .02, F.coping - .06 + .3, F.wall, C.granite, { ry })
    block(c * cop, y + F.coping - .08, sn * cop, edge * (cop + .24) + .03, .08, F.wall + .2, 0xb7b0a6, { ry })
  }
}

function fountain(D, running) {
  const { put, surf, block } = D, y = surf(0, 0), STONE = 0xa29a90, DARK = 0x857d74
  // the pedestal and its four spouts (lion-ish heads, a bead each)
  put(cyl(.82, .98, .42, 8), DARK, 0, y + F.floor, 0)
  put(cyl(.9, .9, .08, 8), STONE, 0, y + F.floor + .42, 0)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a)
    put(ball(.16, 1), STONE, c * .88, y + F.jetFrom - .06, sn * .88, { sx: 1.2 })
    put(cyl(.05, .05, .14, 6), 0x6a5a3a, c * 1.0, y + F.jetFrom - .06, sn * 1.0, { rz: -c * 1.4, rx: sn * 1.4 })
  }
  put(cyl(.32, .44, F.lowY - F.floor - .5, 10), STONE, 0, y + F.floor + .5, 0)
  for (const h of [F.floor + .62, F.lowY - .2]) put(cyl(.44, .44, .07, 10), 0xb7b0a6, 0, y + h, 0)
  // the bowls, turned on a lathe
  put(new THREE.LatheGeometry(BOWL.map(([r, h]) => new THREE.Vector2(r, h)), 16), STONE, 0, y + F.lowY, 0)
  put(cyl(.13, .2, F.upY - F.lowY - .3, 10), STONE, 0, y + F.lowY + .3, 0)
  put(new THREE.LatheGeometry(BOWL.map(([r, h]) => new THREE.Vector2(r * F.upR / 1.45, h * .55)), 14), STONE, 0, y + F.upY, 0)
  put(cyl(.06, .12, .26, 8), STONE, 0, y + F.upY + .14, 0)
  put(ball(.1, 1), 0xb7b0a6, 0, y + F.top - .02, 0, { sy: 1.3 })
  if (!running) {
    // the pool lies still, leaves floating on it; the bowls hold a little rainwater
    put(cyl(F.inner / OCT, F.inner / OCT, .02, 8), 0x46707f, 0, y + F.water - .02, 0)
    put(cyl(1.25, 1.25, .02, 14), 0x5a7f8a, 0, y + F.lowY + .34, 0)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.2, r = 1.2 + (i * .37) % 1.5
      block(Math.cos(a) * r, y + F.water + .002, Math.sin(a) * r, .2, .012, .14, i % 3 ? 0xd99a2c : 0xc8642a, { ry: a })
    }
  }
}

// the running water: { pool, flow }: the pool and the bowls' water (opaque, rippling) and what falls and arches
// (see-through streaks moving along it). uv.y runs along the flow, 0 where it leaves
let waterMats = null
function fountainMaterials() {
  if (waterMats) return waterMats
  const p = positionLocal.xz, r = length(p)
  const ring = (d, k, speed, fade) => sin(d.mul(k).sub(uT.mul(speed))).mul(exp(d.mul(-fade)))
  let w = ring(abs(r.sub(F.curtainR)), 16, 5.5, 1.4).add(ring(abs(r.sub(F.upR + .12)), 22, 6, 3))
  let foam = smoothstep(.22, 0, abs(r.sub(F.curtainR)))
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, d = length(p.sub(vec2(Math.cos(a) * F.jetR, Math.sin(a) * F.jetR)))
    w = w.add(ring(d, 20, 6.5, 2.4))
    foam = max(foam, smoothstep(.28, 0, d))
  }
  const pool = standardMat({ roughness: .08, metalness: .15 })
  pool.userData.noSnow = true
  const shimmer = foam.mul(sin(uT.mul(9).add(p.x.mul(17)).add(p.y.mul(13))).mul(.25).add(.75))
  pool.colorNode = mix(mix(vec3(.05, .2, .26), vec3(.26, .5, .58), w.mul(.3).add(.45)), vec3(.88, .95, .97), shimmer.mul(.8))
  const flow = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .1, metalness: .1 })
  flow.userData.noSnow = true
  // the water falls in strands: each a column round the sheet with its own phase and speed, a bright drop running
  // down it, thinning to see-through between the strands
  const v = uv().y, col = floor(uv().x.mul(56)), seed = fract(sin(col.mul(12.9898)).mul(43758.5453))
  const strand = smoothstep(.5, .05, abs(fract(uv().x.mul(56)).sub(.5)))
  const streak = fract(v.mul(float(2.5).add(seed.mul(2))).sub(uT.mul(float(1.4).add(seed.mul(.8)))).add(seed.mul(7)))
  const bright = smoothstep(0, .25, streak).mul(smoothstep(1, .6, streak)).mul(strand.mul(.7).add(.3))
  flow.colorNode = mix(vec3(.62, .82, .9), vec3(.97, .99, 1), bright)
  flow.opacityNode = float(.1).add(strand.mul(.18)).add(bright.mul(.55)).mul(smoothstep(0, .06, v))
  flow.emissiveNode = vec3(.05, .08, .09).mul(bright)
  waterMats = { pool, flow }
  return waterMats
}

// lathe a falling sheet through [radius, height] points (uv.y along it), or a tube along a path
const sheet = pts => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 20)
function tube(pts, r) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 14, r, 5)
  const U = g.attributes.uv.array
  for (let i = 0; i < U.length; i += 2) { const t = U[i]; U[i] = U[i + 1]; U[i + 1] = t }
  return g
}
function fountainWater(y) {
  const { pool, flow } = fountainMaterials()
  const at = (g, h) => g.translate(0, y + h, 0)
  const pools = mergeGeometries([
    at(new THREE.CylinderGeometry(F.inner / OCT, F.inner / OCT, .02, 8), F.water - .01),
    at(new THREE.CylinderGeometry(1.29, 1.29, .02, 16), F.lowY + F.lowWater),
    at(new THREE.CylinderGeometry(F.upR * .9, F.upR * .9, .02, 14), F.upY + F.upWater),
  ])
  const lowTop = F.lowY + .47, upTop = F.upY + .27
  const parts = [
    // the curtains: over the lower bowl's lip into the pool, over the upper one's into the lower bowl
    sheet([[F.lowR + .01, lowTop], [F.lowR + .08, lowTop - .1], [F.curtainR - .06, F.lowY - .1], [F.curtainR, F.water]]),
    sheet([[F.upR + .01, upTop], [F.upR + .06, upTop - .06], [F.upR + .12, F.lowY + F.lowWater + .2], [F.upR + .14, F.lowY + F.lowWater]]),
    // the top jet, rising from the finial and crowning over into the upper bowl
    sheet([[.03, F.top + .06], [.04, F.top + .5], [.07, F.top + .66], [.16, F.top + .72], [.3, F.top + .55], [.42, F.upY + F.upWater + .12], [.45, F.upY + F.upWater]]),
  ].map(g => at(g, 0))
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a), pts = []
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, r = 1.04 + t * (F.jetR - 1.04)
      pts.push([c * r, y + F.jetFrom - .06 + .75 * t - (F.jetFrom - .06 + .75 - F.water) * t * t, sn * r])
    }
    parts.push(tube(pts, .04))
  }
  const poolMesh = new THREE.Mesh(pools, pool), flowMesh = new THREE.Mesh(mergeGeometries(parts), flow)
  poolMesh.receiveShadow = true
  flowMesh.renderOrder = 2
  poolMesh.name = 'pool'; flowMesh.name = 'flow'
  const g = new THREE.Group()
  g.name = 'fountain water'
  g.add(poolMesh, flowMesh)
  return g
}

// the Christmas tree on the fountain, boarded over for the winter: a spruce in tiers, red and gold baubles, a spiral of
// warm lights and a star
function christmasTree(D) {
  const { put, surf } = D, y = surf(0, 0)
  // (the basin boarded over for the winter: no water in it)
  put(cyl(F.inner / Math.cos(Math.PI / 8), F.inner / Math.cos(Math.PI / 8), .08, 8), 0x6e4e32, 0, y + F.coping - .1, 0)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8
    D.block(Math.cos(a) * 2.55, y + F.coping - .02, Math.sin(a) * 2.55, .5, .5, .5, i % 2 ? C.red : 0xe9b33a, { ry: -a })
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
  } else if (e.kind === 'santa') D.clean(() => santaScene(D, e.x, y, e.z))
  else if (e.kind === 'snowman') snowman(D, e.x, y, e.z)
}

// Santa on his sleigh by the Christmas tree, waving, with Rudolph in harness in front (facing +x), his nose lit, and
// two children come to see them
function santaScene(D, ex, y, ez) {
  const { put, block, rod, bend } = D
  const RED = 0xb81f2a, GOLDEN = 0xe2b33a, FUR = 0xf6f4ee, BLACK = 0x1f1d1d, SKINS = 0xf1c4a6
  // the sleigh: runners curling up into scrolls at the front, a red body with a raked back and a curved dash, gold trim
  const sx = ex - .7
  for (const k of [-1, 1]) {
    const z = ez + k * .48
    bend([[sx - 1.15, y + .12, z], [sx - 1.25, y + .02, z], [sx + .95, y + .02, z], [sx + 1.25, y + .14, z], [sx + 1.42, y + .42, z],
      [sx + 1.36, y + .72, z], [sx + 1.18, y + .8, z], [sx + 1.1, y + .68, z]], .04, GOLDEN)
    for (const dx of [-.8, 0, .75]) rod([sx + dx, y + .02, z], [sx + dx, y + .32, z * .97 + ez * .03], .03, .03, GOLDEN, 4)
  }
  block(sx - .1, y + .3, ez, 1.8, .45, 1.0, RED)
  block(sx - .95, y + .45, ez, .22, .95, 1.0, RED, { rz: -.18 })
  // (the dash: a low panel curling over at the top)
  block(sx + .82, y + .4, ez, .12, .42, 1.0, RED, { rz: .45 })
  rod([sx + .62, y + .8, ez - .5], [sx + .62, y + .8, ez + .5], .06, .06, RED, 8)
  rod([sx - 1.04, y + 1.38, ez - .5], [sx - 1.04, y + 1.38, ez + .5], .08, .08, RED, 8)
  for (const k of [-1, 1]) {
    block(sx - .1, y + .73, ez + k * .51, 1.85, .05, .04, GOLDEN)
    block(sx - .1, y + .33, ez + k * .51, 1.85, .05, .04, GOLDEN)
    put(ball(.13, 1), GOLDEN, sx + .05, y + .53, ez + k * .52, { sz: .2 })
  }
  block(sx - .3, y + .75, ez, .8, .12, .9, 0x1f5a3a)
  // his sack, with gifts on top and two on the ground
  put(ball(.4, 1), 0x9a7a4a, sx - .55, y + 1.05, ez - .15, { sy: 1.15 })
  rod([sx - .55, y + 1.45, ez - .15], [sx - .6, y + 1.65, ez - .15], .1, .16, 0x9a7a4a)
  for (const [dx, dy, dz, w, c] of [[-.4, 1.5, .18, .3, 0x2f6b5c], [-.75, 1.45, .2, .26, 0xe9b33a], [1.45, .0, .85, .4, 0x2f4e72], [1.0, .0, -.95, .34, C.red]]) {
    block(sx + dx, y + dy, ez + dz, w, w * .8, w, c, { ry: dx })
    block(sx + dx, y + dy, ez + dz, w + .01, w * .8 + .01, .06, 0xf4f0e0, { ry: dx })
  }
  // Santa, seated: boots, legs bent at the knee, a round belly with a black belt and a gold buckle, white fur at the hem
  // and cuffs, one hand on the reins and the other waving, a full beard and a long hat flopping back
  const px = sx - .2, hip = y + .85
  for (const k of [-1, 1]) {
    const z = ez + k * .14
    rod([px, hip, z], [px + .38, hip + .02, z + k * .02], .1, .09, RED, 7)
    rod([px + .38, hip + .02, z + k * .02], [px + .44, hip - .4, z + k * .02], .085, .075, RED, 7)
    put(ball(.1, 1), BLACK, px + .5, hip - .46, z + k * .02, { sx: 1.5, sy: .7 })
  }
  put(ball(.34, 1), RED, px + .05, hip + .38, ez, { sy: 1.05, sx: 1.05 })
  put(cyl(.29, .36, .2, 12), FUR, px + .02, hip + .02, ez)
  put(cyl(.345, .345, .08, 12), BLACK, px + .05, hip + .32, ez)
  block(px + .38, hip + .3, ez, .04, .12, .14, GOLDEN)
  put(cyl(.17, .26, .3, 10), RED, px, hip + .58, ez)
  // the reins hand, and the waving arm up with an open mitten
  bend([[px, hip + .72, ez - .3], [px + .2, hip + .45, ez - .36], [px + .45, hip + .42, ez - .26]], .075, RED, 7)
  put(ball(.08, 1), FUR, px + .41, hip + .42, ez - .27)
  put(ball(.075, 1), BLACK, px + .5, hip + .42, ez - .25)
  bend([[px, hip + .72, ez + .3], [px + .08, hip + .95, ez + .48], [px + .12, hip + 1.3, ez + .52]], .075, RED, 7)
  put(ball(.08, 1), FUR, px + .12, hip + 1.27, ez + .52)
  put(ball(.08, 1), BLACK, px + .13, hip + 1.38, ez + .53, { sy: 1.3, sz: .6 })
  const hy = hip + 1.0
  put(ball(.17, 1), SKINS, px + .02, hy, ez)
  put(ball(.045, 0), 0xe0857a, px + .19, hy, ez)
  for (const k of [-1, 1]) {
    put(ball(.022, 0), BLACK, px + .16, hy + .06, ez + k * .07)
    put(ball(.05, 0), 0xf0a8a0, px + .14, hy - .03, ez + k * .1)
    put(ball(.07, 1), FUR, px + .16, hy - .06, ez + k * .07, { sx: .6, sy: .45, sz: 1.2 })
  }
  put(ball(.2, 1), FUR, px + .1, hy - .2, ez, { sx: .7, sy: 1.25 })
  put(ball(.17, 1), FUR, px - .05, hy - .02, ez, { sx: .9 })
  put(cyl(.185, .185, .09, 12), FUR, px + .02, hy + .1, ez)
  rod([px + .02, hy + .16, ez], [px - .12, hy + .42, ez], .17, .09, RED, 10)
  rod([px - .12, hy + .42, ez], [px - .32, hy + .38, ez + .04], .09, .03, RED, 8)
  put(ball(.07, 1), FUR, px - .34, hy + .36, ez + .04)
  // Rudolph: a rounded body with a pale belly and chest, a white tail, legs jointed at the knee with dark hooves, a
  // long neck, branching antlers, ears, a red collar with gold bells, and his red nose (a bulb: it glows after dark)
  const rx = ex + 2.0, BROWN = 0x8a5a3a, PALE = 0xd8b88c, ANTLER = 0xd9c7a0, by = y + 1.08
  put(ball(.4, 1), BROWN, rx, by, ez, { sx: 1.55, sy: .85, sz: .72 })
  put(ball(.34, 1), PALE, rx + .05, by - .12, ez, { sx: 1.3, sy: .55, sz: .62 })
  put(ball(.11, 1), FUR, rx - .62, by + .1, ez, { sy: .8 })
  for (const [lx, k] of [[.4, -1], [.4, 1], [-.42, -1], [-.42, 1]]) {
    const z = ez + k * .16, top = [rx + lx, by - .15, z], knee = [rx + lx + (lx > 0 ? .04 : -.06), y + .45, z], foot = [rx + lx, y + .07, z]
    rod(top, knee, .085, .055, BROWN, 6)
    rod(knee, foot, .05, .04, BROWN, 6)
    put(cyl(.05, .055, .08, 6), 0x2a2018, foot[0], y, z)
  }
  const neck = [rx + .5, by + .12, ez], head = [rx + .82, by + .66, ez]
  rod(neck, head, .2, .12, BROWN, 8)
  put(ball(.18, 1), PALE, rx + .58, by + .18, ez, { sx: .9, sy: 1.1, sz: .9 })
  put(ball(.15, 1), BROWN, head[0], head[1], ez, { sx: 1.3, sy: .95, sz: .9 })
  put(ball(.1, 1), PALE, head[0] + .17, head[1] - .06, ez, { sx: 1.4, sy: .9, sz: .85 })
  D.bulb(head[0] + .31, head[1] - .04, ez, 0xff2a1a, .055, .25)
  put(ball(.05, 0), 0xc81e1e, head[0] + .3, head[1] - .04, ez)
  for (const k of [-1, 1]) {
    put(ball(.022, 0), BLACK, head[0] + .1, head[1] + .06, ez + k * .1)
    put(ball(.06, 1), BROWN, head[0] - .06, head[1] + .1, ez + k * .15, { sx: .5, sy: 1.6, rx: k * .9 })
    const z = ez + k * .07, a0 = [head[0] - .05, head[1] + .1, z], a1 = [head[0] - .1, head[1] + .38, ez + k * .2]
    const a2 = [head[0] - .18, head[1] + .62, ez + k * .3], a3 = [head[0] - .1, head[1] + .82, ez + k * .28]
    bend([a0, a1, a2, a3], .028, ANTLER, 5)
    rod(a1, [head[0] + .14, head[1] + .5, ez + k * .22], .024, .012, ANTLER, 4)
    rod(a2, [head[0] + .02, head[1] + .78, ez + k * .42], .022, .01, ANTLER, 4)
    rod(a2, [head[0] - .42, head[1] + .74, ez + k * .32], .022, .01, ANTLER, 4)
  }
  rod([rx + .52, by + .12, ez], [rx + .6, by + .26, ez], .22, .2, 0xb81f2a, 10)
  for (const k of [-1, 0, 1]) put(ball(.05, 1), GOLDEN, rx + .75, by + .12, ez + k * .1)
  // the reins from his hand to the collar
  for (const k of [-1, 1]) rod([px + .5, hip + .42, ez - .25 + (k + 1) * .05], [rx + .6, by + .2, ez + k * .15], .012, .012, 0x6a1a1a, 3)
  person(D, { x: ex + .6, z: ez + 1.5, ry: Math.PI, scale: .62, coat: 'pink', hair: 'blond', hat: true, hatColor: 'white' }, 'winter')
  person(D, { x: ex - .3, z: ez + 1.7, ry: Math.PI, scale: .7, coat: 'blue', hair: 'brown', hat: true, hatColor: 'red' }, 'winter')
}

// a snowman: three balls of snow, coal eyes and buttons, a carrot nose, twig arms, a scarf and a pot for a hat
function snowman(D, x, y, z) {
  const { put, rod } = D, SNOW = 0xf6f8fa, COAL = 0x1c1c1e, TWIG = 0x4e3a2a
  put(ball(.42, 1), SNOW, x, y + .3, z, { sy: .9 })
  put(ball(.31, 1), SNOW, x, y + .88, z)
  put(ball(.22, 1), SNOW, x, y + 1.32, z)
  put(cone(.045, .26, 6), 0xe8722c, x + .2, y + 1.32, z, { rz: -Math.PI / 2 })
  for (const k of [-1, 1]) {
    put(ball(.03, 0), COAL, x + .18, y + 1.4, z + k * .08)
    rod([x, y + .98, z + k * .28], [x + .05, y + 1.3, z + k * .62], .02, .012, TWIG, 4)
  }
  for (const h of [.72, .88, 1.02]) put(ball(.035, 0), COAL, x + .3 - (h - .88) * .1, y + h, z)
  put(cyl(.2, .21, .08, 10), 0xc8352e, x, y + 1.12, z)
  rod([x - .05, y + 1.12, z + .17], [x - .02, y + .85, z + .26], .045, .045, 0xc8352e, 4)
  put(cyl(.15, .15, .22, 10), 0x2a2a2e, x, y + 1.48, z)
  put(cyl(.21, .21, .03, 10), 0x2a2a2e, x, y + 1.48, z)
}

// a bike parked in a hoop (along x): two spoked-looking wheels, a frame, a saddle and bars
function bike(D, x, z, color) {
  const { put, surf, bend, rod } = D, y = surf(x, z), r = .31
  const back = [x - .5, y + r, z], front = [x + .52, y + r, z], crank = [x - .02, y + .3, z], seat = [x - .16, y + .9, z], head = [x + .38, y + .88, z]
  for (const w of [back, front]) {
    put(new THREE.TorusGeometry(r, .028, 4, 14), 0x1d1d1f, w[0], w[1], w[2])
    put(cyl(.03, .03, .08, 6), 0x9aa0a4, w[0], w[1] - .04, w[2], { rx: Math.PI / 2 })
  }
  bend([back, seat, crank, back], .022, color, 4)
  rod(seat, head, .022, .022, color, 4)
  rod(crank, head, .026, .026, color, 4)
  rod(head, front, .018, .018, 0x9aa0a4, 4)
  rod(seat, [x - .18, y + 1.0, z], .015, .015, 0x9aa0a4, 4)
  put(ball(.07, 0), 0x2a2622, x - .19, y + 1.02, z, { sx: 1.8, sy: .5 })
  rod([head[0], head[1], z - .24], [head[0], head[1] + .1, z + .24], .014, .014, 0x2a2a2e, 4)
}

function pigeon(D, x, z, ry) {
  const { put, surf } = D, y = surf(x, z), c = Math.cos(ry), sn = Math.sin(ry)
  put(ball(.08, 0), 0x8a9098, x, y + .09, z, { sx: 1.5, sz: .9, ry })
  put(ball(.045, 0), 0x5f6a74, x + c * .11, y + .16, z - sn * .11)
  put(box(.1, .02, .06), 0x6a7078, x - c * .13, y + .08, z + sn * .13, { ry })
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
  const water = plan.centre === 'fountain' ? fountainWater(D.surf(0, 0)) : null
  for (const l of plan.leaves) D.block(l.x, D.surf(l.x, l.z) + .005, l.z, l.s, .025, l.s * .7, l.tone > .6 ? 0xc8642a : l.tone > .3 ? 0xd99a2c : 0x9a6a2a, { ry: l.tone * 6 })
  for (const p of plan.people) person(D, p, plan.season)
  // the planters' beds: tulips, then petunias, heather in autumn, spruce sprigs in winter
  const BED = { spring: [0xe8402a, 0xf4d23c, 0xe8402a, 0x5d9a3a], summer: [0xe8457a, 0xffffff, 0xd8262f, 0x4f8a3a], autumn: [0x9a5a9a, 0xb07ab0, 0x6a8a4a, 0x9a5a9a], winter: [C.spruce] }[plan.season]
  for (const p of PLANTERS) {
    const y = D.surf(p.x, p.z) + .5
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + .3, x = p.x + Math.cos(a) * .47, z = p.z + Math.sin(a) * .47
      if (winter) D.put(cone(.12, .28, 5), C.spruce, x, y - .04, z, { rz: Math.cos(a) * .5, rx: -Math.sin(a) * .5 })
      else D.put(ball(.09, 0), BED[i % BED.length], x, y + .04, z)
    }
  }
  // bikes at the rack, but not in the snow; pigeons round the fountain and the benches
  if (!winter) for (const [i, c] of [[0, C.blue], [1, C.red], [3, 0x2a2a2e]].slice(0, plan.season === 'summer' ? 3 : 2)) bike(D, RACK.x, RACK.z - RACK.len / 2 + i * RACK.len / 4 + .13, c)
  if (!winter) for (let i = 0; i < 9; i++) {
    const a = i * 2.3 + 1, r = 4.1 + hash(i, 5) * .9
    pigeon(D, Math.cos(a) * r, Math.sin(a) * r * .9, a * 3)
  }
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
  if (water) g.add(water)
  return { group: g, pools, water, bulbs: D.bulbs.length }
}

// Borgå torg as a group: the square, and the season's layer on it. group.setSeason(season) shows a season (built the
// first time); group.update(t, night, snow) turns the lights up after dark and lets them twinkle, and moves the
// fountain's water (t: seconds; 0 holds them still), which runs only once the snow has gone.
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
  // (snow: how much of winter's snow still lies, 0..1: the fountain only runs once it has melted)
  group.update = (t, n, snow = 0) => {
    uT.value = t; uNight.value = n
    const w = layers[shown]?.water
    if (w) w.visible = snow < .05
    if (n !== night) { night = n; layers[shown]?.pools.userData.setNight(n) }
  }
  group.layer = s => layers[s] ?? null
  Object.defineProperty(group, 'season', { get: () => shown })
  group.setSeason(season)
  return group
}
