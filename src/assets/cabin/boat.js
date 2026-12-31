// The cabin's wooden boats, clinker-built: every strake a plank of its own, as thick as one, lapped over the one under it; a
// keel that sweeps up into the stem, ribs, thwarts and floor boards cut to the hull where they lie, and a transom of the
// hull's own shape. In metres, the bow to -z, the keel at y = 0.
import * as THREE from 'three/webgpu'
import { bevel, pipe, ring, rod } from '../home/pieces.js'
import { IRON } from './architecture.js'
import { H } from './items.js'

const RAIL = 0x8a5a34, OAK = 0x6a4a30, OAR = 0xd9bd92, FLOOR = 0xa07a4c
// strakes a side, how thick they are, and how far each laps the one below (metres)
const STRAKES = 6, T = .024, LAP = .04
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// the hull's side at u -1..1 along it (the bow first) and v 0..1 up it: [x, y, z]
export function hullAt(l, w, h, u, v) {
  const a = Math.abs(u) ** 2.4, full = Math.max(0, 1 - Math.max(0, -u) ** 2.4 - Math.max(0, u) ** 3 * .42) ** .8
  // (the stem leans out over the water, and the stern a little)
  const back = u < 0 ? .1 * (1 - v) ** 1.6 * a : .035 * (1 - v) * a
  return [w / 2 * full * Math.sin(Math.min(1, v * 1.12 + .02) * H), h * v + a * h * .42 * (.3 + v * .7), u * l / 2 * (1 - back)]
}
// how wide the boat is inside, from its middle, at height y and u along it; 0 under its bottom
export function insideAt(l, w, h, u, y) {
  const a = Math.abs(u) ** 2.4 * .42, v = (y / h - a * .3) / (1 + a * .7)
  return v <= 0 ? 0 : Math.max(0, hullAt(l, w, h, u, Math.min(1, v))[0])
}
// and over all of a board there, from z0 to z1 and y0 to y1
function room(l, w, h, z0, z1, y0) { let x = Infinity; for (let i = 0; i <= 4; i++) x = Math.min(x, insideAt(l, w, h, (z0 + (z1 - z0) * i / 4) / l * 2, y0)); return x }

// a surface through rows of points, smooth along them and across; flip: seen from the other side
function skin(rows, flip = false) {
  const n = rows[0].length, pos = rows.flat(2), idx = []
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(...flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
// a flat piece of the outline pts [x, y], t thick, centred on z
function plate(pts, t) { return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2) }
// a timber w wide (along x) and d deep that follows a line [y, z] in the boat's middle, on its outer side
function timber(line, w, d) {
  const n = line.length, off = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], y = b[0] - a[0], z = b[1] - a[1], q = Math.hypot(y, z); return [z / q, -y / q] })
  const at = (x, k) => line.map(([y, z], i) => { const dd = typeof d === 'function' ? d(i / (n - 1)) : d; return [x, y + off[i][0] * dd * k, z + off[i][1] * dd * k] }), X = w / 2
  const end = i => { const c = [at(-X, 0)[i], at(X, 0)[i], at(X, 1)[i], at(-X, 1)[i]]; return [[c[0], c[1]], [c[3], c[2]]] }
  return [skin([at(-X, 0), at(X, 0)], true), skin([at(-X, 1), at(X, 1)]), skin([at(X, 0), at(X, 1)], true), skin([at(-X, 0), at(-X, 1)]), skin(end(0)), skin(end(n - 1), true)]
}

