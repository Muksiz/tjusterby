// DRAFT: Borgå's districts round the centre from OpenStreetMap (scripts/osm-tiles): which of the real streets fit at the
// game's scale, joined to its roads, and houses along them after the real ones there. Writes src/world/cityplan.json.
//   bun scripts/citygen.js
globalThis.__stad = 'b'
import { readFileSync, writeFileSync } from 'node:fs'
const { mainMap } = await import('./lib/mainmap.js')
const { SIGHTS } = await import('../src/world/sights.js')
const { HOME_STYLES } = await import('../src/assets/buildings/homeStyles.js')
const { uv, xz, inPoly, CEMETERY, HILL, KOKON, OUTLINE, centre, oldTown, segD, PADS } = await import('../src/world/citydraft.js')
const M = mainMap(), { L, water } = M
const D = JSON.parse(readFileSync('/tmp/city.json'))
const hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t
const wet = (x, z, r = 0) => water(x, z) || (r && [0, 1, 2, 3, 4, 5, 6, 7].some(i => water(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r)))
const inside = (x, z) => inPoly(x, z, OUTLINE)
const hill = (x, z, m = 1.12) => ((x - HILL.x) / HILL.rx) ** 2 + ((z - HILL.z) / HILL.rz) ** 2 < m * m
// ground the plan leaves alone
const taken = (x, z) => !inside(x, z) || centre(x, z) || oldTown(x, z) || inPoly(x, z, CEMETERY) || hill(x, z) || segD(x, z) < 9 || (x > 1636 && x < 1706 && z > 300 && z < 345) || M.L.railD(x, z) < 8
const sights = SIGHTS.filter(s => inside(s.x, s.z)).map(s => ({ x: s.x, z: s.z, w: s.w + 1.5, d: s.d + 1.5, a: s.a }))
sights.push({ x: 1818, z: 400, w: 26, d: 20, a: .45 }, { x: 2024, z: 352, w: 12, d: 12, a: 0 })
const corners = o => { const c = Math.cos(o.a), s = Math.sin(o.a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o.x + u * o.w / 2 * c + v * o.d / 2 * s, o.z - u * o.w / 2 * s + v * o.d / 2 * c]) }
const rectD = (o, x, z) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dz = z - o.z, u = Math.abs(dx * c - dz * s) - o.w / 2, v = Math.abs(dx * s + dz * c) - o.d / 2; return u < 0 && v < 0 ? Math.max(u, v) : hyp(Math.max(u, 0), Math.max(v, 0)) }
const hits = (a, b, gap) => {
  if (hyp(a.x - b.x, a.z - b.z) > (hyp(a.w, a.d) + hyp(b.w, b.d)) / 2 + gap) return false
  const A = corners({ ...a, w: a.w + gap, d: a.d + gap }), B = corners({ ...b, w: b.w + gap, d: b.d + gap })
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = P[i + 1][1] - P[i][1], nz = -(P[i + 1][0] - P[i][0]), pr = Q => { const v = Q.map(p => p[0] * nx + p[1] * nz); return [Math.min(...v), Math.max(...v)] }, [a0, a1] = pr(A), [b0, b1] = pr(B)
    if (a1 < b0 || b1 < a0) return false
  }
  return true
}

