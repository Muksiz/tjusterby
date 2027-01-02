// The models of the industry's yards (src/world/industry.js YARDS): the plastics plant, the stone and sand yards, the
// asphalt recycling yard, Tolkis harbour, Dansholmen and the heaps in Långmalm's quarry. Each is made in its yard's own
// frame, its paving PAVED over the ground, merged to a mesh or two and set on the map as a sight (sights.js MODELS).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, gable, mesh, signMesh, MAT } from '../../world/kit.js'
import { rng } from '../../world/geo.js'
import { YARDS, yardBox, yardAt, PAVED } from '../../world/industry.js'
import { CITY, LOTS } from '../../world/citydraft.js'
import { MODELS } from './sights.js'
import { BAY } from './citymodels.js'
import { crane as harbourCrane } from '../lovisa/harbourCrane.js'
import { ROCKS, stenkrossTo } from '../machines/stenkross.js'
import { moored } from '../nature/motorboat.js'
import { ship } from '../lovisa/ship.js'
import { frameParts, columnParts, pipeParts, rackParts, railing, flareStack } from './refinery.js'
import { heapGeo } from '../nature/heap.js'
import { digPose, excavatorStatic } from '../vehicles/excavator.js'

const ASPHALT = 0x6d6e70, CONCRETE = 0xaeaca4, GRAVEL = 0x9b968a, DARKGRAVEL = 0x77746e, GRASS = 0x7a9f55, LINE = 0xe8e6de, DARK = 0x2f3336, STEEL = 0x7d8488
const TEAL = 0x1f7f86, PLATE = 0xc6cdd0, PLATE2 = 0xdfe3e2, BLUE = 0x8fa6b2
const DIGGER = .8, TRACKS = 2.6 // (how far out its tracks reach)

// ---------- parts ----------
// what of a merged mesh's parts (geos, over the yard's ground) is in a walker's or a car's way: a box round each that stands
// at least 1.2 high from near the ground, turned as it lies (firstperson.js meshFootprints, which would take the whole mesh,
// the whole yard, for one)
function inTheWay(geos) {
  const out = []
  for (const g of geos) {
    g.computeBoundingBox()
    const b = g.boundingBox, P = g.attributes.position
    if (b.max.y - b.min.y < 1.2 || b.min.y > 2.2 || b.max.y < .35) continue
    let best = null
    for (let k = 0; k < 18; k++) {
      const a = k * Math.PI / 36, c = Math.cos(a), s = Math.sin(a)
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), u = x * c - z * s, v = x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v) }
      const w = u1 - u0, d = v1 - v0, u = (u0 + u1) / 2, v = (v0 + v1) / 2
      if (!best || w * d < best.w * best.d - 1e-3) best = { x: u * c + v * s, z: v * c - u * s, w, d, a }
    }
    if (Math.max(best.w, best.d) >= .5) out.push(best)
  }
  return out
}
// a yard's own list of parts: solid (smooth), rough (flat-shaded stone), glass, lamp, and what stands apart (signs, machines)
function yardKit(id) {
  const y = YARDS.find(o => o.id === id), { x0, x1, z0, z1 } = yardBox(y), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  const solid = [], rough = [], glass = [], lamp = [], lot = [], own = new THREE.Group()
  const add = (geo, color, at) => solid.push(part(geo, color, at))
  const b = (color, x, y, z, w, h, d, at) => add(box(w, h, d), color, { x, y, z, ...at })
  // a flat patch of the ground, poly, its top at y
  const patch = (poly, color, y = PAVED, deep = 0, to = lot) => {
    const s = new THREE.Shape(poly.map(([u, v]) => new THREE.Vector2(u, -v)))
    to.push(part((deep ? new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false }).translate(0, 0, -deep) : new THREE.ShapeGeometry(s)).rotateX(-Math.PI / 2), color, { y }))
  }
  const rect = (x, z, w, d, color, y = PAVED + .03) => patch([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], color, y)
  const done = () => {
    const g = new THREE.Group(), inn = new THREE.Group()
    inn.position.set(-cx, 0, -cz)
    if (lot.length) inn.add(mesh(merge(lot), MAT.lot, { shadow: false }))
    const put = (geos, mat, o, ways = []) => { const m = mesh(merge(geos), mat, o); m.userData.solids = ways; inn.add(m) }
    if (solid.length) put(solid, undefined, undefined, inTheWay(solid))
    if (rough.length) put(rough, MAT.vcFlat, undefined, inTheWay(rough))
    if (glass.length) put(glass, MAT.glass, { shadow: false })
    if (lamp.length) put(lamp, MAT.lamp, { shadow: false })
    inn.add(own); g.add(inn)
    if (cars.length) g.userData.cars = cars.map(c => ({ ...c, x: c.x - cx, z: c.z - cz }))
    if (solids.length) g.userData.solids = solids.map(s => ({ ...s, x: s.x - cx, z: s.z - cz }))
    return g
  }
  // a car parked in the yard (citymodels.js: userData.cars) and first-person solid boxes (firstperson.js: userData.solids)
  const cars = [], car = (x, z, ry, color) => cars.push({ x, y: PAVED + .03, z, ry, color })
  const solids = [], solidBox = (x, z, w, d, a = 0) => solids.push({ x, z, w, d, a })
  const stones = [] // the loose ones (lumps): { x, z, r, stone: its part in rough }
  return { y, cx, cz, stones, solid, rough, glass, lamp, lot, own, add, b, patch, rect, car, solidBox, done }
}
// a hall w (x) by d (z), h high, round (x, z): plate walls in panels, a flat roof with its edge and vents, roller doors on
// the sides named in doors (n s w e), a strip of windows on the ones in windows, a coloured band under the roof
function hall(K, x, z, w, d, h, { wall = PLATE, band = TEAL, doors = 's', windows = '', roof = 0x7a8286, pitched = false, vents = true } = {}) {
  const { b, add, glass } = K, Y = PAVED
  b(0x8b8880, x, Y - .1, z, w + .15, .5, d + .15); b(wall, x, Y, z, w, h, d)
  if (band) b(band, x, Y + h - .75, z, w + .08, .5, d + .08)
  if (pitched) add(gable(w + .4, d + .4, Math.min(1.6, d * .18)), roof, { x, y: Y + h, z })
  else { b(roof, x, Y + h, z, w + .2, .14, d + .2); b(0x5d666c, x, Y + h - .12, z, w + .3, .2, d + .3) }
  if (vents && !pitched) for (let i = 0, n = Math.max(1, Math.round(Math.max(w, d) / 4)); i < n; i++) { const t = ((i + .5) / n - .5) * Math.max(w, d) * .85; b(0xaab0b2, x + (w > d ? t : w * .2 * (i % 2 ? 1 : -1)), Y + h + .1, z + (w > d ? d * .2 * (i % 2 ? 1 : -1) : t), 1, .6, 1) }
  const side = { s: [0, 1, w], n: [0, -1, w], e: [1, 0, d], w: [-1, 0, d] }
  const on = (s, u, y, lift, W, H, color, list) => { const [sx, sz] = side[s], px = x + (sx ? sx * (w / 2 + lift) : u), pz = z + (sz ? sz * (d / 2 + lift) : u), g = box(sx ? .1 : W, H, sx ? W : .1); if (list) list.push(part(g, 0xffffff, { x: px, y: Y + y, z: pz })); else add(g, color, { x: px, y: Y + y, z: pz }) }
  for (const s in side) { const L = side[s][2]; for (let u = -L / 2 + 1; u < L / 2; u += 2) on(s, u, .1, 0, .08, h - .2, 0xffffff & (wall - 0x101010)) }
  for (const s of doors) { const L = side[s][2], n = Math.max(1, Math.floor(L / 3.6)); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * Math.min(3.6, L / n); on(s, u, 0, .05, 2.3, 2.7, 0x565d61); on(s, u, .05, .09, 2, 2.5, 0xe4e2da) } }
  for (const s of windows) { const L = side[s][2]; for (let y = 1; y < h - 1; y += 2) { on(s, 0, y - .1, .03, L - .8, 1.2, DARK); on(s, 0, y, .07, L - 1, 1, 0, glass) } }
}
// a heap of loose stuff (nature/heap.js)
function heap(K, x, z, r, h, color, { y = 0, turn = 0, ...shape } = {}) { K.rough.push(part(heapGeo(r, h, shape), color, { x, y, z, ry: turn })) }
// stones or slabs lying on a heap and round its foot
function lumps(K, x, z, r, h, colors, { y = 0, n = 26, size = .7, slab = false, seed = 3, out = 1.12, long = 1, turn = 0 } = {}) {
  const R = rng(seed * 131 + 7), c = Math.cos(turn), s = Math.sin(turn)
  for (let i = 0; i < n; i++) {
    const a = R.range(0, Math.PI * 2), t = Math.sqrt(R.range(.03, out * out)), q = r * t, k = size * R.range(.55, 1.35), u = Math.cos(a) * q * long, v = Math.sin(a) * q
    const g = slab ? box(k * 1.7, k * .42, k * 1.2) : new THREE.DodecahedronGeometry(k * .62, 0)
    const at = { x: x + u * c + v * s, z: z - u * s + v * c, r: k * .85 }, color = R.pick(colors), stone = part(g, color, { x: at.x, y: y + Math.max(0, h * Math.max(0, 1 - t) ** 1.12) + (slab ? -.05 : .1), z: at.z, rx: R.range(-.6, .6), ry: R.range(0, 6), rz: R.range(-.6, .6), sy: slab ? 1 : R.range(.7, 1) })
    K.rough.push(stone); K.stones.push({ ...at, stone })
  }
}
// a crusher at (x, z), turned a, its belt out over a heap `reach` from its front
const CRUSHER = .8
function crusher(K, x, z, a, { y = 0, color, stones, reach = 7.5 } = {}) {
  const L = 2.4 + reach, hx = x + L * Math.cos(a), hz = z - L * Math.sin(a), o = stenkrossTo(hx, hz, a, CRUSHER, color, stones)
  o.position.y = y; K.own.add(o)
  // (what it has crushed since the heap was last fetched)
  K.add(cone(2.3, 1.7, 9), color ? 0x46474a : 0xa3a19a, { x: hx, y: y - .05, z: hz, ry: a })
}
// a digger, still, with its bucket in the heap [its x, z, r, h, as heap() has them], standing `off` from the heap's foot on the side
// that lies at angle a from its middle
function digger(K, [hx, hz, r, h], a, y = PAVED, off = 3.2) {
  const D = r + off, x = hx + Math.cos(a) * D, z = hz - Math.sin(a) * D, e = excavatorStatic(...digPose({ D: D + .17 * DIGGER, r, h }, DIGGER).pose)
  a += Math.PI; e.position.set(x, y, z); e.rotation.y = a; e.scale.setScalar(DIGGER); K.own.add(e)
  // (no stone under its tracks or in them)
  for (const q of K.stones) if (Math.hypot(q.x - x, q.z - z) < TRACKS + q.r) { const k = K.rough.indexOf(q.stone); if (k >= 0) K.rough.splice(k, 1) }
}
// a site hut with a window and a door
function hut(K, x, z, a, color, y = PAVED) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c, ry: a })
  K.add(box(6, 2.5, 2.6), color, { ...at(0, 0), y: y + .25 }); K.add(box(6.3, .16, 2.9), 0x5d666c, { ...at(0, 0), y: y + 2.75 }); K.add(box(5.6, .3, 2.2), DARK, { ...at(0, 0), y })
  K.add(box(.95, 1.95, .1), DARK, { ...at(1.8, 1.31), y: y + .3 }); for (const u of [-1.9, .1]) { K.add(box(1.4, 1.1, .08), 0xf1efe8, { ...at(u, 1.31), y: y + 1.2 }); K.glass.push(part(box(1.15, .85, .1), 0xffffff, { ...at(u, 1.33), y: y + 1.32 })) }
}
function sign(K, text, x, z, a, w, bg, y = PAVED) {
  const s = signMesh(text, w, w / 6, { w: 768, h: 128, bg, fg: '#fff', font: '800 76px Rubik, sans-serif', double: true })
  s.position.set(x, y + 2.1, z); s.rotation.y = a; K.own.add(s)
  for (const u of [-w * .4, w * .4]) K.b(0x5b666c, x + u * Math.cos(a) - .12 * Math.sin(a), y - .5, z - u * Math.sin(a) - .12 * Math.cos(a), .16, 2.6 + w / 12, .1, { ry: a })
}
// a wire fence along the yard's edge, open at its way in: posts and three wires
// (skip: the edges, by number, that have none)
function fence(K, poly, open, r, skip = []) {
  for (let i = 0; i < poly.length; i++) {
    if (skip.includes(i)) continue
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3.4)), ry = -Math.atan2(b[1] - a[1], b[0] - a[0])
    for (let k = 0; k < n; k++) {
      const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], m = [a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n]
      if (Math.hypot(p[0] - open[0], p[1] - open[1]) > r) K.b(0x8a9094, p[0], -.6, p[1], .12, 2.5, .12)
      if (Math.hypot(m[0] - open[0], m[1] - open[1]) > r) for (const y of [.6, 1.2, 1.8]) K.b(0x9aa0a4, m[0], y, m[1], L / n, .05, .05, { ry })
    }
  }
}

