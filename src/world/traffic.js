// Background traffic: where the cars go. No three.js: vehicles.js draws them and keeps them apart.
//
// Every car follows a tour of its own through the road graph (roadgraph.js streetNet: net.graph): along a road, at a junction
// straight on or round a curve onto another, at a dead end round in a loop and back. A tour either runs off the board at an
// edge (the car leaves; a new one comes on at an edge) or, after `BUDGET` units, ends part way along a road, where the
// next one starts (next): so a car only ever comes or goes at the edge of the board.
//
// A tour is a Path (geo.js) along the car's own lane (the offset is in the points: drive it with lane 0), with
// vcap[i], the speed it can take at point i (slower round a bend, braking in time for it), onE18[i], and edgeIn /
// edgeOut (it starts / ends off the board), and rid[i], the road it is on there (a curve between two: the next), and
// rdir[i], which way along it (1: the way the road runs).
// At a roundabout a car goes in by one road, anticlockwise (seen from above) round the ring and out by another.
// closed: the ids of the roads closed to traffic (infra.js: a road cut off), which no new tour drives on. works: roads
// whose dead end is a workplace (the map's works), which no tour drives down to turn round.
// parks: car parks (land.js KUNGS_LOT) at a dead end: a tour that gets there drives in along the aisle, noses into one of
// its free bays and stands there (park: { s, T }: at s, for T seconds), backs out (rev: [s0, s1], driven tail first,
// with a stop at each end, cusps) and leaves the way it came.
import { Path, clamp, lerp } from './geo.js'
import { kmh, VEHICLE_MAX } from './speeds.js'
import { TYPES, wayOk, unit } from './roadgraph.js'
import { laneBy, nearIsle } from './islands.js'
import { barred } from './ways.js'

const LANE = { e18: TYPES.motorvag.fast, road: TYPES.vag.lane }
// (each street's speed, opts.limit: speeds.js; without it, the E18's and the rest's)
const SPEED = { e18: 26, road: 15 }
const BUDGET = 1600
// (how likely a car on its random walk takes a way: on along its road, off it, and off the motorway by a ramp or on
// to it by one: the E18's traffic mostly goes on along it, and the town's mostly keeps to the town)
const WAY_W = { on: 3, off: 1, exit: .4, entry: .5 }
// trips (traffic's trips): the share of goals off the board and in a car park, and how many junctions are goals
export const TRIP_EDGE = .3, TRIP_PARK = .1, TRIP_POOL = 48
// (what turning round at a dead end costs a trip, in units of road, on top of the way there and back)
const TURN_COST = 60
// (what a car standing in a queue up to a junction adds to the trips' cost of the way in there, in units of road: about
// the 2 s it takes to go on through, at main road speed; the most the queue there can add; how slowly that follows the
// queues, s; and how much it has to move, and how long since the last time, before the plans are worked out again)
export const QUEUE_COST = 30, QUEUE_CAP = 450, QUEUE_TAU = 30, QUEUE_MOVE = 40, QUEUE_REPLAN = 15
// (how many goals a trip tries for one it can get to, before it heads off the board)
const TRIP_TRIES = 6
// how far from a junction's middle a car leaves one road and joins the next (the curve between)
const TURN = { e18: 8, road: 5.5 }
// (on the motorway and its ramps a car slows for what is ahead gently and early, BRAKE_E18: off the E18 at its speed
// into the ramp's bend it would otherwise stamp on the brakes in the motorway's lane, and those behind it too)
const A_LAT = 7, BRAKE = 9, BRAKE_E18 = 4
// a junction, for who may be in it at once: this far from its middle
export const BOX = { e18: 12, road: 8.5 }

// at a road block a car turns round this far short of it (the crowd's depth, and a car's turning loop)
export const BAR_TURN = 20

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

