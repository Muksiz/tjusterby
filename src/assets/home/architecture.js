// Detailed 1:1 metre A-frame house architecture for the player's starting home (world/home/homeworld.js):
// charcoal board-and-batten exterior, steep brown standing-seam roof with cut-out skylights, glazed gables, a boarded
// ceiling on real rafters, loft, wide-plank floor, tiled bathroom and aspen sauna. The shell (roof and outside) and the
// rooms are two meshes: the rooms and the sauna's glass are cut along the roof (pieces.js underRoof), so nothing in them shows outside.
import * as THREE from 'three/webgpu'
import { materialOpacity, smoothstep, uv } from 'three/tsl'
import { outdoorFinish, rainGlass } from './finish.js'
import { createSurfaces } from './surfaces.js'
import { bevel, drum, frame, join, orb, piece, pipe, ring, rod, ROOF_SLOPE, ROOF_THICK, roofUnder, slab, soft, spread, startPieces, underRoof } from './pieces.js'
import { BARREL, HOME_LAYOUT } from '../../world/home/homeplan.js'
import { garageSlope } from '../../world/home/homeclimate.js'

const CHARCOAL = 0x51575b, CHARCOAL_TRIM = 0x34393c
const ROOF_BROWN = 0x6a4335
const WHITE = 0xf1ece1, WALL = 0xeee6d8
const SPRUCE = 0xe2c79c, BEAM = 0x9a6a3e, PINE = 0xd2a26a, DECK = 0x9a7a56, DECK_DARK = 0x6d5138
const ASPEN = 0xe3c08d
const METAL_DARK = 0x33373b, HALF_TURN = Math.PI / 2

// The roof frames stand between the skylights. Holes: t along the slope (0 the eave, 1 the ridge), z along the house
export const RAFTERS = [-3.55, -1.62, 1.15, 3.45]
export const SKYLIGHTS = {
  left: [{ t0: .23, t1: .77, z0: -1.4, z1: .95 }, { t0: .23, t1: .77, z0: 1.35, z1: 3.3 }],
  right: [{ t0: .28, t1: .76, z0: 1.35, z1: 3.3 }],
}

function flat(pts) {
  const v = []
  for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
// A board seen from one side: w across x, l along z, its face up at y = 0 and its long edges planed to a small groove
function board(w, l, b = .0035) {
  const X = w / 2, Z = l / 2, x = X - b, z = Z - b
  const top = [[-x, 0, -z], [-x, 0, z], [x, 0, z], [x, 0, -z]], low = [[-X, -b, -Z], [-X, -b, Z], [X, -b, Z], [X, -b, -Z]]
  const v = []
  const quad = (a, c, d, e) => v.push(...a, ...c, ...d, ...a, ...d, ...e)
  quad(...top)
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(top[j], top[i], low[i], low[j]) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  // (the groove turned only half away: from across the room, where it is thinner than a pixel, it must not glitter)
  const N = g.attributes.normal
  for (let i = 6; i < N.count; i++) { const l = Math.hypot(N.getX(i), 1.5, N.getZ(i)); N.setXYZ(i, N.getX(i) / l, 1.5 / l, N.getZ(i) / l) }
  return g
}
// a stretch [a, b] less the holes in it
function spans(a, b, holes) {
  const out = []
  let at = a
  for (const [p, q] of holes.sort((m, n) => m[0] - n[0])) { if (p > at) out.push([at, Math.min(p, b)]); at = Math.max(at, q) }
  if (at < b) out.push([at, b])
  return out.filter(([p, q]) => q - p > .01)
}

const OVER_X = .48, OVER_Z = .42
// One slope of the roof (side -1 or 1): sheet metal with standing seams outside, spruce boards inside, the skylights
// with their flashing, sash, glass and deep reveals
function slope(shell, rooms, glass, side, holes) {
  const { x1, z0, z1, ridgeY } = HOME_LAYOUT.house, EX = x1 + OVER_X
  const a = Math.atan(ROOF_SLOPE), len = EX * Math.hypot(1, ROOF_SLOPE), za = z0 - OVER_Z, zb = z1 + OVER_Z
  // a frame of its own: s up the slope from the eave, z along the house, n out of the roof
  const turn = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-side * Math.cos(a), Math.sin(a), 0), new THREE.Vector3(side * Math.sin(a), Math.cos(a), 0), new THREE.Vector3(0, 0, -side))
  turn.setPosition(side * EX, ridgeY - EX * ROOF_SLOPE, 0)
  const put = (list, g) => { list.push(g.applyMatrix4(turn)) }
  const Z = z => -side * z // (the frame's third axis, kept right-handed)
  const lay = (list, sa, sb, a1, b1, n, h, color, surf, opts, edge = .004) =>
    put(list, piece(edge ? bevel(sb - sa, h, b1 - a1, edge) : slab(sb - sa, h, b1 - a1), color, { x: (sa + sb) / 2, y: n, z: Z((a1 + b1) / 2) }, surf, opts))
  const cut = holes.map(h => ({ s0: h.t0 * len, s1: h.t1 * len, z0: h.z0, z1: h.z1 }))
  const across = s => cut.filter(h => s > h.s0 && s < h.s1).map(h => [h.z0, h.z1])
  // the sheets and the core of the roof, in rows between the holes' edges
  const rows = [...new Set([0, len, ...cut.flatMap(h => [h.s0, h.s1])])].sort((p, q) => p - q)
  for (let i = 0; i < rows.length - 1; i++) for (const [p, q] of spans(za, zb, across((rows[i] + rows[i + 1]) / 2))) {
    lay(shell, rows[i], rows[i + 1], p, q, -.05, .05, ROOF_BROWN, 'sheet', {}, 0)
    lay(shell, rows[i], rows[i + 1], p, q, -ROOF_THICK + .012, ROOF_THICK - .062, 0x4a4038, 'rough', {}, 0)
  }
  // standing seams, 45 cm apart, folded over at the top
  for (let z = za + .22; z < zb; z += .452) for (const [p, q] of spans(.02, len - .05, cut.filter(h => z > h.z0 - .09 && z < h.z1 + .09).map(h => [h.s0 - .1, h.s1 + .1]))) {
    lay(shell, p, q, z - .008, z + .008, 0, .034, ROOF_BROWN, 'sheet', {}, 0)
    lay(shell, p, q, z - .014, z + .014, .026, .012, 0x5b392d, 'sheet', {}, 0)
  }
  // eave: fascia, half-round gutter on brackets, a snow guard further up; verges along the gables
  lay(shell, -.03, .0, za, zb, -.26, .25, CHARCOAL_TRIM, 'rough')
  for (const z of [za, zb]) lay(shell, -.02, len, z - .03, z + .03, -.27, .3, CHARCOAL_TRIM, 'rough')
  const gutter = new THREE.CylinderGeometry(.062, .062, zb - za, 12, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2)
  const gx = side * (EX + .075), gy = ridgeY - EX * ROOF_SLOPE - .13
  shell.push(piece(gutter.clone(), 0x2c2f32, { x: gx, y: gy, z: 0 }, 'sheet'), piece(gutter.scale(-.94, .94, 1), 0x2c2f32, { x: gx, y: gy, z: 0 }, 'sheet'))
  for (const n of [.045, .115]) put(shell, piece(rod([0, 0, za + .3], [0, 0, zb - .3], .014, 6), 0x2b2e31, { x: 1.05, y: n }, 'sheet'))
  for (let z = za + .45; z < zb - .3; z += .904) lay(shell, 1.02, 1.08, z - .012, z + .012, 0, .13, 0x2b2e31, 'sheet', {}, 0)
  // spruce boards inside, running along the house, their ends met at the rafters
  const ends = [z0 + .1, ...RAFTERS, z1 - .1], from = OVER_X * Math.hypot(1, ROOF_SLOPE) - .12, bw = .128
  for (let s = from; s < len - .1; s += bw) for (let i = 0; i < ends.length - 1; i++) {
    for (const [p, q] of spans(ends[i], ends[i + 1], across(s + bw / 2))) {
      put(rooms, piece(board(bw, q - p).rotateX(Math.PI), SPRUCE, { x: s + bw / 2, y: -ROOF_THICK, z: Z((p + q) / 2) }, 'wood', { rough: .62 }))
    }
  }
  for (const h of cut) {
    const w = h.z1 - h.z0, l = h.s1 - h.s0, zm = (h.z0 + h.z1) / 2
    // flashing and the sash's cover outside
    for (const [p, q, r, t] of [[h.s0 - .1, h.s0 + .03, h.z0 - .1, h.z1 + .1], [h.s1 - .03, h.s1 + .1, h.z0 - .1, h.z1 + .1], [h.s0, h.s1, h.z0 - .1, h.z0 + .03], [h.s0, h.s1, h.z1 - .03, h.z1 + .1]]) {
      lay(shell, p, q, r, t, -.02, .085, METAL_DARK, 'sheet', { rough: .42 }, .012)
    }
    // reveals: white boards through the roof's thickness, splayed towards the room
    const D = ROOF_THICK + .03
    for (const [p, q, r, t] of [[h.s0, h.s0 + .025, h.z0, h.z1], [h.s1 - .025, h.s1, h.z0, h.z1], [h.s0, h.s1, h.z0, h.z0 + .025], [h.s0, h.s1, h.z1 - .025, h.z1]]) lay(shell, p, q, r, t, -D, D, WHITE, 'plain', { rough: .5 }, 0)
    for (const [p, q, r, t] of [[h.s0 - .07, h.s0 + .012, h.z0 - .07, h.z1 + .07], [h.s1 - .012, h.s1 + .07, h.z0 - .07, h.z1 + .07], [h.s0, h.s1, h.z0 - .07, h.z0 + .012], [h.s0, h.s1, h.z1 - .012, h.z1 + .07]]) lay(rooms, p, q, r, t, -ROOF_THICK - .018, .02, WHITE, 'plain', { rough: .5 })
    // the pine sash with one glazing bar, a brass handle, the pane
    for (const [p, q, r, t] of [[h.s0 + .025, h.s0 + .09, h.z0 + .025, h.z1 - .025], [h.s1 - .09, h.s1 - .025, h.z0 + .025, h.z1 - .025], [h.s0, h.s1, h.z0 + .025, h.z0 + .085], [h.s0, h.s1, h.z1 - .085, h.z1 - .025], [h.s0 + l / 2 - .02, h.s0 + l / 2 + .02, h.z0 + .06, h.z1 - .06]]) lay(shell, p, q, r, t, -.085, .06, PINE, 'wood')
    lay(shell, h.s0 + .05, h.s0 + .065, zm - .09, zm + .09, -.115, .014, 0xc9a45a, 'brushed')
    put(glass, new THREE.BoxGeometry(l - .1, .014, w - .1).translate(h.s0 + l / 2, -.045, Z(zm)))
  }
  // the chimney goes through the right slope; a flashing round it
  if (side > 0) {
    const s = (EX - 3.15) * Math.hypot(1, ROOF_SLOPE)
    lay(shell, s - .62, s + .62, -.09, .79, 0, .02, METAL_DARK, 'sheet')
  }
}

