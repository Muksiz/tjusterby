// Lays the driveways out of town as small gravel roads, on the map as the game builds it (the map editor's edits in):
//   bun scripts/redrive.js [--dry]
// Each starts at the front door's steps, or at the garage's door when the house has one, goes straight out from it and
// curves to the road or small road the old one met. One that would run over a house, a garage, water or the railway
// keeps its line and only becomes gravel, as do the ways to barns; one that leads to no building goes. The blocks'
// paved ones, Borgå's, and those changed by hand in the map editor stay. Writes public/map/main/lanes.json.
// Run it again after a new map import; a second run on the same map changes nothing.
import { readFileSync, writeFileSync } from 'node:fs'
import { mainMap, mainTown } from '../tests/mainmap.js'
import { laneList, laneIndex, KIND } from '../src/world/lanes.js'
import { editLanes } from '../src/world/mapedit.js'
import { nearestOn, pointAt, lenOf } from '../src/world/roadgraph.js'
import { offWalls } from '../src/world/drives.js'
import { TOWN_R } from '../src/world/garages.js'
import { homeSteps } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'

const FILE = new URL('../public/map/main/lanes.json', import.meta.url).pathname, dry = process.argv.includes('--dry')
const AT = 5, W = 1.1, r2 = v => Math.round(v * 100) / 100
const M = mainMap(), { L } = M, rows = JSON.parse(readFileSync(FILE, 'utf8'))
const file = laneList(rows), was = file.map(l => JSON.stringify([l.kind, l.pts])), lanes = [...file]
const missedBefore = editLanes(lanes, 'main').length
const byHand = new Set(file.filter((l, i) => !lanes.includes(l) || JSON.stringify([l.kind, l.pts]) !== was[i]))
const town = M.places.sites.cathedral, hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const inTown = p => hyp(p, town) <= TOWN_R
let T = mainTown(M)

// where the way in to house h starts, and which way it goes: { p, dir, g (its garage) }
function doorOf(h, end) {
  const g = T.garages.find(g => !g.hall && offWalls(h, g.x, g.z) < 3 && Math.abs(Math.sin(g.a - h.a)) < .05)
  const o = g ?? h, c = Math.cos(o.a), s = Math.sin(o.a), at = (u, v) => [o.x + u * c + v * s, o.z - u * s + v * c]
  const dir = [s, c]
  if (g) return { p: at(0, g.d / 2 + .05), dir, g }
  const spec = HOME_STYLES[h.style], steps = spec && homeSteps(h.style)
  if (!steps?.length) return { p: at(0, h.d / 2 + .3), dir }
  // (the steps end in the ground: the gravel reaches in under the lowest of them. Of several doors, the nearest.)
  return steps.map(f => ({ p: at(f.x * h.w / spec.w, (f.z0 + .35) * h.d / spec.d), dir })).sort((a, b) => hyp(a.p, end) - hyp(b.p, end))[0]
}
const bezier = (a, b, c, d) => {
  const n = Math.max(6, Math.ceil((hyp(a, b) + hyp(b, c) + hyp(c, d)) / .9))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, q = 1 - t
    return [0, 1].map(k => q * q * q * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t * t * t * d[k])
  })
}
// P without the points that change it by less than a hand's breadth
const thin = P => {
  const keep = new Set([0, P.length - 1]), cut = (a, b) => {
    let worst = .03, k = -1
    for (let i = a + 1; i < b; i++) { const d = nearestOn([P[a], P[b]], P[i]).d; if (d > worst) { worst = d; k = i } }
    if (k > 0) { keep.add(k); cut(a, k); cut(k, b) }
  }
  cut(0, P.length - 1)
  return P.filter((_, i) => keep.has(i))
}
// the tightest radius along P
const tightest = P => {
  let r = 99
  for (let i = 1; i < P.length - 1; i++) {
    const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), b = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0])
    const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
    if (turn > 1e-3) r = Math.min(r, (hyp(P[i], P[i - 1]) + hyp(P[i + 1], P[i])) / 2 / turn)
  }
  return r
}
const buildings = () => { const all = T.allHouses; return (p, r) => all.filter(o => Math.hypot(o.x - p[0], o.z - p[1]) < r + Math.hypot(o.w, o.d) / 2) }
// whether the line P, from the door of house h, runs clear of everything
function clear(P, h, g, near) {
  const by = near(P[Math.floor(P.length / 2)], lenOf(P) + 4), end = P.at(-1)
  return P.every(p => {
    const out = hyp(p, P[0])
    for (const o of by) {
      const d = offWalls(o, p[0], p[1])
      if (o === g ? out > 1 && d < .8 : o === h ? out > 1.5 && d < W + .1 : d < W + .3) return false
    }
    // (over no road on the way to its own)
    return L.height(p[0], p[1]) > .15 && L.railD(p[0], p[1]) > 4 && (hyp(p, end) < 2.5 || L.roadD(p[0], p[1]) > .2)
  })
}

