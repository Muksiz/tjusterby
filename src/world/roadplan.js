// The road plan: the roads of a board as editable pieces. No three.js and no DOM.
//
// A plan is { roads: [{ id, kind, pts }] }: every road of the board as its control points ([x, z], in order) and its
// kind: 'e18' (motorway, 11 wide), 'road' (5 wide) or 'ramp' (a narrow one-lane road, 4 wide). basePlan(M) gives the
// roads a map definition has (M.E18 as the road 'e18', M.ROADS as roads), and applyPlan(M, plan) gives back a map
// definition with those roads in their place, for shapeRoads (roadnet.js) and buildLand (land.js) to build as before:
// applyPlan(M, basePlan(M)) builds exactly the roads of M.
//
// The edits (addRoad, extendRoad, movePoint, insertPoint, removePoint, cutRoad, removeRoad, setKind) each return a new
// plan and leave the old one as it was, so an editor can keep them for undo. checkPlan(M, plan) says whether a plan can
// be built: its roads well formed and on the board, out of the water, and the roads the map's features and vehicles are
// built on still there and still meeting where they met.
//
// setRoadPlans({ [M.id]: plan }) hands the plans the player has made to buildLand, which builds every board from its own
// plan (none: the map's own roads).
import { BOARD, sampleCurve, dLine } from './geo.js'
import { shapeRoads, levelRoads } from './roadnet.js'

// width of each kind, and the kind roadnet.js shapes it as
export const KINDS = {
  road: { w: 5, as: 'road', n: 'Väg' },
  e18: { w: 11, as: 'e18', n: 'Motorväg' },
  ramp: { w: 4, as: 'road', n: 'Ramp' },
}
// how far off the board a road's points may lie (roadnet.js clips every road to the board's edge)
export const OFF_BOARD = 40
// the shortest stretch between two points, and the shortest new road
export const MIN_STEP = 2, MIN_ROAD = 10

// The roads the vehicles' routes are built on (infra.js: the trucks, buses, dump trucks, rubbish trucks, Ville's taxi,
// the road closures and Hammars' flood), by board. They can be reshaped and extended, but not cut or removed, and they
// must go on meeting the roads they meet now.
export const ROUTE_ROADS = {
  main: ['e18', 'r0', 'r1', 'r2', 'r4', 'r6', 'r9', 'r10', 'r11', 'r12', 'r13', 'r19', 'r20', 'r21', 'r22', 'r23', 'r24'],
  lovisa: ['e18', 'r0', 'r2'],
}

export class RoadError extends Error {}
const fail = msg => { throw new RoadError(msg) }

let plans = {}
// the plans the player has made, by board id ({ main, lovisa }); a board without one has the map's own roads
export function setRoadPlans(p) { plans = p && typeof p === 'object' ? p : {} }
export const roadPlanOf = id => plans[id] ?? null

const copyPts = pts => pts.map(p => [p[0], p[1]])
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

// ---------- the plan of a map ----------
export function basePlan(M) {
  return {
    roads: [
      { id: 'e18', kind: 'e18', pts: copyPts(M.E18) },
      ...Object.entries(M.ROADS).map(([id, pts]) => ({ id, kind: 'road', pts: copyPts(pts) })),
    ],
  }
}

// The ids the map definition names (its car parks, bus stops, interchange, roundabouts, turning circles, loops and
// bridges), with ROUTE_ROADS: these roads are kept. The map's lists that only add something to a road (traffic lights,
// one road drawn as two, the E18's viaducts, roads on land) are left out: applyPlan drops what names a road that is gone.
export function keptRoads(M) {
  const ids = new Set(ROUTE_ROADS[M.id] ?? ['e18'])
  ids.add('e18')
  for (const p of M.parks ?? []) if (p.road) ids.add(p.road)
  for (const v of Object.values(M.stops ?? {})) if (Array.isArray(v) && typeof v[0] === 'string') ids.add(v[0])
  for (const X of [M.interchange ?? []].flat()) if (X) { if (X.road) ids.add(X.road); if (X.from) ids.add(X.from) }
  for (const rb of M.roundabouts ?? []) for (const a of rb.arms) ids.add(a)
  for (const t of M.turnarounds ?? []) ids.add(t.id)
  for (const o of M.roadOver ?? []) { ids.add(o.id); ids.add(o.under) }
  for (const [id] of Object.values(M.loops ?? {})) ids.add(id)
  return ids
}