export function traffic(net, closed = new Set(), parks = [], taken = () => new Map(), works = [], { weight = () => 1, trips = false, limit = null, bars = [] } = {}) {
  const G = net.graph, R = G.roads
  // every road end off the board, the way in
  const entries = Object.values(R).flatMap(r => r.ends.flatMap((e, end) => e === 'edge' ? [{ id: r.id, s: end ? r.len : 0, dir: end ? -1 : 1, kind: r.kind }] : []))
  const open = id => !closed.has(id)
  // each dead end as a node of its own, so the cars turning round there take turns (vehicles.js: junction)
  const deads = new Map()
  // (a bay for a car on its way in: the one with the fewest others bound for it or in it, taken(lot): bay -> how many;
  // among those, the next in turn)
  const bayTurn = new Map(), nextBay = lot => {
    const k = bayTurn.get(lot) ?? 0, n = lot.free.length, busy = taken(lot)
    let best = null, bn = Infinity
    for (let i = 0; i < n; i++) { const b = lot.free[(k + i) % n], c = busy.get(b) ?? 0; if (c < bn) { bn = c; best = b } }
    bayTurn.set(lot, k + 1)
    return best
  }
  const deadAt = (id, end, p) => { const k = id + ':' + end; if (!deads.has(k)) deads.set(k, { p, m: [], dead: true }); return deads.get(k) }

  // The cheapest ways for the tours with a goal (the raggare's meetups, vehicles.js; the trips, below), at the cost of
  // each street's length times its weight. A car can't turn back at a junction (walk: never back along the road it came
  // by), only round at a dead end (TURN_COST more), so the costs are not by node but by how a car comes to one: along
  // which road, from which side (an arrival, id|k|dir: at road id's k-th stop, heading dir). A goal is a junction, a
  // car park's dead end or the edge of the board; each one's costs come from a Dijkstra run back from it over the
  // arrivals (a heap), kept.
  const lotEnd = r => r.ends.findIndex(e => e === 'dead') // (a car park's road: its dead end)
  const ix = (r, s) => r.stops.findIndex(t => Math.abs(t.s - s) < 1)
  const key = (id, k, dir) => id + '|' + k + '|' + dir
  // every node's arrivals ([id, k, dir]), along the open roads
  const arrivals = new Map()
  for (const r of Object.values(R)) {
    if (!open(r.id)) continue
    r.stops.forEach((t, k) => {
      if (!arrivals.has(t.node)) arrivals.set(t.node, [])
      // (heading on along the road (dir 1) a car comes to the stop from the road before it, heading back from the road
      // after it: a stop at the road's very end has the one side only)
      // (a one-way road only the way it runs)
      if (t.s > .5 && r.oneway !== -1) arrivals.get(t.node).push([r.id, k, 1])
      if (t.s < r.len - .5 && r.oneway !== 1) arrivals.get(t.node).push([r.id, k, -1])
    })
  }
  const terminal = (goal, id, end) => goal.lot ? id === goal.lot.road && end === lotEnd(R[id]) : !!goal.edge && R[id].ends[end] === 'edge'
  const plans = new Map()
  // (the queues' costs: congestion, below)
  const delays = new Map()
  let planned = new Map(), sinceReplan = Infinity
  function plan(goal) {
    const gk = goal.lot ?? goal.node ?? 'edge'
    if (plans.has(gk)) return plans.get(gk)
    const A = new Map(), H = []
    const push = e => { H.push(e); let i = H.length - 1; while (i) { const j = (i - 1) >> 1; if (H[j][1] <= H[i][1]) break; [H[i], H[j]] = [H[j], H[i]]; i = j } }
    const pop = () => {
      const top = H[0], last = H.pop()
      if (H.length) { H[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < H.length && H[a][1] < H[m][1]) m = a; if (b < H.length && H[b][1] < H[m][1]) m = b; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m } }
      return top
    }
    const set = (st, v) => { const k = key(...st); if (v < (A.get(k) ?? Infinity)) { A.set(k, v); push([st, v]) } }
    // a way out of a node, leave [id, k, dir], costs v from there: every arrival there may take it but the one it
    // would turn back along
    // (and that it may take: roadgraph.js wayOk)
    const out = (node, [id, k, dir], v) => { for (const st of arrivals.get(node) ?? []) if (!(st[0] === id && st[1] === k && st[2] === -dir) && wayOk(R, node, { id: st[0], dir: st[2] }, { id, dir })) set(st, v) }
    if (goal.node) for (const st of arrivals.get(goal.node) ?? []) set(st, 0)
    for (const r of Object.values(R)) {
      if (!open(r.id) || !r.stops.length) continue
      for (const end of [0, 1]) if (terminal(goal, r.id, end)) {
        const k = end ? r.stops.length - 1 : 0
        out(r.stops[k].node, [r.id, k, end ? 1 : -1], Math.abs((end ? r.len : 0) - r.stops[k].s) * weight(r.id))
      }
    }
    while (H.length) {
      const [[id, k, dir], v] = pop()
      if (v > A.get(key(id, k, dir))) continue
      const r = R[id], w = weight(id), p = k - dir
      // (come along the stretch from the stop behind; or round at the dead end behind it, if there is one)
      if (p >= 0 && p < r.stops.length) { if (!barred(bars, id, r.stops[p].s, r.stops[k].s)) out(r.stops[p].node, [id, p, dir], Math.abs(r.stops[k].s - r.stops[p].s) * w + (planned.get(key(id, k, dir)) ?? 0) + v) }
      else { const end = dir > 0 ? 0 : 1; if (r.ends[end] === 'dead') out(r.stops[k].node, [id, k, -dir], 2 * Math.abs((end ? r.len : 0) - r.stops[k].s) * w + TURN_COST + v) }
    }
    plans.set(gk, A)
    return A
  }
  // the cost to the goal from s along road id heading dir: on to the next stop and from there, or down to the end of
  // the road (the goal; or a dead end to turn round in and back to the stop behind)
  function goalCost(goal, id, s, dir) {
    const r = R[id], w = weight(id), A = plan(goal), at = (k, d) => A.get(key(id, k, d)) ?? Infinity
    const here = ix(r, s), next = here >= 0 ? here + dir : dir > 0 ? r.stops.findIndex(t => t.s > s) : r.stops.findLastIndex(t => t.s < s)
    if (next >= 0 && next < r.stops.length && (here < 0 || here !== next)) return barred(bars, id, s, r.stops[next].s) ? Infinity : Math.abs(r.stops[next].s - s) * w + (planned.get(key(id, next, dir)) ?? 0) + at(next, dir)
    const end = dir > 0 ? 1 : 0, toEnd = Math.abs((end ? r.len : 0) - s)
    if (terminal(goal, id, end)) return toEnd * w
    if (r.ends[end] !== 'dead') return Infinity
    const back = here >= 0 ? here : dir > 0 ? r.stops.findLastIndex(t => t.s < s) : r.stops.findIndex(t => t.s > s)
    return back < 0 ? Infinity : (2 * toEnd + Math.abs(s - r.stops[back].s)) * w + TURN_COST + at(back, -dir)
  }

  // Congestion. The trips' costs count the queues too: the cars standing in a queue up to a junction (vehicles.js
  // reports them, congest) make the way into it there, its arrival, cost QUEUE_COST more for each of them. Only
  // measured queues, not where the others mean to go: they already show what the others chose, and reading every tour
  // ahead would send everyone off the same road at once. Against that loop (a queue, everyone round it, a queue there,
  // everyone back), the cost (delays: arrival key -> units) follows the queues slowly (QUEUE_TAU), is capped
  // (QUEUE_CAP, so no trip goes far round), and the plans only take it up (planned, and the plans worked out again)
  // when it has moved by QUEUE_MOVE (or a quarter) somewhere, and no more often than QUEUE_REPLAN. Each car decides its
  // way as its tour is laid out and keeps it: a car never turns off mid-tour for a queue.
  function congest(queued, dt) {
    const n = new Map()
    for (const [id, node, dir] of queued) {
      const r = R[id], k = r?.stops.findIndex(t => t.node === node)
      if (k == null || k < 0) continue
      const kk = key(id, k, dir)
      n.set(kk, (n.get(kk) ?? 0) + 1)
    }
    const a = 1 - Math.exp(-dt / QUEUE_TAU)
    for (const kk of new Set([...delays.keys(), ...n.keys()])) {
      const d = (delays.get(kk) ?? 0) + (Math.min(QUEUE_CAP, (n.get(kk) ?? 0) * QUEUE_COST) - (delays.get(kk) ?? 0)) * a
      if (d < .5) delays.delete(kk); else delays.set(kk, d)
    }
    sinceReplan += dt
    if (sinceReplan < QUEUE_REPLAN) return false
    let moved = false
    for (const kk of new Set([...delays.keys(), ...planned.keys()])) {
      const d = delays.get(kk) ?? 0, p = planned.get(kk) ?? 0
      if (Math.abs(d - p) > Math.max(QUEUE_MOVE, p / 4)) { moved = true; break }
    }
    if (!moved) return false
    planned = new Map([...delays].filter(([, d]) => d >= QUEUE_MOVE / 2))
    plans.clear(); sinceReplan = 0
    return true
  }

  // Trips (trips set: the map's road cars): a tour that starts without a goal is given one, so a car drives somewhere
  // the cheapest way (weight: a street's cost per unit of length, ways.js smallStreets) instead of wandering, and the
  // traffic gathers on the main roads, with the small streets only at either end of a trip. A goal is off the board
  // (TRIP_EDGE of them), a free bay in a car park at a dead end (TRIP_PARK), or one of TRIP_POOL junctions picked once
  // (each planned once, plan). Reached, the car goes on by the old random walk to the end of its tour.
  const hasRoom = lot => { const busy = taken(lot); return lot.free.some(b => !busy.get(b)) }
  let pool = null
  function tripGoal(rand) {
    const u = rand()
    if (u < TRIP_EDGE) return { edge: true, trip: true }
    if (u < TRIP_EDGE + TRIP_PARK) {
      const lots = parks.filter(k => k.free?.length && open(k.road) && hasRoom(k))
      if (lots.length) { const lot = lots[Math.floor(rand() * lots.length)]; return { lot, park: { lot, bay: nextBay(lot), T: lot.T[0] + rand() * (lot.T[1] - lot.T[0]) }, trip: true } }
    }
    if (!pool) {
      // (real junctions off the motorway: not where two streets only meet end to end)
      const J = G.nodes.filter(n => !n.dead && n.m.every(m => R[m.id]?.kind !== 'e18') && n.m.filter(m => open(m.id)).length >= 2 && !(n.m.length === 2 && n.m.every(m => m.end !== null)))
      pool = []
      for (let i = 0; i < TRIP_POOL && J.length; i++) pool.push(J.splice(Math.floor(rand() * J.length), 1)[0])
    }
    return pool.length ? { node: pool[Math.floor(rand() * pool.length)], trip: true } : null
  }

  // the points of road id from s0 to s1 (either way), shifted into the lane on the right, on its surface: [x, z, y]
  function stretch(id, s0, s1) {
    const r = R[id], l = r.line, S = r.s, dir = Math.sign(s1 - s0) || 1, lane = r.lane ?? LANE[r.kind] ?? LANE.road
    // (each point with where it is on the line, segment i and u along it: its lane point's height from there, not by
    // looking for the nearest point again, surfaceAt)
    const at = s => {
      let i = 0, j = S.length - 1
      while (j - i > 1) { const m = (i + j) >> 1; if (S[m] <= s) i = m; else j = m }
      const u = clamp((s - S[i]) / ((S[j] - S[i]) || 1), 0, 1)
      return [lerp(l[i][0], l[j][0], u), lerp(l[i][1], l[j][1], u), i, u]
    }
    const mid = []
    for (let k = 0; k < S.length; k++) if ((S[k] - s0) * dir > .4 && (s1 - S[k]) * dir > .4) mid.push([l[k][0], l[k][1], k, 0])
    let P = [at(s0), ...(dir > 0 ? mid : mid.reverse()), at(s1)]
    // (past a traffic island a point every unit or so: the lane swings out round it)
    if (r.isles) P = P.flatMap((p, k) => {
      const q = P[k + 1], n = q ? Math.ceil(dist(p, q) / 1.2) : 1
      if (n < 2 || !nearIsle(r.isles, p, q)) return [p]
      const a = S[p[2]] + (S[Math.min(p[2] + 1, S.length - 1)] - S[p[2]]) * p[3], b = S[q[2]] + (S[Math.min(q[2] + 1, S.length - 1)] - S[q[2]]) * q[3]
      return [p, ...Array.from({ length: n - 1 }, (_, i) => at(lerp(a, b, (i + 1) / n)))]
    })
    return P.map((p, k) => {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1
      const off = r.isles ? laneBy(r.isles, lane, p[0], p[1]) : lane, x = p[0] - dz / d * off, z = p[1] + dx / d * off
      return [x, z, net.surfaceAt ? net.surfaceAt(id, p[2], p[3], x, z) : net.surfaceY(id, x, z)]
    })
  }

  // a random walk from state { id, s, dir }: the legs ({ id, s0, s1 }), each joined to the next at a node (p) or, at a
  // dead end, by turning round; and next: the state the next tour starts from, or null if it runs off the board
  function walk(st, rand) {
    const legs = [], passes = [] // passes: the nodes on the way, in order, { node, thru: the road if it goes straight on }
    let { id, s, dir, goal } = st, s0 = s, total = 0, next = null, reached = false
    // (via: the roads it turns on to, in order, where it meets each, straight on till then: a scenario's, tests' and
    // scripts')
    const via = st.via ? [...st.via] : []
    for (let n = 0; ; n++) {
      const r = R[id], stop = dir > 0 ? r.stops.find(t => t.s > s + .5) : r.stops.findLast(t => t.s < s - .5)
      const sEnd = stop ? stop.s : dir > 0 ? r.len : 0
      // (a road block before that: round in a loop short of it, and back. One that is at it already drives on, to stand before it)
      if (bars.length && barred(bars, id, s, sEnd)) {
        const q = bars.find(q => q.id === id && (q.s - s) * (q.s - sEnd) < 0), sr = q.s - dir * BAR_TURN
        if ((sr - s) * dir > 10) {
          legs.push({ id, s0, s1: sr, p: atS(r, sr), round: true })
          total += Math.abs(sr - s0); s0 = s = sr; dir = -dir
          continue
        }
      }
      // far enough: stop half way along the next stretch, if it is long enough to start the next tour on (any
      // stretch will do in the end)
      if (((total > BUDGET && !goal) || n > (goal ? 300 : 80)) && Math.abs(sEnd - s) > (n > 80 ? 12 : 40)) {
        const sm = s + dir * Math.abs(sEnd - s) / 2
        legs.push({ id, s0, s1: sm })
        next = { id, s: sm - dir * 4, dir }
        break
      }
      // (shut in by closed roads on stretches all too short to stop on: off the road here, or it would go round for ever)
      if (n > 500) { legs.push({ id, s0, s1: sEnd }); break }
      if (!stop) {
        if (r.ends[dir > 0 ? 1 : 0] === 'edge') { legs.push({ id, s0, s1: sEnd }); break }
        // a dead end: round in a loop and back, or into a car park there and park
        const l = r.line, q = dir > 0 ? l[l.length - 1] : l[0], lot = parks.find(k => k.road === id)
        // (a tour with a goal: its own bay there and its own time, and then off the board the nearest way)
        if (goal?.lot && goal.lot.road === id) { legs.push({ id, s0, s1: sEnd, p: [q[0], q[1]], park: goal.park }); goal = goal.trip ? tripGoal(rand) : { edge: true }; if (goal?.lot) goal = { edge: true, trip: true } }
        else if (lot) legs.push({ id, s0, s1: sEnd, p: [q[0], q[1]], park: { lot, bay: nextBay(lot), T: lot.T[0] + rand() * (lot.T[1] - lot.T[0]) } })
        else {
          // (a turning circle there, M.turnarounds: round it, about its middle)
          const turn = net.turnarounds?.find(t => t.id === id && dist(t.end, q) < 2)
          legs.push({ id, s0, s1: sEnd, p: [q[0], q[1]], round: true, turn })
          passes.push({ node: deadAt(id, dir > 0 ? 1 : 0, [q[0], q[1]]), thru: null })
        }
        total += Math.abs(sEnd - s0); s0 = s = sEnd; dir = -dir
        continue
      }
      // a node: on along this road, or off along another
      const here = stop.node.m.find(m => m.id === id && Math.abs(m.s - stop.s) < 1)
      const ways = [], sd = stop.node.side
      const wOf = m => sd ? (id === sd.id ? WAY_W.exit : WAY_W.on) : R[m.id].kind === 'ramp' ? WAY_W.entry : WAY_W.off
      if (here?.end === null) ways.push({ id, s: stop.s, dir, w: WAY_W.on, on: true })
      for (const m of stop.node.m) {
        if (m === here || !open(m.id)) continue
        if (m.end !== 1) ways.push({ id: m.id, s: m.s, dir: 1, w: wOf(m) })
        if (m.end !== 0) ways.push({ id: m.id, s: m.s, dir: -1, w: wOf(m) })
      }
      // (only the ways it may take: one-way ramps, and on to and off the motorway on its own side)
      for (let i = ways.length - 1; i >= 0; i--) if (!wayOk(R, stop.node, { id, dir }, ways[i])) ways.splice(i, 1)
      if (!ways.length) {
        // nowhere to go but closed roads: round in a loop short of the node, and back
        const sr = stop.s - dir * 8, l = R[id]
        legs.push({ id, s0, s1: sr, p: atS(l, sr), round: true })
        total += Math.abs(sr - s0); s0 = s = sr; dir = -dir
        continue
      }
      // (not down a road to a workplace at its dead end, M.works, unless there is no other way)
      const toEnd = w => !(w.dir > 0 ? R[w.id].stops.some(t => t.s > w.s + .5) : R[w.id].stops.some(t => t.s < w.s - .5)) && R[w.id].ends[w.dir > 0 ? 1 : 0] === 'dead'
      const toWork = w => works.includes(w.id) && toEnd(w)
      if (ways.some(w => !toWork(w))) for (let i = ways.length - 1; i >= 0; i--) if (toWork(ways[i])) ways.splice(i, 1)
      // (nor down the way to a car park with every bay taken: it would queue on the road for one)
      const toFull = w => { if (goal) return false; const lot = parks.find(k => k.road === w.id && k.free); return lot && toEnd(w) && !hasRoom(lot) }
      // (nor towards a road block, if there is another way)
      const toBar = w => { if (!bars.length) return false; const q = R[w.id], t = w.dir > 0 ? q.stops.find(t => t.s > w.s + .5) : q.stops.findLast(t => t.s < w.s - .5); return barred(bars, w.id, w.s, t ? t.s : w.dir > 0 ? q.len : 0) }
      if (ways.some(w => !toBar(w))) for (let i = ways.length - 1; i >= 0; i--) if (toBar(ways[i])) ways.splice(i, 1)
      if (ways.some(w => !toFull(w))) for (let i = ways.length - 1; i >= 0; i--) if (toFull(ways[i])) ways.splice(i, 1)
      let k = rand() * ways.reduce((a, w) => a + w.w, 0), way = ways[0]
      // (a trip at its junction: reached, and on at random; one that can't get there any more: at random from here)
      if (goal?.node === stop.node) { goal = null; reached = true; total = Math.max(total, BUDGET + 1) }
      const vw = via.length && ways.find(w => w.id === via[0] && !w.on)
      if (vw) { way = vw; via.shift() }
      else if (via.length && ways.some(w => w.on)) way = ways.find(w => w.on)
      else if (goal) { let best = Infinity; for (const w of ways) { const c = goalCost(goal, w.id, w.s, w.dir); if (c < best) { best = c; way = w } } if (best === Infinity && goal.trip) goal = null }
      else for (const w of ways) if ((k -= w.w) < 0) { way = w; break }
      // (where a ramp meets the motorway: merge, off the ramp on to it; on along it or off it, no junction to wait at)
      // (a roundabout has no straight on: a road that goes in one side and out the other is left and taken again, round it)
      const on = way.on && !stop.node.ring
      passes.push({ node: stop.node, thru: on ? id : null, ...(sd && { merge: id !== sd.id }) })
      if (on) { s = stop.s; continue }
      legs.push({ id, s0, s1: stop.s, p: stop.node.p, ring: stop.node.ring })
      total += Math.abs(stop.s - s0)
      id = way.id; s0 = s = way.s; dir = way.dir
    }
    return { legs, passes, next, reached }
  }

  // the legs' lanes, joined by curves: each leg leaves its lane TURN from the node and a Bézier takes it to the next's
  function build(legs, passes) {
    const runs = legs.map(g => stretch(g.id, g.s0, g.s1)), kinds = legs.map(g => R[g.id].kind)
    let parked = null
    const pts = [], kind = [], rid = [], rdir = [], rings = [], ringAt = [] // ringAt: the points round each ring, [from, to); rings: each roundabout pass's way round (see nodes below)
    // the curve from a (heading ta) to b (heading tb), its points between them
    const joint = (a, ta, b, tb, h) => {
      const c1 = [a[0] + ta[0] * h, a[1] + ta[1] * h], c2 = [b[0] - tb[0] * h, b[1] - tb[1] * h], out = []
      const m = Math.max(3, Math.ceil((dist(a, c1) + dist(c1, c2) + dist(c2, b)) / 1.2))
      for (let i = 1; i < m; i++) {
        const u = i / m, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u
        out.push([A * a[0] + B * c1[0] + C * c2[0] + D * b[0], A * a[1] + B * c1[1] + C * c2[1] + D * b[1], lerp(a[2], b[2], u)])
      }
      return out
    }
    for (let k = 0; k < runs.length; k++) {
      let P = runs[k]
      const prev = legs[k - 1], g = legs[k], gd = Math.sign(g.s1 - g.s0) || 1
      const T = j => Math.max(TURN[kinds[j]] ?? TURN.road, TURN[kinds[j + 1]] ?? TURN.road)
      // (at a roundabout each leg stops where it meets the ring)
      const radOf = (q, j) => q.ring ? q.ring.ro + .8 : q.turn ? 1 : q.round ? 6 : q.park ? (q.park.lot.trim ?? 1) : T(j)
      if (prev?.p) { const rad = radOf(prev, k - 1); P = P.slice(Math.max(0, P.findIndex(q => dist(q, prev.p) >= rad))) }
      if (g.p) {
        const rad = radOf(g, k)
        let e = P.length - 1
        while (e > 1 && dist(P[e], g.p) < rad) e--
        P = P.slice(0, e + 1)
      }
      if (pts.length && prev.ring) {
        // round the ring anticlockwise (seen from above: the angle falls) from where this car comes in to where it leaves
        const rb = prev.ring, [cx, cz] = rb.at, rl = (rb.ro + rb.ri) / 2, y = rb.y ?? pts[pts.length - 1][2]
        const a = pts[pts.length - 1], a0 = pts[pts.length - 2] ?? a, b = P[0], b1 = P[1] ?? b
        const ang = q => Math.atan2(q[1] - cz, q[0] - cx), aIn = ang(a), aOut = ang(b)
        let span = (aIn - aOut) % (Math.PI * 2)
        if (span < 0) span += Math.PI * 2
        if (span < .5) span += Math.PI * 2
        const d = Math.min(.4, span * .2), t0 = aIn - d, t1 = t0 - (span - 2 * d), n = Math.max(2, Math.ceil((t0 - t1) * rl / 1.2))
        const arc = Array.from({ length: n + 1 }, (_, i) => { const t = t0 - (t0 - t1) * i / n; return [cx + Math.cos(t) * rl, cz + Math.sin(t) * rl, y] })
        const tan = t => [Math.sin(t), -Math.cos(t)] // the way round, at angle t
        const ta = unit(a[0] - a0[0], a[1] - a0[1]), tb = unit(b1[0] - b[0], b1[1] - b[1])
        const j1 = joint(a, ta, arc[0], tan(t0), 2.2), seq = [...j1, ...arc, ...joint(arc[n], tan(t1), b, tb, 2.2)]
        rings.push({ aIn, aOut: t1 - d, iL: pts.length - 1, iA: pts.length + j1.length, iB: pts.length + j1.length + n })
        ringAt.push([pts.length, pts.length + seq.length])
        for (const q of seq) { pts.push(q); kind.push('turn'); rid.push(g.id); rdir.push(gd) }
      } else if (pts.length && prev.turn) {
        // round the turning circle anticlockwise (seen from above: the angle falls), about its middle, from the end of
        // the road coming in on its right-hand lane to the same road going out on the other
        const t = prev.turn, [cx, cz] = t.at, rl = t.r - 1.7
        const a = pts[pts.length - 1], a0 = pts[pts.length - 2] ?? a, b = P[0], b1 = P[1] ?? b
        const ang = q => Math.atan2(q[1] - cz, q[0] - cx), aIn = ang(a), aOut = ang(b)
        let span = (aIn - aOut) % (Math.PI * 2)
        if (span < 0) span += Math.PI * 2
        if (span < .5) span += Math.PI * 2
        const d = Math.min(.5, span * .15), t0 = aIn - d, t1 = t0 - (span - 2 * d), n = Math.max(2, Math.ceil((t0 - t1) * rl / 1))
        const arc = Array.from({ length: n + 1 }, (_, i) => { const u = t0 - (t0 - t1) * i / n; return [cx + Math.cos(u) * rl, cz + Math.sin(u) * rl, lerp(a[2], b[2], i / n)] })
        const tan = u => [Math.sin(u), -Math.cos(u)]
        const ta = unit(a[0] - a0[0], a[1] - a0[1]), tb = unit(b1[0] - b[0], b1[1] - b[1])
        for (const q of [...joint(a, ta, arc[0], tan(t0), 1.6), ...arc, ...joint(arc[n], tan(t1), b, tb, 1.6)]) { pts.push(q); kind.push('turn'); rid.push(g.id); rdir.push(gd) }
      } else if (pts.length && prev.park) {
        // into the car park (lot.plan: poses, see land.js): to where it stops, maybe backing out from there, and away
        const { lot, bay, T } = prev.park, plan = lot.plan(bay), a = pts[pts.length - 1], a0 = pts[pts.length - 2] ?? a, y = a[2]
        const o = lot.at(0, 0), W = ([lx, lz]) => { const q = lot.at(lx, lz); return [q[0], q[1], y] }
        const Wd = (ux, uz) => { const q = lot.at(ux, uz); return unit(q[0] - o[0], q[1] - o[1]) }
        const push = q => { if (dist(q, pts[pts.length - 1]) < .05) return; pts.push(q); kind.push('park'); rid.push(g.id); rdir.push(gd) }
        // (from p heading tp to the pose q, heading tq: the way it drives, so backwards when backing)
        let at = a, t = unit(a[0] - a0[0], a[1] - a0[1])
        const to = (q, tq) => { const Q = W(q); for (const r of joint(at, t, Q, tq, Math.max(1.5, dist(at, Q) * .42))) push(r); push(Q); at = Q; t = tq }
        for (const q of plan.inn) to(q, Wd(q[2], q[3]))
        const iB = pts.length - 1
        let iD = null
        if (plan.back) {
          t = [-t[0], -t[1]]
          for (const q of plan.back) { const d = Wd(q[2], q[3]); to(q, [-d[0], -d[1]]) }
          iD = pts.length - 1
          t = [-t[0], -t[1]]
        }
        for (const q of plan.out) to(q, Wd(q[2], q[3]))
        const b = P[0], b1 = P[1] ?? b
        for (const q of joint(at, t, b, unit(b1[0] - b[0], b1[1] - b[1]), Math.max(1.5, dist(at, b) * .42))) push(q)
        parked = { iB, iD, T, lot, bay }
      } else if (pts.length) {
        // the curve from where the last leg left off to where this one begins
        const a = pts[pts.length - 1], a0 = pts[pts.length - 2] ?? a, b = P[0], b1 = P[1] ?? b
        const ta = unit(a[0] - a0[0], a[1] - a0[1]), tb = unit(b1[0] - b[0], b1[1] - b[1])
        const h = Math.max(dist(a, b) * .42, legs[k - 1].round ? 4.2 : 1)
        const c1 = [a[0] + ta[0] * h, a[1] + ta[1] * h], c2 = [b[0] - tb[0] * h, b[1] - tb[1] * h]
        const m = Math.max(4, Math.ceil((dist(a, c1) + dist(c1, c2) + dist(c2, b)) / 1.2))
        for (let i = 1; i < m; i++) {
          const u = i / m, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u
          const x = A * a[0] + B * c1[0] + C * c2[0] + D * b[0], z = A * a[1] + B * c1[1] + C * c2[1] + D * b[1]
          pts.push([x, z, net.surfaceNear([legs[k - 1].id, g.id], x, z)])
          kind.push('turn'); rid.push(g.id); rdir.push(gd)
        }
      }
      for (const p of P) { if (pts.length && dist(p, pts[pts.length - 1]) < .05) continue; pts.push(p); kind.push(kinds[k]); rid.push(g.id); rdir.push(gd) }
    }
    const path = new Path(pts, null)
    for (let i = 0; i < pts.length; i++) path.y[i] = pts[i][2]
    // the speed at each point: the road's, less round a bend, and braking in time for the next
    const n = pts.length, vcap = new Float32Array(n), onE18 = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2)
      let v = limit ? kmh(Math.min(limit(rid[i], pts[i][0], pts[i][1]), VEHICLE_MAX.bil)) : SPEED[kind[i]] ?? SPEED.road
      // (a bend needs a way in and a way out: not at the tour's first point or its last)
      if (b - a >= 2 && a < i && i < b) {
        const d1 = unit(pts[i][0] - pts[a][0], pts[i][1] - pts[a][1]), d2 = unit(pts[b][0] - pts[i][0], pts[b][1] - pts[i][1])
        const th = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1)), arc = path.s[b] - path.s[a]
        if (th > 1e-3) v = Math.min(v, Math.sqrt(A_LAT * arc / th))
      }
      vcap[i] = Math.max(2.5, v)
      if (kind[i] === 'park') vcap[i] = Math.min(vcap[i], 4)
      onE18[i] = kind[i] === 'e18' ? 1 : 0
    }
    // (stopped dead at the bay and where it has backed out, before going forward again)
    if (parked) for (const k of [parked.iB, parked.iD]) if (k != null) vcap[k] = .3
    for (let i = n - 2; i >= 0; i--) vcap[i] = Math.min(vcap[i], Math.sqrt(vcap[i + 1] ** 2 + 2 * (kind[i] === 'e18' || kind[i] === 'ramp' ? BRAKE_E18 : BRAKE) * (path.s[i + 1] - path.s[i])))
    // where it is in each junction it passes (within BOX of the middle), in order: vehicles.js lets one in at a time
    // (or any that go straight on along the same road)
    const nodes = []
    let i = 0
    for (const { node, thru, merge } of passes) {
      // (where two roads only meet end to end there is nothing to give way to; nor going on along the motorway past a
      // ramp, or off it)
      if (!node.ring && node.m.length === 2 && node.m.every(m => m.end !== null)) continue
      if (node.side && !merge) continue
      const box = node.ring ? node.ring.ro + 3 : node.dead ? 11 : node.m.some(m => R[m.id].kind === 'e18') ? BOX.e18 : BOX.road, near = k => dist([pts[k][0], pts[k][1]], node.p) < box
      while (i < n && !near(i)) i++
      if (i >= n) break
      const a = i
      while (i < n && near(i)) i++
      // round a roundabout: where it comes on to the ring and leaves it, as angles round its middle (falling the way
      // round) and as s along the tour (sA, sB), and its give-way line (sL, at the ring's edge)
      const g = node.ring && rings.shift()
      nodes.push({ node, thru, sIn: path.s[a], sOut: path.s[i - 1], ...(merge && { merge: true }), ...(g && { aIn: g.aIn, aOut: g.aOut, sL: path.s[g.iL], sA: path.s[g.iA], sB: path.s[g.iB] }) })
    }
    const park = parked && { s: path.s[parked.iB], T: parked.T, lot: parked.lot, bay: parked.bay }, rev = parked?.iD != null && [path.s[parked.iB], path.s[parked.iD]]
    // (what each point is on for its indicators, blinker.js turnsOf: the E18, a roundabout's ring, or else)
    const tag = kind.map(k => k === 'e18' ? 'e18' : '')
    for (const [a, b] of ringAt) for (let k = a; k < b; k++) tag[k] = 'ring'
    // (where it may pull out to pass, vehicles.js laneStep: along an ordinary road both ways, not round a turn, a ring,
    // in a car park or on the motorway and its ramps: how far over the other lane is, twice its own lane's offset)
    const pass = new Float32Array(n)
    for (let k = 0; k < n; k++) { const r = R[rid[k]]; if (kind[k] === 'road' && tag[k] !== 'ring' && r && !r.oneway) pass[k] = 2 * (r.lane ?? LANE.road) }
    // (nor in a junction)
    for (const N of nodes) for (let k = path.index(N.sIn); k < n && path.s[k] <= N.sOut + .01; k++) pass[k] = 0
    return Object.assign(path, { vcap, onE18, nodes, rid, rdir: Int8Array.from(rdir), park, rev, tag, pass })
  }

  // (tourId: a number for each tour, for debug mode's log)
  let tours = 0
  function tour(st, rand) {
    // (a goal it can get to from here: some of the map's streets meet the rest only off the board)
    if (trips && !st.goal && R[st.id]?.kind !== 'e18') {
      let goal = null
      for (let k = 0; k < TRIP_TRIES && !goal; k++) { const g = tripGoal(rand); if (g && goalCost(g, st.id, st.s, st.dir) < Infinity) goal = g }
      st = { ...st, goal: goal ?? { edge: true, trip: true } }
    }
    const { legs, passes, next, reached } = walk(st, rand)
    const P = build(legs, passes)
    P.tourId = ++tours
    P.edgeIn = !!st.edge
    P.edgeOut = !next
    P.next = next
    P.trip = st.goal?.trip ? (st.goal.node ? 'node' : st.goal.lot ? 'lot' : 'edge') : null
    P.tripTo = st.goal?.node ?? null
    P.reached = reached
    P.startS = st.s; P.startDir = st.dir
    return P
  }

  return {
    entries,
    // a road block (bars) has come or gone: the ways to the goals worked out again
    reroad() { plans.clear() },
    // the cars standing in queues ([road id, the junction node they queue for, which way along the road]), dt seconds
    // since last time: the trips' costs follow (congestion, above). True when the plans were worked out again
    congest,
    // the queues' costs now, and as the plans have them (arrival key 'id|k|dir' -> units): tests and debug mode
    get delays() { return delays },
    get planned() { return planned },
    // a tour on from the edge of the board (kind: 'e18' for the motorway's ends, else a road's), or null if there is none
    fromEdge(kind, rand) {
      const E = entries.filter(e => (kind === 'e18') === (e.kind === 'e18') && open(e.id))
      if (!E.length) return null
      const e = E[Math.floor(rand() * E.length)]
      return tour({ ...e, edge: true }, rand)
    },
    // a tour from somewhere along the roads (kind as above, by length), to start the board with
    anywhere(kind, rand) {
      const rs = Object.values(R).filter(r => (kind === 'e18') === (r.kind === 'e18') && r.len > 30 && open(r.id))
      if (!rs.length) return null
      let k = rand() * rs.reduce((a, r) => a + r.len, 0), r = rs[0]
      for (const o of rs) if ((k -= o.len) < 0) { r = o; break }
      return tour({ id: r.id, s: 8 + rand() * (r.len - 16), dir: r.oneway ?? (rand() < .5 ? 1 : -1) }, rand)
    },
    // (null if the road it was to go on is gone: the road network changed)
    next: (P, rand) => P.next && R[P.next.id] ? tour({ ...P.next, s: clamp(P.next.s, 0, R[P.next.id].len) }, rand) : null,
    // a tour on from the edge (a road's, not the E18's) to lot's road's dead end by the shortest way, into bay there (lot's
    // plan) for T seconds, and then off the board the nearest way: the raggare's meetups (vehicles.js)
    toLot(lot, bay, T, rand) {
      // (from one of the three nearest edges, so they come soon)
      const E = entries.filter(e => e.kind !== 'e18' && open(e.id)).map(e => [e, goalCost({ lot }, e.id, e.s, e.dir)]).filter(([, c]) => c < Infinity).sort((a, b) => a[1] - b[1]).slice(0, 3)
      if (!E.length) return null
      const e = E[Math.floor(rand() * E.length)][0]
      return tour({ ...e, edge: true, goal: { lot, park: { lot, bay, T } } }, rand)
    },
    // a new tour on from where a car is, at s along road id heading dir (1: the way the road runs): when roads close
    // (goal: a junction to drive a trip to, for tests; else as any tour)
    from: (id, s, dir, rand, goal = null, via = null) => R[id] && open(id) ? tour({ id, s: clamp(s, 0, R[id].len), dir, ...(goal && { goal: { node: goal, trip: true } }), ...(via && { via }) }, rand) : null,
  }
}

// the point at s along graph road r: [x, z]
function atS(r, s) {
  const S = r.s, l = r.line
  let i = 0
  while (i < S.length - 2 && S[i + 1] < s) i++
  const u = clamp((s - S[i]) / ((S[i + 1] - S[i]) || 1), 0, 1)
  return [lerp(l[i][0], l[i + 1][0], u), lerp(l[i][1], l[i + 1][1], u)]
}
