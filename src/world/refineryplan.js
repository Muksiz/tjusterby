// Sköldvik refinery's plan (issue #29): where its tanks, spheres, process unit, stacks, flare, pipe racks and light masts
// stand, in world coordinates on the old board. No three.js here: world/towns.js (refinery) draws it with the models in
// assets/buildings/refinery.js, and tests/refinery.test.js checks that it fits the refinery's ground.
//
// The ground is REF (the OSM outline, src/mapdata.js) and REF_YARD, the bay of land east of its southern tongue, paved
// as part of the plant so the big crude tanks have room: a few big tanks in walled squares (bunds), not a field of small
// ones. The process unit stands in the north block with its stacks to the east, the flare by the gate, the LPG spheres in
// a row between them and the tank farm, and pipe racks join them all and run out to the harbour pier.

// the bay of land east of REF's southern tongue, paved with it (land.js MAIN: built, paved)
export const REF_YARD = [[286, 547.5], [298.5, 540.5], [318.5, 543.5], [340.5, 560], [331, 578], [296, 580], [288, 560]]

// crude oil tanks: wide and low, floating roofs. { x, z, r: radius, h: height }
export const CRUDE = [
  { x: 266, z: 560, r: 10.5, h: 8.5 }, { x: 291.5, z: 562, r: 10.5, h: 8.5 }, { x: 317, z: 563, r: 10, h: 8.5 },
  { x: 266, z: 584.5, r: 9, h: 8 },
]
// product tanks: narrower and taller, cone roofs
export const PRODUCT = [
  { x: 192, z: 587, r: 8, h: 10 }, { x: 211.5, z: 585, r: 6.5, h: 10 },
  { x: 268, z: 517, r: 6, h: 9 },
]
// a floating roof's top, as a share of its tank's height
export const FLOAT_ROOF = .84
// a tank's bund: a low wall round a square, BUND_PAD from the tank's wall; [x0, z0, x1, z1]
export const BUND_PAD = 2.5
export const BUND_H = 1.3
export const bundOf = t => [t.x - t.r - BUND_PAD, t.z - t.r - BUND_PAD, t.x + t.r + BUND_PAD, t.z + t.r + BUND_PAD]
export const TANKS = [...CRUDE, ...PRODUCT]
// a tank's floor: level, at the highest ground in its bund ({ y, lo: the lowest }), heightAt(x, z) the ground
export function tankFloor(t, heightAt) {
  const [x0, z0, x1, z1] = bundOf(t)
  let hi = -Infinity, lo = Infinity
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const y = heightAt(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4); hi = Math.max(hi, y); lo = Math.min(lo, y) }
  return { y: hi + .05, lo }
}

// LPG spheres on legs: { x, z, r }; each stands with its centre r + SPHERE_LEG over the ground
export const SPHERE_LEG = 2.2
export const SPHERES = [{ x: 276, z: 535, r: 4.2 }, { x: 286.5, z: 535, r: 4.2 }, { x: 297, z: 535, r: 4.2 }]

// the process unit (assets/buildings/refinery.js processUnits) stands at PROCESS, its parts within PROCESS_FOOT
// ([x0, x1, z0, z1] round PROCESS, unturned)
export const PROCESS = [300, 508]
export const PROCESS_FOOT = [-22, 24, -13, 16]

// the control building by the gate, beside the staff car park (its door towards it): its middle, its size w (x) by
// d (z) and its turn a (rotation.y; the model's door faces +z, so -π/2 turns it west)
export const CONTROL = { x: 251, z: 513, w: 9, d: 12, a: -Math.PI / 2 }
// (the canopy over its door reaches out CONTROL_PORCH)
export const CONTROL_PORCH = 1.6

// the flare at the plant's north edge, away from the gate; the tall stacks east of the process unit ([x, z, height];
// the first one smokes), each with a platform at STACK_DECK of its height
export const FLARE = [261, 495]
// (its derrick's legs stand FLARE_BASE out from it)
export const FLARE_BASE = 3
export const STACKS = [[333, 505, 46], [340, 514, 40], [334, 526, 34]]
export const STACK_DECK = .82

