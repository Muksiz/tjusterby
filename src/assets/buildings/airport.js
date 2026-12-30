// Helsingfors–Tjusterby flygplats: its terminal, its control tower, its hangar with the flying club's little plane, and what stands about
// on the apron. Each in a frame of its own: x along the runway, -z towards it (the airside), +z towards the car park (the
// landside), standing on y = 0. Where they stand: world/airportsite.js.
import * as THREE from 'three/webgpu'
import { MAT, box, cyl, merge, mesh, part, signMesh } from '../../world/kit.js'

const white = 0xf0f2f2, pale = 0xd9dee0, grey = 0x8f989d, dark = 0x3c444a, frame = 0x2c3338, timber = 0xb98a5a, slat = 0x9a6f45, blue = 0x2f6fb3, concrete = 0xb9bab4, yellow = 0xe8b830
const { PI, cos, sin, hypot, atan2, sqrt } = Math

// a beam of w × h from a to b
function beam(a, b, w, h, color) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), g = new THREE.BoxGeometry(l, h, w)
  g.rotateZ(atan2(d[1], hypot(d[0], d[2]))); g.rotateY(-atan2(d[2], d[0]))
  return part(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color)
}
// a sheet through the points of P ([z, y]), w wide along x and t thick
const vault = (P, w, t, color, lift = 0) => P.slice(1).map((q, i) => {
  const p = P[i], l = hypot(q[0] - p[0], q[1] - p[1]) + .06
  return part(new THREE.BoxGeometry(w, t, l).rotateX(-atan2(q[1] - p[1], q[0] - p[0])).translate(0, (p[1] + q[1]) / 2 + lift, (p[0] + q[0]) / 2), color)
})

// ---------- the terminal ----------
export const TERMINAL = { w: 84, front: 8, back: -8, gates: [-19, 19] }
// its roof: one long wave, low over the apron, high over the hall, and far out over the drive at the front
const WAVE = Array.from({ length: 13 }, (_, i) => { const z = -10.4 + i * 1.95, k = (z + 10.4) / 23.4; return [z, 7.1 + 3.3 * sin(PI * Math.min(1, k * 1.12) ** 1.15) - .5 * k] })
const roofAt = z => { const i = Math.max(1, WAVE.findIndex(p => p[0] >= z)), a = WAVE[i - 1], b = WAVE[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) }

