// DRAFT: what stands on the ground in Borgå's centre besides its houses (citydraft.js): the parks' lawns, paths and
// trees, the quays, the cemetery, Borgbacken's ramparts, Kokonbacken
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, ball, mesh, signMesh, MAT } from './kit.js'
import { sightOf } from './sights.js'
import { CITY, PARKS, CEMETERY, NASE_WOODS, HILL, onHill, hillAt, KOKON, A0, xz, inPoly, ASSA, KGUPI, TRACK, lotXZ } from './citydraft.js'
import { skiLift } from '../assets/buildings/skilift.js'
import { bayLines } from '../assets/buildings/citymodels.js'
import '../assets/buildings/industry.js'

export function cityScene(scene, yAt, lotY = null, roadD = null, N = null, laneD = null) {
  const g = new THREE.Group(), P = []
  g.name = 'citydraft'
  const top = (x, z) => Math.max(yAt(x, z), yAt(x + .8, z), yAt(x - .8, z), yAt(x, z + .8), yAt(x, z - .8))
  let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647
  // a sheet over the ground: at(s, t) world point, s and t 0..1
  const sheet = (at, ns, nt, color, up, y = top) => {
    const pos = [], q = (i, j) => { const [x, z] = at(i / ns, j / nt); return [x, y(x, z) + up, z] }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); pos.push(...a, ...d, ...c, ...a, ...c, ...b) }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals()
    if (m.attributes.normal.getY(0) < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t } m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals() }
    P.push(part(m, color))
  }
  const rect = ([u0, u1, v0, v1], color, up) => sheet((s, t) => xz(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t), Math.ceil(u1 - u0), Math.ceil(v1 - v0), color, up)
  const LIME = [0x6f9f45, 0x7fae4f, 0x5f8f3f, 0x8fbb5a]
  // (none inside Konstfabriken, by the river: its box)
  const K = sightOf('konst'), inKonst = (x, z) => { const c = Math.cos(K.a), n = Math.sin(K.a), dx = x - K.x, dz = z - K.z; return Math.abs(dx * c - dz * n) < K.w / 2 && Math.abs(dx * n + dz * c) < K.d / 2 }
  const tree = (x, z, h = 5, col) => {
    if (inKonst(x, z)) return
    const y = yAt(x, z), r = h * .3
    P.push(part(cyl(.13, .2, h * .5, 6), 0x5b4a38, { x, y: y - .2, z }), part(ball(r, 1), col ?? LIME[Math.floor(rnd() * 4)], { x, y: y + h * .66, z, sy: 1.15, ry: rnd() * 6 }))
  }
  const treeUV = (u, v, h) => tree(...xz(u, v), h)
  const at = (geo, col, u, v, o = {}) => { const [x, z] = xz(u, v); P.push(part(geo, col, { x, z, ...o, y: (o.y ?? 0) + top(x, z), ry: A0 + (o.ry ?? 0) })) }
  const LAWN = 0x7db556, PATH = 0xd9c9a2
  const lawn = b => { rect(b, 0x9a958a, .1); rect([b[0] + .25, b[1] - .25, b[2] + .25, b[3] - .25], LAWN, .14) }
  const bench = (u, v, ry) => { at(box(1.5, .1, .5), 0x8a5f38, u, v, { y: .55, ry }); at(box(1.5, .5, .08), 0x8a5f38, u, v, { y: .65, ry }); at(box(1.2, .5, .3), 0x33393d, u, v, { ry }) }
  // Runebergsesplanaden: two rows of limes along it, a walk up the middle, the poet on his plinth, flower beds
  {
    const b = PARKS.esplanad; lawn(b); const m = (b[2] + b[3]) / 2
    rect([b[0], b[1], m - 1.1, m + 1.1], PATH, .18); rect([-24.6, -20.4, m - 2.3, m + 2.3], PATH, .19)
    for (let u = b[0] + 1.2; u < b[1]; u += 1.95) for (const v of [b[2] + 1.3, b[3] - 1.3]) treeUV(u, v, 4.8)
    for (const s of [-1, 1]) for (const [k, c] of [[0, 0xd6455a], [1, 0xf2c13a], [2, 0xe9e4f0]]) at(box(3.4 - k, .3, .5), c, -22.5, m + s * (3 + k * .55), { y: .1 })
    for (const s of [-1, 1]) bench(-19.7, m + s * 1.9, s > 0 ? 0 : Math.PI)
  }
  // Stadsparken: crossing walks, a round pool, a stage, bigger trees
  if (PARKS.stads) {
    const b = PARKS.stads, cu = (b[0] + b[1]) / 2, cv = (b[2] + b[3]) / 2; lawn(b)
    sheet((s, t) => xz(b[0] + (b[1] - b[0]) * s + (t - .5) * 1.4, b[2] + (b[3] - b[2]) * s), 16, 2, PATH, .18)
    sheet((s, t) => xz(b[1] - (b[1] - b[0]) * s + (t - .5) * 1.4, b[2] + (b[3] - b[2]) * s), 16, 2, PATH, .19)
    at(cyl(2.3, 2.4, .5, 24), 0xa8a59c, cu, cv, { y: -.1 }); at(cyl(2, 2, .1, 24), 0x4fa3c0, cu, cv, { y: .36 }); at(cone(.35, 1.6, 8), 0xdff2f8, cu, cv, { y: .45 })
    for (const [u, v] of [[1.3, 4], [1.4, 10.5], [4.4, 1.3], [9.6, 4.4], [9.7, 9.7], [7.6, 1.4], [3.4, 12.9], [7.8, 12.8]]) treeUV(b[0] + u, b[2] + v, 5.4 + rnd())
  }
  // Alexparken and August Eklöfs park along the west bank: lawn, a walk by the water, birches
  {
    const b = PARKS.alex
    for (let v = b[2] + 2; v < b[3]; v += 4.6) treeUV(-72.6 + (v % 2), v, 4.6 + rnd())
    for (let v = 10; v < 44; v += 11) bench(-71.6, v, Math.PI / 2)
    for (let v = 56; v < 82; v += 5) treeUV(-76.5, v, 4.6)
  }
  if (CITY !== 'a') { const b = PARKS.lyceum; lawn(b); rect([b[0], b[1], 78.4, 80], PATH, .18); for (let u = b[0] + 1.4; u < b[1] - .6; u += 3.1) for (const v of [b[2] + 1.4, b[3] - 1.4]) treeUV(u, v, 5.2) }
  { const b = PARKS.runeberg; lawn(b); for (const v of [59, 62.3, 65.6]) { treeUV(-25.6, v, 3.6); at(ball(.5, 1), 0xd6455a, -24, v + 1.5, { y: .4 }) } }
  // the riverside green below Finnbyvägen, and the churchyard's trees
  if (CITY === 'b') for (const [u, v] of [[-31, -71], [-27.5, -73], [-32, -77], [-28, -82], [-33, -88], [-29, -92], [-20.4, -52.4], [-3.2, -53], [-3.2, -44], [-12, -55]]) treeUV(u, v, 4.4 + rnd())
  // the square's edge limes
  for (const u of [-9.8, 9.8]) for (const v of [22.6, 29.6]) treeUV(u, v, 4)
  // the quays down the east bank, between the bridges and, for the steamer, downstream of them: granite, edge logs, bollards
  // and lamps. Each from v0 to v1, its edge at u by v
  const quay = (v0, v1, edge) => {
    const at = v => { let i = 1; while (i < edge.length - 1 && edge[i][0] < v) i++; const [a, b] = [edge[i - 1], edge[i]]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]) }, y = 1.75
    for (let v = v0; v < v1; v += 2) {
      const e = at(v), w = -30.1 - e, [x, z] = xz(e + w / 2, v), k = Math.round((v - v0) / 2) % 4
      P.push(part(box(w, 5, 2.02), 0xa39e93, { x, y: y - 5, z, ry: A0 }))
      const [ex, ez] = xz(e + .15, v); P.push(part(box(.4, .3, 2.02), 0x6d5438, { x: ex, y, z: ez, ry: A0 }))
      if (k === 1) { const [lx, lz] = xz(-30.9, v); P.push(part(cyl(.07, .1, 3.2, 6), 0x2f3336, { x: lx, y, z: lz }), part(ball(.25, 1), 0xfff2c8, { x: lx, y: y + 3.3, z: lz })) }
      if (k === 3) { const [bx, bz] = xz(e + .75, v); P.push(part(cyl(.14, .18, .5, 10), 0x2f3336, { x: bx, y, z: bz }), part(cyl(.2, .2, .1, 10), 0x2f3336, { x: bx, y: y + .5, z: bz })) }
    }
  }
  quay(5, 49, [[2.5, -36.2], [16, -35.8], [30, -35.4], [51, -35]])
  quay(58, 82, [[56, -33.9], [84, -34.1]])
  for (const v of [22, 40, 45]) { const [x, z] = xz(-32.6, v); P.push(part(cyl(.05, .05, 2.2, 6), 0xe8e4da, { x, y: 1.75, z }), part(cone(1.4, .8, 8), [0xc8402f, 0xf1e8d2, 0x2f6b4a][v % 3], { x, y: 3.7, z }), part(cyl(.5, .5, .08, 10), 0xf1e8d2, { x, y: 2.6, z })) }
  const spruce = (x, z, h) => { const y = yAt(x, z); P.push(part(cyl(.14, .2, h * .2, 6), 0x5b4a38, { x, y: y - .2, z }), part(cone(h * .26, h * .85, 7), rnd() < .5 ? 0x2f5b34 : 0x3a6b3c, { x, y: y + h * .15, z, ry: rnd() * 6 })) }
  // Näse cemetery: a stone wall round it, rows of stones, old spruces and birches
  for (let i = 0; i < CEMETERY.length; i++) {
    const [ax, az] = CEMETERY[i], [bx, bz] = CEMETERY[(i + 1) % CEMETERY.length], L = Math.hypot(bx - ax, bz - az), m = Math.ceil(L / 2)
    for (let k = 0; k < m; k++) { const x = ax + (bx - ax) * (k + .5) / m, z = az + (bz - az) * (k + .5) / m; P.push(part(box(L / m + .05, 1.1, .5), 0x8f8c84, { x, y: yAt(x, z) - .3, z, ry: -Math.atan2(bz - az, bx - ax) })) }
  }
  const near = (x, z) => Math.hypot(x - 1654.6, z - 345.4) < 6
  for (let i = -20; i < 40; i++) for (let j = -20; j < 30; j++) {
    const x = 1640 + i * 1.9 + j * .9, z = 350 - i * .95 + j * 1.7
    if (!inPoly(x, z, CEMETERY) || near(x, z)) continue
    const y = yAt(x, z)
    if (j % 4 === 0) { const k = ((i + j / 4) % 3 + 3) % 3; if (k === 0) tree(x, z, 5.2 + rnd() * 1.4, rnd() < .4 ? 0x3f6b3a : undefined); else if (k === 1 && rnd() < .7) spruce(x, z, 6 + rnd() * 2.4); continue }
    if (rnd() < .2) continue
    if (rnd() < .75) P.push(part(box(.7, .8 + rnd() * .5, .22), [0x6d6f72, 0x8f8c84, 0x4a4c50][i * i % 3], { x, y: y - .1, z, ry: .5 })); else P.push(part(box(.14, 1.5, .14), 0xf1efe8, { x, y: y - .1, z, ry: .5 }), part(box(.7, .14, .14), 0xf1efe8, { x, y: y + .85, z, ry: .5 }))
  }
  // Borgbacken: the hill fort's three rings, grassy, with the path up
  {
    const { x: hx, z: hz, h } = HILL, prof = r => r >= 1 ? 0 : h * (r > .82 ? (1 - r) / .18 * .34 : r > .74 ? .34 - (.82 - r) / .08 * .1 : r > .56 ? .24 + (.74 - r) / .18 * .4 : r > .48 ? .64 - (.56 - r) / .08 * .1 : r > .32 ? .54 + (.48 - r) / .16 * .46 : 1)
    const base = Math.max(1.4, yAt(hx, hz)), N = 40, R = 26
    const y = (x, z) => { const r = onHill(x, z), t = Math.min(1, Math.max(0, (1.02 - r) * 2)); return yAt(x, z) * (1 - t) + base * t + prof(r) - (r > 1 ? .6 : 0) }
    const at2 = (s, t) => hillAt(s * Math.PI * 2, t * 1.04)
    sheet(at2, N * 2, R, 0x86b356, .1, y)
    const path = s => { const r = 1 - s * .97, a = 2.2 + s * 7.5; return hillAt(a, r) }
    sheet((s, t) => { const [x, z] = path(s), [x2, z2] = path(Math.min(1, s + .01)), L = Math.hypot(x2 - x, z2 - z) || 1; return [x - (z2 - z) / L * (t - .5) * 1.3, z + (x2 - x) / L * (t - .5) * 1.3] }, 120, 1, PATH, .22, y)
    for (let i = 0; i < 26; i++) { const [x, z] = hillAt(rnd() * 6.28, .42 + rnd() * .5), H = 5 + rnd() * 1.5; P.push(part(cyl(.13, .2, H * .5, 6), 0x7a5236, { x, y: y(x, z) - .2, z }), part(ball(H * .27, 1), [0x3f6b3a, 0x4c7a40, 0x6f9f45][i % 3], { x, y: y(x, z) + H * .66, z, sy: 1.1 })) }
    P.push(part(cyl(.07, .1, 6, 6), 0xf0f0ee, { x: hx, y: y(hx, hz), z: hz }), part(box(1.8, 1, .06), 0xffffff, { x: hx + .95, y: y(hx, hz) + 4.8, z: hz }), part(box(1.82, .22, .08), 0x1d4f9c, { x: hx + .95, y: y(hx, hz) + 5.18, z: hz }), part(box(.24, 1.02, .08), 0x1d4f9c, { x: hx + .7, y: y(hx, hz) + 4.8, z: hz }))
  }
  // Kokonbacken: the lift up beside the slope to below Östbanan's station, the attendant's hut at its bottom
  {
    const a = KOKON[0], b = KOKON[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, S = (s, w) => [a[0] + (b[0] - a[0]) * s + nx * w, a[1] + (b[1] - a[1]) * s + nz * w]
    P.push(...skiLift(Array.from({ length: 6 }, (_, i) => { const [x, z] = S(1.12 - i * .175, 7.5); return [x, top(x, z), z] })))
  }
  // Kokonniemi's riding track: a sand oval, white rails, grass inside
  {
    const c = [TRACK.x, TRACK.z], a = TRACK.a, B = TRACK.half
    const pt = (s, r) => { const k = Math.floor(s * 4) % 4, f = s * 4 - Math.floor(s * 4), an = k === 1 ? Math.PI / 2 - f * Math.PI : -Math.PI / 2 - f * Math.PI, [u, v] = k === 0 ? [-B + 2 * B * f, r] : k === 2 ? [B - 2 * B * f, -r] : k === 1 ? [B + Math.cos(an) * r, Math.sin(an) * r] : [-B + Math.cos(an) * r, Math.sin(an) * r]; return [c[0] + u * Math.cos(a) + v * Math.sin(a), c[1] - u * Math.sin(a) + v * Math.cos(a)] }
    const ring = (r0, r1, col, up, n) => sheet((s, t) => pt(s, r0 + (r1 - r0) * t), 80, n, col, up)
    ring(.01, TRACK.inner + .1, 0x86b356, .16, 7); ring(TRACK.inner - .1, TRACK.outer - .1, 0xd2b98a, .2, 4)
    for (const r of [TRACK.inner - .2, TRACK.outer]) for (let i = 0; i < 64; i++) { const [x, z] = pt(i / 64, r); P.push(part(box(.1, .9, .1), 0xf4f4f2, { x, y: top(x, z), z })) }
  }
  // the big stores' asphalt, right up to the roads beside it (and in under their edges), with a kerb but where it opens
  if (lotY) for (const L of [ASSA, KGUPI]) {
    const pos = [], S = 1.5, xs = L.poly.map(p => p[0]), zs = L.poly.map(p => p[1])
    const cut = (P, a, v, s) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], ip = s * (p[a] - v) >= 0, iq = s * (q[a] - v) >= 0; if (ip) o.push(p); if (ip !== iq) { const t = (v - p[a]) / (q[a] - p[a]); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) } }); return o }
    const put = ([x, z]) => { const [X, Z] = lotXZ(L, x, z), c = lotXZ(L, x * .985, z * .985), y = lotY(X, Z) ?? lotY(...c) ?? yAt(X, Z) + .25; pos.push(X, y - .05, Z) }
    for (let x = Math.min(...xs); x < Math.max(...xs); x += S) for (let z = Math.min(...zs); z < Math.max(...zs); z += S) {
      const Q = cut(cut(cut(cut(L.poly, 0, x, 1), 0, x + S, -1), 1, z, 1), 1, z + S, -1)
      for (let i = 2; i < Q.length; i++) { const [a, b, c] = [Q[0], Q[i - 1], Q[i]], up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (const p of up > 0 ? [a, c, b] : [a, b, c]) put(p) }
    }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals()
    // (its bays' lines laid on it, a piece at a time: it rises and falls to the roads beside it)
    const lines = bayLines(L.bays).flatMap(([x, z, w, d]) => { const long = Math.max(w, d), n = Math.ceil(long / .8), l = long / n; return Array.from({ length: n }, (_, i) => {
      const o = (i + .5) * l - long / 2, at = e => { const [X, Z] = lotXZ(L, x + (w > d ? o + e : 0), z + (w > d ? 0 : o + e)); return [X, lotY(X, Z), Z] }, [p, q] = [at(-l / 2), at(l / 2)]
      return p[1] == null || q[1] == null ? null : part(box(l + .02, .02, .1), 0xe8e6de, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 - .05, z: (p[2] + q[2]) / 2, ry: -Math.atan2(q[2] - p[2], q[0] - p[0]), rz: 0 })
    }).filter(Boolean) })
    g.add(mesh(merge([part(m, 0x6d6e70), ...lines]), MAT.lot, { shadow: false }))
    const G = L.gates.map(q => lotXZ(L, ...q)), kerb = (x, z, ry, l, y0) => { if (G.some((q, i) => Math.hypot(q[0] - x, q[1] - z) < (L === KGUPI && i ? 7 : 4.6))) return; const y = y0 ?? lotY(x, z) ?? yAt(x, z) + .25; P.push(part(box(l, .5, .28), 0xb9b6ad, { x, y: y - .32, z, ry })) }
    const inside = (x, z) => lotY(x, z) != null
    // (along the polygon's own open sides, right up to the roads' edges, its foot down into the ground)
    L.poly.forEach((a, i) => {
      const b = L.poly[(i + 1) % L.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .4), [x1, z1] = lotXZ(L, ...a), [x2, z2] = lotXZ(L, ...b), ry = -Math.atan2(z2 - z1, x2 - x1)
      for (let k = 0; k < n; k++) {
        const u = a[0] + (b[0] - a[0]) * (k + .5) / n, v = a[1] + (b[1] - a[1]) * (k + .5) / n, [x, z] = lotXZ(L, u, v)
        if (roadD(x, z) <= .05) continue
        const y = lotY(...lotXZ(L, u * .97, v * .97)) ?? yAt(x, z) + .25; P.push(part(box(l / n + .03, 1.9, .28), 0xb9b6ad, { x, y: y - 1.72, z, ry }))
      }
    })
    // (and along the roads)
    for (const s of Object.values(N.segs)) if (s.type === 'vag') for (let i = 1; i < s.pts.length; i++) {
      const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], l = Math.hypot(bx - ax, bz - az)
      if (Math.hypot(ax - L.at[0], az - L.at[1]) > 50 || l < .01) continue
      for (const o of [-1, 1]) { const n = Math.ceil(l / .8); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t - (bz - az) / l * o * 4.05, z = az + (bz - az) * t + (bx - ax) / l * o * 4.05; if (inside(x, z) && roadD(x, z) > .3) kerb(x, z, -Math.atan2(bz - az, bx - ax), l / n * 1.12) } }
    }
  }
  // Borgå's bus station, across Brunnsgatan from Lundi and the square: the buses' lane, a long platform with a roof over it,
  // and a low waiting hall behind; limes along the street
  if (CITY === 'b') {
    const y0 = yAt(...xz(23, 19.2)) + .2, set = (geo, col, u, v, o = {}, list = P) => { const [x, z] = xz(u, v); list.push(part(geo, col, { x, z, ...o, y: y0 + (o.y ?? 0), ry: A0 + (o.ry ?? 0) })) }, G = []
    // (the platform: v 11.4 to 27.6, its edge to the lane at u 23)
    set(box(3.9, 1.2, 16.4), 0xa39e93, 24.9, 19.4, { y: -.95 }); set(box(.25, .03, 16.4), 0xf2d04a, 23.3, 19.4, { y: .26 })
    // the waiting hall
    set(box(2, 2.7, 10), 0x9c4a38, 25.7, 19.4, { y: .25 }); set(box(.08, 1.7, 8.6), 0xffffff, 24.68, 19.4, { y: .7 }, G)
    for (let v = 15.1; v <= 23.8; v += 1.72) set(box(.12, 1.8, .12), 0x33393d, 24.66, v, { y: .65 })
    // the roof over hall and platform, on posts along the edge
    set(box(4.4, .22, 17), 0x2f5f8a, 24.7, 19.4, { y: 3.05 }); set(box(.14, .5, 17.1), 0xf4f0e4, 22.5, 19.4, { y: 2.92 })
    for (let v = 12.2; v <= 26.8; v += 3.65) set(box(.16, 2.85, .16), 0x4b5258, 23.7, v, { y: .25 })
    for (const v of [13.4, 25.4]) { set(box(.5, .1, 1.9), 0x8a5f38, 25.6, v, { y: .7 }); set(box(.3, .45, 1.5), 0x33393d, 25.6, v, { y: .25 }) }
    // the stops' signs, and the lane's paint
    for (const v of [11.9, 27]) { set(box(.12, 2.6, .12), 0x4b5258, 23.35, v, { y: .25 }); set(box(.1, .9, .9), 0x2f63a6, 23.35, v, { y: 2.5 }); set(box(.12, .35, .6), 0xf4f4f2, 23.35, v, { y: 2.78 }) }
    for (const v of [14.5, 23.5]) { set(box(.14, .03, 7.4), 0xf4f4f2, 19.7, v, { y: .06 }) }
    for (const v of [15, 19, 23]) treeUV(18.35, v, 3.6)
    g.add(mesh(merge(G), MAT.glass, { shadow: false }))
    const s = signMesh('BORGÅ BUSSTATION', 9, .95, { w: 768, h: 80, bg: '#2f63a6', fg: '#fff', font: '700 56px Rubik, sans-serif', double: true }), [sx, sz] = xz(22.6, 19.4)
    s.position.set(sx, y0 + 3.85, sz); s.rotation.y = A0 - Math.PI / 2; g.add(s)
  }
  // Näsebacken's leafy trees, among the forest's own spruces: off the roads, the small roads, the cemetery and the boulder
  if (CITY === 'b' && roadD && laneD) {
    const xs = NASE_WOODS[0].map(p => p[0]), zs = NASE_WOODS[0].map(p => p[1])
    for (let z = Math.min(...zs); z < Math.max(...zs); z += 3.5) for (let x = Math.min(...xs); x < Math.max(...xs); x += 3.5) {
      const px = x + (rnd() - .5) * 2.6, pz = z + (rnd() - .5) * 2.6, h = 4.6 + rnd() * 2.2
      if (rnd() < .22 || !inPoly(px, pz, NASE_WOODS[0]) || roadD(px, pz) < 2.6 || laneD(px, pz) < 2 || Math.hypot(px - 1694, pz - 334) < 6.5 || Math.hypot(px - 1621, pz - 362) < 11) continue
      if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => inPoly(px + u, pz + v, CEMETERY))) continue
      tree(px, pz, h, [0x4f8a3c, 0x5f9a42, 0x6fa84a, 0x457d38, 0x86b356][Math.floor(rnd() * 5)])
    }
  }
  // the big boulder on Näsebacken, where the yellow house was
  if (CITY === 'b') { const [x, z] = [1695, 334.4], y = yAt(x, z); const r = (geo, c, o) => P.push(part(geo, c, { x, y, z, ...o })); r(ball(3, 1), 0x8b8a86, { y: y + 1, sx: 1.25, sy: .85, sz: 1, ry: .5, rz: .16 }); r(ball(1.5, 1), 0x7d7c78, { x: x - 3.4, z: z + 1.6, y: y + .4, sx: 1.2, sy: .8, ry: 1.2 }); r(ball(.9, 1), 0x95938c, { x: x + 2.9, z: z + 2.2, y: y + .2, sy: .8, ry: 2 }) }
  g.add(mesh(merge(P)))
  scene.add(g)
}