// a map definition with the plan's roads in place of its own (no plan: M as it is)
export function applyPlan(M, plan) {
  if (!plan) return M
  const byId = new Map(plan.roads.map(r => [r.id, r]))
  const has = id => byId.has(id)
  const e18 = byId.get('e18')
  const ROADS = {}, EXTRA = []
  for (const r of plan.roads) {
    if (r.id === 'e18') continue
    const K = KINDS[r.kind] ?? KINDS.road
    if (r.kind === 'road') ROADS[r.id] = copyPts(r.pts)
    else EXTRA.push({ id: r.id, kind: K.as, w: K.w, pts: copyPts(r.pts) })
  }
  return {
    ...M,
    E18: e18 ? copyPts(e18.pts) : M.E18,
    ROADS, EXTRA,
    oneRoad: (M.oneRoad ?? []).filter(pair => pair.every(has)),
    overCross: (M.overCross ?? []).filter(has),
    overShort: M.overShort && Object.fromEntries(Object.entries(M.overShort).filter(([id]) => has(id))),
    onLand: (M.onLand ?? []).filter(id => ROADS[id]),
    lights: (M.lights ?? []).filter(pair => pair.every(has)),
    railUnder: (M.railUnder ?? []).filter(has),
  }
}

// ---------- edits ----------
// each returns { plan, id } (id: the road it made or changed), and throws a RoadError when it can't be done
const road = (plan, id) => plan.roads.find(r => r.id === id) ?? fail(`Det finns ingen väg ${id}.`)
const swap = (plan, id, f) => ({ roads: plan.roads.map(r => r.id === id ? f(r) : r) })
const point = p => {
  if (!Array.isArray(p) || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) fail('Punkten är inte en plats på kartan.')
  return [p[0], p[1]]
}
// a new id: n1, n2, … (never one a road has)
export function newId(plan) {
  let n = 0
  for (const r of plan.roads) { const m = /^n(\d+)$/.exec(r.id); if (m) n = Math.max(n, +m[1]) }
  return `n${n + 1}`
}

export function addRoad(plan, kind, pts) {
  if (!KINDS[kind]) fail(`Okänd vägtyp: ${kind}.`)
  const P = pts.map(point)
  if (P.length < 2) fail('En väg behöver minst två punkter.')
  const id = newId(plan)
  return { plan: { roads: [...plan.roads, { id, kind, pts: P }] }, id }
}

// end: 0 for the road's start, 1 for its end; pts: the new points, from the end outwards
export function extendRoad(plan, id, end, pts) {
  const r = road(plan, id), P = pts.map(point)
  if (!P.length) fail('Inga nya punkter.')
  return { plan: swap(plan, id, r => ({ ...r, pts: end ? [...r.pts, ...P] : [...P.reverse(), ...r.pts] })), id: r.id }
}

export function movePoint(plan, id, i, p) {
  const r = road(plan, id), q = point(p)
  if (!(i >= 0 && i < r.pts.length)) fail('Punkten finns inte på vägen.')
  return { plan: swap(plan, id, r => ({ ...r, pts: r.pts.map((o, k) => k === i ? q : o) })), id }
}

// a new point before point i (i = the number of points: after the last)
export function insertPoint(plan, id, i, p) {
  const r = road(plan, id), q = point(p)
  if (!(i >= 0 && i <= r.pts.length)) fail('Punkten finns inte på vägen.')
  return { plan: swap(plan, id, r => ({ ...r, pts: [...r.pts.slice(0, i), q, ...r.pts.slice(i)] })), id }
}

export function removePoint(plan, id, i, kept = new Set()) {
  const r = road(plan, id)
  if (!(i >= 0 && i < r.pts.length)) fail('Punkten finns inte på vägen.')
  if (r.pts.length <= 2) return removeRoad(plan, id, kept)
  return { plan: swap(plan, id, r => ({ ...r, pts: r.pts.filter((_, k) => k !== i) })), id }
}

