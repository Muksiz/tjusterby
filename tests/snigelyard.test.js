// Snigel's yard (land.js SNIGEL_YARD, sites.js snigel): asphalt lanes with grass between them, the shop in the middle of
// the tankers' loop, the canopy towards the raggare's bays (SNIGEL_PUMPS.X). Every way across the lot (the cars to the
// pumps, the raggare to their bays, the tankers in and round their loop, as fleet.js lays them) stays on the asphalt,
// and a tanker's trailer (steered by its axles, vehicles.js articulate) never cuts over the shop's grass. All in the
// lot's own frame, no map needed.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import { articulate } from '../src/world/vehicles.js'
import { lastbil, KINGPIN } from '../src/assets/vehicles/tanker.js'
import { Path, sampleCurve } from '../src/world/geo.js'
import { radiusAt } from '../src/world/corners.js'
import { SNIGEL_TANK as T, SNIGEL_PUMPS, SNIGEL_MEET, SNIGEL_YARD as Y, snigelTankWays, snigelGateWays } from '../src/world/land.js'
import { TYPES } from '../src/world/roadgraph.js'

const K = .7
// how far a point is inside an island (> 0) or outside it (< 0): the rectangles and the shop's disc
const inside = ([x, z]) => Math.max(
  ...Y.grass.map(([x0, x1, z0, z1]) => Math.min(x - x0, x1 - x, z - z0, z1 - z)),
  Y.disc - Math.hypot(x - Y.shop.c[0], z - Y.shop.c[1]))
// (off the lot's west, back or front edge: at its east end the ways go on onto Snigels infart)
const offAsphalt = ([x, z]) => { const [x0, , z0, z1] = T.lot; return Math.min(x - x0, z - z0, z1 - z) < 0 }

// the tankers' ways in the lot (fleet.js inn and outt, without their ends on the street)
const { c: [cx, cz], r: rr } = T.round
const arc = Array.from({ length: 17 }, (_, i) => [cx + Math.cos(-Math.PI * i / 16) * rr, cz + Math.sin(-Math.PI * i / 16) * rr])
const W = snigelTankWays()
const tankIn = [...W.inn, [-9, T.inZ], [-12.8, T.inZ - .8], [-15.6, 8.8], [-16.8, 5], T.park]
const tankOut = [T.park, ...arc.slice(1), [cx - rr, 7.5], [cx - rr + .6, 12.5], [cx - rr + 3, 16.4], [cx - rr + 8, T.outZ], ...W.out]
// (in, backing out of the bay, out: each its own curve, as they are driven)
const lane = plan => {
  const xz = ps => ps.map(p => [p[0], p[1]]), back = plan.back ? [plan.inn.at(-1), ...plan.back] : null
  return [plan.inn, back, [(back ?? plan.inn).at(-1), ...plan.out]].filter(Boolean).flatMap(ps => sampleCurve(xz(ps), .5))
}

// a tanker driven along a polyline: the corners of its trailer's tank (the kingpin to a little past its axle) at each step
function sweep(pts) {
  const o = lastbil(0); o.base = K; o.scale.setScalar(K)
  const P = new Path(sampleCurve(pts, 1).map(p => [p[0], p[1]])); P.laneAt = () => 0
  const out = []
  for (let s = 0; s <= P.len; s += .25) {
    const a = P.at(s), d = P.dir(s)
    o.position.set(a[0], 0, a[2]); o.rotation.y = Math.atan2(-d[1], d[0])
    articulate(o, { P, s, dir: 1, m: 1 })
    const { T: ax } = o.userData.rig, y = o.rotation.y
    const h = [o.position.x + Math.cos(y) * KINGPIN * K, o.position.z - Math.sin(y) * KINGPIN * K]
    const ux = h[0] - ax[0], uz = h[1] - ax[1], ul = Math.hypot(ux, uz), fx = ux / ul, fz = uz / ul, w = 1.25 * K
    const back = [ax[0] - fx * 1.5 * K, ax[1] - fz * 1.5 * K]
    for (const [px, pz] of [h, back]) for (const sd of [-1, 1]) out.push([px - fz * w * sd, pz + fx * w * sd])
    out.push(ax)
  }
  return out
}

