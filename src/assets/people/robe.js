// One of Näste's innermost circle (story/cultworld.js, and the film cinematics/under-the-refinery/): a robe to the floor in deep
// folds, a short cape over it, its sleeves together before it, and a cowl with nothing to be seen in it. The leader's is blue and
// gold, with a chain of office and a filling nozzle for a staff. Made for the refinery's kind of material: position, nrm, col and
// aux (assets/oil/geometry.js). Their feet are at the origin, they look along +z, and are 1.85 m tall.
import * as THREE from 'three/webgpu'
import { smooth } from '../../world/geo.js'

const { sin, cos, PI, hypot, min, max, round } = Math, TAU = PI * 2
const mix = (a, b, k) => a + (b - a) * k
// a sheet of nu by nv, at(u, v) -> [x, y, z], paint(u, v) -> [r, g, b, gloss, glow]; its normals worked out from its neighbours
function sheet(out, nu, nv, at, paint) {
  const o = out.pos.length / 3, e = 1e-3
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = at(u, v), a = at(u + e, v), b = at(u - e, v), c = at(u, min(1, v + e)), d = at(u, max(0, v - e)), x = a.map((q, k) => q - b[k]), y = c.map((q, k) => q - d[k])
    let n = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]; const l = hypot(...n) || 1; n = n.map(q => q / l)
    out.pos.push(...p); out.nrm.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); const c4 = paint(u, v); out.col.push(c4[0], c4[1], c4[2], c4[3] * 255); out.aux.push((c4[4] ?? 0) * 255, 0, 0, 255)
    if (i < nu && j < nv) { const q = o + j * (nu + 1) + i; out.idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2) }
  }
}
const EMPTY = [2, 2, 3, 0], GOLD = [226, 172, 74, .85], PALE_GOLD = [255, 222, 140, .9], BRONZE = [133, 83, 34, .6], NICKEL = [214, 218, 220, .9], ENAMEL = [186, 38, 28, .65], BLACK = [30, 31, 36, .4]

