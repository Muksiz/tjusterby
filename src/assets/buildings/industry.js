// The models of the industry's yards (src/world/industry.js YARDS): the plastics plant, the stone and sand yards, the
// asphalt recycling yard and the heaps in Långmalm's quarry. Each is made in its yard's own frame, its paving PAVED over
// the ground, merged to a mesh or two and set on the map as a sight (sights.js MODELS).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, gable, mesh, signMesh, MAT } from '../../world/kit.js'
import { rng } from '../../world/geo.js'
import { YARDS, yardBox, yardAt, PAVED } from '../../world/industry.js'
import { CITY, LOTS } from '../../world/citydraft.js'
import { MODELS } from './sights.js'
import { car } from './citymodels.js'
import { frameParts, columnParts, pipeParts, rackParts, railing, flareStack } from './refinery.js'
import { excavatorStatic } from '../vehicles/excavator.js'

const ASPHALT = 0x6d6e70, CONCRETE = 0xaeaca4, GRAVEL = 0x9b968a, DARKGRAVEL = 0x77746e, GRASS = 0x7a9f55, LINE = 0xe8e6de, DARK = 0x2f3336, STEEL = 0x7d8488
const TEAL = 0x1f7f86, PLATE = 0xc6cdd0, PLATE2 = 0xdfe3e2, BLUE = 0x8fa6b2, YELLOW = 0xf2b630
const DIGGER = 1.1

