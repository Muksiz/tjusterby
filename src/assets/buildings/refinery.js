// The refinery's models, each at the origin (where they stand on the map: world/refineryplan.js, drawn by world/towns.js
// refinery): the big tanks (floating and cone roofs) in their bunds, the LPG spheres, the process unit (columns in a
// red steel frame, green pipes, the heater), pipe racks with expansion loops, the stacks, light masts, the flare with
// its flame, the harbour pier and the sign. The plain unit tank and lid are the map's (world/places.js).
import * as THREE from 'three/webgpu'
import {
  uniform, Fn, float, vec2, sin, cos, atan, abs, dot, pow, smoothstep, mix,
  uv, positionLocal, normalView, positionViewDirection, modelScale, varying,
} from 'three/tsl'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, ball, MAT, mesh, signMesh } from '../../world/kit.js'
import { FLARE_BASE, RACK_W, LOOP_W, LOOP_D, TIER, DROP_OUT, BUND_H, SPHERE_LEG, MAST_H, STACK_DECK, FLOAT_ROOF, CONTROL_PORCH, rackRuns, rackPipes, stackR, LADDER_OUT } from '../../world/refineryplan.js'

// a tank (unit cylinder) and its lid, each with its material; the tanks' whites
export const tankMat = () => standardMat({ roughness: .3, metalness: .3 })
export const lidMat = () => standardMat({ roughness: .5 })
export const TANK_WHITES = [0xf2f3f1, 0xe9ecec, 0xdfe4e6]

// the plant's colours: the red steel of the frames, the pale green pipes (as at Kilpilahti), the columns' white, the
// racks' grey steel, the stacks' brown concrete and their sooty tops
export const RED = 0xc8362a, PIPE = 0xa6b99e, PIPE2 = 0x8fa58a, ALU = 0xc9ccc8, WHITE = 0xe6e3d9, STEEL = 0x7d8488, CONC = 0x9c8a77, SOOT = 0x34312f

// a platform's railing: a top rail (a thin closed ring, so it shows from every side: an open cylinder's far half would
// be culled) R round, on n posts h high; its parts, round the origin from y 0
export function railing(R, color, { h = 1.05, n = 6, r = .05 } = {}) {
  const out = [part(new THREE.TorusGeometry(R, r, 4, 32).rotateX(Math.PI / 2), color, { y: h })]
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; out.push(part(box(.07, h, .07), color, { x: Math.cos(a) * R, z: Math.sin(a) * R })) }
  return out
}

// a pipe along a path of points [x, y, z] (right-angle bends, each with an elbow), r thick
export function pipeParts([...pts], r, color) {
  const out = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion()
  for (let i = 1; i < pts.length; i++) {
    const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), len = a.distanceTo(b)
    if (len < 1e-6) continue
    q.setFromUnitVectors(up, v.subVectors(b, a).normalize())
    const e = new THREE.Euler().setFromQuaternion(q), m = a.clone().add(b).multiplyScalar(.5)
    out.push(part(new THREE.CylinderGeometry(r, r, len, 8), color, { x: m.x, y: m.y, z: m.z, rx: e.x, ry: e.y, rz: e.z }))
    if (i < pts.length - 1) out.push(part(ball(r * 1.25, 1), color, { x: b.x, y: b.y, z: b.z }))
  }
  return out
}

// a steel frame w (x) by d (z) round the origin, beams at each of `levels` (heights), a post every 8 or so, deck plates
// on the levels in `decks`; its parts
export function frameParts(w, d, levels, { color = RED, decks = [], brace = true } = {}) {
  const top = Math.max(...levels), nx = Math.max(1, Math.round(w / 8)), nz = Math.max(1, Math.round(d / 8)), out = []
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    if (i > 0 && i < nx && j > 0 && j < nz) continue
    out.push(part(box(.5, top, .5), color, { x: -w / 2 + i * w / nx, z: -d / 2 + j * d / nz }))
  }
  for (const y of levels) {
    for (const z of [-d / 2, d / 2]) out.push(part(box(w + .5, .5, .4), color, { y: y - .2, z }))
    for (const x of [-w / 2, w / 2]) out.push(part(box(.4, .5, d + .5), color, { y: y - .2, x }))
  }
  for (const y of decks) out.push(part(box(w, .15, d), 0x8d9294, { y: y - .1 }))
  // cross-braces on the two ends, between the first two levels
  if (brace) {
    const ls = [0, ...levels].sort((a, b) => a - b)
    for (let k = 1; k < ls.length; k += 2) for (const x of [-w / 2, w / 2]) {
      const h = ls[k] - ls[k - 1], len = Math.hypot(h, d)
      for (const sg of [1, -1]) out.push(part(new THREE.BoxGeometry(.25, len, .25), color, { x, y: ls[k - 1] + h / 2, rx: sg * Math.atan2(d, h) }))
    }
  }
  return out
}
export const steelFrame = (w, d, levels, opts) => mesh(merge(frameParts(w, d, levels, opts)), MAT.vcShiny)

