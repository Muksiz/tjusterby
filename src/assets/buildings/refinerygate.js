// The refinery's main gate and what lies before it on the map (world/refineryplan.js places it, world/places.js
// buildRefinery draws it, world/refinery.js has what blocks the way there): the guard house on its island between the two
// lanes with a lifting barrier across each, the canopy over them, a low wall and a pillar at either end of the opening, the
// flags, the forecourt from the road's end, and the staff car park beside it. No gate leaf stands in the opening: nobody gets
// in, but what stops them can't be seen. The surfaces come from world/refinerypaving.js.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { part, merge, box, cyl, MAT, mesh, signMesh, signTexture } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { wornAsphalt } from '../../world/roadmesh.js'
import { CAR_SIZE } from '../../world/vehicles.js'
import { rng } from '../../world/geo.js'
import { yardSurface, yardKerbs, YARD_UP } from '../../world/refinerypaving.js'
import { ARM, GATE, GUARD, WINGS, PILLAR, FLAGS, FLAG_H, STAFF_SIGN, STAFF_CARS, YARD_LAMPS, NASTE_CSS } from '../../world/refineryplan.js'
import { carParts, STAFF_COLORS } from '../vehicles/car.js'
import { NASTE, CONCRETE, YELLOW, DARK, surfaceMesh, bushMesh } from './refinerysite.js'

const WHITE = 0xeeeeea, PALE = 0xd9d6cc, STEEL = 0x8a9094

