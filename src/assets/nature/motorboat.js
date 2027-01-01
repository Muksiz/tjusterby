// The motor boat: a Nordic cabin cruiser, bow along +x, waterline at y = 0. A planing hull with a rising sheer, an open
// cockpit with benches behind the wheelhouse, and an outboard between its bathing platforms. One mesh (world/nature.js
// sails a few of them round the islands); its hull's lines are shaped with hull.js.
import * as THREE from 'three/webgpu'
import { clamp, lerp } from '../../world/geo.js'
import { part, merge, box, cyl, ball, instanced, mesh } from '../../world/kit.js'
import { block, deck, rod, sheet, shell } from './hull.js'

const NAVY = 0x204c76, WHITE = 0xfffcf2, CREAM = 0xf1ead9, GLASS = 0x48839c, SCREEN = 0x78b5c9, BLACK = 0x243341, BOTTOM = 0x25394a
const STEEL = 0xc1ced0, TEAK = 0xb97948, SEAM = 0x8a5733, ORANGE = 0xf45c21, RUBBER = 0x2b3138
const STERN = -3, N = 18
const turned = Math.PI / 2

// a line round the hull from the stern to the stem, at x tip: beam wide amidships, y(k) high, fuller bows the higher p is
const line = (tip, beam, p, y) => Array.from({ length: N + 1 }, (_, i) => {
  const k = i / N, x = lerp(STERN, tip, k), t = clamp((k - .3) / .7, 0, 1), aft = 1 - .07 * (1 - clamp(k / .3, 0, 1)) ** 2
  return [x, y(k), i === N ? 0 : beam * aft * Math.pow(1 - t ** p, .8)]
})
const sheer = k => .8 + .3 * k ** 2.4
const between = (a, b, k) => a.map((q, i) => q.map((v, j) => lerp(v, b[i][j], k)))

// the engine: its cowling with a red stripe, the leg, the propeller
function outboard() {
  const x = -3.34, at = (profile, half, color) => block(profile.map(([u, y]) => [x + u, y]), half, color)
  const parts = [
    at([[-.34, .82], [.2, .82], [.24, 1.02], [-.4, 1.02]], (_, y) => .22 + (y - .82) * .3, BLACK),
    at([[-.4, 1.02], [.24, 1.02], [.24, 1.09], [-.41, 1.09]], .285, 0xe34923),
    at([[-.41, 1.09], [.24, 1.09], [.2, 1.27], [.02, 1.4], [-.25, 1.4], [-.38, 1.29]], (_, y) => .28 - (y - 1.09) * .32, BLACK),
    at([[-.18, -.42], [.08, -.42], [.13, .82], [-.2, .82]], .085, BLACK),
    at([[-.5, .02], [.12, .02], [.12, .06], [-.5, .06]], .17, BLACK),
    at([[-.12, -.72], [.02, -.72], [.08, -.42], [-.18, -.42]], .03, BLACK),
    part(cyl(.05, .09, .46, 10), BLACK, { x: x + .16, y: -.38, rz: turned }),
    // (the bracket that holds it to the transom)
    part(box(.24, .5, .3), 0x3a4a57, { x: x + .3, y: .38 }),
    rod([x + .2, .98, 0], [x + .72, 1.06, .05], .028, BLACK),
  ]
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2
    parts.push(part(box(.03, .2, .11).rotateY(.6).rotateX(a), STEEL, { x: x - .33, y: -.38 }))
  }
  return parts
}

