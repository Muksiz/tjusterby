// The traffic islands (liikenteenjakaja) in the mouths of the widest junctions: a kerbed drop on the middle line of a road
// where it comes out on a bigger one, blunt towards the junction and running out to a point along the road, with a
// keep-right sign at each end. Listed by hand (ISLANDS). The lanes either side swing out round it (laneBy): the cars'
// (traffic.js) and the trucks' and buses' (infra.js). roadmesh.js draws them. No DOM, no three.js.
import { fromNode, lenOf, pointAt, segsAt, nearestOn, unit } from './roadgraph.js'
import { clamp, lerp, smooth } from './geo.js'

// at: the junction where the import has it (junctiontune.js moves some); arm: a place on the road the island is on;
// from, to: how far out along it from the junction's middle the island begins and ends; w: its width at its blunt end
export const ISLANDS = {
  main: [
    { at: [2697, 533], arm: [2691, 523], from: 10, to: 18, w: 1.4 }, // K24, Karhukorpivägen
    { at: [2697, 533], arm: [2710, 535], from: 9, to: 16, w: 1.4 }, // K24, Björkdalsvägen
    { at: [2227, 1185], arm: [2239, 1183], from: 9.5, to: 16, w: 1.3 }, // K42, Brännängsvägen
    { at: [2172, 776], arm: [2183, 782], from: 13, to: 20, w: 1.2 }, // K20, Ebbovägen
    { at: [-200, 1353], arm: [-201, 1341], from: 11, to: 19.5, w: 1.4 }, // K37, Norra Boxvägen
  ],
}
const NEAR = 4, ARM_NEAR = 6
export const POINT = .5                // its width at its thin end
const SIDE = 1.6                // from its kerb to the middle of the lane beside it: half a truck, and some room
const LEAD = 6                  // how far before and past it the lanes swing out and back

// the islands of network N as its roads are now: [{ nid, seg (its id), P (the road's line from the junction out), from, to,
// w }]; one whose junction or road is gone, or too short for it, is left out
export function islandsOf(N, table = ISLANDS) {
  const out = []
  for (const isle of table[N.board] ?? []) {
    let nd = null, bd = NEAR
    for (const n of Object.values(N.nodes)) { const [x, z] = n.from ?? [n.x, n.z], d = Math.hypot(x - isle.at[0], z - isle.at[1]); if (d < bd) { bd = d; nd = n } }
    if (nd?.kind !== 'plain') continue
    const arms = segsAt(N, nd.id)
    if (arms.length < 3) continue
    const [arm] = arms.map(s => ({ s, d: nearestOn(s.pts, isle.arm).d })).sort((a, b) => a.d - b.d)
    if (arm.d > ARM_NEAR || lenOf(arm.s.pts) < isle.to + 2 * LEAD) continue
    out.push({ nid: nd.id, seg: arm.s.id, P: fromNode(arm.s, nd.id), from: isle.from, to: isle.to, w: isle.w })
  }
  return out
}

// how wide an island is, half of it, u out from the junction's middle (0 before and past it)
export function halfAt(isle, u) {
  const r = isle.w / 2
  if (u < isle.from || u > isle.to) return 0
  if (u < isle.from + r) return Math.sqrt(Math.max(0, r * r - (isle.from + r - u) ** 2))
  const t = POINT / 2, end = isle.to - t
  return u > end ? Math.sqrt(Math.max(0, t * t - (u - end) ** 2)) : lerp(r, t, (u - isle.from - r) / (end - isle.from - r))
}

// how far out along the road its kerb has its points, closer together where it rounds its ends
export function usOf(isle) {
  const r = isle.w / 2, us = []
  for (let k = 0; k <= 6; k++) us.push(isle.from + r * (1 - Math.cos(k / 6 * Math.PI / 2)))
  for (let u = isle.from + r + 1.2; u < isle.to - POINT; u += 1.2) us.push(u)
  for (let k = 0; k <= 3; k++) us.push(isle.to - POINT / 2 + POINT / 2 * Math.sin(k / 3 * Math.PI / 2))
  return us
}
// its kerb as a ring of points [x, z, y], round the blunt end, out along one side and back along the other
export function kerbOf(isle) {
  const us = usOf(isle)
  const side = sg => us.map(u => { const { p, d } = wayAt(isle, u), h = halfAt(isle, u) * sg; return [p[0] - d[1] * h, p[1] + d[0] * h, p[2]] })
  return [...side(1), ...side(-1).slice(1, -1).reverse()]
}
// the road's middle u out ([x, z, y]) and the way out along it there
export function wayAt({ P }, u) {
  const a = pointAt(P, Math.max(0, u - 1)), b = pointAt(P, u + 1)
  return { p: pointAt(P, u), d: unit(b[0] - a[0], b[1] - a[1]) }
}

// How far out from a road's middle the lane runs at (x, z), a place on its line: lane, or further where one of isles (that
// road's islands) stands
export function laneBy(isles, lane, x, z) {
  let out = lane
  for (const isle of isles) {
    const o = nearestOn(isle.P, [x, z])
    if (o.d > 1 || o.s > isle.to + LEAD || o.s < isle.from - LEAD) continue
    const r = isle.w / 2, inner = clamp(o.s, isle.from + r, isle.to - POINT / 2)
    const want = halfAt(isle, inner) + SIDE, k = smooth(0, LEAD, o.s < isle.from ? o.s - isle.from + LEAD : isle.to + LEAD - o.s)
    out = Math.max(out, lerp(lane, want, Math.min(1, k)))
  }
  return out
}
// whether the way from p to q (points of the road's line) comes by one of isles
export const nearIsle = (isles, p, q) => isles.some(i => { const o = [p, q].map(v => nearestOn(i.P, v)), s = o.map(v => v.s); return Math.min(o[0].d, o[1].d) < 1 && Math.min(...s) < i.to + LEAD && Math.max(...s) > i.from - LEAD })
