// The refinery site's models (world/refineryplan.js places them, world/places.js buildRefinery draws them): the paving
// and the site's roads, the fence, the main gate with its guard house and lifting barriers, Näste's truck loading
// terminal, the process units of each kind, the buildings (the main control house with its glazed, outward-leaning top
// floors, the office, canteen, halls, workshop, fire station, lab, substations and the units' own small control
// houses), the cooling tower, the LPG bullets and the tanker jetty with its loading arms. Most of it as parts (kit.js
// part: geometry with its colour), so the site merges them into a few meshes. Everything in world units, round the
// origin unless said.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, MAT, mesh, signMesh, instanced } from '../../world/kit.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { standardMat } from '../../world/material.js'
import { crownMat, LEAVES, BIRCH, PINE } from '../nature/tree.js'
import { wornAsphalt } from '../../world/roadmesh.js'
import { pavingSurface, pavingFringe } from '../../world/refinerypaving.js'
import { pipeMaze } from '../../world/pipemaze.js'
import { RED, PIPE, PIPE2, ALU, WHITE, STEEL, CONC, SOOT, COLUMNS, pipeParts, frameParts, columnParts, processParts } from './refinery.js'
import { TANKER_PAINT } from '../vehicles/tanker.js'
import { FENCE_H, ARM, GATE, LEAF, GUARD, BAYS, BAY_X, CANOPY, PARKING, CDU_K, FLOOR_H, CONTROL_FLOORS, SPHERE_LEG } from '../../world/refineryplan.js'

// the Näste green and the site's concrete and paint
export const NASTE = 0x1f7a46
const CONCRETE = 0x8f8c84, YELLOW = 0xe3b52a, DARK = 0x2f3335, GLASS_FRAME = 0x3b4248

// a seeded random source (the units' look, each its own)
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
// a straight strip from a to b ([x, z]), w wide and t thick, its top at y; colour c
const strip = (a, b, w, t, y, c) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  return part(box(len, t, w), c, { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: y - t, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) })
}
// a bar from p to q ([x, y, z]), r thick
function bar(p, q, r, c, seg = 5) {
  const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), len = A.distanceTo(B), m = A.clone().add(B).multiplyScalar(.5)
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
  return part(new THREE.CylinderGeometry(r, r, len, seg), c, { x: m.x, y: m.y, z: m.z, rx: e.x, ry: e.y, rz: e.z })
}

// ---------- the paving ----------
// the site's asphalt, roads and markings in one mesh (world/refinerypaving.js), laid flat (the site is levelled where it
// is paved), with the fringe that fades it into the grass, and the gate's speed bumps
const surfaceMesh = ({ pos, col, uv, idx }, mat) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, col.length / (pos.length / 3)))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return mesh(g, mat, { shadow: false })
}
export function sitePaving(roads, y, heightAt) {
  const g = new THREE.Group(), p = []
  for (const [bx, lz] of [[GATE.bar.in, GATE.z + GATE.lane], [GATE.bar.out, GATE.z - GATE.lane]])
    for (let k = 0; k < 4; k++) { const x = bx + (lz > GATE.z ? -6 : 6) + k * .35; p.push(strip([x, lz - 1.8], [x, lz + 1.8], .35, .1, y + .2, k % 2 ? DARK : YELLOW)) }
  const fringe = surfaceMesh(pavingFringe(heightAt), wornAsphalt(-2, { transparent: true, depthWrite: false }))
  fringe.name = 'refinery-fringe'
  const top = surfaceMesh(pavingSurface(roads, y), wornAsphalt(-2))
  top.name = 'refinery-paving'
  g.add(top, fringe, mesh(merge(p), MAT.vc, { shadow: false }))
  return g
}

// ---------- the abandoned corner ----------
// a merged geometry left to the weather: its colours gone to rust in blotches and runs, mossy near the ground (y)
const RUST = [0x7a3a1c, 0x5a2a17, 0x94522a].map(c => { const q = new THREE.Color(c); return [q.r, q.g, q.b] }), MOSS = new THREE.Color(0x4d5a2c).toArray()
export function rusted(geo, y) {
  const p = geo.attributes.position, c = geo.attributes.color, at = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v) }
  for (let i = 0; i < p.count; i++) {
    // (by place, so the corners of neighbouring faces agree)
    const x = Math.round(p.getX(i) * 4), h = p.getY(i) - y, z = Math.round(p.getZ(i) * 4), n = at(x, z, Math.round(h)), R = RUST[Math.floor(at(x, z, 5) * 3)]
    const rust = .45 + .55 * n, moss = Math.max(0, 1 - h / 2.5) * .55 * at(x, z, 9)
    c.setXYZ(i, ...[c.getX(i), c.getY(i), c.getZ(i)].map((v, k) => (v * .55 * (1 - rust) + R[k] * rust) * (1 - moss) + MOSS[k] * moss))
  }
  return geo
}
// the rust's colours for the pipes, one picked by i
export const rustPipe = i => [0x6e351b, 0x84482a, 0x57301f, 0x70574a][i % 4]
// the bushes ([{ x, y, z, s, a }]): low clumps of leaves, swaying and turning with the seasons as the trees do
export function bushMesh(list) {
  const blob = (x, y, z, r) => new THREE.IcosahedronGeometry(1).scale(r, r * .8, r).translate(x, y, z)
  const geo = mergeGeometries([blob(0, .6, 0, .9), blob(.75, .45, .3, .6), blob(-.6, .4, .5, .65)])
  const p = geo.attributes.position
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => .75 + .25 * p.getY(Math.floor(i / 3))), 3))
  return instanced(geo, crownMat(), list.map(({ x, y, z, s, a }, i) => ({ x, y, z, s, ry: a, color: LEAVES[i % 3 ? BIRCH : PINE][i % 4] })))
}

// ---------- the fence ----------
// along runs ([a, b] each, refineryplan.js fenceRuns) at height y: posts every 3, three rails, barbed wire on arms
// leaning out at the top (outside: to the runs' left, as the fence goes round clockwise); the steel as parts, the mesh
// between the posts one see-through mesh. Returns { steel: parts, fabric: geometry }
export const FENCE_STEP = 3
export function fenceParts(runs, y) {
  const steel = [], fabric = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, n = Math.max(1, Math.round(len / FENCE_STEP))
    // (outside: the left of the way round, which on the map, z down, is (uz, -ux))
    const ox = uz, oz = -ux
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ux * len * k / n, z = a[1] + uz * len * k / n
      steel.push(part(box(.1, FENCE_H, .1), 0x8a9094, { x, z, y }))
      steel.push(bar([x, y + FENCE_H, z], [x + ox * .45, y + FENCE_H + .4, z + oz * .45], .03, 0x8a9094, 4))
    }
    for (const h of [.1, FENCE_H * .5, FENCE_H - .05]) steel.push(strip(a, b, .05, .05, y + h, 0x8a9094))
    for (const [h, o] of [[.15, .15], [.27, .3], [.38, .43]]) steel.push(bar([a[0] + ox * o, y + FENCE_H + h, a[1] + oz * o], [b[0] + ox * o, y + FENCE_H + h, b[1] + oz * o], .015, 0x6e7478, 3))
    fabric.push(new THREE.PlaneGeometry(len, FENCE_H - .15).translate(0, FENCE_H / 2, 0).rotateY(-Math.atan2(uz, ux)).translate((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2))
  }
  const fg = merge(fabric.map(g => part(g, 0xffffff)))
  return { steel, fabric: fg }
}
export const fenceFabricMat = () => standardMat({ color: 0x7f878b, transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false, roughness: .6, metalness: .4 })

