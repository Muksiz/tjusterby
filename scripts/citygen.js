// DRAFT: Borgå's districts round the centre from OpenStreetMap (scripts/osm-tiles): which of the real streets fit at the
// game's scale, joined to its roads, and houses along them after the real ones there. Writes src/world/cityplan.json.
//   bun scripts/citygen.js [south]
// south: the districts south and west of the town instead (citydraft.js SOUTHS), into src/world/southplan.json
globalThis.__stad = 'b'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { decodeTile } from '../src/map/tilefmt.js'
const SOUTH = process.argv.includes('south')
const { mainMap } = await import('./lib/mainmap.js')
const { SIGHTS } = await import('../src/world/sights.js')
const { HOME_STYLES } = await import('../src/assets/buildings/homeStyles.js')
const { uv, xz, inPoly, CEMETERY, HILL, OUTLINE, CHURCH, HALL, coreIn, onBigLot, centre, oldTown, segD, PADS, inSouth } = await import('../src/world/citydraft.js')
const M = mainMap(), { L, N, natural, water } = M
const { draftRoads } = await import('../src/world/citydraft.js')
const { editNet, lateRoads, joinEdits } = await import('../src/world/mapedit.js')
{
  const own = SOUTH ? JSON.parse(readFileSync('src/world/cityedits.json')).main.roads : []
  const e = joinEdits({ main: { roads: draftRoads } }, { main: { roads: own } }), missed = editNet(N, 'main', e)
  const late = lateRoads(N, 'main', e, { ground: natural, water, waterY: () => 0 }, missed)
  console.log('road edits missed', JSON.stringify([missed, late].flat()).slice(0, 900))
}
// the real roads, buildings and grounds from the committed map tiles, in the map's units (8 m), in a window of it
function fromTiles([X0, X1, Z0, Z1]) {
  const dir = 'scripts/osm-tiles/main', out = { roads: [], b: [], areas: {} }, sc = P => P.map(p => [p[0] / 8, p[1] / 8]), here = P => P.some(p => p[0] > X0 && p[0] < X1 && p[1] > Z0 && p[1] < Z1)
  for (const f of readdirSync(dir)) {
    const m = f.match(/^t_(-?\d+)_(-?\d+)\.json$/)
    if (!m || +m[1] * 125 > X1 || +m[1] * 125 + 125 < X0 || +m[2] * 125 > Z1 || +m[2] * 125 + 125 < Z0) continue
    const T = decodeTile(JSON.parse(readFileSync(`${dir}/${f}`)))
    for (const r of T.roads) { const P = sc(r.pts); if (here(P)) out.roads.push([r.cls, r.name, r.layer, P]) }
    for (const q of T.buildings) { const P = sc(q.pts); if (here(P)) out.b.push([q.kind, q.name, q.levels, P]) }
    for (const [k, l] of Object.entries(T.areas)) for (const rings of l) (out.areas[k] ??= []).push(rings.map(sc))
  }
  return out
}
const WIN = SOUTH ? [1080, 1720, 360, 1290] : [1400, 2150, 0, 780]
const D = SOUTH ? fromTiles(WIN) : JSON.parse(readFileSync('/tmp/city.json'))
const hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t
var len = P => P.reduce((s, p, i) => i ? s + hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0)
var sample = (P, step) => { const T = len(P), n = Math.max(1, Math.round(T / step)), out = []; let i = 1, s0 = 0; for (let k = 0; k <= n; k++) { const s = T * k / n; while (i < P.length - 1 && s0 + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) < s) { s0 += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); i++ } const l = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1, t = Math.min(1, (s - s0) / l); out.push([lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]) } return out }
const wet = (x, z, r = 0) => water(x, z) || (r && [0, 1, 2, 3, 4, 5, 6, 7].some(i => water(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r)))
const inside = SOUTH ? inSouth : (x, z) => inPoly(x, z, OUTLINE)
const hill = (x, z, m = 1.12) => ((x - HILL.x) / HILL.rx) ** 2 + ((z - HILL.z) / HILL.rz) ** 2 < m * m
// (the game's own places there: the bar in Hammars, the mast, the pitch in Tolkis, …)
const spots = !SOUTH ? [] : Object.entries(M.places.game).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'number' && inside(v[0], v[1])).map(([k, v]) => ({ x: v[0], z: v[1], r: k === 'footballMid' ? 24 : Math.max(9, (M.places.rooms?.[k] ?? 6) + 3) }))
// (and the park round Haikko gård: no houses in it)
const parks = SOUTH ? [{ x: 1478, z: 920, r: 27 }] : []
// ground the plan leaves alone
const taken = (x, z) => !inside(x, z) || onBigLot(x, z) || centre(x, z) || oldTown(x, z) || inPoly(x, z, CEMETERY) || hill(x, z) || segD(x, z) < 9 || (x > 1636 && x < 1706 && z > 300 && z < 345) || M.L.railD(x, z) < 8 || spots.some(o => hyp(o.x - x, o.z - z) < o.r)
const sights = SIGHTS.filter(s => inside(s.x, s.z) && !s.id.startsWith('biz')).map(s => ({ x: s.x, z: s.z, w: s.w + 1.5, d: s.d + 1.5, a: s.a }))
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

