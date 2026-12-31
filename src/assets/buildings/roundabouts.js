// The islands in the middle of the roundabouts, one design for each (world/roundabouts.js says which, how high the bed is
// and what is solid): granite kerbstones round a planted bed, what stands on it, and a blue arrow sign towards every road
// in. All of an island is one mesh with vertex colours (world/roadmesh.js drawRing).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball } from '../../world/kit.js'
import { rod } from '../nature/hull.js'
import { rng } from '../../world/geo.js'
import { KERB, bedHeight } from '../../world/roundabouts.js'
import { NASTE_BLUE } from '../../world/refineryplan.js'
import { shade } from './meshbuf.js'

const TAU = Math.PI * 2
const GOLD = 0xe0ac2c, STEEL = 0xb9bfc2, DARK = 0x2d3236, LEAF = 0x4c8a40, GRASS = 0x7fae55

// ----- shared pieces -----
function flat(tris) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3))
  g.computeVertexNormals()
  return g
}
// a band round the middle between two rings of points ([radius, height] at each), from angle a0 to a1, facing out and up
function band([r0, y0], [r1, y1], a0, a1) {
  const p = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r]
  return flat([[p(r0, y0, a0), p(r0, y0, a1), p(r1, y1, a1)], [p(r0, y0, a0), p(r1, y1, a1), p(r1, y1, a0)]].map(([a, b, c]) => [a, c, b]))
}
// kerbstones round an island r in radius, each its own shade
function kerbstones(r, rs, colors = [0xb9b6ae, 0xc7c4bc, 0xaaa79f]) {
  const out = [], n = 36
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, b = (k + .94) / n * TAU, c = shade(rs.pick(colors), rs.range(.94, 1.04)), end = (k + 1) / n * TAU
    out.push(part(band([r, -.1], [r - .05, KERB.h - .05], a, b), c), part(band([r - .05, KERB.h - .05], [r - .11, KERB.h], a, b), c))
    out.push(part(band([r - .11, KERB.h], [r - KERB.w, KERB.h], a, b), c))
    // (the joint)
    out.push(part(band([r - .02, -.1], [r - .1, KERB.h - .03], b, end), 0x77746d), part(band([r - .1, KERB.h - .03], [r - KERB.w, KERB.h - .03], b, end), 0x77746d))
  }
  return out
}
// the bed inside the kerb, following bedHeight: color(d, a) for each face
function bed(design, r, color) {
  const R = r - KERB.w, out = [], rows = 9, n = 40, at = d => [d, bedHeight(design, r, d)]
  for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
    const d0 = R * i / rows, d1 = R * (i + 1) / rows
    out.push(part(band(at(d1), at(d0 || 1e-3), k / n * TAU, (k + 1) / n * TAU), color((d0 + d1) / 2 / R, (k + .5) / n * TAU)))
  }
  return out
}
// a flower: a tuft of leaves and a head on it
const flower = (x, y, z, color, s = 1) => [part(cone(.1 * s, .24 * s, 4), LEAF, { x, y, z }), part(new THREE.OctahedronGeometry(.1 * s), color, { x, y: y + .26 * s, z, sy: 1.3 })]
// a tuft of tall grass
const tuft = (x, y, z, rs, color, h = .8) => Array.from({ length: 6 }, () => part(cone(.07, h * rs.range(.7, 1.1), 3), shade(color, rs.range(.88, 1.1)), { x: x + rs.range(-.13, .13), y, z: z + rs.range(-.13, .13), rx: rs.range(-.35, .35), rz: rs.range(-.35, .35) }))
const shrub = (x, y, z, s, color) => part(ball(s, 0), color, { x, y: y + s * .5, z, ry: x * 3 })
const stone = (x, y, z, s, color, ry = 0, sy = .7) => part(new THREE.DodecahedronGeometry(s, 0), color, { x, y: y + s * sy * .45, z, ry, sy })
// a ring standing or lying: radius r, as thick as t
const hoop = (r, t, seg = 14, arc = TAU) => new THREE.TorusGeometry(r, t, 5, seg, arc)
// n places round the middle at d (jitter: how much they stray)
const round = (n, d, rs, jitter = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU + rs.range(-jitter, jitter) / d, e = d + rs.range(-jitter, jitter); return [Math.cos(a) * e, Math.sin(a) * e] })