export function terminal() {
  const g = new THREE.Group(), { w, front, back, gates } = TERMINAL, h = w / 2
  const P = [
    part(box(w + 2, .3, 18.4), concrete, {}), ...vault(WAVE, w + 6, .34, white, .3), ...vault(WAVE, w + 5.4, .16, timber, .06),
    // the ends: dark cladding with timber battens
    ...[-1, 1].flatMap(s => [part(box(.4, 7.2, 15.6), dark, { x: s * h }), ...Array.from({ length: 13 }, (_, i) => part(box(.18, 7, .3), slat, { x: s * (h + .26), y: .3, z: -7 + i * 1.17 })), ...[-6, -2, 2, 6].map(z => part(box(.4, Math.min(roofAt(z - 2), roofAt(z + 2)) - 6.95, 4), dark, { x: s * h, y: 7, z }))]),
    // the airside below: the baggage hall, its doors, and the offices' wall over it
    part(box(w - .8, 3.1, .5), pale, { y: .3, z: back + .2 }), part(box(w - .6, .35, .7), blue, { y: 3.35, z: back + .15 }), ...Array.from({ length: 9 }, (_, i) => part(box(4.2, 2.6, .2), i % 3 === 1 ? grey : dark, { x: -36 + i * 9, y: .3, z: back - .1 })),
    // the front: a low wall, and the wall over the glass up to the roof
    part(box(w - .8, .5, .4), grey, { y: .3, z: front - .2 }), part(box(w - .8, roofAt(front) - 7.2, .3), white, { y: 7.3, z: front - .3 }), part(box(w - .8, roofAt(back) - 6.4, .3), white, { y: 6.6, z: back + .3 }),
  ]
  // the glazing bars, front and back
  for (let i = 0; i <= 28; i++) { const x = -h + .5 + i * (w - 1) / 28; P.push(part(box(.16, 6.6, .3), frame, { x, y: .7, z: front }), part(box(.16, 3, .3), frame, { x, y: 3.7, z: back })) }
  for (const y of [3.3, 5.4]) P.push(part(box(w - .8, .14, .28), frame, { y, z: front })); P.push(part(box(w - .8, .12, .28), frame, { y: 5.2, z: back }))
  // the masts under the canopy, each a slanted pair from one foot
  for (let i = 0; i < 7; i++) { const x = -36 + i * 12; P.push(beam([x, .3, 11.2], [x - 2.4, roofAt(11.6), 11.6], .26, .26, frame), beam([x, .3, 11.2], [x + 2.4, roofAt(11.6), 11.6], .26, .26, frame), part(cyl(.32, .4, .5, 8), concrete, { x, y: .1, z: 11.2 })) }
  // the ways in: a box of glass with a yellow band, a mat, and a bench and a bin beside it
  for (const x of [-20, 6, 28]) P.push(part(box(6.4, .3, 3), yellow, { x, y: 3.1, z: front + 1.3 }), ...[-3.1, -1, 1, 3.1].map(u => part(box(.16, 2.9, .16), frame, { x: x + u, y: .3, z: front + 2.7 })), part(box(5, .04, 2), dark, { x, y: .3, z: front + 3.6 }), part(box(3, .1, .7), timber, { x: x + 6, y: .8, z: front + 1 }), ...[-1.2, 1.2].map(u => part(box(.12, .5, .6), frame, { x: x + 6 + u, y: .3, z: front + 1 })), part(cyl(.3, .26, 1, 8), dark, { x: x + 8.4, y: .3, z: front + 1 }))
  // on the roof: a row of rooflights along its crown, the plant room and its pipes
  for (let i = 0; i < 11; i++) { const x = -40 + i * 8; if (Math.abs(x + 24) > 8) P.push(part(box(4.6, .5, 2.4), pale, { x, y: roofAt(1) + .25, z: 1 }), part(box(4.2, .1, 2), 0x4f6673, { x, y: roofAt(1) + .72, z: 1 })) }
  for (let i = 0; i < 22; i++) for (const p of [3, 9]) P.push(part(box(.12, .1, 7.6).rotateX(-atan2(WAVE[p + 2][1] - WAVE[p - 1][1], WAVE[p + 2][0] - WAVE[p - 1][0])), pale, { x: -42 + i * 4, y: (WAVE[p + 2][1] + WAVE[p - 1][1]) / 2 + (p === 3 ? .75 : .62), z: (WAVE[p + 2][0] + WAVE[p - 1][0]) / 2 }))
  P.push(part(box(12, 1.4, 4), pale, { x: -24, y: roofAt(0) + .3 }), ...[-28, -24, -20].map(x => part(cyl(.5, .5, .7, 10), grey, { x, y: roofAt(0) + 1.7 })))
  // the low wing to the west: the fire station's two red doors
  P.push(part(box(12, 5, 11), pale, { x: h + 6.4, z: 0 }), part(box(12.6, .4, 11.6), white, { x: h + 6.4, y: 5 }), ...[-2.8, 2.8].map(u => part(box(4.4, 3.8, .2), 0xb8261e, { x: h + 6.4 + u, z: -5.55 })), ...[-3, 0, 3].map(u => part(box(1.8, 1.2, .2), frame, { x: h + 6.4 + u, y: 2.2, z: 5.55 })))
  g.add(mesh(merge(P)))
  const glass = [part(box(w - 1, 6.4, .12), 0xffffff, { y: .8, z: front - .05 }), part(box(w - 1, 2.8, .12), 0xffffff, { y: 3.8, z: back + .05 }), ...[-20, 6, 28].flatMap(x => [part(box(6.2, 2.7, .08), 0xffffff, { x, y: .35, z: front + 2.75 }), ...[-3.1, 3.1].map(u => part(box(.08, 2.7, 2.6), 0xffffff, { x: x + u, y: .35, z: front + 1.35 }))])]
  g.add(mesh(merge(glass), MAT.glass, { shadow: false }))
  // a bridge to each gate: from the hall out to a turning drum, and down along the plane's left side to its door
  const B = []
  for (const x of gates) {
    const a = [x + 9, 4.6, back - 2.4], b = [x + 2.6, 2.9, back - 7.3]
    B.push(part(box(2.8, 2.7, 2.6), white, { x: a[0], y: 3.3, z: back - 1 }), part(cyl(1.8, 1.8, 3, 14), white, { x: a[0], y: 3.1, z: a[2] }), part(cyl(1.95, 1.95, .25, 14), blue, { x: a[0], y: 6.1, z: a[2] }), part(cyl(.5, .6, 3.1, 8), grey, { x: a[0], z: a[2] }),
      beam(a, b, 2.3, 2.5, white), beam([a[0], a[1] + 1.32, a[2]], [b[0], b[1] + 1.32, b[2]], 2.4, .16, blue), part(box(2.6, 2.7, 2.5), pale, { x: b[0], y: b[1] - 1.35, z: b[2] }), part(box(.5, 2.4, 2.2), dark, { x: b[0] - 1.2, y: b[1] - 1.2, z: b[2] }),
      part(box(.4, b[1] - 1.3, .4), grey, { x: b[0] + 1.6, y: .1, z: b[2] + 1.4 }), part(box(2.6, .3, .5), grey, { x: b[0] + 1.6, y: .5, z: b[2] + 1.4 }), ...[-1.1, 1.1].map(u => part(cyl(.42, .42, .4, 10).rotateX(PI / 2), dark, { x: b[0] + 1.6 + u, y: .42, z: b[2] + 1.4 })))
  }
  g.add(mesh(merge(B)))
  // its name over the drive and towards the runway
  const say = (z, a, y) => { const s = signMesh('HELSINGFORS–TJUSTERBY FLYGPLATS', 44, 2.1, { w: 1024, h: 48, bg: '#2f6fb3', fg: '#ffffff', font: '700 36px Rubik, sans-serif' }); s.position.set(0, y, z); s.rotation.y = a; g.add(s) }
  say(13.3, 0, roofAt(12.6) + .55); say(-10.9, PI, roofAt(-10.2) + .75)
  return g
}