// How high an opening in a gable may reach at x: its casing ends a hand under the roof's lining
const under = x => roofUnder(x) - .16
// The outline of an upper window, its top corners cut along the roof
const roofed = ([xa, xb, ya, yb]) => { const c = xb - (yb - under(xb)) / ROOF_SLOPE; return [[xa, ya], [xb, ya], [xb, under(xb)], [c, yb], [-c, yb], [xa, under(xa)]] }
// an outline (counterclockwise) with every side moved out by d
function grown(pts, d) {
  const n = pts.length, sides = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l; return [nx, ny, nx * p[0] + ny * p[1] + d] })
  return sides.map((b, i) => { const a = sides[(i + n - 1) % n], k = a[0] * b[1] - a[1] * b[0]; return [(a[2] * b[1] - b[2] * a[1]) / k, (a[0] * b[2] - b[0] * a[2]) / k] })
}
// a frame round an outline, t wide and d deep, its middle at z; t 0: the whole outline filled
function outlined(pts, t, d, z) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))
  if (t) s.holes.push(new THREE.Path(grown(pts, -t).reverse().map(p => new THREE.Vector2(...p))))
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, z - d / 2)
}

// A window in a gable: frame, sill, muntins and pane. cols × rows of glass; cut: its top corners follow the roof
function gableWindow(parts, glass, z, dir, xa, xb, ya, yb, cols, rows, cut = false) {
  const w = xb - xa, h = yb - ya, x = (xa + xb) / 2, y = (ya + yb) / 2, line = cut && roofed([xa, xb, ya, yb])
  if (cut) {
    parts.push(piece(outlined(line, .075, .14, z), WHITE, {}, 'plain', { rough: .42 }))
    for (const s of [-1, 1]) parts.push(piece(outlined(grown(line, .095), .1, .024, z + s * .122), WHITE, {}, 'plain', { rough: .5 }))
    const pane = outlined(grown(line, -.05), 0, .014, z)
    pane.setIndex([...Array(pane.attributes.position.count).keys()])
    glass.push(pane)
  } else {
  parts.push(...frame(w, h, .075, .14, WHITE, { x, y, z }, 'plain', { rough: .42 }, .008))
  for (const s of [-1, 1]) parts.push(...frame(w + .19, h + .19, .1, .024, WHITE, { x, y, z: z + s * .122 }, 'plain', { rough: .5 }))
  glass.push(new THREE.BoxGeometry(w - .1, h - .1, .014).translate(x, y, z))
  }
  for (let i = 1; i < cols; i++) parts.push(piece(bevel(i * 2 === cols ? .06 : .034, h - .1, .06, .008), WHITE, { x: xa + w * i / cols, y: ya + .05, z }, 'plain', { rough: .42 }))
  for (let i = 1; i < rows; i++) parts.push(piece(bevel(w - .1, .034, .052, .008), WHITE, { x, y: ya + h * i / rows - .017, z }, 'plain', { rough: .42 }))
  // the sill inside, a sloping one outside
  parts.push(piece(bevel(w + .24, .032, .2, .008), WHITE, { x, y: ya - .035, z: z - dir * .19 }, 'plain', { rough: .4 }))
  parts.push(piece(bevel(w + .2, .024, .15, .005), 0x2c2f32, { x, y: ya - .06, z: z + dir * .17, rx: dir * .14 }, 'sheet'))
}

