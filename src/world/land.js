// The shape of the land: distance fields, heights, fields and sites. No three.js here.
// buildLand(M) works on a map definition: MAIN (Tjusterby, Borgå and Sköldvik, below) or LOVISA (src/data-lovisa.js).
// Both are boards of the same size (BOARD), each in its own frame.
import { WATER, FARM, RIVER_DEFS, RAIL, E18, ROADS, BORGA, REF, AIR, SOUNDS, KREPPELBY, SIGNS, LABELS, KULLO_RAMPS } from '../data.js'
import { BOARD, rng, makeNoise, clamp, lerp, smooth, sampleCurve, clipToBoard, inPoly, crossings, dLine } from './geo.js'

// ---------- sites (map units) ----------
export const DC_SPOTS = [[385, 95, .3], [350, 50, -.2], [372, 2, .5], [105, 375, .1], [120, 585, -.4], [40, 520, .2], [758, 116, -.1], [930, 250, .4], [780, 420, -.3]]
// TJ: the middle of Tjusterby (bales, tractors, press beacons)
export const TJ = [296, 204]
export const SITES = {
  station: [282, 246], depot: [212, 455],
  // Box Schakt: the excavators' yard and gravel pit in Box, by the E18 towards Helsingfors
  schakt: [-44, 470],
  // where Box Schakt's dump trucks turn round: the old Helsingfors road by Tjusterby C (a point on r0, not a pad)
  dumpSite: [331, 265],
  // Strömsbergs kraftverk in Saxby, on the east bank of Borgå å: the fish ladder (p_strom)
  strom: [512, -16], rink: [262, 182], party: [268, 214], swim: [684, 128],
  busA: [322, 182], busB: [614, 110], townhall: [600, 66], cathedral: [626, 80], manor: [288, 158],
  // Borgå station on Östbanan; its building faces the town to the north
  borgaSt: [700, 150],
  // the big SKÖLDVIK OLJERAFFINADERI sign by the Sköldvik road
  refSign: [214, 512],
  // the bar at the end of the road into Hammars, facing barFace (where the road ends), and its big screen on the shore,
  // facing the bar (sites.js; both go under with Hammars, see flood.js)
  bar: [551.5, 287.3], barFace: [557.2, 281.4], barScreen: [564, 277],
  // Kungsporten (Kuninkaanportti): the shopping area where the E18 meets Kungsvägen, west of Borgå
  kungsporten: [452, 157],
  // the Snigel petrol station between Mäntsälävägen and the E18, north of the Kungsporten roundabout, its forecourt
  // facing Mäntsälävägen (snigelFace: its angle), its road (r23) in off Mäntsälävägen
  snigel: [497, 95], snigelFace: -2.157,
  // Biltema (p_biltema), just west of Kungsporten: the dump truck drivers' coffee break
  biltema: [405, 166],
  // the Benkku statue (p_benkku) in Vårberga
  benkku: [716, 130],
  // the Laxfest in Saxby, by Borgå å below Strömsberg; and Googol's dam across the river there (p_damm)
  laxfest: [531, -6], damm: [489, -16],
  // Kreppelby station on Östbanan, south of the line (Jackarbyvägen runs close by on the north side)
  krepSt: [1025, 28],
}
const roadDefs = M => [
  { id: 'e18', pts: M.E18, w: 11, kind: 'e18' },
  ...Object.entries(M.ROADS).map(([id, pts]) => ({ id, pts, w: 5, kind: 'road' })),
]
const AR = -AIR.a * Math.PI / 180
export const runwayLocal = (x, z) => {
  const c = Math.cos(AR), s = Math.sin(AR), dx = x - AIR.x, dz = z - AIR.y
  return [dx * c - dz * s, dx * s + dz * c]
}
export const fromRunway = (u, v) => {
  const c = Math.cos(-AR), s = Math.sin(-AR)
  return [AIR.x + u * c - v * s, AIR.y + u * s + v * c]
}

// The main map. A map definition holds its geography (WATER, FARM, RIVER_DEFS, E18, ROADS, RAIL, SOUNDS, SIGNS,
// LABELS) and what the builders need to know about it:
//   oneRoad: pairs of roads that are one road in two pieces (they run straight through their junction)
//   overCross: the roads the E18 goes over on a viaduct of its own
//   pads: [x, z, radius, blend, { at, nolift }?] flattened for things built on them (at the height at `at`, default the
//     middle; nolift: no lift for rail crossings inside it; station: a station's, where the railway stays level)
//   air: the airport's runway (flattened), interchange: build the Kullo ramps
//   built: { polys, circles: [x, z, r], rects: [x0, z0, x1, z1] } where no fields or forest go
//   paved: [polygon, fill] painted on the ground; plots: the polygon dotted with garden plots; greens: [x, z, rx, ry]
//   clear: [x, z, r] kept free of trees (big signs); home: [x, z] the middle of things (tractors work near it)
//   plaque: [title, subtitle] on the frame's brass plaque; id: 'main' or 'lovisa'
//   roundabouts: { at: [x, z], ro, ri, arms } drawn over a junction (infra.js); arms: the roads that meet there,
//     the cars on them go round it one way (right-hand traffic: anticlockwise seen from above)
export const MAIN = {
  id: 'main', WATER, FARM, RIVER_DEFS, E18, ROADS, RAIL, SOUNDS, SIGNS, LABELS,
  oneRoad: [['r1', 'r10'], ['r1', 'r9'], ['r19', 'r20'], ['r21', 'r22']],
  overCross: ['r0', 'r4', 'r9'],
  // Östbanan goes into a tunnel just past Tjusterby C and comes back up before its bridge at Gammelbacka: x of where
  // it starts down its cutting, the two mouths, and where it is back on the ground; depth at the mouths
  tunnel: { x: [300, 330, 436, 466], depth: 9 },
  // its bridges over the road at Gammelbacka (r7) and at Vårberga (r3): piers at their two ends only
  railEndPiers: [[532, 201], [649, 162]],
  // the Sköldvik road crosses the E18 at Kullo on a bridge, the E18 on the ground (see the interchange)
  roadOver: [{ id: 'r2', under: 'e18', h: 5.5, r0: 11.5, r1: 21 }],
  // the roads that would cross over Östbanan (none: it goes over every road on a viaduct of its own, by Ölstens over
  // the E18, its bridge over the old Helsinki road, the old road, Svartsån and the 1541 in one)
  railUnder: [],
  // roads drawn from a map over what the simplified coast has as water: the ground under them is land
  onLand: ['r16', 'r17', 'r18'],
  // Kungsporten: Kungsvägen, Västra Mannerheimleden, Mäntsälävägen and the way in to the car park
  roundabouts: [{ at: [480, 122], ro: 9.5, ri: 4.4, arms: ['r1', 'r9', 'r6', 'r14'] }],
  pads: [
    // the Kullo interchange, flat all round so the ramps meet the Sköldvik road on level ground (before the depot's
    // pad, which wins where they overlap)
    [179, 421, 58, 30, { nolift: true }],
    [480, 122, 12, 10],
    [...SITES.bar, 8, 6], [...SITES.barScreen, 5, 4],
    ...DC_SPOTS.map(([x, z]) => [x, z, 22, 24]),
    ...['station', 'borgaSt', 'krepSt'].map(k => [...SITES[k], 16, 18, { station: true }]),
    ...['depot', 'rink', 'party', 'swim', 'schakt'].map(k => [...SITES[k], 16, 18]),
    [...SITES.strom, 9, 8],
    // Biltema's store and car park, 30 by 32, at the height of its middle, and its road (r13) level with it: the roads
    // round here are lifted for the E18's crossing over Östbanan to the south (lift), but not inside this pad
    [SITES.biltema[0], SITES.biltema[1] + 4, 21, 8, { at: SITES.biltema, nolift: true }],
    [...SITES.benkku, 7, 8], [...SITES.kungsporten, 23, 10], [...SITES.snigel, 17, 10],
    // Kreppelby's skyscrapers
    [...KREPPELBY, 24, 14],
    // the Laxfest in Saxby
    [...SITES.laxfest, 8, 8],
  ],
  air: AIR, interchange: KULLO_RAMPS,
  built: { polys: [BORGA, REF], circles: [[...KREPPELBY, 30]], rects: [[TJ[0] - 50, TJ[1] - 54, TJ[0] + 40, TJ[1] + 36]] },
  paved: [[BORGA, 'rgba(206,199,180,.92)'], [REF, 'rgba(196,200,193,.95)']], plots: BORGA,
  // Tjusterby's village green and yards
  greens: [[TJ[0] + 4, TJ[1], 46, 30]],
  clear: [[...SITES.refSign, 14]], home: TJ,
  plaque: ['TJUSTERBY TYCOON', 'Skala 1:35 000'],
}

