// Headless tests for the trips' queue costs (src/world/traffic.js congest) on the main map: the cars standing in a
// queue up to a junction make the way in there cost more to a trip, slowly, capped, and the plans take it up only when
// it has moved enough and not too often (so the trips can't swing from one road to another and back). Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { traffic, QUEUE_COST, QUEUE_CAP, QUEUE_TAU, QUEUE_MOVE, QUEUE_REPLAN } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'
import { mainMap, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const { L } = mainMap()
const T = () => traffic(L.net, new Set(), L.map.parks, () => new Map(), [], { trips: true })
// each junction a tour passes, with the road and the way it comes in on: [road id, node, dir]
const ways = P => P.nodes.map(J => { const i = P.index(Math.max(0, J.sIn - 1)); return [P.rid[i], J.node, P.rdir[i]] })
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]
const key = ([id, node, dir]) => id + '|' + L.net.graph.roads[id].stops.findIndex(t => t.node === node) + '|' + dir

describe('queue costs', () => {
  test('follow the queue slowly (QUEUE_TAU), up to its size, never past QUEUE_CAP, and go when it does', () => {
    const tr = T(), P = tr.anywhere('road', rng(4)), w = ways(P).find(x => x[1].nid), k = key(w)
    const q = n => Array.from({ length: n }, () => w)
    // (one look at 5 cars: a little of their cost, not all of it)
    tr.congest(q(5), 3)
    expect(tr.delays.get(k)).toBeCloseTo(5 * QUEUE_COST * (1 - Math.exp(-3 / QUEUE_TAU)), 5)
    // (standing there long: about all of it)
    for (let i = 0; i < 100; i++) tr.congest(q(5), 3)
    expect(tr.delays.get(k)).toBeCloseTo(5 * QUEUE_COST, 0)
    // (a queue longer than the cap's worth: the cap)
    for (let i = 0; i < 100; i++) tr.congest(q(100), 3)
    expect(tr.delays.get(k)).toBeLessThanOrEqual(QUEUE_CAP)
    expect(tr.delays.get(k)).toBeGreaterThan(QUEUE_CAP * .99)
    // (gone: the cost goes too, in the end entirely)
    for (let i = 0; i < 200; i++) tr.congest([], 3)
    expect(tr.delays.has(k)).toBe(false)
  })

  test('the plans take the costs up only when they have moved by QUEUE_MOVE, and not within QUEUE_REPLAN of the last time', () => {
    const tr = T(), P = tr.anywhere('road', rng(5)), w = ways(P).find(x => x[1].nid)
    const q = n => Array.from({ length: n }, () => w)
    // (a first queue, big enough: taken up)
    let first = -1
    for (let i = 0; i < 40 && first < 0; i++) if (tr.congest(q(10), 3)) first = i
    expect(first).toBeGreaterThanOrEqual(0)
    expect(tr.planned.get(key(w))).toBeGreaterThan(QUEUE_MOVE / 2)
    // (the same queue on and on: the cost settles, and the plans soon stop being worked out again)
    let later = 0
    for (let i = 0; i < 200; i++) if (tr.congest(q(10), 3)) later++
    expect(later).toBeLessThan(10)
    // (never twice within QUEUE_REPLAN, however much the queues jump about)
    let last = -Infinity, t = 0, tooSoon = 0
    for (let i = 0; i < 200; i++) { t += 3; if (tr.congest(q(i % 2 ? 0 : 60), 3)) { if (t - last < QUEUE_REPLAN) tooSoon++; last = t } }
    expect(tooSoon).toBe(0)
  })

  test('a trip planned after a long queue goes round it where there is another way, and keeps to it where there is none', () => {
    // trips across town; for each junction on the way (not the first or last), a long queue in the way it comes in:
    // the same trip planned again
    const base = T(), r = rng(7), trips = []
    for (let i = 0; i < 300 && trips.length < 12; i++) { const P = base.anywhere('road', r); if (P.trip === 'node' && P.reached && P.nodes.length >= 6) trips.push(P) }
    let round = 0, kept = 0
    for (const P of trips) {
      const [id, s, dir] = [P.rid[0], P.startS, P.startDir], goal = P.tripTo
      const W = ways(P).filter(x => x[1].nid && x[1] !== goal).slice(1, -1)
      for (const w of W.slice(0, 4)) {
        const tr = T(), again = tr.from(id, s, dir, rng(1), goal)
        if (!ways(again).some(x => same(x, w))) continue // (it went another way anyway: no matter)
        for (let i = 0; i < 100; i++) tr.congest(Array.from({ length: 30 }, () => w), 3)
        const Q = tr.from(id, s, dir, rng(1), goal)
        expect(Q.reached).toBe(true)
        if (ways(Q).some(x => same(x, w))) kept++; else round++
      }
    }
    // (both happen: round where another way costs less than the queue's cap more, through where none does)
    expect(round).toBeGreaterThan(0)
    expect(kept).toBeGreaterThan(0)
  })

  test('the cars report their queues: one put up to a lit junction from its side road shows as its way in', () => {
    const B = mainBoard({ on: mainMap() }), V = B.vehicles, l = V.lightsList().find(x => x.side.length && x.main.length)
    const ids = V.debugQueue(l.side[0], l.main[0], 15)
    expect(ids.length).toBeGreaterThan(5)
    for (let i = 0; i < 100; i++) V.update(i * .1, .1, false, 0)
    expect([...V.debugQueues().delays.keys()].some(k => k.startsWith(l.side[0] + '|'))).toBe(true)
  })
})