// a column: the shell (h tall in all, its cap included), insulation rings, platforms every 7 with a ladder up its side
export function columnParts(x, z, h, r, { platforms = true } = {}) {
  const out = [part(cyl(r, r, h - 1, 14), WHITE, { x, z }), part(cyl(r * .55, r, 1, 14), 0xbfc3c4, { x, z, y: h - 1 })]
  for (let k = 3; k < h - 2; k += 3.5) out.push(part(cyl(r * 1.03, r * 1.03, .25, 14), 0xc4c8c9, { x, z, y: k }))
  if (platforms) {
    // (a grey deck, and its railing: a thin red top rail)
    for (let k = 7; k < h - 2; k += 7) out.push(part(cyl(r + 1, r + 1, .18, 14), 0x8d9294, { x, z, y: k }), ...railing(r + .95, RED, { n: 5 }).map(g => g.translate(x, k + .18, z)))
    out.push(part(box(.6, h - 3, .35), STEEL, { x: x + r + .35, z }))
  }
  return out
}

// the process unit, round the origin within PROCESS_FOOT (refineryplan.js): a red steel frame round two distillation
// columns with green pipes down its face, the heater with its stack, three slender columns standing free, a smaller
// frame with drums and an air cooler on top, vessels on saddles and a pipe track along the ground.
// COLUMNS: [x, z, height, radius] of each column (the tallest is the unit's top); HEATER_STACK: [x, z, height]
// the process unit's pipes, each a path of [x, y, z] points (right-angle bends), r thick, colour c. TRACK: the run of
// three pipes along the ground (at y TRACK_Y, z TRACK_Z), down into the ground at both ends; every other pipe starts on
// one of them and ends inside a column or the heater, so none ends in the air
export const TRACK_Y = .9, TRACK_Z = [4.6, 5.5, 6.4], TRACK_X = 21
export const HEATER = [-11, 11, 13, 8, 7]
export const PROCESS_PIPES = [
  ...TRACK_Z.map((z, k) => ({ pts: [[-TRACK_X, -.3, z], [-TRACK_X, TRACK_Y, z], [TRACK_X, TRACK_Y, z], [TRACK_X, -.3, z]], r: .32, c: [PIPE, PIPE2, ALU][k] })),
  // up the main frame's face into the two big columns
  { pts: [[-18, TRACK_Y, 4.6], [-18, 15, 4.6], [-14.5, 15, 4.6], [-14.5, 15, -1]], r: .38, c: PIPE },
  { pts: [[-3, TRACK_Y, 5.5], [-3, 9, 5.5], [-6, 9, 5.5], [-6, 9, -1.5]], r: .38, c: PIPE },
  { pts: [[-13, TRACK_Y, 6.4], [-13, 22, 6.4], [-13, 22, -2]], r: .4, c: PIPE2 },
  // the heater's outlet into the second column
  { pts: [[-7, 7, 9.5], [-7, 14, 9.5], [-7, 14, -2.5]], r: .3, c: ALU },
  // the overhead lines: from the columns' tops down to the run along the ground
  { pts: [[-6, 28.5, -3], [-6, 31, -3], [0, 31, -3], [0, TRACK_Y, -3], [0, TRACK_Y, 4.6]], r: .35, c: PIPE },
  { pts: [[-14.5, 32.5, -3], [-14.5, 34.5, -3], [-20, 34.5, -3], [-20, TRACK_Y, -3], [-20, TRACK_Y, 4.6]], r: .4, c: PIPE },
  { pts: [[6.5, 33, -6.8], [9, 33, -6.8], [9, TRACK_Y, -6.8], [9, TRACK_Y, 4.6]], r: .3, c: PIPE },
  { pts: [[12.5, 26, -2], [15, 26, -2], [15, TRACK_Y, -2], [15, TRACK_Y, 4.6]], r: .3, c: PIPE2 },
]
export const COLUMNS = [[-14.5, -3, 33, 2.6], [-6, -3, 29, 2.2], [6, -6, 38, 1.5], [11.5, -1, 31, 1.9], [17, -7, 25, 1.3]]
export const HEATER_STACK = [-11, 11, 26]
export const processUnits = () => mesh(merge(processParts()), MAT.vcShiny)
// its parts (the site merges them with the other units', world/places.js)
export function processParts() {
  const p = []
  // the concrete pad
  p.push(part(box(45, .25, 28), 0xb4b7b2, { x: 1, z: 1.5, y: -.1 }))
  // the main frame round the two big columns, and the columns themselves
  for (const g of frameParts(18, 11, [6, 12, 18, 24], { decks: [12, 24] })) { g.translate(-10, 0, -3); p.push(g) }
  COLUMNS.forEach(([x, z, h, r], i) => p.push(...columnParts(x, z, h, r, { platforms: i > 1 })))
  // the pipes (PROCESS_PIPES): the run along the ground, and the green pipes up from it into the columns and the heater
  for (const { pts, r, c } of PROCESS_PIPES) p.push(...pipeParts(pts, r, c))
  for (let x = -18; x <= 18; x += 6) p.push(part(box(.5, .6, 3), 0x8d9294, { x, z: 5.5 }))
  // the heater: a firebox, the convection section on top and its stack
  const [fx, fz, fw, fd, fh] = HEATER
  p.push(part(box(fw, fh, fd), 0x8d9192, { x: fx, z: fz }), part(box(fw + .3, .4, fd + .3), 0x5f6466, { x: fx, z: fz, y: fh }))
  p.push(part(box(6, 4, 4.5), 0x7c8183, { x: -11, z: 11, y: 7.4 }))
  for (let k = 0; k < 5; k++) p.push(part(box(.8, 2.2, .2), 0x3b3f41, { x: -16 + k * 2.5, z: 15.05, y: 1 }))
  const [hx, hz, hh] = HEATER_STACK
  p.push(part(cyl(1, 1.25, hh - 2.5, 12), CONC, { x: hx, z: hz }), part(cyl(1.02, 1.02, 2.5, 12), SOOT, { x: hx, z: hz, y: hh - 2.5 }))
  // the smaller frame: drums on its levels, the air cooler (fans) on top
  for (const g of frameParts(10, 7, [5.5, 11], { decks: [5.5] })) { g.translate(17, 0, 8); p.push(g) }
  p.push(part(cyl(1.3, 1.3, 8, 12), WHITE, { x: 21, y: 6.9, z: 7, rz: Math.PI / 2 }))
  for (const z of [6.5, 9.5]) p.push(part(cyl(.9, .9, 6, 12), WHITE, { x: 20, y: 1.6, z, rz: Math.PI / 2 }))
  p.push(part(box(10.4, .8, 7.4), 0x9aa0a3, { x: 17, z: 8, y: 11.2 }))
  for (let k = 0; k < 3; k++) for (const z of [6.2, 9.8]) p.push(part(cyl(1.3, 1.3, .12, 14), 0x41474a, { x: 13.6 + k * 3.4, z, y: 12 }))
  // vessels lying on saddles, and pumps beside them
  for (const z of [10, 13.5]) {
    p.push(part(cyl(1.2, 1.2, 6.5, 12), ALU, { x: 7.3, y: 1.7, z, rz: Math.PI / 2 }))
    for (const x of [2, 6]) p.push(part(box(.6, 1, 1.8), 0x8d9294, { x, z }))
  }
  for (let k = 0; k < 4; k++) p.push(part(box(1.2, .9, .8), 0x2f6aa0, { x: -2 + k * 2.4, z: 15 }), part(cyl(.35, .35, .7, 8), 0x2f6aa0, { x: -1.6 + k * 2.4, z: 15, y: .9 }))
  return p
}