// ---------- parts ----------
// a yard's own list of parts: solid (smooth), rough (flat-shaded stone), glass, and what stands apart (signs, machines)
function yardKit(id) {
  const y = YARDS.find(o => o.id === id), { x0, x1, z0, z1 } = yardBox(y), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  const solid = [], rough = [], glass = [], lot = [], own = new THREE.Group()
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
    if (solid.length) inn.add(mesh(merge(solid)))
    if (rough.length) inn.add(mesh(merge(rough), MAT.vcFlat))
    if (glass.length) inn.add(mesh(merge(glass), MAT.glass, { shadow: false }))
    inn.add(own); g.add(inn)
    return g
  }
  return { y, solid, rough, glass, lot, own, add, b, patch, rect, done }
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
// a heap of loose stuff, r round and h high, its sides hollowed a little and uneven, its foot below the ground
function heap(K, x, z, r, h, color, { y = 0, seed = 1, long = 1, turn = 0, n = 18, sink = .6 } = {}) {
  const R = rng(seed * 97 + 5), rings = 6, pos = [], idx = [], at = (i, k) => i === 0 ? 0 : 1 + (i - 1) * n + (k % n)
  const wob = Array.from({ length: n }, () => R.range(.86, 1.1))
  pos.push(R.range(-.06, .06) * r, h, R.range(-.06, .06) * r)
  for (let i = 1; i <= rings; i++) for (let k = 0; k < n; k++) {
    const t = i / rings, a = (k + (i % 2) * .5) / n * Math.PI * 2, q = r * t * (1 + (wob[k] - 1) * t) * R.range(.97, 1.03)
    pos.push(Math.cos(a) * q * long, i === rings ? -sink : h * (1 - t) ** 1.12 * R.range(.92, 1.06), Math.sin(a) * q)
  }
  for (let k = 0; k < n; k++) { idx.push(0, at(1, k + 1), at(1, k)); for (let i = 1; i < rings; i++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1); if (i % 2) idx.push(a, b, c, b, d, c); else idx.push(a, d, c, a, b, d) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  K.rough.push(part(g, color, { x, y, z, ry: turn }))
}
// stones or slabs lying on a heap and round its foot
function lumps(K, x, z, r, h, colors, { y = 0, n = 26, size = .7, slab = false, seed = 3, out = 1.12, long = 1, turn = 0 } = {}) {
  const R = rng(seed * 131 + 7), c = Math.cos(turn), s = Math.sin(turn)
  for (let i = 0; i < n; i++) {
    const a = R.range(0, Math.PI * 2), t = Math.sqrt(R.range(.03, out * out)), q = r * t, k = size * R.range(.55, 1.35), u = Math.cos(a) * q * long, v = Math.sin(a) * q
    const g = slab ? box(k * 1.7, k * .42, k * 1.2) : new THREE.DodecahedronGeometry(k * .62, 0)
    K.rough.push(part(g, R.pick(colors), { x: x + u * c + v * s, y: y + Math.max(0, h * Math.max(0, 1 - t) ** 1.12) + (slab ? -.05 : .1), z: z - u * s + v * c, rx: R.range(-.6, .6), ry: R.range(0, 6), rz: R.range(-.6, .6), sy: slab ? 1 : R.range(.7, 1) }))
  }
}
// a crusher on its tracks at (x, z), turned a: the hopper, the jaw, the engine, and a conveyor out to drop over a heap
function crusher(K, x, z, a, { y = 0, color = YELLOW, reach = 7.5, rise = 4.6 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c, ry: a })
  const put = (color, u, h, v, w, H, d, o = {}) => K.add(box(w, H, d), color, { ...at(u, v), y: y + h, ...o })
  for (const v of [-1, 1]) { put(DARK, 0, 0, v, 5, .9, .6); put(0x55595c, 0, .15, v * 1.02, 4.4, .55, .62) }
  put(color, 0, .9, 0, 5.4, .9, 1.7); put(color, .3, 1.8, 0, 1.7, 1.6, 1.8); put(0x4c5256, 1.8, 1.8, 0, 1.5, 1.1, 1.6); put(0x33383b, 2.1, 2.9, .4, .2, .8, .2)
  // (the hopper: four sloping sides)
  for (const v of [-1, 1]) K.add(box(2.6, 1.3, .14), color, { ...at(-1.8, v * 1.25), y: y + 2, rx: 0 })
  for (const u of [-3.05, -.55]) K.add(box(.14, 1.3, 2.5), color, { ...at(u, 0), y: y + 2 })
  // the conveyor
  const L = Math.hypot(reach, rise), t = Math.atan2(rise, reach), belt = (w, h, up, color) => K.add(new THREE.BoxGeometry(L, h, w).rotateZ(t).translate(reach / 2, rise / 2 + up, 0).rotateY(a), color, { x: x + 2.4 * c, y: y + 1, z: z - 2.4 * s })
  belt(.9, .22, 0, 0x5d6468); belt(.7, .08, .16, 0x26292b)
  for (const k of [.45, .8]) { const u = 2.4 + reach * k; for (const v of [-.4, .4]) K.add(box(.12, 1 + rise * k, .12), 0x5d6468, { ...at(u, v), y }) }
}
// a digger, still, at (x, z) turned a
function digger(K, x, z, a, y = PAVED, pose = [-.4, .35, .3]) { const e = excavatorStatic(...pose); e.position.set(x, y, z); e.rotation.y = a; e.scale.setScalar(DIGGER); K.own.add(e) }
// a site hut with a window and a door
function hut(K, x, z, a, color, y = PAVED) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c, ry: a })
  K.add(box(6, 2.5, 2.6), color, { ...at(0, 0), y: y + .25 }); K.add(box(6.3, .16, 2.9), 0x5d666c, { ...at(0, 0), y: y + 2.75 }); K.add(box(5.6, .3, 2.2), DARK, { ...at(0, 0), y })
  K.add(box(.95, 1.95, .1), DARK, { ...at(1.8, 1.31), y: y + .3 }); for (const u of [-1.9, .1]) { K.add(box(1.4, 1.1, .08), 0xf1efe8, { ...at(u, 1.31), y: y + 1.2 }); K.glass.push(part(box(1.15, .85, .1), 0xffffff, { ...at(u, 1.33), y: y + 1.32 })) }
}
function sign(K, text, x, z, a, w, bg, y = PAVED) {
  const s = signMesh(text, w, w / 6, { w: 768, h: 128, bg, fg: '#fff', font: '800 76px Rubik, sans-serif', double: true })
  s.position.set(x, y + 2.1, z); s.rotation.y = a; K.own.add(s)
  for (const u of [-w * .4, w * .4]) K.b(0x5b666c, x + u * Math.cos(a) - .12 * Math.sin(a), y, z - u * Math.sin(a) - .12 * Math.cos(a), .16, 2.1 + w / 12, .1, { ry: a })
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
  for (let i = 0; i <= 8; i++) { const z = -59.6 + i * 2.2; b(LINE, 47.4, Y + .02, z, 3.6, .03, .1); if (i < 8 && R() < .72) car(b, 47.4, z + 1.1, Math.PI / 2 + (R() < .5 ? Math.PI : 0), R.pick([0xe9e9e6, 0x22262b, 0x9aa3aa, 0xa8322a, 0x3f5c7a, 0x2f5d46])) }
  sign(K, 'NORRSKEN', 29.4, -59.4, Math.PI, 8.4, '#1f7f86')
  b(PLATE2, 34.4, Y, -55, 2.2, 2.4, 2.6); b(TEAL, 34.4, Y + 2.4, -55, 2.8, .2, 3.2); b(0xd8432f, 38.6, Y + 1, -55.6, 5.6, .16, .14); b(0x5b666c, 35.9, Y, -55.6, .3, 1.2, .3)
  // the wall the yard stands on above Pekemavägen
  for (const [i, j] of [[14, 15], [15, 16], [16, 0]]) { const [x0, z0] = P[i], [x1, z1] = P[j], L = Math.hypot(x1 - x0, z1 - z0); b(CONCRETE, (x0 + x1) / 2, Y - 4.2, (z0 + z1) / 2, L + .5, 4.35, .6, { ry: -Math.atan2(z1 - z0, x1 - x0) }) }
  fence(K, P, [40, -62], 4.6)
  return K.done()
}

