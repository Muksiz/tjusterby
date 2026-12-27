// DRAFT: the ways in between Borgå's lots and the roads beside them, all alike: a throat of asphalt out from the lot's front
// edge, its corners rounded into the road's edge on both sides, laid on an even slope from the lot's top to the road's, a
// kerb along it and round the lot, and the road's edge line broken across its mouth. planAprons works them out (and
// levels the ground under the lots and them), aprons draws them.
import * as THREE from 'three/webgpu'
import { part, merge, box, mesh, asphaltLot } from './kit.js'
import { standardMat } from './material.js'
import { SIGHTS } from './sights.js'
import { SITES, SNIGEL_TANK, snigelAt, ROAD_UP } from './land.js'
import { gateLots, yardGround, onYard, yardAt, yardBox, YARDS } from './industry.js'
import { ASSA, KGUPI, lotXZ, STATION, OUTLINE, inPoly, inSouth } from './citydraft.js'

const IN = .8, TOP = .2, KERB = 0xb9b6ad, ASPHALT = 0x6d6e70
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
// each lot's own gates: [across its front, half as wide as the throat]
const GATES = { depa: [[7, 3.6]] }
// the lots brought up (or down) all the way to their road, the ground between with them, however far that is
const FLAT = /^(depa|kp)/

export function planAprons(L, N, lotY, places) {
  const h0 = L.height, segs = Object.values(N.segs).filter(s => s.type !== 'motorvag' && s.type !== 'ramp').map(s => s.pts)
  const rings = Object.values(N.nodes).filter(n => n.kind === 'ring')
  // the road's height nearest (x, z)
  const roadY = (x, z) => {
    let best = 1e9, y = 0
    for (const P of segs) { if (Math.abs(P[0][0] - x) > 260 || Math.abs(P[0][1] - z) > 260) continue
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t } } }
    return y
  }
  const grus = Object.values(N.segs).filter(s => s.type === 'grus').map(s => s.pts), gravel = (x, z) => grus.some(P => P.some(p => Math.hypot(p[0] - x, p[1] - z) < 5))
  const lots = SIGHTS.filter(s => /^(biz|kp|gupikulma|gbcentrum|vbcentrum|depa)/.test(s.id)).map(s => ({ ...s, level: true }))
  if (STATION) lots.push({ ...STATION, level: true, bare: true })
  const K = places.sites.kungsporten
  // (the store row's, by the pylon: between the front row's bays and it)
  lots.push({ id: 'row', x: K[0], z: K[1], a: K[2], w: 41, d: 27.8, open: true, level: true, flat: true, k: 2.5, gates: [SITES.kungsGate] })
  // (Snigel's, off Harabackagatan: a way in at each end of its front)
  const kS = SITES.snigelK
  if (kS) { const T = SNIGEL_TANK.lot, [x, z] = snigelAt((T[0] + T[1]) / 2, (T[2] + T[3]) / 2); lots.push({ id: 'snigel', x, z, a: SITES.snigelFace, w: (T[1] - T[0]) * kS, d: (T[3] - T[2]) * kS, open: true, level: true, flat: true, k: ROAD_UP * kS / TOP, gates: SITES.snigelGates.map(x => [(x - (T[0] + T[1]) / 2) * kS, 3.4]) }) }
  lots.push(...gateLots())
  const out = []
  // where the road (or small road) begins, out from p along f: { t, lane }, or null
  const reach = (p, f, far = 17) => { for (let t = -.4; t < far; t += .2) { const x = p[0] + f[0] * t, z = p[1] + f[1] * t; if (L.roadD(x, z) <= 0) { let a = t - .2, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (L.roadD(p[0] + f[0] * m, p[1] + f[1] * m) <= 0) b = m; else a = m } return { t: b, lane: false } }; if (L.laneD(x, z) <= 0) return { t, lane: true } } return null }
  for (const s of lots) {
    const f = [Math.sin(s.a), Math.cos(s.a)], r = [Math.cos(s.a), -Math.sin(s.a)], F = [s.x + f[0] * s.d / 2, s.z + f[1] * s.d / 2]
    const at = (u, t) => [F[0] + r[0] * u + f[0] * t, F[1] + r[1] * u + f[1] * t], gates = []
    const own = s.gates ?? GATES[s.id]
    // (in the middle of the front, or as near it as the road there is a road and not a roundabout)
    const tries = own ? [own] : [0, 2, -2, 4, -4, 5.5, -5.5].filter(u => Math.abs(u) + 2.6 < s.w / 2).map(u => [[u, 2.6]])
    for (const t of tries) {
      const G = t.map(([u, half]) => { const q = reach(at(u, 0), f); if (!q) return null; const e = at(u, q.t); return rings.some(n => Math.hypot(n.x - e[0], n.z - e[1]) < n.ring.ro + 5) ? null : { u, half, ...q, y: q.lane ? h0(...e) + .12 : roadY(...e) } })
      if (G.every(Boolean)) { gates.push(...G); break }
    }
    const base = h0(s.x, s.z), y = s.level && gates.length ? base + (gates[0].y - TOP * (s.k ?? 1) - base) * (s.flat || Math.abs(gates[0].y - TOP - base) < 1.6 || FLAT.test(s.id) ? 1 : .85) : s.level ? base : null
    const lot = { s, f, r, F, at, gates, base: y, top: y == null ? h0(s.x, s.z) + .5 : y + TOP * (s.k ?? 1) }
    // (a yard's way in from a gravel road: gravel too, and no edge line to break)
    if (s.yard) for (const g of gates) g.gravel = !g.lane && gravel(...at(g.u, g.t))
    for (const g of gates) {
      g.R = Math.max(.5, Math.min(inPoly(s.x, s.z, OUTLINE) || inSouth(s.x, s.z) ? 1.4 : 3, g.t - .2)); g.n = 14
      g.cols = Array.from({ length: g.n + 1 }, (_, i) => { const k = i / g.n * 2 - 1, v = g.u + k * (g.half + g.R), q = reach(at(v, 0), f); return { k, v, t: q && Math.abs(q.t - g.t) < 5 ? q.t : g.t } })
      g.side = (k, t, T) => { const w = t > T - g.R ? g.R - Math.sqrt(Math.max(0, g.R * g.R - (t - T + g.R) ** 2)) : 0; return g.u + k * (g.half + w) }
    }
    out.push(lot)
  }
  // the big stores' gates: their asphalt runs right up to the road, so only the mouth itself
  for (const B of [ASSA, KGUPI]) for (const g of B.gates) {
    const p = lotXZ(B, ...g), e = .4, D = (x, z) => L.roadD(x, z)
    let q = p; for (let i = 0; i < 60 && D(...q) > .05; i++) { const gx = D(q[0] + e, q[1]) - D(q[0] - e, q[1]), gz = D(q[0], q[1] + e) - D(q[0], q[1] - e), l = Math.hypot(gx, gz) || 1, k = Math.min(.5, D(...q)); q = [q[0] - gx / l * k, q[1] - gz / l * k] }
    const gx = D(q[0] + 1, q[1]) - D(q[0] - 1, q[1]), gz = D(q[0], q[1] + 1) - D(q[0], q[1] - 1), l = Math.hypot(gx, gz) || 1, f = [-gx / l, -gz / l], r = [f[1], -f[0]]
    const F = [q[0] - f[0] * 1.6, q[1] - f[1] * 1.6], at = (u, t) => [F[0] + r[0] * u + f[0] * t, F[1] + r[1] * u + f[1] * t]
    const G = { u: 0, half: 3, R: 1.5, n: 14, t: 1.6, lane: false, y: roadY(...q) }
    G.cols = Array.from({ length: 15 }, (_, i) => { const k = i / 14 * 2 - 1, v = k * 4.5, h = reach(at(v, 0), f, 6); return { k, v, t: h ? h.t : 1.6 } })
    G.side = (k, t, T) => k * (3 + (t > T - 1.5 ? 1.5 - Math.sqrt(Math.max(0, 2.25 - (t - T + 1.5) ** 2)) : 0))
    out.push({ s: { id: 'big', x: F[0], z: F[1], w: 0, d: 0, open: true }, f, r, F, at, gates: [G], base: null, big: true, topAt: (x, z) => (lotY(x, z) ?? G.y) - .05 })
  }
  // the ground: level under each lot and its way in, easing back over 5 round it
  const cells = new Map(), key = (i, j) => i * 100003 + j
  for (const o of out) if (!o.big) { const R = Math.hypot(o.s.w, o.s.d) / 2 + 20; for (let i = Math.floor((o.s.x - R) / 16); i <= (o.s.x + R) / 16; i++) for (let j = Math.floor((o.s.z - R) / 16); j <= (o.s.z + R) / 16; j++) { const k = key(i, j); if (cells.has(k)) cells.get(k).push(o); else cells.set(k, [o]) } }
  const lotHeight = (x, z) => {
    let y = h0(x, z)
    const c = cells.get(key(Math.floor(x / 16), Math.floor(z / 16)))
    if (!c) return y
    for (const o of c) {
      const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1], t = dx * o.f[0] + dz * o.f[1]
      for (const g of o.gates) if (t > -.5 && t < g.t + .6 && Math.abs(u - g.u) < g.half + g.R + .4) { const w = Math.abs(g.side(1, Math.min(t, g.t), g.t) - g.u) + .5; if (Math.abs(u - g.u) < w) y = Math.min(y, o.top + (g.y - o.top) * smooth(t / g.t)) - .22 }
      if (o.base == null) continue
      // (level out to the road in front of it, for those brought up to it)
      const front = FLAT.test(o.s.id) || o.s.id === 'snigel' ? o.gates[0]?.t ?? 0 : 0, EASE = front ? 9 : 5
      const e = Math.hypot(Math.max(0, Math.abs(u) - o.s.w / 2), Math.max(0, t - front, -o.s.d - t)), k = smooth(1 - e / EASE) * (e <= 0 ? 1 : Math.min(1, Math.max(0, L.roadD(x, z)) / 2))
      if (k > 0) y += (o.base + .02 - y) * k
    }
    return y
  }
  // (and the industry's yards level with their ways in: industry.js)
  const height = yardGround(lotHeight, Object.fromEntries(out.filter(o => o.s.id?.startsWith('gate-') && o.base != null).map(o => [o.s.id.slice(5), o.top])), L.roadD)
  const yards = YARDS.map(y => { const b = yardBox(y), [x, z] = yardAt(y, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return { s: { x, z, w: b.x1 - b.x0, d: b.z1 - b.z0 } } })
  // Snigel's road widens smoothly into its lot: [[left], [right]] pairs of points across it
  const sn = Object.values(N.segs).filter(s => s.street === 'Snigels infart').map(s => s.pts.slice()).sort((a, b) => b.length - a.length)[0], mouth = []
  if (sn) {
    const D = p => Math.hypot(p[0] - 1373, p[1] - 346); if (D(sn[0]) > D(sn.at(-1))) sn.reverse()
    const S = [0]; for (let i = 1; i < sn.length; i++) S.push(S[i - 1] + Math.hypot(sn[i][0] - sn[i - 1][0], sn[i][1] - sn[i - 1][1]))
    const T = S.at(-1), on = q => { let i = 1; while (i < sn.length - 1 && S[i] < q) i++; const a = sn[i - 1], b = sn[i], t = (q - S[i - 1]) / (S[i] - S[i - 1] || 1), l = S[i] - S[i - 1] || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l] }
    for (let k = 0; k <= 40; k++) { const q = T - 16 + 12.4 * k / 40, t = Math.max(0, Math.min(5.5, q - (T - 9.6))), h = 3.52 + 5.5 - Math.sqrt(30.25 - t * t), [x, z, y, dx, dz] = on(q), w = Math.max(0, (k - 26) / 14) ** 1.5, e0 = -2 * w, e1 = 3.4 * w; mouth.push([[x - dz * h + dx * e0, y + .05, z + dx * h + dz * e0], [x + dz * h + dx * e1, y + .05, z - dx * h + dz * e1]]) }
  }
  // whether (x, z) is on a lot or its way in, or within pad of it: no tree or tall grass there
  const near = (x, z, pad = 0) => onYard(x, z, pad) || (cells.get(key(Math.floor(x / 16), Math.floor(z / 16))) ?? []).some(o => {
    const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1], t = dx * o.f[0] + dz * o.f[1]
    return (Math.abs(u) < o.s.w / 2 + pad && t < pad && t > -o.s.d - pad) || o.gates.some(g => t > -.5 && t < g.t && Math.abs(u - g.u) < g.half + g.R + pad)
  })
  return { list: out, yards, height, roadY, mouth, near }
}