// A gable: plaster inside, dark boards outside, cut by its doors and windows. open: [xa, xb, ya, yb] each
function gable(shell, rooms, glass, zPos, front, leaf, leafGlass) {
  const { x1, floorY, ridgeY } = HOME_LAYOUT.house, dir = front ? 1 : -1, t = .22
  const open = front
    ? [[-2.25, -.75, 0, 2.42], [.45, 3.25, .52, 2.62], [-2.35, 2.35, 3.2, 4.35, true]]
    : [[-1.15, 1.15, 0, 2.55], [-2.05, 2.05, 3.35, 4.75, true]]
  const top = x => ridgeY - Math.abs(x) * ROOF_SLOPE - .04
  // Wall in columns between the openings' edges, its upper end on the roof's slope
  const corners = o => o[4] ? roofed(o).map(p => p[0]) : [o[0], o[1]]
  const xs = [...new Set([-x1, 0, x1, ...open.flatMap(corners)])].sort((a, b) => a - b)
  for (let i = 0; i < xs.length - 1; i++) {
    const xa = xs[i], xb = xs[i + 1], xm = (xa + xb) / 2
    for (const [ya, yb] of spans(floorY, ridgeY, open.filter(o => xm > o[0] && xm < o[1]).map(o => [o[2], o[3]]))) {
      const last = yb === ridgeY, cut = open.some(o => o[4] && o[3] === ya), low = x => Math.min(ya, top(x), cut ? under(x) : ya), y0 = low(xa), y1 = low(xb), ha = last ? top(xa) : yb, hb = last ? top(xb) : yb
      if (ha <= y0 + .001 && hb <= y1 + .001) continue
      const sheet = z => { const p = [[xa, y0, z], [xb, y1, z], [xb, hb, z], [xa, ha, z]]; return p }
      const out = sheet(zPos + dir * t / 2), inn = sheet(zPos - dir * t / 2)
      if (front) inn.reverse(); else out.reverse()
      shell.push(piece(flat(out), CHARCOAL, {}, 'rough', { grain: 'y' }))
      rooms.push(piece(flat(inn), WALL, {}, 'plaster'))
    }
  }
  // (what shows of the wall's thickness round the openings)
  for (const o of open) if (o[4]) shell.push(piece(outlined(grown(roofed(o), .01), .02, t, zPos), WHITE, {}, 'plain', { rough: .5 }))
  for (const [xa, xb, ya, yb, cut] of open) if (!cut) for (const g of frame(xb - xa + .02, yb - ya + .02, .02, t, WHITE, { x: (xa + xb) / 2, y: (ya + yb) / 2, z: zPos }, 'plain', { rough: .5 }, 0.001)) shell.push(g)
  for (let i = -22; i <= 22; i++) {
    const x = i * .21
    for (const [a, b] of spans(floorY - .04, top(x) - .24, open.filter(o => x > o[0] - .12 && x < o[1] + .12).map(o => [o[2] - .1, (o[4] ? Math.min(o[3], under(x)) : o[3]) + .1]))) {
      shell.push(piece(bevel(.05, b - a, .028, .006), CHARCOAL, { x, y: a, z: zPos + dir * (t / 2 + .012) }, 'rough'))
    }
  }
  // a belt course between the storeys
  shell.push(piece(bevel(6.6, .13, .05), CHARCOAL_TRIM, { x: 0, y: front ? 2.86 : 2.92, z: zPos + dir * .145 }, 'rough'))
  if (front) {
    gableWindow(shell, glass, zPos, dir, .45, 3.25, .52, 2.62, 2, 2)
    gableWindow(shell, glass, zPos, dir, -2.35, 2.35, 3.2, 4.35, 4, 1, true)
    // the door: a dark casing, and its leaf (a mesh of its own, drawn as it stands open over the deck) with raised boards,
    // a tall light and a lever
    for (const x of [-2.27, -.73]) shell.push(piece(bevel(.11, 2.26, t + .1, .01), CHARCOAL_TRIM, { x, y: floorY, z: zPos }, 'wood'))
    shell.push(piece(bevel(1.68, .12, t + .1, .01), CHARCOAL_TRIM, { x: -1.5, y: 2.4, z: zPos }, 'wood'))
    shell.push(piece(bevel(1.44, .03, .3), 0x77736b, { x: -1.5, y: floorY - .008, z: zPos }, 'stone'))
    // (the stops the leaf shuts against, inside it: nothing shows between it and the casing)
    const hang = HOME_LAYOUT.doors.front.z, stop = zPos - t / 2 - .04, deep = hang - .045 - stop
    for (const x of [-2.19, -.81]) shell.push(piece(slab(.08, 2.2, deep), CHARCOAL_TRIM, { x, y: floorY, z: stop + deep / 2 }, 'wood'))
    shell.push(piece(slab(1.4, .07, deep), CHARCOAL_TRIM, { x: -1.5, y: 2.35, z: stop + deep / 2 }, 'wood'))
    const leafX = -2.17, z = hang + .69
    leaf.push(piece(bevel(.052, 2.15, 1.405, .006), 0x4b3527, { x: leafX, y: floorY + .02, z: z - .0125 }, 'wood', { grain: 'y' }))
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) if (i !== 4) leaf.push(piece(bevel(.014, 2.0, .19, .005), 0x54392a, { x: leafX + s * .03, y: floorY + .09, z: z + .57 - i * .222 }, 'wood'))
      leaf.push(piece(rod([leafX + s * .035, floorY + 1.04, z + .6], [leafX + s * .08, floorY + 1.04, z + .6], .011), 0xc9ced1, {}, 'brushed'))
      leaf.push(piece(bevel(.018, .02, .13, .006), 0xc9ced1, { x: leafX + s * .085, y: floorY + 1.03, z: z + .55 }, 'brushed'))
      leaf.push(piece(bevel(.008, .22, .045), 0xc9ced1, { x: leafX + s * .04, y: floorY + .94, z: z + .6 }, 'brushed'))
      leaf.push(...frame(.26, 1.42, .03, .02, 0x3b2a20, { x: leafX + s * .032, y: floorY + 1.18, z: z - .318, ry: Math.PI / 2 }, 'wood'))
    }
    leafGlass.push(new THREE.BoxGeometry(.075, 1.36, .2).translate(leafX, floorY + 1.18, z - .318))
  } else {
    gableWindow(shell, glass, zPos, dir, -2.05, 2.05, 3.35, 4.75, 4, 1, true)
    for (const x of [-1.17, 1.17]) shell.push(piece(bevel(.12, 2.38, t + .08, .01), WHITE, { x, y: floorY, z: zPos }, 'plain', { rough: .42 }))
    shell.push(piece(bevel(2.5, .12, t + .08, .01), WHITE, { x: 0, y: 2.55, z: zPos }, 'plain', { rough: .42 }))
    shell.push(piece(bevel(2.3, .03, .3), 0x8d8a84, { x: 0, y: floorY - .012, z: zPos }, 'stone'))
    // the terrace doors, folded back over the deck
    for (const s of [-1, 1]) {
      const x = s * 1.12, z = zPos - .66
      shell.push(...frame(1.06, 2.27, .085, .05, WHITE, { x, y: floorY + 1.16, z, ry: Math.PI / 2 }, 'plain', { rough: .42 }, .007))
      for (const y of [.72, 1.42]) shell.push(piece(bevel(.04, .03, .9, .006), WHITE, { x, y: floorY + y, z }, 'plain', { rough: .42 }))
      shell.push(piece(rod([x - s * .03, floorY + 1.05, z - .46], [x - s * .09, floorY + 1.05, z - .46], .01), 0xc9a45a, {}, 'brushed'))
      shell.push(piece(bevel(.016, .018, .12, .005), 0xc9a45a, { x: x - s * .09, y: floorY + 1.04, z: z - .41 }, 'brushed'))
      glass.push(new THREE.BoxGeometry(.014, 2.12, .9).translate(x, floorY + 1.16, z))
    }
  }
}

