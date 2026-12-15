// The rest of the old house catalogue (homeStyles.js), built again in high detail with the tools of building.js
// (k: walls, wing, roof, win, door, porch, ...) and the extra shapes added here (hip and flat roofs, balconies,
// drives, round towers). Each style takes the house's record and the scale of the record against the style's nominal
// size (sx, sy, sz), exactly as the old models are scaled, so footprint, height and heading agree with them.
import * as THREE from 'three/webgpu'
import { at, bar, facesOf, rect } from './hdkit.js'
import { COLOUR, SKIRT, roofKind } from './palette.js'

const lift = (c, k) => { const r = Math.min(255, (c >> 16 & 255) * k), g = Math.min(255, (c >> 8 & 255) * k), b = Math.min(255, (c & 255) * k); return r << 16 | g << 8 | b }
const CONCRETE = 0xbdbab2, METAL = 0x394045, TIMBER_PANEL = 0x9a6a40, DECK = 0x8b7355

// the shapes the plain styles do not need: added to the tools of one house
export function addShapes(k, { b, M, TRIM, WALL, roofPaint, toward }) {
  const roofMat = roofKind(roofPaint) === 'tile' ? M.tile : M.sheet
  // a polygon (3 or 4 corners) that faces away from `centre`, however the corners were given
  const faceOut = (mat, pts, color, centre, opts) => {
    const [p, q, s] = pts, n = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(new THREE.Vector3(s[0] - p[0], s[1] - p[1], s[2] - p[2]))
    const m = pts.reduce((a, v) => [a[0] + v[0] / pts.length, a[1] + v[1] / pts.length, a[2] + v[2] / pts.length], [0, 0, 0])
    const q2 = n.x * (m[0] - centre[0]) + n.y * (m[1] - centre[1]) + n.z * (m[2] - centre[2]) < 0 ? [...pts].reverse() : pts
    if (q2.length === 3) b.tri(mat, ...q2, color); else b.quad(mat, ...q2, color, opts)
  }
  k.faceOut = faceOut
  k.slab = (mat, color, w, h, d, x = 0, y = 0, z = 0, o) => b.box(mat, color, w, h, d, x, y, z, o)
  // a round wall or roof of `seg` sides (a cylinder or, with rt 0, a cone), foot at y; its texture runs in map units
  k.cyl = (mat, color, rt, rb, h, seg, x, y, z, turn = 0) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0).rotateY(turn)
    const uv = g.attributes.uv, circ = Math.PI * 2 * Math.max(rt, rb)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * h)
    b.geometry(mat, g, color, new THREE.Matrix4().makeTranslation(x, y, z))
  }
  // a gable end or any other flat wall piece from its corners
  k.piece = (pts, centre, mat = M.wall, color = WALL) => faceOut(mat, pts, color, centre, { scale: .75 })

  // a hipped roof over a w × d plan (its ridge along x): four slopes, fascia round the eaves, a ridge cap, a soffit
  k.hip = (w, d, y, rise, { x = 0, z = 0, over = .3 } = {}) => {
    const W = w / 2 + over, D = d / 2 + over, R = Math.max(0, W - D), t = y + rise
    const A = [x - W, y, z + D], B = [x + W, y, z + D], C = [x + W, y, z - D], E = [x - W, y, z - D], P = [x - R, t, z], Q = [x + R, t, z]
    const c = [x, y + rise * .3, z]
    for (const f of [[A, B, Q, P], [B, C, Q], [C, E, P, Q], [E, A, P]]) faceOut(roofMat, f, roofPaint, c, { scale: .75 })
    b.quad(M.trim, E, C, B, A, lift(TRIM, .82))
    for (const sz of [-1, 1]) b.box(M.trim, TRIM, 2 * W, .17, .05, x, y - .17, z + sz * D)
    for (const sx of [-1, 1]) b.box(M.trim, TRIM, .05, .17, 2 * D, x + sx * W, y - .17, z)
    if (R > 0) b.box(M.trim, lift(roofPaint, .78), 2 * R + .3, .1, .26, x, y + rise - .03, z)
  }
  // a flat roof over a w × d wing: a parapet, a membrane inside it, a stone coping
  k.flat = (w, d, y, { x = 0, z = 0 } = {}) => {
    b.box(M.wall, lift(WALL, .9), w + .06, .34, d + .06, x, y, z, { scale: .75 })
    const a = w / 2 - .12, c = d / 2 - .12, h = y + .395
    b.quad(M.sheet, [x - a, h, z + c], [x + a, h, z + c], [x + a, h, z - c], [x - a, h, z - c], roofPaint, { scale: .75 })
    b.box(M.stone, 0xa9a59b, w + .12, .05, d + .12, x, y + .34, z)
  }
  // a balcony on a face: a slab, solid side walls, a panelled front with a handrail (the old balcony's parts)
  k.balcony = (f, u, y, w, { d = .7, panel = 0x8d9497 } = {}) => {
    bar(b, M.trim, CONCRETE, f, u - w / 2, u + w / 2, y, y + .14, 0, d)
    bar(b, M.metal, panel, f, u - w / 2 + .04, u + w / 2 - .04, y + .14, y + .74, d - .08, d - .03)
    bar(b, M.metal, METAL, f, u - w / 2, u + w / 2, y + .86, y + .92, d - .1, d)
    for (const s of [-1, 1]) bar(b, M.trim, CONCRETE, f, u + s * (w / 2 - .04) - .04, u + s * (w / 2 - .04) + .04, y + .14, y + 1.04, 0, d)
  }
  // the drive from a garage door's sill down to the foot of the skirt
  k.ramp = (f, u, w, len = 2.8) => {
    const q = [[-w / 2, .02, 0], [-w / 2, -SKIRT, len], [w / 2, -SKIRT, len], [w / 2, .02, 0]].map(([du, v, ww]) => at(f, u + du, v, ww)).reverse()
    b.quad(M.stone, ...q, 0xa9a59b, { scale: .9 })
  }
  // a window drawn on a curved or loose wall: no opening in the wall, the glass and the casing on it
  k.winFlat = (f, u, y, w, h, { lit = false, frame = TRIM, cross = true } = {}) => {
    rect(b, lit ? M.lit : M.glass, f, u - w / 2, u + w / 2, y, y + h, .03, 0xffffff)
    k.casing(f, u, y, w, h, { color: frame })
    if (cross) { bar(b, M.trim, frame, f, u - .025, u + .025, y, y + h, .0, .06); bar(b, M.trim, frame, f, u - w / 2, u + w / 2, y + h * .58 - .025, y + h * .58 + .025, .0, .06) }
  }
  // a bar from a to b, `t` thick (a brace, a rail)
  k.beam = (mat, color, a, c, t) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c), dir = B.clone().sub(A), len = dir.length()
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize())
    b.geometry(mat, new THREE.BoxGeometry(t, t, len), color, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)))
  }
  k.toward = toward
}