// ---------- streets ----------
const RANK = { secondary: 5, tertiary: 4, unclassified: 3, residential: 2, living_street: 1 }
const byName = new Map()
for (const [cls, name, , pts] of D.roads) if (name && RANK[cls] && pts.some(p => inside(p[0], p[1]))) { if (!byName.has(name)) byName.set(name, { rank: 0, parts: [] }); const e = byName.get(name); e.rank = Math.max(e.rank, RANK[cls]); e.parts.push(pts.map(p => [p[0], p[1]])) }
const near = (a, b) => hyp(a[0] - b[0], a[1] - b[1]) < .4
const chain = parts => {
  const L = parts.map(p => p.slice()), out = []
  while (L.length) {
    let c = L.pop(), go = true
    while (go) { go = false; for (let i = 0; i < L.length; i++) { const p = L[i]; if (near(c.at(-1), p[0])) c = c.concat(p.slice(1)); else if (near(c.at(-1), p.at(-1))) c = c.concat(p.slice(0, -1).reverse()); else if (near(c[0], p.at(-1))) c = p.concat(c.slice(1)); else if (near(c[0], p[0])) c = p.slice().reverse().concat(c.slice(1)); else continue; L.splice(i, 1); go = true; break } }
    out.push(c)
  }
  return out
}
const len = P => P.reduce((s, p, i) => i ? s + hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0)
const sample = (P, step) => { const T = len(P), n = Math.max(1, Math.round(T / step)), out = []; let i = 1, s0 = 0; for (let k = 0; k <= n; k++) { const s = T * k / n; while (i < P.length - 1 && s0 + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) < s) { s0 += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); i++ } const l = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1, t = Math.min(1, (s - s0) / l); out.push([lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]) } return out }
const dirAt = (P, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
const APART = +(process.argv[2] ?? 12.5)
// the game's own roads, and the streets the draft lays by hand, as what new ones keep off
const vags = L.roads.map(r => sample(r.line.map(p => [p[0] ?? p.x, p[1] ?? p.z]), 2)).filter(P => P.some(p => inside(p[0], p[1])))
const kept = []   // [{ name, pts }]
const all = [...byName].flatMap(([name, e]) => chain(e.parts).map(P => ({ name, rank: e.rank, pts: sample(P, 1.5), len: len(P) }))).filter(s => s.len > 9)
all.sort((a, b) => (b.rank * 25 + Math.min(b.len, 130)) - (a.rank * 25 + Math.min(a.len, 130)))
const VAGP = vags.flatMap(P => P.map((p, i) => [...p, ...dirAt(P, i)]))
const keptP = []
const clash = (x, z, d, list, r, cos) => list.some(q => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r && hyp(q[0] - x, q[1] - z) < r && Math.abs(q[2] * d[0] + q[3] * d[1]) > cos)
for (const s of all) {
  const ok = s.pts.map(([x, z], i) => { const d = dirAt(s.pts, i); return !taken(x, z) && !wet(x, z, 3) && L.roadD(x, z) > .2 && !clash(x, z, d, VAGP, 12, .7) && !clash(x, z, d, keptP, x > 1955 || x < 1545 ? 10.5 : APART, .6) && !sights.some(o => rectD(o, x, z) < 2) })
  let i = 0
  while (i < ok.length) {
    if (!ok[i]) { i++; continue }
    let j = i; while (j + 1 < ok.length && ok[j + 1]) j++
    // (a street that winds back on itself: its later part left out where it runs too near its own first)
    const run = []
    for (let k = i; k <= j; k++) { const [x, z] = s.pts[k], d = dirAt(s.pts, k); if (run.slice(0, -16).some((q, qi) => hyp(q[0] - x, q[1] - z) < APART * .8 && Math.abs(q[2] * d[0] + q[3] * d[1]) > .6 && !(k === j && qi === 0))) break; run.push([x, z, ...d]) }
    if ((run.length - 1) * 1.5 >= 13) { kept.push({ name: s.name, rank: s.rank, pts: run.map(p => [p[0], p[1]]) }); keptP.push(...run) }
    i = j + 1
  }
}
// joined up: every street ends on another or on one of the game's roads, or is left out
const nearOn = (p, skip) => {
  let best = null
  const see = (q, road, k) => { const d = hyp(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { d, at: [q[0], q[1]], road, k } }
  kept.forEach((s, k) => { if (k !== skip) for (const q of s.pts) see(q, false, k) })
  for (const q of VAGP) see(q, true)
  return best
}
const way = (a, b) => { const n = Math.ceil(hyp(a[0] - b[0], a[1] - b[1]) / 1.5); for (let i = 1; i < n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); if (wet(x, z, 1.5) || inPoly(x, z, CEMETERY) || M.L.railD(x, z) < 3 && false || sights.some(o => rectD(o, x, z) < 1)) return false } return true }
const ROAD = -1, root = new Map([[ROAD, ROAD]]), find = i => { if (!root.has(i)) root.set(i, i); while (root.get(i) !== i) i = root.get(i); return i }
const join = (a, b) => { root.set(find(a), find(b)) }
// (first the ends that have another street or road close ahead)
kept.forEach((s, k) => { for (const end of [0, 1]) { const p = end ? s.pts.at(-1) : s.pts[0], n = nearOn(p, k); if (n && n.d < 15 && way(p, n.at)) { if (n.d > .3) end ? s.pts.push(n.at) : s.pts.unshift(n.at); join(k, n.road ? ROAD : n.k) } } })
kept.forEach((s, k) => { kept.forEach((t, m) => { if (m > k && s.pts.some(p => t.pts.some(q => hyp(p[0] - q[0], p[1] - q[1]) < 1.2))) join(k, m) }); if (s.pts.some(p => L.roadD(p[0], p[1]) < .5)) join(k, ROAD) })
// (then each group of streets still on its own by its shortest link, 45 at most)
for (let guard = 0; guard < 80; guard++) {
  const groups = Map.groupBy(kept.map((_, i) => i).filter(i => !kept[i].gone), find); let did = false
  for (const [r, ks] of groups) {
    if (r === find(ROAD) ) continue
    let best = null
    const S = new Set(ks)
    for (const k of ks) kept[k].pts.forEach((p, i) => { if (i % 3 && i !== kept[k].pts.length - 1) return
      const see = (q, road, m) => { const d = hyp(q[0] - p[0], q[1] - p[1]); if (d < 45 && (!best || d < best.d) && way(p, q)) best = { d, p, q: [q[0], q[1]], road, m } }
      kept.forEach((t, m) => { if (!S.has(m) && !t.gone) for (const q of t.pts) see(q, false, m) }); for (const q of VAGP) see(q, true) })
    if (best) { kept.push({ name: '', rank: 1, pts: sample([best.p, best.q], 1.5) }); join(kept.length - 1, ks[0]); join(ks[0], best.road ? ROAD : best.m); did = true; break }
    for (const k of ks) kept[k].gone = true
  }
  if (!did) break
}
const streets = kept.filter(s => !s.gone)
const smoothP = P => { for (let r = 0; r < 2; r++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p); return P }
for (const s of streets) s.pts = smoothP(s.pts)

// ---------- houses ----------
const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
const real = D.b.map(([kind, name, lev, o]) => {
  const x = o.reduce((s, p) => s + p[0], 0) / o.length, z = o.reduce((s, p) => s + p[1], 0) / o.length
  let l = 0, a = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length], d = hyp(q[0] - p[0], q[1] - p[1]); if (d > l) { l = d; a = -Math.atan2(q[1] - p[1], q[0] - p[0]) } })
  const c = Math.cos(a), s = Math.sin(a), us = o.map(p => p[0] * c - p[1] * s), vs = o.map(p => p[0] * s + p[1] * c)
  return { kind, name, lev, x, z, a, w: Math.max(...us) - Math.min(...us), d: Math.max(...vs) - Math.min(...vs), m2: area(o) * 64 }
}).filter(b => b.m2 > 65 && !['garage', 'carport', 'shed', 'roof', 'service'].includes(b.kind))
const inArea = (k, x, z) => (D.areas[k] ?? []).some(r => inPoly(x, z, Array.isArray(r[0][0]) ? r[0] : r))
const placed = [...sights]
const streetP = streets.flatMap(s => s.pts), HALF = 1.45
let seed = 12345; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)]
function free(o, gap, street = 1) {
  if (o.x < 1400 || taken(o.x, o.z)) return false
  const C = corners(o), E = [...C, ...C.map((p, i) => [(p[0] + C[(i + 1) % 4][0]) / 2, (p[1] + C[(i + 1) % 4][1]) / 2]), [o.x, o.z]]
  if (E.some(([x, z]) => L.roadD(x, z) < 2.4 || wet(x, z, 1.2) || centre(x, z) || oldTown(x, z) || L.railD(x, z) < 9 || inPoly(x, z, CEMETERY) || PADS.some(p => rectD(p, x, z) < 1))) return false
  if (streetP.some(p => Math.abs(p[0] - o.x) < 20 && Math.abs(p[1] - o.z) < 20 && rectD(o, p[0], p[1]) < HALF + street)) return false
  return !placed.some(q => hits(o, q, gap))
}
const out = []
const put = (o, style, h, wall, roof) => { const H = HOME_STYLES[style]; placed.push(o); out.push([H?.kind ?? 'block', o.x, o.z, o.w, o.d, h, o.a, wall ?? pick(H.walls), roof ?? (H ? pick(H.roofs) : -1), -1, style ?? null].map(v => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(3) : v)) }
// the big ones first, where they stand: halls, schools, shops
const HALLS = [0xcfc8b8, 0xb9c0c4, 0xd8d0be, 0xa4503a, 0x9fb0b8, 0xe4ded0]
for (const b of real.filter(b => (b.m2 > 1100 && (inArea('ind', b.x, b.z) || inArea('com', b.x, b.z))) || (b.m2 > 900 && ['school', 'commercial', 'retail', 'industrial', 'sports_centre', 'kindergarten', 'office', 'civic'].includes(b.kind)) || (b.m2 > 2600 && !['apartments', 'terrace', 'residential'].includes(b.kind) && b.lev < 3)).sort((p, q) => q.m2 - p.m2)) {
  const w = Math.min(24, Math.max(13, b.w * 1.15)), d = Math.min(14, Math.max(8, b.d * 1.15))
  for (const k of [1, .85, .72]) {
    const spot = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [7, 0], [-7, 0], [0, 7], [0, -7]].map(([u, v]) => ({ x: b.x + u, z: b.z + v, a: b.a, w: w * k, d: d * k })).find(o => free(o, 2, 1.4))
    if (spot) { const ind = inArea('ind', b.x, b.z) || b.kind === 'industrial'; put(spot, undefined, ind ? 5 + rnd() : 5.4 + rnd() * .8, pick(HALLS)); break }
  }
}
// what the real houses round a spot are like
const ERA = [
  [[1955, 1000, 250, 1000], ['egnahem', 'sax', 'atrium', 'egnahem', 'bungalow', 'frontman', 'lhouse']],      // Vårberga
  [[1000, 1545, 0, 375], ['pulpet', 'nordic', 'funkis', 'lhouse', 'solhus', 'bungalow', 'parhus']],            // Hornhattula
  [[1545, 1650, 200, 375], ['egnahem', 'frontman', 'bungalow', 'mansard', 'lhouse']],                          // Johannisberg
  [[1000, 1640, 375, 1000], ['frontman', 'egnahem', 'mansard', 'veranda', 'gambrel', 'egnahem']],              // Peippola, Alkrog
  [[1640, 1850, 0, 260], ['egnahem', 'frontman', 'bungalow', 'gambrel', 'pulpet', 'sax']],                     // Järnböle, Huktis
  [[1840, 1955, 200, 700], ['frontman', 'jugend', 'egnahem', 'mansard', 'spetsvilla', 'egnahem']],             // Jonasbacken, Aunela
]
const eraOf = (x, z) => { for (const [[x0, w, z0, h], list] of ERA) if (x >= x0 && x < (w === 1000 ? 9e9 : w) && z >= z0 && z < (h === 1000 ? 9e9 : h)) return list; return ['egnahem', 'frontman', 'bungalow'] }
function kindAt(x, z) {
  const n = real.filter(b => Math.abs(b.x - x) < 10 && Math.abs(b.z - z) < 10 && hyp(b.x - x, b.z - z) < 7.5)
  if (!n.length) return null
  n.sort((p, q) => q.m2 - p.m2)
  const b = n[Math.min(n.length - 1, n.length > 3 ? 1 : 0)], asp = b.w / Math.max(.1, b.d), lev = Math.max(...n.map(q => q.lev))
  if (inArea('ind', x, z)) return { hall: true }
  if (lev >= 6 && rnd() < .45) return { st: 'punkt', h: 8 + Math.min(lev, 10) * .45 }
  if (b.kind === 'apartments' || lev >= 3 || b.m2 > 480) return { st: lev >= 4 ? pick(['lamell', 'arava', 'terrass']) : pick(['walkup', 'lamell', 'arava', 'lamell']), h: null }
  if (asp > 2.3 && b.m2 > 230) return { st: pick(['radhus', 'kedja', 'parhus']), h: null }
  return { st: pick(eraOf(x, z)), h: null }
}
function along(P, half, set) {
  const T = len(P)
  for (const side of [1, -1]) for (let t = 2.5; t < T - 2;) {
    const Q = sampleAt(P, t), nx = -Q.dz * side, nz = Q.dx * side
    const k = kindAt(Q.x + nx * 5, Q.z + nz * 5)
    if (!k) { t += 2; continue }
    const H = k.hall ? { w: 15, d: 9, h: 5 } : HOME_STYLES[k.st], j = .94 + rnd() * .12, w = H.w * j, d = H.d * j
    // (its front to the street)
    const mid = sampleAt(P, Math.min(T, t + w / 2)), mx = -mid.dz * side, mz = mid.dx * side, off = half + set + d / 2 + rnd() * .5
    const o = { x: mid.x + mx * off, z: mid.z + mz * off, a: Math.atan2(-mx, -mz), w, d }
    if (t + w > T + 3 || !free(o, H.kind === 'block' ? 1.8 : 1.1, set > 2 ? .4 : .7)) { t += 1.2; continue }
    if (k.hall) put(o, undefined, 4.6 + rnd(), pick(HALLS)); else put(o, k.st, (k.h ?? H.h) * (.96 + rnd() * .08))
    t += w + (k.hall ? 4 : H.kind === 'block' ? 2.6 : 1.5 + rnd())
  }
}
function sampleAt(P, s) { let i = 1; while (i < P.length - 1 && s > hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])) { s -= hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); i++ } const a = P[i - 1], b = P[i], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, s / l); return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l } }
for (const s of [...streets].sort((a, b) => b.rank - a.rank)) along(s.pts, HALF, 1.4)
for (const r of L.roads) { const P = sample(r.line.map(p => [p[0] ?? p.x, p[1] ?? p.z]), 2); if (/E18|motorväg/i.test(r.name ?? '') || !P.some(p => inside(p[0], p[1]))) continue; if (r.id === 'e18') continue; along(P, (r.w ?? 7) / 2, 3.2) }

const big = s => s.rank >= 3 || len(s.pts) > 90
writeFileSync(new URL('../src/world/cityplan.json', import.meta.url), JSON.stringify({
  lanes: streets.map(s => [big(s) ? 'gata' : 'asfalt', s.pts.filter((_, i) => i % 2 === 0 || i === s.pts.length - 1).map(p => p.map(v => +v.toFixed(2)))]),
  houses: out }))
console.log('streets', streets.length, 'of', all.length, 'left out unjoined', kept.filter(s => s.gone).length, 'houses', out.length)
console.log(JSON.stringify(Object.fromEntries([...Map.groupBy(out, o => o[10] ?? 'hall')].map(([k, v]) => [k, v.length]))))
