// A clinker-built rowboat at anchor, bow along +x, waterline at y = 0: planked hull, ribs and floor boards, thwarts
// (their tops at y = .55, at x = -1.4 and .6, where the anglers sit), oars in their rowlocks, a small outboard, and
// the fishing things in the bottom. The floor stays above the water, which would otherwise show inside. With rowing,
// out on the water instead: no oars shipped and no anchor line (the rower's oars are oar(), in the rowlocks, ROWLOCK).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, ball, cone, mesh } from '../../world/kit.js'
import { rod } from './hull.js'

export const LIVERIES = [
  { planks: [0xe9e4d8, 0xdcd5c5, 0x2b5d8a], rail: 0x6b4a2a, inside: 0xb98a5a },
  { planks: [0x8a5a32, 0x9a6a3c, 0x5e3c20], rail: 0x3f2a18, inside: 0xc59a66 },
]
// the hull at stations from the transom to the stem: x, half beam, the gunwale's height, the keel's
const STATIONS = [[-2.6, .72, .66, -.2], [-1.8, .94, .59, -.36], [-.7, 1.05, .55, -.44], [.6, 1.02, .56, -.44], [1.7, .8, .64, -.36], [2.5, .44, .76, -.22], [3.05, .02, .92, .05]]
const WOOD = 0xc9a06a, DARK = 0x2b2b2e, STEEL = 0x9aa0a4
const FLOOR = .14
// the rowlocks' pins when rowing, either side at z = ±ROWLOCK.z: just aft of the forward thwart, where the rower (facing
// aft) reaches the handles. At anchor they are further aft, at x = -.3
export const ROWLOCK = { x: .05, y: .68, z: 1 }

// a station's side from the gunwale down to the keel: [y, z] at four heights
const side = ([, b, s, k]) => [[s, b], [s * .35, b * .96], [k * .6, b * .72], [k, b * .16]]
function quad(a, b, c, d) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
  g.computeVertexNormals()
  return g
}
// the half beam inside the boat at x, at height y
function inner(x, y) {
  let i = 0
  while (i < STATIONS.length - 2 && x > STATIONS[i + 1][0]) i++
  const [a, b] = [STATIONS[i], STATIONS[i + 1]], t = (x - a[0]) / (b[0] - a[0])
  const beam = a[1] + (b[1] - a[1]) * t, sheer = a[2] + (b[2] - a[2]) * t
  return beam * (.9 + .06 * Math.min(1, Math.max(0, y / sheer))) - .03
}

function hullParts({ planks, rail, inside }) {
  const parts = []
  for (let i = 0; i < STATIONS.length - 1; i++) {
    const a = STATIONS[i], b = STATIONS[i + 1], A = side(a), B = side(b)
    for (const s of [-1, 1]) {
      const at = (st, [y, z], k = 1) => [st[0], y, s * z * k]
      const face = (p, q, r, t) => s > 0 ? quad(p, q, r, t) : quad(t, r, q, p)
      // outside, a strake a band, each lapping the one below
      for (let j = 0; j < 3; j++) {
        parts.push(part(face(at(a, A[j]), at(a, A[j + 1], .97), at(b, B[j + 1], .97), at(b, B[j])), planks[j]))
      }
      // the inside of the planking, down to the floor
      const low = st => [FLOOR, inner(st[0], FLOOR)]
      parts.push(part(face(at(b, [b[2], b[1]], .9), at(b, low(b)), at(a, low(a)), at(a, [a[2], a[1]], .9)), inside))
      // the gunwale, and the rubbing strake under it
      parts.push(rod([a[0], a[2], s * a[1] * .96], [b[0], b[2], s * b[1] * .96], .065, rail))
      parts.push(rod([a[0], a[2] - .15, s * a[1] * 1.01], [b[0], b[2] - .15, s * b[1] * 1.01], .025, rail))
    }
    // the floor boards, three abreast with dark seams
    const wa = inner(a[0], FLOOR), wb = inner(b[0], FLOOR)
    for (const [from, to] of [[-.98, -.36], [-.31, .31], [.36, .98]]) {
      parts.push(part(quad([a[0], FLOOR + .01, from * wa], [a[0], FLOOR + .01, to * wa], [b[0], FLOOR + .01, to * wb], [b[0], FLOOR + .01, from * wb]), WOOD))
    }
    parts.push(part(quad([a[0], FLOOR, -wa], [a[0], FLOOR, wa], [b[0], FLOOR, wb], [b[0], FLOOR, -wb]), 0x4a321d))
  }
  // the transom across the stern, outside and in
  const t = STATIONS[0], T = side(t)
  for (let j = 0; j < 3; j++) {
    parts.push(part(quad([t[0], T[j][0], -T[j][1]], [t[0], T[j + 1][0], -T[j + 1][1]], [t[0], T[j + 1][0], T[j + 1][1]], [t[0], T[j][0], T[j][1]]), planks[j]))
  }
  parts.push(part(box(.09, t[2] - FLOOR, t[1] * 1.8), inside, { x: t[0] + .06, y: FLOOR }))
  parts.push(rod([t[0], t[2], -t[1]], [t[0], t[2], t[1]], .065, rail))
  // the stem post
  parts.push(rod([2.75, -.1, 0], [3.1, 1.04, 0], .07, rail))
  return parts
}

