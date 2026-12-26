// Sköldvik oil refinery on the map (issue #178, reworked): its plan (world/refineryplan.js, in the map's own
// coordinates) fitted to the ground. The fenced site is levelled to one graded pad, hills left between what stands there, eased back to the ground round
// it (but never raised out of the sea); Hamnvägen ends at its gate (closeRefineryRoad), so no car drives in; no house
// stands within HOUSE_CLEAR of the fence; and it gives the clearance boxes for the trees, the houses and the road tool,
// the staff car park outside the gate, and the fences over the shore on either side of the jetty. No DOM, no three.js.
import {
  FENCE, GATE, HOUSE_CLEAR, STAFF, CRUDE, PRODUCT, TANKS, BUNDS, SPHERES, BULLETS, UNITS, PROCESS, CONTROL, BUILDINGS, STOP_OUT, STAFF_LOT, YARD, STAFF_CARS, SHORE_FENCES, WINGS, PILLAR, FLAGS, STAFF_SIGN, YARD_LAMPS, onYard,
  FLARE, FLARES, STACKS, RACKS, RACK_W, MASTS, COOLERS, VAPOUR, PUMPS, footprints as planFootprints, rackRuns, workerSpots, inFence, fenceRuns,
} from './refineryplan.js'
import { hillAt } from './refinerygreen.js'
import { lerp, smooth } from './geo.js'
import { splitSeg, nearestOn } from './roadgraph.js'

// the pad: flat to REF_PAD outside the fence, easing back to the natural ground over REF_BLEND
export const REF_PAD = 3
export const REF_BLEND = 14
// Entrance sign clearance radius (assets/buildings/refinery.js SIGN_W = 18)
export const SIGN_CLEAR = 12

// how far (x, z) is from what is paved before the gate (0 on it)
const yardDist = (x, z) => YARD.reduce((d, [x0, z0, x1, z1]) => Math.min(d, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))), Infinity)
// how far (x, z) is from the polygon P's edge (0 inside it)
function polyDist(x, z, P) {
  let d = Infinity
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    const u = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0
    d = Math.min(d, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u))
  }
  return d
}

// a parked car's length and width
const CAR_L = 3.4, CAR_W = 1.5