// pipe racks: each a path of straight runs, joined at right angles; loop: an expansion loop on the longest run
export const RACKS = [
  // the process unit to the harbour pier
  { path: [[324, 520.5], [341, 520.5], [341, 546]], loop: true },
  // the process unit down to the crude tanks, between the two eastern bunds
  { path: [[304.5, 524], [304.5, 549]] },
  // the process unit to the flare (its relief header)
  { path: [[278, 497], [268, 497]] },
  // the crude tanks out to the product tanks in the west
  { path: [[254, 585], [221, 585]] },
]
export const RACK_W = 3.4
// an expansion loop: the upper pipes bend out LOOP_D to the rack's left (local +z) over LOOP_W in the middle of a run
export const LOOP_W = 5, LOOP_D = 5

// light masts round the plant
export const MASTS = [[258, 522], [312, 532], [279.3, 544], [326, 540], [228, 580], [284, 590]]
export const MAST_H = 22

// how the flare looks at a moment: it burns only after dark and smokes by day. night: 0 by day to 1 at night; t: the
// world clock (seconds); off: the refinery shut; wind: [x, z] the smoke's drift. Gives flame (0..1: how much of it
// shows; 0 all day), flick (its height, flickering round 1), lean ([x, z], downwind, swaying), glow (its light's
// strength), smoke and sparks (per second)
export const FLAME_DUSK = [.3, .6]
export function flareLook(night, t, off = false, wind = [1.2, -.4]) {
  if (off) return { flame: 0, flick: 0, lean: [0, 0], glow: 0, smoke: 0, sparks: 0 }
  const [a, b] = FLAME_DUSK, u = Math.min(1, Math.max(0, (night - a) / (b - a))), flame = u * u * (3 - 2 * u)
  // (several sines of unrelated speeds: a flicker that doesn't repeat to the eye)
  const flick = 1 + Math.sin(t * 9.3) * .07 + Math.sin(t * 15.7 + 1.3) * .05 + Math.sin(t * 23.1 + 2.1) * .03
  const sway = 1 + Math.sin(t * 1.7) * .25 + Math.sin(t * 3.9 + .7) * .1, w = Math.hypot(...wind) || 1
  return {
    flame, flick,
    lean: [wind[0] / w * 2.4 * sway, wind[1] / w * 2.4 * sway],
    glow: flame * flick,
    smoke: 1.6 - flame * .9,
    sparks: flame * 5,
  }
}

// the workers, in blue and yellow (assets/people/worker.js), each a pose and a turn (a: rotation.y; facing +z at 0) and
// where they stand: on the ground; on the process unit (at: [x, y, z] round PROCESS, y over its ground); on a crude
// tank's floating roof or in a tank's bund (i: in CRUDE or TANKS, dx, dz from its middle); on top of a sphere; on a
// stack's platform (ang: where round it)
export const WORKERS = [
  // at the control building: one on the way in from the car park, two talking by the wall
  { on: 'ground', x: 243.3, z: 515.5, a: Math.PI / 2, pose: 'stand' },
  { on: 'ground', x: 243.4, z: 510.2, a: 2.6, pose: 'stand' },
  { on: 'ground', x: 243.3, z: 508.4, a: .4, pose: 'work' },
  // on the ground at the process unit: at the pumps, at the heater's burners
  { on: 'process', at: [-1.2, 0, 16.6], a: Math.PI, pose: 'work' },
  { on: 'process', at: [-12, 0, 16.3], a: Math.PI, pose: 'work' },
  // up the process unit: on the main frame's decks, on a column's platform and up its ladder, on the air cooler
  { on: 'process', at: [-10.5, 12.05, .8], a: Math.PI, pose: 'reach' },
  { on: 'process', at: [-3, 24.05, -6.5], a: 0, pose: 'stand' },
  { on: 'process', at: [6, 21.18, -3.85], a: Math.PI, pose: 'work' },
  { on: 'process', at: [8.62, 15.5, -6], a: -Math.PI / 2, pose: 'climb' },
  { on: 'process', at: [18.7, 12, 8], a: -Math.PI / 2, pose: 'work' },
  // on a floating roof, in the bunds checking the valves, on top of a sphere, up a stack, at the pier's pipes
  { on: 'tank', i: 0, dx: 3, dz: 2, a: .8, pose: 'stand' },
  { on: 'bund', i: 1, dx: -11.7, dz: 0, a: Math.PI / 2, pose: 'work' },
  { on: 'bund', i: 4, dx: 0, dz: -9.2, a: 0, pose: 'work' },
  { on: 'sphere', i: 1, a: 2, pose: 'work' },
  { on: 'stack', i: 0, ang: 2.4, pose: 'reach' },
  { on: 'ground', x: 337.8, z: 549.2, a: Math.PI / 2, pose: 'work' },
]
// the workers are out by day only (night: 0 by day to 1 at night, as world/index.js has it: they go home once the sun
// is down, WORK_NIGHT), and not at all once the refinery is shut (off: turned into paperclips)
export const WORK_NIGHT = .5
export const workersOut = (night, off = false) => !off && night < WORK_NIGHT

