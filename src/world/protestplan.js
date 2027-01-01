// Where a village's people block a road (src/tycoon/villages.js says when; protest.js draws them): a straight stretch of street
// near the village, off the motorway and clear of junctions, and where the trucks pass if they have another way round. No
// three.js and no DOM (tests/protests.test.js). A generator (slices.js): each street tried is a piece.

import { finish } from './slices.js'

// how far from the village's name it is looked for (units), how far apart the places tried are, how far from a junction they
// must be, and how much shorter each truck route that passes makes the walk there
export const REACH = 400, STEP = 12, FROM_JUNCTION = 32, PER_ROUTE = 25
// (the way round is looked for from this far before the block to this far past it)
const ASIDE = 15

const at = (r, s) => {
  const S = r.s, l = r.line
  let i = 0
  while (i < S.length - 2 && S[i + 1] < s) i++
  const d = S[i + 1] - S[i] || 1, u = Math.max(0, Math.min(1, (s - S[i]) / d)), dx = (l[i + 1][0] - l[i][0]) / d, dz = (l[i + 1][1] - l[i][1]) / d
  return { x: l[i][0] + (l[i + 1][0] - l[i][0]) * u, z: l[i][1] + (l[i + 1][1] - l[i][1]) * u, tx: dx, tz: dz }
}

// how many of the routes ([Path] with ids, the street each point is on) pass the point (x, z) of street id
export function passing(routes) {
  const by = new Map()
  routes.forEach((P, k) => { for (let i = 0; i < P.n; i += 2) { const id = P.ids[i]; if (!by.has(id)) by.set(id, []); by.get(id).push([P.x[i], P.z[i], k]) } })
  return (id, x, z) => { const on = new Set(); for (const [px, pz, k] of by.get(id) ?? []) if (Math.abs(px - x) + Math.abs(pz - z) < 8) on.add(k); return on.size }
}
// whether a route passes a road block
export const passes = (P, b) => { for (let i = 0; i < P.n; i++) if (P.ids[i] === b.id && Math.abs(P.x[i] - b.x) + Math.abs(P.z[i] - b.z) < 6) return true; return false }

// v: the village ({ x, z }). roads: the streets (roadgraph.js graph.roads). through: passing(routes). way(a, b, bars): the trucks' way
// with the road blocks up (ways.js planner), null without one. ok(x, z, side): a place for people beside the road. Returns
// { id, s, x, z, tx, tz, nx, nz, half, trucks } (t: along the street, n: across it; half: from its middle to its edge), or null
export function* spotSteps(v, { roads, through, way, ok = () => true }) {
  const tries = []
  for (const r of Object.values(roads)) {
    if (r.kind !== 'road' || r.way || r.len < 2 * FROM_JUNCTION || r.ghost) continue
    if (!r.line.some(p => Math.hypot(p[0] - v.x, p[1] - v.z) < REACH + 60)) continue
    yield
    for (let s = FROM_JUNCTION; s <= r.len - FROM_JUNCTION; s += STEP) {
      const q = at(r, s), d = Math.hypot(q.x - v.x, q.z - v.z)
      if (d > REACH || r.stops.some(t => Math.abs(t.s - s) < FROM_JUNCTION)) continue
      if (r.isles?.some(i => Math.hypot(i.x - q.x, i.z - q.z) < 20)) continue
      const a = at(r, s - 8), b = at(r, s + 8)
      if (a.tx * b.tx + a.tz * b.tz < .96) continue
      const half = 2 * r.lane
      if (![1, -1].every(k => ok(q.x - q.tz * k * (half + 2), q.z + q.tx * k * (half + 2), q, r))) continue
      const n = through(r.id, q.x, q.z)
      tries.push({ id: r.id, s, x: q.x, z: q.z, tx: q.tx, tz: q.tz, nx: -q.tz, nz: q.tx, half, trucks: n, score: d - PER_ROUTE * Math.min(n, 6) })
    }
  }
  tries.sort((a, b) => a.score - b.score)
  const seen = []
  for (const q of tries) {
    if (!q.trucks) return q
    // (one on the same stretch between two junctions fails as the first did)
    const r = roads[q.id]
    if (seen.some(o => o.id === q.id && !r.stops.some(t => (t.s - o.s) * (t.s - q.s) < 0))) continue
    yield
    const a = { id: q.id, s: q.s - ASIDE }, b = { id: q.id, s: q.s + ASIDE }, bars = [q]
    if (way(a, b, bars) && way(b, a, bars)) return q
    seen.push(q)
  }
  return null
}