// a pipe rack along a path of right-angle runs (refineryplan.js rackRuns), in the path's own coordinates, its base at
// y = 0: steel bents every 6 or so (their legs reach down into uneven ground), two tiers of pipes, mostly pale green,
// each one pipe round the corners (rackPipes); loop: an expansion loop on the longest run, with its own support; drop:
// at both ends the pipes turn down into the ground through a footing. pipeRack(len): one straight run centred on the
// origin along x
const SINK = 1.5
const PIPE_COLORS = [PIPE, PIPE2, PIPE, ALU, PIPE, PIPE, 0x9aa3a8]
export const rack = (path, opts) => mesh(merge(rackParts(path, opts)), MAT.vcShiny)
export function rackParts(path, { loop = false, drop = false } = {}) {
  const runs = rackRuns(path), longest = runs.reduce((a, b) => b.len > a.len ? b : a), hw = RACK_W / 2 - .25, g = []
  runs.forEach((run, ri) => {
    // the run's steel, built along x round the origin, then turned onto the run
    const { len } = run, n = Math.max(1, Math.round(len / 6)), sg = []
    for (let k = 0; k <= n; k++) {
      const x = Math.max(-len / 2 + .25, Math.min(len / 2 - .25, -len / 2 + k * len / n))
      for (const z of [-hw, hw]) sg.push(part(box(.45, TIER[1] - .3 + SINK, .45), STEEL, { x, z, y: -SINK }))
      for (const y of TIER) sg.push(part(box(.4, .35, RACK_W), STEEL, { x, y: y - .65 }))
    }
    for (const y of TIER) for (const z of [-hw, hw]) sg.push(part(box(len, .3, .3), STEEL, { y: y - .6, z }))
    if (loop && run === longest) {
      const out = RACK_W / 2 + LOOP_D - .4
      for (const x of [-LOOP_W / 2 - .3, LOOP_W / 2 + .3]) sg.push(part(box(.4, TIER[1] - .65 + SINK, .4), STEEL, { x, z: out, y: -SINK }), part(box(.35, .35, out), STEEL, { x, z: out / 2, y: TIER[1] - .8 }))
    }
    // a footing where the pipes go down at either end
    if (drop) for (const [end, sgn] of [[ri === 0, -1], [ri === runs.length - 1, 1]]) if (end) sg.push(part(box(DROP_OUT[1] - DROP_OUT[0] + 1.2, .4, RACK_W + .4), 0xa9aaa4, { x: sgn * (len / 2 + (DROP_OUT[0] + DROP_OUT[1]) / 2), y: -.2 }))
    for (const geo of sg) g.push(geo.rotateY(run.a).translate(run.x, 0, run.z))
  })
  rackPipes(path, { loop, drop }).forEach((p, k) => g.push(...pipeParts(p.pts, p.r, PIPE_COLORS[k])))
  return g
}
export const pipeRack = (len, opts) => rack([[-len / 2, 0], [len / 2, 0]], opts)