const count = { curved: 0, line: 0, barn: 0, loose: 0 }, gone = new Set(), done = new Map()
// (one the straightened roads left without its road stays: roadclear.js strandedLanes hides it, and its house goes by it)
const cutOff = new Set(M.stranded.map(l => JSON.stringify(l.pts)))
const drives = lanes.filter(l => file.includes(l) && !byHand.has(l) && !cutOff.has(JSON.stringify(l.pts)) && (l.kind === KIND.infart || l.kind === KIND.uppfart) && !l.pts.some(inTown))
const old = new Map(drives.map(l => [l, l.pts.map(p => [...p])]))
function layAll() {
  const near = buildings()
  for (const l of drives) {
    if (gone.has(l)) continue
    const P0 = old.get(l), ends = [P0, [...P0].reverse()].map(P => {
      let d = Infinity, h = null
      for (const o of near(P[0], AT)) { const v = offWalls(o, P[0][0], P[0][1]); if (v < d) { d = v; h = o } }
      const q = P.at(-1), meets = Math.min(L.roadD(q[0], q[1]), ...lanes.filter(o => o !== l && !gone.has(o)).map(o => nearestOn(old.get(o) ?? o.pts, q).d - 1))
      return { P, d, h, meets }
    }).filter(e => e.d < AT)
    if (!ends.length) { if (!P0.some(p => near(p, 3).some(o => offWalls(o, p[0], p[1]) < 3))) { gone.add(l); count.loose++; console.log('loose', P0[0].map(Math.round).join(), P0.at(-1).map(Math.round).join()) } continue }
    ends.sort((a, b) => (a.meets > 1) - (b.meets > 1) || a.d - b.d)
    const { P, h: at, meets } = ends[0], h = at.car !== undefined || at.open !== undefined ? T.houses.reduce((b, o) => offWalls(o, at.x, at.z) < offWalls(b, at.x, at.z) ? o : b) : at
    if (h.kind === 'block') continue
    if (h.kind !== 'house' && h.kind !== 'red') { l.kind = KIND.grus; l.w = 2.2; done.set(l, 'barn'); continue }
    // the small roads that lead out of this one: it keeps its line from the first of them on
    const joins = lanes.filter(o => o !== l && !gone.has(o)).flatMap(o => { const Q = old.get(o) ?? o.pts; return [Q[0], Q.at(-1)] })
      .map(p => nearestOn(P, p)).filter(o => o.d < 1.6 && o.s > .5 && o.s < lenOf(P) - .5).map(o => o.s)
    const len = lenOf(P), last = Math.min(len, ...joins), door = doorOf(h, P.at(-1)), best = { cost: Infinity }
    const tryTo = (q, t, rest, extra) => {
      const D = hyp(door.p, q)
      if (D < .8) return
      for (const f of [.3, .45, .6, .9]) for (const k of [.2, .35, .5]) {
        const C = bezier(door.p, door.p.map((v, i) => v + door.dir[i] * D * f), q.map((v, i) => v - t[i] * D * k), q)
        const Q = [...C, ...rest], r = tightest(Q), cost = extra + 6 / Math.max(.4, r) + (lenOf(C) - D) * .25 + (r < 2.2 ? 6 : 0)
        if (cost < best.cost && r > .9 && clear(Q, h, door.g, near)) { best.cost = cost; best.Q = Q }
      }
    }
    for (let s = Math.min(3, last); s <= last + 1e-6; s += Math.max(.5, Math.min(2, last - s || 1))) {
      if (s >= len - .3) break
      const q = pointAt(P, s), a = pointAt(P, Math.max(0, s - .3)), b = pointAt(P, Math.min(len, s + .3)), n = hyp(a, b) || 1
      let run = 0
      const rest = P.filter((p, i) => { if (i) run += hyp(p, P[i - 1]); return run > s + .4 })
      tryTo([q[0], q[1]], [(b[0] - a[0]) / n, (b[1] - a[1]) / n], rest, Math.max(0, 10 - s) * .05)
    }
    if (!joins.length && meets <= 1) {
      // the end itself, and a little to either side of it along what it meets
      const e = P.at(-1), onRoad = L.roadD(e[0], e[1]) < 1
      // (where the small road ends there, the drive goes on in its line)
      let t, on = null
      const lane = lanes.filter(o => o !== l && !gone.has(o)).map(o => ({ o, n: nearestOn(old.get(o) ?? o.pts, e) })).sort((a, b) => a.n.d - b.n.d)[0]
      if (onRoad) { let gx = 0, gz = 0; for (const m of [1.5, 3]) { gx += L.roadD(e[0] - m, e[1]) - L.roadD(e[0] + m, e[1]); gz += L.roadD(e[0], e[1] - m) - L.roadD(e[0], e[1] + m) } const n = Math.hypot(gx, gz); t = n > .1 ? [gx / n, gz / n] : null }
      else if (lane) { const Q = old.get(lane.o) ?? lane.o.pts, a = pointAt(Q, Math.max(0, lane.n.s - .5)), b = pointAt(Q, Math.min(lenOf(Q), lane.n.s + .5)), n = hyp(a, b) || 1, S = lenOf(Q); t = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n]; if (S > 6 && (lane.n.s < 1.2 || lane.n.s > S - 1.2)) { const far = pointAt(Q, lane.n.s < 1.2 ? 2.5 : S - 2.5), end = lane.n.s < 1.2 ? Q[0] : Q.at(-1), m = hyp(far, end); on = end; t = [(far[0] - end[0]) / m, (far[1] - end[1]) / m] } }
      const w = [e[0] - door.p[0], e[1] - door.p[1]]
      if (!t) { const n = Math.hypot(...w) || 1; t = w.map(v => v / n) }
      if (!on && t[0] * w[0] + t[1] * w[1] < 0) t = t.map(v => -v)
      // (or as near its line as there is room for)
      const wl = Math.hypot(...w) || 1
      if (on) for (const k of [0, .25, .5, .75, 1]) {
        const v = t.map((q, i) => q * (1 - k) + w[i] / wl * k), n = Math.hypot(...v)
        if (n > .2) tryTo([on[0], on[1]], v.map(q => q / n), [], k * 3)
      }
      else for (let k = -10; k <= 10; k++) {
        const q = [e[0] - t[1] * k, e[1] + t[0] * k]
        // (moved along, it must still be as far onto the road, or on the small road's middle)
        if (onRoad) { const off = L.roadD(q[0], q[1]) - L.roadD(e[0], e[1]); if (k && Math.abs(off) > 1.5) continue; q[0] += t[0] * Math.max(0, off); q[1] += t[1] * Math.max(0, off) }
        else if (lane) { const o = nearestOn(old.get(lane.o) ?? lane.o.pts, q); if (o.d > 2.5) continue; q[0] = o.q[0]; q[1] = o.q[1] }
        tryTo(q, t, [], Math.abs(k) * .12)
      }
    }
    l.kind = KIND.grus; l.w = 2.2
    l.pts = (best.Q ? thin(best.Q) : P).map(p => [r2(p[0]), r2(p[1])])
    done.set(l, best.Q ? 'curved' : 'line')
  }
}
// (a garage may come where the old drive was in its way, or keep off the new one: laid again until they agree)
const ids = () => T.garages.map(g => [g.x, g.z].join()).join('|')
for (let n = 0, was = ''; n < 5 && was !== ids(); n++) {
  was = ids()
  layAll()
  const now = lanes.filter(l => !gone.has(l)), list = laneIndex(now)
  L.laneD = list.dist
  T.garages.splice(0, T.garages.length, ...T.garagesNow())
  T.allHouses.splice(0, T.allHouses.length, ...T.allHouses.filter(o => T.houses.includes(o) || o.car === undefined && o.open === undefined && !o.hall), ...T.garages)
  console.log('round', n + 1, 'garages', T.garages.length)
}
for (const k of done.values()) count[k]++
console.log(count)

// written, and read back: every edit in the map editor's file must still find the road it was made for
const out = file.map((l, i) => gone.has(l) ? null : done.has(l) ? [l.kind, l.pts.flat()] : rows[i]).filter(Boolean)
const again = laneList(out), missed = editLanes(again, 'main').length
const want = lanes.filter(l => !gone.has(l)).map(l => JSON.stringify([l.kind, l.pts])), got = again.map(l => JSON.stringify([l.kind, l.pts]))
const wrong = want.filter((w, i) => got[i] !== w)
if (missed !== missedBefore || wrong.length || want.length !== got.length) { console.log('edits that miss', missed, missedBefore, 'differ', wrong.length, want.length, got.length); wrong.slice(0, 8).forEach(w => console.log(w.slice(0, 160))); if (!dry) process.exit(1) }
if (!dry) writeFileSync(FILE, JSON.stringify(out))