// ---------- the main gate ----------
// at GATE (world), ground y: the island with the guard house, a canopy over both lanes with Näste's name on it, the two
// lifting barriers (arms: their pivots, turned with rotation.z to lift: 0 down, π/2 up), the sliding gates across the
// fence's gap (leaves: each shut at position.z 0, open at its slide). Returns { group, arms: [{ pivot, x, z }], leaves:
// [{ obj, x, side, slide }] } (side: 1 the way in's half of the gap, -1 the way out's)
export function gateModel(y) {
  const g = new THREE.Group(), p = [], win = [], lamp = []
  const { x: gx, z: gz, lane } = GATE, ix0 = gx + 1.5, ix1 = gx + 16
  // the island: a kerb in yellow and black, the guard house on it
  p.push(part(box(ix1 - ix0, .22, 2.8), CONCRETE, { x: (ix0 + ix1) / 2, z: gz, y }))
  for (let x = ix0; x < ix1; x += 1) for (const s of [-1, 1]) p.push(part(box(.5, .24, .12), (Math.round(x) % 2) ? YELLOW : DARK, { x: x + .25, z: gz + s * 1.42, y }))
  const { w, d, h } = GUARD, hx = GUARD.x, y1 = y + .22
  p.push(part(box(w, .8, d), 0xd9d6cc, { x: hx, z: gz, y: y1 }))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(box(.18, h - .8, .18), 0xd9d6cc, { x: hx + sx * (w / 2 - .09), z: gz + sz * (d / 2 - .09), y: y1 + .8 }))
  p.push(part(box(w + .8, .3, d + .8), NASTE, { x: hx, z: gz, y: y1 + h }), part(box(w + .9, .12, d + .9), 0xe8e8e4, { x: hx, z: gz, y: y1 + h + .3 }))
  // (its windows all round, from the sill to the roof: the guard sees both lanes)
  win.push(part(box(w - .3, h - 1.1, d - .3), 0xffffff, { x: hx, z: gz, y: y1 + .85 }))
  // a door on its east end, an air conditioner on its roof
  p.push(part(box(.08, 2.1, .9), 0x3b4f63, { x: hx + w / 2 + .01, z: gz, y: y1 }), part(box(1, .5, .7), 0x9aa0a3, { x: hx - .6, z: gz, y: y1 + h + .42 }))
  // the canopy over both lanes: four posts, a deck, Näste's name across both faces
  const cx = (ix0 + ix1) / 2, cw = ix1 - ix0 + 2, cd = 2 * lane + 7, ch = 6
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(box(.45, ch, .45), 0xe8e8e4, { x: cx + sx * (cw / 2 - 1.5), z: gz + sz * (cd / 2 - .3), y }))
  p.push(part(box(cw, .9, cd), 0xf0f0ec, { x: cx, z: gz, y: y + ch }), part(box(cw + .05, .5, cd + .05), NASTE, { x: cx, z: gz, y: y + ch + .25 }))
  for (const sz of [-1, 1]) for (let k = 0; k < 3; k++) lamp.push(part(box(1.4, .08, .4), 0xffffff, { x: cx - 4 + k * 4, z: gz + sz * lane, y: y + ch - .08 }))
  for (const sx of [-1, 1]) {
    const s = signMesh('NÄSTE', cd * .7, .8, { w: 256, h: 30, bg: '#1f7a46', fg: '#fff', font: '800 26px Rubik, sans-serif' })
    s.position.set(cx + sx * (cw / 2 + .04), y + ch + .45, gz); s.rotation.y = sx * Math.PI / 2
    g.add(s)
  }
  // the barriers: a post at the island's edge, the arm across its lane (red and white) with its counterweight
  const arms = []
  for (const [bx, sz] of [[GATE.bar.in, 1], [GATE.bar.out, -1]]) {
    const pz = gz + sz * 1.2
    p.push(part(box(.45, 1.1, .45), YELLOW, { x: bx, z: pz, y: y1 }), part(box(.5, .2, .5), DARK, { x: bx, z: pz, y: y1 + 1.1 }))
    const pivot = new THREE.Group()
    pivot.position.set(bx, y1 + 1.05, pz)
    const armParts = [part(box(.5, .35, .35), DARK, { x: -.4, y: -.17 })]
    for (let k = 0; k < 8; k++) armParts.push(part(box(ARM / 8, .12, .1), k % 2 ? 0xffffff : 0xd63f2e, { x: (k + .5) * ARM / 8, y: -.06 }))
    const arm = mesh(merge(armParts), MAT.vc)
    pivot.add(arm)
    // (local +x across the lane: towards +z for the way in, -z for the way out)
    pivot.userData.turn = sz > 0 ? -Math.PI / 2 : Math.PI / 2
    pivot.rotation.set(0, pivot.userData.turn, 0)
    g.add(pivot)
    arms.push({ pivot, x: bx, z: gz + sz * lane })
  }
  // the sliding gates: a leaf across each half of the gap, meeting in the middle, on a rail outside the fence that goes on
  // beside it for them to slide out along
  const leaves = [], L = (GATE.z1 - GATE.z0) / 2, lx = gx - LEAF.out
  p.push(part(box(.2, .05, 4 * L + 1), DARK, { x: lx, z: gz, y: y + .1 }))
  for (const side of [-1, 1]) {
    const bars = [part(box(.06, LEAF.h - .3, L - .1), 0x7c8387, { x: lx, z: gz + side * L / 2, y: y + .3 })]
    for (const h of [.2, LEAF.h / 2, LEAF.h]) bars.push(part(box(.16, .14, L), 0x9aa0a4, { x: lx, z: gz + side * L / 2, y: y + h }))
    for (let k = 0; k <= 7; k++) bars.push(part(box(.14, LEAF.h - .1, .1), 0x9aa0a4, { x: lx, z: gz + side * (.05 + (L - .1) * k / 7), y: y + .2 }))
    const obj = mesh(merge(bars), MAT.vcShiny)
    g.add(obj)
    leaves.push({ obj, x: lx, side, slide: side * (L + .3) })
  }
  // the gate's posts, tall, either side of the gap
  for (const z of [GATE.z0, GATE.z1]) p.push(part(box(.4, 3.2, .4), 0x6e7478, { x: gx, z, y }))
  g.add(mesh(merge(p), MAT.vcShiny), mesh(merge(win), MAT.glass, { shadow: false }), mesh(merge(lamp), MAT.lamp, { shadow: false }))
  return { group: g, arms, leaves }
}