// the tanks, in a model each at their size. A floating-roof tank: an open shell, the roof floating a little below its
// rim (with its rolling ladder) and a wind girder round the top. A cone-roof tank: closed, a low
// cone on top. tankFarm(list) merges a list of them ({ x, y, z, r, h, roof: 'float' | 'cone', color }) into one mesh
const TANK_MAT = standardMat({ vertexColors: true, roughness: .38, metalness: .25, side: THREE.DoubleSide })
function tankParts({ r = 1, h = 1, roof = 'float', color = 0xeeeeea }) {
  const out = []
  if (roof === 'float') {
    out.push(part(new THREE.CylinderGeometry(r, r, h, 32, 1, true).translate(0, h / 2, 0), color))
    out.push(part(cyl(r * .985, r * .985, h * .06, 32), 0x9ea4a6, { y: h * (FLOAT_ROOF - .06) }))
    out.push(part(new THREE.CylinderGeometry(r * 1.035, r * 1.035, h * .05, 32, 1, true).translate(0, 0, 0), 0xcfd3d4, { y: h * .93 }))
    // the rolling ladder from the rim down to the roof, a hatch and drain in the middle
    out.push(part(new THREE.BoxGeometry(r * .7, h * .02, r * .05), 0x6f787c, { x: r * .62, y: h * .86, rz: Math.atan2(h * .16, r * .7) }))
    out.push(part(cyl(r * .07, r * .07, h * .04, 10), 0x6f787c, { y: h * .84 }))
  } else {
    out.push(part(cyl(r, r, h, 32), color))
    out.push(part(cone(r * 1.01, Math.max(r * .2, .05), 32), 0xd9dddd, { y: h }))
  }
  return out
}
export const floatTank = (r = 1, h = 1) => mesh(merge(tankParts({ r, h, roof: 'float' })), TANK_MAT)
export const coneTank = (r = 1, h = 1) => mesh(merge(tankParts({ r, h: h * .82, roof: 'cone' })), TANK_MAT)
export function tankFarm(list) {
  return mesh(merge(list.map(t => tankParts(t).map(g => g.translate(t.x, t.y, t.z)))), TANK_MAT)
}