export function motorboat() {
  const parts = []
  // ----- the hull: the keel, the chine, the waterline's stripe, the topsides, the rubbing strake, the rail -----
  const keel = line(2.55, .1, 2, k => -.58 + .42 * k ** 4), chine = line(3.4, 1.0, 2.1, k => -.06 + .34 * k ** 3), rail = line(4, 1.2, 2.5, sheer)
  const spray = between(chine, rail, .05).map(([x, y, z]) => [x, y, z * 1.02]), a = between(chine, rail, .22), b = between(chine, rail, .3), c = between(chine, rail, .8), out = q => q.map(([x, y, z]) => [x, y, z * 1.025]), d = between(chine, rail, .89)
  parts.push(...shell([keel, chine, spray, a, b, c, out(c), out(d), d, rail], [BOTTOM, WHITE, BOTTOM, NAVY, WHITE, RUBBER, RUBBER, RUBBER, CREAM]))
  // ----- the decks: closed ahead of the cockpit, a walkway either side of it -----
  const OPEN = 5, FLOOR = .34, well = rail.slice(0, OPEN + 1).map(([x, y, z]) => [Math.max(x, STERN + .16), y, z - .17]), foot = well.map(([x, , z]) => [x, FLOOR, z])
  parts.push(deck(rail, CREAM, { from: OPEN }), deck(foot, TEAK))
  for (const s of [-1, 1]) {
    const on = q => q.map(([x, y, z]) => [x, y, s * z]), flip = s < 0
    parts.push(sheet([on(rail.slice(0, OPEN + 1)), on(well)], CREAM, flip), sheet([on(well), on(foot)], WHITE, flip))
  }
  const [wx, wy, wz] = well[0], fx = well[OPEN][0]
  parts.push(sheet([[[STERN, wy, -wz - .17], [wx, wy, -wz]], [[STERN, wy, wz + .17], [wx, wy, wz]]], CREAM, true))
  parts.push(sheet([[[wx, FLOOR, -wz], [wx, FLOOR, wz]], [[wx, wy, -wz], [wx, wy, wz]]], WHITE, true))
  for (let z = -.75; z < .8; z += .25) parts.push(part(box(fx - wx, .006, .016), SEAM, { x: (fx + wx) / 2, y: FLOOR, z }))
  // the benches with their cushions, along both sides and across the stern
  const bench = (x, z, w, t) => parts.push(part(box(w, .24, t), WHITE, { x, y: FLOOR, z }), part(box(w - .03, .09, t), NAVY, { x, y: FLOOR + .24, z }))
  for (const s of [-1, 1]) bench(-1.95, s * .78, .9, .34)
  bench(-2.62, 0, .4, 1.85)
  parts.push(part(box(.07, .2, 1.7), NAVY, { x: -2.8, y: FLOOR + .34, rz: .12 }))

  // ----- the wheelhouse: its lower walls, the glass round it between white posts, the roof -----
  const wall = (_, y) => .87 - (y - .8) * .1
  parts.push(
    block([[-1.38, .8], [1.62, .86], [1.44, 1.16], [-1.38, 1.16]], wall, WHITE), block([[-1.385, 1.0], [1.55, 1.0], [1.5, 1.08], [-1.385, 1.08]], (x, y) => wall(x, y) + .006, NAVY),
    block([[-1.34, 1.16], [1.4, 1.16], [.9, 1.83], [-1.34, 1.83]], (x, y) => wall(x, y) - .025, GLASS), block([[1.1, 1.2], [1.42, 1.16], [.92, 1.83], [.7, 1.8]], (x, y) => wall(x, y) - .06, SCREEN),
    block([[-1.72, 1.83], [1.02, 1.83], [1.1, 1.87], [.98, 1.92], [-1.72, 1.92]], .86, WHITE), block([[-1.6, 1.92], [.9, 1.92], [.74, 1.98], [-1.5, 1.98]], (_, y) => .78 - (y - 1.92) * 1.2, NAVY),
  )
  for (const s of [-1, 1]) {
    const post = (x0, x1, r) => parts.push(rod([x0, 1.14, s * wall(0, 1.14)], [x1, 1.85, s * wall(0, 1.85)], r, WHITE))
    post(1.41, .91, .045); post(.62, .5, .034); post(-.35, -.35, .034); post(-1.34, -1.34, .045)
    // (the frame of the sliding window, its handle, and the rail along the roof)
    parts.push(rod([-.35, 1.17, s * .845], [.62, 1.17, s * .845], .018, RUBBER), rod([.1, 1.17, s * .845], [.1, 1.8, s * .785], .014, RUBBER))
    parts.push(rod([-1.3, 2.04, s * .62], [.55, 2.04, s * .62], .018, STEEL)); for (const x of [-1.3, -.38, .55]) parts.push(rod([x, 1.94, s * .62], [x, 2.04, s * .62], .016, STEEL))
    // the lanterns: green to starboard, red to port
    parts.push(part(box(.16, .1, .06), s > 0 ? 0x19b677 : 0xe63220, { x: .72, y: 1.93, z: s * .8 }), part(box(.2, .02, .1), RUBBER, { x: .72, y: 1.91, z: s * .8 }))
    // wipers on the windscreen
    parts.push(rod([1.4, 1.2, s * .42], [1.13, 1.57, s * .18], .012, RUBBER))
  }
  parts.push(rod([1.42, 1.15, 0], [.92, 1.85, 0], .03, WHITE))
  // the way in from the cockpit: a door half open on the dark, a step down
  parts.push(part(box(.03, 1.36, .62), 0x1c2a35, { x: -1.385, y: .44, z: .1 }), part(box(.035, 1.36, .5), WHITE, { x: -1.4, y: .44, z: -.38 }), part(box(.04, .5, .34), GLASS, { x: -1.405, y: 1.2, z: -.38 }), part(box(.05, .12, .03), STEEL, { x: -1.42, y: 1.05, z: -.18 }))
  parts.push(part(box(.22, .1, .66), TEAK, { x: -1.5, y: FLOOR, z: .1 }))

  // ----- on the roof: the radar on its foot, the mast with its light, the aerial, a searchlight and a horn -----
  parts.push(
    part(cyl(.05, .07, .16, 8), WHITE, { x: -.7, y: 1.97 }), part(cyl(.23, .23, .13, 16), WHITE, { x: -.7, y: 2.13 }), part(cyl(.12, .23, .05, 16), WHITE, { x: -.7, y: 2.26 }), part(cyl(.234, .234, .025, 16), NAVY, { x: -.7, y: 2.17 }),
    rod([-1.2, 1.97, 0], [-1.28, 2.62, 0], .026, STEEL), part(cyl(.04, .04, .09, 8), 0xfff6d8, { x: -1.28, y: 2.62 }), rod([-1.24, 2.36, -.2], [-1.24, 2.36, .2], .015, STEEL),
    rod([-1.24, 1.97, .5], [-1.5, 2.94, .5], .011, BLACK),
    part(cyl(.03, .04, .1, 8), STEEL, { x: .35, y: 1.97, z: .3 }), part(cyl(.075, .055, .13, 10), STEEL, { x: .29, y: 2.1, z: .3, rz: -turned }), part(cyl(.06, .06, .01, 10), 0xfff6d8, { x: .425, y: 2.1, z: .3, rz: -turned }),
    part(cyl(.045, .015, .22, 8), STEEL, { x: .2, y: 2.03, z: -.28, rz: -turned }),
    part(box(.5, .05, .46), WHITE, { x: -.05, y: 1.97 }), part(box(.42, .02, .38), GLASS, { x: -.05, y: 2.02 }),
  )

  // ----- the foredeck: a low trunk with its hatch, the anchor in its roller, cleats, a coil of rope -----
  parts.push(block([[1.5, .84], [3.05, .92], [2.85, 1.12], [1.46, 1.16]], x => .62 - (x - 1.5) * .17, WHITE), part(box(.52, .035, .5), RUBBER, { x: 2.1, y: 1.12, rz: -.02 }), part(box(.44, .02, .42), GLASS, { x: 2.1, y: 1.15, rz: -.02 }))
  for (const s of [-1, 1]) parts.push(part(box(.42, .1, .02), GLASS, { x: 2.0, y: .98, z: s * .55, ry: s * .168 }))
  parts.push(part(box(.6, .035, .1), STEEL, { x: 3.82, y: 1.1, rz: .04 }), rod([3.55, 1.15, 0], [4.08, 1.12, 0], .022, STEEL), block([[3.98, .82], [4.2, 1.02], [4.1, 1.12], [3.98, 1.06]], (_, y) => .13 - (y - .82) * .3, STEEL), part(cyl(.07, .08, .14, 10), STEEL, { x: 3.36, y: 1.02 }))
  for (const [x, y, z] of [[3.0, 1.0, .5], [-.1, .84, 1.08], [-2.75, .8, 1.02]]) for (const s of [-1, 1]) parts.push(part(box(.05, .06, .04), STEEL, { x, y, z: s * z }), part(box(.2, .03, .04), STEEL, { x, y: y + .05, z: s * z }))
  for (const r of [.1, .14, .18]) parts.push(part(new THREE.TorusGeometry(r, .022, 5, 16).rotateX(turned), 0xe8dcb8, { x: 3.18, y: 1.05, z: -.02 }))

  // ----- the rails: a pulpit round the bow, handrails aft, all of steel tube -----
  for (const s of [-1, 1]) {
    const top = []
    for (let i = 10; i <= N; i += 2) { const [x, y, z] = rail[i], q = [x - .07, y + .5, s * Math.max(0, z * .97 - .03)]; top.push(q); parts.push(rod([x - .07, y - .02, s * Math.max(0, z - .06)], q, .018, STEEL)) }
    for (let i = 0; i + 1 < top.length; i++) { const low = q => [q[0], q[1] - .25, q[2]]; parts.push(rod(top[i], top[i + 1], .024, STEEL), rod(low(top[i]), low(top[i + 1]), .011, STEEL)) }
    parts.push(rod([rail[9][0], rail[9][1], s * (rail[9][2] - .06)], top[0], .022, STEEL))
    const e = [[-2.9, .8, 1.0], [-2.85, 1.1, 1.0], [-1.75, 1.12, 1.07], [-1.6, .82, 1.08]].map(([x, y, z]) => [x, y, s * z])
    for (let i = 0; i < 3; i++) parts.push(rod(e[i], e[i + 1], .02, STEEL))
    // a fender hung inside the rail, a rod holder with its rod to starboard
    parts.push(part(cyl(.075, .075, .3, 10), WHITE, { x: -1.98, y: .84, z: s * 1.0 }), part(ball(.075, 1), NAVY, { x: -1.98, y: .84, z: s * 1.0 }), part(ball(.075, 1), NAVY, { x: -1.98, y: 1.14, z: s * 1.0 }))
    // the bathing platforms, either side of the engine
    parts.push(part(box(.46, .07, .72), WHITE, { x: -3.2, y: .2, z: s * .7 }), part(box(.4, .02, .64), TEAK, { x: -3.2, y: .27, z: s * .7 }))
  }
  // the ladder folded up on the port one, the lifebuoy by the door, the flag over the stern
  for (const z of [-.86, -.6]) parts.push(rod([-3.38, .28, z], [-3.34, .78, z], .015, STEEL)); for (const y of [.42, .58, .74]) parts.push(rod([-3.36, y, -.86], [-3.36, y, -.6], .014, STEEL))
  parts.push(part(new THREE.TorusGeometry(.2, .055, 8, 20).rotateY(turned), ORANGE, { x: -1.46, y: 1.5, z: .62 }))
  for (let i = 0; i < 4; i++) { const u = Math.PI / 4 + i * turned; parts.push(part(box(.125, .07, .125).translate(0, -.035, 0).rotateX(-u), WHITE, { x: -1.46, y: 1.5 + Math.sin(u) * .2, z: .62 + Math.cos(u) * .2 })) }
  parts.push(rod([-2.94, .8, .55], [-3.12, 1.75, .55], .014, WHITE))
  const cloth = (x0, x1, y0, y1, color, t) => part(box(x1 - x0, y1 - y0, t), color, { x: -3.12 - (x0 + x1) / 2, y: 1.3 + y0, z: .55 })
  parts.push(cloth(0, .66, 0, .4, WHITE, .012), cloth(.18, .29, 0, .4, 0x1f4f9a, .018), cloth(0, .66, .145, .255, 0x1f4f9a, .018))
  parts.push(...outboard())
  return mesh(merge(parts))
}

// several of them lying still, as one instanced mesh: spots [{ x, y (the water's height), z, ry }]
export const moored = spots => { const { geometry, material } = motorboat(); return instanced(geometry, material, spots) }