// ---------- distance fields ----------
const G = 4, X0 = BOARD.x0 - 16, Z0 = BOARD.z0 - 16
const GX = Math.ceil((BOARD.x1 - BOARD.x0 + 32) / G) + 1, GZ = Math.ceil((BOARD.z1 - BOARD.z0 + 32) / G) + 1

function field(init) { return new Float32Array(GX * GZ).fill(init) }
function stamp(F, pts, radius, offset = 0) {
  const rc = Math.ceil(radius / G)
  for (const [x, z] of pts) {
    const ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) {
      const dz = Z0 + j * G - z
      for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
        const d = Math.hypot(X0 + i * G - x, dz) - offset, k = j * GX + i
        if (d < F[k]) F[k] = d
      }
    }
  }
}
function sampleField(F, x, z) {
  const fx = clamp((x - X0) / G, 0, GX - 1.001), fz = clamp((z - Z0) / G, 0, GZ - 1.001)
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * GX + i
  return lerp(lerp(F[k], F[k + 1], tx), lerp(F[k + GX], F[k + GX + 1], tx), tz)
}
// densify a polyline so stamps are at most `step` apart
function dense(P, step = 1.5) {
  const out = []
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n])
  }
  out.push(P[P.length - 1])
  return out
}
// scanline fill of flat even-odd rings into a grid: calls hit(k) for every cell inside
function fillRings(rings, hit) {
  for (let j = 0; j < GZ; j++) {
    const z = Z0 + j * G, xs = []
    for (const R of rings) {
      const n = R.length / 2
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const za = R[a * 2 + 1], zb = R[b * 2 + 1]
        if ((za > z) !== (zb > z)) xs.push(R[a * 2] + (z - za) / (zb - za) * (R[b * 2] - R[a * 2]))
      }
    }
    xs.sort((p, q) => p - q)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - X0) / G)), i1 = Math.min(GX - 1, Math.floor((xs[k + 1] - X0) / G))
      for (let i = i0; i <= i1; i++) hit(j * GX + i)
    }
  }
}
const ringPts = R => Array.from({ length: R.length / 2 + 1 }, (_, i) => [R[(i * 2) % R.length], R[(i * 2 + 1) % R.length]])

// Make road ends meet the roads they join. The simplified OSM lines often stop near another road's end (all such
// ends meet in one point, as at the Kungsporten roundabout), run a little past the road they meet (cut them where
// they cross it), or stop just short of it (carry them on to it). Ends at the board edge stay where they are.
// Everything is worked out on the original lines, so the order of the roads doesn't matter.
function tidyEnds(roads) {
  const inside = ([x, z]) => x > BOARD.x0 + 2 && x < BOARD.x1 - 2 && z > BOARD.z0 + 2 && z < BOARD.z1 - 2
  // each end with its line running towards it (the end is last); keep: how many points stay, to: the new end
  const ends = []
  for (const r of roads) for (const atStart of [true, false]) {
    const line = atStart ? r.line.slice().reverse() : r.line
    if (inside(line.at(-1))) ends.push({ r, atStart, line, end: line.at(-1), keep: line.length, to: null })
  }
  // ends close to each other meet halfway
  for (const e of ends) {
    if (e.to) continue
    const group = ends.filter(f => f.r !== e.r && !f.to && Math.hypot(f.end[0] - e.end[0], f.end[1] - e.end[1]) < 6)
    if (!group.length) continue
    group.push(e)
    const c = [group.reduce((s, f) => s + f.end[0], 0) / group.length, group.reduce((s, f) => s + f.end[1], 0) / group.length]
    for (const f of group) f.to = c
  }
  for (const e of ends) {
    if (e.to) continue
    // does the last 10 units cross another road? then the road ends there (at the crossing farthest from the end,
    // so the whole stub goes)
    const { line } = e
    let k = line.length - 1, len = 0
    while (k > 0 && len < 10) { len += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); k-- }
    for (const o of roads) {
      if (o === e.r) continue
      for (let j = k + 1; j < line.length; j++) {
        const [p] = crossings([line[j - 1], line[j]], o.line)
        if (p && j < e.keep) { e.keep = j; e.to = p }
      }
    }
    if (e.to) continue
    // otherwise carried on to the nearest point of a road just ahead
    let best = 6
    for (const o of roads) {
      if (o === e.r) continue
      for (const q of o.line) { const d = Math.hypot(q[0] - e.end[0], q[1] - e.end[1]); if (d > .3 && d < best) { best = d; e.to = q.slice() } }
    }
  }
  for (const r of roads) {
    const [s, t] = [true, false].map(atStart => ends.find(e => e.r === r && e.atStart === atStart && e.to))
    // keep counts points from the far end of the line, so: drop the first n - s.keep and the last n - t.keep
    const n = r.line.length, line = r.line.slice(s ? n - s.keep : 0, t ? t.keep : n)
    if (s) line.unshift(s.to)
    if (t) line.push(t.to)
    r.line = line
  }
}