// the bunds: a low wall round each one's rectangle (refineryplan.js BUNDS) and the gravel floor inside, for a list of
// ({ rect: [x0, z0, x1, z1], y: the floor, lo: the lowest ground under it }); one mesh
export function bunds(list) {
  const g = []
  for (const { rect: [x0, z0, x1, z1], y, lo = y } of list) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, base = Math.min(lo, y) - .6, wh = y + BUND_H - base
    g.push(part(box(w, y - base, d), 0xb3ad9c, { x, z, y: base }))
    for (const sg of [-1, 1]) {
      g.push(part(box(w + .5, wh, .5), 0x9c9786, { x, z: z + sg * d / 2, y: base }))
      g.push(part(box(.5, wh, d + .5), 0x9c9786, { x: x + sg * w / 2, z, y: base }))
    }
    // (steps over the wall at its middle, both sides)
    g.push(part(box(1.2, wh + .3, 1.6), 0x8d9294, { x: x0, z, y: base }))
  }
  return mesh(merge(g))
}

// LPG spheres on legs, for a list ({ x, y, z, r }): the sphere, eight legs, a platform on top; one mesh
export function sphereSet(list) {
  const g = []
  for (const { x, y, z, r } of list) {
    const cy = y + r + SPHERE_LEG
    g.push(part(ball(r, 3), 0xf1f1ee, { x, y: cy, z }))
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2
      g.push(part(cyl(.22, .26, cy - y, 6), 0xbfc3c4, { x: x + Math.cos(a) * r * .97, z: z + Math.sin(a) * r * .97, y }))
    }
    g.push(part(cyl(r * .3, r * .3, .15, 12), 0x8d9294, { x, z, y: cy + r - .12 }))
    // the bottom outlet, down into the ground
    g.push(part(cyl(.35, .35, SPHERE_LEG + .3, 8), PIPE, { x, z, y }))
  }
  return mesh(merge(g), MAT.vcShiny)
}

// a tall stack (banded: red and white rings near its top): brown concrete tapering up, a sooty top, a light band and a platform near the top; h high
export function stack(h, { banded = false } = {}) {
  const r0 = stackR(h), r1 = r0 * .72
  // (banded: red and white rings over its top third, as tall stacks are marked for aircraft)
  const bands = banded ? Array.from({ length: 5 }, (_, k) => { const y0 = h * (.6 + k * .06), t = (y0 - 0) / (h * .9), rr = r0 + (r1 - r0) * Math.min(1, t) + .03; return part(cyl(rr - .01, rr, h * .06, 14), k % 2 ? 0xf2f2ee : 0xc63a2c, { y: y0 }) }) : []
  return mesh(merge([
    ...bands,
    part(cyl(r1, r0, h * .9, 14), CONC), part(cyl(r1 * 1.01, r1 * 1.02, h * .1, 14), SOOT, { y: h * .9 }),
    part(cyl(r1 * 1.08, r1 * 1.08, h * .015, 14), 0xc9c2b6, { y: h * .55 }),
    // the platform (STACK_DECK up) and its railing, open
    part(cyl(r1 + .8, r1 + .8, .2, 14), 0x6f787c, { y: h * STACK_DECK }),
    ...railing(r1 + .75, 0x6f787c).map(g => g.translate(0, h * STACK_DECK + .2, 0)),
    // the ladder up its east side to the platform: two rails and the rungs
    ...[-.25, .25].map(z => part(box(.06, h * STACK_DECK + .2, .06), 0x6f787c, { x: r0 + LADDER_OUT, z })),
    ...Array.from({ length: Math.floor(h * STACK_DECK / .4) }, (_, k) => part(box(.05, .05, .5), 0x6f787c, { x: r0 + LADDER_OUT, y: .3 + k * .4 })),
  ]), MAT.vcShiny)
}