// ---------- the control tower ----------
export function tower() {
  const g = new THREE.Group(), n = 10, ring = (r, y, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return s(cos(a) * r, y, sin(a) * r, a) })
  g.add(mesh(merge([
    part(box(11, 4.4, 9), pale, { x: 1, z: 1 }), part(box(11.6, .4, 9.6), white, { x: 1, y: 4.4, z: 1 }), part(box(1.8, 2.8, .2), blue, { x: 3, z: 5.55 }), ...[-3, -.6, 5.4].map(x => part(box(1.6, 1.3, .2), frame, { x, y: 1.8, z: 5.55 })),
    // the shaft, its windows up one side
    part(cyl(2, 2.7, 23, n), white), part(cyl(2.12, 2.16, .5, n), blue, { y: 21 }), ...Array.from({ length: 5 }, (_, i) => part(box(.5, 1.5, .3), frame, { y: 6 + i * 3, z: 2.5 - i * .1 })),
    // the deck with its rail, the cab's floor and its leaning glazing bars, the roof with its mast and radar
    part(cyl(5, 3, 1.6, n), pale, { y: 22 }), part(cyl(5.2, 5.2, .3, n), dark, { y: 23.6 }), part(cyl(3.9, 3.8, .9, n), dark, { y: 23.9 }),
    ...ring(1, 0, (x, y, z) => beam([x * 5.05, 24.9, z * 5.05], [x * 5.05, 23.9, z * 5.05], .08, .08, frame)), part(new THREE.TorusGeometry(5.05, .05, 5, n * 2).rotateX(PI / 2), frame, { y: 24.9 }),
    ...ring(1, 0, (x, y, z) => beam([x * 3.85, 24.8, z * 3.85], [x * 4.6, 27.8, z * 4.6], .14, .14, frame)),
    part(cyl(5.2, 5, .5, n), white, { y: 27.8 }), part(cyl(3.2, 3.6, .5, n), pale, { y: 28.3 }), part(cyl(.08, .12, 4.4, 6), grey, { x: -1.4, y: 28.8 }), part(cyl(.05, .05, 3, 5), 0xb8261e, { x: 1.8, y: 28.8, z: 1 }), part(cyl(.3, .4, 1, 8), grey, { x: .8, y: 28.8, z: -.8 }), part(box(3.2, .8, .25), white, { x: .8, y: 29.8, z: -.8, ry: .6 }),
  ])))
  g.add(mesh(merge([part(cyl(4.5, 3.8, 3, n), 0xffffff, { y: 24.8 })]), MAT.glass, { shadow: false }))
  return g
}