// ---------- the plastics plant ----------
// a silo for the plastic's granules: on a skirt of legs, a cone below, a domed top
function silo(K, x, z, r, h, color) {
  for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) K.b(STEEL, x + u * r * .68, PAVED, z + v * r * .68, .22, 3, .22)
  K.add(new THREE.ConeGeometry(r, 2.1, 16).rotateX(Math.PI).translate(0, 1.05, 0), 0xb4babc, { x, y: PAVED + .9, z }); K.add(cyl(r, r, h, 16), color, { x, y: PAVED + 3, z })
  for (const y of [4.6, 8, 11.4]) if (y < h + 2) K.add(cyl(r * 1.015, r * 1.015, .14, 16), 0xc3c9cb, { x, y: PAVED + y, z })
  K.add(cone(r * 1.02, .6, 16), 0xd6dbdc, { x, y: PAVED + 3 + h, z })
}
function norrsken() {
  const K = yardKit('norrsken'), { b, add, rect, patch, solid } = K, Y = PAVED, P = K.y.poly
  patch(P, ASPHALT, Y, 4)
  // (grass along the edges, and pale concrete under the works)
  for (const g of [
    [[-31.4, -36.2], [13.6, -39], [11.4, -33.4], [2, -31.4], [-29.6, -31.4]],
    [[51.4, -60], [55, -50], [56.9, -22], [53, -22], [51.6, -41], [50, -60]],
    [[-55.8, 55.8], [-55.8, 38], [-46, 36.6], [-46, 55.8]],
    [[-34, 55.6], [8, 48.8], [39, 42.9], [36.6, 38.6], [6.4, 43.6], [-34, 48.4]],
  ]) patch(g, GRASS, Y + .04)
  rect(22, 5, 33, 40, CONCRETE); rect(-7.2, 13.4, 8.6, 33, CONCRETE); rect(49, 14, 17, 32, CONCRETE)
  // the halls, where the real ones stand
  const H = (x, z, w, d, h, o) => hall(K, x, z, w, d, h, o)
  H(-36.6, -7.6, 3.2, 14.8, 4.4, { doors: 'e', band: null }); H(-29.8, -21.4, 10.6, 3.2, 4, { wall: BLUE, doors: 'n', band: null }); H(-21.4, -27.6, 9, 3.2, 3.8, { wall: BLUE, doors: 's', band: null })
  H(-28.6, -12.8, 7.4, 7.6, 6.2, { doors: 'w' }); H(-28.6, -3.6, 7, 8.8, 5.4, { wall: PLATE2, doors: 'w' }); H(-19, -10, 8.2, 16.6, 7.2, { doors: 'n' }); H(-10.4, -16, 4.2, 8, 5, { wall: BLUE, doors: 'n', band: null })
  H(.8, -13.4, 5.2, 12.8, 9, { wall: PLATE2, doors: 'n' }); H(7.8, -33.4, 9.6, 6.6, 5.6, { doors: 's' }); H(33.2, -17.4, 7.8, 9.6, 5.8, { wall: BLUE, doors: 'w' })
  H(-31.4, 6, 10.4, 6.4, 5, { doors: 's' }); H(-18, 8.6, 10, 4, 4.6, { wall: PLATE2, doors: 's', band: null }); H(-32.2, 21.4, 5.2, 7.6, 4.8, { doors: 'e' }); H(-20, 19.4, 5, 2.4, 3.4, { wall: BLUE, band: null, doors: 's', vents: false })
  H(1.2, 13.6, 6, 34.6, 6.6, { doors: 'e' }); H(46.6, -28, 8, 11, 4.6, { doors: '', windows: 'ew', wall: PLATE2 }); H(-50, 41, 9.8, 6, 5.6, { doors: 'e' }); H(-50, 50.6, 9.8, 6, 5.6, { doors: 'e', wall: BLUE })
  // the offices and the laboratory by the way in
  H(29, -48.6, 12, 4.2, 6.6, { wall: 0xe9e6dc, doors: '', windows: 'ns' }); H(25, -40.5, 11, 4, 4.4, { wall: 0xe9e6dc, doors: '', windows: 'ns', band: null }); H(33.4, -44.4, 3.2, 6, 6.6, { wall: TEAL, doors: '', windows: 'e', band: null, vents: false })
  // the granule silos in two rows by the long store, their gallery and lift tower on top
  for (let i = 0; i < 9; i++) for (const [k, x] of [-9.2, -5.6].entries()) silo(K, x, -.4 + i * 3.5, 1.55, 11.5, (i + k) % 4 === 3 ? 0xd3dade : 0xf0f1ee)
  b(STEEL, -7.4, Y + 15.1, 13.6, 1.5, .16, 31.5); for (const x of [-8.1, -6.7]) { b(0x6f787c, x, Y + 16.1, 13.6, .07, .07, 31.5); for (let z = -2; z < 30; z += 2.6) b(0x6f787c, x, Y + 15.2, z, .07, .95, .07) }
  b(PLATE, -7.4, Y, 31.2, 2.6, 17.6, 2.6); b(TEAL, -7.4, Y + 16, 31.2, 2.66, 1, 2.66); b(PLATE2, -3.6, Y + 13.4, 29.4, 7, 1, 1, { rz: -.5 })
  // the loop reactors: tall pipes up and down in a frame, water-jacketed
  const frame = (x, z, w, d, levels, decks) => { for (const g of frameParts(w, d, levels, { color: TEAL, decks })) solid.push(g.translate(x, Y, z)) }
  frame(14, -5.4, 9, 7, [6, 12, 18, 24], [6, 18])
  for (const z of [-7.2, -3.6]) for (let i = 0; i < 4; i++) { const x = 10.8 + i * 2.15; add(cyl(.55, .55, 22, 12), PLATE2, { x, y: Y + 1.4, z }); if (i % 2 === 0) for (const y of [23.4, 1.4]) add(new THREE.TorusGeometry(1.075, .55, 8, 10, Math.PI).rotateZ(y > 9 ? 0 : Math.PI), PLATE2, { x: x + 1.075, y: Y + y, z }); else if (i < 3) add(cyl(.3, .3, 2.2, 8), 0x9aa3a8, { x: x + 2.1, y: Y + 9, z, rz: Math.PI / 2 }) }
  frame(27, -6, 9, 8, [5, 10, 15, 20], [5, 10, 15]); add(cyl(2.1, 2.1, 9.5, 18), PLATE2, { x: 26, y: Y + 10.2, z: -6 }); add(ball(2.1, 2), PLATE2, { x: 26, y: Y + 19.7, z: -6, sy: .5 }); add(cyl(1.1, 1.1, 7, 12), 0xc4cacc, { x: 30, y: Y + 5.2, z: -7.6 })
  // the columns, the drums and the coolers south of the rack
  for (const [x, z, h, r] of [[9, 11, 25, 1.25], [13.4, 11, 20, 1.05], [17.4, 11, 15, .95], [36, 15, 17, 1]]) for (const g of columnParts(x, z, h, r)) solid.push(g.translate(0, Y, 0))
  frame(27, 12, 12, 7, [5, 10], [5, 10]); for (const x of [23.6, 27.6, 31]) add(cyl(1.15, 1.15, 5.6, 12), x > 30 ? 0xc4cacc : PLATE2, { x, y: Y + 6.4, z: 14.8, rx: -Math.PI / 2 }); b(0x9aa0a3, 27, Y + 10.2, 12, 12.4, .8, 7.4); for (let i = 0; i < 4; i++) for (const z of [10.2, 13.8]) add(cyl(1.25, 1.25, .12, 14), 0x41474a, { x: 22.6 + i * 2.95, y: Y + 11, z })
  for (let i = 0; i < 5; i++) { add(cyl(.9, .9, 5, 12), PLATE2, { x: 9.6 + i * 3, y: Y + 1.5, z: 20.4, rx: -Math.PI / 2 }); for (const v of [18.8, 16.6]) b(0x8d9294, 9.6 + i * 3, Y, v, .9, .9, .5) }
  // the pipe rack through it all, and the pipes off it into the columns
  for (const g of rackParts([[7, 2], [40.6, 2], [40.6, 26]], { drop: true })) solid.push(g.translate(0, Y, 0))
  for (const g of rackParts([[-24, 14.6], [-12.4, 14.6]], { drop: true })) solid.push(g.translate(0, Y, 0))
  for (const [x, y, z] of [[9, 12, 11], [13.4, 9.5, 11], [17.4, 8, 11], [14, 8.4, -2], [27, 9, -2.2]]) solid.push(...pipeParts([[x, Y + 6.4, 2], [x, Y + y, 2], [x, Y + y, z]], .28, 0xa6b99e))
  // the gas in its two spheres and the tanks in their bunds
  for (const [x, z] of [[47, 4], [55, 4]]) { add(ball(3, 3), PLATE2, { x, y: Y + 4.4, z }); add(cyl(3.03, 3.03, .16, 24), TEAL, { x, y: Y + 4.3, z }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; b(STEEL, x + Math.cos(a) * 2.7, Y, z + Math.sin(a) * 2.7, .26, 4.2, .26) } }
  for (const [x, z, r, h] of [[45.6, 14.4, 2.9, 5.6], [53, 14.4, 2.9, 5.6], [45.6, 22.6, 2.9, 4.8], [53, 22.6, 2.4, 6.6]]) { add(cyl(r, r, h, 24), 0xeeeeea, { x, y: Y, z }); add(cone(r * 1.01, r * .22, 24), 0xd9dddd, { x, y: Y + h, z }); for (const g of railing(r * .97, STEEL, { n: 8, h: .8 })) solid.push(g.translate(x, Y + h, z)) }
  for (const [x, z, w, d] of [[49.4, 10.4, 16, .3], [49.4, 18.5, 16, .3], [49.4, 26.8, 16, .3], [41.6, 18.6, .3, 16.6], [57.2, 18.6, .3, 16.6]]) b(0x9d998f, x, Y, z, w, .9, d)
  // a cooling tower in three cells
  for (let i = 0; i < 3; i++) { b(0x9fb0b4, 13 + i * 5, Y, 31, 4.7, 4.4, 5); b(DARK, 13 + i * 5, Y + .5, 33.52, 4, 1.4, .1); add(cyl(1.7, 1.9, 1.3, 16), 0xc6cdd0, { x: 13 + i * 5, y: Y + 4.4, z: 31 }); add(cyl(1.5, 1.5, .1, 16), DARK, { x: 13 + i * 5, y: Y + 5.62, z: 31 }) }
  const fl = flareStack(); fl.position.set(33, Y, 36.6); K.own.add(fl)
  // big bags of granules on the yard by the store
  const R = rng(41)
  for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) if (R() > .16) b(R.pick([0xf4f4f2, 0xf4f4f2, 0xcfe0ee, 0xe9efe9]), -21 + i * 1.75, Y, 26 + k * 1.75, 1.4, R() < .45 ? 2.5 : 1.25, 1.4)
  // the staff's cars by the way in, the sign, the fence
  for (let i = 0; i <= 8; i++) { const z = -59.6 + i * 2.2; b(LINE, 47.4, Y + .02, z, BAY, .03, .1); if (i < 8 && R() < .72) K.car(47.4, z + 1.1, R() < .5 ? Math.PI : 0, R.pick([0xe9e9e6, 0x22262b, 0x9aa3aa, 0xa8322a, 0x3f5c7a, 0x2f5d46])) }
  sign(K, 'NORRSKEN', 29.4, -59.4, Math.PI, 8.4, '#1f7f86')
  b(PLATE2, 34.4, Y, -55, 2.2, 2.4, 2.6); b(TEAL, 34.4, Y + 2.4, -55, 2.8, .2, 3.2); b(0xd8432f, 38.6, Y + 1, -55.6, 5.6, .16, .14); b(0x5b666c, 35.9, Y, -55.6, .3, 1.2, .3)
  // the wall the yard stands on above Pekemavägen
  for (const [i, j] of [[14, 15], [15, 16], [16, 0]]) { const [x0, z0] = P[i], [x1, z1] = P[j], L = Math.hypot(x1 - x0, z1 - z0); b(CONCRETE, (x0 + x1) / 2, Y - 4.2, (z0 + z1) / 2, L + .5, 4.35, .6, { ry: -Math.atan2(z1 - z0, x1 - x0) }) }
  fence(K, P, [40, -62], 4.6)
  return K.done()
}