// the control building, w (x) by d (z) round the origin, its door on the +z side: a low blast-proof block with few
// windows (MAT.glass: lit at night), a blue band, its name over the door under a canopy, units and a mast on the roof
export function controlRoom(w = 12, d = 9) {
  const g = new THREE.Group(), h = 4.2, b = []
  b.push(part(box(w + .6, .4, d + .6), 0xa9aaa4, { y: -.3 }))
  b.push(part(box(w, h, d), 0xd2cdbd, { y: .1 }))
  b.push(part(box(w + .06, .5, d + .06), 0x1f4b7a, { y: h - .85 }))
  // the roof: its membrane inside a parapet, two cooling units and a radio mast
  b.push(part(box(w - .4, .1, d - .4), 0x6c6f70, { y: h + .1 }))
  for (const s of [-1, 1]) b.push(part(box(w, .45, .25), 0xc4bfae, { y: h + .1, z: s * (d / 2 - .125) }), part(box(.25, .45, d), 0xc4bfae, { y: h + .1, x: s * (w / 2 - .125) }))
  for (const x of [-3, .5]) b.push(part(box(2.2, 1, 1.6), 0x9aa0a3, { x, z: -1.5, y: h + .2 }), part(cyl(.55, .55, .08, 12), 0x41474a, { x, z: -1.5, y: h + 1.2 }))
  b.push(part(cyl(.07, .1, 4.5, 6), 0x8d9294, { x: w / 2 - 1, z: -d / 2 + 1, y: h + .2 }))
  // the door, under its canopy, and its step
  b.push(part(box(1.6, 2.4, .1), 0x3b4f63, { x: 3.5, z: d / 2, y: .1 }))
  b.push(part(box(2.8, .15, CONTROL_PORCH), 0x8d9294, { x: 3.5, z: d / 2 + CONTROL_PORCH / 2, y: 2.75 }))
  b.push(part(box(2.4, .2, 1.2), 0xa9aaa4, { x: 3.5, z: d / 2 + .6, y: -.1 }))
  g.add(mesh(merge(b)))
  // its windows: a few small ones on the front, two each side
  const win = []
  for (const x of [-4.4, -2.4, -.4]) win.push(part(box(1.3, .8, .1), 0xffffff, { x, z: d / 2 + .01, y: 2 }))
  for (const s of [-1, 1]) for (const z of [-1.8, 1.8]) win.push(part(box(.1, .8, 1.3), 0xffffff, { x: s * (w / 2 + .01), z, y: 2 }))
  g.add(mesh(merge(win), MAT.glass))
  const sign = signMesh('KONTROLLRUM', 4.2, .7, { w: 256, h: 44, bg: '#1f4b7a', fg: '#fff', font: '700 30px Rubik, sans-serif' })
  sign.position.set(3.5, 3.25, d / 2 + .07)
  g.add(sign)
  return g
}

// a light mast (MAST_H): a grey pole, a ring of lamps at the top (MAT.lamp: lit at night)
export function lightMast() {
  const g = new THREE.Group()
  g.add(mesh(merge([part(cyl(.18, .32, MAST_H, 8), 0xbfc3c4), part(box(2.4, .25, 2.4), 0x6f787c, { y: MAST_H - .4 })])))
  const lamps = []
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; lamps.push(part(box(.7, .45, .25), 0xffffff, { x: Math.cos(a) * .9, z: Math.sin(a) * .9, y: MAST_H - .1, ry: -a + Math.PI / 2 })) }
  g.add(mesh(merge(lamps), MAT.lamp, { shadow: false }))
  return g
}

// the flare stack (FLARE_H high): the stack in a three-legged lattice derrick, a platform near the top, the pilot gas
// line up its side, a dark steel tip with a crown, red warning lights (MAT.red: lit at night). Its flame: flareFlame
export const FLARE_H = 32
const DERRICK_H = 27
export function flareStack() {
  const g = [], tip = FLARE_H - 2.2
  g.push(part(cyl(.75, .95, tip, 10), 0xb8bec2))
  // the tip: a red band, the burner and its crown of wind shields
  g.push(part(cyl(.82, .82, 1, 10), RED, { y: tip - 1 }), part(cyl(.95, .8, 1.6, 12), 0x4a4f52, { y: tip }))
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.push(part(box(.35, .6, .12), 0x3a3e40, { x: Math.cos(a) * .9, z: Math.sin(a) * .9, y: tip + 1.6, ry: -a + Math.PI / 2 })) }
  // the derrick: three legs leaning in, rings every 5, braces across each face
  const legAt = (k, y) => { const r = FLARE_BASE - (FLARE_BASE - 1.15) * y / DERRICK_H, a = k / 3 * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * r, y, Math.sin(a) * r] }
  const bar = (p, q, r, c = STEEL) => {
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), len = A.distanceTo(B), m = A.clone().add(B).multiplyScalar(.5)
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
    return part(new THREE.CylinderGeometry(r, r, len, 5), c, { x: m.x, y: m.y, z: m.z, rx: e.x, ry: e.y, rz: e.z })
  }
  for (let k = 0; k < 3; k++) g.push(bar(legAt(k, -.5), legAt(k, DERRICK_H), .16))
  for (let y = 5; y <= DERRICK_H; y += 5) for (let k = 0; k < 3; k++) {
    g.push(bar(legAt(k, y), legAt((k + 1) % 3, y), .07))
    g.push(bar(legAt(k, y - 5), legAt((k + 1) % 3, y), .05), bar(legAt((k + 1) % 3, y - 5), legAt(k, y), .05))
  }
  // the platform at the derrick's top, its railing, and ties in to the stack
  g.push(part(cyl(2, 2, .18, 14), 0x6f787c, { y: DERRICK_H }))
  g.push(...railing(1.9, 0x6f787c).map(m => m.translate(0, DERRICK_H + .18, 0)))
  // the pilot gas line up the stack's side, the ladder up the derrick
  g.push(part(cyl(.1, .1, tip - .5, 5), PIPE2, { x: .95, z: .25, y: .3 }))
  g.push(part(box(.45, DERRICK_H, .1), STEEL, { x: -.95, z: -.3 }))
  const lights = [part(box(.3, .3, .3), 0xffffff, { x: 1.9, y: DERRICK_H + .2 }), part(box(.3, .3, .3), 0xffffff, { x: -1.9, y: DERRICK_H + .2 }), part(box(.3, .3, .3), 0xffffff, { x: .4, z: 1.35, y: 18 })]
  const o = new THREE.Group()
  o.add(mesh(merge(g), MAT.vcShiny), mesh(merge(lights), MAT.red, { shadow: false }))
  return o
}