// ---------- Näste's truck loading terminal ----------
// at ground y: the canopy over the bays on columns along the islands, Näste's name along it; on each island between
// the lanes a steel platform with its stair and railing, the meters, and a loading arm for the lane south of it,
// fed by the product pipes along the canopy's underside; the parked trucks' tankers in some of the parking bays.
// Returns { group, arms: [{ up: mesh, down: mesh }] per bay (down: let down onto a truck at the bay, up: stowed) }
export const ARM_X = BAY_X - 5.2
export function terminalModel(y) {
  const g = new THREE.Group(), p = [], lamp = []
  const [cx0, cz0, cx1, cz1] = CANOPY, cx = (cx0 + cx1) / 2, cz = (cz0 + cz1) / 2, H = 6.6
  const islands = [BAYS[0] - 3.5, ...BAYS.map(z => z + 3.5)]
  for (const iz of islands) {
    // (the island: a kerb, bollards at its ends)
    p.push(part(box(cx1 - cx0 - 2, .22, 1.8), CONCRETE, { x: cx, z: iz, y }))
    for (const x of [cx0 + .6, cx1 - .6]) p.push(part(cyl(.18, .18, 1.1, 8), YELLOW, { x, z: iz, y }))
    // (the canopy's columns on it)
    for (const x of [cx0 + 2.5, cx1 - 2.5]) p.push(part(box(.5, H, .5), 0xe8e8e4, { x, z: iz, y }))
    // (the meters' cabinet and the earthing box)
    p.push(part(box(1.2, 1.6, .6), 0x2f6aa0, { x: cx + 4, z: iz, y: y + .22 }), part(box(.4, .7, .3), YELLOW, { x: cx + 6, z: iz, y: y + .22 }))
  }
  // the platforms (one an island that has a lane south of it) and the arms over the lane
  const arms = []
  BAYS.forEach(z => {
    const iz = z - 3.5, py = y + 2.4
    p.push(part(box(5, .15, 1.6), 0x8d9294, { x: ARM_X, z: iz, y: py }))
    for (const sx of [-1, 1]) p.push(part(box(.1, 2.4, .1), STEEL, { x: ARM_X + sx * 2.4, z: iz - .7, y }), part(box(.1, 2.4, .1), STEEL, { x: ARM_X + sx * 2.4, z: iz + .7, y }))
    p.push(part(box(5, .05, .05), YELLOW, { x: ARM_X, z: iz - .75, y: py + 1.05 }), part(box(5, .05, .05), YELLOW, { x: ARM_X, z: iz + .75, y: py + 1.05 }))
    // (the stair up to it, from the west)
    for (let k = 0; k < 8; k++) p.push(part(box(.3, .08, 1), STEEL, { x: ARM_X - 2.8 - k * .3, z: iz, y: py - (k + 1) * .3 }))
    // (the riser down from the pipes overhead to the arm's swivel)
    p.push(part(cyl(.17, .17, H - 2.6, 8), PIPE, { x: ARM_X, z: iz + .3, y: py }))
    // the arm: down onto the truck's hatch, or stowed up against the riser
    const swivel = [ARM_X, py + 1.6, iz + .3]
    const downParts = [part(ball(.25, 1), STEEL, { x: swivel[0], y: swivel[1], z: swivel[2] }),
      bar(swivel, [ARM_X, py + 1.9, z - .3], .13, 0xc9ccc8, 8), bar([ARM_X, py + 1.9, z - .3], [ARM_X, y + 2.9, z - .3], .11, 0xc9ccc8, 8),
      part(box(.5, .3, .5), DARK, { x: ARM_X, y: y + 2.75, z: z - .3 }), part(box(.4, .4, .4), 0xd9a52a, { x: ARM_X, y: swivel[1] + .4, z: swivel[2] - .5 })]
    const upParts = [part(ball(.25, 1), STEEL, { x: swivel[0], y: swivel[1], z: swivel[2] }),
      bar(swivel, [ARM_X + .1, py + 1.75, iz + 2], .13, 0xc9ccc8, 8), bar([ARM_X + .1, py + 1.75, iz + 2], [ARM_X + .1, py + .6, iz + 2], .11, 0xc9ccc8, 8),
      part(box(.4, .4, .4), 0xd9a52a, { x: ARM_X, y: swivel[1] + .4, z: swivel[2] - .5 })]
    const up = mesh(merge(upParts), MAT.vcShiny), down = mesh(merge(downParts), MAT.vcShiny)
    down.visible = false
    g.add(up, down)
    arms.push({ up, down, z })
  })
  // the canopy: its deck, the green band with the name along both long sides, lamps under it
  p.push(part(box(cx1 - cx0, .7, cz1 - cz0), 0xf0f0ec, { x: cx, z: cz, y: y + H }), part(box(cx1 - cx0 + .05, .55, cz1 - cz0 + .05), NASTE, { x: cx, z: cz, y: y + H + .1 }))
  for (const z of BAYS) for (const x of [cx - 6, cx + 6]) lamp.push(part(box(2, .08, .5), 0xffffff, { x, z, y: y + H - .08 }))
  for (const s of [-1, 1]) {
    const sg = signMesh('NÄSTE  ·  LASTNING', (cz1 - cz0) * .7, .55, { w: 512, h: 26, bg: '#1f7a46', fg: '#fff', font: '800 22px Rubik, sans-serif' })
    sg.position.set(cx + s * ((cx1 - cx0) / 2 + .04), y + H + .38, cz); sg.rotation.y = s * Math.PI / 2
    g.add(sg)
  }
  // the product pipes along its underside, north to south, over each riser (gasoline green, diesel yellow, bio grey)
  for (const [dx, c] of [[-.5, PIPE], [0, 0xd9b84a], [.5, ALU]]) p.push(bar([ARM_X + dx, y + H - .6, cz0 + 1], [ARM_X + dx, y + H - .6, cz1 - 1], .14, c, 8))
  // and down the canopy's north-west column into the ground, to the rack (refineryplan.js RACKS)
  p.push(bar([ARM_X, y + H - .6, cz1 - 1], [ARM_X, y + H - .6, cz1 + 3.5], .2, PIPE, 8))
  // the trucks waiting in the parking bays (some): a tractor, painted as the tankers on the road, and its tanker
  PARKING.forEach(([x0, z0, x1], i) => {
    if (i === 1 || i === 3) return
    const x = (x0 + x1) / 2, z = z0 + 1
    p.push(...parkedTruck(TANKER_PAINT[i % TANKER_PAINT.length]).map(q => q.translate(x, y, z)))
  })
  g.add(mesh(merge(p), MAT.vcShiny), mesh(merge(lamp), MAT.lamp, { shadow: false }))
  return { group: g, arms }
}
// a parked truck, its cab at the origin facing -z, its tanker behind it along +z: a rough one (it stands still, far off)
function parkedTruck(paint) {
  const p = []
  p.push(part(box(2.2, 2.2, 2.2), paint, { y: .8, z: 1.2 }), part(box(2.05, .8, .1), DARK, { y: 2, z: .08 }))
  p.push(part(box(2, .35, 12), DARK, { y: .7, z: 8 }))
  p.push(part(cyl(1.15, 1.15, 10.4, 16), 0xdfe3e4, { rx: Math.PI / 2, y: 2.15, z: 3.4 }))
  p.push(part(box(2.3, .12, 10.4), 0x9aa0a3, { y: 3.3, z: 8.6 }))
  for (const z of [1.4, 4, 11.2, 12.4]) for (const sx of [-1, 1]) p.push(part(cyl(.5, .5, .4, 10), 0x202224, { rz: Math.PI / 2, x: sx * .95, y: .5, z }))
  return p
}