// The trucks' and buses' routes with the road blocks up: the ones as they were (was), but those that pass one as made anew
// (now: made with the blocks in the planner). Index by index, and only to the same place: a list with a way missing shifts
const LISTS = [['lastbil', 'lastbilHem'], ['naste', 'nasteHem'], ['buss', 'bussHem']]
export function detours(was, now, blocks) {
  const out = {}, hit = P => blocks.some(b => passes(P, b)), same = (P, Q) => Q && P.dest === Q.dest && P.line === Q.line && !blocks.some(b => passes(Q, b))
    && Math.hypot(P.x[0] - Q.x[0], P.z[0] - Q.z[0]) < 2 && Math.hypot(P.x[P.n - 1] - Q.x[Q.n - 1], P.z[P.n - 1] - Q.z[Q.n - 1]) < 2
  for (const k of LISTS.flat()) if (was[k]) out[k] = was[k].map((P, i) => hit(P) && same(P, now?.[k]?.[i]) ? now[k][i] : P)
  if (was.dumpers) out.dumpers = Object.fromEntries(Object.entries(was.dumpers).map(([k, P]) => {
    const Q = now?.dumpers?.[k]
    return [k, (hit(P) || (P.hem && hit(P.hem))) && same(P, Q) && !(Q.hem && hit(Q.hem)) ? Q : P]
  }))
  return out
}

// ----- the crowd at a spot -----
// how many of them there are: a few more the angrier the village is, and everyone out on the road
export const CROWD = 10
export const crowdOf = (a, out) => out ? CROWD : Math.max(2, Math.min(6, Math.round(a / 9)))
// where number j of them stands, and which way they face (a): on the verge, looking at the road, or out on it, in two rows
// that look one way each. spot.nx, nz: across the road, from the verge they come from towards the far side
export function standAt(s, j, out) {
  let u, v, fu, fv
  if (out) { const row = j % 2 ? 1 : -1, w = s.half - .9; u = row * 1.5; v = -w + 2 * w * (j >> 1) / (CROWD / 2 - 1); fu = row; fv = 0 } else {
    u = (j % 5 - 2) * 1.7 + (j > 4 ? .8 : 0); v = -s.half - 2 - (j > 4 ? 1.4 : 0); fu = 0; fv = 1
  }
  return { x: s.x + s.tx * u + s.nx * v, z: s.z + s.tz * u + s.nz * v, a: Math.atan2(s.tx * fu + s.nx * fv, s.tz * fu + s.nz * fv) }
}
// which streets are blocked, for vehicles.js setBlocks and the trucks' planner
export const blockOf = (s, y) => ({ id: s.id, s: s.s, x: s.x, y, z: s.z, hx: s.nx, hz: s.nz, half: s.half })

// ----- the spots and the detours, kept -----
// roads: the streets (graph.roads). routes: the fleets' (fleet.js, buses.js). planner(ways.js), which reads bars. remake(): a
// generator of the routes made anew with them. ok: see spotSteps. y(spot): the road's height there. vehicles: vehicles.js
// run(steps): runs a generator a little a frame (slices.js spread)
export function createRoadblocks({ roads, routes, planner, bars, remake, ok, y, vehicles, run }) {
  const spots = new Map()
  let through = null, blocks = [], job = 0, tail = Promise.resolve()
  const barsUp = (list, f) => { const was = bars.splice(0, bars.length, ...list); try { return f() } finally { bars.splice(0, bars.length, ...was) } }
  const way = (a, b, list) => barsUp(list, () => planner.way(a, b))
  // where village v's people stand: worked out the first time, then the same
  const spotOf = v => {
    if (!spots.has(v.id)) {
      through ??= passing([...LISTS.flat().flatMap(k => routes[k] ?? []), ...Object.values(routes.dumpers ?? {}).flatMap(P => P.hem ? [P, P.hem] : [P])])
      spots.set(v.id, finish(spotSteps(v, { roads, through, way, ok })))
    }
    return spots.get(v.id)
  }
  return {
    spotOf,
    get blocks() { return blocks },
    // the roads blocked now are these spots. The cars know at once; the fleets' ways round are made over the next frames,
    // one change after another, and a change that is out of date by then is left out. Returns when that is done
    set(list) {
      if (list.length === blocks.length && list.every(s => blocks.some(b => b.id === s.id && b.s === s.s))) return tail
      blocks = list.map(s => blockOf(s, y(s)))
      vehicles.setBlocks(blocks)
      const mine = ++job, want = blocks
      return tail = tail.then(async () => {
        if (mine !== job) return
        let now = null
        const hit = P => want.some(b => passes(P, b))
        if (LISTS.flat().some(k => routes[k]?.some(hit)) || Object.values(routes.dumpers ?? {}).some(P => hit(P) || (P.hem && hit(P.hem)))) {
          // (the blocks are up in the planner only while a piece of this is worked out: others plan with it too)
          const steps = remake()
          now = await run((function* () { for (;;) { const r = barsUp(want, () => steps.next()); if (r.done) return r.value; if (mine !== job) return null; yield } })())
        }
        if (mine === job) vehicles.reroute(detours(routes, now, want))
      })
    },
  }
}