// ---------- stone, sand and gravel ----------
const ROCK = 0x8d8b88, ROCKS = [0x9a9794, 0x7f7d7a, 0xa39c93, 0x8b7f78], SAND = 0xcdb286, SANDY = 0xbfa06f, STONE = 0xa5a39e, FINE = 0x77787a
function krossus() {
  const K = yardKit('krossus'), Y = PAVED
  K.patch(K.y.poly, GRAVEL, Y, 4)
  heap(K, 14, -17, 7.6, 6.4, ROCK, { seed: 2 }); lumps(K, 14, -17, 7.6, 6.4, ROCKS, { n: 60, size: 1.3, seed: 2 })
  heap(K, -20, -13, 6, 5, STONE, { seed: 3 }); heap(K, -4, -26.5, 5, 3.6, SAND, { seed: 4, long: 1.35 })
  crusher(K, 13, -5.6, Math.PI * .93, { y: Y, reach: 5.4, rise: 4 })
  digger(K, 18.6, -9.6, 2.2)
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
  crusher(K, -3, -8.2, Math.PI * .72, { y: Y, color: 0xd8632b, reach: 6.4, rise: 4.4 })
  digger(K, -3.4, 2.4, .5)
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
  crusher(K, -11, -2, -.3, { y: yAt(-11, -2, 3), reach: 6.6, rise: 4.8 }); digger(K, 11.6, -9.4, 2.4, yAt(11.6, -9.4, 2))
  hut(K, -17, 8, 1.2, 0xd8cfb8, yAt(-17, 8, 3))
  return K.done()
}