// ---------- the process units ----------
// a unit's parts round its middle, its rack side towards -x before its turn u.a (refineryplan.js UNITS): each kind its
// own, varied by its seed. A concrete pad under each, a pipe run along its rack side
export function unitParts(u) {
  const r = rng(u.seed + 1), p = [], { w, d } = u, V = []
  p.push(part(box(w, .2, d), 0x7b7a74, { y: -.1 }))
  const kind = KINDS[u.kind] ?? KINDS.frame
  p.push(...kind(w, d, r, V))
  // the tangle of pipes between its vessels (world/pipemaze.js), and its night lamps
  const pipes = unitMaze(u, V)
  const lamps = [], red = []
  // (a lamp on each platform of each tall vessel, a red warning light on top of the tallest; a lamp pole at each
  // corner of the pad)
  for (const v of V) {
    for (let k = 7; k < v.h - 2; k += 7) { const a = r() * Math.PI * 2; lamps.push(part(box(.35, .3, .35), 0xffffff, { x: v.x + Math.cos(a) * (v.r + .85), z: v.z + Math.sin(a) * (v.r + .85), y: k + 1.3 })) }
    if (v.h > 18) red.push(part(box(.3, .3, .3), 0xffffff, { x: v.x, z: v.z, y: v.h + .05 }))
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - .5), z = sz * (d / 2 - .5)
    p.push(part(cyl(.08, .12, 7, 6), 0x9aa0a3, { x, z }), part(box(.9, .12, .3), 0x6f787c, { x: x - sx * .3, z, y: 7 }))
    lamps.push(part(box(.6, .14, .26), 0xffffff, { x: x - sx * .35, z, y: 6.88 }))
  }
  // (the run of pipes along its rack side, into the ground at both ends)
  for (const [k, c] of [[0, PIPE], [1, PIPE2], [2, ALU]]) {
    const x = -w / 2 + .8 + k * .6
    p.push(...pipeParts([[x, -.3, -d / 2 + 1], [x, 1, -d / 2 + 1], [x, 1, d / 2 - 1], [x, -.3, d / 2 - 1]], .22, c))
  }
  const turn = g => g.rotateY(u.a ?? 0), out = p.map(turn)
  // (the pipes turned with it: in its frame round its middle, as the parts)
  const c = Math.cos(u.a ?? 0), sn = Math.sin(u.a ?? 0), tp = ([x, y, z]) => [x * c + z * sn, y, -x * sn + z * c]
  return Object.assign(out, { lamps: lamps.map(turn), red: red.map(turn), pipes: pipes.map(q => ({ ...q, pts: q.pts.map(tp) })) })
}
// drums lying on saddles and pumps beside them
const drum = (x, z, len, rr, c = ALU) => [part(cyl(rr, rr, len, 12), c, { x, y: rr + .5, z, rz: Math.PI / 2 }), part(box(.5, rr + .3, rr * 1.6), 0x8d9294, { x: x - len / 3, z }), part(box(.5, rr + .3, rr * 1.6), 0x8d9294, { x: x + len / 3, z })]
const pump = (x, z) => [part(box(1, .8, .7), 0x2f6aa0, { x, z }), part(cyl(.3, .3, .6, 8), 0x2f6aa0, { x: x + .3, z, y: .8 })]
// an air cooler on legs: its bays of fans on top
const airCooler = (x, z, w, d, h) => {
  const out = [part(box(w, .7, d), 0x9aa0a3, { x, z, y: h })]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(part(box(.3, h, .3), STEEL, { x: x + sx * (w / 2 - .2), z: z + sz * (d / 2 - .2) }))
  const n = Math.max(1, Math.round(w / 3))
  for (let k = 0; k < n; k++) for (const sz of [-d / 4, d / 4]) out.push(part(cyl(1.1, 1.1, .1, 14), 0x41474a, { x: x - w / 2 + (k + .5) * w / n, z: z + sz, y: h + .7 }))
  return out
}
// a unit's pipes (pipeMaze) among its vessels V ([{ x, z, r, h, y0 }], what its kind recorded), seeded by the unit
export const unitMaze = (u, V) => pipeMaze({ w: u.w, d: u.d, vessels: V, n: MAZE_N, top: 20, seed: u.seed })
export const MAZE_N = 26
// the mazes' pipes (pipes: world coordinates, axis-aligned runs) as three instanced meshes, whatever their number: the
// runs (open 6-sided tubes), the joints at the bends (a ball, bigger than the pipe, or a plain elbow, just round it)
// and the flanges where they meet a vessel; each instance coloured. Returns [runs, joints, flanges]
const RUN_GEO = () => part(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), 0xffffff)
const JOINT_GEO = () => part(new THREE.SphereGeometry(1, 8, 5), 0xffffff)
const FLANGE_GEO = () => part(cyl(1, 1, 1, 8), 0xffffff)
export function mazeMeshes(pipes) {
  const runs = [], joints = [], flanges = []
  for (const { pts, r, color, ball: bj } of pipes) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      if (len < 1e-6) continue
      const ax = Math.abs(b[0] - a[0]) > 1e-6 ? 'x' : Math.abs(b[2] - a[2]) > 1e-6 ? 'z' : 'y'
      runs.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, sx: r, sy: len, sz: r, rz: ax === 'x' ? Math.PI / 2 : 0, rx: ax === 'z' ? Math.PI / 2 : 0, color })
      if (i < pts.length - 1) joints.push({ x: b[0], y: b[1], z: b[2], s: bj ? r * 1.7 : r * 1.12, color })
    }
    for (const [e, n] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) if (e[1] > 0) {
      const ax = Math.abs(n[0] - e[0]) > Math.abs(n[2] - e[2]), sg = ax ? Math.sign(n[0] - e[0]) : Math.sign(n[2] - e[2])
      flanges.push({ x: e[0] + (ax ? sg * .1 : 0), y: e[1], z: e[2] + (ax ? 0 : sg * .1), sx: r * 1.6, sy: .14, sz: r * 1.6, rz: ax ? Math.PI / 2 : 0, rx: ax ? 0 : Math.PI / 2, color })
    }
  }
  return [
    instanced(RUN_GEO(), MAT.vcShiny, runs, { shadow: true }),
    instanced(JOINT_GEO(), MAT.vcShiny, joints, { shadow: false }),
    instanced(FLANGE_GEO(), MAT.vcShiny, flanges, { shadow: false }),
  ]
}
// the vessels of the old process unit (the crude unit, at CDU_K): its columns, and its frame's two big drums
const CDU_VESSELS = COLUMNS.map(([x, z, h, r]) => ({ x: x * CDU_K, z: z * CDU_K, h: h * CDU_K, r: r * CDU_K }))
const KINDS = {
  // the crude unit: the old process unit, smaller
  cdu: (w, d, r, V) => { V.push(...CDU_VESSELS); return processParts().map(g => g.scale(CDU_K, CDU_K, CDU_K)) },
  // columns in a steel frame with decks, an air cooler on top, drums and pumps below
  frame(w, d, r, V) {
    const p = [], fw = w * .45, fd = d * .55, lv = [4.5, 9, 13.5].slice(0, 2 + (r() * 2 | 0))
    for (const g of frameParts(fw, fd, lv, { decks: lv })) p.push(g.translate(-w * .12, 0, -d * .08))
    p.push(...airCooler(-w * .12, -d * .08, fw, fd, Math.max(...lv) + .1))
    const n = 2 + (r() * 2 | 0)
    for (let k = 0; k < n; k++) {
      const h = 13 + r() * 12, rr = .9 + r() * .9, x = w * .18 + k * (w * .28 / n), z = d * .2 - (k % 2) * d * .35
      p.push(...columnParts(x, z, h, rr, { platforms: true })); V.push({ x, z, h, r: rr })
    }
    p.push(...drum(-w * .12, d * .36, 5.5, .9), ...drum(w * .25, d * .38, 4.5, .8, WHITE), ...pump(-w * .3, d * .38), ...pump(w * .05, d * .38))
    // (the overhead line from the tallest column down to the drums)
    p.push(...pipeParts([[w * .18, 11, d * .2], [w * .18 + 0, 11, d * .36], [w * .18, 1.4, d * .36]], .22, PIPE))
    return p
  },
  // the cat cracker: the reactor and the regenerator side by side in a tall frame, the riser and standpipes between
  fcc(w, d, r, V) {
    const p = [], h = 20 + r() * 6
    for (const g of frameParts(w * .42, d * .55, [7, 14, h - 2], { decks: [7, 14] })) p.push(g.translate(-w * .05, 0, 0))
    p.push(part(cyl(2.4, 2.4, h * .55, 16), WHITE, { x: -w * .15, y: h * .3 }), part(cone(2.4, 2.5, 16), 0xbfc3c4, { x: -w * .15, y: h * .85 }), part(cyl(1.4, 2.4, 2.5, 16), 0xbfc3c4, { x: -w * .15, y: h * .3 - 2.5 }))
    p.push(part(cyl(3.4, 3.4, h * .45, 16), 0xd6d3c9, { x: w * .08, y: h * .25 }), part(cone(3.4, 2.6, 16), 0xbfc3c4, { x: w * .08, y: h * .7 }))
    for (const s of [-1, 1]) p.push(bar([-w * .15 + .8, h * .3, s * .8], [w * .08 - 1.5, h * .2, s * .8], .45, 0xbfc3c4, 8))
    p.push(part(cyl(.5, .5, h * .5, 8), 0xbfc3c4, { x: -w * .03, y: .3 }))
    // (its flue gas stack and the boiler box)
    p.push(part(box(5, 6, 4), 0x8d9192, { x: w * .35, z: -d * .2 }), part(cyl(.9, 1.1, h + 4, 12), CONC, { x: w * .38, z: -d * .25 }), part(cyl(.92, .92, 1.5, 12), SOOT, { x: w * .38, z: -d * .25, y: h + 4 }))
    const ch = 16 + r() * 6
    p.push(...columnParts(w * .3, d * .28, ch, 1.1))
    V.push({ x: -w * .15, z: 0, r: 2.4, h: h * .85, y0: h * .3 - 2.5 }, { x: w * .08, z: 0, r: 3.4, h: h * .7 }, { x: w * .3, z: d * .28, r: 1.1, h: ch }, { x: w * .38, z: -d * .25, r: 1.1, h: h + 4 })
    p.push(...drum(w * .2, -d * .38, 5, .9), ...pump(-w * .3, d * .4), ...pump(-w * .15, d * .4))
    return p
  },
  // the reformer: the long furnace with a row of stacks, three reactors in a row beside it
  reformer(w, d, r, V) {
    const p = [], fl = w * .7
    p.push(part(box(fl, 7, d * .28), 0x8d9192, { x: -w * .05, z: -d * .25 }), part(box(fl + .4, .3, d * .28 + .4), 0x5f6466, { x: -w * .05, z: -d * .25, y: 7 }))
    for (let k = 0; k < 4; k++) p.push(part(cyl(.5, .6, 8 + r() * 3, 8), CONC, { x: -w * .05 - fl / 2 + (k + .5) * fl / 4, z: -d * .25, y: 7.3 }))
    for (let k = 0; k < 3; k++) {
      const x = -w * .3 + k * w * .25
      p.push(part(cyl(1.3, 1.3, 7, 14), 0xd6d3c9, { x, z: d * .12, y: .5 }), part(ball(1.3, 2), 0xd6d3c9, { x, z: d * .12, y: 7.5 }))
      V.push({ x, z: d * .12, r: 1.3, h: 8.8 })
      p.push(...pipeParts([[x, 8.7, d * .12], [x, 9.6, d * .12], [x, 9.6, -d * .1], [x, 7, -d * .1]], .25, ALU))
    }
    const ch = 15 + r() * 6
    p.push(...airCooler(w * .25, d * .3, 7, 4, 6), ...columnParts(w * .38, d * .05, ch, 1.2))
    V.push({ x: w * .38, z: d * .05, r: 1.2, h: ch })
    p.push(...drum(-w * .15, d * .38, 6, .9, WHITE), ...pump(w * .05, d * .42))
    return p
  },
  // hydrotreating / hydrocracking: thick-walled reactors on a plinth, the compressor house, separators and a column
  hydro(w, d, r, V) {
    const p = []
    p.push(part(box(w * .3, 1.2, d * .4), 0xa9aaa4, { x: -w * .2, z: -d * .15 }))
    for (const s of [-1, 1]) V.push({ x: -w * .2 + s * 2.5, z: -d * .15, r: 1.7, h: 14.9 })
    for (const s of [-1, 1]) p.push(part(cyl(1.7, 1.7, 11 + r() * 3, 16), 0x9ea4a6, { x: -w * .2 + s * 2.5, z: -d * .15, y: 1.2 }), part(ball(1.7, 2), 0x9ea4a6, { x: -w * .2 + s * 2.5, z: -d * .15, y: 13.2 }))
    // (the compressor house: a shed with a gable roof, its louvres)
    p.push(part(box(w * .3, 5, d * .35), 0xc9c4b4, { x: w * .22, z: d * .22 }), part(box(w * .3 + .4, .4, d * .35 + .4), 0x6c6f70, { x: w * .22, z: d * .22, y: 5 }))
    for (let k = 0; k < 4; k++) p.push(part(box(1, .6, .05), 0x6c6f70, { x: w * .22 - w * .1 + k * w * .07, z: d * .22 + d * .175 + .03, y: 3.5 }))
    const ch = 14 + r() * 8
    p.push(...columnParts(w * .3, -d * .22, ch, 1.2), ...airCooler(w * .02, -d * .2, 6, 4, 7))
    p.push(part(cyl(1, 1, 5, 12), WHITE, { x: -w * .02, z: d * .3, y: .4 }), part(ball(1, 1), WHITE, { x: -w * .02, z: d * .3, y: 5.4 }))
    V.push({ x: w * .3, z: -d * .22, r: 1.2, h: ch }, { x: -w * .02, z: d * .3, r: 1, h: 6.4 }, { x: w * .22, z: d * .22, r: Math.min(w * .15, d * .175), h: 5.4 })
    p.push(...drum(-w * .3, d * .35, 4.5, .8), ...pump(-w * .1, d * .42))
    return p
  },
  // sulfur recovery: low vessels and the reaction furnace, the incinerator's tall thin stack, the yellow pit
  sulfur(w, d, r, V) {
    const p = []
    p.push(part(cyl(1.4, 1.4, w * .4, 14), 0x8d9192, { x: -w * .1, y: 1.9, z: -d * .2, rz: Math.PI / 2 }))
    for (let k = 0; k < 3; k++) p.push(...drum(-w * .25 + k * w * .2, d * .12, 3.6, .8, ALU))
    p.push(part(cyl(.7, .9, 20 + r() * 6, 10), 0xc9c2b6, { x: w * .35, z: -d * .25 }), part(cyl(.72, .72, 1.2, 10), SOOT, { x: w * .35, z: -d * .25, y: 20 }))
    p.push(part(box(5, .5, 3), 0xe3c534, { x: w * .1, z: d * .38 }), part(box(5.4, .3, 3.4), 0x8d9294, { x: w * .1, z: d * .38 }))
    const ch = 11 + r() * 4, sh = 20
    p.push(...columnParts(w * .3, d * .2, ch, .9), ...pump(-w * .35, d * .4))
    // (two upright drums: the condenser's and the knock-out drum)
    const d1 = [w * .18, -d * .33, 9, 1.1], d2 = [-w * .39, d * .24, 8, .9]
    for (const [x, z, h, rr] of [d1, d2]) p.push(...columnParts(x, z, h, rr, { platforms: false }))
    V.push({ x: w * .3, z: d * .2, r: .9, h: ch }, { x: w * .35, z: -d * .25, r: .9, h: sh }, ...[d1, d2].map(([x, z, h, rr]) => ({ x, z, h, r: rr })))
    for (const g of frameParts(w * .25, d * .3, [4, 8], { decks: [4] })) p.push(g.translate(-w * .25, 0, -d * .2 + .5))
    return p
  },
}