// ---------- stone, sand and gravel ----------
const ROCK = 0x8d8b88, SAND = 0xcdb286, SANDY = 0xbfa06f, STONE = 0xa5a39e, FINE = 0x77787a
function krossus() {
  const K = yardKit('krossus'), Y = PAVED
  K.patch(K.y.poly, GRAVEL, Y, 4)
  heap(K, 14, -17, 7.6, 6.4, ROCK, { seed: 2 }); lumps(K, 14, -17, 7.6, 6.4, ROCKS, { n: 60, size: 1.3, seed: 2 })
  heap(K, -20, -13, 6, 5, STONE, { seed: 3 }); heap(K, -4, -26.5, 5, 3.6, SAND, { seed: 4, long: 1.35 })
  crusher(K, 13, -5.6, Math.PI * .93, { y: Y, reach: 5.4 })
  digger(K, [14, -17, 7.6, 6.4], -.7, PAVED, 2.4)
  hut(K, -16.4, 3.4, .1, 0xd8cfb8)
  sign(K, 'KROSSUS', -9.6, 7.4, .3, 6, '#2b3a55')
  return K.done()
}
function krossus2() {
  const K = yardKit('krossus2')
  K.patch(K.y.poly, GRAVEL, PAVED, 4)
  heap(K, -16, 31.6, 7.4, 6.2, FINE, { seed: 5 }); heap(K, 17, 21.6, 4.8, 4, SAND, { seed: 6, long: 1.3, turn: .4 }); heap(K, -2.4, 36.6, 6, 5, SANDY, { seed: 7 }); heap(K, 8.4, 28.8, 4.6, 3.6, STONE, { seed: 8 })
  // (sorted stone in bays of concrete blocks along the edge)
  for (let i = 0; i < 9; i++) K.b(i % 2 ? 0xb0aea7 : 0xa3a19a, -24 + i * 1.55, PAVED, 23 + i * .38, 1.5, 1.5, .8, { ry: -.24 })
  lumps(K, -16, 31.6, 7.6, 0, ROCKS, { n: 16, size: .8, seed: 9, out: 1.15 })
  return K.done()
}
function asfalt() {
  const K = yardKit('asfalt'), Y = PAVED, SLABS = [0x3a3b3d, 0x48494b, 0x2f3032, 0x55565a, 0x5e5c58]
  K.patch(K.y.poly, DARKGRAVEL, Y, 4)
  // the halls that stand there
  hall(K, -12, -36.4, 6.4, 5, 5, { wall: 0xb8c0c4, band: null, pitched: true, doors: 's' }); hall(K, -28, -23, 11, 5.8, 5.4, { wall: 0x8fa3ad, band: null, pitched: true, doors: 'e' }); hall(K, -28, -9.4, 11, 5.8, 5.2, { wall: 0xb8c0c4, band: null, pitched: true, doors: 's' })
  hall(K, -20, 27.6, 14, 7.4, 5.6, { wall: 0x9c5a48, band: null, pitched: true, doors: 's' })
  // the heaps: broken-up road in slabs, the milled and the crushed, and gravel to mix in
  heap(K, 10, -4, 9.4, 7, 0x3d3e40, { seed: 11 }); lumps(K, 10, -4, 9.4, 7, SLABS, { n: 110, size: 1.35, slab: true, seed: 11 })
  heap(K, 10, -27, 9.6, 7.4, 0x46474a, { seed: 12, long: 1.1 }); heap(K, -9, -20.6, 5.6, 4.6, 0x333436, { seed: 13 }); heap(K, -30, 7, 5, 4, STONE, { seed: 14 })
  heap(K, -14, 11.6, 6, 4.4, 0x4a4b4d, { seed: 15 }); lumps(K, -14, 11.6, 6, 4.4, SLABS, { n: 46, size: 1.1, slab: true, seed: 15 })
  crusher(K, -3, -8.2, Math.PI * .72, { y: Y, color: 0xd8632b, stones: SLABS, reach: 6.4 })
  digger(K, [10, -4, 9.4, 7], Math.PI + .45)
  hut(K, 20, 40, -.17 - Math.PI / 2, 0xe4ded0)
  sign(K, 'ASFALTRETUR', 2.4, 42.4, -.2, 6.6, '#2f3336')
  return K.done()
}
// Långmalm: heaps of rock and sand on the quarry's floor, on the ground as it is (yardGroundY: the map's, set by the map
// before the models are made)
let groundY = null
export const setYardGround = h => { groundY = h }
function langmalm() {
  const K = yardKit('langmalm'), q = K.y, o = yardAt(q, 5, 1), y0 = groundY?.(...o) ?? 0
  const yAt = (x, z, r = 0) => groundY ? Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([u, v]) => groundY(...yardAt(q, x + u, z + v)))) - y0 : 0
  const H = (x, z, r, h, color, opt = {}) => { const y = yAt(x, z, r * .6); heap(K, x, z, r, h, color, { sink: 2.5, y, ...opt }); return y }
  const big = (x, z, r, h, seed) => lumps(K, x, z, r, h, ROCKS, { y: H(x, z, r, h, ROCK, { seed }), n: 70, size: 1.6, seed, out: 1.08 })
  big(21, -3, 9, 7, 21); big(-6, 16, 7.4, 5.6, 22)
  H(3, 6, 8, 6.4, SAND, { seed: 23, long: 1.2 }); H(-13, -14, 7, 5.4, SANDY, { seed: 24 }); H(-1, -14, 6.2, 5, STONE, { seed: 25 }); H(9, 21, 6.6, 5.2, SAND, { seed: 26 }); H(24, 15, 5.6, 4.4, FINE, { seed: 27 })
  // (the side of a heap where the ground under a digger is most level, clear of the other heaps and the crusher)
  const B = yardBox(q), levelSide = ([hx, hz, r]) => {
    let best = Math.PI - .6, least = Infinity
    for (let k = 0; k < 36; k++) {
      const a = k / 18 * Math.PI, x = hx + Math.cos(a) * (r + 3.2), z = hz - Math.sin(a) * (r + 3.2)
      if (x < B.x0 + 2 || x > B.x1 - 2 || z < B.z0 + 2 || z > B.z1 - 2 || [[-6, 16, 7.4], [3, 6, 9.6], [-13, -14, 7], [-1, -14, 6.2], [9, 21, 6.6], [24, 15, 5.6], [-11, -2, 6], [-4, 0, 3]].some(([u, v, R]) => Math.hypot(x - u, z - v) < R + 3)) continue
      const hs = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [1.2, 2.4].map(e => yAt(x + Math.cos(i * Math.PI / 4) * e, z + Math.sin(i * Math.PI / 4) * e))), d = Math.max(...hs) - Math.min(...hs)
      if (d < least) { least = d; best = a }
    }
    return best
  }
  crusher(K, -11, -2, -.3, { y: yAt(-11, -2, 3), reach: 6.6 }); const A = levelSide([21, -3, 9]), D = 9 + 3.2
  digger(K, [21, -3, 9, 7], A, yAt(21 + Math.cos(A) * D, -3 - Math.sin(A) * D, 2))
  hut(K, -17, 8, 1.2, 0xd8cfb8, yAt(-17, 8, 3))
  return K.done()
}