// A deck of separate boards on a dark frame, with broad steps
function deck(shell, { x0, x1, z0, z1, y }, steps, dir) {
  const n = Math.round((z1 - z0) / .145), w = (z1 - z0) / n
  for (let i = 0; i < n; i++) {
    const joint = -1.6 + (i * 2.7) % 3.4, z = z0 + (i + .5) * w
    for (const [a, b] of [[x0 - .04, joint], [joint, x1 + .04]]) shell.push(piece(bevel(b - a - .004, .032, w - .007, .004), DECK, { x: (a + b) / 2, y: y - .032, z }, 'rough'))
  }
  shell.push(piece(slab(x1 - x0, y - .035, z1 - z0 - .06), 0x2e231a, { y: 0, z: (z0 + z1) / 2 }, 'rough'))
  for (const z of [z0, z1]) shell.push(piece(bevel(x1 - x0 + .1, .17, .03), DECK_DARK, { y: .02, z }, 'rough'))
  for (const x of [x0 - .02, x1 + .02]) shell.push(piece(bevel(.03, .17, z1 - z0), DECK_DARK, { x, y: .02, z: (z0 + z1) / 2 }, 'rough'))
  const edge = dir > 0 ? z1 : z0
  for (const [k, h] of [[0, .13], [1, .06]]) {
    for (const j of [0, 1]) shell.push(piece(bevel(steps.w, .032, .165, .004), DECK, { x: steps.x, y: h - .032 + .002, z: edge + dir * (.1 + k * .35 + j * .172) }, 'rough'))
    shell.push(piece(slab(steps.w - .06, h - .03, .3), 0x3a2b20, { x: steps.x, z: edge + dir * (.18 + k * .35) }, 'rough'))
  }
}

function lantern(shell, glow, x, y, z, dir) {
  shell.push(piece(bevel(.1, .2, .02), METAL_DARK, { x, y: y - .02, z: z - dir * .1 }, 'sheet'), piece(rod([x, y + .13, z - dir * .1], [x, y + .16, z], .009, 6), METAL_DARK, {}, 'sheet'))
  shell.push(piece(new THREE.ConeGeometry(.105, .075, 4).rotateY(Math.PI / 4), METAL_DARK, { x, y: y + .175, z }, 'sheet'), piece(bevel(.13, .018, .13), METAL_DARK, { x, y: y - .1, z }, 'sheet'))
  for (const a of [-1, 1]) for (const b of [-1, 1]) shell.push(piece(slab(.011, .23, .011), METAL_DARK, { x: x + a * .056, y: y - .09, z: z + b * .056 }, 'sheet'))
  glow.push(piece(drum(.032, .036, .12, 12), 0xffe7b6, { x, y: y - .08, z }))
}

