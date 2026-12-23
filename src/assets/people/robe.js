// One of Näste's innermost circle (story/cultworld.js): a robe to the floor in deep folds, its sleeves together before it,
// and a hood with nothing to be seen in it. Made for the refinery's kind of material: position, nrm, col and aux
// (assets/oil/geometry.js). Their feet are at the origin, they look along +z, and are 1.85 m tall.
import * as THREE from 'three/webgpu'

const { sin, cos, PI, hypot, min, max, sqrt, exp } = Math, TAU = PI * 2
const mix = (a, b, k) => a + (b - a) * k, step = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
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
// how wide the robe is at height y (m), and where it hangs in folds
const WIDE = [[0, .43], [.05, .42], [.5, .33], [.95, .255], [1.2, .245], [1.38, .235], [1.47, .17], [1.52, .125]]
const wideAt = y => { for (let i = 1; i < WIDE.length; i++) if (y <= WIDE[i][0]) { const [a, r] = WIDE[i - 1], [b, q] = WIDE[i]; return mix(r, q, step(a, b, y)) } return .12 }
export function robeGeometry({ leader = false } = {}) {
  const out = { pos: [], nrm: [], col: [], aux: [], idx: [] }, cloth = leader ? [15, 36, 25] : [26, 27, 29], hem = leader ? [190, 148, 62] : [24, 74, 47], void_ = [2, 2, 3]
  // the robe (u round it from the back, so its front is u = .5)
  sheet(out, 56, 30, (u, v) => {
    const y = v * 1.52, a = u * TAU - PI, fall = 1 - step(.7, 1.4, y), f = 1 + fall * (.075 * cos(a * 11 + sin(y * 2.1) * .5) + .045 * cos(a * 7 + 1.3)), r = wideAt(y) * f, deep = mix(.86, .66, step(.9, 1.4, y))
    return [sin(a) * r * (1 + .22 * step(1.1, 1.36, y) * (1 - step(1.42, 1.52, y))), y, cos(a) * r * deep]
  }, (u, v) => { const front = Math.abs(u - .5) < .012 || v < .025; return [...(front ? hem : cloth), .12] })
  // the hood: over the head and forward past it; within its edge there is only dark
  sheet(out, 56, 26, (u, v) => {
    const a = u * TAU - PI, th = v * PI * .985, y0 = 1.655, up = cos(PI - th), R = sin(th), open = exp(-((a / .62) ** 4)) * exp(-(((up + .1) / .62) ** 4)), rx = .168 * R * (1 + .24 * max(0, -up)), rz = (cos(a) > 0 ? .215 : .19) * R
    const k = 1 - open * .62
    return [sin(a) * rx * mix(1, .84, open), y0 + up * (up > 0 ? .235 : .2) + (up > 0 ? .03 * R * max(0, cos(a)) : 0), cos(a) * rz * k + .02]
  }, (u, v) => { const a = u * TAU - PI, up = cos(PI - v * PI * .985), open = exp(-((a / .62) ** 4)) * exp(-(((up + .1) / .62) ** 4)); return open > .32 ? [...void_, 0] : open > .1 ? [...hem, .12] : [...cloth, .12] })
  // the sleeves, wide and hanging, the hands somewhere in them
  for (const e of [-1, 1]) {
    const path = [[.2, 1.37, 0], [.285, 1.16, .05], [.235, 1.03, .17], [.035, 1.09, .275]], rad = [.075, .092, .105, .118]
    const on = t => { const q = min(2.999, max(0, t * 3)), i = q | 0, f = q - i, s = f * f * (3 - 2 * f); return [0, 1, 2].map(k => mix(path[i][k], path[i + 1][k], mix(f, s, .5))) }
    sheet(out, 18, 14, (u, v) => {
      const p = on(v), a = on(min(1, v + .02)), b = on(max(0, v - .02)); let d = a.map((q, k) => q - b[k]); const l = hypot(...d) || 1; d = d.map(q => q / l)
      const sx = hypot(d[2], d[0]) || 1, s = [d[2] / sx, 0, -d[0] / sx], w = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], q = min(2.999, v * 3), r = mix(rad[q | 0], rad[(q | 0) + 1], q % 1) * (1 + .06 * cos(u * TAU * 5 + v * 4)), ang = -u * TAU * e, c = cos(ang) * r, h = sin(ang) * r * (1 + .5 * step(.6, 1, v) * (sin(ang) < 0 ? 1 : 0))
      return [(p[0] + s[0] * c + w[0] * h) * e, p[1] + s[1] * c + w[1] * h, p[2] + s[2] * c + w[2] * h]
    }, (u, v) => [...(v > .94 ? hem : cloth), .12])
  }
  if (leader) {
    // a chain of office round the neck, with the drop on it; and a filling nozzle carried as a sceptre
    sheet(out, 8, 30, (u, v) => { const t = (v - .5) * 2, x = t * .17, y = 1.42 - (1 - t * t) * .24, z = .165 + (1 - t * t) * .045, a = u * TAU; return [x + cos(a) * .008, y + sin(a) * .008, z + .004] }, () => [214, 170, 80, .8])
    sheet(out, 14, 12, (u, v) => { const a = u * TAU, r = .052 * sqrt(max(0, sin(v * PI))) * mix(1, .5, v); return [sin(a) * r, 1.13 + v * .13, .235 + cos(a) * r * .4] }, () => [90, 255, 120, .8, .55])
    const rod = (a, b, r, c) => sheet(out, 8, 1, (u, v) => { const d = b.map((q, k) => q - a[k]), l = hypot(...d), n = d.map(q => q / l), s = Math.abs(n[1]) > .9 ? [1, 0, 0] : [n[2], 0, -n[0]], w = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], g = -u * TAU; return [0, 1, 2].map(k => a[k] + d[k] * v + (s[k] * cos(g) + w[k] * sin(g)) * r) }, () => c)
    rod([.36, .02, .3], [.36, 1.72, .3], .018, [96, 72, 48, .4]); rod([.36, 1.7, .26], [.36, 1.78, .42], .032, [200, 40, 32, .6]); rod([.36, 1.78, .4], [.36, 1.7, .62], .014, [214, 218, 220, .9]); rod([.36, 1.66, .3], [.36, 1.64, .42], .009, [214, 218, 220, .9])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(out.pos), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(Int8Array.from(out.nrm), 4, true))
  g.setAttribute('col', new THREE.BufferAttribute(Uint8Array.from(out.col), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(Uint8Array.from(out.aux), 4, true)); g.setIndex(out.idx); g.computeBoundingSphere()
  return g
}
