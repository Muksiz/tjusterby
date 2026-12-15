// High-detail houses (src/assets-hd/README.md): the old houses' records ([kind, x, z, w, d, h, a, wall, roof, rh, style],
// houses.json) built again from nothing, in the same place, footprint, height, heading and paint, with what shows from
// close by: windows set into their walls (reveals, sashes, glazing bars, sills, a room behind the glass), panelled doors
// with steps and porches, painted siding or brick, tile or standing-seam roofs with fascia, rakes, ridge and gutters,
// a brick chimney with its cap and flashing, a stone plinth.
//
// A house is built in its own frame (the same as the old homes': ground at y = 0, walls reaching down to -SKIRT, the front
// to +z, the footprint w × d about the origin), into a Builder (hdkit.js), then moved to its place by hdHouseMatrix(rec).
// Every style of the old catalogue (homeStyles.js, the more of them in styles.js) is done, and the plain red and pale
// cottages, the barn, the plain blocks and the garage (shut, or open with its car inside).
import * as THREE from 'three/webgpu'
import { parkedCar } from './car.js'
import { Builder, at, facesOf, rect, bar, wallWithHoles, polyWithHoles } from './hdkit.js'
import { COLOUR, SKIRT, roofKind } from './palette.js'
import { blockLayout } from '../assets/buildings/block.js'
import { HOME_STYLES } from '../assets/buildings/homeStyles.js'
import { rng } from '../world/geo.js'
import { addShapes, MORE } from './styles.js'

const lift = (c, k) => { const r = Math.min(255, (c >> 16 & 255) * k), g = Math.min(255, (c >> 8 & 255) * k), b = Math.min(255, (c & 255) * k); return r << 16 | g << 8 | b }
const shade = (c, k) => lift(c, k)
const RISE = .26, TREAD = .3
// materials are plain keys here: the caller maps them to its materials (hdMaterials() in the game; strings in tests)
export const KEYS = ['wall', 'plaster', 'battens', 'tile', 'sheet', 'stone', 'wood', 'brick', 'trim', 'metal', 'glass', 'lit', 'interior']

export const GARAGE = { w: 3.6, d: 5.4, h: 2.45 }
// which of the old catalogue's records have a high-detail model
export const hasModel = rec => rec.style ? !!STYLE[rec.style] : rec.kind === 'red' || rec.kind === 'house' || rec.kind === 'garage' || rec.kind === 'barn' || rec.kind === 'block'

// where a house stands: the matrix of its frame in the world (the old instances: position (x, y, z), turned a about y)
export function hdHouseMatrix(rec, m = new THREE.Matrix4()) {
  return m.makeRotationY(rec.a).setPosition(rec.x, rec.y, rec.z)
}

const mulRgb = (a, b) => ((((a >> 16) & 255) * ((b >> 16) & 255) / 255) << 16) | ((((a >> 8) & 255) * ((b >> 8) & 255) / 255) << 8) | ((a & 255) * (b & 255) / 255)