// The whole shell with its floors, walls, ceiling, loft, bathroom and sauna, and the light shafts
export function buildHomeArchitecture(S = createSurfaces({ size: 16 })) {
  startPieces(1000)
  const { house, frontDeck, backDeck, bathroom, sauna } = HOME_LAYOUT
  const { x0, x1, z0, z1, floorY, kneeY, ridgeY } = house
  const shell = [], rooms = [], glass = [], glow = [], bronze = [], frontLeaf = [], frontPane = [], saunaLeaf = [], saunaPane = []

  // ---------- the ground it stands on, and the decks ----------
  shell.push(piece(slab(x1 - x0 + .16, floorY + .33, z1 - z0 + .16), 0x8a867e, { y: -.35 }, 'stone'))
  shell.push(piece(bevel(x1 - x0 + .24, .03, z1 - z0 + .24), METAL_DARK, { y: floorY - .035 }, 'sheet'))
  deck(shell, frontDeck, { x: -1.5, w: 2.6 }, 1)
  deck(shell, backDeck, { x: 0, w: 3.2 }, -1)
  // the bench by the front window: three slats on trestles
  for (let i = -1; i <= 1; i++) shell.push(piece(bevel(2.1, .042, .145, .01), 0xb58a58, { x: 2.25, y: floorY + .43, z: frontDeck.z0 + .72 + i * .155 }, 'rough'))
  for (const x of [1.45, 3.05]) {
    shell.push(piece(bevel(.07, .05, .42), 0x7a583a, { x, y: floorY + .38, z: frontDeck.z0 + .72 }, 'rough'))
    for (const s of [-1, 1]) shell.push(piece(bevel(.07, .4, .07), 0x7a583a, { x, y: floorY, z: frontDeck.z0 + .72 + s * .15, rx: s * -.12 }, 'rough'))
  }
  shell.push(piece(bevel(1.55, .06, .035), 0x7a583a, { x: 2.25, y: floorY + .16, z: frontDeck.z0 + .72 }, 'rough'))
  // the back deck's railing: posts with caps, a flat handrail, balusters
  for (const [a, b] of HOME_LAYOUT.railing.runs) {
    const w = b - a, x = (a + b) / 2, { z } = HOME_LAYOUT.railing
    shell.push(piece(bevel(w + .1, .04, .13, .012), 0x7d5d40, { x, y: floorY + .88, z }, 'rough'))
    for (const y of [.12, .76]) shell.push(piece(bevel(w, .07, .035), 0x6b5039, { x, y: floorY + y, z }, 'rough'))
    for (const px of [a + .05, x, b - .05]) shell.push(piece(bevel(.095, .89, .095, .01), 0x5f4531, { x: px, y: floorY, z }, 'rough'))
    for (let px = a + .2; px < b - .1; px += .118) shell.push(piece(bevel(.03, .6, .03), 0x7d5d40, { x: px, y: floorY + .17, z }, 'rough'))
  }

  // ---------- floors ----------
  // Oiled pine, boards 17 cm wide laid along the house, each cut to its own length
  let seed = 7
  const rnd = () => { seed = Math.imul(seed, 1664525) + 1013904223 >>> 0; return seed / 4294967296 }
  const pw = .171
  for (let x = x0 + .2; x < x1 - .2; x += pw) {
    // (a board half in under the bathroom's wall runs on along it: the slate lies higher and covers its inner edge)
    const end = x + pw / 2 < bathroom.x1 - .04 ? bathroom.z1 - .04 : z0 + .1
    for (let z = z1 - .1 + rnd() * -.4, first = true; z > end;) {
      if (first) { z = z1 - .1; first = false }
      const l = Math.min(z - end, 1.5 + rnd() * 1.9)
      rooms.push(piece(board(pw, l, .0028), [0xd3a368, 0xcb9a60, 0xd9ab72, 0xc79458][Math.floor(rnd() * 4)], { x, y: floorY + .004, z: z - l / 2 }, 'wood', { rough: .4 }))
      z -= l
      if (z - end < .4) { if (z > end) rooms.push(piece(board(pw, z - end, .0028), 0xd3a368, { x, y: floorY + .004, z: (z + end) / 2 }, 'wood', { rough: .4 })); break }
    }
  }
  // (the slate ends under the walls)
  rooms.push(piece(slab(bathroom.x1 - .04 - bathroom.x0, .03, bathroom.z1 - .04 - bathroom.z0), 0x707a83, { x: (bathroom.x0 + bathroom.x1 - .04) / 2, y: floorY - .018, z: (bathroom.z0 + bathroom.z1 - .04) / 2 }, 'slate'))
  rooms.push(piece(slab(sauna.x1 - sauna.x0, .03, sauna.z1 - sauna.z0), 0x555c62, { x: (sauna.x0 + sauna.x1) / 2, y: floorY - .022, z: (sauna.z0 + sauna.z1) / 2 }, 'slate'))
  for (let x = sauna.x0 + .3; x < sauna.x1 - .2; x += .092) rooms.push(piece(bevel(.068, .026, sauna.z1 - sauna.z0 - .3, .006), ASPEN, { x, y: floorY + .02, z: (sauna.z0 + sauna.z1) / 2 }, 'wood', { rough: .7 }))
  for (const z of [-5.2, -4.6, -4.0]) rooms.push(piece(slab(sauna.x1 - sauna.x0 - .5, .014, .05), 0xb08a5a, { x: (sauna.x0 + sauna.x1) / 2 + .02, y: floorY + .007, z }, 'wood'))

  // ---------- the low side walls ----------
  for (const s of [-1, 1]) {
    // (up into the roof's thickness, not through its sheets)
    shell.push(piece(slab(.1, kneeY - floorY - .15, z1 - z0), CHARCOAL, { x: s * (x1 - .05), y: floorY }, 'rough', { grain: 'y' }))
    rooms.push(piece(slab(.1, kneeY - floorY + .05, z1 - z0), WHITE, { x: s * (x1 - .16), y: floorY }, 'plaster'))
    for (let z = z0 + .2; z < z1 - .1; z += .21) shell.push(piece(bevel(.028, kneeY - floorY - .13, .05, .006), CHARCOAL, { x: s * (x1 + .012), y: floorY - .02, z }, 'rough'))
    // painted panelling, a cap and a skirting board, in the open rooms
    const from = s < 0 ? bathroom.z1 : z0 + .11, f = s * (x1 - .215)
    for (let z = from + .055; z < z1 - .12; z += .11) rooms.push(piece(board(.107, .98, .004).rotateX(Math.PI / 2).rotateY(-s * Math.PI / 2), WHITE, { x: f, y: floorY + .55, z }, 'plain', { rough: .55, grain: 'y', relief: .5 }))
    rooms.push(piece(bevel(.045, .035, z1 - .11 - from), WHITE, { x: f, y: floorY + 1.03, z: (from + z1 - .11) / 2 }, 'plain', { rough: .45, relief: .5 }))
    rooms.push(piece(bevel(.022, .13, z1 - .11 - from), WHITE, { x: f, y: floorY, z: (from + z1 - .11) / 2 }, 'plain', { rough: .45, relief: .5 }))
  }
  // skirting along the gables, clear of the doors
  for (const [a, b, z] of [[-4.55, -2.34, z1 - .125], [-.66, 4.55, z1 - .125], [1.24, 4.55, z0 + .125]]) rooms.push(piece(bevel(b - a, .13, .022), WHITE, { x: (a + b) / 2, y: floorY, z }, 'plain', { rough: .45, relief: .5 }))

  // ---------- roof, gables, frame ----------
  slope(shell, rooms, glass, -1, SKYLIGHTS.left)
  slope(shell, rooms, glass, 1, SKYLIGHTS.right)
  for (const s of [-1, 1]) shell.push(piece(bevel(.26, .02, z1 - z0 + .9), ROOF_BROWN, { x: s * .095, y: ridgeY - .06, z: 0, rz: -s * Math.atan(ROOF_SLOPE) }, 'sheet'))
  shell.push(piece(rod([0, ridgeY + .055, z0 - .45], [0, ridgeY + .055, z1 + .45], .045, 12), ROOF_BROWN, {}, 'sheet'))
  gable(shell, rooms, glass, z1, true, frontLeaf, frontPane)
  gable(shell, rooms, glass, z0, false)
  // Douglas fir: the rafters lie against the boards, the collar ties are lapped onto them, a ridge beam above
  const a = Math.atan(ROOF_SLOPE), depth = .17
  for (const z of RAFTERS) {
    // (the tie at the loft's edge sits higher: one walks up under it)
    const tie = z > 3 ? 5.3 : 4.55, reach = (tie === 4.55 ? 2.2 : 1.32)
    for (const s of [-1, 1]) {
      const at = (x, d) => [s * x - s * Math.sin(a) * d, roofUnder(x) - Math.cos(a) * d, z]
      const p = at(4.62, depth / 2), q = at(.04, depth / 2), l = Math.hypot(p[0] - q[0], p[1] - q[1])
      rooms.push(piece(bevel(l, depth, .13, .01).translate(0, -depth / 2, 0), BEAM, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z, rz: -s * a }, 'wood', { rough: .68, relief: 1.6 }))
      for (const k of [-1, 1]) rooms.push(piece(drum(.017, .017, .012, 8).rotateX(Math.PI / 2), 0x2d2f31, { x: s * (reach - .48 + (tie === 4.55 ? 0 : .3) + k * .045), y: tie + .08 - k * .02, z: z + .078 }, 'sheet'))
    }
    for (const k of z > 3 || z < -3 ? [0] : [-1, 1]) rooms.push(piece(bevel(reach * 2, .16, k ? .05 : .11, .01), BEAM, { y: tie, z: z + k * .092 }, 'wood', { rough: .68, relief: 1.6 }))
  }
  rooms.push(piece(bevel(.15, .26, z1 - z0 - .2, .01), BEAM, { y: ridgeY - .78, z: 0 }, 'wood', { rough: .68, relief: 1.6 }))
  // rails between the ties carry the pendant and the hanging plants
  for (const x of [-1.65, 1.65]) rooms.push(piece(bevel(.06, .06, 7, .01), BEAM, { x, y: 4.49, z: -.05 }, 'wood', { rough: .68 }))

  // ---------- the loft ----------
  const loftY = 3.0, l0 = 3.55, l1 = 5.68
  for (let x = -2.9; x < 2.95; x += .145) rooms.push(piece(bevel(.142, .03, l1 - l0, .004), PINE, { x, y: loftY + .13, z: (l0 + l1) / 2 }, 'wood'))
  for (let z = l0 + .05; z < l1; z += .5) rooms.push(piece(bevel(6.4, .13, .07, .008), BEAM, { y: loftY, z }, 'wood', { rough: .68 }))
  rooms.push(piece(bevel(6.4, .17, .05, .008), BEAM, { y: loftY, z: l0 - .01 }, 'wood', { rough: .68, relief: 1.6 }))
  const rail = loftY + .16
  // (the rail stands open where the stair comes up)
  const { stair } = HOME_LAYOUT, g0 = stair.x0 - .05, g1 = stair.x1 + .05
  for (const [a, b, h] of [[-2.5, g0, .84], [g1, 2.5, .84]]) rooms.push(piece(bevel(b - a, .045, .085, .014), PINE, { x: (a + b) / 2, y: rail + h, z: l0 + .04 }, 'wood'), piece(bevel(b - a + .5, .04, .05), PINE, { x: (a + b) / 2 + Math.sign(a) * .25, y: rail + .06, z: l0 + .04 }, 'wood'))
  for (let x = -2.6; x <= 2.61; x += .13) if (x < g0 - .04 || x > g1 + .04) rooms.push(piece(rod([x, rail + .09, l0 + .04], [x, rail + .85, l0 + .04], .012, 8), PINE, {}, 'wood'))
  for (const x of [-2.05, g0, g1, 2.05]) rooms.push(piece(bevel(.075, .92, .075, .012), BEAM, { x, y: rail, z: l0 + .04 }, 'wood'))
  // the stair up to it, steep as a ship's: two stringers, a tread for every step and a rail on each side
  {
    const rise = rail - floorY, run = stair.z1 - stair.z0, lean = Math.atan2(run, rise), len = Math.hypot(rise, run), xm = (stair.x0 + stair.x1) / 2, n = 11
    for (const x of [stair.x0, stair.x1]) {
      rooms.push(piece(bevel(.045, len - .02, .19, .008), BEAM, { x, y: floorY, z: stair.z0 + .03, rx: lean }, 'wood', { rough: .6, relief: 1.4 }))
      // (the handrail runs a hand and a half over the stringer, on three stays, and up to the loft's post)
      const at = (t, up) => [x, floorY + rise * t + up, stair.z0 + run * t]
      rooms.push(piece(rod(at(.1, .72), at(1, .8), .02, 12), PINE, {}, 'wood'))
      for (const t of [.14, .48, .82]) rooms.push(piece(rod(at(t, .04), at(t, .74), .012, 8), 0x2d2f31, {}, 'sheet'))
    }
    for (let i = 1; i < n; i++) rooms.push(piece(bevel(stair.x1 - stair.x0 - .03, .034, .2, .007), PINE, { x: xm, y: floorY + rise * i / n - .034, z: stair.z0 + run * i / n + .02 }, 'wood', { rough: .5, grain: 'x' }))
  }
  // up there: a trunk (the beanbags are interior.js's)
  rooms.push(piece(soft(.8, .36, .42, .03), 0x5b7a72, { x: -2.35, y: rail, z: l0 + 1.1, ry: HALF_TURN }, 'wood'), piece(bevel(.84, .03, .46), 0x8a6a45, { x: -2.35, y: rail + .35, z: l0 + 1.1, ry: HALF_TURN }, 'wood'))
  for (const s of [-.27, .27]) rooms.push(piece(bevel(.44, .37, .04), 0x3d3028, { x: -2.35, y: rail, z: l0 + 1.1 + s }, 'plain'))
  // a string of small lamps looped along the rail
  for (const p of [-2.05, -1.367, -.735, .86, 1.46]) {
    const pts = [0, 1, 2, 3, 4].map(k => [p + k * (p > 0 ? .148 : .171), rail + .8 - Math.sin(k / 4 * Math.PI) * .13, l0 - .012])
    rooms.push(piece(pipe(pts, .003, 10, 4), 0x2f2b26, {}, 'plain'))
    for (const [x, y, z] of pts.slice(0, 4)) glow.push(piece(orb(.0145, 1), 0xffe4a8, { x, y: y - .014, z }))
  }

  // ---------- bathroom and sauna ----------
  const bh = 2.62, bx = bathroom.x1 - .07, cx = (bathroom.x0 + bathroom.x1) / 2
  const partition = (za, zb, y, h) => {
    rooms.push(piece(slab(.1, h, zb - za), WALL, { x: bx, y, z: (za + zb) / 2 }, 'plaster'))
    if (za >= sauna.z1 - .1) rooms.push(piece(slab(.012, h, zb - za), 0xe9ecea, { x: bx - .056, y, z: (za + zb) / 2 }, 'tile'))
  }
  partition(sauna.z0, sauna.z1, floorY, bh)
  partition(sauna.z1, -2.75, floorY, bh)
  // (no two faces in one plane, or they flicker: this wall ends at the inside of the one across it, which ends flush with
  // its outside, and the wall over the door ends inside the frame's top piece, which is a little bigger than the posts)
  partition(-1.75, bathroom.z1 - .11, floorY, bh)
  partition(-2.75, -1.75, floorY + 2.13, bh - 2.13)
  rooms.push(piece(slab(bx + .05 - bathroom.x0, bh, .1), WALL, { x: (bx + .05 + bathroom.x0) / 2, y: floorY, z: bathroom.z1 - .06 }, 'plaster'))
  rooms.push(piece(slab(bathroom.x1 - bathroom.x0 - .12, bh, .012), 0xe9ecea, { x: cx, y: floorY, z: bathroom.z1 - .117 }, 'tile'))
  rooms.push(piece(slab(.012, kneeY, bathroom.z1 - bathroom.z0), 0xe9ecea, { x: -x1 + .216, y: floorY, z: (bathroom.z0 + bathroom.z1) / 2 }, 'tile'))
  rooms.push(piece(bevel(.022, .13, sauna.z1 - sauna.z0 + 1), WHITE, { x: bathroom.x1 - .008, y: floorY, z: -4.2 }, 'plain', { rough: .45, relief: .5 }))
  rooms.push(piece(bevel(3.2, .13, .022), WHITE, { x: cx, y: floorY, z: bathroom.z1 + .002 }, 'plain', { rough: .45, relief: .5 }))
  for (const z of [-2.77, -1.73]) rooms.push(piece(bevel(.17, 2.14, .06, .01), BEAM, { x: bx, y: floorY, z }, 'wood'))
  rooms.push(piece(bevel(.18, .08, 1.12, .01), BEAM, { x: bx, y: floorY + 2.1, z: -2.25 }, 'wood'), piece(bevel(.15, .02, .98), BEAM, { x: bx, y: floorY + .003, z: -2.25 }, 'wood'))
  for (let z = sauna.z0; z < bathroom.z1; z += .138) rooms.push(piece(bevel(bathroom.x1 - bathroom.x0 + .08, .09, .136, .004), z < sauna.z1 ? ASPEN : SPRUCE, { x: cx, y: floorY + bh, z: z + .069 }, 'wood', { rough: .65 }))
  rooms.push(piece(bevel(.05, .12, bathroom.z1 - sauna.z0 + .05), BEAM, { x: bathroom.x1 + .01, y: floorY + bh - .015, z: (sauna.z0 + bathroom.z1) / 2 }, 'wood'))
  rooms.push(piece(bevel(3.3, .12, .05), BEAM, { x: cx, y: floorY + bh - .015, z: bathroom.z1 + .012 }, 'wood'))
  // aspen boards round the sauna, dark cedar at bench height
  for (let i = 0; i * .118 < bh - .02; i++) {
    const y = floorY + .02 + i * .118 + .059, col = i % 5 === 2 ? 0xd6ad78 : ASPEN, m = (sauna.z0 + sauna.z1) / 2, l = sauna.z1 - sauna.z0 - .06
    rooms.push(piece(board(.116, l, .005).rotateZ(Math.PI / 2), col, { x: bx - .075, y, z: m }, 'wood', { rough: .7 }))
    if (y < roofUnder(4.55)) rooms.push(piece(board(.116, l, .005).rotateZ(-Math.PI / 2), col, { x: sauna.x0 + .1, y, z: m }, 'wood', { rough: .7 }))
    rooms.push(piece(board(.116, sauna.x1 - sauna.x0 - .15, .005).rotateY(Math.PI / 2).rotateX(Math.PI / 2), col, { x: cx - .02, y, z: sauna.z0 + .03 }, 'wood', { rough: .7 }))
  }
  // the glass front in its timber frame; its door is a mesh of its own
  for (const x of [-4.55, -2.48, -1.5]) rooms.push(piece(bevel(.07, 2.3, .08, .01), 0xb98654, { x, y: floorY, z: sauna.z1 }, 'wood'))
  rooms.push(piece(bevel(3.2, .08, .09, .01), 0xb98654, { x: cx, y: floorY + 2.15, z: sauna.z1 }, 'wood'), piece(slab(3.2, bh - 2.22, .06), 0xb98654, { x: cx, y: floorY + 2.22, z: sauna.z1 }, 'wood'))
  rooms.push(piece(bevel(2, .05, .07, .008), 0xb98654, { x: -3.52, y: floorY + .01, z: sauna.z1 }, 'wood'))
  bronze.push(piece(slab(2, 2.09, .01), 0xa9764a, { x: -3.52, y: floorY + .06, z: sauna.z1 }))
  saunaPane.push(piece(slab(.01, 2.04, .88), 0xa9764a, { x: -2.45, y: floorY + .06, z: sauna.z1 + .48 }))
  saunaLeaf.push(piece(rod([-2.4, floorY + .85, sauna.z1 + .84], [-2.4, floorY + 1.25, sauna.z1 + .84], .017, 10), 0xc99a62, {}, 'wood'))
  for (const y of [.9, 1.2]) saunaLeaf.push(piece(rod([-2.47, floorY + y, sauna.z1 + .84], [-2.4, floorY + y, sauna.z1 + .84], .008, 6), 0x9aa0a4, {}, 'brushed'))
  for (const y of [.35, 1.8]) saunaLeaf.push(piece(bevel(.03, .07, .06), 0x9aa0a4, { x: -2.455, y: floorY + y, z: sauna.z1 + .055 }, 'brushed'))

  // ---------- outside: lanterns, chimney, downpipes ----------
  for (const s of [-1, 1]) lantern(shell, glow, s * 1.58, 1.95, z0 - .24, -1)
  lantern(shell, glow, 3.72, 2.0, z1 + .24, 1)
  // (top: where its bricks end, a good metre over the roof on the side towards the ridge)
  const top = 5.05
  shell.push(piece(slab(.66, top - 2.65, .66), 0x9d5a45, { x: 3.15, y: 2.62, z: .35 }, 'brick'))
  shell.push(piece(bevel(.76, .07, .76), 0x9d5a45, { x: 3.15, y: top - .25, z: .35 }, 'brick'), piece(bevel(.84, .07, .84, .015), 0x8d8a84, { x: 3.15, y: top - .02, z: .35 }, 'stone'))
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) shell.push(piece(slab(.03, .2, .03), METAL_DARK, { x: 3.15 + x * .22, y: top + .03, z: .35 + z * .22 }, 'sheet'))
  shell.push(piece(bevel(.72, .025, .72), METAL_DARK, { x: 3.15, y: top + .23, z: .35 }, 'sheet'), piece(drum(.12, .12, .1, 16), 0x9a5a3e, { x: 3.15, y: top + .03, z: .35 }, 'stone'))
  // the stove's pipe, bent up into the chimney
  rooms.push(piece(pipe([[3.9, 1.2, .35], [3.9, 1.6, .35], [3.87, 1.86, .35], [3.2, 2.52, .35], [3.15, 2.74, .35], [3.15, 3.4, .35]], .092, 40, 18), 0x2b2d2f, {}, 'sheet', { rough: .55 }))
  for (const y of [1.45, 2.9]) rooms.push(piece(ring(.095, .009, 24), 0x3a3d40, { x: y < 2 ? 3.9 : 3.15, y, z: .35 }, 'sheet'))
  // (the left gutter runs on past the back corner instead, an open spout over the rain barrel, homeplan.js BARREL)
  {
    const x = -(x1 + OVER_X + .075), y = ridgeY - (x1 + OVER_X) * ROOF_SLOPE - .13, from = z0 - OVER_Z + .02, l = from - (BARREL.z + .2), half = r => new THREE.CylinderGeometry(r, r, l, 12, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2)
    shell.push(piece(half(.06), 0x2c2f32, { x, y: y - .012, z: from - l / 2, rx: -.05 }, 'sheet'), piece(half(.056).scale(-1, 1, 1), 0x2c2f32, { x, y: y - .012, z: from - l / 2, rx: -.05 }, 'sheet'))
  }
  for (const [s, z] of [[-1, z1 + .1], [1, z1 + .1], [1, z0 - .2]]) {
    const gx = s * (x1 + OVER_X + .075), gy = ridgeY - (x1 + OVER_X) * ROOF_SLOPE - .19, foot = .12
    shell.push(piece(pipe([[gx, gy, z], [gx, gy - .1, z], [s * (x1 + .13), Math.max(foot, gy - .4), z], [s * (x1 + .13), foot - .05, z], [s * (x1 + .13), foot - .12, z]].map(p => [p[0], Math.max(p[1], .04), p[2]]), .036, 20, 10), 0x2c2f32, {}, 'sheet'))
  }

  // ---------- meshes ----------
  const group = new THREE.Group()
  group.name = 'home-architecture'
  const outer = S.mat({ outside: true }), inner = S.mat()
  const finish = outdoorFinish(outer, true)
  const shellMesh = spread(join(shell), outer, 'home-shell', { cell: 8 }), roomMesh = spread(underRoof(join(rooms)), inner, 'home-rooms', { cell: 5 })
  const glassMat = S.light(S.plain({ color: 0xdaf0fa, roughness: .05, metalness: .1, transparent: true, opacity: .2, side: THREE.DoubleSide }), true)
  const glassMesh = new THREE.Mesh(join(glass), glassMat)
  const beads = rainGlass(glassMesh)
  const bronzeMesh = new THREE.Mesh(underRoof(join(bronze)), S.mat({ relief: false, transparent: true, depthWrite: false, opacity: .3 }))
  const glowMat = S.glow(0xffc872)
  const glowMesh = new THREE.Mesh(join(glow), glowMat)
  shellMesh.name = 'home-shell'; glassMesh.name = 'home-glass'
  group.add(shellMesh, roomMesh, glassMesh, bronzeMesh, glowMesh)

  // ---------- what opens and shuts: the front door, the sauna's glass door, the front window's blinds ----------
  // each turns about its hinge ([x, z], where it stands open as modelled), by `turn` when shut
  const hinged = (name, [hx, hz], turn, leaf, pane, paneMat) => {
    const pivot = new THREE.Group(), solid = new THREE.Mesh(join(leaf), inner), clear = new THREE.Mesh(join(pane), paneMat)
    pivot.name = 'home-door-' + name
    pivot.position.set(hx, 0, hz)
    for (const m of [solid, clear]) { m.position.set(-hx, 0, -hz); pivot.add(m) }
    solid.castShadow = solid.receiveShadow = true
    group.add(pivot)
    return { to: 0, at: 0, set(k) { pivot.rotation.y = turn * k } }
  }
  const moving = {
    front: hinged('front', [-2.17, HOME_LAYOUT.doors.front.z], Math.PI / 2, frontLeaf, frontPane, glassMat),
    sauna: hinged('sauna', [-2.45, sauna.z1], Math.PI / 2, saunaLeaf, saunaPane, bronzeMesh.material),
    blinds: buildBlinds(group, inner),
  }
  // shut (or let down) one of them, or open it; step moves them on, and says whether any is still on its way
  const shut = (name, on, now = false) => { const m = moving[name]; m.to = +on; if (now) { m.at = m.to; m.set(m.at) } }
  function step(dt) {
    let going = false
    for (const k in moving) {
      const m = moving[k]
      if (m.at === m.to) continue
      going = true
      m.at += Math.sign(m.to - m.at) * Math.min(Math.abs(m.to - m.at), dt * 1.7)
      m.set(m.at * m.at * (3 - 2 * m.at))
    }
    return going
  }

  // Sunlight made visible: soft shafts through the skylights, and dust in them
  const beams = buildSunbeams({ ridgeY, slope: ROOF_SLOPE, eave: x1 + OVER_X, floorY, x1, z1 }, SKYLIGHTS.left, SKYLIGHTS.right)
  const beamMat = new THREE.MeshBasicNodeMaterial({
    color: 0xfff0c4, vertexColors: true, transparent: true, opacity: .075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  })
  const edge = uv().x.sub(.5).abs()
  beamMat.opacityNode = materialOpacity.mul(smoothstep(.22, .5, edge).oneMinus()).mul(smoothstep(0, .28, uv().y))
  beamMat.forceSinglePass = true
  const sunbeams = new THREE.Mesh(beams.geometry, beamMat)
  sunbeams.frustumCulled = false
  // (and through the garage's)
  const { garage } = HOME_LAYOUT, gz = (garage.z0 + garage.z1) / 2, { E } = garageSlope(), { window: win } = garage
  const garageBeams = buildSunbeams({ ridgeY: garage.h + garage.rise, slope: garage.rise / E, eave: E, floorY: .07, x1: (garage.x1 - garage.x0) / 2 - .24, z1: garage.z1 - gz }, [{ ...win, z0: win.z0 - gz, z1: win.z1 - gz }], [])
  const garageShafts = new THREE.Mesh(garageBeams.geometry, beamMat)
  garageShafts.position.set((garage.x0 + garage.x1) / 2, 0, gz)
  garageShafts.frustumCulled = false
  group.add(sunbeams, garageShafts)

  // 12. Floating golden sunlight dust motes lazily drifting inside the skylight sunbeams!
  const moteCount = 64
  const motePos = new Float32Array(moteCount * 3)
  const moteBase = new Float32Array(moteCount * 4) // x0, y0, z0, phase
  let ms = 77416
  const mr = () => { ms = (Math.imul(ms, 1664525) + 1013904223) >>> 0; return ms / 4294967296 }
  for (let i = 0; i < moteCount; i++) {
    const mx = -2.4 + mr() * 5.2
    const my = floorY + 0.5 + mr() * 4.2
    const mz = -3.4 + mr() * 6.8
    moteBase[i * 4] = mx; moteBase[i * 4 + 1] = my; moteBase[i * 4 + 2] = mz; moteBase[i * 4 + 3] = mr() * Math.PI * 2
    motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff0c4, size: 0.045, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })
  const motes = new THREE.Points(moteGeo, moteMat)
  group.add(motes)

  function update(clock, climate, reduce) {
    finish(climate)
    const sunStrength = climate.direct * Math.min(1, Math.max(0, (climate.y - .16) * 3))
    beamMat.opacity = .034 * sunStrength
    sunbeams.visible = garageShafts.visible = beamMat.opacity > .002
    if (sunbeams.visible) { beams.project(climate); garageBeams.project(climate) }
    beads.update(climate)

    motes.visible = !reduce && sunStrength > 0.2
    if (!motes.visible) return
    moteMat.opacity = 0.45 * sunStrength
    const attr = moteGeo.attributes.position
    for (let i = 0; i < moteCount; i++) {
      const ph = moteBase[i * 4 + 3]
      attr.setXYZ(
        i,
        moteBase[i * 4] + Math.sin(clock * 0.35 + ph) * 0.22,
        moteBase[i * 4 + 1] + Math.sin(clock * 0.25 + ph * 1.7) * 0.18,
        moteBase[i * 4 + 2] + Math.cos(clock * 0.3 + ph * 1.3) * 0.2,
      )
    }
    attr.needsUpdate = true
  }

  return {
    group, sunbeams, beamMat, glowMat, update, shut, step,
    dispose() { beads.dispose(); moteGeo.dispose(); moteMat.dispose() },
  }
}