// the flare's flame, to stand on the stack's tip: three nested layers (outer red-orange, orange, a white-yellow core),
// each a teardrop drawn by FLAME_SHADER: its tongues lick upward, it wobbles, leans downwind (lean) and fades at its
// edges and its tip; a glow round it (two soft sprites). All additive, unlit. update({ flame, flick, lean, t }) from
// refineryplan.js flareLook: flame 0 hides it all
// a teardrop round the y axis from 0 to 1 high, 1 at its widest
function teardrop() {
  const pts = []
  for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(new THREE.Vector2(Math.max(.001, Math.pow(Math.sin(Math.PI * Math.pow(u, .55)), .9) * Math.pow(1 - u, .25)), u)) }
  return new THREE.LatheGeometry(pts, 24)
}
// a soft round glow (no canvas: a DataTexture, so it builds headless too)
function glowTexture(n = 64) {
  const d = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot(i - n / 2 + .5, j - n / 2 + .5) / (n / 2), a = Math.max(0, 1 - r)
    d.set([255, 255, 255, Math.round(255 * a * a * a)], (j * n + i) * 4)
  }
  const t = new THREE.DataTexture(d, n, n)
  t.needsUpdate = true
  return t
}
export const FLAME_LAYERS = [
  { base: 0xff6a12, top: 0xa8200a, alpha: .5, r: 2.1, h: 10, seed: 0 },
  { base: 0xffa434, top: 0xff5410, alpha: .65, r: 1.45, h: 7.2, seed: 2.1 },
  { base: 0xfff8de, top: 0xffbb4a, alpha: .85, r: .8, h: 4.2, seed: 4.7 },
]
export function flareFlame() {
  const group = new THREE.Group(), geo = teardrop(), layers = []
  for (const L of FLAME_LAYERS) {
    const uTime = uniform(0), uSeed = uniform(L.seed), uLean = uniform(new THREE.Vector2())
    const uAlpha = uniform(0), uBase = uniform(new THREE.Color(L.base)), uTop = uniform(new THREE.Color(L.top))
    const mat = new THREE.MeshBasicNodeMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    })
    const uCoord = uv().y
    const vU = varying(uCoord)
    const vAng = varying(atan(positionLocal.z, positionLocal.x))
    mat.positionNode = Fn(() => {
      const u = uCoord
      const ang = atan(positionLocal.z, positionLocal.x)
      const p = positionLocal.toVar()
      // tongues: the radius ripples round the flame, more towards its top, the ripples running round and up
      const tongue = float(1.0).add(
        sin(ang.mul(3.0).add(uTime.mul(5.3)).add(uSeed)).mul(0.28)
          .add(sin(ang.mul(5.0).sub(uTime.mul(8.1)).add(uSeed.mul(2.3))).mul(0.14))
          .mul(u)
      )
      p.xz.mulAssign(tongue)
      // the wobble, and the lean downwind, both growing up the flame
      p.x.addAssign(
        sin(uTime.mul(7.1).add(u.mul(6.0)).add(uSeed)).mul(0.12)
          .add(sin(uTime.mul(12.7).add(u.mul(11.0)).add(uSeed.mul(2.0))).mul(0.06))
          .mul(u)
      )
      p.z.addAssign(
        cos(uTime.mul(6.3).add(u.mul(5.0)).add(uSeed.mul(1.7))).mul(0.12)
          .add(cos(uTime.mul(14.1).add(u.mul(9.0)).add(uSeed)).mul(0.05))
          .mul(u)
      )
      p.xz.addAssign(uLean.div(vec2(modelScale.x, modelScale.z)).mul(u).mul(u))
      return p
    })()
    mat.colorNode = mix(uBase, uTop, smoothstep(0.0, 1.0, vU))
    mat.opacityNode = Fn(() => {
      // brightest where it faces the eye, fading to its edges (a volume, not a shell)
      const face = pow(abs(dot(normalView, positionViewDirection)), 1.4)
      // bands of flame running up it, broken round it: the flicker
      const n = float(0.5).add(sin(vU.mul(16.0).sub(uTime.mul(13.0)).add(sin(vAng.mul(3.0).add(uSeed)).mul(2.0)).add(uSeed)).mul(0.5))
      const n2 = float(0.5).add(sin(vU.mul(9.0).sub(uTime.mul(7.0)).add(cos(vAng.mul(2.0).sub(uTime)).mul(1.5))).mul(0.5))
      // the tip torn into tongues: where it ends flickers
      const top = smoothstep(1.0, float(0.45).add(n2.mul(0.25)), vU)
      return face.mul(top).mul(smoothstep(0.0, 0.06, vU)).mul(float(0.6).add(n.mul(0.4))).mul(uAlpha)
    })()
    mat.userData.noSnow = true
    mat.userData.uniforms = { uTime, uSeed, uLean, uAlpha, uBase, uTop }
    const m = new THREE.Mesh(geo, mat)
    m.scale.set(L.r, L.h, L.r); m.renderOrder = 4; m.frustumCulled = false
    group.add(m); layers.push({ m, mat, uTime, uAlpha, uLean, L })
  }
  const tex = glowTexture(), glows = [[0xff7a22, 34, .55], [0xffd38a, 11, .8]].map(([c, s, a]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    sp.scale.set(s, s, 1); sp.position.y = 3; sp.renderOrder = 4; sp.userData.a = a
    group.add(sp)
    return sp
  })
  return {
    group,
    update({ flame = 0, flick = 1, lean = [0, 0], t = 0 }) {
      group.visible = flame > .001
      if (!group.visible) return
      for (const { m, uTime, uAlpha, uLean, L } of layers) {
        uTime.value = t; uAlpha.value = L.alpha * flame
        uLean.value.set(lean[0] * L.h / 10, lean[1] * L.h / 10)
        m.scale.y = L.h * flick * (.6 + .4 * flame)
      }
      for (const g of glows) { g.material.opacity = g.userData.a * flame * flick; g.position.set(lean[0] * .3, 3 * flick, lean[1] * .3) }
    },
  }
}