// Takes away the stretch between points i0 and i1 (the points between them too; i0 and i1 stay as the new ends).
// The road before the stretch keeps its id, the road after it gets a new one; a piece with fewer than two points is gone.
export function cutRoad(plan, id, i0, i1, kept = new Set()) {
  const r = road(plan, id)
  if (kept.has(id)) fail('Den vägen behövs: fordonen kör på den. Du kan flytta och förlänga den, men inte riva den.')
  if (i0 > i1) [i0, i1] = [i1, i0]
  if (!(i0 >= 0 && i1 < r.pts.length && i1 > i0)) fail('Välj två olika punkter på vägen.')
  const A = r.pts.slice(0, i0 + 1), B = r.pts.slice(i1)
  const nid = newId(plan)
  const roads = plan.roads.flatMap(o => o.id !== id ? [o] : [
    ...(A.length >= 2 ? [{ ...o, pts: copyPts(A) }] : []),
    ...(B.length >= 2 ? [{ id: A.length >= 2 ? nid : o.id, kind: o.kind, pts: copyPts(B) }] : []),
  ])
  return { plan: { roads }, id: A.length >= 2 && B.length >= 2 ? nid : id }
}

export function removeRoad(plan, id, kept = new Set()) {
  road(plan, id)
  if (kept.has(id)) fail('Den vägen behövs: fordonen kör på den. Du kan flytta och förlänga den, men inte riva den.')
  return { plan: { roads: plan.roads.filter(r => r.id !== id) }, id }
}

export function setKind(plan, id, kind, kept = new Set()) {
  const r = road(plan, id)
  if (!KINDS[kind]) fail(`Okänd vägtyp: ${kind}.`)
  if (r.kind === kind) return { plan, id }
  if (kept.has(id)) fail('Den vägen behövs som den är: fordonen kör på den. Bygg en ny väg i stället.')
  return { plan: swap(plan, id, r => ({ ...r, kind })), id }
}

// ---------- checking a plan ----------
// Pairs of kept roads that meet in the map's own network (a node of the traffic graph they share, or a junction), worked
// out once per map: after an edit they must still meet, or the vehicles' routes between them break
const meetCache = new Map()
function meets(net, ids) {
  const out = new Set(), key = (a, b) => a < b ? `${a}|${b}` : `${b}|${a}`
  const add = list => { const L = [...new Set(list)].filter(id => ids.has(id)); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) out.add(key(L[i], L[j])) }
  for (const n of net.graph.nodes) add(n.m.map(m => m.id))
  for (const J of net.junctions) add([...J.thr, ...J.branches.map(b => b.arm)])
  for (const rb of net.roundabouts ?? []) add(rb.ends.map(e => e.id))
  return out
}
function network(M) {
  const net = shapeRoads(M)
  levelRoads(net, () => 0)
  return net
}
export function baseMeets(M) {
  if (!meetCache.has(M)) meetCache.set(M, meets(network(M), keptRoads(M)))
  return meetCache.get(M)
}

// The stretches of a plan's roads that are new or moved (not in the map's own roads): each [a, b]
function newSegments(M, plan) {
  const base = new Map(basePlan(M).roads.map(r => [r.id, r.pts]))
  const key = p => `${p[0]},${p[1]}`
  const out = []
  for (const r of plan.roads) {
    const B = base.get(r.id), had = new Set()
    if (B) for (let i = 1; i < B.length; i++) { had.add(key(B[i - 1]) + '>' + key(B[i])); had.add(key(B[i]) + '>' + key(B[i - 1])) }
    for (let i = 1; i < r.pts.length; i++) if (!had.has(key(r.pts[i - 1]) + '>' + key(r.pts[i]))) out.push([r.id, r.pts[i - 1], r.pts[i]])
  }
  return out
}