// where each worker stands: { x, y (their feet), z, a, pose, i (which of them: their look), on, ladder? }, heightAt(x, z)
// the ground
export function workerSpots(heightAt) {
  const [px, pz] = PROCESS, py = heightAt(px, pz)
  return WORKERS.map((w, i) => {
    const s = { a: w.a ?? 0, pose: w.pose, i, on: w.on }
    if (w.on === 'ground') return { ...s, x: w.x, z: w.z, y: heightAt(w.x, w.z) }
    if (w.on === 'process') return { ...s, x: px + w.at[0], y: py + w.at[1], z: pz + w.at[2] }
    if (w.on === 'tank' || w.on === 'bund') {
      const t = w.on === 'tank' ? CRUDE[w.i] : TANKS[w.i], f = tankFloor(t, heightAt)
      return { ...s, x: t.x + w.dx, z: t.z + w.dz, y: f.y + (w.on === 'tank' ? t.h * FLOAT_ROOF : 0) }
    }
    if (w.on === 'sphere') { const p = SPHERES[w.i]; return { ...s, x: p.x, z: p.z, y: heightAt(p.x, p.z) + 2 * p.r + SPHERE_LEG + .03 } }
    if (w.on === 'stack') {
      const [x, z, h] = STACKS[w.i], r = Math.max(1.6, h * .05) * .72 + .45
      return { ...s, x: x + Math.cos(w.ang) * r, z: z + Math.sin(w.ang) * r, y: heightAt(x, z) + h * STACK_DECK + .2, a: Math.PI / 2 - w.ang + Math.PI }
    }
    throw new Error(`a worker on ${w.on}?`)
  })
}

// a rack's runs: { x, z (the middle), len, a (rotation.y that lays a run built along x on it), from, to }
export function rackRuns(path) {
  const runs = []
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1], [x1, z1] = path[i]
    runs.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, len: Math.hypot(x1 - x0, z1 - z0), a: -Math.atan2(z1 - z0, x1 - x0), from: path[i - 1], to: path[i] })
  }
  return runs
}

// the run a rack's loop is on (its longest), and the rectangle the loop covers in world coordinates: its four corners
export function loopOf(rack) {
  if (!rack.loop) return null
  const run = rackRuns(rack.path).reduce((a, b) => b.len > a.len ? b : a)
  const c = Math.cos(run.a), s = Math.sin(run.a), at = (u, v) => [run.x + u * c + v * s, run.z - u * s + v * c]
  return { run, corners: [at(-LOOP_W / 2, 0), at(LOOP_W / 2, 0), at(LOOP_W / 2, RACK_W / 2 + LOOP_D), at(-LOOP_W / 2, RACK_W / 2 + LOOP_D)] }
}