// ---------- Tolkis: the harbour, the stone yard, the switchyard; the depot on Dansholmen ----------
const mast = (K, x, z, h = 7) => { K.add(cyl(.08, .13, h, 6), 0x5b666c, { x, y: PAVED, z }); K.b(0xf4f4f2, x, PAVED + h, z, 1.3, .16, .4) }
// a coaster at the quay: its hull a plan of points drawn up, lower amidships, the bridge aft, hatches and a crane
function coaster(K, x, z, ry) {
  const g = new THREE.Group(), P = [], b = (c, x, y, z, w, h, d, at) => P.push(part(box(w, h, d), c, { x, y, z, ...at }))
  const plan = (pts, c, y, h) => { const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, -v))); P.push(part(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), c, { y })) }
  const hull = k => [[-2.9 * k, 13], [-3.1 * k, 9], [-3.1 * k, -9], [-1.9 * k, -13], [0, -15.6], [1.9 * k, -13], [3.1 * k, -9], [3.1 * k, 9], [2.9 * k, 13]]
  plan(hull(.98), 0x8c2f26, -1.2, 1.4); plan(hull(1), 0x27435c, .2, 2); plan([[-2.6, -9.6], [-1.8, -12.8], [0, -15.4], [1.8, -12.8], [2.6, -9.6]], 0x27435c, 2.2, .9); plan(hull(.94), 0x7d5a44, 2.05, .2)
  for (const v of [-5.4, .6]) { b(0xc9c3b2, 0, 2.2, v, 4.6, .8, 5.2); for (const u of [-1.5, 0, 1.5]) b(0xa9a493, u, 3, v, .14, .1, 5.2) }
  b(0xf0eee6, 0, 2.2, 9.6, 5, 2.4, 5.2); b(0xf0eee6, 0, 4.6, 9.2, 4.4, 1.9, 3.8); b(0xf0eee6, 0, 6.5, 8.7, 5.6, 1.5, 2.4); b(0x2b3d49, 0, 6.9, 7.46, 5.2, .7, .08); b(0x2b3d49, 0, 5.2, 7.26, 3.8, .6, .08); b(0x27435c, 0, 8, 8.7, 5.8, .15, 2.6)
  b(0xd8632b, 0, 6.4, 11, 1.5, 2.9, 1.5); b(0xf0eee6, 0, 8.3, 11, 1.54, .5, 1.54); b(0x5b666c, 0, 8.1, 8.2, .12, 2.6, .12); b(0x5b666c, 0, 9.6, 8.2, 1.5, .1, .1)
  b(0xd9b04a, 2.2, 2.2, -2.4, .55, 3.4, .55); b(0xd9b04a, 0, 5.4, -2.4, 5, .32, .32, { rz: -.24 }); b(0xf0eee6, 0, 3.1, -12.6, .12, 2.4, .12)
  for (const s of [-1, 1]) for (let v = 6; v > -9; v -= 1.6) b(0xd9dad6, s * 2.95, 2.2, v, .05, .7, .05)
  g.add(mesh(merge(P))); g.position.set(x, -PAVED - 1.2, z); g.rotation.y = ry; K.own.add(g)
}
// a harbour crane on its rails: a portal, the cabin on it, a lattice jib out over the water
function quayCrane(K, x, z, turn) {
  const { b, add } = K, Y = PAVED, C = 0x2f6fa8
  for (const u of [-1.7, 1.7]) for (const v of [-1.7, 1.7]) { b(C, x + u, Y + .4, z + v, .36, 5, .36); b(DARK, x + u, Y, z + v, .5, .45, 1) }
  b(C, x, Y + 5.2, z, 4, .45, 4); add(cyl(.95, .95, .7, 14), 0x3d474c, { x, y: Y + 5.6, z })
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v = 0) => ({ x: x + u * c + v * s, z: z - u * s + v * c, ry: turn })
  add(box(3.4, 2.1, 2.2), 0xe9e6dc, { ...at(-.7), y: Y + 6.3 }); add(box(1.2, 1.3, 1.1), 0x33454f, { ...at(1.2, .8), y: Y + 6.6 }); add(box(1.4, 1.2, 2.4), 0x5b666c, { ...at(-2.9), y: Y + 6.5 })
  for (const v of [-.42, .42]) for (const [h0, dy] of [[7.4, 7.4], [8.2, 7.1]]) add(new THREE.BoxGeometry(12.6, .16, .16).rotateZ(Math.atan2(dy, 10.2)).translate(5.4, dy / 2, 0).rotateY(turn), C, { x: at(.4, v).x, z: at(.4, v).z, y: Y + h0 })
  add(box(.08, 9.6, .08), DARK, { ...at(10.7), y: Y + 5.2 }); add(box(1.2, .7, 1), 0xd9b04a, { ...at(10.7), y: Y + 4.6 })
}
function hamn() {
  const K = yardKit('hamn'), { b, add } = K, Y = PAVED, P = K.y.poly, R = rng(77)
  K.patch(P, ASPHALT, Y, 6)
  // the quay's wall down into the water, its edge, bollards and tyres
  for (let i = 10; i < 16; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [mx, mz] = at(.5)
    b(CONCRETE, mx, Y - 6, mz, L + .6, 6.12, .9, { ry }); b(0x6d5438, mx, Y + .1, mz, L + .4, .28, .34, { ry })
    if (i > 11 && i < 15) for (let t = 1.6; t < L; t += 3.4) { const [px, pz] = at(t / L), nx = (z1 - z0) / L, nz = -(x1 - x0) / L; if (Math.round(t / 3.4) % 2) add(cyl(.2, .26, .6, 8), DARK, { x: px - nx * .7, y: Y, z: pz - nz * .7 }); add(new THREE.TorusGeometry(.42, .17, 6, 10), 0x1d1f21, { x: px + nx * .52, y: Y - .7, z: pz + nz * .52, ry }) } }
  for (const u of [-27.6, -24.2]) b(0x55595c, u, Y, 20, .16, .09, 38)
  quayCrane(K, -25.9, 9, Math.PI * .97); quayCrane(K, -25.9, 27, Math.PI * 1.06); coaster(K, -33.6, 19.5, 0)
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
  sign(K, 'TOLKIS HAMN', 37, 1.8, Math.PI / 2, 7, '#27435c')
  fence(K, P, [42, 6.2], 4.6, [10, 11, 12, 13, 14, 15, 5, 6])
  return K.done()
}
function kiviaines() {
  const K = yardKit('kiviaines')
  K.patch(K.y.poly, GRAVEL, PAVED, 4)
  hall(K, 14, -4, 6.2, 10, 5.4, { wall: 0x8fa3ad, band: null, pitched: false, doors: 'w' })
  heap(K, -20.4, 3, 7, 6, ROCK, { seed: 41 }); lumps(K, -20.4, 3, 7, 6, ROCKS, { n: 56, size: 1.3, seed: 41 }); heap(K, -11, -4.4, 4.4, 3.8, STONE, { seed: 42 }); heap(K, -4.6, 6, 3.6, 3, SAND, { seed: 43 }); heap(K, 5.4, 5.4, 3.2, 2.6, FINE, { seed: 44 })
  crusher(K, 1.4, -5.6, Math.PI, { y: PAVED, reach: 5.6, rise: 4 }); digger(K, -10.4, 4.6, 2.8)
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
  b(0xf2c21f, 11.02, Y + 1.1, -2.6, .06, .7, .8); sign(K, 'ELSTATION', 8.4, 6.6, Math.PI / 2 - .5, 4.4, '#5b3a86')
  fence(K, K.y.poly, [11, 1], 2.9)
  return K.done()
}
// the depot: the long store, three bunkers under grass, the guard's hut with its boom, a watchtower and two fences
function forrad() {
  const K = yardKit('forrad'), { b, add } = K, Y = PAVED, OLIVE = 0x6b7355, P = K.y.poly
  K.patch(P, ASPHALT, Y, 4); K.patch([[-15.2, 5.4], [1.8, 5.4], [1.8, 13.4], [-13.7, 13.4], [-15.2, 9.6]], GRASS, Y + .05)
  b(0x8b8880, 8.2, Y - .1, .4, 9, .5, 21); b(OLIVE, 8.2, Y, .4, 8.6, 4.4, 20.6); add(new THREE.CylinderGeometry(5.6, 5.6, 21, 20, 1, false, Math.PI / 2 - .88, 1.76).rotateX(-Math.PI / 2), 0x4c5441, { x: 8.2, y: Y + .8, z: .4 })
  for (let i = 0; i < 4; i++) { b(0x3f4637, 3.86, Y, -7 + i * 5, .1, 3.2, 3); for (const y of [1, 2]) b(0x353b2f, 3.8, Y + y, -7 + i * 5, .06, .07, 3) } for (let v = -9; v < 10.6; v += 1.6) b(0x5f664b, 3.88, Y, v, .06, 4.3, .12)
  for (const u of [-11.4, -6, -.9]) { add(new THREE.SphereGeometry(3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(.92, .95, 1.25), 0x6f9150, { x: u, y: Y - .1, z: 9.6 }); b(CONCRETE, u, Y, 6.5, 3.6, 2.7, .7); b(0x4a5240, u, Y, 6.12, 1.9, 2, .12); b(0x9d998f, u, Y, 5.4, 3, .1, 2.2); add(cyl(.14, .14, .9, 8), DARK, { x: u, y: Y + 2.5, z: 10 }) }
  hut(K, -3, -9.6, Math.PI, OLIVE); b(0xf1efe8, -11.9, Y, -10.8, .34, 1.3, .34); for (let i = 0; i < 6; i++) b(i % 2 ? 0xf1efe8 : 0xc0392b, -11.2 + i * .85, Y + 1.05, -10.8, .86, .16, .14)
  for (const u of [-14.6, -12.6]) for (const v of [-3.4, -1.4]) b(0x6d5438, u, Y, v, .2, 6, .2); b(OLIVE, -13.6, Y + 6, -2.4, 2.8, 1, 2.8); for (const u of [-14.9, -12.3]) for (const v of [-3.7, -1.1]) b(OLIVE, u, Y + 7, v, .16, 1.1, .16); add(cone(2.3, 1.1, 4), 0x4c5441, { x: -13.6, y: Y + 8.1, z: -2.4, ry: Math.PI / 4 }); for (let i = 0; i < 10; i++) b(0x6d5438, -12.4, Y + .4 + i * .58, -2.4, .06, .08, .7)
  b(0xf0f0ee, .9, Y, -10.6, .14, 7.4, .14); b(0xffffff, 1.95, Y + 5.9, -10.6, 2, 1.2, .06); b(0x1d4f9c, 1.95, Y + 6.35, -10.6, 2.02, .3, .08); b(0x1d4f9c, 1.7, Y + 5.88, -10.6, .3, 1.24, .08)
  for (const [i, c] of [[0, 0x7a6a48], [1, OLIVE], [2, OLIVE]]) for (let y = 0; y < 2 - (i === 2); y++) b(c, -12.8 + i * 1.9, Y + y * .95, 2.6, 1.6, .9, 1.2)
  mast(K, 13.8, -8.4, 7); mast(K, 13.6, 10.6, 7); mast(K, -8, 4.4, 7)
  sign(K, 'FÖRRÅD 7', -14.2, -11.2, Math.PI, 3.4, '#4a5240')
  fence(K, P, [-9, -12.4], 3.4); fence(K, P.map(([u, v]) => [u * .955, v * .94]), [-9, -11.7], 3.4, [1, 2, 3, 4])
  return K.done()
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
  for (let i = 0; i <= 3; i++) b(LINE, 1.4 + i * 1.9, Y + .01, 6, .1, .02, 3.4)
  car(b, 2.35, 6, 0, 0xa8322a); car(b, 6.15, 6, Math.PI, 0x3f5c7a)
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
if (CITY === 'b') {
  Object.assign(MODELS, { hamn, kiviaines, elstation, forrad })
  for (const [id, o] of LOTS) if (o.type === 'burgare') MODELS[id] = () => burgare(o)
}
if (CITY === 'b') Object.assign(MODELS, { norrsken, krossus, krossus2, asfalt, langmalm })