// Quick checks, without building the network: what an editor can ask after every click.
// opts.isLand(x, z): false where it is water (a new stretch may not go out in it)
export function quickCheck(M, plan, opts = {}) {
  const kept = keptRoads(M), ids = new Set()
  for (const r of plan.roads) {
    if (ids.has(r.id)) return `Två vägar heter ${r.id}.`
    ids.add(r.id)
    if (!KINDS[r.kind]) return `Okänd vägtyp: ${r.kind}.`
    if (r.pts.length < 2) return 'En väg behöver minst två punkter.'
    for (const p of r.pts) {
      if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return 'En punkt ligger inte på kartan.'
      if (p[0] < BOARD.x0 - OFF_BOARD || p[0] > BOARD.x1 + OFF_BOARD || p[1] < BOARD.z0 - OFF_BOARD || p[1] > BOARD.z1 + OFF_BOARD) return 'Vägen går för långt utanför kartan.'
    }
    for (let i = 1; i < r.pts.length; i++) if (dist(r.pts[i - 1], r.pts[i]) < MIN_STEP) return 'Två punkter ligger för nära varandra.'
  }
  const base = new Map(basePlan(M).roads.map(r => [r.id, r]))
  for (const id of kept) {
    if (!base.has(id)) continue
    if (!ids.has(id)) return `Vägen ${id} behövs: fordonen kör på den.`
    if (plan.roads.find(r => r.id === id).kind !== base.get(id).kind) return `Vägen ${id} behövs som den är.`
  }
  for (const r of plan.roads) if (!base.has(r.id)) {
    let len = 0
    for (let i = 1; i < r.pts.length; i++) len += dist(r.pts[i - 1], r.pts[i])
    if (len < MIN_ROAD) return 'Vägen är för kort.'
  }
  if (opts.isLand) for (const [, a, b] of newSegments(M, plan)) {
    const n = Math.max(1, Math.ceil(dist(a, b) / 2))
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n
      const on = x > BOARD.x0 && x < BOARD.x1 && z > BOARD.z0 && z < BOARD.z1
      if (on && !opts.isLand(x, z)) return 'Vägen kan inte gå ut i vattnet.'
    }
  }
  return null
}

// The whole check: quickCheck, then the network built from the plan, with every pair of kept roads that met still
// meeting. { ok, error, net }: net is the shaped and (flat) levelled network, for an editor to draw
export function checkPlan(M, plan, opts = {}) {
  const quick = quickCheck(M, plan, opts)
  if (quick) return { ok: false, error: quick }
  let net
  try { net = network(applyPlan(M, plan)) } catch (err) { return { ok: false, error: 'Vägnätet gick inte att bygga så.', detail: String(err?.message ?? err) } }
  for (const r of net.roads) {
    if (r.line.length < 2 || r.line.some(p => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return { ok: false, error: `Vägen ${r.id} gick inte att lägga.`, net }
  }
  const now = meets(net, keptRoads(M))
  for (const pair of baseMeets(M)) if (!now.has(pair)) {
    const [a, b] = pair.split('|')
    return { ok: false, error: `Vägarna ${a} och ${b} måste mötas: fordonen kör mellan dem.`, net }
  }
  return { ok: true, error: null, net }
}

// ---------- for the editor ----------
// the nearest road of a plan to (x, z), by its control polyline (sampled smooth, as roadnet.js shapes it): { id, d, i }
// (i: the control point nearest along it), or null if none is within max
export function nearestRoad(plan, x, z, max = Infinity) {
  let best = null
  for (const r of plan.roads) {
    const line = r.pts.length > 2 ? sampleCurve(r.pts, 2) : r.pts
    const d = dLine(x, z, line)
    if (d < max && (!best || d < best.d)) best = { id: r.id, d }
  }
  if (!best) return null
  const r = plan.roads.find(o => o.id === best.id)
  best.i = r.pts.reduce((bi, p, k) => dist(p, [x, z]) < dist(r.pts[bi], [x, z]) ? k : bi, 0)
  return best
}
// the road end nearest to (x, z), within max: { id, end }
export function nearestEnd(plan, x, z, max) {
  let best = null
  for (const r of plan.roads) for (const end of [0, 1]) {
    const p = end ? r.pts[r.pts.length - 1] : r.pts[0], d = dist(p, [x, z])
    if (d < max && (!best || d < best.d)) best = { id: r.id, end, d }
  }
  return best
}
// is this plan the map's own roads, unchanged?
export function samePlan(a, b) {
  if (a.roads.length !== b.roads.length) return false
  return a.roads.every((r, i) => {
    const o = b.roads[i]
    return o.id === r.id && o.kind === r.kind && o.pts.length === r.pts.length && o.pts.every((p, k) => p[0] === r.pts[k][0] && p[1] === r.pts[k][1])
  })
}
// a plan as it can be saved (JSON), and read back; a plan that isn't one reads as null
export function readPlan(v) {
  if (!v || !Array.isArray(v.roads)) return null
  const roads = v.roads.filter(r => r && typeof r.id === 'string' && KINDS[r.kind] && Array.isArray(r.pts) && r.pts.length >= 2 && r.pts.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])))
  return roads.length === v.roads.length ? { roads: roads.map(r => ({ id: r.id, kind: r.kind, pts: copyPts(r.pts) })) } : null
}