describe("Snigel's yard", () => {
  test('the cars, the raggare and the tankers keep to the asphalt, clear of the grass', () => {
    const ways = [...SNIGEL_PUMPS.free.map(k => lane(SNIGEL_PUMPS.plan(k))), ...SNIGEL_MEET.bays.map(k => lane(SNIGEL_MEET.plan(k))),
      sampleCurve(tankIn, .5), sampleCurve(tankOut, .5)]
    for (const w of ways) for (const p of w) {
      // (a car's half width clear of every island)
      expect(inside(p)).toBeLessThan(-1)
      expect(offAsphalt(p)).toBe(false)
    }
  })
  test("a tanker's trailer, cutting inside its loop, stays off the shop's grass and the other islands", () => {
    const pts = [...sweep(tankIn), ...sweep(tankOut)]
    const near = Math.min(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)))
    expect(near).toBeGreaterThan(Y.disc)
    // (nor over any other island)
    for (const p of pts) expect(inside(p)).toBeLessThan(0)
    // and the shop well inside its disc
    const [w, d] = Y.shop.size
    expect(Math.hypot(w / 2 + .2, d / 2 + .2)).toBeLessThan(Y.disc - .3)
  })
  test('the tankers turn in off Snigels infart and out onto it in long curves, never tighter than 7.5', () => {
    for (const w of [W.inn, W.out]) for (let i = 1; i < w.length - 1; i++) expect(radiusAt(w, i)).toBeGreaterThan(7.5)
    // (each from the street's own lane: in off the near one, out onto the far one, TYPES.vag.lane either side of its middle)
    expect(Math.hypot(W.inn[0][0] - W.leave[0], W.inn[0][1] - W.leave[1])).toBeCloseTo(TYPES.vag.lane, 5)
    expect(Math.hypot(W.out.at(-1)[0] - W.join[0], W.out.at(-1)[1] - W.join[1])).toBeCloseTo(TYPES.vag.lane, 5)
  })
  test("between the lot and Snigels infart a tanker takes no more room than on the road: the apron is the road's width (#316)", () => {
    const [e, o] = T.road, l = Math.hypot(o[0] - e[0], o[1] - e[1]), u = [(o[0] - e[0]) / l, (o[1] - e[1]) / l]
    const off = ([x, z]) => Math.abs((x - e[0]) * -u[1] + (z - e[1]) * u[0])
    const lane = (x, side) => { const t = (x - e[0]) / u[0]; return [e[0] + u[0] * t - u[1] * TYPES.vag.lane * side, e[1] + u[1] * t + u[0] * TYPES.vag.lane * side] }
    // (each from or on to the street a way along it, as driven; the street's own: a tanker in its lane on the straight)
    const road = Math.max(...sweep([lane(60, -1), lane(30, -1)]).map(off))
    const sin = sweep([lane(T.leave + 25, -1), ...W.inn]).filter(p => p[0] < 40), pts = [...sin, ...sweep([...W.out, lane(T.join + 25, 1)]).filter(p => p[0] < 40)], inN = sin.length
    // (going in, no wider than on the road past the rounded corners, and within them in them; coming out, the trailer
    // still swinging in behind the cab as it straightens up in the far lane takes a little more, no more than 1.2)
    const allow = p => { const a = p[0] - T.lot[1], F = T.fillet; return road + (a < F ? F - Math.sqrt(F * F - (F - a) ** 2) : 0) }
    for (const p of pts.slice(0, inN)) if (p[0] > T.lot[1]) expect(off(p)).toBeLessThan(allow(p) + .05)
    for (const p of pts.slice(inN)) if (p[0] > T.lot[1]) expect(off(p)).toBeLessThan(allow(p) + 1.2)
  })
  test("the apron's mouth flares the same either side of Snigels infart: the way out mirrored about its middle", () => {
    const [e, o] = T.road, l = Math.hypot(o[0] - e[0], o[1] - e[1]), u = [(o[0] - e[0]) / l, (o[1] - e[1]) / l]
    const off = ([x, z]) => (x - e[0]) * -u[1] + (z - e[1]) * u[0], along = ([x, z]) => (x - e[0]) * u[0] + (z - e[1]) * u[1]
    expect(W.flare.length).toBe(W.out.length)
    W.out.forEach((p, i) => { expect(off(W.flare[i])).toBeCloseTo(-off(p), 6); expect(along(W.flare[i])).toBeCloseTo(along(p), 6) })
    // (and it stays clear of the price sign and the grass island on that side, past the lot's edge)
    for (const p of W.flare) if (p[0] > T.lot[1]) expect(inside(p)).toBeLessThan(-1)
  })
  test('the canopy stands clear of the tankers: east of where they stand at the lids', () => {
    // (the roof 17 wide over the islands; a tanker at T.park, 2.6 wide at full size)
    expect(SNIGEL_PUMPS.X - 8.5).toBeGreaterThan(T.park[0] + 1.3 * K + 1.5)
  })
})

describe('along a street, with a way in at each end of its front', () => {
  // (the street a little askew, 31 out, as Harabackagatan runs past the new Borgå's Snigel)
  const line = Array.from({ length: 60 }, (_, i) => [50 - i * 2, 31 + i * .05]), gates = [7, -37.5], G = snigelGateWays(line, gates)
  const streetAt = x => 31 + (50 - x) / 2 * .05, off = TYPES.vag.lane
  test('the tankers turn in from the near lane and out onto the far one, in long curves', () => {
    expect(G.inn[0][1]).toBeCloseTo(streetAt(G.inn[0][0]) - off, 1)
    expect(G.out.at(-1)[1]).toBeCloseTo(streetAt(G.out.at(-1)[0]) + off, 1)
    for (const w of [G.inn, G.out]) for (let i = 1; i < w.length - 1; i++) expect(radiusAt(w, i)).toBeGreaterThan(7.5)
  })
  test('through the ways in, not over the grass between them', () => {
    const [front, kerb] = [T.lot[3], 31 - TYPES.vag.w / 2]
    G.inn.forEach(p => { if (p[1] > front && p[1] < kerb - 2) expect(Math.abs(p[0] - gates[0])).toBeLessThan(4.2) })
    G.out.forEach(p => { if (p[1] > front && p[1] < kerb - 2) expect(Math.abs(p[0] - gates[1])).toBeLessThan(4.2) })
    expect(G.inn.at(-1)[1]).toBeCloseTo(T.inZ, 5)
  })
  test('whichever way round the street is drawn', () => {
    const H = snigelGateWays([...line].reverse(), gates)
    H.inn.forEach((p, i) => { expect(p[0]).toBeCloseTo(G.inn[i][0], 5); expect(p[1]).toBeCloseTo(G.inn[i][1], 5) })
  })
})