export function rowboat(i = 0, rowing = false) {
  const C = LIVERIES[i % LIVERIES.length], parts = hullParts(C)
  // ribs up the sides
  for (const x of [-2.1, -.9, -.2, 1.2, 2]) {
    for (const s of [-1, 1]) parts.push(rod([x, FLOOR, s * inner(x, FLOOR)], [x, .56, s * inner(x, .56)], .032, C.rail))
  }
  // the thwarts, a stern seat and a small deck in the bow
  for (const x of [-1.4, .6]) parts.push(part(box(.42, .09, inner(x, .5) * 2), WOOD, { x, y: .46 }))
  parts.push(part(box(.42, .08, inner(-2.3, .5) * 2), WOOD, { x: -2.3, y: .46 }))
  parts.push(part(quad([2.2, .66, -.55], [2.2, .66, .55], [3, .88, .04], [3, .88, -.04]), C.inside))
  // oars shipped along the sides, their blades aft (not when rowing), and the rowlocks they lie in
  const lx = rowing ? ROWLOCK.x : -.3
  for (const s of [-1, 1]) {
    if (!rowing) {
      parts.push(rod([-1.9, .66, s * .76], [1.55, .7, s * .72], .035, WOOD))
      parts.push(part(box(.62, .035, .2), C.planks[2], { x: -2.15, y: .65, z: s * .76 }))
    }
    parts.push(part(cyl(.07, .07, .13, 8), STEEL, { x: lx, y: .57, z: s * ROWLOCK.z }))
    if (!rowing) parts.push(rod([lx, ROWLOCK.y, s * ROWLOCK.z], [lx, ROWLOCK.y, s * .74], .022, STEEL))
  }
  // a small outboard on the transom
  parts.push(
    part(box(.34, .34, .36), 0x2f3b46, { x: -2.83, y: .66 }),
    part(box(.36, .07, .38), 0xe34923, { x: -2.83, y: .9 }),
    part(box(.12, .95, .1), DARK, { x: -2.78, y: -.28 }),
    part(box(.16, .2, .26), DARK, { x: -2.72, y: .5 }),
    rod([-2.66, .86, 0], [-2.1, .9, .18], .028, DARK),
  )
  // in the bottom: a bucket with the catch, two fish beside it, a tackle box, an orange life vest, a coil of rope
  parts.push(
    part(cyl(.17, .14, .3, 10), STEEL, { x: -.55, y: FLOOR, z: .45 }),
    part(cyl(.145, .145, .02, 10), 0x3f6f7a, { x: -.55, y: FLOOR + .28, z: .45 }),
    ...[[-.2, -.38, .3], [.05, -.55, -.2]].flatMap(([x, z, ry]) => [
      part(ball(.1, 1), 0x8fa3ad, { x, y: FLOOR + .07, z, sx: 2.1, sy: .6, ry }),
      part(cone(.09, .14, 4), 0x6f858f, { x: x - .27 * Math.cos(ry), y: FLOOR + .07, z: z + .27 * Math.sin(ry), rz: -Math.PI / 2, ry }),
    ]),
    part(box(.5, .22, .3), 0x2f6fb3, { x: 1.35, y: FLOOR, z: -.3 }),
    part(box(.52, .05, .32), 0xeee7d7, { x: 1.35, y: FLOOR + .22, z: -.3 }),
    part(box(.34, .12, .46), 0xf06a1e, { x: 1.4, y: FLOOR, z: .28 }),
    part(box(.36, .13, .07), 0xf2f0e8, { x: 1.4, y: FLOOR, z: .28 }),
    ...[.2, .15, .1].map((r, k) => part(new THREE.TorusGeometry(r, .028, 5, 14).rotateX(Math.PI / 2), 0xd9c9a0, { x: 2.05, y: FLOOR + .05 + k * .04 })),
  )
  // the anchor line over the bow
  if (!rowing) parts.push(rod([2.05, FLOOR + .1, 0], [3.05, .95, 0], .018, 0xd9c9a0), rod([3.05, .95, 0], [4, -.1, 0], .018, 0xd9c9a0))
  const m = mesh(merge(parts))
  m.name = 'rowboat'
  return m
}

// an oar for the rowboat's rowlock on side s (z = s), pivoting there: the loom runs out along s·z from the handle,
// `inboard` inside, to the blade, in the livery's dark plank colour
export function oar(i = 0, s = 1, inboard = .85) {
  const C = LIVERIES[i % LIVERIES.length]
  const m = mesh(merge([
    rod([0, 0, -s * inboard], [0, 0, s * 2.35], .035, WOOD),
    part(cyl(.045, .045, .3, 6), 0x6b4a2a, { y: 0, z: -s * (inboard - .15), rx: Math.PI / 2 }),
    part(box(.2, .035, .62), C.planks[2], { z: s * 2.5 }),
  ]))
  m.name = 'oar'
  return m
}
