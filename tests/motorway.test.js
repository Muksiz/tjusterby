// The trucks and buses on the motorway (src/world/motorway.js, ways.js planner's motorway, fleet.js streetWays and
// turned): the ramps read from the streets, the ways over them on a small made-up map, the main map's routes, and the
// vehicles driving there. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { motorwayOf, motorwayHops, hopPieces, LANE } from '../src/world/motorway.js'
import { planner, byLimit } from '../src/world/ways.js'
import { turned } from '../src/world/fleet.js'
import { VEHICLE_MAX, HEAVY } from '../src/world/speeds.js'
import { mainMap, mainRoutes, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

// a motorway along x (0..1000, at z 0) and a slow street beside it (z 100), with a ramp on at 100 and off at 800 for the
// traffic towards +x (its right is +z), and one on at 900 for the other way (on the other side: z -100's street)
const line = (...ps) => ps.map(([x, z]) => Object.assign([x, z], { y: 0 }))
const roads = [
  { id: 'M1', kind: 'e18', line: line([0, 0], [500, 0]) }, { id: 'M2', kind: 'e18', line: line([1000, 0], [500, 0]) },
  { id: 'S', kind: 'road', line: line([0, 100], [1000, 100]) }, { id: 'T', kind: 'road', line: line([0, -100], [1000, -100]) },
  { id: 'on', kind: 'ramp', line: line([100, 4], [60, 20], [50, 100]) },
  { id: 'off', kind: 'ramp', line: line([800, 4], [840, 20], [850, 100]) },
  { id: 'back', kind: 'ramp', line: line([900, -4], [940, -20], [950, -100]) },
  { id: 'nowhere', kind: 'ramp', line: line([300, 4], [340, 20], [350, 60]) },
]
const graph = { nodes: [], roads: Object.fromEntries(['S', 'T'].map(id => { const r = roads.find(q => q.id === id); return [id, { id, kind: 'road', line: r.line, s: [0, 1000], len: 1000, ends: ['edge', 'edge'] }] })) }

describe('the ramps', () => {
  const mw = motorwayOf(roads), ramp = id => mw.ramps.find(r => r.id === id)
  test('the motorway is one line, its ramps on or off by the side they are on; one that leads nowhere is left out', () => {
    expect(mw.lines.length).toBe(1)
    expect(mw.lines[0].len).toBeCloseTo(1000, 6)
    expect(mw.ramps.map(r => r.id).sort()).toEqual(['back', 'off', 'on'])
    expect([ramp('on').on, ramp('off').on, ramp('back').on]).toEqual([true, false, true])
    expect(ramp('back').dir).toBe(-ramp('on').dir)
    expect(ramp('on').foot).toEqual({ id: 'S', s: 50 })
    // (each as it is driven: one on ends at the motorway, one off starts there)
    expect(ramp('on').pts.at(-1)[1]).toBe(4); expect(ramp('off').pts[0][1]).toBe(4)
  })
  test('only ahead, on one\'s own side', () => {
    const hops = motorwayHops(mw).filter(h => h.a.foot && h.b.foot)
    expect(hops.map(h => [h.a.id, h.b.id])).toEqual([['on', 'off']])
  })
  test('in the lane on the right, from the ramp\'s tip to the other\'s', () => {
    const pts = hopPieces(motorwayHops(mw).find(h => h.a.id === 'on' && h.b.id === 'off'))[1][1].pts
    expect(pts[0][1]).toBeCloseTo(4, 6); expect(pts.at(-1)[1]).toBeCloseTo(4, 6)
    expect(pts[pts.length >> 1][1]).toBeCloseTo(LANE, 6)
  })
})

describe('the ways', () => {
  const P = planner(graph, { motorway: motorwayOf(roads) }), at = x => ({ id: 'S', s: x })
  test('over the motorway where it is worth it, by the street for a short way or against its traffic', () => {
    expect(P.way(at(10), at(990)).some(l => l.hop)).toBe(true)
    expect(P.way(at(10), at(200)).some(l => l.hop)).toBe(false)
    expect(P.way(at(990), at(10)).some(l => l.hop)).toBe(false)
  })
  test('off it when asked, and without one', () => {
    expect(P.way(at(10), at(990), false).some(l => l.hop)).toBe(false)
    expect(planner(graph).way(at(10), at(990)).some(l => l.hop)).toBe(false)
  })
  test('out by the motorway\'s end at the map\'s edge, but not by the end its traffic comes in at', () => {
    const [w, e] = [0, 1000].map(x => P.ends.find(q => Math.abs(q.p[0] - x) < 1))
    expect(P.way(at(10), e).at(-1).hop.b.p[0]).toBe(1000)
    expect(P.way(at(10), w)).toBe(null)
  })
  test('by time (byLimit): the motorway where it is quicker, even if longer; the street where that is', () => {
    const len = legs => legs.reduce((d, l) => d + (l.hop ? l.hop.len : Math.abs(l.s1 - l.s0)), 0)
    const timed = (v, town = false) => {
      const lim = (id, x) => id === 'e18' ? 120 : id === 'ramp' || String(id).startsWith('ramp') ? 80 : town && x > 200 && x < 700 ? 30 : v
      const T = byLimit(Object.values(graph.roads), lim, HEAVY)
      return planner(graph, { motorway: motorwayOf(roads), weight: T.weight, rates: T.rates }).way(at(60), at(840))
    }
    // (the street 780 long; over the motorway, with its ramps, longer)
    const slow = timed(30), fast = timed(80), town = timed(80, true)
    expect(slow.some(l => l.hop)).toBe(true)
    expect(len(slow)).toBeGreaterThan(780 + 50)
    expect(fast.some(l => l.hop)).toBe(false)
    // (a town stretch along the street, 40 km/h there: slow enough that the motorway wins)
    expect(town.some(l => l.hop)).toBe(true)
    // (the motorway's rate: its time against a country road's, at the trucks' top speed)
    expect(byLimit([], lim => lim === 'e18' ? 120 : 80, HEAVY).rates.rate).toBeCloseTo(80 / HEAVY, 6)
  })
  test('the junctions the tips keep clear of are the streets\' own', () => {
    expect(P.junctions('S')).toEqual([])
  })
})

describe('on the main map', () => {
  let R, M
  beforeAll(() => { M = mainMap(); R = mainRoutes(M) })
  const e18 = P => { let d = 0; for (let i = 1; i < P.n; i++) if (P.ids[i] === 'e18') d += P.s[i] - P.s[i - 1]; return d }
  test('each ramp goes the way the map has it', () => {
    const mw = motorwayOf(M.L.net.roads)
    expect(mw.ramps.length).toBeGreaterThan(10)
    for (const r of mw.ramps) {
      const st = M.L.roads.find(q => q.id === r.id), seg = M.N.segs[st.segs[0]], tipFirst = M.N.nodes[seg.a].kind === 'merge'
      expect(r.on).toBe((seg.dir === 1) !== tipFirst)
    }
  })
  test('the tankers never turn round on the road: Nestevägen has its ramp off from the east', () => {
    // (a way that doubles back: its heading 6 before and after a point nearly opposite; not in a lot, at a bay)
    const back = P => { for (let s = 10; s < P.len - 10; s += 2) { const a = P.dir(s - 6, 3), b = P.dir(s + 6, 3), id = P.ids[P.index(s)]; if (a[0] * b[0] + a[1] * b[1] < -.7 && id !== 'lot') return [Math.round(s), id] } return null }
    for (const P of R.lastbilHem) expect(back(P)).toBe(null)
    // (home from Snigel off at Nestevägen, not on past it to Sköldviksvägen and back)
    const hem = R.lastbilHem[0], xs = []
    for (let i = 0; i < hem.n; i++) if (hem.ids[i] === 'e18') xs.push(hem.x[i])
    expect(Math.min(...xs)).toBeGreaterThan(450)
  })
  test('tankers, buses, dump trucks and Ville take it; the coffee trips and Hax do not', () => {
    for (const list of [R.lastbil, R.lastbilHem, R.buss, R.bussHem, Object.values(R.dumpers), [R.ville.out], [R.ville.back]]) expect(list.some(P => e18(P) > 100)).toBe(true)
    for (const P of [...R.coffee, R.hax]) expect(e18(P)).toBe(0)
  })
  test('no gaps in the routes over it, and on the right of it', () => {
    const line = motorwayOf(M.L.net.roads).lines[0].line
    for (const P of [...R.lastbil, ...R.lastbilHem, ...R.buss, ...R.bussHem, R.ville.out, R.ville.back]) for (let i = 1; i < P.n - 1; i++) {
      if (P.ids[i] !== 'e18') continue
      expect(Math.hypot(P.x[i] - P.x[i - 1], P.z[i] - P.z[i - 1])).toBeLessThan(6)
      if (i % 20) continue
      let b = 0, bd = Infinity
      line.forEach((p, k) => { const d = Math.hypot(p[0] - P.x[i], p[1] - P.z[i]); if (d < bd) { bd = d; b = k } })
      const dx = P.x[i + 1] - P.x[i - 1], dz = P.z[i + 1] - P.z[i - 1]
      expect(dx * (P.z[i] - line[b][1]) - dz * (P.x[i] - line[b][0])).toBeGreaterThan(0)
    }
  })
  test('a dump truck that takes it has a way home of its own, from the yard to the same tip', () => {
    const Q = Object.values(R.dumpers).filter(P => e18(P) > 0)
    expect(Q.length).toBeGreaterThan(0)
    for (const P of Q) {
      expect(P.hem?.isHem).toBe(true)
      for (const s of [0, 1]) { const a = P.at(s * P.len), b = P.hem.at(s * P.hem.len).slice(); expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(4) }
    }
  })
  test('a path turned round is the same one from its other end', () => {
    const P = R.lastbil[0], Q = turned(P)
    expect(Q.len).toBeCloseTo(P.len, 1)
    const a = P.at(100).slice(), b = Q.at(Q.len - 100)
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(.1)
    expect(Q.laneAt(Q.len - 100)).toBeCloseTo(P.laneAt(100), 2)
  })
})

describe('driving it', () => {
  // (the clock the map's own timers read, set by hand: Ville's trip)
  const real = performance.now
  let V, clk = 0
  beforeAll(() => { V = mainBoard({ on: mainMap() }).vehicles; performance.now = () => clk * 1000 })
  afterAll(() => { performance.now = real; V.trucks.set(0) })
  test('the tankers reach their top speed', () => {
    V.trucks.set(14)
    const last = new Map(), seen = []
    for (let t = 0; t < 240; t += .1) {
      clk = t; V.update(t, .1, false, 0)
      for (const v of V.trucks.list) { const p = v.obj.position, q = last.get(v); last.set(v, [p.x, p.z]); if (q) seen.push(Math.hypot(p.x - q[0], p.z - q[1]) / .1 * 3.6 * 1.35) }
    }
    expect(seen.filter(v => v > VEHICLE_MAX.lastbil * .95).length).toBeGreaterThan(seen.length * .02)
  }, 60000)
  test('the cars see how fast a tanker goes (to follow it, not stop behind it)', () => {
    const last = new Map(), pairs = []
    for (let t = 240; t < 270; t += .1) {
      clk = t; V.update(t, .1, false, 0)
      for (const m of V.debugMovers()) {
        if (!V.trucks.list.includes(m.ref)) continue
        const q = last.get(m.ref)
        if (q) pairs.push([Math.hypot(m.x - q[0], m.z - q[1]) / .1, m.v])
        last.set(m.ref, [m.x, m.z])
      }
    }
    const moving = pairs.filter(([d]) => d > 5)
    expect(moving.length).toBeGreaterThan(20)
    for (const [d, v] of moving) expect(Math.abs(d - v)).toBeLessThan(.01)
    // (and debug mode's tags and readout show it: debugList's speed, the same)
    const tankers = V.debugList(true).filter(i => i.kind === 'lastbil')
    expect(tankers.length).toBeGreaterThan(0)
    for (const i of tankers) expect(i.speed).toBe(V.trucks.list.find(v => i.x === v.obj.position.x && i.z === v.obj.position.z).obj.userData.mv)
    expect(tankers.some(i => i.speed > 5)).toBe(true)
  }, 60000)
  test('Ville drives out and home again, about 140 at most, without a jump', () => {
    const t0 = clk, o = () => V.all.find(q => q.userData.kind === 'ville'), legs = []
    V.ville.set(60, 60)
    let q = null, top = 0
    for (let t = t0; t < t0 + 400; t += .1) {
      clk = t; if (t > t0 + 60) V.ville.set(null)
      V.update(t, .1, false, 0)
      const v = o()
      if (!v.visible) { q = null; continue }
      if (legs.at(-1) !== v.userData.out) { legs.push(v.userData.out); q = null }
      if (q) top = Math.max(top, Math.hypot(v.position.x - q[0], v.position.z - q[1]) / .1 * 3.6 * 1.35)
      q = [v.position.x, v.position.z]
    }
    expect(legs).toEqual([true, false])
    expect(o().visible).toBe(false)
    // (a little more while he swings out to pass)
    expect(top).toBeGreaterThan(120); expect(top).toBeLessThan(175)
  }, 60000)
  test('Ville drives against red lights', () => {
    const R = mainRoutes(), Li = V.debugLights(), o = () => V.all.find(q => q.userData.kind === 'ville')
    expect(Li.onPath(R.ville.out).length).toBeGreaterThan(0)
    let reds = 0, near = null
    for (let trip = 0; trip < 5 && reds < 3; trip++) {
      const t0 = clk += 1
      V.ville.set(60, 60)
      for (let t = t0; t < t0 + 260 && reds < 3; t += .1) {
        clk = t; if (t > t0 + 60) V.ville.set(null)
        V.update(t, .1, false, 0)
        const v = o()
        if (!v.visible) continue
        const P = v.userData.out ? R.ville.out : R.ville.back
        const X = Li.onPath(P).find(X => { const q = P.at(X.s); return Math.hypot(v.position.x - q[0], v.position.z - q[2]) < 5 })
        // (into the junction, at red for the way he comes)
        if (X && X !== near && Li.state(X.light, X.phase(1)) === 'r') reds++
        near = X
      }
    }
    expect(reds).toBeGreaterThan(2)
  }, 120000)
})