// ---------- Tolkis: the harbour, the stone yard, the switchyard; Dansholmen ----------
const mast = (K, x, z, h = 7) => { K.add(cyl(.08, .13, h, 6), 0x5b666c, { x, y: PAVED, z }); K.b(0xf4f4f2, x, PAVED + h, z, 1.3, .16, .4) }
// how big Valkom's cranes are at the quay
const QUAY_CRANE = .6
function hamn() {
  const K = yardKit('hamn'), { b, add } = K, Y = PAVED, P = K.y.poly, R = rng(77)
  K.patch(P, ASPHALT, Y, 6)
  // the quay's wall down into the water, its edge, bollards and tyres
  for (let i = 10; i < 16; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [mx, mz] = at(.5)
    b(CONCRETE, mx, Y - 6, mz, L + .6, 6.12, .9, { ry }); b(0x6d5438, mx, Y + .1, mz, L + .4, .28, .34, { ry })
    if (i > 11 && i < 15) for (let t = 1.6; t < L; t += 3.4) { const [px, pz] = at(t / L), nx = (z1 - z0) / L, nz = -(x1 - x0) / L; if (Math.round(t / 3.4) % 2) add(cyl(.2, .26, .6, 8), DARK, { x: px - nx * .7, y: Y, z: pz - nz * .7 }); add(new THREE.TorusGeometry(.42, .17, 6, 10), 0x1d1f21, { x: px + nx * .52, y: Y - .7, z: pz + nz * .52, ry }) } }
  for (const u of [-2.2, 2.2]) b(0x55595c, -25.9 + u * QUAY_CRANE, Y, 20, .16, .09, 38)
  // (Valkom's cranes on their rails, their booms out over a ship as the one there, afloat: its line .9 up is the water's)
  for (const [v, c, t] of [[7, 0x2f6fb3, .96], [25, 0xe4b45c, 1.05]]) { const o = harbourCrane(c); o.position.set(-25.9, Y, v); o.rotation.y = 0; o.userData.jib.rotation.y = Math.PI * t; o.scale.setScalar(QUAY_CRANE); K.own.add(o) }
  { const o = ship(), { x0, x1, z0, z1 } = yardBox(K.y); o.position.set(-34.9, .9 - (groundY?.(...yardAt(K.y, (x0 + x1) / 2, (z0 + z1) / 2)) ?? 1), 13); o.rotation.y = Math.PI / 2; K.own.add(o) }
  // the sheds and halls where the real ones stand
  const H = (x, z, w, d, h, o) => hall(K, x, z, w, d, h, { band: null, vents: false, ...o })
  for (const [u, col] of [[-19.2, 0x9c5a48], [-14.6, 0x8f4f40], [-10, 0x9c5a48]]) { K.b(0x8b8880, u, Y - .1, 31.4, 4.5, .4, 13.2); b(col, u, Y, 31.4, 4.3, 4.6, 13); add(gable(13.4, 4.7, 1.5), 0x4d565b, { x: u, y: Y + 4.6, z: 31.4, ry: Math.PI / 2 }); for (const v of [24.86, 37.94]) b(0xd9d3c2, u, Y, v, 2.5, 3.1, .1) }
  H(-14.4, 6.6, 6.8, 15.6, 6.4, { wall: PLATE, doors: 'w', band: BLUE, vents: true }); H(-12.6, -17, 5, 11, 5.4, { wall: 0xb8a98c, doors: 'e' }); H(8.4, -18.6, 5, 8, 6, { wall: 0xe4ddc9, doors: '', windows: 'ew' }); H(-7.6, 47.4, 3.4, 8.6, 4.4, { wall: BLUE, doors: 'w' })
  // the power station: the boiler house, the turbine hall, the filter and the chimney, chips on a belt up from their heap
  hall(K, 27.4, -4.8, 8.4, 8.6, 12.4, { wall: PLATE, band: TEAL, doors: '', windows: '' }); hall(K, 20, -3.4, 6.4, 9.6, 6.4, { wall: 0x9c5a48, band: null, doors: 's', windows: 'n', vents: true }); hall(K, 34.6, -4, 4.8, 5, 7.2, { wall: BLUE, band: null, doors: 'e' })
  for (let y = 2; y < 11; y += 2.6) K.glass.push(part(box(5.4, 1.1, .1), 0xffffff, { x: 27.4, y: Y + y, z: -.44 }))
  add(cyl(.95, 1.35, 27, 18), 0xd8d4c8, { x: 33.4, y: Y, z: -9 }); for (const y of [19.6, 23.6]) add(cyl(1.05, 1.1, 1.7, 18), 0xb5382d, { x: 33.4, y: Y + y, z: -9 }); add(cyl(1.02, 1.02, .5, 18), DARK, { x: 33.4, y: Y + 26.7, z: -9 })
  b(0xaab3b6, 32.6, Y + 7.6, -6.6, 1.5, 1.5, 4.4); add(cyl(2, 2, 6.4, 18), 0xe4ded0, { x: 38, y: Y, z: -1.8 }); add(cone(2.05, .7, 18), 0xc9c3b2, { x: 38, y: Y + 6.4, z: -1.8 })
  heap(K, 17.4, -19, 6.6, 5, 0xb07f4c, { seed: 31, long: 1.1 }); heap(K, 2.6, -24.4, 4.4, 3.2, 0xa87443, { seed: 32 })
  { const a = [19, 3.6, -16], c = [25.6, 11.6, -8], L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), hz = Math.hypot(c[0] - a[0], c[2] - a[2]); add(new THREE.BoxGeometry(L + 1, 1.3, 1.3).rotateZ(Math.atan2(c[1] - a[1], hz)).rotateY(-Math.atan2(c[2] - a[2], c[0] - a[0])), 0x7f8f98, { x: (a[0] + c[0]) / 2, y: Y + (a[1] + c[1]) / 2, z: (a[2] + c[2]) / 2 }); for (const t of [.05, .5]) for (const s of [-.6, .6]) b(STEEL, a[0] + (c[0] - a[0]) * t + s, Y, a[2] + (c[2] - a[2]) * t, .18, a[1] + (c[1] - a[1]) * t, .18) }
  // sawn timber in packs, logs, and a few containers, with room between them
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) for (let y = 0; y < 1 + (i + k) % 3; y++) b([0xd9b77c, 0xcfa868, 0xe0c48e][(i + k + y) % 3], -5.6 + i * 2.5, Y + y * 1.15 + .1, -9.4 + k * 4.4, 2, 1, 3.9)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) add(cyl(.38, .38, 6.4, 8), i % 3 ? 0x8a6a48 : 0x9c7a54, { x: -18.6 + i * .78 + r * .39, y: Y + .4 + r * .68, z: 44.4, rx: -Math.PI / 2 })
  for (const [u, v, n] of [[-6.6, 21, 2], [-6.6, 17.6, 1], [31.6, 8.8, 1]]) for (let y = 0; y < n; y++) { const col = R.pick([0x2f63a6, 0xb5532d, 0x4d7a4a, 0x8c8f92]); if (u < 20) { b(col, u, Y + y * 2.5, v, 2.3, 2.4, 2.9); b(0xffffff & (col - 0x0a0a0a), u, Y + y * 2.5 + .1, v + 1.47, 2, 2.2, .05) } }
  for (const [x, z] of [[-22, 1], [-21.6, 38.6], [-6.4, -2.6], [12, 9.6], [30, 9.4]]) mast(K, x, z, 8)
  // (out on the grass beside the way in, square to Tolkisvägen)
  sign(K, 'TOLKIS HAMN', 43.2, -1.7, Math.PI / 2 - K.y.a, 7, '#27435c')
  fence(K, P, [42, 6.2], 4.6, [10, 11, 12, 13, 14, 15, 5, 6])
  return K.done()
}
function kiviaines() {
  const K = yardKit('kiviaines')
  K.patch(K.y.poly, GRAVEL, PAVED, 4)
  hall(K, 14, -4, 6.2, 10, 5.4, { wall: 0x8fa3ad, band: null, pitched: false, doors: 'w' })
  heap(K, -20.4, 3, 7, 6, ROCK, { seed: 41 }); lumps(K, -20.4, 3, 7, 6, ROCKS, { n: 56, size: 1.3, seed: 41 }); heap(K, -11, -4.4, 4.4, 3.8, STONE, { seed: 42 }); heap(K, -4.6, 6, 3.6, 3, SAND, { seed: 43 }); heap(K, 5.4, 5.4, 3.2, 2.6, FINE, { seed: 44 })
  crusher(K, 1.4, -5.6, Math.PI, { y: PAVED, reach: 5.6 }); digger(K, [-20.4, 3, 7, 6], -.16)
  hut(K, 22.4, 3.6, Math.PI / 2 + .1, 0xd8cfb8); sign(K, 'KROSSUS', 27.4, -6.4, Math.PI / 2, 5, '#2b3a55')
  return K.done()
}
// the switchyard: two transformers, the gantries with their insulators and wires, the relay house, a fence round it all
function elstation() {
  const K = yardKit('elstation'), { b, add } = K, Y = PAVED, G = 0x9aa3a6, INS = 0x7a4a34
  K.patch(K.y.poly, GRAVEL, Y, 4); K.rect(6, 1, 9.6, 4.6, ASPHALT)
  for (const v of [-3.6, 4.2]) {
    b(CONCRETE, -1.4, Y, v, 4.6, .3, 3.4); b(0x7d8a86, -1.4, Y + .3, v, 2.6, 2.4, 1.8); add(cyl(.5, .5, 2.8, 12), 0x8d9a96, { x: -2.8, y: Y + 3.3, z: v, rz: -Math.PI / 2 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b(0x6b7773, -2.4 + i * .4, Y + .6, v + s * 1.3, .1, 1.9, .7)
    for (let i = 0; i < 3; i++) { add(cyl(.12, .16, 1.1, 8), INS, { x: -2.2 + i * .8, y: Y + 2.7, z: v }); for (const y of [2.9, 3.2, 3.5]) add(cyl(.24, .24, .07, 8), INS, { x: -2.2 + i * .8, y: Y + y, z: v }) }
  }
  for (const u of [-9, -5.2]) { for (const v of [-6.6, .2, 7]) { b(G, u, Y, v, .3, 6.6, .3); add(box(.7, .12, .7), G, { x: u, y: Y + 6.5, z: v }) } b(G, u, Y + 6.2, .2, .34, .34, 13.8); for (let v = -5.4; v < 7; v += 1.6) { add(cyl(.13, .13, 1, 6), INS, { x: u, y: Y + 5.2, z: v }); add(box(.05, .05, 1.6), DARK, { x: u, y: Y + 5.1, z: v }) } }
  for (let v = -5.4; v < 7; v += 1.6) add(box(3.8, .05, .05), DARK, { x: -7.1, y: Y + 5.1, z: v })
  hall(K, 5.4, -5.2, 6.4, 3.4, 3.2, { wall: 0xe4ddc9, band: null, doors: 's', vents: false }); mast(K, 9.6, 6.4, 6); mast(K, -10, -7, 6)
  b(0xf2c21f, 11.02, Y + 1.1, -2.6, .06, .7, .8)
  fence(K, K.y.poly, [11, 1], 2.9)
  return K.done()
}
// Dansholmen (Tolkis FBK): the 1958–59 ship-shaped dance pavilion overlooking the sea, the red cafeteria with its covered
// outdoor terrace, two ticket kiosks by the gravel entrance, picnic tables, festoon lights and the boat pier out east
export function dansholmen() {
  const K = yardKit('dansholmen'), { b, add, glass, lamp } = K, Y = PAVED, P = K.y.poly
  const CREAM = 0xf0ebe0, TRIM = 0xf8f6f0, ROOF = 0x434b50, NAVY = 0x1e4568, RED = 0x9c3b32, WOOD = 0xb68b60, WOOD2 = 0xc59a6e
  const extrude = (pts, color, y, h) => {
    const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, -v)))
    add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), color, { y })
  }
  // grassy festival peninsula with warm gravel entrance, courtyard and path round the bow to the boat pier
  K.patch(P, GRASS, Y, 4)
  K.patch([[-13.2, -12.4], [-4.5, -12.4], [-2.5, -9.6], [2.4, -9.6], [2.4, 5.4], [-11.8, 5.4], [-14.2, 2], [-14.2, -9.6]], GRAVEL, Y + .04)
  K.patch([[.8, 5.0], [2.8, 5.0], [4.2, 10.6], [7.4, 11.8], [11.2, 10.2], [14.8, 6.4], [14.8, 9.2], [11.6, 12.2], [7.4, 13.4], [3.0, 12.2], [.8, 7.6]], GRAVEL, Y + .04)

  // the ship-shaped dance pavilion on the east side: broad rounded stern to the north, tapered prow facing the sea to the south
  const hull = k => [
    [7.4 - 4.2 * k, -10.2], [7.4 - 3.1 * k, -11.4], [7.4 + 3.1 * k, -11.4], [7.4 + 4.2 * k, -10.2],
    [7.4 + 4.2 * k, 4.0], [7.4 + 3.0 * k, 7.6], [7.4 + 1.5 * k, 9.6], [7.4, 10.6],
    [7.4 - 1.5 * k, 9.6], [7.4 - 3.0 * k, 7.6], [7.4 - 4.2 * k, 4.0],
  ]
  extrude(hull(1.03), 0x8b8880, Y - .15, .5)
  extrude(hull(1.0), CREAM, Y + .32, 3.85)
  extrude(hull(1.015), NAVY, Y + .32, .45)
  extrude(hull(1.08), TRIM, Y + 4.15, .24)
  extrude(hull(1.07), ROOF, Y + 4.38, .22)
  // stage bay on the east (waterside) flank, with matching navy base, trim and high windows
  b(0x8b8880, 12.1, Y - .15, -1.6, 1.5, .5, 8.2); b(CREAM, 12.1, Y + .32, -1.6, 1.4, 3.65, 8); b(NAVY, 12.12, Y + .32, -1.6, 1.44, .45, 8.04)
  b(TRIM, 12.1, Y + 3.82, -1.6, 1.68, .18, 8.35); b(ROOF, 12.1, Y + 4.0, -1.6, 1.72, .2, 8.45)
  for (const v of [-4.2, -1.6, 1.0]) { b(TRIM, 12.82, Y + 2.55, v, .08, .85, 1.7); glass.push(part(box(.08, .66, 1.5), 0xffffff, { x: 12.85, y: Y + 2.64, z: v })) }
  // upper ship's bridge / clerestory deck with panoramic windows and mast
  const bridge = k => [
    [7.4 - 2.3 * k, -7.8], [7.4 + 2.3 * k, -7.8], [7.4 + 2.3 * k, 3.0],
    [7.4 + 1.3 * k, 5.2], [7.4, 6.2], [7.4 - 1.3 * k, 5.2], [7.4 - 2.3 * k, 3.0],
  ]
  extrude(bridge(1.0), CREAM, Y + 4.58, 1.55)
  extrude(bridge(1.12), TRIM, Y + 6.12, .16)
  extrude(bridge(1.1), ROOF, Y + 6.28, .18)
  for (const s of [-1, 1]) {
    b(DARK, 7.4 + s * 2.35, Y + 4.95, -2.4, .08, .92, 9.4)
    glass.push(part(box(.08, .76, 9.2), 0xffffff, { x: 7.4 + s * 2.38, y: Y + 5.03, z: -2.4 }))
    for (let v = -6.2; v <= 1.8; v += 1.6) b(TRIM, 7.4 + s * 2.41, Y + 4.95, v, .07, .92, .1)
  }
  b(TRIM, 7.4, Y + 6.42, 4.6, .14, 3.0, .14); b(TRIM, 7.4, Y + 8.4, 4.6, 1.5, .08, .08); b(RED, 7.9, Y + 9.0, 4.6, .9, .36, .05)
  // promenade ribbon windows on both long walls of the pavilion (proud of hull wall to avoid z-fighting)
  for (const s of [-1, 1]) {
    const wx = 7.4 + s * 4.25
    for (const [z0, z1] of [[-9.2, -3.4], [1.6, 3.6]]) {
      const len = z1 - z0, cz = (z0 + z1) / 2
      b(TRIM, wx, Y + 1.65, cz, .1, 1.65, len + .25)
      glass.push(part(box(.08, 1.42, len), 0xffffff, { x: wx + s * .04, y: Y + 1.76, z: cz }))
      for (let v = z0 + 1.2; v < z1 - .4; v += 1.4) b(TRIM, wx + s * .07, Y + 1.72, v, .06, 1.52, .1)
    }
  }
  // west entrance veranda, steps, glass double doors and overhanging canopy facing the courtyard
  b(WOOD, 2.35, Y, -.6, 1.9, .34, 6.2); b(WOOD2, 1.25, Y, -.6, .55, .17, 4.2)
  b(TRIM, 3.14, Y + .34, -.6, .12, 2.7, 3.6); glass.push(part(box(.08, 2.45, 3.2), 0xffffff, { x: 3.09, y: Y + .42, z: -.6 }))
  b(TRIM, 3.06, Y + .34, -.6, .07, 2.65, .12); b(TRIM, 3.06, Y + 1.65, -.6, .07, .1, 3.3)
  b(TRIM, 2.1, Y + 3.2, -.6, 2.5, .24, 5.4); b(NAVY, 2.1, Y + 3.42, -.6, 2.6, .14, 5.5)
  for (const v of [-3.0, 1.8]) b(TRIM, 1.15, Y + .34, v, .14, 2.9, .14)
  for (const v of [-2.4, -1.2, 0, 1.2]) lamp.push(part(ball(.12, 1), 0xffe4a0, { x: 1.0, y: Y + 3.16, z: v }))
  // white ship-deck railing around the south bow
  const railPts = [[3.0, 4.1], [4.2, 7.8], [5.8, 9.9], [7.4, 11.0], [9.0, 9.9], [10.6, 7.8], [11.8, 4.1]]
  extrude(railPts, WOOD, Y, .34)
  for (let i = 0; i < railPts.length; i++) {
    const [ax, az] = railPts[i]
    b(TRIM, ax, Y + .34, az, .11, .95, .11)
    if (i < railPts.length - 1) {
      const [bx, bz] = railPts[i + 1], L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax)
      for (const h of [.72, 1.24]) b(TRIM, (ax + bx) / 2, Y + h, (az + bz) / 2, L, .07, .07, { ry })
    }
  }
  // pavilion sign above the entrance canopy
  const pavSign = signMesh('DANSHOLMEN', 4.6, .78, { w: 640, h: 108, bg: '#1e4568', fg: '#faf3dc', font: '800 66px Rubik, sans-serif', double: true })
  pavSign.position.set(.85, Y + 3.72, -.6); pavSign.rotation.y = -Math.PI / 2; K.own.add(pavSign)
  K.solidBox(7.4, -.5, 8.8, 21.8)

  // the red cafeteria / buffé building on the south-west shore with a spacious covered terrace (150 seats)
  const cx0 = -9.6, cz0 = 9.4
  b(0x8b8880, cx0, Y - .1, cz0, 6.6, .4, 5.2); b(RED, cx0, Y, cz0, 6.4, 3.2, 5.0)
  add(gable(6.8, 5.4, 1.35), ROOF, { x: cx0, y: Y + 3.2, z: cz0 })
  for (const sx of [-3.16, 3.16]) for (const sz of [-2.46, 2.46]) b(TRIM, cx0 + sx, Y, cz0 + sz, .16, 3.2, .16)
  for (const s of [-1, 1]) {
    b(TRIM, cx0, Y + 1.05, cz0 + s * 2.54, 4.4, 1.45, .08)
    glass.push(part(box(4.1, 1.22, .08), 0xffffff, { x: cx0, y: Y + 1.16, z: cz0 + s * 2.58 }))
    for (const u of [-1.4, 0, 1.4]) b(TRIM, cx0 + u, Y + 1.05, cz0 + s * 2.6, .09, 1.45, .06)
  }
  b(0x63696e, cx0 - 1.8, Y + 3.8, cz0 - .8, .55, 1.3, .55)
  K.solidBox(cx0, cz0, 6.6, 5.2)
  // covered wooden terrace extending east from the cafeteria
  const tx = -2.8, tz = 9.2, tw = 7.2, td = 5.4
  b(0x745138, tx, Y - .1, tz, tw, .24, td); b(WOOD, tx, Y + .12, tz, tw - .1, .16, td - .1)
  for (const u of [-3.3, 0, 3.3]) for (const v of [-2.4, 2.4]) b(TRIM, tx + u, Y + .28, tz + v, .16, 2.75, .16)
  b(TRIM, tx, Y + 2.95, tz, tw + .4, .22, td + .4); b(ROOF, tx, Y + 3.16, tz, tw + .5, .16, td + .5)
  for (const h of [.65, 1.12]) b(TRIM, tx, Y + h, tz + td / 2 - .12, tw - .2, .07, .07)
  for (let u = -2.8; u <= 2.8; u += 1.4) lamp.push(part(ball(.11, 1), 0xffe4a0, { x: tx + u, y: Y + 2.88, z: tz - td / 2 + .05 }))

  // wooden picnic tables under the covered terrace and out on the sunny lawn
  const table = (x, z, y0 = Y, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), put = (u, v, h, W, H, D, col = WOOD) => b(col, x + u * c + v * s, y0 + h, z - u * s + v * c, W, H, D, { ry })
    put(0, 0, .74, 1.9, .09, .82, WOOD2); for (const v of [-.68, .68]) put(0, v, .44, 1.9, .08, .3, WOOD)
    for (const u of [-.68, .68]) { put(u, 0, 0, .1, .75, .7, 0x7c5a3c); put(u, 0, .38, .08, .09, 1.55, 0x7c5a3c) }
  }
  for (const u of [-1.8, 1.4]) for (const v of [-1.1, 1.1]) table(tx + u, tz + v, Y + .28)
  table(-6.6, 1.4); table(-3.2, 1.4); table(-4.9, -1.6)

  // two classic ticket kiosks flanking the entrance, a welcoming low white wooden fence, sign and flagpole
  for (const kx of [-13.2, -4.6]) {
    const kz = -9.6
    b(0x8b8880, kx, Y - .1, kz, 2.5, .3, 2.5); b(RED, kx, Y, kz, 2.3, 2.4, 2.3)
    add(gable(2.8, 2.8, .75), ROOF, { x: kx, y: Y + 2.4, z: kz })
    for (const sx of [-1.12, 1.12]) for (const sz of [-1.12, 1.12]) b(TRIM, kx + sx, Y, kz + sz, .12, 2.4, .12)
    b(TRIM, kx, Y + 1.0, kz - 1.18, 1.3, .95, .08); glass.push(part(box(1.1, .75, .08), 0xffffff, { x: kx, y: Y + 1.1, z: kz - 1.21 }))
    b(WOOD, kx, Y + .96, kz - 1.35, 1.4, .08, .28)
    K.solidBox(kx, kz, 2.6, 2.6)
  }
  for (const [x0, x1] of [[-15.6, -12.0], [-5.8, 2.2]]) {
    const L = x1 - x0, n = Math.max(2, Math.round(L / 1.5))
    for (let i = 0; i <= n; i++) b(TRIM, x0 + L * i / n, Y, -12.1, .1, 1.05, .1)
    for (const h of [.42, .85]) b(TRIM, (x0 + x1) / 2, Y + h, -12.1, L, .07, .06)
  }
  sign(K, 'DANSHOLMEN', -13.6, -12.1, Math.PI, 4.2, '#1e4568')
  // tall white flagpole with the Finnish flag beside the entrance
  b(0xf4f4f2, -.6, Y, -10.2, .14, 7.8, .14)
  b(0xffffff, .45, Y + 6.3, -10.2, 2, 1.2, .06); b(0x1d4f9c, .45, Y + 6.75, -10.2, 2.02, .3, .08); b(0x1d4f9c, .2, Y + 6.28, -10.2, .3, 1.24, .08)

  // festoon light posts strung across the summer courtyard
  const posts = [[-11.2, -6.2], [-3.4, -6.2], [-10.8, 4.2], [-2.8, 4.2], [.8, 5.2]]
  for (const [u, v] of posts) b(0x5b4634, u, Y, v, .14, 4.1, .14)
  for (const [[ax, az], [bx, bz]] of [[posts[0], posts[1]], [posts[1], [1.15, -3.0]], [posts[2], posts[3]], [posts[3], posts[4]], [posts[0], posts[2]]]) {
    const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), n = Math.max(4, Math.round(L / 1.4))
    b(DARK, (ax + bx) / 2, Y + 3.95, (az + bz) / 2, L, .04, .04, { ry })
    for (let i = 1; i < n; i++) {
      const t = i / n, sag = Math.sin(t * Math.PI) * .35
      lamp.push(part(ball(.11, 1), 0xffe4a0, { x: ax + (bx - ax) * t, y: Y + 3.85 - sag, z: az + (bz - az) * t }))
    }
  }

  // three summer visitors' cars parked side-by-side along the west gravel edge
  for (const [i, col] of [[0, 0x3f5c7a], [1, 0xa8322a], [2, 0xd8d6cf]]) K.car(-11.4, -5.0 + i * 2.5, i === 1 ? Math.PI : 0, col)

  // the boat pier (brygga) extending east from the south-east shore into deep water, with 4 moored summer boats
  const y0 = groundY?.(...yardAt(K.y, K.cx, K.cz)) ?? 1.6, sea = -y0, deck = sea + .46, py = 7.8
  // short timber boardwalk over the eased shore bank (u = 14.4..18.2), then sloped gangway (u = 18.2..22.8) down to the floating pier
  for (let i = 0; i < 12; i++) b(i % 4 ? WOOD : WOOD2, 14.55 + i * .32, Y + .02, py, .3, .14, 2.3)
  for (const u of [14.8, 16.4, 18.0]) for (const s of [-1, 1]) b(0x4b4238, u, Y - 2.4, py + s * 1.0, .16, 2.44, .16)
  for (const s of [-1, 1]) {
    const rz = py + s * 1.02
    for (const u of [14.6, 16.4, 18.2]) b(TRIM, u, Y + .14, rz, .1, 1.0, .1)
    b(TRIM, 16.4, Y + 1.08, rz, 3.7, .09, .1)
  }
  const rx0 = 18.2, rx1 = 22.8, rTop = Y + .08, rampL = Math.hypot(rx1 - rx0, rTop - deck), rampA = Math.atan2(deck - rTop, rx1 - rx0)
  add(box(rampL, .16, 2.2), WOOD, { x: (rx0 + rx1) / 2, y: (rTop + deck) / 2 - .08, z: py, rz: rampA })
  for (const s of [-1, 1]) {
    const rz = py + s * 1.02
    for (let i = 0; i <= 3; i++) b(TRIM, rx0 + (rx1 - rx0) * i / 3, rTop + (deck - rTop) * i / 3, rz, .1, 1.05, .1)
    add(box(rampL, .09, .1), TRIM, { x: (rx0 + rx1) / 2, y: (rTop + deck) / 2 + .98, z: rz, rz: rampA })
  }
  // main pier walkway (u = 22.8..34.8) and cross T-head (u = 34.0, v = 4.0..11.6)
  b(DARK, 28.8, sea - .24, py, 12.0, .48, 2.2)
  for (let i = 0; i < 36; i++) b(i % 4 ? WOOD : WOOD2, 22.95 + i * .33, deck - .12, py, .31, .12, 2.4)
  b(DARK, 34.1, sea - .24, py, 2.0, .48, 7.6)
  for (let i = 0; i < 24; i++) b(i % 4 ? WOOD : WOOD2, 34.1, deck - .12, py - 3.65 + i * .32, 2.2, .12, .30)
  for (const u of [23.1, 26.5, 29.9, 33.3]) for (const s of [-1, 1]) {
    add(cyl(.13, .13, 4.6, 6), 0x4b4238, { x: u, y: sea - 3.8, z: py + s * 1.1 })
    b(TRIM, u, sea + .82, py + s * 1.1, .24, .1, .24)
  }
  for (const v of [py - 3.6, py + 3.6]) for (const u of [33.2, 35.0]) {
    add(cyl(.13, .13, 4.6, 6), 0x4b4238, { x: u, y: sea - 3.8, z: v })
    b(TRIM, u, sea + .82, v, .24, .1, .24)
  }
  // 4 motor boats berthed in deep water along the pier, their bows to it (out of the water in winter: userData.boats)
  const boats = moored([[25.2, -1], [29.6, -1], [26, 1], [30.4, 1]].map(([x, side], i) => ({ x, y: sea, z: py + side * 5.8, ry: side * Math.PI / 2 + [.03, -.03, -.02, .04][i] })))
  K.own.add(boats)
  const g = K.done(); g.userData.boats = boats
  return g
}
// the hamburger place: a low house under a green mansard, the window where cars are served round its side, tables under
// parasols, and up on its pole the burger with a crown on
function burgare({ w, d, sign: name, col }) {
  const solid = [], glass = [], g = new THREE.Group(), add = (geo, c, at) => solid.push(part(geo, c, at)), b = (c, x, y, z, W, H, D, at) => add(box(W, H, D), c, { x, y, z, ...at }), Y = .2
  const win = (x, y, z, W, H, side) => { b(DARK, x, y - .08, z, side ? .12 : W + .2, H + .16, side ? W + .2 : .12); glass.push(part(box(side ? .16 : W, H, side ? W : .16), 0xffffff, { x, y, z })) }
  const bx = -.6, bz = -2.6, bw = 8.4, bd = 6.4
  b(0x8b3f30, bx, Y, bz, bw, 1, bd); b(0xf0e6cc, bx, Y + 1, bz, bw, 2, bd); b(0xf2b630, bx, Y + 2.9, bz, bw + .5, .26, bd + .5)
  add(new THREE.CylinderGeometry(Math.SQRT1_2 * .86, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(bw + .9, 1.5, bd + .9), col, { x: bx, y: Y + 3.9, z: bz }); b(0x3a4245, bx, Y + 4.62, bz, bw * .82, .1, bd * .82); b(0xb9bfc0, bx + 1.4, Y + 4.7, bz - .6, 1.7, .8, 1.4)
  for (const u of [-3, -1.2, 2.2]) win(bx + u, Y + .9, bz + bd / 2, 1.5, 1.7); b(0x8b3f30, bx + .6, Y, bz + bd / 2 + .1, 1.4, 2.6, .12); win(bx + .6, Y + .3, bz + bd / 2 + .12, 1.1, 2.1)
  for (const v of [-1.4, .8]) win(bx - bw / 2, Y + .9, bz + v, 1.5, 1.6, true)
  // (the window the cars drive up to, its hatch and roof; the lane round the house, its arrows; the menu board)
  win(bx + bw / 2, Y + 1.1, bz - .8, 1.5, 1.3, true); b(0xf2b630, bx + bw / 2 + .7, Y + 2.7, bz - .8, 1.5, .16, 2.6); b(0xb9b6ad, bx + bw / 2 + .2, Y + 1, bz - .8, .4, .1, 1.6)
  for (const [x, z, W, D] of [[5, -2.4, .1, 10], [-6, -2.4, .1, 10], [-.5, -7.2, 11, .1]]) b(LINE, x, Y + .01, z, W, .02, D)
  for (const [x, z, r] of [[-6.6, -3, Math.PI], [1.4, -7.5, -Math.PI / 2], [6.2, -4.6, 0]]) add(cone(.42, 1, 3), LINE, { x, y: Y - .08, z, rx: 0, ry: r, sy: .12 })
  b(DARK, -6.9, Y, -5.6, .16, 2.4, .16); b(0x2f3336, -6.9, Y + 1, -5.6, .2, 1.6, 2); b(0xf2b630, -6.78, Y + 1.15, -5.6, .06, 1.3, 1.7)
  // tables under their parasols on a deck by the door, the bays along the road
  b(0xa8804f, -5, Y, 3.1, 4.4, .16, 4.2); for (const [x, z] of [[-6.1, 2.1], [-4, 4]]) { add(cyl(.55, .55, .08, 10), 0xe4ded0, { x, y: Y + .8, z }); add(cyl(.05, .05, 2.3, 6), 0xf0f0ee, { x, y: Y + .1, z }); add(cone(1.15, .55, 8), (x < -5) ? 0xc0392b : 0xf2b630, { x, y: Y + 2.2, z }); for (const s of [-1, 1]) b(0x8b3f30, x + s * .85, Y + .16, z, .4, .42, .4) }
  for (let i = 0; i <= 2; i++) b(LINE, 1.6 + i * 2.3, Y + .01, 5.6, .1, .02, BAY)
  g.userData.cars = [{ x: 2.75, y: Y + .02, z: 5.6, ry: Math.PI / 2, color: 0xa8322a }, { x: 5.05, y: Y + .02, z: 5.6, ry: -Math.PI / 2, color: 0x3f5c7a }]
  // the pole: a burger with a crown on, and the name under it
  const px = -6.2, pz = 6.6, y = 8.4; add(cyl(.16, .22, y, 8), 0x5b666c, { x: px, y: Y, z: pz })
  add(ball(1.5, 2), 0xd99a4a, { x: px, y: y + 1.15, z: pz, sy: .62 }); add(cyl(1.56, 1.56, .3, 18), 0x5f9a42, { x: px, y: y + .84, z: pz }); add(cyl(1.5, 1.5, .24, 18), 0xf2b630, { x: px, y: y + .64, z: pz }); add(cyl(1.5, 1.46, .42, 18), 0x5b3a26, { x: px, y: y + .24, z: pz }); add(cyl(1.42, 1.3, .46, 18), 0xd99a4a, { x: px, y: y - .2, z: pz })
  add(cyl(.62, .56, .36, 10), 0xf2c21f, { x: px, y: y + 2, z: pz }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(cone(.18, .5, 4), 0xf2c21f, { x: px + Math.cos(a) * .5, y: y + 2.32, z: pz + Math.sin(a) * .5 }) }
  for (const [x, z] of [[-w / 2 + .6, -d / 2 + .6], [w / 2 - .6, d / 2 - .6]]) { add(cyl(.07, .1, 5, 6), 0x5b666c, { x, z }); b(0xf4f4f2, x, 5, z, .9, .14, .35) }
  g.add(mesh(merge(solid)), mesh(merge(glass), MAT.glass, { shadow: false }), mesh(merge([part(box(w, 1.7, d), ASPHALT, { y: -1.5 })]), MAT.lot, { shadow: false }))
  const plate = (W, x, yy, z) => { const s = signMesh(name, W, W / 6.4, { w: 640, h: 100, bg: '#2f6b45', fg: '#ffd75e', font: '800 66px Rubik, sans-serif', double: true }); s.position.set(x, yy, z); g.add(s); return s }
  plate(5.8, bx, Y + 3.95, bz + bd / 2 + .52); plate(4.6, px, y - .9, pz + .26)
  return g
}
// the swimming hall's car park, in front of its doors: a row of bays along either side, the way in between them at the end; the
// row nearest the hall (+x) leaves a gap (WALK, along z) before the paved bit to the doors
const WALK = [-8.1, -2.9]
function parkering({ w, d }) {
  const solid = [], R = rng(88), cars = [], b = (c, x, y, z, W, H, D) => solid.push(part(box(W, H, D), c, { x, y, z })), n = Math.floor((d - 1) / 2.1), z0 = -n * 2.1 / 2
  const paint = [0xa8322a, 0xd8d6cf, 0x3f5c7a, 0x2c3134, 0xc9a23c, 0x5f7a5a]
  for (const side of [-1, 1]) for (let i = 0; i <= n; i++) {
    const x = side * (w / 2 - BAY / 2 - .2), z = z0 + i * 2.1, walk = q => side > 0 && q > WALK[0] - .1 && q < WALK[1] + .1
    if (!walk(z)) b(LINE, x, .27, z, BAY, .02, .1)
    if (i < n && !walk(z) && !walk(z + 2.1) && R() < .6) cars.push({ x, y: .25, z: z + 1.05, ry: R() < .5 ? 0 : Math.PI, color: paint[(i + (side > 0 ? 3 : 0)) % 6] })
  }
  b(CONCRETE, w / 2 + 1.6, -.5, (WALK[0] + WALK[1]) / 2, 3.4, .74, 3.4)
  const px = w / 2 - .5, pz = d / 2 - .5
  b(0x5b666c, px, .2, pz, .12, 2.8, .12); b(0x1d5fa8, px, 2.5, pz, 1.1, 1.1, .1); for (const s of [-1, 1]) { b(0xffffff, px - .16 * s, 2.68, pz + s * .06, .13, .74, .02); b(0xffffff, px + .08 * s, 3.28, pz + s * .06, .4, .13, .02); b(0xffffff, px + .08 * s, 3, pz + s * .06, .4, .13, .02); b(0xffffff, px + .24 * s, 3.05, pz + s * .06, .13, .3, .02) }
  for (const z of [-d / 2 + .5, pz]) { b(0x5b666c, -px, .2, z, .12, 5, .12); b(0xf4f4f2, -px + .3, 5.2, z, .9, .14, .35) }
  const g = new THREE.Group(); g.add(mesh(merge(solid)), mesh(merge([part(box(w, 1.7, d), ASPHALT, { y: -1.5 })]), MAT.lot, { shadow: false })); g.userData.cars = cars
  return g
}
// the yards' models, by their ids
export const YARD_MODELS = { norrsken, krossus, krossus2, asfalt, hamn, kiviaines, elstation, dansholmen, langmalm }
if (CITY === 'b') {
  Object.assign(MODELS, YARD_MODELS)
  for (const [id, o] of LOTS) if (o.type === 'burgare') MODELS[id] = () => burgare(o); else if (o.type === 'parkering') MODELS[id] = () => parkering(o)
}