export function buildLand(M = MAIN) {
  const noise = makeNoise(7), noise2 = makeNoise(23)

  // coast: signed distance, positive on land
  const coast = field(70)
  for (const R of M.WATER) stamp(coast, dense(ringPts(R)), 70)
  fillRings(M.WATER, k => { coast[k] *= -1 })
  for (const s of M.SOUNDS) stamp(coast, dense(sampleCurve(s.pts, 1.5)), s.w + 16, s.w)
  // islets: land within r of the centre, the sea round them shallow
  for (const [x, z, r] of M.ISLETS ?? []) {
    const rc = Math.ceil((r + 40) / G), ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
      const k = j * GX + i
      coast[k] = Math.max(coast[k], r - Math.hypot(X0 + i * G - x, Z0 + j * G - z))
    }
  }
  // roads that run on land where the simplified coast has water (MAIN.onLand): dry ground along them
  for (const id of M.onLand ?? []) for (const [x, z] of dense(sampleCurve(M.ROADS[id], 1.5))) {
    const r = 8, rc = Math.ceil((r + 4) / G), ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
      const k = j * GX + i
      coast[k] = Math.max(coast[k], r - Math.hypot(X0 + i * G - x, Z0 + j * G - z))
    }
  }
  // farmland: 1 inside
  const farmF = new Uint8Array(GX * GZ)
  fillRings(M.FARM, k => { farmF[k] = 1 })
  // rivers: distance to the centre line, plus how much narrower than the widest river it is
  const river = field(60)
  const riverLines = M.RIVER_DEFS.map(r => ({ ...r, line: sampleCurve(r.pts, 1.5) }))
  for (const r of riverLines) stamp(river, dense(r.line), 60, -r.narrow)

  const roads = roadDefs(M).map(r => ({ ...r, line: clipToBoard(sampleCurve(r.pts, 1.5), -4) }))
  // first the OSM line ends are tidied (tidyEnds), then trimmed, carried on and made into T junctions
  tidyEnds(roads)
  const onBoard = ([x, z]) => x > BOARD.x0 + 3 && x < BOARD.x1 - 3 && z > BOARD.z0 + 3 && z < BOARD.z1 - 3
  // a road whose end runs on top of another road (Tolkisvägen over the start of Emsalövägen) stops where it joins it
  const nearOther = (r, p, d) => roads.some(o => o !== r && o.line.some(q => Math.abs(q[0] - p[0]) < d && Math.hypot(q[0] - p[0], q[1] - p[1]) < d))
  for (const r of roads) if (r.kind !== 'e18') for (const end of [0, 1]) {
    const P = r.line
    for (let k = 0; k < 40 && P.length > 10 && nearOther(r, end ? P[P.length - 1] : P[0], 2.5) && nearOther(r, end ? P[P.length - 4] : P[3], 2.5); k++) end ? P.pop() : P.shift()
  }
  // a road that ends close to another one is carried on to meet it (to the edge of the E18, the middle of others)
  for (const r of roads) for (const end of [0, 1]) {
    if (r.kind === 'e18') continue
    const P = r.line, p = end ? P[P.length - 1] : P[0]
    if (!onBoard(p)) continue
    let best = null, bd = 14
    for (const o of roads) if (o !== r) for (const q of o.line) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = { o, q } } }
    if (!best) continue
    let t = best.q
    if (best.o.kind === 'e18') { const off = best.o.w / 2 - .4, l = Math.hypot(p[0] - t[0], p[1] - t[1]) || 1; t = [t[0] + (p[0] - t[0]) / l * off, t[1] + (p[1] - t[1]) / l * off] }
    const d = Math.hypot(t[0] - p[0], t[1] - p[1])
    if (d < .3) continue
    // a small gap: move the end itself (an extra segment that short could point backwards and fold the road)
    if (d < 2.5) { P[end ? P.length - 1 : 0] = t; continue }
    const n = Math.ceil(d / 1.5), add = []
    for (let k = 1; k <= n; k++) add.push([p[0] + (t[0] - p[0]) * k / n, p[1] + (t[1] - p[1]) * k / n])
    if (end) P.push(...add); else P.unshift(...add.reverse())
  }
  // roads that run alongside the E18 keep clear of it (the old Helsinki road by Blinkon ran on top of it), except
  // where they cross it: pushed out to a gap, then smoothed so they bend away gently
  {
    const el = roads.find(r => r.kind === 'e18').line, clearD = 11.5
    const nearE = p => { let bi = 0, bd = 1e9; for (let i = 0; i < el.length; i++) { const q = el[i]; if (Math.abs(q[0] - p[0]) > bd) continue; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bi = i } } return [el[bi], bd] }
    for (const r of roads) {
      if (r.kind === 'e18') continue
      // near a crossing a road is left where it is; the push eases in from 30 to 38 units off (a sudden one bent a notch
      // into the old Helsinki road where it runs beside the E18 towards its crossing west of Kungsporten)
      const cross = crossings(el, r.line), dC = p => Math.min(1e9, ...cross.map(c => Math.hypot(c[0] - p[0], c[1] - p[1])))
      const free = p => dC(p) >= 30, clear = p => clearD * smooth(30, 38, dC(p))
      if (!r.line.some(p => free(p) && nearE(p)[1] < clear(p))) continue
      for (let it = 0; it < 5; it++) {
        const moved = new Set()
        r.line.forEach((p, i) => {
          if (!free(p)) return
          const [q, d] = nearE(p), c = clear(p)
          if (d >= c) return
          const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1
          p[0] = q[0] + (p[0] - q[0]) / l * c; p[1] = q[1] + (p[1] - q[1]) / l * c
          moved.add(i)
        })
        if (!moved.size) break
        // smooth the stretch around what moved (after the last push too, or its edges are left as notches)
        const lo = Math.max(1, Math.min(...moved) - 12), hi = Math.min(r.line.length - 2, Math.max(...moved) + 12)
        for (let k = 0; k < 4; k++) for (let i = lo; i <= hi; i++) {
          const a = r.line[i - 1], b = r.line[i + 1]
          r.line[i] = [(a[0] + 2 * r.line[i][0] + b[0]) / 4, (a[1] + 2 * r.line[i][1] + b[1]) / 4]
        }
      }
    }
  }

  // ---------- junctions: every one a T ----------
  // pairs of roads that are one road in two pieces: Kungsvägen (part of r1) goes on as Hindhårsvägen (r10) at Tjusterby,
  // and as Västra Mannerheimleden (r9) at Kungsporten
  // One road runs straight through. Every other road is bent to arrive at a right angle and stops at the through
  // road's edge; a road that crosses becomes two such arms, one from each side (the line stays whole for the
  // traffic, and the point marked .gap tells the map not to draw the stretch across). The map breaks the through
  // road's edge line where each arm joins (infra.js). The E18 has no junctions of this kind.
  const junctions = []
  {
    const local = roads.filter(r => r.kind !== 'e18')
    const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    const nearest = (line, p, max) => { let bi = -1, bd = max; line.forEach((q, i) => { const d = dist(q, p); if (d < bd) { bd = d; bi = i } }); return bi }
    const cands = []
    for (const r of local) for (const p of [r.line[0], r.line[r.line.length - 1]]) if (onBoard(p)) cands.push(p)
    for (let i = 0; i < local.length; i++) for (let j = i + 1; j < local.length; j++) cands.push(...crossings(local[i].line, local[j].line))
    // a road's last stretch into a junction: a curve that leaves K (the last point kept of its old line) the way the
    // road was going (dir), reaches a point 4.5 out from E, and goes straight in to E, arriving along -out
    const approachTo = (K, E, out, dir) => {
      const P1 = [E[0] + out[0] * 4.5, E[1] + out[1] * 4.5], d = dist(K, P1)
      const C1 = [K[0] + dir[0] * Math.min(8, d / 3), K[1] + dir[1] * Math.min(8, d / 3)], C2 = [P1[0] + out[0] * Math.min(6, d / 3), P1[1] + out[1] * Math.min(6, d / 3)]
      const pts = [], m = Math.max(6, Math.ceil(d / 1.5))
      for (let k = 1; k <= m; k++) {
        const u = k / m, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u
        pts.push([a * K[0] + b * C1[0] + c * C2[0] + e * P1[0], a * K[1] + b * C1[1] + c * C2[1] + e * P1[1]])
      }
      pts.push([(P1[0] + E[0]) / 2, (P1[1] + E[1]) / 2], [E[0], E[1]])
      return pts
    }
    // the direction of travel at l[k] towards the junction end (step: +1 when the end is at the start)
    const dirAt = (l, k, step) => { const a = l[Math.max(0, Math.min(l.length - 1, k + step * 2))], b = l[Math.max(0, Math.min(l.length - 1, k - step * 2))]; return unit(b[0] - a[0], b[1] - a[1]) }
    // the point on the through road(s) that q is straight out from (at a right angle to the road there), the
    // nearest such; failing that, simply the nearest point. With the road's direction there.
    // (only near ref, the junction itself, so a T does not slide off along the road, onto a bridge say)
    // and never on a river bridge: a T wants dry ground under it
    const riverPts = M.RIVER_DEFS.map(r => sampleCurve(r.pts, 3))
    const onBridge = p => riverPts.some(R => Math.abs(R[0][0] - p[0]) < 4000 && dLine(p[0], p[1], R) < 12)
    const onThrough = (lines, q, ref = null) => {
      let best = null, bd = 1e9, near = null, nd = 1e9
      for (const { id, line } of lines) line.forEach((p, i) => {
        if (onBridge(p)) return
        const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)], t = unit(b[0] - a[0], b[1] - a[1])
        const d = dist(p, q), o = unit(q[0] - p[0], q[1] - p[1])
        if (d < nd) { nd = d; near = { p, t, id, d } }
        if (Math.abs(o[0] * t[0] + o[1] * t[1]) < .2 && d < bd && (!ref || dist(p, ref) < 12)) { bd = d; best = { p, t, id, d } }
      })
      return best && best.d < nd * 1.6 ? best : near ?? onThroughAny(lines, q)
    }
    const onThroughAny = (lines, q) => {
      let near = null, nd = 1e9
      for (const { id, line } of lines) line.forEach((p, i) => {
        const d = dist(p, q)
        if (d < nd) { const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)]; nd = d; near = { p, t: unit(b[0] - a[0], b[1] - a[1]), id, d } }
      })
      return near
    }
    // walk an arm back from its junction end (i = index of the end, step = +1 or -1) until it is clear of the
    // through road, and return the new last stretch, from the last point kept to the through road's edge
    const arm = (l, i, step, lines, tw, rc, ref) => {
      let k = i, n = 0
      while (k + step >= 0 && k + step < l.length && n++ < 80 && (dist(l[k], [l[i][0], l[i][1]]) < rc || onThroughAny(lines, l[k]).d < tw / 2 + 13)) k += step
      const K = l[k], T = onThrough(lines, K, ref), nn = [-T.t[1], T.t[0]]
      const side = Math.sign((K[0] - T.p[0]) * nn[0] + (K[1] - T.p[1]) * nn[1]) || 1
      const E = [T.p[0] + nn[0] * side * tw / 2, T.p[1] + nn[1] * side * tw / 2]
      return { k, path: approachTo(K, E, [nn[0] * side, nn[1] * side], dirAt(l, k, step)), branch: { x: T.p[0], z: T.p[1], t: T.t, n: nn, side, id: T.id } }
    }
    for (const p of cands) {
      if (junctions.some(J => Math.hypot(J.x - p[0], J.z - p[1]) < 10)) continue
      const arms = []
      for (const r of local) {
        const bi = nearest(r.line, p, r.w / 2 + 1.5)
        if (bi >= 0) arms.push({ r, bi, through: bi > 3 && bi < r.line.length - 4, start: bi <= 3 })
      }
      if (arms.reduce((a, b) => a + (b.through ? 2 : 1), 0) < 3) continue
      const away = a => { const l = a.r.line, q = a.start ? l[Math.min(l.length - 1, a.bi + 6)] : l[Math.max(0, a.bi - 6)]; return unit(q[0] - p[0], q[1] - p[1]) }
      let thr = arms.filter(a => a.through).sort((a, b) => b.r.w - a.r.w).slice(0, 1)
      // the junction itself goes on dry ground: off a river bridge, along the through road(s) to the nearest dry point
      let J = [p[0], p[1]]
      if (onBridge(J)) {
        const thrLines = thr.length ? thr.map(a => a.r.line) : arms.map(a => a.r.line)
        let bd = 30
        for (const l of thrLines) for (const q of l) { const d = dist(q, p); if (d < bd && riverPts.every(R => dLine(q[0], q[1], R) > 15)) { bd = d; J = [q[0], q[1]] } }
      }
      const tw = Math.max(...arms.map(a => a.r.w)), rc = tw / 2 + 7
      if (!thr.length) {
        // only road ends meet here: the two that line up best run through, straightened to meet head on
        let bd = 9
        for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) {
          // one road in two pieces always goes through (see ONE_ROAD)
          const one = M.oneRoad.some(([u, v]) => (arms[i].r.id === u && arms[j].r.id === v) || (arms[i].r.id === v && arms[j].r.id === u))
          const d = away(arms[i])[0] * away(arms[j])[0] + away(arms[i])[1] * away(arms[j])[1] - (one ? 3 : 0)
          if (d < bd) { bd = d; thr = [arms[i], arms[j]] }
        }
        const a0 = away(thr[0]), a1 = away(thr[1]), t = unit(a0[0] - a1[0], a0[1] - a1[1])
        for (const [a, s] of [[thr[0], 1], [thr[1], -1]]) {
          // the junction moved along this arm: it ends there now
          const ji = nearest(a.r.line, J, 1)
          if (ji > 0 && ji < a.r.line.length - 1) a.r.line = a.start ? a.r.line.slice(ji) : a.r.line.slice(0, ji + 1)
          const l = a.r.line
          if (a.start) { let k = 0; while (k < l.length - 2 && dist(l[k], J) < rc) k++; a.r.line = [...approachTo(l[k], J, [t[0] * s, t[1] * s], dirAt(l, k, 1)).reverse(), ...l.slice(k)] }
          else { let k = l.length - 1; while (k > 1 && dist(l[k], J) < rc) k--; a.r.line = [...l.slice(0, k + 1), ...approachTo(l[k], J, [t[0] * s, t[1] * s], dirAt(l, k, -1))] }
        }
      }
      const lines = thr.map(a => ({ id: a.r.id, line: a.r.line }))
      const jn = { x: J[0], z: J[1], tw, thr: thr.map(a => a.r.id), branches: [] }
      for (const a of arms) {
        if (thr.includes(a)) continue
        const r = a.r, l = r.line
        if (!a.through) {
          const A = arm(l, a.start ? 0 : l.length - 1, a.start ? 1 : -1, lines, tw, rc, J)
          r.line = a.start ? [...A.path.reverse(), ...l.slice(A.k)] : [...l.slice(0, A.k + 1), ...A.path]
          jn.branches.push({ ...A.branch, w: r.w, arm: r.id })
        } else {
          // a crossing road: an arm from each side, not drawn across the through road
          const A = arm(l, a.bi, -1, lines, tw, rc, J), B = arm(l, a.bi, 1, lines, tw, rc, J)
          if (A.branch.side === B.branch.side) continue
          A.path[A.path.length - 1].gap = true
          r.line = [...l.slice(0, A.k + 1), ...A.path, ...B.path.reverse(), ...l.slice(B.k)]
          jn.branches.push({ ...A.branch, w: r.w, arm: r.id }, { ...B.branch, w: r.w, arm: r.id })
        }
      }
      junctions.push(jn)
    }
  }

  const roadF = field(40)
  for (const r of roads) stamp(roadF, dense(r.line), 30, r.w / 2)
  const railLine = clipToBoard(sampleCurve(M.RAIL, 1.5), -4)
  // Östbanan's tunnel (M.tunnel: x of where it starts down, its two mouths and where it is back up): s along the line
  const railS = railLine.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - railLine[i - 1][0], p[1] - railLine[i - 1][1]) : 0), a), [])
  const tunnel = M.tunnel ? (() => {
    const at = X => railS[Math.max(0, railLine.findIndex(p => p[0] >= X))]
    const [s0, s1, s2, s3] = M.tunnel.x.map(at)
    const i0 = railS.findIndex(v => v >= s0 - 6), i3 = railS.findIndex(v => v >= s3 + 6)
    return { s0, s1, s2, s3, i0, i3, depth: M.tunnel.depth }
  })() : null
  // the nearest point on the line inside the tunnel's stretch: its s and distance (null outside it)
  const tunnelAt = (x, z) => {
    if (!tunnel) return null
    let bi = -1, bd = 1e9
    for (let i = tunnel.i0; i <= tunnel.i3; i++) { const d = (railLine[i][0] - x) ** 2 + (railLine[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i } }
    return bi < 0 ? null : { s: railS[bi], d: Math.sqrt(bd) }
  }
  // how far down the track is at s: down a cutting to the first mouth, and up another from the second
  // (easing in from the ground and still going down at the mouth, so the track doesn't level off just before it)
  const easeIn = t => 1 - Math.cos(clamp(t, 0, 1) * Math.PI / 2)
  const tunnelDrop = s => !tunnel || s <= tunnel.s0 || s >= tunnel.s3 ? 0
    : tunnel.depth * (s < tunnel.s1 ? easeIn((s - tunnel.s0) / (tunnel.s1 - tunnel.s0)) : s > tunnel.s2 ? easeIn((tunnel.s3 - s) / (tunnel.s3 - tunnel.s2)) : 1)
  const inTunnel = s => !!tunnel && s > tunnel.s1 && s < tunnel.s2
  const railF = field(40)
  // (nothing is kept off the ground over the tunnel: trees and houses may stand on it)
  stamp(railF, dense(railLine.filter((p, i) => !tunnel || railS[i] < tunnel.s1 + 4 || railS[i] > tunnel.s2 - 4)), 30)
  // other railways (Lovisa's old freight line): kept clear like Östbanan, drawn by the map that has them
  const tracks = (M.TRACKS ?? []).map(T => clipToBoard(sampleCurve(T, 1.5), -4))
  for (const T of tracks) stamp(railF, dense(T), 30)

  const sdf = (x, z) => sampleField(coast, x, z)
  const riverD = (x, z) => sampleField(river, x, z)
  const roadD = (x, z) => sampleField(roadF, x, z)
  const railD = (x, z) => sampleField(railF, x, z)
  const farm = (x, z) => {
    const i = Math.round((x - X0) / G), j = Math.round((z - Z0) / G)
    return i >= 0 && j >= 0 && i < GX && j < GZ && farmF[j * GX + i] === 1
  }

  // ---------- heights ----------
  const hills = (x, z) => {
    const n = clamp(noise.fbm(x * .0042 + 11.3, z * .0042 - 4.1, 4) * .9 + .5, 0, 1)
    return 1.2 + 16 * n ** 1.7
  }
  const raw = (x, z) => {
    const sd = sdf(x, z)
    let h = hills(x, z) * lerp(.22, 1, smooth(8, 95, riverD(x, z)))
    if (sd >= 0) h = .7 + (h - .7) * smooth(0, 80, sd)
    else h = .7 - 2.4 * smooth(0, 3, -sd) - 1.6 * smooth(3, 14, -sd) - Math.min(9, -sd * .06)
    return h
  }
  // flat pads for things that get built later
  const pads = M.pads.map(([x, z, r, blend, o = {}]) => ({ x, z, r, blend, h: raw(...(o.at || [x, z])), nolift: !!o.nolift, station: !!o.station }))
  // the airport's runway and apron (only the main map has one)
  let airH = 0, airN = 0
  if (M.air) for (let u = -AIR.len / 2; u <= AIR.len / 2; u += 10) for (let v = -80; v <= 25; v += 10) { const [x, z] = fromRunway(u, v); airH += raw(x, z); airN++ }
  airH /= airN || 1
  const airW = (x, z) => {
    if (!M.air) return 0
    const [u, v] = runwayLocal(x, z)
    const du = Math.max(0, Math.abs(u) - AIR.len / 2 - 14), dv = Math.max(0, v - 26, -86 - v)
    return 1 - smooth(0, 40, Math.hypot(du, dv))
  }
  const padW = (x, z) => {
    let w = airW(x, z)
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.blend) w = Math.max(w, 1 - smooth(p.r, p.r + p.blend, d)) }
    return w
  }
  const base = (x, z) => {
    let h = raw(x, z)
    const aw = airW(x, z)
    if (aw > 0) h = lerp(h, airH, aw)
    for (const p of pads) {
      const d = Math.hypot(x - p.x, z - p.z)
      if (d < p.r + p.blend) h = lerp(h, p.h, 1 - smooth(p.r, p.r + p.blend, d))
    }
    return h
  }
  // Where a road crosses Östbanan: the roads in M.railUnder (the E18, and the roads crossing the railway right beside
  // it) climb over the railway, which runs under them as through a tunnel (railCross); every other road stays on the
  // ground and the railway goes over it on a bridge of its own (railOver: railLift; the ground stays as it is, the
  // railway climbs on a viaduct, see infra.js)
  const roadCross = [], railOver = []
  for (const r of roads) for (const p of crossings(r.line, railLine)) roadCross.push({ p, e18: r.id === 'e18', id: r.id })
  const railCross = [], near = (A, p, d) => A.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < d)
  const under = new Set(M.railUnder ?? [])
  for (const c of roadCross) if (under.has(c.id) && !near(railCross, c.p, 6)) railCross.push(c.p)
  // (the roads over the tunnel cross it on the ground)
  const overTunnel = p => { const t = tunnelAt(...p); return !!t && t.d < 4 && t.s > tunnel.s0 && t.s < tunnel.s3 }
  for (const c of roadCross) if (!under.has(c.id) && !near(railCross, c.p, 6) && !near(railOver, c.p, 6) && !overTunnel(c.p)) railOver.push(Object.assign([...c.p], { id: c.id }))
  // only the roads crossing at railCross climb (lift); the ground is raised beside them alone (liftD)
  const liftRoads = new Set(roadCross.filter(c => under.has(c.id)).map(c => c.id))
  const liftF = field(40)
  for (const r of roads) if (liftRoads.has(r.id)) stamp(liftF, dense(r.line), 30, r.w / 2)
  const liftD = (x, z) => sampleField(liftF, x, z)
  // how high the railway's deck goes over each road it crosses: 6.2 over the road's surface (more where the road
  // is itself up on a bridge, as the E18 over the old Helsinki road by Ölstens), worked out once roadY exists
  const RAIL_LIFT = 6.2
  let overH = null
  // full height for 12 units either side of the road, down to the ground further away; level at the stations' pads
  const railLift = (x, z) => {
    overH ??= railOver.map(c => Math.max(RAIL_LIFT, roadY(c[0], c[1], c.id) - (Math.max(base(c[0], c[1]), .9) + .55) + RAIL_LIFT))
    let h = 0
    // (a higher deck tapers off over a longer way: about 1 in 6)
    railOver.forEach(([cx, cz], i) => { const d = Math.hypot(x - cx, z - cz), f = 12 + overH[i] * 5.8; if (d < f) h = Math.max(h, overH[i] * (1 - smooth(12, f, d))) })
    if (h > 0) for (const p of pads) if (p.station) h *= smooth(p.r, p.r + p.blend, Math.hypot(x - p.x, z - p.z))
    return h
  }
  const crossLift = railCross.map(([x, z]) => railLift(x, z))
  const lift = (x, z) => {
    let m = 0, k = 0
    railCross.forEach(([cx, cz], i) => { const d = Math.hypot(x - cx, z - cz), v = d < 80 ? 1 - smooth(20, 80, d) : 0; if (v > m) { m = v; k = i } })
    if (m > 0) for (const p of pads) if (p.nolift) m *= smooth(p.r, p.r + p.blend, Math.hypot(x - p.x, z - p.z))
    // high enough that the deck clears Östbanan's overhead wires and masts (higher where the railway is already
    // climbing to a bridge of its own nearby)
    return (9.4 + crossLift[k]) * m
  }
  // Where the E18 crosses another road it goes over it on a viaduct of its own, as in reality (no embankment: the
  // terrain only follows lift): the old Helsinki road (r0, right where both climb over Östbanan and Svartsån),
  // Lovisavägen (r4), Västra Mannerheimleden (r9), and the Sköldvik road (r2) at Kullo, where the trucks have
  // their ramps (see the interchange below)
  const e18Line = roads.find(r => r.id === 'e18').line
  // (and over the old railways: Lovisa's freight line runs under it)
  const overCross = [...M.overCross.flatMap(id => crossings(e18Line, roads.find(r => r.id === id).line)), ...tracks.flatMap(T => crossings(e18Line, T))]
  const over = (x, z) => {
    let m = 0
    for (const [cx, cz] of overCross) { const d = Math.hypot(x - cx, z - cz); if (d < 75) m = Math.max(m, 1 - smooth(20, 75, d)) }
    return 6.6 * m
  }
  // id: the road's id; the E18 gets its viaduct
  // roads that cross another on a bridge of their own (M.roadOver: the Sköldvik road over the E18 at Kullo); the bridge
  // is level for r0 units either side and back on the ground r1 away
  const roadOver = (M.roadOver ?? []).map(o => ({ ...o, at: crossings(roads.find(r => r.id === o.id).line, roads.find(r => r.id === o.under).line) }))
  const overRoad = (x, z, id) => {
    let h = 0
    for (const o of roadOver) if (o.id === id) for (const [cx, cz] of o.at) { const d = Math.hypot(x - cx, z - cz); if (d < o.r1) h = Math.max(h, o.h * (1 - smooth(o.r0, o.r1, d))) }
    return h
  }
  const roadY = (x, z, id) => id?.startsWith('ramp') ? rampY(x, z, id) : Math.max(base(x, z), .55) + (!id || liftRoads.has(id) ? lift(x, z) : 0) + (id === 'e18' ? over(x, z) : overRoad(x, z, id)) + .14

  // ---------- the Kullo interchange: four ramps between the Sköldvik road and the E18 ----------
  // The E18 runs on the ground and the Sköldvik road crosses it on a bridge (roadOver). The ramps follow lines traced
  // from the real one (M.interchange, KULLO_RAMPS in data.js), for right-hand traffic: ramp1 on to the E18 towards
  // Borgå and ramp2 off it from Helsingfors on the depot side, ramp4 on to it towards Helsingfors on the far side, and
  // ramp3 off it from Borgå, which runs along the E18 under the bridge and loops round to the Sköldvik road just short
  // of where ramp4 leaves it. Each runs from the road's edge (a T junction) to the E18, alongside it with its inner edge
  // on the E18's edge, and narrows away to nothing there (a merge lane: wf, its width as a share, per point)
  const ramps = [], TAPER = 26
  const e18W = roads.find(r => r.kind === 'e18')?.w ?? 11, rampEnd = e18W / 2 // where a truck leaves a ramp, from the E18's middle
  if (M.interchange) {
    const r2 = roads.find(r => r.id === 'r2'), e = roads.find(r => r.kind === 'e18'), K = M.interchange, RW = 4.6
    const nearOn = (line, p) => {
      let best = null
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1
        const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2, 0, 1), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(p[0] - q[0], p[1] - q[1])
        if (!best || d < best.d) { const l = Math.sqrt(l2); best = { q, d, t: [dx / l, dz / l], n: [-dz / l, dx / l] } }
      }
      return best
    }
    const len = P => P.reduce((s, p, i) => i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0)
    // the end at the road: where the traced line leaves r2's edge, square off it (away: points this near r2 left out)
    const atRoad = (P, away = r2.w / 2 + 3) => {
      const A = nearOn(r2.line, P[0]), side = Math.sign((P[3][0] - A.q[0]) * A.n[0] + (P[3][1] - A.q[1]) * A.n[1]) || 1
      // (it starts under the road, just off its middle, so its square end never shows a gap where it meets the road at
      // an angle or on a bend: the road is drawn over it there)
      const E = [A.q[0] + A.n[0] * side * .4, A.q[1] + A.n[1] * side * .4]
      return { A, side, E, rest: P.filter((p, i) => i > 0 && nearOn(r2.line, p).d > away) }
    }
    // the end at the E18: drawn in to run alongside it, its inner edge on the E18's edge, narrowing over the last TAPER
    // units to nothing (its middle moving in with its inner edge staying put); every 1.5 units for a smooth taper
    const toLane = P => {
      const D = []
      P.forEach((p, i) => { if (i) { const q = P[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.5)); for (let k = 1; k < n; k++) D.push([lerp(q[0], p[0], k / n), lerp(q[1], p[1], k / n)]) } D.push(p) })
      const total = len(D), out = [], wf = []
      let s = 0
      D.forEach((p, i) => {
        if (i) s += Math.hypot(p[0] - D[i - 1][0], p[1] - D[i - 1][1])
        const N = nearOn(e18Line, p), side = Math.sign((p[0] - N.q[0]) * N.n[0] + (p[1] - N.q[1]) * N.n[1]) || 1
        const f = 1 - smooth(total - TAPER, total, s), along = e.w / 2 + RW / 2 * f
        // pulled in on to the line alongside over the 12 units before the taper, and kept there
        const d = lerp(Math.max(N.d, along), along, smooth(total - TAPER - 12, total - TAPER, s))
        out.push([N.q[0] + N.n[0] * side * d, N.q[1] + N.n[1] * side * d]); wf.push(f)
      })
      return Object.assign(out, { wf })
    }
    const make = (id, E, run, A, side, on, climb) => {
      const line = [E, ...run], wf = [1, ...run.wf], s = [0]
      for (let k = 1; k < line.length; k++) s.push(s[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]))
      const B = line.at(-1)
      const r = { id, kind: 'ramp', w: RW, line, wf, s, A: A.q, B, on, climb, y0: roadY(A.q[0], A.q[1], 'r2') - .05 }
      if (!junctions.some(j => Math.hypot(j.x - A.q[0], j.z - A.q[1]) < 1 && j.branches.some(b => b.side === side)))
        junctions.push({ x: A.q[0], z: A.q[1], tw: r2.w, thr: ['r2'], branches: [{ x: A.q[0], z: A.q[1], t: A.t, n: A.n, side, id: 'r2', w: RW }] })
      ramps.push(r); roads.push(r)
      stamp(roadF, dense(line), 30, r.w / 2)
      return r
    }
    // each: road end, the traced line, the merge lane; ramp3 passes under the bridge, where its points near the
    // Sköldvik road are left out (its line runs straight on under the deck)
    for (const id of ['ramp1', 'ramp2', 'ramp4', 'ramp3']) {
      const { A, side, E, rest } = atRoad(K[id], id === 'ramp3' ? 6 : r2.w / 2 + 3)
      make(id, E, toLane(rest), A, side, id !== 'ramp2' && id !== 'ramp3', 12)
    }
  }
  // the E18's surface beside (x, z): its middle's height, or higher where it is lifted to the ground at its edge
  const e18Top = (x, z) => {
    let bq = e18Line[0], bd = 1e9
    for (let i = 1; i < e18Line.length; i++) {
      const a = e18Line[i - 1], b = e18Line[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      const q = [a[0] + dx * t, a[1] + dz * t], d = (x - q[0]) ** 2 + (z - q[1]) ** 2
      if (d < bd) { bd = d; bq = q }
    }
    return Math.max(roadY(bq[0], bq[1], 'e18'), roadY(x, z, 'e18'))
  }
  function rampY(x, z, id) {
    const ramp = ramps.find(r => r.id === id)
    let bi = 0, bd = 1e9
    ramp.line.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = k } })
    // from the Sköldvik road's height to the ground's over its first `climb` units, and level with the E18 alongside it
    const y = lerp(ramp.y0, roadY(x, z, 'e18'), smooth(0, Math.min(ramp.climb, ramp.s.at(-1)), ramp.s[bi]))
    const dl = dLine(x, z, e18Line)
    return dl > 13 ? y : lerp(y, e18Top(x, z), 1 - smooth(8, 13, dl))
  }
  const railY = (x, z) => {
    const y = Math.max(base(x, z), .9) + .55 + railLift(x, z), t = tunnelAt(x, z)
    if (!t || t.d > 4) return y
    // under the ground in the tunnel, and well under the river beds on its way (Svartsån)
    if (!inTunnel(t.s)) return y - tunnelDrop(t.s)
    const deep = Math.min(clamp((t.s - tunnel.s1) / 20, 0, 1), clamp((tunnel.s2 - t.s) / 20, 0, 1))
    return Math.min(y - tunnel.depth, lerp(y - tunnel.depth, -11, deep))
  }

  // ---------- the road surface, so the ground never pokes up through a road ----------
  // each grid cell near a road keeps the surface height of its nearest road point (roads up on viaducts and ramps
  // high above the ground are left out: nothing grows up to them). height() keeps the ground just under it.
  const topD = field(1e9), topY = field(1e9), topRamp = new Uint8Array(GX * GZ)
  for (const r of roads) {
    const rad = r.w / 2 + 6, rc = Math.ceil(rad / G)
    for (const [x, z] of dense(r.line, 1)) {
      const y = roadY(x, z, r.id)
      // the ramps and a road climbing to its bridge over another (roadOver) run on an embankment (onRamp)
      const emb = overRoad(x, z, r.id) > .05
      if (!emb && y - base(x, z) > 2.5) continue
      const ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
      for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
        const d = Math.hypot(X0 + i * G - x, Z0 + j * G - z), k = j * GX + i
        if (d < rad && d < topD[k]) { topD[k] = d; topY[k] = y; topRamp[k] = emb ? 1 : 0 }
      }
    }
  }
  // the ramps' own: the height of the nearest ramp, so each runs on an embankment of its own (in height())
  const rampD = field(1e9), rampH = field(0)
  for (const r of ramps) for (const [x, z] of dense(r.line, 1)) {
    const y = roadY(x, z, r.id), rc = Math.ceil(10 / G), ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
      const d = Math.hypot(X0 + i * G - x, Z0 + j * G - z), k = j * GX + i
      if (d < 10 && d < rampD[k]) { rampD[k] = d; rampH[k] = y }
    }
  }
  // and under every ramp's own surface, the lowest ramp there: the ground never covers a lower ramp beside a higher one
  const rampCap = field(1e9), rampCapD = field(1e9)
  for (const r of ramps) for (const [x, z] of dense(r.line, 1)) {
    const y = roadY(x, z, r.id), rc = Math.ceil(10 / G), ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
      const k = j * GX + i, d = Math.hypot(X0 + i * G - x, Z0 + j * G - z)
      if (d < 10 && (y < rampCap[k] - .5 || (Math.abs(y - rampCap[k]) <= .5 && d < rampCapD[k]))) { rampCap[k] = y; rampCapD[k] = d }
    }
  }
  // (nearest-cell lookup: blending the far-away 1e9 in would make no sense)
  const capAt = (x, z) => {
    const i = Math.round((x - X0) / G), j = Math.round((z - Z0) / G)
    return i >= 0 && j >= 0 && i < GX && j < GZ ? [rampCap[j * GX + i], rampCapD[j * GX + i]] : [1e9, 1e9]
  }
  const rampAt = (x, z) => {
    const i = Math.round((x - X0) / G), j = Math.round((z - Z0) / G)
    return i >= 0 && j >= 0 && i < GX && j < GZ && rampD[j * GX + i] < 1e8 ? [rampD[j * GX + i], rampH[j * GX + i]] : null
  }
  // (bilinear where all four cells round the point have a road near, so a steep road isn't followed in 4-unit steps)
  const roadTop = (x, z) => {
    const fx = (x - X0) / G, fz = (z - Z0) / G, i = Math.floor(fx), j = Math.floor(fz)
    if (i < 0 || j < 0 || i >= GX - 1 || j >= GZ - 1) return 1e9
    const a = topY[j * GX + i], b = topY[j * GX + i + 1], c = topY[(j + 1) * GX + i], d = topY[(j + 1) * GX + i + 1]
    if (Math.max(a, b, c, d) > 1e8) return topY[Math.round(fz) * GX + Math.round(fx)]
    const u = fx - i, v = fz - j
    return lerp(lerp(a, b, u), lerp(c, d, u), v)
  }
  // the low ends of the Kullo ramps run on a small embankment rather than a bridge
  const onRamp = (x, z) => {
    const i = Math.round((x - X0) / G), j = Math.round((z - Z0) / G)
    return i >= 0 && j >= 0 && i < GX && j < GZ && topRamp[j * GX + i] === 1
  }

  const height = (x, z) => {
    const sd = sdf(x, z), b = base(x, z), re = roadD(x, z), rl = railD(x, z)
    let h = b
    const m = smooth(1, 10, Math.min(re, rl - 6.5)) * (sd > 0 ? smooth(0, 25, sd) : .5) * (1 - padW(x, z))
    h += noise2.fbm(x * .03, z * .03, 3) * 2.6 * m
    const L = lift(x, z)
    if (L > .05) h = Math.max(h, b + L * smooth(9, -.5, liftD(x, z)) * smooth(6.5, 9.5, rl) - .25)
    const rd = riverD(x, z)
    if (rd < 11) h = lerp(Math.min(h, -1.9), h, smooth(3.5, 11, rd))
    // the Kullo ramps' embankments (not under the Sköldvik road's bridge, which spans the E18 and the ramp beside it)
    const ra = rampAt(x, z)
    if (ra && !roadOver.some(o => o.at.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 22)) || ra && dLine(x, z, e18Line) > 16) h = Math.max(h, lerp(ra[1] - .3, h, smooth(3, 8.5, ra[0])))
    // under a road and just beside it the ground stays a little below the road surface
    if (re < 7) {
      const top = roadTop(x, z)
      if (top < 1e8 && re < 4) h = Math.max(h - .9, Math.min(h, lerp(top - .3, h, smooth(1, 4, re)))) // trims bumps, never digs a pit
      // the embankment stops short of the E18 (and the ramp running under the bridge beside it): the bridge spans those
      if (top < 1e8 && onRamp(x, z)) { const dl = dLine(x, z, e18Line), atBridge = roadOver.some(o => o.at.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 24)), keep = atBridge ? smooth(13, 18, dl) : smooth(7, 9.5, dl); if (keep > 0) h = Math.max(h, lerp(top - .3, h, Math.max(smooth(1, 7, re), 1 - keep))) }
    }
    // and never over a ramp
    const [cap, cd] = capAt(x, z)
    if (cap < 1e8) h = Math.min(h, lerp(cap - .3, Math.max(h, cap - .3), smooth(3.5, 9, cd)))
    return h
  }
  const isWater = (x, z) => sdf(x, z) < 0 || riverD(x, z) < 6
  const { polys = [], circles = [], rects = [] } = M.built
  const builtUp = (x, z) => circles.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r) || polys.some(P => inPoly(x, z, P)) ||
    rects.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
  // road signs, nudged off the carriageway and the rail (trees keep clear of them: see planTrees)
  const signs = M.SIGNS.map(([text, x, z, a, kind]) => {
    for (let k = 0; k < 40 && (roadD(x, z) < 2.5 || railD(x, z) < 9); k++) { x += Math.cos(k * 2.4) * k * .6; z += Math.sin(k * 2.4) * k * .6 }
    return { text, x, z, a, kind }
  })
  // the cuttings down to the tunnel's mouths (between retaining walls, infra.js): nothing stands on or beside them
  const cutW = () => 6.7
  const inCutting = (x, z, pad = 0) => {
    const t = tunnelAt(x, z)
    return !!t && !inTunnel(t.s) && tunnelDrop(t.s) > .05 && t.d < cutW(t.s) + 3 + pad
  }
  const nearSite = (x, z, pad = 0) => {
    if (airW(x, z) > .02 || inCutting(x, z, pad)) return true
    for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < p.r + 6 + pad) return true
    return false
  }

  // ---------- fields (patchwork) on the real farmland ----------
  const r = rng(11)
  const fields = []
  const fieldOk = (x, z) => !isWater(x, z) && sdf(x, z) > 5 && riverD(x, z) > 9 && !builtUp(x, z) && roadD(x, z) > 2 && railD(x, z) > 9 && !nearSite(x, z) &&
    x > BOARD.x0 + 4 && x < BOARD.x1 - 4 && z > BOARD.z0 + 4 && z < BOARD.z1 - 4
  const overlaps = (x, z, rad) => fields.some(f => Math.hypot(f.x - x, f.z - z) < (rad + Math.hypot(f.w, f.d) / 2) * .62)
  for (let i = 0; i < 40000 && fields.length < 300; i++) {
    const x = r.range(BOARD.x0, BOARD.x1), z = r.range(BOARD.z0, BOARD.z1), w = r.range(20, 50), d = r.range(15, 32), a = r.range(-.5, .5)
    if (!farm(x, z) || overlaps(x, z, Math.hypot(w, d) / 2)) continue
    const c = Math.cos(a), s = Math.sin(a)
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
    // mostly on farmland (the real fields are smaller than these), and never on roads, water or sites
    if (!corners.every(([px, pz]) => fieldOk(px, pz)) || corners.filter(([px, pz]) => farm(px, pz)).length < 6) continue
    fields.push({ x, z, w, d, a, crop: r.pick(['hay', 'hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']), rows: r() < .7 })
  }
  const inField = (x, z, pad = 0) => fields.some(f => {
    const c = Math.cos(-f.a), s = Math.sin(-f.a), u = (x - f.x) * c - (z - f.z) * s, v = (x - f.x) * s + (z - f.z) * c
    return Math.abs(u) < f.w / 2 + pad && Math.abs(v) < f.d / 2 + pad
  })

  return {
    map: M, junctions, ramps, rampEnd, e18Line, roundabouts: M.roundabouts ?? [],
    sdf, riverD, roadD, railD, base, height, roadY, railY, lift, railCross, railOver, railLift, isWater, builtUp, nearSite, padW, airH, farm,
    fields, inField, roads, railLine, tracks, riverLines, noise, signs, tunnel, tunnelAt, tunnelDrop, inTunnel, cutW,
  }
}