// The front window's venetian blinds: slats hung on tapes from a head rail, drawn together under it when they are up
function buildBlinds(group, mat) {
  const { x0, x1, y0, y1 } = HOME_LAYOUT.window, w = x1 - x0 + .06, x = (x0 + x1) / 2, z = HOME_LAYOUT.house.z1 - .165, top = y1 + .02, drop = top - y0, n = 46, parts = [], cream = 0xf0e9da
  for (let i = 0; i < n; i++) parts.push(piece(slab(w, .0035, .052), cream, { y: -.03 - (i + .5) * (drop - .06) / n, rx: .95 }, 'plain', { rough: .5 }))
  for (const s of [-.4, 0, .4]) for (const d of [-.024, .024]) parts.push(piece(slab(.012, drop, .001), 0xd9ceb8, { x: s * w, y: -drop, z: d }, 'weave'))
  parts.push(piece(slab(w, .03, .05), cream, { y: -drop }, 'plain', { rough: .5 }))
  const slats = new THREE.Mesh(join(parts), mat), rail = new THREE.Mesh(piece(bevel(w + .02, .05, .06), cream, { x, y: top, z }, 'plain', { rough: .5 }), mat)
  slats.name = 'home-blinds'
  slats.position.set(x, top, z)
  slats.castShadow = slats.receiveShadow = rail.castShadow = true
  group.add(slats, rail)
  const set = k => { slats.scale.y = .07 + .93 * k }
  set(0)
  return { to: 0, at: 0, set }
}