// ---------- the hangar ----------
const ARCH = { r: 13, h: 10.4, deep: 28, open: 5 }
const archY = x => ARCH.h * sqrt(Math.max(0, 1 - (x / ARCH.r) ** 2))
// an upright sheet from x0 to x1 at z, from y0 up to the arch, seen from both sides
function leaf(x0, x1, z, color, y0 = 0, drop = .2) {
  const q = (x, y) => [x, y, z], in_ = p => [p[0], p[1], z - .1], a = q(x0, y0), b = q(x1, y0), c = q(x1, Math.max(y0, archY(x1) - drop)), d = q(x0, Math.max(y0, archY(x0) - drop)), geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d, ...in_(b), ...in_(a), ...in_(c), ...in_(c), ...in_(a), ...in_(d)], 3)); geo.computeVertexNormals()
  return part(geo, color)
}
export function hangar() {
  const { r, h, deep, open } = ARCH, g = new THREE.Group(), z0 = -deep / 2, n = 16, at = i => { const a = PI * i / n; return [-cos(a) * r, sin(a) * h] }
  const P = [part(box(2 * r - .4, .12, deep - .4), 0x7d8286, {}), part(box(.5, .9, deep), concrete, { x: -r }), part(box(.5, .9, deep), concrete, { x: r })]
  // the shell, plate by plate, with a rib every few metres and rooflights along its shoulders
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), l = hypot(q[0] - p[0], q[1] - p[1]) + .08, a = atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    P.push(part(new THREE.BoxGeometry(l, .22, deep).rotateZ(a).translate(m[0], m[1], 0), i % 2 ? 0xc3cbcf : 0xb9c2c7))
    for (let k = 0; k <= 5; k++) P.push(part(new THREE.BoxGeometry(l + .06, .3, .3).rotateZ(a).translate(m[0] - sin(a) * .16, m[1] + cos(a) * .16, z0 + .15 + k * (deep - .3) / 5), k % 5 ? 0x98a3a9 : blue))
    if (i === 4 || i === 11) for (let k = 0; k < 5; k++) P.push(part(new THREE.BoxGeometry(l - .5, .3, 3.2).rotateZ(a).translate(m[0], m[1], z0 + 2.95 + k * 5.54), 0xe4eef2))
  }
  // the back, and the front: its doors slid apart, the leaves one behind the other on their rail, a lintel over the opening
  for (let i = 0; i < 8; i++) P.push(leaf(-r + .1 + i * 3.225, -r + .1 + (i + 1) * 3.225, -z0 - .3, i % 2 ? 0x9aa5ab : 0xa4aeb4))
  for (const s of [-1, 1]) for (const [i, [a, b]] of [[open, 7.7], [7.7, 10.4], [10.4, r - .1]].entries()) P.push(leaf(s < 0 ? -b : a, s < 0 ? -a : b, z0 + .3 + (i % 2) * .3, i % 2 ? 0x8d989e : 0xa7b1b6), part(box(.12, Math.min(archY(b), 7), .1), 0x7a858b, { x: s * b, z: z0 + .1 }))
  P.push(leaf(-open, 0, z0 + .4, 0xa7b1b6, 7.2), leaf(0, open, z0 + .4, 0xa7b1b6, 7.2), part(box(18.4, .4, .7), blue, { y: 7, z: z0 + .2 }), part(box(2 * r, .06, .8), 0x4a5055, { y: .1, z: z0 + .4 }))
  // inside, by the opening: a workbench, a tool chest, drums and steps
  P.push(part(box(5, 1, 1), slat, { x: -7.5, z: 11 }), part(box(1.2, 1.3, .7), 0xb8261e, { x: -3.4, z: 11.2 }), ...[0, 1, 2].map(i => part(cyl(.34, .34, 1, 10), [blue, 0xb8261e, blue][i], { x: 8 + i * .8, z: 11 })), part(box(1.2, 2, 1.6), yellow, { x: 6, z: 6 }))
  // the club's office along its west side
  P.push(part(box(5.4, 3.6, 18), pale, { x: -r - 2.6, z: 2 }), part(box(5.9, .3, 18.6), dark, { x: -r - 2.6, y: 3.6, z: 2 }), ...[-4, 0, 4, 8].map(z => part(box(.2, 1.3, 2.2), frame, { x: -r - 5.35, y: 1.3, z })), part(box(1.2, 2.2, .2), blue, { x: -r - 2.6, z: -7.1 }))
  g.add(mesh(merge(P)))
  const s = signMesh('TJUSTERBY FLYGKLUBB', 11, 1.3, { w: 512, h: 60, bg: '#2f6fb3', fg: '#ffffff', font: '700 40px Rubik, sans-serif' }); s.position.set(0, 8.15, z0 - .02); s.rotation.y = PI; g.add(s)
  return g
}