export function drawAprons(scene, plan) {
  const pos = [], loose = [], P = [], D = []
  const kerb = (a, b, w = .22) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l > .02) P.push(part(box(l + .05, .5, w), KERB, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 - .39, z: (a[2] + b[2]) / 2, ry: -Math.atan2(b[2] - a[2], b[0] - a[0]) })) }
  for (const o of plan.list) {
    const topAt = o.topAt ?? (() => o.top)
    for (const g of o.gates) {
      const M = 10, row = g.cols.map(c => Array.from({ length: M + 2 }, (_, j) => {
        const t = j <= M ? c.t * j / M : c.t + (g.lane ? .5 : IN), [x, z] = o.at(j <= M ? g.side(c.k, t, c.t) : c.v, t), edge = o.at(c.v, c.t), ye = g.lane ? g.y : plan.roadY(...edge) + .05
        return [x, topAt(x, z) + (ye - topAt(x, z)) * (j > M ? 1 : smooth(j / M)) + (j === 0 ? .004 : 0), z]
      }))
      for (let i = 1; i < row.length; i++) for (let j = 1; j < M + 2; j++) { const a = row[i - 1][j - 1], b = row[i][j - 1], c = row[i][j], d = row[i - 1][j]; (g.gravel ? loose : pos).push(...a, ...d, ...c, ...a, ...c, ...b) }
      if (!o.big && !g.gravel) for (const e of [0, g.n]) for (let j = 1; j <= M; j++) kerb(row[e][j - 1], row[e][j])
      // (the road's edge line, broken across the mouth)
      if (!g.lane && !g.gravel) for (const w = g.cols.at(-1).v - g.cols[0].v - 1.5, nd = Math.max(1, Math.round(w / 1.7)), v0 = g.cols[0].v + .75, q = { i: 0 }; q.i <= nd; q.i++) { const v = v0 + w * q.i / nd, c = g.cols.reduce((a, b) => Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a), i = g.cols.indexOf(c), n = g.cols[Math.min(g.n, i + 1)], m = g.cols[Math.max(0, i - 1)], [x, z] = o.at(v, c.t + .44), A = o.at(m.v, m.t), B = o.at(n.v, n.t); D.push(part(box(.95, .03, .2), 0xf2f0e8, { x, y: plan.roadY(x, z) + .11, z, ry: -Math.atan2(B[1] - A[1], B[0] - A[0]) })) }
    }
    if (o.s.open) continue
    // (the kerb round the lot, but across its ways in)
    const { w, d } = o.s, run = (a, b, front) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); for (let i = 0; i < n; i++) { const u0 = a[0] + (b[0] - a[0]) * i / n, u1 = a[0] + (b[0] - a[0]) * (i + 1) / n, t0 = a[1] + (b[1] - a[1]) * i / n, t1 = a[1] + (b[1] - a[1]) * (i + 1) / n, p = o.at(u0, t0), q = o.at(u1, t1); if (front && o.gates.some(g => Math.abs((u0 + u1) / 2 - g.u) < g.half + .1)) continue; kerb([p[0], o.top, p[1]], [q[0], o.top, q[1]]) } }
    // (the front in pieces that end at the throats)
    // (in the order they lie: a lot may list them in any)
    const cuts = [-w / 2, ...[...o.gates].sort((a, b) => a.u - b.u).flatMap(g => [g.u - g.half, g.u + g.half]), w / 2]
    for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] > cuts[i]) run([cuts[i], 0], [cuts[i + 1], 0], false)
    run([-w / 2, 0], [-w / 2, -d]); run([w / 2, 0], [w / 2, -d]); run([-w / 2, -d], [w / 2, -d])
    if (o.s.bare) { const a = o.at(-w / 2, 0), b = o.at(w / 2, 0), c = o.at(w / 2, -d), e = o.at(-w / 2, -d), y = o.top; pos.push(a[0], y, a[1], c[0], y, c[1], e[0], y, e[1], a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]) }
  }
  for (let i = 1; i < plan.mouth.length; i++) { const [a, b] = plan.mouth[i - 1], [c, d] = plan.mouth[i], n = 6, L = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); for (let j = 0; j < n; j++) { const e = L(a, b, j / n), f = L(a, b, (j + 1) / n), g = L(c, d, j / n), h = L(c, d, (j + 1) / n); pos.push(...e, ...f, ...g, ...f, ...h, ...g) } }
  { const e = plan.mouth; for (const k of [0, 1]) for (let i = 12; i < e.length - 9; i++) kerb(e[i][k], e[i + 1][k]) }
  // (each triangle turned face up)
  for (const list of [pos, loose]) for (let i = 0; i < list.length; i += 9) { const [ax, , az, bx, , bz, cx, , cz] = list.slice(i, i + 9); if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) for (let k = 0; k < 3; k++) { const t = list[i + 3 + k]; list[i + 3 + k] = list[i + 6 + k]; list[i + 6 + k] = t } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals()
  const g = new THREE.Group(); g.name = 'aprons'
  // (over the road's paint: its edge line stops at the mouth)
  const top = asphaltLot(standardMat({ vertexColors: true, roughness: .72, metalness: .05, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }))
    g.add(mesh(merge([part(m, ASPHALT)]), top, { shadow: false }), mesh(merge(P)))
  if (loose.length) { const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(loose, 3)); l.computeVertexNormals(); g.add(mesh(merge([part(l, 0x9b968a)]), top, { shadow: false })) }
  g.add(mesh(merge(D), standardMat({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14 }), { shadow: false }))
  scene.add(g)
  return g
}