// ---------- the buildings ----------
// a building's parts round its middle (its front, door and name, on +z before its turn b.a), and its windows' (glass)
// and lamps' parts. b: refineryplan.js BUILDINGS' (or a unit's hut). Returns { body, glass, lamps, sign: [text, w, x,
// y, z] in its own frame (or null) }
const WALLS = { office: 0xe4e1d8, canteen: 0xb98a5a, hall: 0xc7ccce, workshop: 0xb8bcbd, fire: 0xe8e6e0, lab: 0xf0efea, substation: 0xb9b4a6, hut: 0xa7b6bf, control: 0xcfcab9 }
export function buildingParts(b) {
  if (b.kind === 'control') return controlHouse(b)
  const { w, d, h } = b, p = [], gl = [], lm = [], wall = WALLS[b.kind] ?? 0xd2cdbd
  p.push(part(box(w + .5, .3, d + .5), 0xa9aaa4, { y: -.2 }), part(box(w, h, d), wall))
  // (the roof: its membrane and parapet; a hall's low gable instead)
  if (b.kind === 'hall' || b.kind === 'workshop' || b.kind === 'fire') {
    const g = new THREE.CylinderGeometry(1, 1, w + .4, 3, 1).rotateZ(Math.PI / 2).scale(1, .35, (d + .6) / 1.73)
    p.push(part(g, 0x5d6266, { y: h + .17 }))
    for (let x = -w / 2 + 1; x < w / 2; x += 1.2) for (const s of [-1, 1]) p.push(part(box(.08, h - .3, .05), 0xa9adaf, { x, z: s * (d / 2 + .02), y: .2 }))
  } else {
    p.push(part(box(w - .3, .1, d - .3), 0x6c6f70, { y: h }))
    for (const s of [-1, 1]) p.push(part(box(w, .4, .2), 0xc4bfae, { y: h, z: s * (d / 2 - .1) }), part(box(.2, .4, d), 0xc4bfae, { y: h, x: s * (w / 2 - .1) }))
    p.push(part(box(1.4, .8, 1), 0x9aa0a3, { x: -w * .2, y: h + .1 }))
  }
  // the front: the door(s), the windows
  if (b.kind === 'hall' || b.kind === 'workshop') {
    const n = w > 14 ? 2 : 1
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + (k + .5) * w / n
      p.push(part(box(4.2, Math.min(4.6, h - 1.4), .1), b.kind === 'workshop' ? 0xd6802a : 0x8a9196, { x, z: d / 2 + .02 }))
      for (let y = .5; y < Math.min(4.6, h - 1.4); y += .5) p.push(part(box(4.2, .04, .03), 0x5f6466, { x, z: d / 2 + .08, y }))
    }
    for (let x = -w / 2 + 1.5; x < w / 2 - 1; x += 2.5) for (const s of [-1, 1]) gl.push(part(box(1.6, .6, .06), 0xffffff, { x, z: s * (d / 2 + .02), y: h - 1.2 }))
    p.push(part(box(.9, 2.1, .08), 0x3b4f63, { x: w / 2 - 1, z: d / 2 + .02 }))
  } else if (b.kind === 'fire') {
    for (let k = 0; k < 3; k++) p.push(part(box(3.4, 3.8, .1), 0xc8261c, { x: -w / 2 + 2.2 + k * 3.8, z: d / 2 + .02 }))
    p.push(part(box(2.6, h + 5, 2.6), 0xe8e6e0, { x: w / 2 - 1.5, z: -d / 2 + 1.5 }), part(box(2.8, .5, 2.8), 0xc8261c, { x: w / 2 - 1.5, z: -d / 2 + 1.5, y: h + 5 }))
    p.push(part(box(w + .05, .5, d + .05), 0xc8261c, { y: h - 1.2 }))
    lm.push(part(box(.3, .3, .3), 0xffffff, { x: w / 2 - 1.5, z: -d / 2 + 1.5, y: h + 5.6 }))
  } else {
    const floors = Math.max(1, Math.round(h / 3.4))
    for (let f = 0; f < floors; f++) {
      const y = 1 + f * 3.4, band = b.kind === 'canteen' ? 2 : 1.2
      for (const s of [-1, 1]) {
        if (b.kind === 'hut' || b.kind === 'substation') { if (s > 0) gl.push(part(box(1, .7, .06), 0xffffff, { x: -w / 4, z: d / 2 + .02, y: 1.3 })); continue }
        gl.push(part(box(w - 1.2, band, .06), 0xffffff, { z: s * (d / 2 + .02), y: y - (b.kind === 'canteen' ? .4 : 0) }))
        gl.push(part(box(.06, band, d - 1.2), 0xffffff, { x: s * (w / 2 + .02), y: y - (b.kind === 'canteen' ? .4 : 0) }))
      }
    }
    p.push(part(box(1.2, 2.2, .1), 0x3b4f63, { x: w / 2 - 1.5, z: d / 2 + .02 }))
    if (b.kind === 'office' || b.kind === 'canteen' || b.kind === 'lab') p.push(part(box(3, .2, 1.8), 0x8d9294, { x: w / 2 - 1.5, z: d / 2 + .9, y: 2.6 }))
    lm.push(part(box(.4, .2, .2), 0xffffff, { x: w / 2 - 1.5, z: d / 2 + .15, y: 2.4 }))
  }
  // what stands beside it: the canteen's tables outside, the substation's transformers, a hut's air conditioner and
  // analyser cabinets
  if (b.kind === 'canteen') for (let k = 0; k < 3; k++) {
    const x = -w / 2 + 2 + k * 3.5
    p.push(part(box(1.6, .75, .8), 0x8b6a45, { x, z: d / 2 + 2.2 }), part(cyl(.05, .05, 2.2, 5), 0xdddddd, { x, z: d / 2 + 2.2 }), part(cone(1.3, .5, 8), NASTE, { x, z: d / 2 + 2.2, y: 2.1 }))
  }
  if (b.kind === 'substation') for (let k = 0; k < 2; k++) {
    const x = -w / 4 + k * w / 2
    p.push(part(box(2, 1.8, 1.4), 0x7d8a6a, { x, z: d / 2 + 1.4 }))
    for (let f = 0; f < 5; f++) p.push(part(box(.08, 1.4, 1.2), 0x6b7759, { x: x - .8 + f * .4, z: d / 2 + 2.15 }))
    for (let f = 0; f < 3; f++) p.push(part(cyl(.08, .12, .9, 6), 0xd9d6cc, { x: x - .6 + f * .6, z: d / 2 + 1.4, y: 1.8 }))
  }
  if (b.kind === 'hut') {
    p.push(part(box(.9, .7, .5), 0x9aa0a3, { x: w / 2 - .8, z: d / 2 + .28, y: 1.5 }))
    p.push(part(box(1.4, 1.8, .7), 0xd9d6cc, { x: -w / 2 - .75, z: 0 }), part(box(.06, 1.2, .5), 0x3b4f63, { x: -w / 2 - 1.47, z: 0, y: .4 }))
  }
  return { body: p, glass: gl, lamps: lm, sign: b.name ? [b.name, Math.min(w * .8, b.name.length * .55), 0, h - (b.kind === 'hall' || b.kind === 'workshop' ? .7 : b.kind === 'fire' ? 1.4 : .6), d / 2 + .08] : null }
}