// ---------- the gate ----------
// at GATE (world), ground y. Returns { group, arms: [{ pivot, x, z }] } (the barriers' pivots, turned with rotation.z to lift:
// 0 down, π / 2 up)
export function gateModel(y) {
  const g = new THREE.Group(), p = [], win = [], lamp = []
  const { x: gx, z: gz, lane } = GATE, ix0 = gx + 1.5, ix1 = gx + 16
  // the island: a kerb in yellow and black, the guard house on it
  p.push(part(box(ix1 - ix0, .22, 2.8), CONCRETE, { x: (ix0 + ix1) / 2, z: gz, y }))
  for (let x = ix0; x < ix1; x += 1) for (const s of [-1, 1]) p.push(part(box(.5, .24, .12), (Math.round(x) % 2) ? YELLOW : DARK, { x: x + .25, z: gz + s * 1.42, y }))
  const { w, d, h } = GUARD, hx = GUARD.x, y1 = y + .22
  p.push(part(box(w, .8, d), PALE, { x: hx, z: gz, y: y1 }), part(box(w + .04, .16, d + .04), NASTE, { x: hx, z: gz, y: y1 + .55 }))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(part(box(.18, h - .8, .18), PALE, { x: hx + sx * (w / 2 - .09), z: gz + sz * (d / 2 - .09), y: y1 + .8 }))
  p.push(part(box(w + .8, .3, d + .8), NASTE, { x: hx, z: gz, y: y1 + h }), part(box(w + .9, .12, d + .9), 0xe8e8e4, { x: hx, z: gz, y: y1 + h + .3 }))
  // (its windows all round, from the sill to the roof: the guard sees both lanes)
  win.push(part(box(w - .3, h - 1.1, d - .3), 0xffffff, { x: hx, z: gz, y: y1 + .85 }))
  // a door on its east end, an air conditioner on its roof
  p.push(part(box(.08, 2.1, .9), 0x3b4f63, { x: hx + w / 2 + .01, z: gz, y: y1 }), part(box(1, .5, .7), 0x9aa0a3, { x: hx - .6, z: gz, y: y1 + h + .42 }))
  // the island's nose, to those coming in: two yellow bollards and the round blue sign to keep to the right of it
  for (const s of [-1, 1]) p.push(part(cyl(.11, .11, .9, 10), YELLOW, { x: ix0 + .35, z: gz + s * .95, y: y1 }), part(cyl(.115, .115, .14, 10), DARK, { x: ix0 + .35, z: gz + s * .95, y: y1 + .6 }))
  const sx = ix0 + .35, sy = y1 + 1.9
  p.push(part(cyl(.05, .05, 2.2, 8), STEEL, { x: sx + .06, z: gz, y: y1 }))
  p.push(part(cyl(.42, .42, .05, 20), WHITE, { x: sx + .03, z: gz, y: sy, rz: Math.PI / 2 }), part(cyl(.38, .38, .06, 20), NASTE, { x: sx + .02, z: gz, y: sy, rz: Math.PI / 2 }))
  // (its arrow points down to the right: for whoever drives in, along +x, that is +z)
  const arrow = (len, dz, dy, a) => p.push(part(new THREE.BoxGeometry(.02, .08, len), WHITE, { x: sx - .05, z: gz + dz, y: sy + dy, rx: a }))
  arrow(.5, 0, 0, Math.PI / 4); arrow(.26, .07, -.17, 0); arrow(.26, .17, -.07, Math.PI / 2)
  // the canopy over both lanes: four slender posts on footings, a thin roof, a deep blue edge all round between two white
  // lines with Näste's name on both faces, and a line of light under it
  const cx = (ix0 + ix1) / 2, cw = ix1 - ix0 + 2, cd = 2 * lane + 7, ch = 6
  for (const px of [-1, 1]) for (const pz of [-1, 1]) {
    const x = cx + px * (cw / 2 - 1.5), z = gz + pz * (cd / 2 - .3)
    p.push(part(box(.7, .5, .7), CONCRETE, { x, z, y }), part(box(.34, ch - .5, .34), WHITE, { x, z, y: y + .5 }), part(box(.36, .7, .36), NASTE, { x, z, y: y + .9 }))
  }
  p.push(part(box(cw - .3, .3, cd - .3), WHITE, { x: cx, z: gz, y: y + ch }))
  for (let k = -3; k <= 3; k++) p.push(part(box(.16, .2, cd - .6), 0xd4d7d6, { x: cx + k * cw / 7.4, z: gz, y: y + ch - .16 }))
  const rim = (h0, hh, out, c, to = p) => {
    for (const s of [-1, 1]) to.push(part(box(cw + 2 * out, hh, .2), c, { x: cx, z: gz + s * (cd / 2 + out - .1), y: y + h0 }), part(box(.2, hh, cd + 2 * out - .4), c, { x: cx + s * (cw / 2 + out - .1), z: gz, y: y + h0 }))
  }
  rim(ch - .15, 1.15, 0, NASTE)
  rim(ch - .25, .12, .05, WHITE); rim(ch + .98, .1, .05, WHITE)
  rim(ch - .3, .05, -.02, 0xffffff, lamp)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) lamp.push(part(box(1.4, .08, .3), 0xffffff, { x: cx - 4.5 + k * 4.5, z: gz + s * lane, y: y + ch - .08 }))
  for (const s of [-1, 1]) {
    const m = signMesh('NÄSTE', 7.4, .74, { w: 512, h: 51, bg: NASTE_CSS, fg: '#fff', font: '800 46px Rubik, sans-serif' })
    m.position.set(cx + s * (cw / 2 + .02), y + ch + .42, gz); m.rotation.y = s * Math.PI / 2
    g.add(m)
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
    pivot.add(mesh(merge(armParts), MAT.vc))
    // (local +x across the lane: towards +z for the way in, -z for the way out)
    pivot.userData.turn = sz > 0 ? -Math.PI / 2 : Math.PI / 2
    pivot.rotation.set(0, pivot.userData.turn, 0)
    g.add(pivot)
    arms.push({ pivot, x: bx, z: gz + sz * lane })
  }
  // the opening's ends: a low wall from the fence's post in to a pillar with a blue top and a lamp in it
  for (const [z0, z1] of WINGS) {
    const len = Math.abs(z1 - z0)
    p.push(part(box(.12, 3, .12), STEEL, { x: gx, z: z0, y }))
    p.push(part(box(.34, 1.3, len), PALE, { x: gx, z: (z0 + z1) / 2, y }), part(box(.44, .12, len), NASTE, { x: gx, z: (z0 + z1) / 2, y: y + 1.3 }))
    p.push(part(box(PILLAR + .1, .3, PILLAR + .1), CONCRETE, { x: gx, z: z1, y }), part(box(PILLAR, 2.3, PILLAR), WHITE, { x: gx, z: z1, y: y + .3 }), part(box(PILLAR + .12, .4, PILLAR + .12), NASTE, { x: gx, z: z1, y: y + 2.78 }))
    lamp.push(part(box(PILLAR - .06, .18, PILLAR - .06), 0xffffff, { x: gx, z: z1, y: y + 2.6 }))
  }
  g.add(mesh(merge(p), MAT.vcShiny), mesh(merge(win), MAT.glass, { shadow: false }), mesh(merge(lamp), MAT.lamp, { shadow: false }))
  return { group: g, arms }
}