const gable = (k, len, depth, y, rise, o = {}) => k.roof([[depth / 2, 0], [0, rise], [-depth / 2, 0]], len, { y, ...o })
const broken = (k, len, depth, y, rise, o = {}) => k.roof([[depth / 2, 0], [depth * .34, rise * .66], [0, rise], [-depth * .34, rise * .66], [-depth / 2, 0]], len, { y, ...o })
// the window layout of the old styles: row(face, n, span, y, w, h, o), as in building.js
const black = { frame: METAL, cross: false }

export const MORE = {
  // the red barn: board walls, a big double door with white braces on the front, a hayloft hatch, a gable roof of sheet metal
  barn(k, { w, d, h, rh }) {
    const rise = rh > 0 ? rh : d * .55
    k.walls(w, d, h, { mat: k.M.battens })
    k.roof([[d / 2, 0], [0, rise], [-d / 2, 0]], w, { y: h, over: .07 * d, overEnd: .07 * w })
    const f = facesOf(w, d), dw = Math.min(3.4, w * .38), dh = Math.min(h * .82, 2.8), white = 0xf3efe6
    k.door(f.front, 0, { w: dw, h: dh, color: 0x7a241c })
    // the braces: an X over each leaf, and a white frame round the door
    for (const s of [-1, 1]) {
      const u0 = s * dw / 4, hw = dw / 4 - .06
      for (const e of [-1, 1]) k.beam(k.M.trim, white, at(f.front, u0 - e * hw, .2, .06), at(f.front, u0 + e * hw, dh - .1, .06), .07)
    }
    bar(k.b, k.M.trim, white, f.front, -dw / 2 - .16, -dw / 2 - .02, 0, dh + .2, 0, .08); bar(k.b, k.M.trim, white, f.front, dw / 2 + .02, dw / 2 + .16, 0, dh + .2, 0, .08); bar(k.b, k.M.trim, white, f.front, -dw / 2 - .16, dw / 2 + .16, dh + .08, dh + .2, 0, .08)
    // a hayloft hatch in each gable, a window in the back
    for (const side of [f.right, f.left]) k.win(side, 0, h + rise * .25, .9, .8, { cross: false, frame: white })
    k.win(f.back, -w * .25, h * .35, 1, 1, { frame: white }); k.win(f.back, w * .25, h * .35, 1, 1, { frame: white })
    k.corners(w, d, h)
    k.boards(f.front, w, .35, h - .35, .45)
  },
  stuga(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    const f = facesOf(w, d)
    gable(k, w, d, h, 1.3, { over: .4 })
    k.door(f.front, -.9 * sx, { w: .75 })
    k.win(f.front, .8 * sx, .9, 1.1, .9, { lit: true })
    k.win(f.right, 0, .95, .9, .8); k.win(f.left, 0, .95, .9, .8)
    k.win(f.back, 0, .95, 1, .8, { lit: true })
    k.boards(f.front, w, .35, h - .4, .42)
    k.corners(w, d, h)
    k.slab(k.M.wood, DECK, w * .8, .22, .9, 0, 0, d / 2 + .45)
    k.chimney(1.2 * sx, h + .5, -.5, 1.1)
  },
  aframe(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    // the roof comes down to the low walls, its ridge front to back
    gable(k, d, w, h, 4.6, { ry: Math.PI / 2, over: .35, thick: .2 })
    const front = { x: 0, z: d / 2, ry: 0 }, back = { x: 0, z: -d / 2, ry: Math.PI }
    k.door(front, -.7 * sx, { w: .8 })
    k.win(front, .7 * sx, .35, 1.1, 1.5, { lit: true }); k.win(front, 0, 2.35, 1.5, 1, { lit: true })
    k.win(back, 0, .6, 1.6, 1.2); k.win(back, 0, 2.4, 1, .8)
    // (the big gable glazing: the roof's end walls are glass in the old model's picture, so the front gets a tall pane)
    k.slab(k.M.wood, DECK, w, .25, 1.3, 0, 0, d / 2 + .65)
    k.chimney(.9 * sx, 3, -1, 1.5)
  },
  allmoge(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    gable(k, w, d, h, 1.9)
    const f = facesOf(w, d), u0 = -w * .92 / 2 + 2.5 * w * .92 / 6
    k.row(f.front, 6, w * .92, .9, .9, 1.35, { skip: 2, lit: i => i === 0 || i === 4 })
    k.door(f.front, u0, { w: 1, h: 1.9 })
    k.row(f.back, 5, w * .9, .9, .9, 1.35, { lit: i => i === 1 })
    for (const side of [f.right, f.left]) { k.row(side, 2, d * .8, .9, .9, 1.3, { lit: i => i === 0 }); k.win(side, 0, h + .35, .7, .7) }
    k.porch(f.front, u0, { w: 2, d: 1.1, h: 2.3 })
    k.boards(f.front, w, .35, h - .4); k.boards(f.back, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4 * sx, h + 1.2, 0, 1.4); k.chimney(2.4 * sx, h + 1.2, 0, 1.4)
  },
  mansard(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    broken(k, w, d, h, 2.7)
    const f = facesOf(w, d)
    k.row(f.front, 5, w * .9, .9, .85, 1.4, { skip: 2, lit: i => i % 3 === 0 })
    k.door(f.front, 0, { w: 1.1, h: 2 })
    k.row(f.back, 5, w * .9, .9, .85, 1.4, { lit: i => i === 3 })
    for (const side of [f.right, f.left]) { k.row(side, 2, d * .8, .9, .85, 1.4); k.win(side, 0, h + .4, 1.1, 1) }
    // dormers in the steep lower pitch
    for (const x of [-w * .26, w * .26]) {
      const df = k.wing(1.1, .9, h + .3, h + 1.45, { x, z: d / 2 - .5 })
      k.roof([[.55, 0], [0, .5], [-.55, 0]], .9, { x, z: d / 2 - .5, y: h + 1.45, ry: Math.PI / 2, over: .12, thick: .09, gutters: false })
      k.win(df.front, 0, h + .5, .65, .8, { lit: x < 0, depth: .12 })
    }
    k.slab(k.M.trim, CONCRETE, 1.9, .22, .8, 0, 0, d / 2 + .4)
    k.boards(f.front, w, .35, h - .4, .7)
    k.corners(w, d, h)
    k.chimney(-1.6 * sx, h + 1.8, 0, 1.3); k.chimney(1.6 * sx, h + 1.8, 0, 1.3)
  },
  jugend(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    gable(k, w, d, h, 2.7, { over: .4 })
    // a cross gable over the front, off the middle
    const gf = k.walls(2.9, .7, h, { x: -1.1 * sx, z: d / 2 + .1 })
    k.roof([[1.45, 0], [0, 1.9], [-1.45, 0]], 2.6, { x: -1.1 * sx, z: d / 2 - .85, y: h, ry: Math.PI / 2, over: .2 })
    const f = facesOf(w, d)
    k.win(gf.front, 0, .9, 1.7, 1.45, { lit: true }); k.win(gf.front, 0, 2.9, 1.5, 1.1); k.win(gf.front, 0, h + .45, .65, .65, { lit: true })
    k.door(f.front, 1.3 * sx, { w: 1, h: 1.9 })
    k.win(f.front, 1.3 * sx, 2.85, .8, 1.2, { lit: true })
    for (const side of [f.right, f.left]) for (const y of [.9, 2.9]) k.row(side, 2, d * .75, y, .85, 1.2, { lit: i => y > 2 && i === 0 })
    k.row(f.back, 3, w * .85, .9, .95, 1.25, { lit: i => i === 2 }); k.row(f.back, 3, w * .85, 2.9, .95, 1.1, { lit: i => i === 0 })
    // the corner tower and its spire
    const tx = w / 2 - .2, tz = d / 2 - .2, th = h + 1.7
    k.cyl(k.M.wall, k.WALL, 1.15, 1.15, th + SKIRT, 8, tx, -SKIRT, tz, Math.PI / 8)
    k.cyl(k.M.stone, COLOUR.plinth, 1.22, 1.22, SKIRT + .34, 8, tx, -SKIRT, tz, Math.PI / 8)
    k.cyl(k.M.sheet, k.roofPaint, 0, 1.5, 2.6, 8, tx, th, tz, Math.PI / 8)
    k.cyl(k.M.metal, METAL, .03, .03, .8, 5, tx, th + 2.45, tz)
    k.cyl(k.M.trim, k.TRIM, 1.24, 1.24, .14, 8, tx, th - .14, tz, Math.PI / 8)
    for (const a of [0, Math.PI / 2]) {
      const tf = { x: tx + Math.sin(a) * 1.07, z: tz + Math.cos(a) * 1.07, ry: a }
      k.winFlat(tf, 0, 1, .6, 1.1); k.winFlat(tf, 0, 3.1, .6, 1.1, { lit: true }); k.winFlat(tf, 0, h + .4, .55, .8, { lit: a === 0 })
    }
    k.porch(f.front, .9 * sx, { w: 1.5, d: 1, h: 2.2 })
    k.chimney(-1.8 * sx, h + 1.7, -.8, 1.6)
  },
  empire(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    k.hip(w, d, h, 1.8)
    k.slab(k.M.trim, k.TRIM, w + .18, .18, d + .18, 0, h - .16, 0)
    const f = facesOf(w, d)
    k.row(f.front, 5, w * .9, .9, .95, 1.75, { skip: 2, lit: i => i < 2 })
    k.door(f.front, 0, { w: 1.2, h: 2.25 })
    k.row(f.back, 5, w * .9, .9, .95, 1.75, { lit: i => i === 3 })
    for (const side of [f.right, f.left]) k.row(side, 3, d * .9, .9, .8, 1.75, { lit: i => i === 1 })
    // a frontispiece over the door
    k.roof([[1.3, 0], [0, .9], [-1.3, 0]], 1, { z: d / 2 - .45, y: h, ry: Math.PI / 2, over: .12, gutters: false })
    for (const u of [-w * .45, -w * .12, w * .12, w * .45]) bar(k.b, k.M.trim, k.TRIM, f.front, u - .12, u + .12, .34, h - .11, 0, .05)
    k.slab(k.M.trim, CONCRETE, 1.8, .22, .7, 0, 0, d / 2 + .35)
    k.corners(w, d, h)
    k.chimney(-2.2 * sx, h + 1.1, 0, 1.3); k.chimney(2.2 * sx, h + 1.1, 0, 1.3)
  },
  // the living wing along the back and the bedroom wing coming forward, a garage door in its end
  lhouse(k, { w, d, h }, sx) {
    const bd = d * .62, bz = -(d - bd) / 2, ww = w * .42, wx = (w - ww) / 2, wd = d - bd, wz = bd / 2
    const back = k.walls(w, bd, h, { z: bz }), wing = k.walls(ww, wd, h, { x: wx, z: wz })
    gable(k, w, bd, h, 1.5, { z: bz, over: .4 })
    k.roof([[ww / 2, 0], [0, 1.2], [-ww / 2, 0]], d - bd / 2, { x: wx, z: bd / 4, y: h, ry: Math.PI / 2, over: .3 })
    k.win(back.front, -w / 2 + 1.3 * sx, .8, 1.5, 1.2, { lit: true })
    k.door(back.front, -w / 2 + 3.2 * sx, { color: 0x2f4a55 })
    // the sectional garage door: a metal leaf with its joints
    const gw = ww * .8
    rect(k.b, k.M.metal, wing.front, -gw / 2, gw / 2, .1, 2, .04, 0xd9d5cc)
    for (let v = .5; v < 1.9; v += .38) bar(k.b, k.M.metal, 0x9a968d, wing.front, -gw / 2, gw / 2, v, v + .04, .0, .06)
    bar(k.b, k.M.trim, k.TRIM, wing.front, -gw / 2 - .1, -gw / 2, 0, 2.1, 0, .08); bar(k.b, k.M.trim, k.TRIM, wing.front, gw / 2, gw / 2 + .1, 0, 2.1, 0, .08); bar(k.b, k.M.trim, k.TRIM, wing.front, -gw / 2 - .1, gw / 2 + .1, 2, 2.12, 0, .08)
    k.ramp(wing.front, 0, gw)
    k.win(wing.left, 0, .9, 1.1, 1.1); k.win(wing.right, 0, .9, 1.1, 1.1, { lit: true })
    k.row(back.back, 4, w * .9, .8, 1.3, 1.2, { lit: i => i === 2 })
    k.win(back.left, 0, .9, 1.3, 1.1, { lit: true }); k.win(back.right, 0, .9, 1.3, 1.1)
    k.chimney(-.9 * sx, h + .7, bz, 1.4)
  },
  funkis(k, { w, d, h }, sx) {
    k.walls(w, d, h, { mat: k.M.plaster })
    k.flat(w, d, h)
    const f = facesOf(w, d)
    k.win(f.front, 1.2 * sx, .4, 2.6, 1.8, { ...black, lit: true })
    k.door(f.front, -2.1 * sx, { color: 0x2f3436 })
    k.win(f.front, 1.6 * sx, 2.9, 1.8, 1.5, black); k.win(f.front, -1.5 * sx, 3.1, 2, .8, { ...black, lit: true })
    k.win(f.back, -1.2 * sx, .4, 2.4, 1.8, black); k.row(f.back, 3, w * .85, 3, 1.1, 1.2, { ...black, lit: i => i === 0 })
    for (const side of [f.right, f.left]) { k.win(side, -.9, 1, 1.2, 1.1, black); k.win(side, .9, 2.8, .7, 1.7, { ...black, lit: side === f.right }) }
    // a timber-clad bay by the door and a balcony over the big window
    bar(k.b, k.M.wood, TIMBER_PANEL, f.front, -2.1 * sx - .85, -2.1 * sx + .85, 1.95, h - .15, 0, .05)
    k.balcony(f.front, 1.4 * sx, 2.6, 2.6, { d: .8, panel: 0x5c6a72 })
    bar(k.b, k.M.metal, METAL, f.front, -2.1 * sx - .8, -2.1 * sx + .8, 2, 2.1, 0, .8)
    k.slab(k.M.metal, METAL, .5, .5, .5, -1.6 * sx, h + .34, -1)
  },
  pulpet(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    // one pitch, high at the front
    const rise = 1.7
    k.roof([[d / 2, rise], [-d / 2, 0]], w, { y: h, over: .45, ends: false })
    const f = facesOf(w, d)
    k.gablePoly(f.front, [[-w / 2, h], [w / 2, h], [w / 2, h + rise], [-w / 2, h + rise]])
    k.gablePoly(f.right, [[-d / 2, h], [d / 2, h], [-d / 2, h + rise]])
    k.gablePoly(f.left, [[-d / 2, h], [d / 2, h], [d / 2, h + rise]])
    for (const [u, lit] of [[.3, true], [1.4, true], [2.5, false]]) { k.win(f.front, u * sx, .35, .85, 2.2, { ...black, lit }); k.win(f.front, u * sx, 3, .85, 1.4, { ...black, lit: !lit }) }
    k.door(f.front, -1.7 * sx, { color: 0xb8894e, h: 2 })
    k.win(f.front, -2.7 * sx, 1.1, .5, 1.3, black)
    k.row(f.back, 3, w * .85, 1.1, 1.2, 1, { ...black, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, .4, 1, 1.4, 1.2, { ...black, lit: side === f.left })
    k.boards(f.front, w, .35, h + rise - .5, .36)
    k.slab(k.M.wood, DECK, 3.6, .22, 1.4, 1.4 * sx, 0, d / 2 + .7)
    k.slab(k.M.metal, METAL, 2, .12, .9, -1.7 * sx, 2.3, d / 2 + .45)
    k.cyl(k.M.metal, METAL, .16, .16, 1.8, 8, -1.2 * sx, h, -1)
  },
  nordic(k, { w, d, h }) {
    k.walls(w, d, h, { mat: k.M.battens })
    // a steep roof without eaves
    gable(k, w, d, h, 2.5, { over: .05, gutters: false })
    const f = facesOf(w, d), bl = { frame: 0x1c1d1e, cross: false }
    // the glazed gable
    k.row(f.right, 3, d * .8, .3, 1, 2.9, { ...bl, lit: i => i < 2 }); k.win(f.right, 0, h + .25, 1.3, 1, { ...bl, lit: true })
    k.win(f.left, 0, 1, 1.2, 1.2, bl); k.win(f.left, 0, h + .3, .9, .9, bl)
    k.row(f.front, 3, w * .85, 1, .8, 1.7, { ...bl, skip: 0, lit: i => i === 2 })
    k.door(f.front, -w * .28, { color: 0xb8894e, h: 2.1 })
    k.row(f.back, 4, w * .9, 1.5, .9, .9, { ...bl, lit: i => i === 0 })
    k.slab(k.M.wood, DECK, 1.6, .25, d + .4, w / 2 + .8, 0, 0)
    k.cyl(k.M.metal, METAL, .15, .15, 1.4, 8, -1, h + 1.6, -.5)
  },
  parhus(k, { w, d, h }, sx) {
    k.walls(w, d, h)
    gable(k, w, d, h, 1.7)
    const f = facesOf(w, d)
    for (const s of [-1, 1]) {
      k.door(f.front, s * .85 * sx, { color: s < 0 ? 0x2f4a55 : 0x7a2e24 })
      k.porch(f.front, s * .85 * sx, { w: 1.4, d: .85, h: 2.05, pitched: false })
      k.win(f.front, s * 2.3 * sx, .85, 1, 1.25, { lit: s < 0 }); k.win(f.front, s * 3.9 * sx, .85, 1, 1.25, { lit: s > 0 })
      const df = k.wing(1.8, 1.2, h + .2, h + 1.4, { x: s * 2.7 * sx, z: d / 2 - .75 })
      k.roof([[.9, 0], [0, .7], [-.9, 0]], 1.2, { x: s * 2.7 * sx, z: d / 2 - .75, y: h + 1.4, ry: Math.PI / 2, over: .15, thick: .1, gutters: false })
      k.win(df.front, 0, h + .4, 1, .85, { lit: s < 0, depth: .12 })
    }
    k.row(f.back, 6, w * .92, .85, 1, 1.25, { lit: i => i === 1 || i === 4 })
    for (const side of [f.right, f.left]) { k.row(side, 2, d * .8, .85, .9, 1.2); k.win(side, 0, h + .3, .7, .7) }
    bar(k.b, k.M.trim, k.TRIM, f.front, -.08, .08, .34, h, 0, .04)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    for (const x of [-1, 1]) k.chimney(x * 1.1 * sx, h + 1, -.3, 1.2)
  },
  // three homes in a row, the middle one forward
  radhus(k, { w, d, h }) {
    const u = w / 3, doors = [0x2f4a55, 0x7a2e24, 0x36543c]
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * u, z = i === 1 ? .5 : -.2, high = i === 1 ? h + .25 : h
      const f = k.walls(u, d, high, { x, z, color: i === 1 ? lift(k.WALL, .8) : k.WALL })
      gable(k, u, d, high, 1.5, { x, z, over: .12, gutters: false })
      k.door(f.front, -u * .28, { color: doors[i] })
      k.slab(k.M.trim, k.roofPaint, 1.3, .1, .75, x - u * .28, 2, f.front.z + .35)
      k.win(f.front, u * .2, .7, 1.7, 1.3, { lit: i === 0 }); k.row(f.front, 2, u * .8, 2.35, .95, .95, { lit: j => (i + j) % 2 === 0 })
      k.row(f.back, 2, u * .85, .6, 1.4, 1.45, { lit: j => i === 2 && j === 0 }); k.row(f.back, 2, u * .8, 2.35, .95, .95, { lit: j => i === 1 && j === 1 })
      k.slab(k.M.wood, 0x8a6a4c, .1, 1.1, 1.1, x + u / 2, 0, f.front.z + .55)
      k.chimney(x + u * .25, high + .9, z, .95)
    }
    for (const [x, side] of [[-w / 2, -1], [w / 2, 1]]) {
      const f = { x, z: -.2, ry: side * Math.PI / 2, len: d }
      k.row(f, 2, d * .7, .85, .9, 1.1, { lit: i => i === 0 }); k.win(f, 0, 2.4, .9, .9)
    }
  },
  walkup(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hip(w, d, h, 1.9, { over: .45 })
    const f = facesOf(w, d)
    for (const y of [.8, 3.3]) {
      k.row(f.front, 4, w * .92, y, .95, 1.3, { lit: i => (i + (y > 2 ? 1 : 0)) % 3 === 0 })
      k.row(f.back, 4, w * .92, y, .95, 1.3, { lit: i => (i + (y > 2 ? 0 : 2)) % 3 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .8, y, .9, 1.3, { lit: i => y > 2 && i === 0 })
    }
    // a veranda tower over the entrance: two floors of glazing under its own gable
    const v = k.walls(2.6, 1.2, h, { z: d / 2 + .5, color: lift(k.WALL, .85) })
    k.roof([[1.3, 0], [0, 1.1], [-1.3, 0]], 1.6, { z: d / 2 + .35, y: h, ry: Math.PI / 2, over: .18 })
    k.door(v.front, 0, { w: 1.1, h: 1.9 })
    k.row(v.front, 3, 2.4, 2.85, .6, 1.8, { lit: () => true })
    k.win(v.right, 0, 2.85, .8, 1.8, { lit: true }); k.win(v.left, 0, 2.85, .8, 1.8)
    k.slab(k.M.trim, CONCRETE, 2.2, .2, .7, 0, 0, d / 2 + 1.45)
    k.slab(k.M.trim, k.TRIM, w + .14, .14, d + .14, 0, 2.6, 0)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4, h + 1, 0, 1.3); k.chimney(2.4, h + 1, 0, 1.3)
  },
  lamell(k, { w, d, h }) {
    k.walls(w, d, h, { mat: k.M.brick, scale: 1.3, color: lift(k.paint, 1.3) })
    gable(k, w, d, h, 1.5, { over: .4 })
    const f = facesOf(w, d), white = { frame: 0xeeece6, cross: false }, floor = i => .7 + i * 2.35
    for (let n = 0; n < 3; n++) {
      const y = floor(n)
      k.row(f.front, 6, w * .94, y, 1.15, 1.2, { ...white, lit: i => (i * 2 + n) % 5 < 2 })
      k.row(f.back, 6, w * .94, y, 1.15, 1.2, { ...white, lit: i => (i + n * 3) % 4 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .7, y, .9, 1.2, { ...white, lit: i => (i + n) % 3 === 0 })
      if (n) for (const u of [-w * .39, 0, w * .39]) k.balcony(f.back, u, y - .55, 2.1, { panel: 0xd8d4ca })
    }
    for (const u of [-w * .235, w * .235]) {
      bar(k.b, k.M.trim, CONCRETE, f.front, u - .75, u + .75, 0, 2.5, 0, .05)
      k.door(f.front, u, { w: 1.1, h: 1.9, color: 0x3b4a56 })
      for (const n of [1, 2]) k.win(f.front, u, floor(n) - .2, .7, 1.4, { ...white, lit: true })
      bar(k.b, k.M.metal, METAL, f.front, u - .95, u + .95, 2.15, 2.29, 0, 1)
    }
    for (const x of [-4, 0, 4]) k.chimney(x, h + .9, -.3, 1)
  },
  punkt(k, { w, d, h }) {
    k.walls(w, d, h, { mat: k.M.plaster })
    k.flat(w, d, h)
    const f = facesOf(w, d), white = { frame: 0xeeece6, cross: false }
    for (let n = 0; n < 5; n++) {
      const y = .8 + n * 2.4
      for (const [i, side] of [f.front, f.right, f.back, f.left].entries()) {
        k.win(side, -2.5, y, 1.3, 1.25, { ...white, lit: (n + i * 2) % 5 < 2 })
        if (!(i === 0 && n === 0)) k.win(side, 0, y, 1, 1.25, { ...white, lit: (n * 2 + i) % 7 === 0 })
        k.win(side, 2.3, y, 1.3, 1.25, { ...white, lit: (n + i) % 4 === 0 })
        if (n) k.balcony(side, 2.3, y - .65, 2.6, { d: .75, panel: 0x6c7d86 })
      }
    }
    k.door(f.front, 0, { w: 1.4, h: 2, color: 0x3b4a56 })
    bar(k.b, k.M.metal, METAL, f.front, -1.2, 1.2, 2.3, 2.44, 0, 1.1)
    k.slab(k.M.plaster, lift(k.WALL, .85), 2.6, 1.5, 2.6, -.8, h + .3, -.8)
    k.slab(k.M.sheet, k.roofPaint, 2.8, .1, 2.8, -.8, h + 1.8, -.8)
    k.cyl(k.M.metal, METAL, .05, .05, 2.2, 5, 2, h + .3, 1.5)
  },
  // two full floors, and a smaller one set back on top with a terrace round it
  terrass(k, { w, d, h }) {
    const low = h - 2.5, top = w * .66, deep = d * .72, x = -(w - top) / 2 + .3
    const f = k.walls(w, d, low, { mat: k.M.plaster })
    k.flat(w, d, low)
    const up = k.wing(top, deep, low + .39, low + 2.89, { x, z: -.4, mat: k.M.plaster, color: lift(k.WALL, .88) })
    k.flat(top, deep, low + 2.89, { x, z: -.4 })
    for (let n = 0; n < 2; n++) {
      const y = .7 + n * 2.6
      k.row(f.front, 4, w * .94, y, 1.9, 1.6, { ...black, skip: n ? -1 : 1, lit: i => (i + n) % 3 === 0 })
      k.row(f.back, 5, w * .94, y, 1.3, 1.4, { ...black, lit: i => (i * 2 + n) % 5 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .75, y, 1.1, 1.4, { ...black, lit: i => (i + n) % 3 === 1 })
      if (n) for (const u of [-w * .352, w * .117, w * .352]) k.balcony(f.front, u, y - .5, 2.6, { d: .9, panel: 0x8fb0bb })
    }
    k.door(f.front, -w * .1175, { w: 1.3, h: 2.1, color: 0x3b4a56 })
    bar(k.b, k.M.wood, TIMBER_PANEL, f.front, -w * .1175 - 1, -w * .1175 + 1, 2.4, 2.54, 0, 1)
    k.row(up.front, 3, top * .92, low + .6, 1.8, 1.9, { ...black, lit: i => i !== 1 })
    k.win(up.right, 0, low + .9, 2, 1.4, { ...black, lit: true })
    // the terrace's glass railing
    bar(k.b, k.M.trim, 0x8fb0bb, f.front, -w / 2 + .15, w / 2 - .15, low + .39, low + 1.09, -.28, -.2)
    k.slab(k.M.metal, METAL, .9, .6, .9, x, h + .8, -.4)
  },
  // The unstyled blocks share their seeded layout with the map.
  blokk(k, rec, layout) {
    const { w, d, h } = rec
    const { apt, floors, bodyH, plinthH, nBays, stairIdx, frameCol, balconyCol, doorCol, frontBalc, backBalc, hipped, rise } = layout
    const f = k.walls(w, d, h, { mat: k.M.plaster })
    if (!rise) {
      k.flat(w, d, h)
      k.slab(k.M.metal, METAL, 1.2, .9, 1.2, w * .22, h + .39, -d * .15)
    } else {
      if (hipped) k.hip(w, d, h, rise, { over: .46 })
      else gable(k, w, d, h, rise, { over: .46 })
    }
    const floorH = bodyH / floors, span = (w - (apt ? 1.1 : 0)) / nBays
    const bayX = i => (i + .5 - nBays / 2) * span
    const entrance = apt ? bayX(stairIdx) : 0, canopy = apt ? Math.min(2.6, span * .88 + .4) : Math.min(4.4, w * .24)
    const frame = apt ? frameCol : 0x384047
    for (let n = 0; n < floors; n++) {
      const floor = plinthH + n * floorH, gh = Math.min(apt ? 1.16 : 1.22, floorH * .5)
      const y = floor + floorH * .54 - gh / 2, gw = Math.min(apt ? 1.36 : 2.3, span * (apt ? .58 : .66))
      for (let i = 0; i < nBays; i++) {
        const x = bayX(i)
        if (apt ? i !== stairIdx : n || Math.abs(x) >= canopy * .65) k.win(f.front, x, y, gw, gh, { frame, lit: (i * 2 + n) % 5 < 2 })
        else if (n) k.win(f.front, x, floor - .45, .72, 1.2, { frame, cross: false })
        k.win(f.back, -x, y, gw, gh, { frame, lit: (i + n * 3) % 4 === 0 })
        const bw = Math.min(2.25, span * .92)
        if (n && frontBalc.has(i)) k.balcony(f.front, x, floor, bw, { panel: balconyCol, d: .92 })
        if (n && backBalc.has(i)) k.balcony(f.back, -x, floor, bw, { panel: balconyCol, d: .92 })
      }
      for (const side of [f.right, f.left]) k.row(side, Math.max(1, Math.round(d * .7 / 2.6)), d * .7, y, .9, gh, { frame, cross: false })
    }
    bar(k.b, k.M.trim, CONCRETE, f.front, entrance - canopy / 2, entrance + canopy / 2, 2.25, 2.4, 0, 1.1)
    k.door(f.front, entrance, { w: apt ? 1.12 : canopy * .6, h: 2, color: doorCol })
  },
}