// the main control house: CONTROL_FLOORS storeys, the ground floor a blast-proof block with few windows, the two above it
// glazed all round with large joined panes that lean out at the top (WINDOW_TILT), each band under a slab reaching out
// over it, so from inside the operators look out and down over the plant; a roof deck reaching out over all, its plant
// and a radio mast
export const WINDOW_TILT = .28, WINDOW_OUT = Math.tan(WINDOW_TILT)
function controlHouse(b) {
  const { w, d } = b, p = [], gl = [], lm = [], H = FLOOR_H, top = CONTROL_FLOORS * H
  p.push(part(box(w + .6, .4, d + .6), 0xa9aaa4, { y: -.3 }))
  // the ground floor: concrete, a blue band, a few small windows, the door under its canopy
  p.push(part(box(w, H, d), 0xc4bfae, { y: .1 }), part(box(w + .06, .4, d + .06), 0x1f4b7a, { y: H - .6 }))
  for (const x of [-w / 4, w / 4 - 1]) gl.push(part(box(1.2, .8, .06), 0xffffff, { x, z: d / 2 + .02, y: 1.6 }))
  p.push(part(box(1.6, 2.4, .1), 0x3b4f63, { x: w / 2 - 2, z: d / 2 + .02, y: .1 }), part(box(2.8, .15, 1.6), 0x8d9294, { x: w / 2 - 2, z: d / 2 + .8, y: 2.75 }))
  // the two glazed floors: the slab under each reaching out under its panes' foot, the panes leaning out to the slab
  // above, a dark frame (mullions) every 1.5 along them
  const out = WINDOW_OUT * (H - .5)
  for (let f = 1; f < CONTROL_FLOORS; f++) {
    const y0 = f * H + .1, hb = H - .5
    // (the floor slab, its edge, and the parapet the panes stand on)
    p.push(part(box(w + .6, .35, d + .6), 0xd9d6cc, { y: y0 - .25 }), part(box(w, .4, d), 0xb9b4a6, { y: y0 + .1 }))
    // (inside: the wall behind the desks, set back, dark)
    p.push(part(box(w - 1.6, hb, d - 1.6), 0x4a4f52, { y: y0 + .5 }))
    const len = hb / Math.cos(WINDOW_TILT)
    // (each side: the pane, wider than the side by its lean so the corners close, turned out at the top)
    for (const [s, axis] of [[1, 'z'], [-1, 'z'], [1, 'x'], [-1, 'x']]) {
      const L = (axis === 'z' ? w : d) + 2 * out
      const pane = axis === 'z' ? box(L, len, .08) : box(.08, len, L)
      const rot = axis === 'z' ? { rx: s * WINDOW_TILT } : { rz: -s * WINDOW_TILT }
      const at = axis === 'z' ? { z: s * d / 2 } : { x: s * w / 2 }
      gl.push(part(pane, 0xffffff, { ...at, y: y0 + .5, ...rot }))
      // (the mullions, leaning with it, and the transom along the middle)
      const n = Math.round(L / 1.5)
      for (let k = 0; k <= n; k++) {
        const u = -L / 2 + k * L / n, g = axis === 'z' ? box(.1, len, .12).translate(u, 0, 0) : box(.12, len, .1).translate(0, 0, u)
        p.push(part(g, GLASS_FRAME, { ...at, y: y0 + .5, ...rot }))
      }
      const tr = axis === 'z' ? box(L, .1, .12).translate(0, len * .62, 0) : box(.12, .1, L).translate(0, len * .62, 0)
      p.push(part(tr, GLASS_FRAME, { ...at, y: y0 + .5, ...rot }))
    }
    // (the slab above reaching out over the panes' tops: the next floor's, or the roof's)
    p.push(part(box(w + 2 * out + .5, .3, d + 2 * out + .5), 0xe0ddd4, { y: y0 + H - .3 }))
  }
  // the roof: its deck reaching out, a parapet, the plant and a radio mast; the name on the ground floor's band
  p.push(part(box(w + 2 * out + .9, .5, d + 2 * out + .9), 0xe0ddd4, { y: top }), part(box(w - .8, .1, d - .8), 0x6c6f70, { y: top + .5 }))
  for (const x of [-2.5, 1.5]) p.push(part(box(2.2, 1.1, 1.6), 0x9aa0a3, { x, z: -1.5, y: top + .5 }), part(cyl(.55, .55, .08, 12), 0x41474a, { x, z: -1.5, y: top + 1.6 }))
  p.push(part(cyl(.08, .12, 7, 6), 0x8d9294, { x: w / 2 - 1.2, z: -d / 2 + 1.2, y: top + .5 }))
  lm.push(part(box(.25, .25, .25), 0xffffff, { x: w / 2 - 1.2, z: -d / 2 + 1.2, y: top + 7.5 }))
  return { body: p, glass: gl, lamps: lm, sign: [b.name ?? 'KONTROLLRUM', 5, -w / 4 + .5, H - .4, d / 2 + .1] }
}