export function buildBoat(B, l, w, h, color, inside = 0xb98a56, { low = false } = {}) {
  const N = low ? 14 : 26, hull = (u, v) => hullAt(l, w, h, u, v), us = Array.from({ length: N + 1 }, (_, i) => -Math.cos(i / N * Math.PI) * .35 + (i / N * 2 - 1) * .65)
  const shade = new THREE.Color(color).multiplyScalar(.55)
  // the point of the side at (u, v), out from it by d
  const out = (s, u, v, d) => {
    const [x, y, z] = hull(u, v), [x1, y1] = hull(u, Math.min(1, v + .02)), [x0, y0] = hull(u, Math.max(0, v - .02)), q = Math.hypot(x1 - x0, y1 - y0) || 1
    return [s * (x + (y1 - y0) / q * d), y - (x1 - x0) / q * d, z]
  }
  for (const s of [-1, 1]) for (let j = 0; j < STRAKES; j++) {
    const lo = j / STRAKES, hi = (j + 1) / STRAKES
    // (at the stem the laps are planed away, as they are on a real one)
    const row = (v, d) => us.map(u => out(s, u, v, d(smooth(-1, -.72, u)))), low0 = Math.max(0, lo - (j ? LAP / h : 0)), lap = j ? 1 : 0
    const inTop = row(hi, () => 0), outTop = row(hi, () => T), inLow = row(low0, k => T * lap * k + .0005), outLow = row(low0, k => T * (1 + lap * k)), mid = (low0 + hi) / 2, inMid = row(mid, k => T * lap * k * .5), outMid = row(mid, k => T * (1 + lap * k * .5))
    const grain = { grain: 'z', rough: .5 }
    B.add(skin([outLow, outMid, outTop], s > 0), color, {}, 'wood', grain); B.add(skin([inLow, inMid, inTop], s < 0), inside, {}, 'wood', { grain: 'z', rough: .6 })
    // (the shadow a lap throws on the strake under it: a narrow dark band there, as it is thin for the sun's own shadows)
    if (j) { const at = lo - LAP / h, o = k => T * (1 + k * .5) + .0012; B.add(skin([row(at - .03 / h, o), row(at + .01 / h, o)], s > 0), shade, {}, 'wood', { grain: 'z', rough: .8 }) }
    // (the edge that shows under each lap, and the top one's)
    B.add(skin([inLow, outLow], s > 0), shade, {}, 'wood', grain); if (j === STRAKES - 1) B.add(skin([inTop, outTop], s < 0), color, {}, 'wood', grain)
  }
  // the keel, deeper aft, on up the stem to over the rail
  const keel = []; for (let i = 0; i <= N; i++) { const [, y, z] = hull(1 - i / N * 2, 0); keel.push([y - T * .4, z]) }
  for (let i = 1; i <= 8; i++) { const [, y, z] = hull(-1, i / 8); keel.push([y, z]) }
  { const [y, z] = keel.at(-1); keel.push([y + .07, z - .012]) }
  // (and the keelson over it, inside)
  for (const g of timber(keel.slice(0, N + 5).map(([y, z]) => [y + .022, z + .004]), .1, .016)) B.add(g, inside, {}, 'wood')
  for (const g of timber(keel, .05, k => .06 + .05 * smooth(.35, 0, k))) B.add(g, OAK, {}, 'wood')
  // the transom: the hull's own outline at the stern, its top a little arched, let in between the strakes' ends
  {
    const side = Array.from({ length: 13 }, (_, i) => out(1, 1, i / 12, T * (2 - i / 12))), top = side.at(-1), [, , z1] = top, lean = (z1 - side[0][2]) / (top[1] - side[0][1])
    const arch = Array.from({ length: 9 }, (_, i) => { const k = 1 - (i + 1) / 10 * 2; return [top[0] * k, top[1] + .045 * (1 - k * k)] })
    const outline = [...side.map(p => [p[0], p[1]]), ...arch, ...side.map(p => [-p[0], p[1]]).reverse()], g = plate(outline, .034)
    // (it leans as the stern does)
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + z1 - .012 + (P.getY(i) - top[1]) * lean)
    g.computeVertexNormals(); B.add(g, color, {}, 'wood', { grain: 'x', rough: .5 })
    B.add(pipe([[top[0], top[1], z1 - .012], ...arch.map(p => [p[0], p[1], z1 - .012]), [-top[0], top[1], z1 - .012]], .019, 20, 7), RAIL, {}, 'wood')
  }
  // the rail along the top of either side, meeting at the stem
  for (const s of [-1, 1]) B.add(pipe(us.filter((_, i) => i % 2 === 0).map(u => { const [x, y, z] = out(s, u, 1, T * .7); return [x, y + .006, z] }), .023, low ? 20 : 36, 7), RAIL, {}, 'wood')
  // the ribs, bent against the planks from rail to rail
  for (let k = 0; k < (low ? 5 : 9); k++) {
    const u = -.74 + k * (low ? .38 : .19), half = Array.from({ length: 8 }, (_, i) => hull(u, .02 + i / 7 * .94)), line = [...half.map(p => [-p[0], p[1]]).reverse(), ...half.map(p => [p[0], p[1]])], z = half[7][2]
    const off = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / q, (b[0] - a[0]) / q] })
    const at = (d, e) => line.map((p, i) => [p[0] + off[i][0] * d, p[1] + off[i][1] * d, z + e]), W = .014, D = .016
    for (const g of [skin([at(D, -W), at(D, W)], true), skin([at(0, -W), at(D, -W)], true), skin([at(0, W), at(D, W)])]) B.add(g, inside, {}, 'wood')
  }
  // the floor boards, each as long as the bottom is wide enough for it
  const fy = h * .2, B2 = .058
  for (const x of [-.19, -.063, .063, .19]) {
    const fits = [...Array(61)].map((_, i) => -1 + i / 30).filter(u => insideAt(l, w, h, u, fy) > Math.abs(x) + B2 + .008)
    if (fits.length > 6) { const a = fits[0] * l / 2, b = Math.min(fits.at(-1), .93) * l / 2; B.add(bevel(B2 * 2, .015, b - a, .003), FLOOR, { x, y: fy, z: (a + b) / 2 }, 'wood', { grain: 'z' }) }
  }
  // what one sits on: from planking to planking, on a rail along either side; a low deck in the bow
  const ty = h * .66
  for (const z of [-l * .2, l * .08, l * .34]) B.add(bevel(room(l, w, h, z - .12, z + .12, ty) * 2 - .006, .03, .24, .006), inside, { y: ty, z }, 'wood', { grain: 'x' })
  for (const s of [-1, 1]) B.add(pipe(Array.from({ length: 9 }, (_, i) => { const u = -.55 + i / 8 * 1.38, y = ty - .018; return [s * (insideAt(l, w, h, u, y) - .012), y, u * l / 2] }), .013, 16, 6), inside, {}, 'wood')
  {
    const y = h * .8, edge = Array.from({ length: 8 }, (_, i) => { const u = -.94 + i * .04; return [insideAt(l, w, h, u, y) - .004, hull(u, .7)[2]] }).filter(p => p[0] > .01), g = plate([...edge, ...edge.map(p => [-p[0], p[1]]).reverse()], .022).rotateX(H)
    B.add(g, inside, { y }, 'wood', { grain: 'z' })
  }
  // the oars laid along the thwarts, and the rowlocks in their blocks on the rail
  for (const s of [-1, 1]) {
    B.add(rod([s * w * .16, h * .76, -l * .3], [s * w * .2, h * .8, l * .34], .02, 8), OAR, {}, 'wood'); B.add(bevel(.13, .02, .55, .006), OAR, { x: s * w * .15, y: h * .745, z: -l * .36 }, 'wood', { grain: 'z' })
    const [x, y, z] = out(s, .04, 1, T * .5); B.add(bevel(.045, .03, .2, .006), RAIL, { x: x - s * .012, y: y + .012, z }, 'wood', { grain: 'z' }); B.add(ring(.027, .006, 12, 6).rotateY(H), IRON, { x: x - s * .012, y: y + .072, z }, 'brushed')
  }
}