// the map's flame (world/places.js): an outer and an inner cone, set at the stack's top
export function flame() {
  const outer = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 8, 1, true).translate(0, 3.5, 0), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .9, toneMapped: false }))
  const inner = new THREE.Mesh(new THREE.ConeGeometry(.8, 4.5, 8).translate(0, 2.2, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }))
  return { outer, inner }
}

// the chimney the map stands by its process unit: a stack (above) CHIMNEY_H high
export const CHIMNEY_H = 28
export const chimney = () => stack(CHIMNEY_H)

// the harbour pier: a deck on five piles, its top 1 above the origin's y + 1
export const pier = () => mesh(merge([part(box(44, 1, 4), 0xb8b2a5), ...[0, 1, 2, 3, 4].map(k => part(box(1, 4, 1), 0x6f6a5f, { x: -20 + k * 10, y: -3.5 }))]))

// the refinery's sign, and its two posts (to stand just behind it)
export const SIGN_W = 18
export const refinerySign = () => signMesh('SKÖLDVIK\nOLJERAFFINADERI', SIGN_W, 6, { w: 512, h: 170, bg: '#1f4b7a', fg: '#fff', font: '700 46px Rubik, sans-serif', double: true, shadow: true })
export const signPosts = () => mesh(merge([part(box(.5, 4, .5), 0x555555, { x: -6 }), part(box(.5, 4, .5), 0x555555, { x: 6 })]))