// ---------- the cooling tower ----------
// c: { w, d, h, cells } round its middle: the concrete basin, the louvred sides, the fan deck with a fan stack a cell
export function coolerParts(c) {
  const p = [], { w, d, h, cells } = c
  p.push(part(box(w + 1, 1, d + 1), 0x9c9b94), part(box(w, h - 1, d), 0x8a9a9f, { y: 1 }))
  for (let y = 1.6; y < h - 1; y += .6) for (const s of [-1, 1]) p.push(part(box(w + .05, .25, .05), 0x5f6e74, { z: s * d / 2, y }))
  for (let k = 1; k < cells; k++) p.push(part(box(.3, h - 1, d + .2), 0x9c9b94, { x: -w / 2 + k * w / cells, y: 1 }))
  p.push(part(box(w + .2, .3, d + .2), 0x7d8488, { y: h }))
  for (let k = 0; k < cells; k++) {
    const x = -w / 2 + (k + .5) * w / cells
    p.push(part(cyl(Math.min(w / cells, d) * .42, Math.min(w / cells, d) * .38, 2.2, 16), 0xa6b1b5, { x, y: h + .3 }), part(cyl(.3, .3, .2, 6), DARK, { x, y: h + 1.8 }))
  }
  // (the railing round the fan deck)
  for (const s of [-1, 1]) p.push(part(box(w, .06, .06), YELLOW, { z: s * d / 2, y: h + 1.3 }), part(box(.06, .06, d), YELLOW, { x: s * w / 2, y: h + 1.3 }))
  return p
}
// LPG bullets lying on saddles: { x, y, z, len, r }, along x
export function bulletParts(list) {
  const p = []
  for (const { x, y, z, len, r } of list) {
    p.push(part(cyl(r, r, len, 16), 0xf1f1ee, { x, y: y + r + .8, z, rz: Math.PI / 2 }))
    for (const s of [-1, 1]) p.push(part(ball(r, 2), 0xf1f1ee, { x: x + s * len / 2, y: y + r + .8, z, sx: .4 }), part(box(.6, r + .8, r * 1.6), CONC, { x: x + s * len / 3, y, z }))
    p.push(part(box(.8, .8, .8), 0x8d9294, { x, y: y + 2 * r + .8, z }))
  }
  return p
}
export { SPHERE_LEG }

