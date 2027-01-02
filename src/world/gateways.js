// Car parks that open straight on to a street, by a way in through the kerb (cityaprons.js draws it), not at the end of a
// road of their own (lots.js): the cars' network (roadgraph.js streetNet) gets a short road there all the same, never
// drawn, from the street's middle in to the lot, so they turn in, park and give way as at the others (traffic.js).
// No DOM, no three.js (tests/gateways.test.js).
import { KUNGS_LOT, KUNGS_MEET, SNIGEL_PUMPS, SNIGEL_MEET, SNIGEL_TANK, SITES, ROAD_UP } from './land.js'

// how far out from its lot a way in looks for its street
const REACH = 22

// The ways in on this map: { id, lots, at, gate: [x, z] in the lot's frame, in the middle of its front there (the street
// lies towards +z), inside: how far in from there the lot's own ways (plan) begin, y: how high the lot is, lane: how far
// from its middle the cars keep }. ground(x, z): the ground as drawn
export function gatesOf(ground) {
  const out = [], y = p => ground(...p) + ROAD_UP
  if (SITES.kungsGate) out.push({ id: 'Kungsportens parkering', lots: [KUNGS_LOT, KUNGS_MEET], at: KUNGS_LOT.at, gate: [SITES.kungsGate[0], 13.9], inside: 3, y: y(SITES.kungsporten), lane: SITES.kungsGate[1] / 2 })
  if (SITES.snigelGates) out.push({ id: 'Snigels infart', lots: [SNIGEL_PUMPS, SNIGEL_MEET], at: SNIGEL_PUMPS.at, gate: [SITES.snigelGates[0], SNIGEL_TANK.lot[3]], inside: 2, y: y(SITES.snigel), lane: 1.6 })
  return out
}

// Each gate's road on net (streetNet's): its line from the street's middle in to the lot, [x, z] points with y. None where no street lies before it. Returns [{ id, lots, line, lane, w }] (roadgraph.js addWays)
export function gateWays(net, gates) {
  return gates.flatMap(g => {
    const [gx, gz] = g.gate, on = t => g.at(gx, gz + t)
    let hit = null
    for (let t = 0; t <= REACH; t += .25) {
      const p = on(t)
      for (const r of net.roads) {
        const [x0, z0, x1, z1] = r.box
        if (r.kind !== 'road' || p[0] < x0 - 9 || p[0] > x1 + 9 || p[1] < z0 - 9 || p[1] > z1 + 9) continue
        const d = net.project(r.id, ...p).d
        if (d < r.w / 2 && (!hit || (r === hit.r && d < hit.d))) hit = { r, d, t }
      }
      if (hit && t > hit.t + 1) break
    }
    if (!hit) return []
    const { r } = hit, q = net.project(r.id, ...on(hit.t)), a = r.line[q.i], b = r.line[Math.min(q.i + 1, r.line.length - 1)]
    const mid = [a[0] + (b[0] - a[0]) * q.u, a[1] + (b[1] - a[1]) * q.u], pt = (p, y) => Object.assign([p[0], p[1]], { y })
    const edge = on(Math.max(.1, hit.t - r.w / 2))
    // (as the way in is drawn: eased from the road's height to the lot's, cityaprons.js)
    const y0 = net.surfaceY(r.id, ...edge), slope = [.8, .6, .4, .2].map(k => pt([on(0)[0] + (edge[0] - on(0)[0]) * k, on(0)[1] + (edge[1] - on(0)[1]) * k], g.y + (y0 - g.y) * k * k * (3 - 2 * k)))
    return [{ id: g.id, lots: g.lots, lane: g.lane, w: g.lane * 4, line: [pt(mid, net.yOn(r.id, ...mid)), pt(edge, y0), ...slope, pt(on(0), g.y), pt(on(-g.inside), g.y)] }]
  })
}