// the flying club's little high-winged plane, nose towards +x, on its three wheels
export function clubPlane() {
  const red = 0xc0332b
  return mesh(merge([
    part(cyl(.62, .5, 1.5, 10).rotateZ(-PI / 2), red, { x: 1.6, y: 1.35 }), part(box(2, 1.15, 1.15), white, { x: 0, y: .8 }), part(box(1.5, .62, 1.05), 0x27343c, { x: .05, y: 1.92 }), part(cyl(.18, .55, 3.6, 8).rotateZ(PI / 2), white, { x: -2.8, y: 1.45 }),
    part(box(1.35, .14, 9.4), white, { x: .1, y: 2.5 }), ...[-1, 1].flatMap(s => [part(box(1.35, .15, .9), red, { x: .1, y: 2.5, z: s * 4.4 }), beam([.1, .95, s * .55], [.1, 2.5, s * 2.7], .1, .1, grey), part(cyl(.3, .3, .2, 10).rotateX(PI / 2), 0x202326, { x: -.35, y: .3, z: s * 1.1 }), beam([-.3, .9, s * .5], [-.35, .3, s * 1.05], .1, .1, grey)]),
    part(box(.9, .1, 3), white, { x: -4.2, y: 1.6 }), part(box(.9, 1.5, .12), red, { x: -4.35, y: 1.6 }), part(cyl(.26, .26, .18, 10).rotateX(PI / 2), 0x202326, { x: 1.7, y: .26 }), beam([1.6, .9, 0], [1.7, .3, 0], .1, .1, grey),
    part(new THREE.ConeGeometry(.2, .4, 8).rotateZ(-PI / 2), grey, { x: 2.5, y: 1.35 }), part(box(.06, 2, .16), dark, { x: 2.45, y: .35, z: 0, rx: 0 }),
  ]))
}

// a baggage tug with its two carts, along x
export function baggageTrain() {
  const cart = x => [part(box(2.2, .16, 1.3), dark, { x, y: .4 }), ...[-.7, .7].flatMap(u => [-.6, .6].map(v => part(cyl(.2, .2, .14, 8).rotateX(PI / 2), 0x202326, { x: x + u, y: .2, z: v }))), ...[[-.6, .1, 0x7a3b3b], [.1, -.2, 0x34506e], [.65, .2, 0x4a4a3c], [-.1, .35, 0x8a7a4a]].map(([u, v, c], i) => part(box(.62, .42, .4), c, { x: x + u, y: .56 + (i === 3 ? .42 : 0), z: v })), part(box(1.2, .06, .06), grey, { x: x + 1.6, y: .4 })]
  return merge([...cart(-2.9), ...cart(-5.9), part(box(1.9, .6, 1.1), yellow, { y: .35 }), part(box(.7, .5, .9), dark, { x: -.4, y: .95 }), ...[-.6, .6].flatMap(u => [-.5, .5].map(v => part(cyl(.26, .26, .2, 8).rotateX(PI / 2), 0x202326, { x: u, y: .26, z: v })))])
}

export const lampPost = (x, z) => [part(cyl(.1, .14, 6.4, 6), grey, { x, z }), ...[-1, 1].flatMap(s => [part(box(1.1, .08, .1), grey, { x: x + s * .55, y: 6.3, z }), part(box(.7, .12, .3), pale, { x: x + s * 1.2, y: 6.24, z })])]