// the blue sign with a white arrow to the right, facing the road that comes in at angle a
function sign(a, r, y) {
  const d = r - .62, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = Math.atan2(Math.cos(a), Math.sin(a))
  // (made facing +z, its arrow towards +x, the driver's right)
  const head = [
    part(new THREE.CylinderGeometry(.36, .36, .05, 20).rotateX(Math.PI / 2), 0xf1f1ec),
    part(new THREE.CylinderGeometry(.325, .325, .06, 20).rotateX(Math.PI / 2), 0x1d5fae),
    part(new THREE.BoxGeometry(.26, .09, .075), 0xf1f1ec, { x: -.08 }),
    part(new THREE.CylinderGeometry(.16, .16, .075, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), 0xf1f1ec, { x: .09 }),
    // (its back plain metal)
    part(new THREE.CylinderGeometry(.36, .36, .02, 20).rotateX(Math.PI / 2), 0x8d9397, { z: -.045 }),
  ]
  const g = merge(head)
  g.translate(0, y + 1.08, .05)
  return merge([g, part(cyl(.035, .035, 1.35, 6), 0x8d9397, { y: y - .1 })]).rotateY(ry).translate(x, 0, z)
}

// ----- the designs: y(d) the bed's height d from the middle, rs the seeded numbers -----
const MODELS = {
  krona(r, y, rs) {
    const out = bed('krona', r, d => d > .8 ? shade(0x9a958b, rs.range(.86, 1.08)) : shade(GRASS, rs.range(.95, 1.04)))
    // (a clipped hedge, tulips inside and outside it)
    for (const [x, z] of round(26, 2.45, rs)) out.push(part(box(.62, .42, .34), shade(0x376f36, rs.range(.92, 1.08)), { x, y: y(2.45) - .05, z, ry: -Math.atan2(z, x) + Math.PI / 2 }))
    round(30, 2.95, rs, .06).forEach(([x, z], k) => out.push(...flower(x, y(2.95), z, k % 2 ? 0xd3262f : 0xf4c62f, 1.15)))
    round(24, 2.02, rs, .04).forEach(([x, z]) => out.push(...flower(x, y(2.02), z, 0xf3efe6, 1.05)))
    // (the pedestal of granite)
    const b = y(1.7) - .1
    out.push(part(cyl(1.6, 1.72, .32, 8), 0xa39f97, { y: b }), part(cyl(1.28, 1.4, .72, 8), 0xb8b4ab, { y: b + .32 }), part(cyl(1.5, 1.42, .16, 8), 0xa39f97, { y: b + 1.04 }))
    // (the crown: the band with ermine under it and stones on it, eight points, four hoops over the red cap, orb and cross)
    const c = b + 1.2
    out.push(part(cyl(1.16, 1.2, .2, 20), 0xf1ede2, { y: c }), part(cyl(1.14, 1.08, .42, 20), GOLD, { y: c + .2 }), part(cyl(1.2, 1.18, .07, 20), shade(GOLD, .86), { y: c + .56 }))
    out.push(part(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), 0xa3182b, { y: c + .6, sy: .95 }))
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, x = Math.cos(a), z = Math.sin(a), tall = k % 2 === 0
      out.push(part(ball(.095, 1), [0xc21f3a, 0x2360b8, 0x1f8a4c, 0x2360b8][k % 4], { x: x * 1.13, y: c + .4, z: z * 1.13 }))
      out.push(part(cone(.24, tall ? .62 : .42, 4), GOLD, { x: x * 1.13, y: c + .6, z: z * 1.13, ry: -a }), part(ball(.1, 1), tall ? 0xf4ead0 : shade(GOLD, 1.12), { x: x * 1.13, y: c + (tall ? 1.24 : 1.04), z: z * 1.13 }))
      if (tall) {
        const P = [[1.1, .7], [1.2, 1.15], [.98, 1.55], [.55, 1.78], [0, 1.72]].map(([d, h]) => [x * d, c + h, z * d])
        for (let i = 1; i < P.length; i++) out.push(rod(P[i - 1], P[i], .075, GOLD))
      }
    }
    out.push(part(ball(.2, 1), GOLD, { y: c + 1.9 }), part(box(.09, .5, .09), GOLD, { y: c + 2.04 }), part(box(.32, .09, .09), GOLD, { y: c + 2.3 }))
    return out
  },

  raffinaderi(r, y, rs) {
    const out = bed('raffinaderi', r, d => shade(d > .86 ? 0x8f8c86 : 0xa8a39a, rs.range(.84, 1.1)))
    // (the ball tank on its legs, with its blue belt, stair and valve)
    const X = -.5, Z = .1, b = y(1) - .1, h = b + 2.25, R = 1.25
    out.push(part(cyl(1.35, 1.42, .16, 16), 0x9b978d, { x: X, y: b, z: Z }), part(new THREE.SphereGeometry(R, 18, 12), 0xeef0ee, { x: X, y: h, z: Z }), part(cyl(R + .02, R + .02, .3, 18), NASTE_BLUE, { x: X, y: h - .15, z: Z }))
    const feet = Array.from({ length: 6 }, (_, k) => { const a = (k + .5) / 6 * TAU; return [X + Math.cos(a) * 1.16, Z + Math.sin(a) * 1.16] })
    feet.forEach(([x, z], k) => {
      out.push(rod([x, b + .1, z], [x, h + .05, z], .075, STEEL))
      const [u, v] = feet[(k + 1) % 6]
      out.push(rod([x, b + .3, z], [u, h - .45, v], .025, 0x8f979b))
    })
    out.push(part(cyl(.3, .3, .12, 10), STEEL, { x: X, y: h + R - .06, z: Z }), part(cyl(.1, .1, .25, 8), NASTE_BLUE, { x: X, y: h + R, z: Z }))
    const rail = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [X + Math.cos(a) * .48, h + R + .2, Z + Math.sin(a) * .48] })
    rail.forEach((p, k) => out.push(rod(p, rail[(k + 1) % 10], .02, 0xe8c229), rod([p[0], h + R - .12, p[2]], p, .018, 0xe8c229)))
    // (the pipe from under it across to a riser with flanges and a red valve wheel)
    const pipe = [[X, h - R + .05, Z], [X, b + .55, Z], [1.75, b + .55, .9], [1.75, b + 1.35, .9]]
    for (let i = 1; i < pipe.length; i++) out.push(rod(pipe[i - 1], pipe[i], .13, i === 2 ? NASTE_BLUE : STEEL), part(ball(.17, 1), STEEL, { x: pipe[i][0], y: pipe[i][1], z: pipe[i][2] }))
    out.push(part(cyl(.22, .22, .07, 10), DARK, { x: 1.75, y: b + .95, z: .9 }), part(cyl(.2, .2, .3, 8), 0xe8c229, { x: 1.75, y: b + .6, z: .9 }))
    out.push(part(cyl(.04, .04, .35, 6), DARK, { x: 1.75, y: b + 1.4, z: .9 }), part(hoop(.27, .035).rotateX(Math.PI / 2), 0xc8262c, { x: 1.75, y: b + 1.75, z: .9 }), part(box(.5, .04, .05), 0xc8262c, { x: 1.75, y: b + 1.73, z: .9 }), part(box(.05, .04, .5), 0xc8262c, { x: 1.75, y: b + 1.73, z: .9 }))
    // (the flare, red and white, its flame of tin)
    const fy = b + .1
    out.push(part(cyl(.3, .36, .25, 8), 0x9b978d, { x: 1.75, y: b, z: -1.5 }))
    for (let k = 0; k < 6; k++) out.push(part(cyl(.09 - k * .005, .095 - k * .005, .56, 8), k % 2 ? 0xc8262c : 0xf0efe9, { x: 1.75, y: fy + .1 + k * .56, z: -1.5 }))
    out.push(part(cyl(.13, .08, .16, 8), DARK, { x: 1.75, y: fy + 3.44, z: -1.5 }), part(cone(.2, .75, 6), 0xf08a1c, { x: 1.75, y: fy + 3.55, z: -1.5, rz: -.15 }), part(cone(.11, .45, 5), 0xffd24a, { x: 1.72, y: fy + 3.58, z: -1.42, rz: -.1 }))
    // (the drums, cut open and planted)
    for (const [x, z] of [[1.2, 1.9], [2.1, 1.9]]) {
      const q = y(Math.hypot(x, z)) - .05
      out.push(part(cyl(.33, .33, .75, 12), NASTE_BLUE, { x, y: q, z }), ...[.05, .37, .69].map(e => part(cyl(.355, .355, .05, 12), shade(NASTE_BLUE, .8), { x, y: q + e, z })), part(cyl(.3, .3, .03, 12), 0x4a3726, { x, y: q + .74, z }))
      for (const [u, v] of round(6, .18, rs, .03)) out.push(...flower(x + u, q + .74, z + v, rs.pick([0xffffff, 0xf2a93b]), 1.1))
    }
    for (const [x, z] of round(13, 3.2, rs, .25)) if (Math.hypot(x - 2, z - 1.9) > .9) out.push(...tuft(x, y(3.2) - .05, z, rs, 0x8fa765, .7))
    for (let k = 0; k < 9; k++) { const a = rs() * TAU, d = rs.range(2, 3.4); out.push(stone(Math.cos(a) * d, y(d) - .04, Math.sin(a) * d, rs.range(.12, .26), 0x86847e, a)) }
    return out
  },

  hornhatt(r, y, rs) {
    const out = bed('hornhatt', r, () => shade(rs() < .25 ? 0x93b45a : GRASS, rs.range(.88, 1.08)))
    // (the boulder, sunk in the meadow, and the helmet pulled down on it: rim, ribs, nose guard and two horns)
    const b = y(0) - .25
    out.push(part(new THREE.DodecahedronGeometry(1.5, 1), 0x918e87, { y: b + .75, sx: 1, sy: .85, sz: .92, ry: .4 }), stone(.9, b + .2, .75, .55, 0x84827c, 1.1), stone(-1, b + .2, .5, .42, 0x9b978f, 2))
    const h = b + 1.42, R = 1.24
    out.push(part(new THREE.SphereGeometry(R, 18, 8, 0, TAU, 0, Math.PI / 2), 0x9ba3a8, { y: h, sy: .98 }), part(cyl(R + .06, R + .09, .26, 18), 0xb07a34, { y: h - .12 }))
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; out.push(part(ball(.055, 0), 0xe2bd6b, { x: Math.cos(a) * (R + .09), y: h + .01, z: Math.sin(a) * (R + .09) })) }
    for (const turn of [0, Math.PI / 2]) out.push(part(hoop(R + .015, .07, 14, Math.PI), 0xb07a34, { y: h + .05, ry: turn, sy: .98 }))
    out.push(part(cone(.13, .36, 6), 0xb07a34, { y: h + R - .06 }), part(box(.24, .75, .09), 0xb07a34, { y: h - .72, z: R + .06 }))
    for (const s of [-1, 1]) {
      const P = [[1.05, .45], [1.62, .55], [2.05, .92], [2.24, 1.42], [2.16, 1.98]].map(([x, q]) => new THREE.Vector3(s * x, h + q, 0)), W = [.3, .27, .21, .13, .02]
      out.push(part(new THREE.CylinderGeometry(.34, .36, .16, 10).rotateZ(s * Math.PI / 2), 0xb07a34, { x: s * 1.14, y: h + .46 }))
      for (let i = 1; i < P.length; i++) {
        const v = P[i].clone().sub(P[i - 1]), g = cyl(W[i], W[i - 1], v.length() + .03, 9)
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()))
        out.push(part(g, [0xe9dfc6, 0xe2d5b6, 0xcdbb95, 0x6e5a42][i - 1], P[i - 1]))
      }
    }
    for (const [x, z, s] of [[2.2, 1.2, .62], [-2.3, 1, .5], [-1.5, -2.2, .46]]) out.push(stone(x, y(Math.hypot(x, z)) - .08, z, s, shade(0x8f8c86, rs.range(.92, 1.08)), x))
    // (junipers, and the meadow's flowers)
    for (const [x, z, s] of [[1.7, -2, 1], [1.15, -2.45, .7], [-2.75, .1, .75]]) out.push(part(cone(.36 * s, 1.55 * s, 7), 0x3d6b46, { x, y: y(Math.hypot(x, z)) - .08, z }), part(cone(.27 * s, 1.2 * s, 6), 0x4a7b50, { x: x + .1 * s, y: y(Math.hypot(x, z)) + .5 * s, z, rz: -.07 }))
    for (let k = 0; k < 46; k++) { const a = rs() * TAU, d = rs.range(1.75, 3.7); out.push(...flower(Math.cos(a) * d, y(d) - .03, Math.sin(a) * d, rs.pick([0x3f63c8, 0xf6f3e6, 0xf0c332, 0xc85a9a]), rs.range(.75, 1.05))) }
    for (let k = 0; k < 9; k++) { const a = rs() * TAU, d = rs.range(1.9, 3.6); out.push(...tuft(Math.cos(a) * d, y(d) - .05, Math.sin(a) * d, rs, 0xa9b865, .6)) }
    return out
  },

  kugghjul(r, y, rs) {
    const out = bed('kugghjul', r, d => d > .72 ? shade(0x5f9148, rs.range(.92, 1.06)) : shade(0x9b6b52, rs.range(.82, 1.12)))
    const b = y(1) - .1, RUST = [0xa4562c, 0x8e4725, 0xb5672f]
    // (a gear standing across z, its middle at x, h: teeth as deep as .24, a hub and round holes)
    const gear = (R, teeth, t, color, turn) => {
      const s = new THREE.Shape(), step = TAU / teeth
      for (let k = 0; k < teeth; k++) for (const [f, q] of [[-.3, R - .24], [-.17, R], [.17, R], [.3, R - .24]]) { const a = turn + (k + f) * step; s[k || f > -.3 ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
      const holes = R > 1 ? 6 : 5, at = (R - .24) * .62, hr = (R - .24) * .2
      for (let k = 0; k < holes; k++) { const a = turn + (k + .5) / holes * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * at, Math.sin(a) * at, hr, 0, TAU, true); s.holes.push(p) }
      const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -t / 2)
      return [part(g, color), part(new THREE.CylinderGeometry(R * .22, R * .22, t + .22, 12).rotateX(Math.PI / 2), shade(color, .78)), part(new THREE.CylinderGeometry(R * .1, R * .1, t + .3, 8).rotateX(Math.PI / 2), 0x4a4f52)]
    }
    out.push(part(box(3.9, .3, 1.5), 0xa9a69e, { y: b }), part(box(3.6, .12, 1.25), 0xb7b4ab, { y: b + .3 }))
    // (one drives the other: 16 teeth and 10 of the same pitch, tooth in gap)
    const R1 = 1.44, R2 = .99, h = b + .32 + R1, along = R1 + R2 - .26, tilt = .42
    const two = [Math.cos(tilt) * along - .72, h + Math.sin(tilt) * along]
    const a = merge(gear(R1, 16, .34, RUST[0], tilt)).translate(-.72, h, 0), c = merge(gear(R2, 10, .34, RUST[2], tilt + Math.PI + Math.PI / 10)).translate(two[0], two[1], 0)
    out.push(a, c)
    for (const z of [-.42, .42]) out.push(rod([two[0], two[1], z], [two[0] - .35, b + .35, z], .08, 0x4a4f52), rod([two[0], two[1], z], [two[0] + .35, b + .35, z], .08, 0x4a4f52), rod([-.72, h, z], [-1.2, b + .35, z], .08, 0x4a4f52), rod([-.72, h, z], [-.24, b + .35, z], .08, 0x4a4f52))
    // (a small one fallen over in the gravel, and a nut and bolt)
    out.push(merge(gear(.72, 9, .2, RUST[1], 0)).rotateX(-Math.PI / 2 + .12).translate(.9, y(2) + .08, 1.75))
    out.push(part(cyl(.3, .3, .2, 6), RUST[1], { x: -1.35, y: y(2.2) - .02, z: 1.6 }), part(cyl(.14, .14, .5, 8), 0x73797c, { x: -1.35, y: y(2.2), z: 1.6 }))
    // (a steel edge between gravel and grass, tall grasses in groups)
    for (let k = 0; k < 32; k++) out.push(part(band([(r - KERB.w) * .73, y(2.8) - .1], [(r - KERB.w) * .71, y(2.8) + .09], k / 32 * TAU, (k + 1) / 32 * TAU), RUST[1]))
    for (const [x, z] of [[-1.9, -1.35], [-1.3, -1.7], [-.5, -1.55], [.5, -1.9], [1.4, -1.5], [2.05, -1.15], [2.3, .9], [-2.4, .6]]) out.push(...tuft(x, y(2.2) - .05, z, rs, rs.pick([0xc9b26a, 0x9aa75c]), 1.15))
    for (const [x, z] of round(22, 3.25, rs, .22)) out.push(...flower(x, y(3.25) - .03, z, rs.pick([0x8457b5, 0x9a6fc6, 0xe8e2f2]), 1))
    return out
  },

  ankare(r, y, rs) {
    // (waves of blue and white pebbles)
    const out = bed('ankare', r, (d, a) => { const w = Math.sin(d * 15 + Math.sin(a * 5) * 1.3); return shade(w > .55 ? 0xe9ecea : w > -.2 ? 0x5d93b8 : 0x2f6592, rs.range(.9, 1.08)) })
    const b = y(.7) - .1, IRON = 0x34393e
    out.push(part(cyl(1.35, 1.5, .3, 9), 0xa29a90, { y: b }), part(cyl(1.1, 1.25, .22, 9), 0xb0a89d, { y: b + .3 }))
    // (the anchor: shank, stock across, arms in a bow with flukes, and the ring)
    const f = b + .5, at = a => [Math.cos(a) * 1.35, f + 1.42 + Math.sin(a) * 1.35, 0], arc = Array.from({ length: 9 }, (_, k) => at(Math.PI * (1.14 + .72 * k / 8)))
    for (let i = 1; i < arc.length; i++) out.push(rod(arc[i - 1], arc[i], .15 - Math.abs(i - 4.5) * .012, IRON))
    out.push(part(cyl(.12, .17, 2.75, 8), IRON, { y: f + .05 }), rod([0, f + 2.4, -.95], [0, f + 2.4, .95], .09, 0x6b4a2c), part(ball(.15, 1), IRON, { y: f + 2.4, z: -.98 }), part(ball(.15, 1), IRON, { y: f + 2.4, z: .98 }), part(hoop(.27, .06), IRON, { y: f + 3.05 }))
    for (const s of [-1, 1]) { const e = s < 0 ? arc[0] : arc.at(-1); out.push(part(cone(.34, .72, 4), IRON, { x: e[0], y: e[1] - .12, z: 0, rz: -s * .25, sx: .45 })) }
    // (its chain down over the stone and away in the pebbles)
    const line = [[.1, f + 2.85, .1], [.42, f + 1.6, .5], [.8, b + .62, .85], [1.35, y(1.9) + .06, 1.3], [1.5, y(2.3) + .06, 2.1], [.8, y(2.7) + .06, 2.6], [-.2, y(2.7) + .06, 2.7], [-1.1, y(2.6) + .06, 2.35]].map(p => new THREE.Vector3(...p))
    const curve = new THREE.CatmullRomCurve3(line), links = 34, up = new THREE.Vector3(1, 0, 0)
    for (let k = 0; k < links; k++) {
      const g = new THREE.TorusGeometry(.1, .032, 4, 8).scale(1.5, 1, 1).rotateX(k % 2 * Math.PI / 2)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(k / links)))
      out.push(part(g, 0x54595d, curve.getPointAt(k / links)))
    }
    // (the sea marks: a red one, flat on top, and a green one, pointed)
    for (const [x, z, c, top] of [[-2.2, -1.5, 0xc32a2d, false], [2.1, 1.6, 0x1f7f4a, true]]) {
      const q = y(Math.hypot(x, z)) - .05
      out.push(part(cyl(.42, .46, .3, 12), DARK, { x, y: q, z }), part(cyl(.2, .4, .75, 10), c, { x, y: q + .3, z, rz: .05 }), part(cyl(.05, .05, .35, 6), c, { x, y: q + 1, z }), part(top ? cone(.2, .36, 10) : cyl(.18, .18, .32, 10), c, { x, y: q + 1.3, z }))
    }
    for (const [x, z] of round(9, 3.2, rs, .3)) out.push(stone(x, y(3.2) - .05, z, rs.range(.16, .34), shade(0xaaa294, rs.range(.88, 1.08)), x))
    for (const [x, z] of [[2.3, -1.3], [1.7, -2.1], [-2.6, .8], [-2, 1.7], [.2, -2.7]]) out.push(...tuft(x, y(2.6) - .05, z, rs, 0xa8b783, .9))
    return out
  },

  buskar(r, y, rs) {
    const out = bed('buskar', r, () => shade(GRASS, rs.range(.92, 1.06)))
    out.push(shrub(0, y(0), 0, 1.25, 0x3f7a3a))
    for (const [x, z] of round(5 + Math.floor(rs() * 4), 2.2, rs, .4)) out.push(shrub(x, y(2.2), z, rs.range(.45, .8), rs.pick([0x3f7a3a, 0x4f8a43, 0x5c9a4a, 0xc7a23b])))
    for (const [x, z] of round(18, 3.2, rs, .2)) out.push(...flower(x, y(3.2), z, rs.pick([0xf6f3e6, 0xd3262f, 0xf0c332])))
    return out
  },
}

// an island r in radius, its middle at the origin on the ring's asphalt: design (world/roundabouts.js DESIGNS), arms: the
// angles its roads come in at, seed: for its small differences. One geometry with vertex colours
export function islandGeometry(design, r, arms, seed = 1) {
  const rs = rng(seed), y = d => bedHeight(design, r, d)
  return merge([...kerbstones(r, rs), ...MODELS[design](r, y, rs), ...arms.map(a => sign(a, r, y(r - .62)))])
}