// the pipes a rack carries: on its two tiers (TIER: the beams' tops), each at an offset `o` across the rack (to its
// left, +), `r` thick, `up`: on the upper tier
export const TIER = [4.2, 6.4]
export const RACK_PIPES = [
  { o: -1.15, r: .3 }, { o: -.4, r: .3 }, { o: .35, r: .38 }, { o: 1.15, r: .22 },
  { o: -.9, r: .3, up: true }, { o: 0, r: .3, up: true }, { o: .9, r: .26, up: true },
].map(p => ({ ...p, y: (p.up ? TIER[1] : TIER[0]) - .45 + p.r }))
// at a rack's ends (drop) its pipes run on past the last bent, the lower ones DROP_OUT[0], the upper DROP_OUT[1] (so
// none crosses another on the way down) and turn down into the ground, through a footing
export const DROP_OUT = [.7, 1.6]
const PIPE_DOWN = -.3

// each pipe of a rack as one path of [x, y, z] points (y over the rack's base), with every bend a right angle: offset
// from the rack's path, round its corners, out in the loop (the upper pipes: nested U's, the pipe nearest the loop's
// side outermost, so none crosses another) and, with drop, down into the ground at both ends
export function rackPipes(path, { loop = false, drop = false } = {}) {
  const runs = rackRuns(path), dirs = runs.map(r => [(r.to[0] - r.from[0]) / r.len, (r.to[1] - r.from[1]) / r.len])
  const left = ([dx, dz]) => [-dz, dx]
  const loopRun = loop ? runs.indexOf(runs.reduce((a, b) => b.len > a.len ? b : a)) : -1
  const upper = RACK_PIPES.filter(p => p.up).sort((a, b) => a.o - b.o)
  return RACK_PIPES.map(p => {
    const pts = []
    path.forEach((P, i) => {
      // (a corner: the offset lines of the two runs meet at P + o (n1 + n2))
      const n1 = left(dirs[Math.max(0, i - 1)]), n2 = left(dirs[Math.min(dirs.length - 1, i)])
      const n = i === 0 ? n2 : i === path.length - 1 ? n1 : [n1[0] + n2[0], n1[1] + n2[1]]
      pts.push([P[0] + p.o * n[0], p.y, P[1] + p.o * n[1]])
      if (i === loopRun && p.up) {
        const run = runs[i], d = dirs[i], nn = left(d), k = upper.indexOf(p), j = upper.length - 1 - k
        const w = LOOP_W / 2 - j * .7, out = RACK_W / 2 + LOOP_D - j * .7, at = (u, v) => [run.x + u * d[0] + v * nn[0], p.y, run.z + u * d[1] + v * nn[1]]
        pts.push(at(-w, p.o), at(-w, out), at(w, out), at(w, p.o))
      }
    })
    if (drop) {
      const out = DROP_OUT[p.up ? 1 : 0], d0 = dirs[0], d1 = dirs.at(-1), a = pts[0], b = pts.at(-1)
      pts.unshift([a[0] - d0[0] * out, PIPE_DOWN, a[2] - d0[1] * out], [a[0] - d0[0] * out, p.y, a[2] - d0[1] * out])
      pts.push([b[0] + d1[0] * out, p.y, b[2] + d1[1] * out], [b[0] + d1[0] * out, PIPE_DOWN, b[2] + d1[1] * out])
    }
    return { ...p, pts }
  })
}

// what stands where, as circles ({ kind, x, z, r }) and rectangles ({ kind, rect: [x0, z0, x1, z1] }), for the tests
export function footprints() {
  const [px, pz] = PROCESS, [fx0, fx1, fz0, fz1] = PROCESS_FOOT
  return [
    ...TANKS.map(t => ({ kind: 'bund', rect: bundOf(t), tank: t })),
    ...SPHERES.map(s => ({ kind: 'sphere', x: s.x, z: s.z, r: s.r + .6 })),
    { kind: 'process', rect: [px + fx0, pz + fz0, px + fx1, pz + fz1] },
    ...STACKS.map(([x, z]) => ({ kind: 'stack', x, z, r: 2.6 })),
    { kind: 'flare', x: FLARE[0], z: FLARE[1], r: FLARE_BASE + .2 },
    { kind: 'control', rect: [CONTROL.x - CONTROL.w / 2 - CONTROL_PORCH, CONTROL.z - CONTROL.d / 2, CONTROL.x + CONTROL.w / 2, CONTROL.z + CONTROL.d / 2] },
    ...MASTS.map(([x, z]) => ({ kind: 'mast', x, z, r: .8 })),
  ]
}