const W = { motorvag: 14.8, vag: 7, gata: 17.6, sten: 7.4, grus: 4.8, ramp: 3.7 }
const segs = Object.values(N.segs).map(s => ({ w: s.w ?? W[s.type] ?? 7, type: s.type, street: s.street, pts: sample(s.pts, 1.5) })).filter(s => s.pts.some(p => p[0] > WIN[0] && p[0] < WIN[1] && p[1] > WIN[2] && p[1] < WIN[3]))
const cell = new Map(), ck = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16)
for (const s of segs) for (const p of s.pts) { const k = ck(p[0], p[1]); (cell.get(k) ?? cell.set(k, []).get(k)).push([p[0], p[1], s.w / 2]) }
const RINGS = Object.values(N.nodes).filter(n => n.kind === 'ring').map(n => [n.x, n.z, n.ring.ro])
L.roadD = (x, z) => { let m = 99; for (const n of RINGS) { const d = hyp(n[0] - x, n[1] - z) - n[2]; if (d < m) m = d } for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cell.get(ck(x + i * 16, z + j * 16)) ?? []) { const d = hyp(q[0] - x, q[1] - z) - q[2]; if (d < m) m = d } return m }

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
const dirAt = (P, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
const APART = SOUTH ? 13.5 : 12.5
// the game's own roads, and the streets the draft lays by hand, as what new ones keep off
const vags = segs.filter(s => s.pts.some(p => inside(p[0], p[1]))).map(s => s.pts)
const kept = []   // [{ name, pts }]
const all = [...byName].flatMap(([name, e]) => chain(e.parts).map(P => ({ name, rank: e.rank, pts: sample(P, 1.5), len: len(P) }))).filter(s => s.len > 9)
all.sort((a, b) => (b.rank * 25 + Math.min(b.len, 130)) - (a.rank * 25 + Math.min(a.len, 130)))
// Old Borgå: the real lanes, drawn in from the wider river and out round the bigger church, as many as leave room for a
// row of small houses between them. [name order: the ones that matter first]
const old = []
if (!SOUTH) {
  const REAL = [-15.3, -48], K = 8.2
  const warp = (x, z) => {
    let [u, v] = uv(x, z)
    const f = Math.min(1, Math.max(0, (v + 86) / 22)) * Math.min(1, Math.max(0, (6 - v) / 6 + .4))
    if (u < 12) u += (12 - u) * .224 * f
    const du = u - REAL[0], dv = v - REAL[1], r = hyp(du, dv) || .1, k = hyp(r, K * Math.exp(-r / 60)) / r, e = Math.exp(-r / 14)
    u = REAL[0] + du * k + (CHURCH[0] - REAL[0]) * e; v = REAL[1] + dv * k + (CHURCH[1] - REAL[1]) * e
    if (v > -62) u = Math.max(u, -25.7)
    return [u, v]
  }
  const smoothU = P => { for (let r = 0; r < 4; r++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p); return P }
  const FIRST = ['Ågatan', 'Mellangatan', 'Kyrkogatan', 'Kyrkobrinken', 'Brobacken', 'Kyrkotorget', 'Prästgatan', 'Berggatan', 'Flensborgbrinken', 'Gymnasiegränd', 'Klockbrinken', 'Borgströmsvägen', 'Krämaregatan']
  const names = new Map()
  for (const [cls, name, , pts] of D.roads) if (name && !['secondary', 'primary', 'motorway', 'track'].includes(cls) && !['Finnbyvägen'].includes(name) && pts.some(p => { const q = uv(p[0], p[1]); return q[0] > -50 && q[0] < 50 && q[1] < 3 && q[1] > -104 })) (names.get(name) ?? names.set(name, []).get(name)).push(pts.map(p => [p[0], p[1]]))
  const L0 = [...names].flatMap(([name, parts]) => chain(parts).map(P => ({ name, pts: sample(P, .8).map(p => warp(p[0], p[1])), len: len(P) }))).filter(s => s.len > 4)
  const rank = s => { const i = FIRST.indexOf(s.name); return i < 0 ? 20 - Math.min(s.len, 90) / 10 : i }
  L0.sort((a, b) => rank(a) - rank(b))
  const keep = [], P = []
  // (laid by hand: the way up from Gamla bron, and the links to the straight streets of the newer town)
  const hand = [
    ['Brobacken', [[-25.7, -53.2], [-24.6, -57.6], [-22, -61]], 1], ['Ågatan', [[-25.6, -3], [-25.7, -14], [-25.6, -24], [-25.8, -34], [-25.7, -44], [-25.7, -53.2]], 1],
    ['Mellangatan', [[-15.6, -2.8], [-16, -11], [-16.8, -20], [-17.1, -26], [-16.8, -31.8], [-17.6, -36.2]], 1],
    ['Kyrkogatan', [[-6.4, -2.8], [-7.1, -11.2], [-8.4, -22.7], [-8, -31.4], [-7.4, -36.6]], 1],
    ['Kyrkobrinken', [[-25.7, -38], [-21.4, -36.4], [-17.6, -36.2], [-12, -36.4], [-7.4, -36.6], [-1.6, -38.4], [0.8, -42]], 1],
    ['Kyrkotorget', [[0.8, -42], [1.6, -48], [1, -54.4], [-3, -59], [-9, -60], [-17, -59.6], [-22, -60.2]], 1],
    ['Rådhusgränd', [[-25.7, -22.2], [-17, -22.5], [-8.4, -22.7], [2, -21.6], [12, -21]]],
    ['Gränd', [[-25.7, -10.6], [-16, -11], [-7.1, -11.2]]], ['Gränd', [[-16.8, -31.8], [-8, -31.4], [2.4, -30.4], [12, -30.8]]],
    ['Borgströmsvägen', [[2, -21.6], [2.4, -30.4], [2.4, -36], [-0.2, -40]]], ['Klockbrinken', [[0.8, -42], [6, -42.4], [12, -40.4]]],
    ['Klockbrinken', [[1.6, -48], [6.8, -49.2], [12, -47], [12, -40.4]]], ['Gränd', [[6.8, -49.2], [7, -56], [4.6, -61.8], [4, -66]]], ['Gränd', [[7, -56], [14, -57], [20, -59.6]]],
    ['Gymnasiegränd', [[-9, -60], [-10.4, -67.6], [-14.8, -74.6]]], ['Gymnasiegränd', [[-10.4, -67.6], [-3, -69.4], [4, -66], [9, -68.6]]], ['Adertonbackagränd', [[-3, -69.4], [-2.4, -76], [-3.4, -81.4]]]]
  for (const [name, q, main] of hand) { const pts = smoothU(sample(q, .8)); keep.push({ name, pts, main, hand: true }); pts.forEach((p, i) => P.push([...p, ...dirAt(pts, i)])) }
  const churchyard = p => Math.abs(p[0] - CHURCH[0]) < 11.6 && p[1] > CHURCH[1] - 8.6 && p[1] < CHURCH[1] + 9.8
  const houses = [[HALL[0], HALL[1], 2.9, 4.4], [-13.4, -18.6, 2.9, 4.2], [5.2, -12.6, 4.9, 6.4]]
  for (const s of L0) {
    if (s.name === 'Brobacken' || s.name === 'Ågatan') continue
    const ok = s.pts.map((p, i) => { const d = dirAt(s.pts, i), [x, z] = xz(...p); return coreIn(x, z) && p[1] < -60.5 && p[0] > -20.6 && !churchyard(p) && !houses.some(h => Math.abs(p[0] - h[0]) < h[2] && Math.abs(p[1] - h[1]) < h[3]) && L.roadD(x, z) > -.4 && !P.some(q => hyp(q[0] - p[0], q[1] - p[1]) < 6.1 && Math.abs(q[2] * d[0] + q[3] * d[1]) > .62) })
    for (let i = 0; i < ok.length; i++) if (ok[i]) { let j = i; while (j + 1 < ok.length && ok[j + 1]) j++; if ((j - i) * .8 > 4.5) { const pts = s.pts.slice(i, j + 1); keep.push({ name: s.name, pts, main: FIRST.indexOf(s.name) >= 0 && FIRST.indexOf(s.name) < 7 }); pts.forEach((p, k) => P.push([...p, ...dirAt(pts, k)])) } i = j }
  }
  // (each end on to the nearest lane)
  const grid = [[[12, -40.4], [12, -2]], [[12, -40.4], [41.4, -40.4]], [[25, -52], [41.4, -52]], [[25, -52], [25, -40]], [[41.4, -52], [41.4, -40]]].flatMap(q => sample(q, 1))
  const roads = segs.flatMap(s => s.pts.map(p => uv(p[0], p[1]))).filter(p => p[0] > -45 && p[0] < 50 && p[1] < 6 && p[1] > -110)
  const cross = (a, b) => { for (let i = 1; i < 12; i++) if (churchyard([lerp(a[0], b[0], i / 12), lerp(a[1], b[1], i / 12)])) return true; return false }
  for (const s of keep) if (!s.hand) for (const end of [0, 1]) {
    const p = end ? s.pts.at(-1) : s.pts[0]; let best = null
    for (const t of [...keep.filter(t => t !== s).map(t => t.pts), grid, roads]) for (const q of t) { const d = hyp(q[0] - p[0], q[1] - p[1]); if ((!best || d < best.d) && !cross(p, q)) best = { d, q } }
    if (best && best.d > .3 && best.d < 11) { if (end) s.pts.push(best.q); else s.pts.unshift(best.q) }
  }
  for (const s of keep) old.push([s.main ? 2.2 : 1.5, s.pts.filter((_, i) => i % 2 === 0 || i === s.pts.length - 1).map(p => xz(...p).map(v => +v.toFixed(2)))])
  console.log('old lanes', keep.map(s => s.name).join(', '))
}
const HAND = SOUTH ? [] : [...[[[12, 88], [41.4, 88]], [[41.4, 88], [41.4, 55]], [[41.4, -52], [41.4, -4]]].map(P => sample(P.map(p => xz(...p)), 1.5)), ...old.map(o => sample(o[1], 1.5))]
const VAGP = [...vags, ...HAND].flatMap(P => P.map((p, i) => [...p, ...dirAt(P, i)]))
const keptP = []
// (laid by hand first: the way in to Haikko gård)
if (SOUTH) for (const q of [[[1460.6, 917], [1466.5, 917.6], [1474.5, 918.6], [1484, 919]]]) { const pts = sample(q, 1.5); kept.push({ name: 'Gårdsvägen', rank: 1, pts }); pts.forEach((p, i) => keptP.push([...p, ...dirAt(pts, i)])) }
const clash = (x, z, d, list, r, cos) => list.some(q => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r && hyp(q[0] - x, q[1] - z) < r && Math.abs(q[2] * d[0] + q[3] * d[1]) > cos)
for (const s of all) {
  const ok = s.pts.map(([x, z], i) => { const d = dirAt(s.pts, i); return !taken(x, z) && !wet(x, z, 3) && L.roadD(x, z) > .2 && !clash(x, z, d, VAGP, 12, .7) && !clash(x, z, d, keptP, !SOUTH && (x > 1955 || x < 1545) ? 10.5 : APART, .6) && !sights.some(o => rectD(o, x, z) < 2) })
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
kept.forEach((s, k) => { for (const end of [0, 1]) { const p = end ? s.pts.at(-1) : s.pts[0], n = nearOn(p, k); if (n && n.d < 15 && way(p, n.at)) { if (n.d > .3) { if (end) s.pts.push(n.at); else s.pts.unshift(n.at) } join(k, n.road ? ROAD : n.k) } } })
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
  if (o.x < WIN[0] || taken(o.x, o.z)) return false
  if (parks.some(p => hyp(p.x - o.x, p.z - o.z) < p.r)) return false
  const C = corners(o), E = [...C, ...C.map((p, i) => [(p[0] + C[(i + 1) % 4][0]) / 2, (p[1] + C[(i + 1) % 4][1]) / 2]), [o.x, o.z]]
  if (E.some(([x, z]) => L.roadD(x, z) < 2.4 || wet(x, z, 1.2) || onBigLot(x, z) || centre(x, z) || oldTown(x, z) || L.railD(x, z) < 9 || inPoly(x, z, CEMETERY) || PADS.some(p => rectD(p, x, z) < 1))) return false
  if (streetP.some(p => Math.abs(p[0] - o.x) < 20 && Math.abs(p[1] - o.z) < 20 && rectD(o, p[0], p[1]) < HALF + street)) return false
  return !placed.some(q => hits(o, q, gap))
}
const out = []
const put = (o, style, h, wall, roof) => { const H = HOME_STYLES[style]; placed.push(o); out.push([H?.kind ?? 'block', o.x, o.z, o.w, o.d, h, o.a, wall ?? pick(H.walls), roof ?? (H ? pick(H.roofs) : -1), -1, style ?? null].map(v => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(3) : v)) }
// businesses, works and schools first, where the real ones stand, each on its own lot turned to the nearest street
const biz = [], lanes2 = []
const NAMES = ['BYGG-BENGT', 'DÄCK-NISSE', 'MÖBELHÖRNAN', 'BIL-LASSE', 'KAKEL & KLINKER', 'RÖRFIRMAN', 'LAMPLUCKAN', 'GOLV-GUNNAR', 'SKO-OUTLET', 'EL-ELSA', 'DJUR & DAGGMASK', 'VERKTYGSLADAN', 'TAPETKUNGEN', 'CYKEL-CITY', 'BÅT & BLÖTT', 'KÖKSGROTTAN', 'SÄNGJÄTTEN', 'RESERVDELAR', 'LEKSAKSLADAN', 'KONTORSBITEN', 'FÄRG & SPACKEL', 'GLAS-GÖRAN', 'BILTVÄTT', 'LOPPIS']
const COLS = [0x2f63a6, 0xb5382d, 0xd9861f, 0x2f7a5c, 0x6a4a8c, 0x23282f, 0x1f8a94, 0xc2a21c]
const roadPts = [...segs.filter(s => s.type === 'vag' || s.type === 'gata').flatMap(s => s.pts.map(p => [p[0], p[1], s.w / 2])), ...streets.flatMap(s => s.pts.map(p => [p[0], p[1], 1.5]))]
function lotAt(b, type, w, d, tries) {
  let n = null; for (const q of roadPts) { const dd = hyp(q[0] - b.x, q[1] - b.z); if (!n || dd < n.d) n = { d: dd, q } }
  if (!n || n.d > 40 || RINGS.some(r => hyp(r[0] - n.q[0], r[1] - n.q[1]) < r[2] + 11)) return false
  // (turned square to the street: along the nearest piece of it)
  let m = null; for (const q of roadPts) { const l = hyp(q[0] - n.q[0], q[1] - n.q[1]); if (l > 1 && l < 3.4 && (!m || l < m.l)) m = { l, q } }
  if (!m) return false
  const dx = m.q[0] - n.q[0], dz = m.q[1] - n.q[1], l = hyp(dx, dz); let nx = -dz / l, nz = dx / l; if ((b.x - n.q[0]) * nx + (b.z - n.q[1]) * nz < 0) { nx = -nx; nz = -nz }
  const tx = dx / l, tz = dz / l
  for (const k of [1, .88, .76]) for (const [off, al] of tries) {
    const o = { w: +(w * k).toFixed(1), d: +(Math.max(11.5, d * k)).toFixed(1) }, near = n.q[2] + 1.6 + o.d / 2, dist = Math.max(near, (b.x - n.q[0]) * nx + (b.z - n.q[1]) * nz) + off
    o.x = n.q[0] + nx * dist + tx * al; o.z = n.q[1] + nz * dist + tz * al; o.a = Math.atan2(-nx, -nz)
    if (!free(o, 1.2, .3)) continue
    placed.push(o)
    const shop = type === 'shop'
    biz.push({ x: +o.x.toFixed(2), z: +o.z.toFixed(2), a: +o.a.toFixed(3), w: o.w, d: o.d, type, ...(shop ? { sign: NAMES[biz.filter(q => q.sign).length % NAMES.length] } : {}), col: COLS[Math.floor(rnd() * COLS.length)] })
    return true
  }
  return false
}
const TRY = [[0, 0], [0, 4], [0, -4], [3, 0], [0, 8], [0, -8], [-3, 0], [6, 0], [0, 12], [0, -12]]
const isShop = (x, z) => inArea('com', x, z), isInd = (x, z) => inArea('ind', x, z)
for (const b of real.filter(b => b.m2 > 420 && (isShop(b.x, b.z) || isInd(b.x, b.z)) || (b.m2 > 700 && ['school', 'commercial', 'retail', 'industrial', 'sports_centre', 'kindergarten', 'office', 'civic'].includes(b.kind)) || (b.m2 > 2600 && !['apartments', 'terrace', 'residential'].includes(b.kind) && b.lev < 3)).sort((p, q) => q.m2 - p.m2)) {
  if (taken(b.x, b.z)) continue
  const long = Math.max(b.w, b.d), short = Math.min(b.w, b.d)
  // (Tarmola along Lovisavägen and Industrivägen: many of its halls are shops)
  const tarmola = b.x > 1860 && b.x < 1990 && b.z > 130 && b.z < 290
  const type = ['school', 'kindergarten'].includes(b.kind) ? 'skola' : isShop(b.x, b.z) || ['retail', 'commercial'].includes(b.kind) || (tarmola && rnd() < .65) ? 'shop' : isInd(b.x, b.z) || b.kind === 'industrial' ? 'ind' : 'kontor'
  lotAt(b, type, Math.min(22, Math.max(12.5, long * 1.25)), Math.min(17, Math.max(12.5, short * 1.15 + 5.5)), TRY)
}
// what the real houses round a spot are like
const ERA = SOUTH ? [
  [[1366, 1470, 430, 560], ['parhus', 'pulpet', 'egnahem', 'bungalow', 'lhouse', 'radhus']],   // Estbacka
  [[1000, 1470, 430, 770], ['lhouse', 'bungalow', 'nordic', 'solhus', 'egnahem', 'pulpet']],    // Ernestas, Ölstens
  [[1400, 1700, 640, 890], ['frontman', 'egnahem', 'mansard', 'veranda', 'gambrel', 'egnahem', 'sax']],   // Hammars
  [[1310, 1600, 770, 1115], ['nordic', 'pulpet', 'funkis', 'bungalow', 'lhouse', 'solhus', 'sax']],       // Haikko
  [[1100, 1372, 920, 1270], ['frontman', 'egnahem', 'mansard', 'torp', 'veranda', 'gambrel', 'parhus']],  // Tolkis
] : [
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
  if (inArea('ind', x, z) || inArea('com', x, z)) return null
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
// the blocks of flats that stand away from the streets, where the real ones do
for (const b of real.filter(b => (b.kind === 'apartments' || b.lev >= 3) && b.m2 > 300).sort((p, q) => q.m2 - p.m2)) {
  if (taken(b.x, b.z)) continue
  const st = b.lev >= 6 ? 'punkt' : b.w / Math.max(.1, b.d) > 1.7 || b.d / Math.max(.1, b.w) > 1.7 ? pick(['lamell', 'lamell', 'arava']) : pick(['walkup', 'arava', 'terrass']), H = HOME_STYLES[st], turn = b.d > b.w ? Math.PI / 2 : 0
  const o = TRY.slice(0, 7).map(([u, v]) => ({ x: b.x + u * .8, z: b.z + v * .5, a: b.a + turn, w: H.w, d: H.d })).find(o => free(o, 2.6, 1.2))
  if (o) put(o, st, (st === 'punkt' ? 8 + Math.min(b.lev, 10) * .45 : H.h) * (.96 + rnd() * .08))
}
for (const s of [...streets].sort((a, b) => b.rank - a.rank)) along(s.pts, HALF, 1.4)
for (const r of segs) if (r.type !== 'motorvag' && r.type !== 'ramp' && r.pts.some(p => inside(p[0], p[1]))) along(r.pts, r.w / 2, 3.2)

const big = s => s.rank >= 3 || len(s.pts) > 90 || s.pts.filter(p => isInd(p[0], p[1]) || isShop(p[0], p[1])).length > s.pts.length / 2
writeFileSync(new URL(SOUTH ? '../src/world/southplan.json' : '../src/world/cityplan.json', import.meta.url), JSON.stringify({
  lanes: streets.map(s => [big(s) ? 'gata' : 'asfalt', s.pts.filter((_, i) => i % 2 === 0 || i === s.pts.length - 1).map(p => p.map(v => +v.toFixed(2)))]).concat(lanes2),
  biz, ...(!SOUTH && { old }), houses: out }))
console.log('biz', biz.length, JSON.stringify(Object.fromEntries([...Map.groupBy(biz, b => b.type)].map(([k, v]) => [k, v.length]))))
console.log('streets', streets.length, 'of', all.length, 'left out unjoined', kept.filter(s => s.gone).length, 'houses', out.length)
console.log(JSON.stringify(Object.fromEntries([...Map.groupBy(out, o => o[10] ?? 'hall')].map(([k, v]) => [k, v.length]))))