// Fade a set of translucent slices along the same rays that cast the window shadows.
// room: what they fall in, x and z from its middle: { ridgeY, slope, eave (where the slopes begin), floorY, x1, z1 (its
// walls) }; left, right: the windows in its slopes ({ t0, t1, z0, z1 }: SKYLIGHTS).
// Clip at the opposite roof plane, walls and gables so the shafts never extend into the garden.
function buildSunbeams({ ridgeY, slope, eave, floorY, x1, z1 }, left, right) {
  const origins = [], coords = []
  for (const side of [-1, 1]) for (const h of side < 0 ? left : right) {
    for (let i = 1; i <= 6; i++) {
      const x = side * eave * (1 - h.t0 - (h.t1 - h.t0) * i / 7)
      const y = ridgeY - Math.abs(x) * slope
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        origins.push(x, y, corner === 0 || corner === 3 ? h.z0 + .09 : h.z1 - .09)
        coords.push(+(corner === 1 || corner === 2), +(corner >= 2))
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  const pos = new THREE.Float32BufferAttribute(origins, 3)
  const color = new THREE.Float32BufferAttribute(new Float32Array(origins.length), 3)
  geometry.setAttribute('position', pos)
  geometry.setAttribute('color', color)
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2))
  let lastX, lastZ
  function project({ x, y, z }) {
    if (x === lastX && z === lastZ) return
    lastX = x
    lastZ = z
    for (let i = 0; i < pos.count; i++) {
      const end = coords[i * 2 + 1]
      const a = origins[3 * i], b = origins[3 * i + 1], d = origins[3 * i + 2]
      const incidence = y + Math.sign(a) * slope * x
      const k = end ? Math.min((b - floorY) / y, (z1 + d * Math.sign(z)) / Math.abs(z),
        (x1 + a * Math.sign(x)) / Math.max(.001, Math.abs(x)),
        (ridgeY - b + a * Math.sign(x) * slope) / Math.max(.001, Math.abs(x) * slope - y), 8) : 0
      pos.setXYZ(i, a - x * k, b - y * k, d - z * k)
      const light = end ? 0 : Math.min(1, Math.max(0, incidence - .18))
      color.setXYZ(i, light, light, light)
    }
    pos.needsUpdate = color.needsUpdate = true
  }
  return { geometry, project }
}