// The refinery as the map has it.
// holes: gaps cut in its fence (refineryplan.js fenceRuns)
export function planRefinery({ holes = [] } = {}) {
  const staff = [...STAFF]
  const staffRect = [...STAFF_LOT]
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const [x, z] of FENCE) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z) }
  const box = [x0, z0, x1, z1]
  // how far from the site (0 inside the fence)
  const distToPlant = (x, z) => inFence(x, z) ? 0 : polyDist(x, z, FENCE)
  // on the site, or within margin of its fence (or of what is paved before its gate)
  const onRefinery = (x, z, margin = 0) => {
    if (onYard(x, z, margin)) return true
    if (x < x0 - margin || x > x1 + margin || z < z0 - margin || z > z1 + margin) return false
    return distToPlant(x, z) <= margin
  }
  const allFootprints = [...planFootprints(), { kind: 'staff', rect: staffRect }]
  // the workers where they stand
  const workers = heightAt => workerSpots(heightAt)
  // Clearance entries ({ x, z, w, d }) for houseGrid (trees, houses, the road tool's L.nearSite): the fenced site in
  // squares (refinery: true; the trees have refinerygreen.js growFree there instead), the staff car park and the sign
  function clearances(signPos = null, signA = null) {
    const out = [], C = 12
    for (let x = x0 - C; x <= x1 + C; x += C) for (let z = z0 - C; z <= z1 + C; z += C) {
      if (distToPlant(x, z) <= C * .75) out.push({ x, z, w: C + 2, d: C + 2, refinery: true })
    }
    out.push({ x: (staffRect[0] + staffRect[2]) / 2, z: (staffRect[1] + staffRect[3]) / 2, w: staffRect[2] - staffRect[0] + 2, d: staffRect[3] - staffRect[1] + 2 })
    // (and the fences over the shore)
    for (const [a, b] of SHORE_FENCES) for (let k = 0, n = Math.ceil(Math.abs(b[0] - a[0]) / 3); k <= n; k++) out.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, w: 3, d: 3 })
    if (signPos) {
      if (signA != null) {
        const ux = Math.cos(signA), uz = -Math.sin(signA), s = 3.5 * 1.42
        for (const u of [-6, 0, 6]) out.push({ x: signPos[0] + u * ux, z: signPos[1] + u * uz, w: s, d: s })
      } else out.push({ x: signPos[0], z: signPos[1], w: SIGN_CLEAR * 1.42, d: SIGN_CLEAR * 1.42 })
    }
    return out
  }
  // Nobody comes in here in first person, on foot or driving, whatever pushes them: walk.js asks it of every step, as of the
  // map's edge. (What the refinery is like inside is a level of its own, entered by the hole in the fence: story/drive.js)
  const shut = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && inFence(x, z)
  // what blocks the way in first person: everything standing, the fence (in short pieces), the ones over the shore, and
  // what can't be seen across the gate's gap. A hole is shut a little way in, so that one can step into it and no further
  function solids() {
    const out = allFootprints.filter(f => f.kind !== 'staff').map(f => f.rect
      ? { x: (f.rect[0] + f.rect[2]) / 2, z: (f.rect[1] + f.rect[3]) / 2, w: f.rect[2] - f.rect[0], d: f.rect[3] - f.rect[1], a: 0 }
      : { x: f.x, z: f.z, r: f.r })
    const wall = ([a, b], t = .4) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 8)), ang = -Math.atan2(b[1] - a[1], b[0] - a[0])
      for (let k = 0; k < n; k++) {
        const u = (k + .5) / n
        out.push({ x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, w: len / n + .2, d: t, a: ang })
      }
    }
    for (const r of [...fenceRuns(holes), ...SHORE_FENCES]) wall(r)
    // (past the ends of the fence behind it)
    wall([[GATE.x - STOP_OUT, GATE.z0 - 1], [GATE.x - STOP_OUT, GATE.z1 + 1]])
    // before the gate: its pillars, the flagpoles and lamp posts, and the car park's sign and cars
    for (const [, z] of WINGS) out.push({ x: GATE.x, z, w: PILLAR, d: PILLAR, a: 0 })
    for (const [x, z] of [...FLAGS, STAFF_SIGN, ...YARD_LAMPS]) out.push({ x, z, r: .15 })
    for (const c of STAFF_CARS) out.push({ x: c.x, z: c.z, w: CAR_L, d: CAR_W, a: c.a })
    for (const h of holes) {
      const [a, b] = FENCE.map((p, i) => [p, FENCE[(i + 1) % FENCE.length]]).reduce((m, e) => polyDist(h.x, h.z, e) < polyDist(h.x, h.z, m) ? e : m)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, w = h.w / 2 + .4
      // (in is to the right of the way round the fence)
      const x = h.x - uz * .5, z = h.z + ux * .5
      wall([[x - ux * w, z - uz * w], [x + ux * w, z + uz * w]])
    }
    return out
  }
  return {
    crude: CRUDE, product: PRODUCT, tanks: TANKS, bunds: BUNDS, spheres: SPHERES, bullets: BULLETS, units: UNITS,
    process: PROCESS, control: CONTROL, buildings: BUILDINGS, flare: FLARE, flares: FLARES, stacks: STACKS, racks: RACKS, masts: MASTS,
    coolers: COOLERS, vapour: VAPOUR, pumps: PUMPS, staff, staffRect, box, fence: FENCE, holes, gate: GATE, houseClear: HOUSE_CLEAR,
    footprints: () => allFootprints,
    distToPlant, onRefinery, inFence, onYard, shut, workers, clearances, solids,
  }
}

// Level the site, but for the hills on its green ground (refinerygreen.js hillAt), and what is paved before its gate: flat at the mean height of the ground inside the fence (at least REF_MIN over the sea) to
// REF_PAD out from it, easing back to the natural ground over REF_BLEND; never raised where the ground is under the sea.
export const REF_MIN = 2
export function levelRefinery(natural, plan = planRefinery()) {
  const [x0, z0, x1, z1] = plan.box
  let sum = 0, n = 0
  for (let x = x0; x <= x1; x += 5) for (let z = z0; z <= z1; z += 5) {
    if (plan.inFence(x, z)) { const h = natural(x, z); if (h > 0) { sum += h; n++ } }
  }
  const refH = Math.max(REF_MIN, n ? sum / n : 4)
  const reach = REF_PAD + REF_BLEND
  const bx0 = Math.min(x0, STAFF_LOT[0]) - reach, bz0 = z0 - reach, bx1 = x1 + reach, bz1 = z1 + reach
  const height = (x, z) => {
    const h = natural(x, z)
    if (x < bx0 || x > bx1 || z < bz0 || z > bz1) return h
    const off = plan.distToPlant(x, z), d = off && Math.min(off, yardDist(x, z))
    if (d >= reach) return h
    if (off > 0 && h <= 0) return h
    if (d <= REF_PAD) return off > 0 ? refH : refH + hillAt(x, z)
    return lerp(refH, h, smooth(REF_PAD, reach, d))
  }
  return { height, refH }
}