// ---------- the builder's tools, for one house ----------
function tools(rec, M) {
  const b = new Builder(), r = rng(Math.abs(Math.round(rec.x * 31 + rec.z * 17)) + 1)
  // (the old red cottage's red is in its wall picture, its record's paint is a white tint: the HD paint is that red times the tint)
  const painted = rec.kind === 'red' || rec.kind === 'barn', base = rec.kind === 'barn' ? 0x8f2a21 : painted ? 0x9e2b22 : 0xf2f0ea, tintOf = rec.wall ?? (painted ? 0xffffff : null)
  const paint = tintOf == null ? base : painted ? mulRgb(base, tintOf) : tintOf, roofPaint = rec.roof >= 0 ? rec.roof : 0x3b4045
  const WALL = lift(paint, 1.12), TRIM = COLOUR.trim, holes = new Map(), walls = []
  const doors = [], decks = [], gables = []
  // (the holes of a wall are kept by where the wall is, not by the object that names it: a style may ask facesOf() again)
  const num = (v, n) => (Math.round(v * 10 ** n) / 10 ** n + 0).toFixed(n) // (no minus zero)
  const keyOf = f => `${num(f.x, 2)}|${num(f.z, 2)}|${num(f.ry, 3)}`
  const openings = f => { const key = keyOf(f); return holes.get(key) ?? holes.set(key, []).get(key) }
  const k = { b, r, M, WALL, TRIM, holes, paint, roofPaint, doors, decks, openings }

  // the walls of a wing: registered now, drawn (with the holes the windows cut) by finish()
  k.walls = (w, d, top, { x = 0, z = 0, mat = M.wall, color = WALL, scale = 1 } = {}) => {
    const f = facesOf(w, d, x, z)
    for (const face of Object.values(f)) walls.push({ f: face, top, mat, color, scale })
    // the stone it stands on, under the siding's foot
    b.box(M.stone, COLOUR.plinth, w + .08, SKIRT + .34, d + .08, x, -SKIRT, z, { scale: 1.1 })
    return f
  }

  // a quad that faces towards `to`, whichever way round it was given
  const toward = (mat, pts, color, to, opts) => {
    const [p, q, s, t] = pts, n = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(new THREE.Vector3(t[0] - p[0], t[1] - p[1], t[2] - p[2]))
    const flip = n.dot(new THREE.Vector3(to[0] - p[0], to[1] - p[1], to[2] - p[2])) < 0
    b.quad(mat, ...(flip ? [q, p, t, s] : pts), color, opts)
  }
  // the reveal of an opening: its four sides, `depth` in
  const reveal = (f, u0, u1, v0, v1, depth, color, mat = M.trim) => {
    const mid = at(f, (u0 + u1) / 2, (v0 + v1) / 2, -depth / 2)
    for (const u of [u0, u1]) toward(mat, [at(f, u, v0, 0), at(f, u, v0, -depth), at(f, u, v1, -depth), at(f, u, v1, 0)], color, mid)
    for (const v of [v0, v1]) toward(mat, [at(f, u0, v, 0), at(f, u0, v, -depth), at(f, u1, v, -depth), at(f, u1, v, 0)], color, mid)
  }
  // the casing round an opening: two posts, a lintel with a drip, a sill that projects
  const casing = (f, u, y, w, h, { sill = true, color = TRIM } = {}) => {
    for (const s of [-1, 1]) bar(b, M.trim, color, f, u + s * (w / 2 + .02) - .045, u + s * (w / 2 + .02) + .045, y - (sill ? .02 : 0), y + h + .06, -.02, .13)
    bar(b, M.trim, color, f, u - w / 2 - .12, u + w / 2 + .12, y + h, y + h + .1, -.02, .17)
    bar(b, M.trim, color, f, u - w / 2 - .1, u + w / 2 + .1, y + h + .1, y + h + .125, -.02, .21)
    if (sill) {
      bar(b, M.trim, color, f, u - w / 2 - .14, u + w / 2 + .14, y - .1, y - .02, -.02, .24)
      bar(b, M.stone, COLOUR.plinth, f, u - w / 2 - .12, u + w / 2 + .12, y - .13, y - .1, -.02, .2)
    }
  }
  k.casing = casing

  // a window: an opening in the wall, the reveal, a room behind the glass, glass, sash and glazing bars, casing
  k.win = (f, u, y, w, h, { lit = false, cross = true, frame = TRIM, rows = 2, depth = .2, sill = true } = {}) => {
    openings(f).push({ u0: u - w / 2, u1: u + w / 2, v0: y, v1: y + h })
    reveal(f, u - w / 2, u + w / 2, y, y + h, depth + .12, frame)
    const room = Math.floor(r() * 4), t = [[room / 4 + .003, 0], [(room + 1) / 4 - .003, 0], [(room + 1) / 4 - .003, 1], [room / 4 + .003, 1]]
    rect(b, M.interior, f, u - w / 2, u + w / 2, y, y + h, -depth - .12, 0xffffff, { uv: t })
    rect(b, lit ? M.lit : M.glass, f, u - w / 2, u + w / 2, y, y + h, -.1, 0xffffff)
    // the sash: a frame inside the opening, round the glass, and the bars between the panes
    const s = .06, d0 = -.14, d1 = -.04
    bar(b, M.trim, frame, f, u - w / 2, u + w / 2, y, y + s, d0, d1); bar(b, M.trim, frame, f, u - w / 2, u + w / 2, y + h - s, y + h, d0, d1)
    for (const e of [-1, 1]) bar(b, M.trim, frame, f, u + e * w / 2 - (e > 0 ? s : 0) - (e < 0 ? 0 : 0), u + e * w / 2 + (e < 0 ? s : 0), y, y + h, d0, d1)
    if (cross) {
      bar(b, M.trim, frame, f, u - .02, u + .02, y, y + h, d0 - .01, d1 + .015)
      for (let i = 1; i < rows; i++) { const v = y + h * i / rows + (rows === 2 ? h * .08 : 0); bar(b, M.trim, frame, f, u - w / 2, u + w / 2, v - .02, v + .02, d0 - .01, d1 + .015) }
    }
    casing(f, u, y, w, h, { sill, color: frame })
  }
  // windows in a row of n spread over span (lit(i) says which glow); skip leaves a gap for a door
  k.row = (f, n, span, y, w, h, { lit = i => i % 2 === 0, skip = -1, ...o } = {}) => {
    for (let i = 0; i < n; i++) if (i !== skip) k.win(f, -span / 2 + (i + .5) * span / n, y, w, h, { ...o, lit: lit(i) })
  }
  // a door: panelled leaf with a glazed light, handle and kick plate, threshold, casing
  k.door = (f, u, { w = .95, h = 1.85, color = COLOUR.door, y = .1 } = {}) => {
    doors.push({ f, u, w })
    openings(f).push({ u0: u - w / 2, u1: u + w / 2, v0: y, v1: y + h })
    reveal(f, u - w / 2, u + w / 2, y, y + h, .3, TRIM)
    rect(b, M.interior, f, u - w / 2, u + w / 2, y, y + h, -.3, 0xffffff, { uv: [[.5, 0], [.75, 0], [.75, 1], [.5, 1]] })
    // the leaf, set back in the opening
    bar(b, M.wood, color, f, u - w / 2 + .02, u + w / 2 - .02, y, y + h - .02, -.12, -.04)
    const pw = (w - .3) / 2, ph = (h - .75) / 2
    for (const [cu, v0, tall, glass] of [[-1, y + .12, ph, false], [1, y + .12, ph, false], [-1, y + .2 + ph + .1, ph * .9, true], [1, y + .2 + ph + .1, ph * .9, true]]) {
      const x0 = u + cu * (pw / 2 + .035) - pw / 2
      if (glass) rect(b, M.lit, f, x0 + .05, x0 + pw - .05, v0 + .05, v0 + tall - .05, -.035, 0xffffff)
      bar(b, M.wood, shade(color, 1.18), f, x0, x0 + pw, v0, v0 + tall, -.045, -.015)
      if (glass) bar(b, M.trim, TRIM, f, x0 + .03, x0 + pw - .03, v0 + .03, v0 + tall - .03, -.035, -.02)
    }
    bar(b, M.metal, 0x9a8a5a, f, u + w / 2 - .18, u + w / 2 - .1, y + h * .45, y + h * .45 + .05, -.01, .08)
    bar(b, M.metal, 0x9a8a5a, f, u + w / 2 - .22, u + w / 2 - .08, y + h * .45 - .06, y + h * .45 + .11, -.03, -.015)
    bar(b, M.metal, 0xb9b09a, f, u - w / 2 + .05, u + w / 2 - .05, y, y + .12, -.045, -.03)
    bar(b, M.stone, COLOUR.plinth, f, u - w / 2 - .06, u + w / 2 + .06, y - .1, y, -.2, .06)
    casing(f, u, y, w, h, { sill: false })
  }
  // standing boards or courses on a face (a shallow relief over the wall: the boards' joints and edges catch the light)
  k.boards = (f, w, y, h, step = .5) => {
    for (let u = -w / 2 + step; u < w / 2 - .2; u += step) if (!(openings(f).some(o => u > o.u0 - .04 && u < o.u1 + .04 && y + h > o.v0 && y < o.v1))) bar(b, M.trim, shade(WALL, .96), f, u - .025, u + .025, y, y + h, 0, .018)
  }
  k.corners = (w, d, top, x = 0, z = 0) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(M.trim, TRIM, .17, top - .34 + .02, .17, x + sx * (w / 2 + .01), .34, z + sz * (d / 2 + .01))
  }
  // a roof from its profile [[z, y], …] (front eave to back eave) with a ridge `len` long along x, turned by ry about
  // (x, z). Slabs with thickness, fascia, rakes, a ridge cap, gutters at the eaves; wall-coloured gable ends
  k.roof = (profile, len, { x = 0, y = 0, z = 0, ry = 0, over = .3, overEnd = null, thick = .14, gutters = true, ends = true, paintRoof = roofPaint, scale = .75 } = {}) => {
    const mat = roofKind(paintRoof) === 'tile' ? M.tile : M.sheet, c = Math.cos(ry), s = Math.sin(ry), L = len / 2 + (overEnd ?? over)
    const P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c]
    const col = paintRoof
    const n = profile.length
    // the eaves hang over the walls: the first and last slopes are lengthened by `over`
    const pts = profile.map(p => [...p])
    const ext = (i, j) => { const l = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); return [(pts[i][0] - pts[j][0]) / l, (pts[i][1] - pts[j][1]) / l] }
    { const [dz, dy] = ext(0, 1); pts[0][0] += dz * over; pts[0][1] += dy * over }
    { const [dz, dy] = ext(n - 1, n - 2); pts[n - 1][0] += dz * over; pts[n - 1][1] += dy * over }
    for (let i = 0; i < n - 1; i++) {
      const [z0, y0] = pts[i], [z1, y1] = pts[i + 1]
      // A vertical offset keeps adjoining slabs joined at peaks and changes of pitch.
      const top = [P(-L, y0 + thick, z0), P(L, y0 + thick, z0), P(L, y1 + thick, z1), P(-L, y1 + thick, z1)]
      const under = [P(-L, y0, z0), P(L, y0, z0), P(L, y1, z1), P(-L, y1, z1)]
      const up = new THREE.Vector3(top[1][0] - top[0][0], top[1][1] - top[0][1], top[1][2] - top[0][2]).cross(new THREE.Vector3(top[3][0] - top[0][0], top[3][1] - top[0][1], top[3][2] - top[0][2]))
      const flip = up.y < 0
      const T = flip ? [top[1], top[0], top[3], top[2]] : top, U = flip ? under : [under[1], under[0], under[3], under[2]]
      b.quad(mat, ...T, col, { scale, at: [i * 3.1, 0] })
      b.quad(M.trim, ...U, shade(TRIM, .82))
      // the rake: the slab's two ends, a board along each
      for (const e of [-1, 1]) {
        const E = [P(e * L, y0, z0), P(e * L, y1, z1), P(e * L, y1 + thick, z1), P(e * L, y0 + thick, z0)]
        toward(M.trim, E, TRIM, P(e * (L + 1), (y0 + y1) / 2, (z0 + z1) / 2))
      }
      // the lower edge: a fascia board at the first and last eave, with a gutter on it
      for (const [at0, edge] of [[i === 0, 0], [i === n - 2, 1]]) if (at0) {
        const zz = edge ? z1 : z0, yy = edge ? y1 : y0
        const F = [P(-L, yy - .17, zz), P(L, yy - .17, zz), P(L, yy + thick, zz), P(-L, yy + thick, zz)]
        toward(M.trim, F, TRIM, P(0, yy, zz + (edge ? -5 : 5)))
        if (gutters) {
          const out = edge ? -1 : 1, gz = zz + out * .06, gy = yy - .2
          // a half-round gutter: its back, its bottom curve in three facets, its front lip
          const prof = [[0, .1], [.04, .03], [.1, 0], [.17, .03], [.2, .1]]
          for (let q = 0; q < prof.length - 1; q++) {
            const [a0, h0] = prof[q], [a1, h1] = prof[q + 1], A = P(-L + .05, gy + h0, gz + out * a0), B = P(L - .05, gy + h0, gz + out * a0), C = P(L - .05, gy + h1, gz + out * a1), D = P(-L + .05, gy + h1, gz + out * a1)
            // (each facet faces away from the gutter's middle)
            const mid = P(0, gy + .1, gz + out * .1), fc = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]
            toward(M.metal, [A, B, C, D], COLOUR.zinc, fc.map((v, i) => v + (v - mid[i]) * 10))
          }
          // the downpipe, at one end of the front eave, down to the plinth
          if (!edge) {
            const pipe = P(-L + .35, 0, gz + out * .12), top = y + yy - .2, hh = top - .3
            b.geometry(M.metal, new THREE.CylinderGeometry(.045, .045, hh, 8), COLOUR.zinc, new THREE.Matrix4().makeTranslation(pipe[0], .3 + hh / 2, pipe[2]))
          }
        }
      }
    }
    // the ridge: a cap over each peak (a vertex higher than both neighbours)
    for (let i = 1; i < n - 1; i++) if (pts[i][1] >= pts[i - 1][1] && pts[i][1] >= pts[i + 1][1]) {
      const [zr, yr] = pts[i], rw = .2, rh = .13 + thick
      for (const sgn of [-1, 1]) {
        const edgeY = yr + thick - rw * Math.abs((pts[i - sgn][1] - yr) / (pts[i - sgn][0] - zr)) - .01
        const A = P(-L, edgeY, zr + sgn * rw), B = P(L, edgeY, zr + sgn * rw), C = P(L, yr + rh, zr), D = P(-L, yr + rh, zr)
        toward(M.trim, [A, B, C, D], shade(paintRoof, .78), P(0, yr + 2, zr + sgn * 2))
      }
    }
    // the gable ends: the wall between the roof and the eaves' line, the same siding as the walls. Drawn by finish(), with
    // the holes of any windows set into them
    if (ends) for (const e of [-1, 1]) {
      const depth = Math.max(...profile.map(p => Math.abs(p[0]))) * 2
      gables.push({ f: { x: x + e * len / 2 * c, z: z - e * len / 2 * s, ry: ry + e * Math.PI / 2, len: depth }, poly: profile.map(([zz, yy]) => [-e * zz, y + yy]) })
    }
    return pts
  }

  // a chimney through the roof: brick, a stone cap, a flue pot, lead flashing at its foot
  k.chimney = (x, y, z, h = 1.3) => {
    b.box({ side: M.brick, top: M.brick, bottom: M.brick }, 0xb86a50, .62, h, .62, x, y, z, { scale: .9 })
    b.box(M.stone, 0x8a847a, .8, .1, .8, x, y + h, z)
    b.box(M.stone, 0x77716a, .7, .06, .7, x, y + h + .1, z)
    b.geometry(M.metal, new THREE.CylinderGeometry(.13, .15, .3, 10), 0x4a3a34, new THREE.Matrix4().makeTranslation(x, y + h + .25, z))
    b.box(M.metal, COLOUR.zinc, .78, .05, .78, x, y + .02, z)
  }

  // a porch: deck, two posts, beams, rails with balusters, steps; roofed pitched or flat
  k.porch = (f, u, { w = 1.7, d = 1.1, h = 2.1, pitched = true } = {}) => {
    const deckTop = .3
    bar(b, M.wood, COLOUR.wood, f, u - w / 2, u + w / 2, 0, deckTop, 0, d)
    bar(b, M.stone, COLOUR.plinth, f, u - w / 2 + .04, u + w / 2 - .04, -SKIRT, 0, .02, d - .04)
    decks.push({ f, u, w, top: deckTop, z1: d })
    for (const s of [-1, 1]) {
      const px = u + s * (w / 2 - .1)
      bar(b, M.trim, TRIM, f, px - .06, px + .06, deckTop, h - .1, d - .16, d - .04)
      bar(b, M.trim, TRIM, f, px - .045, px + .045, h - .2, h - .09, 0, d - .1)
      bar(b, M.trim, TRIM, f, px - .04, px + .04, .95, 1.01, .04, d - .1)
      bar(b, M.trim, TRIM, f, px - .04, px + .04, deckTop + .02, deckTop + .08, .04, d - .1)
      for (let q = 1; q <= 4; q++) { const zz = .04 + (d - .14) * q / 5; bar(b, M.trim, TRIM, f, px - .02, px + .02, deckTop + .08, .95, zz - .02, zz + .02) }
    }
    bar(b, M.trim, TRIM, f, u - w / 2 + .02, u + w / 2 - .02, h - .2, h - .09, d - .16, d - .04)
    if (pitched) k.roof([[w / 2, 0], [0, .32], [-w / 2, 0]], d + .1, { x: f.x + (Math.sin(f.ry) * (d / 2) + Math.cos(f.ry) * u), y: h - .09, z: f.z + Math.cos(f.ry) * (d / 2) - Math.sin(f.ry) * u, ry: f.ry + Math.PI / 2, over: .12, overEnd: .06, thick: .08, gutters: false, ends: false })
    else bar(b, M.trim, shade(roofPaint, .9), f, u - w / 2 - .1, u + w / 2 + .1, h - .09, h + .03, -.02, d + .1)
  }

  // steps from each door down to the foot of the skirt (as the old homes: however far the ground falls away)
  k.stairs = () => {
    for (const door of doors) {
      const deck = decks.filter(p => Math.abs(p.u - door.u) <= p.w / 2 + .01 && p.f === door.f).sort((p, q) => q.z1 - p.z1)[0]
      const w = deck ? Math.min(door.w + .5, deck.w - .1) : door.w + .5, top = deck?.top ?? .1
      let z = deck?.z1 ?? .4
      if (!deck) { bar(b, M.stone, COLOUR.plinth, door.f, door.u - w / 2, door.u + w / 2, -SKIRT, top - .05, 0, z); bar(b, M.stone, 0xa9a59b, door.f, door.u - w / 2 - .04, door.u + w / 2 + .04, top - .05, top, 0, z + .03) }
      let n = 0
      for (let yy = top - RISE; yy > -SKIRT + .08; yy -= RISE, z += TREAD, n++) {
        bar(b, M.stone, COLOUR.plinth, door.f, door.u - w / 2, door.u + w / 2, -SKIRT, yy - .05, z, z + TREAD)
        bar(b, M.stone, 0xa9a59b, door.f, door.u - w / 2 - .04, door.u + w / 2 + .04, yy - .05, yy, z, z + TREAD + .03)
      }
      for (const s of [-1, 1]) {
        const ux = door.u + s * (w / 2 - .02), z0 = deck?.z1 ?? .4, run = Math.min(3, n) * TREAD, drop = Math.min(3, n) * RISE
        bar(b, M.trim, TRIM, door.f, ux - .04, ux + .04, top, top + .78, z0 - .06, z0 + .02)
        bar(b, M.trim, TRIM, door.f, ux - .04, ux + .04, top - drop, top - drop + .78, z0 + run - .06, z0 + run + .02)
        // the handrail: a thin bar from the top of the upper post to the top of the lower one (between two points, so
        // it cannot lean the wrong way)
        const A = new THREE.Vector3(...at(door.f, ux, top + .78, z0 - .02)), B = new THREE.Vector3(...at(door.f, ux, top - drop + .78, z0 + run - .02))
        const dir = B.clone().sub(A), len = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize())
        b.geometry(M.trim, new THREE.BoxGeometry(.07, .07, len), TRIM, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)))
      }
    }
  }

  // a piece of wall above the eaves (a convex polygon in a face's u, v), drawn with the holes its windows cut
  k.gablePoly = (f, poly) => gables.push({ f, poly })
  // a wing that starts above the ground (a dormer, an upper storey): walls from y0 to y1, no plinth under it
  k.wing = (w, d, y0, y1, { x = 0, z = 0, mat = M.wall, color = WALL, scale = 1 } = {}) => {
    const f = facesOf(w, d, x, z)
    for (const face of Object.values(f)) walls.push({ f: face, top: y1, v0: y0, mat, color, scale })
    return f
  }
  addShapes(k, { b, M, TRIM, WALL, paint, roofPaint, toward })

  // the walls themselves, with the holes the windows and doors made
  k.finish = () => {
    for (const { f, top, v0 = 0, mat, color, scale } of walls) wallWithHoles(b, mat, color, f, v0, top, openings(f), { scale })
    // the siding's lower edge reaches the stone: a strip of wall from the stone's top down to the foot
    for (const { f, mat, color, scale, v0 } of walls) if (v0 === undefined) wallWithHoles(b, mat, shade(color, .9), f, -SKIRT, 0, [], { scale })
    for (const { f, poly } of gables) polyWithHoles(b, M.wall, WALL, f, poly, openings(f), { scale: .75 })
    k.stairs()
    return b
  }
  return k
}