// ---------- the tanker jetty ----------
// in the harbour pier's frame (world/sea.js harbour: its middle at the origin, +x out to sea, the berth on its +z side,
// the ship's side SHIP_SIDE out), its deck's top at y 1 (as the old pier's): the trestle from the shore with the
// roadway and the pipeway, the loading platform with four marine loading arms reaching to the ship's manifold, the
// gangway tower, two fire monitor towers, the jetty's control house, breasting dolphins with fenders and mooring
// dolphins out on their catwalks. Returns { group, arms: { on, off } } (the arms reaching to a ship, or stowed)
export const SHIP_SIDE = 5, JETTY_HALF = 22
export function jettyModel() {
  const g = new THREE.Group(), p = [], gl = [], lm = []
  const DECK = 1, PILE = 0x4f4a43, DECKC = 0xb8b2a5
  const piles = (x, z) => p.push(part(cyl(.35, .35, 6, 8), PILE, { x, z, y: -5 }))
  // the trestle: from behind the shore out to the platform, the roadway and the pipeway on its north side
  const t0 = -JETTY_HALF - 10, t1 = 4
  p.push(part(box(t1 - t0, .6, 6), DECKC, { x: (t0 + t1) / 2, y: DECK - .6 }))
  for (let x = t0 + 2; x < t1; x += 6) for (const z of [-2.6, 2.6]) piles(x, z)
  for (const [z, r, c] of [[-2.2, .28, PIPE], [-1.5, .28, PIPE2], [-.85, .22, ALU], [-.3, .18, 0xd9b84a]]) {
    p.push(bar([t0, DECK + .5, z], [12, DECK + .5, z], r, c, 8))
    for (let x = t0 + 1; x < 12; x += 4) p.push(part(box(.2, .4, .5), STEEL, { x, z, y: DECK }))
  }
  // (the handrails along both edges)
  for (const z of [-2.95, 2.95]) { p.push(part(box(t1 - t0, .05, .05), YELLOW, { x: (t0 + t1) / 2, z, y: DECK + 1 })); for (let x = t0; x <= t1; x += 2) p.push(part(box(.05, 1, .05), YELLOW, { x, z, y: DECK })) }
  // the loading platform
  const px0 = 4, px1 = 30, pz0 = -7, pz1 = 4.2
  p.push(part(box(px1 - px0, .8, pz1 - pz0), DECKC, { x: (px0 + px1) / 2, z: (pz0 + pz1) / 2, y: DECK - .8 }))
  for (let x = px0 + 1.5; x < px1; x += 5) for (const z of [pz0 + 1, (pz0 + pz1) / 2, pz1 - 1]) piles(x, z)
  // (the drip tray and the manifold: the pipes come in and turn up into each arm's riser)
  p.push(part(box(18, .15, 3), 0x8d9294, { x: 17, z: 1.4, y: DECK }))
  const ARMS = [10, 14.5, 19, 23.5], armC = 0xe8e8e4
  ARMS.forEach((x, k) => {
    const c = [PIPE, PIPE2, ALU, 0xd9b84a][k]
    p.push(...pipeParts([[x - 1.5, DECK + .5, -2.2 + k * .6], [x, DECK + .5, -2.2 + k * .6], [x, DECK + .5, 1.6], [x, DECK + 6.5, 1.6]], .22, c))
    p.push(part(box(1, .6, 1), STEEL, { x, z: 1.6, y: DECK }), part(cyl(.32, .32, 6.2, 10), armC, { x, z: 1.6, y: DECK + .3 }))
  })
  // the arms: from the top of each riser the inboard arm up and out, the outboard down to the ship's manifold (on),
  // or both folded back over the platform (off); their counterweights behind
  const arm = on => {
    const q = []
    for (const x of ARMS) {
      const base = [x, DECK + 6.6, 1.6], apex = on ? [x, DECK + 10.5, 4.6] : [x, DECK + 11, .6], tip = on ? [x, DECK + 3.4, SHIP_SIDE + 2.2] : [x, DECK + 3.2, 1.2]
      q.push(part(ball(.42, 1), armC, { x: base[0], y: base[1], z: base[2] }), bar(base, apex, .22, armC, 8), part(ball(.32, 1), armC, { x: apex[0], y: apex[1], z: apex[2] }), bar(apex, tip, .19, armC, 8))
      const back = [x, base[1] + (base[1] - apex[1]) * .35, base[2] + (base[2] - apex[2]) * .35]
      q.push(bar(base, back, .12, STEEL, 6), part(box(.9, .9, .9), DARK, { x: back[0], y: back[1] - .45, z: back[2] }))
      // (the coupler at the tip, and the cable from the apex up to the counterweight's sheave)
      q.push(part(cyl(.32, .32, .5, 10), YELLOW, { x: tip[0], y: tip[1] - .5, z: tip[2] }), bar(apex, [x, base[1] + 1.4, base[2]], .04, DARK, 4))
    }
    return mesh(merge(q), MAT.vcShiny)
  }
  const on = arm(true), off = arm(false)
  off.visible = false
  g.add(on, off)
  // the gangway tower and its gangway reaching over to the ship's deck
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(box(.2, 8, .2), YELLOW, { x: 27.5 + sx * .9, z: 2.2 + sz * .9, y: DECK }))
  for (let y = 2; y <= 8; y += 2) p.push(part(box(2, .12, 2), YELLOW, { x: 27.5, z: 2.2, y: DECK + y }))
  p.push(bar([27.5, DECK + 7.5, 3.2], [27.5, DECK + 4.2, SHIP_SIDE + 3.5], .3, 0x8d9294, 6), part(box(.08, 1, 5.5), YELLOW, { x: 28.1, z: 5.2, y: DECK + 5.4, rx: -.6 }))
  // the fire monitor towers: a lattice, the platform, the red monitor
  for (const [x, z] of [[6, -5.5], [29, -5.5]]) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(box(.18, 12, .18), RED, { x: x + sx * .6, z: z + sz * .6, y: DECK }))
    for (let y = 3; y <= 12; y += 3) p.push(part(box(1.4, .1, 1.4), RED, { x, z, y: DECK + y }))
    p.push(part(cyl(.25, .3, 1, 8), RED, { x, z, y: DECK + 12 }), bar([x, DECK + 12.8, z], [x + .6, DECK + 13.4, z + 1.4], .14, RED, 6))
  }
  // the jetty's control house on the platform, its windows towards the ship
  p.push(part(box(5, 3, 3.4), 0xe4e1d8, { x: 13, z: -5, y: DECK }), part(box(5.4, .3, 3.8), NASTE, { x: 13, z: -5, y: DECK + 3 }))
  gl.push(part(box(4, 1.2, .06), 0xffffff, { x: 13, z: -3.28, y: DECK + 1.4 }), part(box(.06, 1.2, 2.4), 0xffffff, { x: 15.53, z: -5, y: DECK + 1.4 }))
  // the dolphins: breasting dolphins on the ship's side with their black fenders, mooring dolphins out beyond the ends,
  // a catwalk to each, a bollard on each
  const dolphin = (x, z, s) => {
    p.push(part(box(s, 2, s), 0xa9aaa4, { x, z, y: DECK - 1.5 }), part(cyl(.25, .3, .8, 8), DARK, { x, z, y: DECK + .5 }))
    for (const dx of [-s / 3, s / 3]) for (const dz of [-s / 3, s / 3]) piles(x + dx, z + dz)
  }
  for (const x of [0, 34]) { dolphin(x, 3.6, 3.4); p.push(part(box(2.6, 2.2, .7), 0x1c1d1e, { x, z: 5.5, y: DECK - 1.6 })) }
  dolphin(-8, 3.6, 3)
  for (const x of [46, 58]) dolphin(x, 3, 3)
  const walk = (a, b) => { p.push(strip(a, b, 1, .15, DECK + .5, 0x8d9294)); for (const z of [-.45, .45]) p.push(bar([a[0], DECK + 1.4, a[1] + z], [b[0], DECK + 1.4, b[1] + z], .03, YELLOW, 4)) }
  walk([30, 3.6], [32.3, 3.6]); walk([35.7, 3.4], [44.5, 3]); walk([47.5, 3], [56.5, 3]); walk([-6.5, 3.6], [-1.7, 3.6])
  // lamps: masts on the platform's corners
  for (const [x, z] of [[px0 + .5, pz0 + .5], [px1 - .5, pz0 + .5]]) { p.push(part(cyl(.12, .18, 9, 8), 0xbfc3c4, { x, z, y: DECK })); lm.push(part(box(.8, .3, .5), 0xffffff, { x, z, y: DECK + 9 })) }
  g.add(mesh(merge(p), MAT.vcShiny), mesh(merge(gl), MAT.glass, { shadow: false }), mesh(merge(lm), MAT.lamp, { shadow: false }))
  return { group: g, arms: { on, off } }
}

// ---------- the light on the ground at night ----------
// warm pools of light (list: [{ x, z, r, k }], k its strength 0..1) laid flat at y, one mesh, added to what is under
// it (additive), its opacity the night's (lightPools(...).userData.setNight(night))
let poolTex = null
function poolTexture() {
  const N = 64, data = new Uint8Array(N * N * 4)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (i + .5) / N * 2 - 1, dz = (j + .5) / N * 2 - 1, f = Math.max(0, 1 - (dx * dx + dz * dz)), a = f * f * f
    const o = (j * N + i) * 4
    data[o] = data[o + 1] = data[o + 2] = 255 * a; data[o + 3] = 255
  }
  const t = new THREE.DataTexture(data, N, N)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
export const POOL_GLOW = .32
// (an item's own y, if it has one, puts its pool at that height instead: on sloping ground)
export function lightPools(list, y) {
  const geo = merge(list.map(({ x, z, r, k = 1, y: at = y }) => {
    const g = new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2).translate(x, at, z), n = g.getAttribute('position').count
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [1, .74, .4][i % 3] * k), 3))
    return g
  }))
  const mat = new THREE.MeshBasicMaterial({ map: poolTex ??= poolTexture(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  mat.userData.noSnow = true
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = false
  m.raycast = () => {}
  m.visible = false
  m.userData.setNight = night => { const o = POOL_GLOW * Math.max(0, Math.min(1, (night - .3) / .4)); mat.opacity = o; m.visible = o > .01 }
  return m
}

// ---------- the staff car park's own lot is world/sites.js's (NESTE_LOT) ----------

// the names on the buildings: one sign each, its text in Näste's colours (the control house's blue)
export function nameSign(text, w, kind) {
  const bg = kind === 'control' ? '#1f4b7a' : kind === 'fire' ? '#c8261c' : '#1f7a46'
  return signMesh(text, w, .55, { w: 512, h: 56, bg, fg: '#fff', font: '700 34px Rubik, sans-serif' })
}