// Hamnvägen ends at the refinery's gate: the network N's segment of it split just outside the gate (GATE.end) and the
// part inside the fence taken out, before the network is read (world/index.js, scripts/lib/mainmap.js). Returns the ids
// taken out (none if the map has no such road). y: the height its end is to have (the site's, levelled), eased to over the last
// of it (ROAD_EASE); left alone without
const ROAD_EASE = [6, 26]
export function closeRefineryRoad(N, y = null) {
  const [ex, ez] = GATE.end
  // (closed already, or no such road: nothing of it inside the fence)
  if (!Object.values(N.segs).some(s => s.street === 'Hamnvägen' && s.pts.some(p => inFence(p[0], p[1])))) return []
  let best = null
  for (const s of Object.values(N.segs)) {
    if (s.street !== 'Hamnvägen') continue
    const o = nearestOn(s.pts, [ex, ez])
    if (o.d < 6 && (!best || o.d < best.d)) best = { s, o }
  }
  if (!best) return []
  const node = splitSeg(N, best.s.id, best.o.s)
  const gone = []
  for (const s of Object.values(N.segs)) {
    if (s.a !== node.id && s.b !== node.id) continue
    // (the piece whose middle is inside the fence)
    const m = s.pts[s.pts.length >> 1]
    if (inFence(m[0], m[1])) gone.push(s)
  }
  for (const s of gone) {
    delete N.segs[s.id]
    const far = s.a === node.id ? s.b : s.a
    if (!Object.values(N.segs).some(o => o.a === far || o.b === far)) delete N.nodes[far]
  }
  // (the road's end, at the gate: a dead end, where the cars turn)
  N.nodes[node.id].kind = 'plain'
  if (y !== null) {
    node.y = y
    for (const s of Object.values(N.segs)) {
      if (s.a !== node.id && s.b !== node.id) continue
      const pts = s.a === node.id ? s.pts : [...s.pts].reverse()
      for (let i = 0, d = 0; i < pts.length && d < ROAD_EASE[1]; i++) {
        if (i) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
        pts[i][2] = lerp(y, pts[i][2], smooth(...ROAD_EASE, d))
      }
    }
  }
  return gone.map(s => s.id)
}

// The small roads and dirt tracks (lanes.js laneList: [{ kind, w, pts }]) cut where they enter the site: each lane's
// runs outside the fence (and `margin` beyond it), the parts inside dropped. Returns the new list
export function clipLanes(lanes, plan = planRefinery(), margin = 2) {
  const out = []
  for (const l of lanes) {
    let run = []
    const flush = () => { if (run.length > 1) out.push({ ...l, pts: run }); run = [] }
    for (const p of l.pts) {
      if (plan.onRefinery(p[0], p[1], margin)) flush()
      else run.push(p)
    }
    flush()
  }
  return out
}

// Orientation (rotation.y) for the "SKÖLDVIK OLJERAFFINADERI" entrance sign beside the nearest road:
// aligns the sign's long face mostly parallel to the road (angled slightly towards oncoming traffic) so its 18-unit
// width stays clear of the asphalt while reading clearly from both directions.
export function signAngle(pos, roads) {
  if (!pos || !roads?.length) return -.5
  const [sx, sz] = pos
  let best = null, bd = Infinity
  for (const r of roads) {
    const l = r.line
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
      const u = l2 ? Math.max(0, Math.min(1, ((sx - a[0]) * dx + (sz - a[1]) * dz) / l2)) : 0
      const px = a[0] + dx * u, pz = a[1] + dz * u, d = Math.hypot(sx - px, sz - pz)
      if (d < bd) { bd = d; best = { dx, dz, vx: sx - px, vz: sz - pz } }
    }
  }
  if (!best) return -.5
  // Local +x of signMesh is (cos a, -sin a), front +z is (sin a, cos a): align along road with front facing it
  let a = Math.atan2(-best.dz, best.dx)
  if (Math.sin(a) * best.vx + Math.cos(a) * best.vz > 0) a += Math.PI
  return a + .25
}

export { rackRuns, RACK_W, fenceRuns }