// ---------- the styles ----------
const STYLE = {
  gambrel(k, { w, d, h }, sx, sy) {
    const rise = 2.9 * sy
    k.walls(w, d, h)
    // two pitches a side: steep below, flat above
    k.roof([[d / 2, 0], [d * .34, rise * .66], [0, rise], [-d * .34, rise * .66], [-d / 2, 0]], w, { y: h, over: .35 * Math.max(sx, sy) })
    const f = facesOf(w, d)
    k.row(f.front, 3, w * .88, .85, 1.05, 1.2, { skip: 0, lit: i => i === 1 })
    k.door(f.front, -w * .29)
    k.row(f.back, 3, w * .88, .85, 1.05, 1.2, { lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .75, .85, .95, 1.2)
      // (the dormer-like windows in the broken roof's gable ends: set in the end wall above the eaves)
      k.row(side, 2, d * .5, h + .35, .8, .95, { lit: i => i === 1 })
    }
    k.porch(f.front, -w * .29, { w: 1.6, d: .9, h: 2.1, pitched: false })
    k.boards(f.right, d, .35, h - .35); k.boards(f.left, d, .35, h - .35)
    k.corners(w, d, h)
    k.chimney(1.3 * sx, h + rise - .35, 0, 1.4)
  },
  frontman(k, { w, d, h }, sx, sy) {
    k.walls(w, d, h)
    // the gable to the street: the ridge runs front to back
    k.roof([[w / 2, 0], [0, 2.3 * sy], [-w / 2, 0]], d, { y: h, ry: Math.PI / 2, over: .3 })
    const f = facesOf(w, d)
    k.door(f.front, -1.45 * sx)
    k.win(f.front, .9 * sx, .85, 1.6, 1.15, { lit: true })
    k.row(f.front, 2, w * .72, 2.5, .95, 1.05, { lit: i => i === 1 })
    k.win(f.front, 0, 4.25 * sy, .8, .8)
    for (const side of [f.right, f.left]) k.row(side, 2, d * .8, .95, .95, 1.05)
    k.row(f.back, 2, w * .75, .95, 1, 1.05, { lit: () => false })
    k.win(f.back, 0, 2.8 * sy, 1.3, 1, { lit: true })
    k.boards(f.front, w, .35, h - .35)
    k.corners(w, d, h)
    k.porch(f.front, -1.45 * sx, { w: 1.7, d: 1 })
    k.chimney(.5 * sx, h + 1.6 * sy, -.4, 1.5)
  },
  bungalow(k, { w, d, h }, sx, sy) {
    const { M } = k, dark = 0x5a4636
    k.walls(w, d, h, { mat: M.brick, scale: 1.3, color: lift(k.paint, 1.3) })
    k.roof([[d / 2, 0], [0, 1.15 * sy], [-d / 2, 0]], w, { y: h, over: .55 })
    const f = facesOf(w, d)
    k.win(f.front, -2.7 * sx, .55, 3 * sx, 1.55, { frame: dark, cross: false, lit: true, rows: 1 })
    for (const x of [-4.2, -3.7, -3.2, -2.7, -2.2, -1.7, -1.2]) if (Math.abs(x + 2.7) > .3) bar(k.b, M.trim, dark, f.front, x * sx - .03, x * sx + .03, .55, 2.1, .0, .09)
    k.door(f.front, .1 * sx, { color: 0x6b4a32 })
    k.row({ ...f.front }, 2, 3.2 * sx, 1.25, 1.15, .85, { frame: dark, cross: false, lit: i => i === 0 })
    // (the row above sits at the old model's x = 2.9: shift it by moving the face's origin)
    k.row(f.back, 3, w * .85, .8, 1.7, 1.3, { frame: dark, cross: false, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, 0, 1.1, 1.3, .95, { frame: dark, cross: false })
    k.b.box(M.stone, 0xbdbab2, 1.7, .18, 1, .1 * sx, 0, d / 2 + .5)
    k.chimney(1.8 * sx, h + 1.7 * sy - .6, -.6, 1.3)
  },
  // the plain houses of the old map: the red cottage (vertical boards) and the pale house (lap siding), a gable roof
  // along the front, the porch in the middle, an attic light in each gable end
  cottage(k, { w, d, h, rh }, _sx, _sy, red) {
    const { M } = k, rise = rh > 0 ? rh : d * .55
    k.walls(w, d, h, red ? { mat: M.battens, scale: 1 } : {})
    k.roof([[d / 2, 0], [0, rise], [-d / 2, 0]], w, { y: h, over: .07 * d, overEnd: .07 * w })
    const f = facesOf(w, d)
    k.door(f.front, 0)
    k.win(f.front, -w * .29, h * .35 + .2, 1.0, 1.25, { lit: true })
    k.win(f.front, w * .29, h * .35 + .2, 1.0, 1.25, { lit: red })
    k.row(f.back, 2, w * .58, h * .35 + .2, 1.0, 1.25, { lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .5, h * .35 + .2, .95, 1.2, { lit: i => i === 0 })
      // the attic light in the gable end: a round window with a cross
      const r0 = Math.min(.34, rise * .22), cy = h + rise * .38
      k.b.geometry(M.trim, new THREE.CircleGeometry(r0 + .06, 20), k.TRIM, new THREE.Matrix4().makeTranslation(...at(side, 0, cy, .04)).multiply(new THREE.Matrix4().makeRotationY(side.ry)))
      k.b.geometry(M.lit, new THREE.CircleGeometry(r0, 20), 0xffffff, new THREE.Matrix4().makeTranslation(...at(side, 0, cy, .06)).multiply(new THREE.Matrix4().makeRotationY(side.ry)))
    }
    if (red) { k.boards(f.front, w, .35, h - .35, .6) }
    k.corners(w, d, h)
    k.porch(f.front, 0, { w: 1.9, d: 1.1, h: 2.2 })
    // (as the old stack: on the front slope, its top .93 (.9 rise + .42) over the roof's foot)
    const base = h + rise * .64 - .35
    k.chimney(w * .25, base, d * .18, h + .14 + .93 * (.9 * rise + .42) - base - .05)
  },
  garage(k, rec) {
    const { w, d, h } = rec
    const { M } = k
    k.walls(w, d, h)
    k.roof([[w / 2, 0], [0, .86], [-w / 2, 0]], d, { y: h, ry: Math.PI / 2, over: .22 })
    const f = facesOf(w, d), gap = 2.94, gh = 2.17
    k.win(f.back, 0, 1.35, .9, .7, { lit: false })
    // the sectional door: a metal-framed opening with five panels with handle and glazed row
    const open = { u0: -gap / 2, u1: gap / 2, v0: 0, v1: gh }
    k.openings(f.front).push(open)
    for (const s of [-1, 1]) bar(k.b, M.trim, k.TRIM, f.front, s * gap / 2 - (s > 0 ? 0 : .12) + (s > 0 ? 0 : 0), s * gap / 2 + (s > 0 ? .12 : 0), 0, gh + .12, -.02, .1)
    bar(k.b, M.trim, k.TRIM, f.front, -gap / 2 - .12, gap / 2 + .12, gh, gh + .14, -.02, .12)
    if (rec.open) {
      // open: the door rolled up under the lintel, the inside seen through the opening (a floor, a back wall and sides, a
      // ceiling, a shelf) and the car that stands in there, its back to the street
      for (let i = 0; i < 3; i++) bar(k.b, M.metal, 0xd9d5cc, f.front, -gap / 2 + .03, gap / 2 - .03, gh - .46 + i * .14, gh - .34 + i * .14, -.1 - i * .05, -.04 - i * .05)
      const t = .16, x0 = -w / 2 + t, x1 = w / 2 - t, z0 = -d / 2 + t, z1 = d / 2 - t, shade = 0x6e6a62
      k.b.quad(M.stone, [x0, .02, z1], [x1, .02, z1], [x1, .02, z0], [x0, .02, z0], 0x8d8a82, { scale: .9 })
      k.b.quad(M.stone, [x0, .02, z0], [x1, .02, z0], [x1, h, z0], [x0, h, z0], shade)
      k.b.quad(M.stone, [x0, .02, z1], [x0, .02, z0], [x0, h, z0], [x0, h, z1], shade); k.b.quad(M.stone, [x1, .02, z0], [x1, .02, z1], [x1, h, z1], [x1, h, z0], shade)
      k.b.quad(M.stone, [x0, h - .06, z0], [x1, h - .06, z0], [x1, h - .06, z1], [x0, h - .06, z1], 0x57544e)
      k.b.box(M.wood, 0x7a5a3a, 1.2, .06, .3, -.9, 1.7, -d / 2 + t + .15)
      parkedCar(k.b, M, rec.car ?? 0x3c4043, { z: .5, y: .03 })
    } else for (let i = 0; i < 5; i++) {
      const y0 = .02 + i * gh / 5
      bar(k.b, M.metal, 0xd9d5cc, f.front, -gap / 2 + .03, gap / 2 - .03, y0, y0 + gh / 5 - .03, -.08, -.02)
      bar(k.b, M.metal, 0xc4c0b6, f.front, -gap / 2 + .12, gap / 2 - .12, y0 + .04, y0 + gh / 5 - .08, -.02, .0)
    }
    if (!rec.open) {
      for (const x of [-.92, 0, .92]) rect(k.b, M.glass, f.front, x - .33, x + .33, 1.37, 1.61, .0, 0xffffff)
      bar(k.b, M.metal, 0x777b7d, f.front, -.17, .17, .62, .69, .0, .06)
    }
    // the drive down from the door's sill to the foot of the skirt
    k.b.quad(M.stone, ...[[-1.55, .02, d / 2], [-1.55, -SKIRT, d / 2 + 2.6], [1.55, -SKIRT, d / 2 + 2.6], [1.55, .02, d / 2]].reverse().map(p => p), 0xa9a59b, { scale: .9 })
    k.corners(w, d, h)
  },
}

Object.assign(STYLE, MORE)

// the HD model of one record, in its own frame: a Builder (hdkit.js); M maps the keys (KEYS) to materials
export function buildHouse(rec, M) {
  const layout = !rec.style && rec.kind === 'block' ? blockLayout(rec) : null
  const k = tools(layout?.rise ? { ...rec, roof: layout.roofCol } : rec, M)
  const spec = rec.style ? HOME_STYLES[rec.style] : null
  if (rec.style) {
    const sx = rec.w / spec.w, sy = rec.h / spec.h, sz = rec.d / spec.d
    STYLE[rec.style](k, rec, sx, sy, sz)
  } else if (rec.kind === 'garage' || rec.garage) STYLE.garage(k, rec)
  else if (rec.kind === 'barn') STYLE.barn(k, rec)
  else if (rec.kind === 'block') STYLE.blokk(k, rec, layout)
  else STYLE.cottage(k, rec, 1, 1, rec.kind === 'red')
  return k.finish()
}