// ---------- before the gate ----------
// a flag, 18 by 11 cells of CELL, hanging out from its pole along +x and waving a little; color(i, j) of each cell
const CELL = .135
function cloth(at, color) {
  const pos = [], col = [], c = new THREE.Color(), P = (i, j) => [i * CELL, -j * CELL - i * .012, Math.sin(i * .55 + j * .12) * .02 * Math.min(i, 8)]
  for (let i = 0; i < 18; i++) for (let j = 0; j < 11; j++) {
    c.set(color(i, j))
    for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const [x, y, z] = P(i + a, j + b); pos.push(at[0] + x, at[1] + y, at[2] + z); col.push(c.r, c.g, c.b) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, k) => k % 3 ? [] : [(v - at[0]) / (18 * CELL), 1 + (pos[k + 1] - at[1]) / (11 * CELL)]), 2))
  g.computeVertexNormals()
  return g
}
// the forecourt and the car park with its cars, at the site's level y; heightAt(x, z): the ground, which rises
// under the flags
export function yardModel(y, heightAt = () => y) {
  const g = new THREE.Group(), p = [], lamp = [], ours = [], finnish = [], r = rng(31)
  g.name = 'refinery-yard'
  g.add(surfaceMesh(yardSurface(y), wornAsphalt(-2)))
  // the kerb
  for (const L of yardKerbs()) for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1])
    p.push(part(box(len + .2, YARD_UP + .2, .2), 0xb4b1a8, { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: y - .1, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }))
  }
  // the flags: Näste's, Finland's in the middle, their tops level, flying across the road, so that whoever comes reads them
  FLAGS.forEach(([x, z], i) => {
    const y0 = heightAt(x, z)
    p.push(part(cyl(.05, .09, y + FLAG_H - y0, 8), WHITE, { x, z, y: y0 }), part(cyl(.2, .24, .45, 10), CONCRETE, { x, z, y: y0 - .2 }), part(cyl(.09, .09, .1, 8), YELLOW, { x, z, y: y + FLAG_H }))
    const fin = i === 1
    ;(fin ? finnish : ours).push(cloth([.06, -.15, 0], fin ? (u, v) => u >= 5 && u < 8 || v >= 4 && v < 7 ? 0x12408f : 0xf6f6f2 : () => 0xffffff).rotateY(-Math.PI / 2).translate(x, y + FLAG_H, z))
  })
  g.add(mesh(mergeGeometries(ours), flagMat()), mesh(mergeGeometries(finnish), MAT.vcDull))
  // the lamp posts, and the car park's sign
  for (const [x, z, s] of YARD_LAMPS) {
    p.push(part(cyl(.07, .1, 6, 8), STEEL, { x, z, y }), part(box(.1, .1, 1.5), STEEL, { x, z: z + s * .7, y: y + 5.9 }), part(box(.34, .12, .8), DARK, { x, z: z + s * 1.5, y: y + 5.9 }))
    lamp.push(part(box(.26, .05, .66), 0xffffff, { x, z: z + s * 1.5, y: y + 5.86 }))
  }
  const [sx, sz] = STAFF_SIGN, sign = signMesh('P', .8, .8, { w: 128, h: 128, bg: NASTE_CSS, fg: '#fff', font: '700 104px Rubik, sans-serif', double: true })
  p.push(part(cyl(.05, .05, 2.6, 8), STEEL, { x: sx, z: sz, y }))
  sign.position.set(sx, y + 2.2, sz + .07)
  g.add(sign, mesh(merge(p), MAT.vcShiny), mesh(merge(lamp), MAT.lamp, { shadow: false }))
  // bushes before the low walls, and a hedge of them between the car park and the fence
  const bush = (x, z, s) => ({ x: x + r.range(-.12, .12), y, z, s: s * r.range(.85, 1.15), a: r() * 6.28 })
  g.add(bushMesh([...WINGS.flatMap(([z0, z1]) => [.2, .6].map(t => bush(GATE.x - .8, z0 + (z1 - z0) * t, .5))), ...Array.from({ length: 9 }, (_, i) => bush(762.3, 1525 + i * 1.8, .7))]))
  g.add(carParts(STAFF_CARS.map((c, i) => ({ x: c.x + r.range(-.1, .1), y: y + YARD_UP, z: c.z + r.range(-.2, .2), ry: c.a + r.range(-.04, .04), s: CAR_SIZE, color: STAFF_COLORS[(i * 3 + 1) % STAFF_COLORS.length] }))))
  return g
}
let naste = null
const flagMat = () => naste ??= standardMat({ map: signTexture('NÄSTE', { w: 256, h: 156, bg: NASTE_CSS, fg: '#fff', font: '800 62px Rubik, sans-serif' }), side: THREE.DoubleSide, roughness: .9 })