// ---------- what the leader wears and carries ----------
// a cord of radius r through points; closed: round to the first again
function cord(out, pts, r, c, { seg = 6, closed = false } = {}) {
  const N = pts.length, at = i => closed ? pts[(i + N) % N] : pts[max(0, min(N - 1, i))]
  sheet(out, seg, closed ? N : N - 1, (u, v) => {
    const t = v * (closed ? N : N - 1), i = min(Math.floor(t), closed ? N : N - 2), f = t - i, a = at(i), b = at(i + 1), p = a.map((q, k) => mix(q, b[k], f))
    // (which way it runs there, turned evenly from the one length to the next)
    let d = a.map((q, k) => mix(b[k] - at(i - 1)[k], at(i + 2)[k] - q, f)); const l = hypot(...d) || 1; d = d.map(q => q / l)
    const s = Math.abs(d[1]) > .94 ? [1, 0, 0] : [d[2] / hypot(d[0], d[2]), 0, -d[0] / hypot(d[0], d[2])], w = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], g = u * TAU
    return p.map((q, k) => q + (s[k] * cos(g) + w[k] * sin(g)) * r)
  }, () => c)
}
// turned about an axis through (x, y, z): pts [[radius, along]...]
function turned(out, x, y, z, pts, c, { seg = 12, axis = 'y' } = {}) {
  // (each length by itself, so that its edges are sharp)
  for (let i = 0; i + 1 < pts.length; i++) sheet(out, seg, 1, (u, v) => { const a = u * TAU, r = mix(pts[i][0], pts[i + 1][0], v), h = mix(pts[i][1], pts[i + 1][1], v); return axis === 'y' ? [x + sin(a) * r, y + h, z + cos(a) * r] : [x + cos(a) * r, y + sin(a) * r, z + h] }, () => c)
}
const drum = (out, x, y, z, r, h, c, o) => turned(out, x, y, z, [[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], c, o)
const ball = (out, x, y, z, r, c, k = 1) => sheet(out, 6, 4, (u, v) => { const a = u * TAU, b = v * PI, q = sin(b) * r; return [x + sin(a) * q, y - cos(b) * r * k, z + cos(a) * q] }, () => c)
function regalia(out, brow) {
  // the cowl's hem in twisted gold, with a stone at its peak
  for (const [v, r] of [[0, .004], [.037, .0024], [.065, .0024]]) cord(out, Array.from({ length: 72 }, (_, i) => brow(i / 72, v)), r, GOLD, { seg: 5, closed: true })
  for (let i = 0; i < 64; i++) ball(out, ...brow(i / 64, .019), .0052, i % 4 ? BRONZE : PALE_GOLD)
  const [x, y, z] = brow(0, .043); drum(out, x, y, z + .002, .015, .009, GOLD, { axis: 'z', seg: 4 }); ball(out, x, y, z + .008, .008, [70, 150, 255, .95, .25], 1.4)
  // the chain of office, and on it the drop
  const lie = [[.21, 1.443, .05], [.18, 1.385, .157], [.096, 1.327, .22], [0, 1.267, .237]], on = t => { const q = min(2.999, t * 3), i = q | 0; return lie[i].map((v, k) => mix(v, lie[i + 1][k], q - i)) }
  for (const e of [-1, 1]) { cord(out, lie.map(([a, b, c]) => [a * e, b, c]), .0035, GOLD, { seg: 5 }); for (let i = 0; i < 19; i++) { const [a, b, c] = on(i / 19); ball(out, a * e, b, c, .0085, i % 3 ? [180, 124, 52, .8] : PALE_GOLD) } }
  drum(out, 0, 1.265, .237, .049, .016, GOLD, { axis: 'z', seg: 20 }); drum(out, 0, 1.265, .246, .041, .005, [8, 18, 44, .7], { axis: 'z', seg: 20 })
  turned(out, 0, 1.255, .25, [[0, 0], [.015, 0], [.013, .006], [0, .009]], [150, 205, 255, .9, .5], { axis: 'z' }); cord(out, [[0, 1.292, .252], [0, 1.268, .252]], .005, [150, 205, 255, .9, .5])
  // the staff: a filling nozzle, on a shaft of dark wood with gold bands
  const X = .36, Z = .3
  turned(out, X, 0, Z, [[.018, 0], [.018, 1.74]], [92, 58, 38, .45], { seg: 10 }); for (const h of [.04, .09, 1.02, 1.28, 1.59, 1.66]) drum(out, X, h, Z, .025, .027, GOLD)
  for (let i = 0; i < 14; i++) drum(out, X, 1.32 + .018 * i, Z, i % 2 ? .0215 : .0195, .018, BLACK, { seg: 10 })
  // (its body: a soft-edged block tipped forward, the spout, the guard round the trigger, and the trigger)
  sheet(out, 20, 8, (u, v) => { const a = u * TAU, sq = q => Math.sign(q) * Math.abs(q) ** .55, k = sin(v * PI) ** .28, x = sq(cos(a)) * .036 * k, y = sq(sin(a)) * .048 * k, z = (v - .5) * .182; return [X + x, 1.74 + y * .955 - z * .295, Z + .04 + z * .955 + y * .295] }, () => ENAMEL)
  cord(out, [[X, 1.735, Z + .1], [X, 1.75, Z + .14], [X, 1.783, Z + .185], [X, 1.779, Z + .225], [X, 1.756, Z + .275], [X, 1.732, Z + .327]], .014, NICKEL, { seg: 10 }); drum(out, X, 1.732, Z + .327, .0165, .014, NICKEL, { axis: 'z' }); drum(out, X, 1.7305, Z + .3345, .011, .003, EMPTY, { axis: 'z' })
  cord(out, [[X, 1.71, Z + .105], [X, 1.65, Z + .131], [X, 1.612, Z + .118], [X, 1.608, Z + .085], [X, 1.626, Z]], .009, NICKEL); cord(out, [[X, 1.704, Z + .073], [X, 1.673, Z + .074], [X, 1.64, Z + .034]], .009, BLACK)
  sheet(out, 12, 1, (u, v) => { const a = u * TAU; return [X + (v - .5) * .078, 1.734 + sin(a) * .018, Z + .057 + cos(a) * .018] }, () => GOLD)
}

// how wide the robe is at height y (m), and where it hangs in folds
const WIDE = [[0, .43], [.05, .42], [.5, .33], [.95, .255], [1.2, .245], [1.38, .235], [1.47, .17], [1.52, .125]]
const wideAt = y => { for (let i = 1; i < WIDE.length; i++) if (y <= WIDE[i][0]) { const [a, r] = WIDE[i - 1], [b, q] = WIDE[i]; return mix(r, q, smooth(a, b, y)) } return .12 }
// fine: how many times as finely it is spun: 1 in the game, more where a film's camera comes right up to it
export function robeGeometry({ leader = false, fine = 1 } = {}) {
  const out = { pos: [], nrm: [], col: [], aux: [], idx: [] }, cloth = leader ? [30, 72, 158] : [30, 32, 36], hem = leader ? [204, 158, 68] : [30, 88, 56], soft = leader ? .2 : .12, n = k => round(k * fine * (leader ? 1.4 : 1))
  const dyed = (k = 1) => [...cloth.map(c => min(255, c * k)), soft], edge = [...hem, leader ? .7 : .12]
  // the robe (u round it from the back, so its front is u = .5)
  sheet(out, n(60), n(26), (u, v) => {
    const y = v * 1.52, a = u * TAU - PI, fall = 1 - .7 * smooth(.7, 1.4, y), f = 1 + fall * (.075 * cos(a * 11 + sin(y * 2.1) * .5) + .045 * cos(a * 7 + 1.3)), r = wideAt(y) * f, deep = mix(.86, .66, smooth(.9, 1.4, y))
    return [sin(a) * r * (1 + .22 * smooth(1.1, 1.36, y) * (1 - smooth(1.42, 1.52, y))), y, cos(a) * r * deep]
  }, (u, v) => Math.abs(u - .5) < .014 || v < .03 ? edge : dyed())
  // the cape over the shoulders, down to a point before and behind
  sheet(out, n(54), n(12), (u, v) => {
    const a = u * TAU, r = .127 + .205 * sin(v * 1.52) + (.006 + .009 * v) * cos(13 * a + v * 3)
    return [sin(a) * r, 1.52 - .243 * v - .082 * cos(a) ** 4 * v, cos(a) * (.124 + .09 * v + .009 * cos(11 * a))]
  }, (u, v) => v > .92 ? edge : dyed(1.06))
  // the cowl: from round its mouth, which comes to a point over the brow, back over the head to the nape
  const cowl = (u, v) => {
    const a = u * TAU, x = sin(a), y = cos(a), th = .52 + v * (PI - .52), R = sin(th), pleat = R * (.009 * cos(a * 9 + v * 3) + .004 * cos(a * 16 - v * 8)) * smooth(0, .34, v), front = 1 - smooth(0, .42, v)
    return [x * (R * .191 + pleat) * (1 - y * .135), 1.5 + .144 + y * (R * .216 + pleat) + front * (.049 * max(y, 0) ** 9 - .014), .022 + .215 * cos(th) + front * (.014 * y - .02 * x * x)]
  }
  sheet(out, n(50), n(20), cowl, (u, v) => v < .048 ? edge : dyed(.9 + .16 * cos(u * TAU * 9 + 3 * v)))
  // (and in it only dark)
  sheet(out, n(36), 2, (u, v) => { const [x, y, z] = cowl(u, 0); return [x * (1 - v), mix(y, 1.64, v), z - .095 * v] }, () => EMPTY)
  // the sleeves, wide and hanging, the hands somewhere in them
  for (const e of [-1, 1]) {
    const path = [[.2, 1.37, 0], [.285, 1.16, .05], [.235, 1.03, .17], [.045, 1.09, .275]], rad = [.075, .092, .105, .118]
    const on = t => { const q = min(2.999, max(0, t * 3)), i = q | 0, f = q - i, s = f * f * (3 - 2 * f); return [0, 1, 2].map(k => mix(path[i][k], path[i + 1][k], mix(f, s, .5))) }
    sheet(out, n(18), n(12), (u, v) => {
      const p = on(v), a = on(min(1, v + .02)), b = on(max(0, v - .02)); let d = a.map((q, k) => q - b[k]); const l = hypot(...d) || 1; d = d.map(q => q / l)
      const sx = hypot(d[2], d[0]) || 1, s = [d[2] / sx, 0, -d[0] / sx], w = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], q = min(2.999, v * 3), r = mix(rad[q | 0], rad[(q | 0) + 1], q % 1) * (1 + .06 * cos(u * TAU * 5 + v * 4)), ang = -u * TAU * e, c = cos(ang) * r, h = sin(ang) * r * (1 + .5 * smooth(.6, 1, v) * (sin(ang) < 0 ? 1 : 0))
      return [(p[0] + s[0] * c + w[0] * h) * e, p[1] + s[1] * c + w[1] * h, p[2] + s[2] * c + w[2] * h]
    }, (u, v) => v > .92 ? edge : dyed())
  }
  if (leader) regalia(out, cowl)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(out.pos), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(Int8Array.from(out.nrm), 4, true))
  g.setAttribute('col', new THREE.BufferAttribute(Uint8Array.from(out.col), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(Uint8Array.from(out.aux), 4, true)); g.setIndex(out.idx); g.computeBoundingSphere()
  return g
}
