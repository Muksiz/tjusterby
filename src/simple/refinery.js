// The reworked Sköldvik oil refinery (world/refineryplan.js, issue #29) placed on the simplified map (issue #178).
// Shifts the whole plan intact onto Sköldvik's real industrial ground (100% ind, clear of the shore, roads and houses),
// levels a graded pad under its footprints, places Neste's staff car park beside the control room's door, aligns the
// entrance sign beside Nestevägen, and exports clearance boxes for trees, houses and the road tool. No DOM, no three.js.
import {
  CRUDE, PRODUCT, SPHERES, PROCESS, CONTROL, FLARE, STACKS, RACKS, RACK_W, MASTS,
  footprints as baseFootprints, rackRuns, loopOf, workerSpots,
} from '../world/refineryplan.js'
import { lerp, smooth } from '../world/geo.js'

// Offset from the old board's refinery coordinates onto Sköldvik's industrial zone on simple-main:
// PROCESS [300, 508] -> [912, 1422], CONTROL [251, 513] -> [863, 1427], NESTE_STAFF [236, 513] -> [848, 1427].
export const REFINERY_SHIFT = [612, 914]
// Neste's staff car park (same offset west of CONTROL as world/sites.js NESTE_STAFF / NESTE_LOT)
export const STAFF_BASE = [236, 513]
export const STAFF_LOT = [-11, 6, -6.2, 6.2]
// Footprint levelling: flat to REF_PAD outside every structure, easing back to natural ground over REF_BLEND
export const REF_PAD = 4
export const REF_BLEND = 14
// Entrance sign clearance radius (assets/buildings/refinery.js SIGN_W = 18)
export const SIGN_CLEAR = 12

function distToRect(x, z, [x0, z0, x1, z1]) {
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1)
  return Math.hypot(dx, dz)
}

function distToSeg(x, z, a, b, hw) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
  const u = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0
  return Math.max(0, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) - hw)
}

// The full Sköldvik refinery plan shifted by `shift = [dx, dz]` onto the simplified map.
export function planRefinery(shift = REFINERY_SHIFT) {
  const [dx, dz] = shift
  const crude = CRUDE.map(t => ({ ...t, x: t.x + dx, z: t.z + dz }))
  const product = PRODUCT.map(t => ({ ...t, x: t.x + dx, z: t.z + dz }))
  const tanks = [...crude, ...product]
  const spheres = SPHERES.map(s => ({ ...s, x: s.x + dx, z: s.z + dz }))
  const process = [PROCESS[0] + dx, PROCESS[1] + dz]
  const control = { ...CONTROL, x: CONTROL.x + dx, z: CONTROL.z + dz }
  const flare = [FLARE[0] + dx, FLARE[1] + dz]
  const stacks = STACKS.map(([x, z, h]) => [x + dx, z + dz, h])
  const racks = RACKS.map(r => ({ ...r, path: r.path.map(([x, z]) => [x + dx, z + dz]) }))
  const masts = MASTS.map(([x, z]) => [x + dx, z + dz])
  const staff = [STAFF_BASE[0] + dx, STAFF_BASE[1] + dz]
  const staffRect = [staff[0] + STAFF_LOT[0], staff[1] + STAFF_LOT[2], staff[0] + STAFF_LOT[1], staff[1] + STAFF_LOT[3]]

  // Shifted footprints of every building/tank/sphere/stack/flare/mast plus the staff car park and rack expansion loops
  const baseF = baseFootprints().map(f => f.rect
    ? { ...f, rect: [f.rect[0] + dx, f.rect[1] + dz, f.rect[2] + dx, f.rect[3] + dz] }
    : { ...f, x: f.x + dx, z: f.z + dz })
  const loopRects = []
  for (const r of racks) {
    const lp = loopOf(r)
    if (!lp) continue
    const xs = lp.corners.map(c => c[0]), zs = lp.corners.map(c => c[1])
    loopRects.push({ kind: 'rack', rect: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] })
  }
  const allFootprints = [...baseF, { kind: 'staff', rect: staffRect }, ...loopRects]
  const rackSegs = racks.flatMap(r => rackRuns(r.path).map(run => ({ a: run.from, b: run.to, hw: RACK_W / 2 + 1 })))

  // Tight AABB across all footprints and racks for fast early-exit
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  const grow = (ax, az, bx, bz) => { x0 = Math.min(x0, ax); z0 = Math.min(z0, az); x1 = Math.max(x1, bx); z1 = Math.max(z1, bz) }
  for (const f of allFootprints) {
    if (f.rect) grow(...f.rect)
    else grow(f.x - f.r, f.z - f.r, f.x + f.r, f.z + f.r)
  }
  for (const s of rackSegs) grow(Math.min(s.a[0], s.b[0]) - s.hw, Math.min(s.a[1], s.b[1]) - s.hw, Math.max(s.a[0], s.b[0]) + s.hw, Math.max(s.a[1], s.b[1]) + s.hw)
  const box = [x0, z0, x1, z1]

  // Euclidean distance from (x, z) to the nearest refinery footprint or pipe rack (0 inside)
  function distToPlant(x, z) {
    let d = Infinity
    for (const f of allFootprints) {
      const df = f.rect ? distToRect(x, z, f.rect) : Math.max(0, Math.hypot(x - f.x, z - f.z) - f.r)
      if (df < d) { d = df; if (d === 0) return 0 }
    }
    for (const s of rackSegs) {
      const ds = distToSeg(x, z, s.a, s.b, s.hw)
      if (ds < d) { d = ds; if (d === 0) return 0 }
    }
    return d
  }

  const onRefinery = (x, z, margin = 0) => {
    if (x < x0 - margin || x > x1 + margin || z < z0 - margin || z > z1 + margin) return false
    return distToPlant(x, z) <= margin
  }

  // Shifted worker spots delegating directly to refineryplan.js so every deck, roof, platform and ladder matches exactly
  const workers = heightAt => workerSpots((x, z) => heightAt(x + dx, z + dz)).map(s => ({ ...s, x: s.x + dx, z: s.z + dz }))

  // Clearance entries ({ x, z, w, d }) for houseGrid (trees, houses, roadtool L.nearSite)
  function clearances(signPos = null, signA = null) {
    const out = []
    for (const f of allFootprints) {
      if (f.rect) {
        const [rx0, rz0, rx1, rz1] = f.rect
        // Sample large rectangles on a ~14-unit grid so circular houseGrid tests match rectangular bounds tightly
        const rw = rx1 - rx0, rd = rz1 - rz0
        const nx = Math.max(1, Math.ceil(rw / 14)), nz = Math.max(1, Math.ceil(rd / 14))
        const cw = rw / nx, cd = rd / nz
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          out.push({ x: rx0 + (i + .5) * cw, z: rz0 + (j + .5) * cd, w: cw + 2, d: cd + 2 })
        }
      } else {
        const s = (f.r + 1.5) * 1.42
        out.push({ x: f.x, z: f.z, w: s, d: s })
      }
    }
    for (const s of rackSegs) {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), n = Math.max(1, Math.ceil(len / 8))
      for (let k = 0; k <= n; k++) {
        const t = k / n
        out.push({ x: s.a[0] + (s.b[0] - s.a[0]) * t, z: s.a[1] + (s.b[1] - s.a[1]) * t, w: (s.hw + 1) * 2, d: (s.hw + 1) * 2 })
      }
    }
    if (signPos) {
      if (signA != null) {
        const ux = Math.cos(signA), uz = -Math.sin(signA), s = 3.5 * 1.42
        for (const u of [-6, 0, 6]) out.push({ x: signPos[0] + u * ux, z: signPos[1] + u * uz, w: s, d: s })
      } else {
        out.push({ x: signPos[0], z: signPos[1], w: SIGN_CLEAR * 1.42, d: SIGN_CLEAR * 1.42 })
      }
    }
    return out
  }

  return {
    dx, dz, crude, product, tanks, spheres, process, control, flare, stacks, racks, masts, staff, staffRect,
    box,
    footprints: () => allFootprints,
    distToPlant,
    onRefinery,
    workers,
    clearances,
  }
}

// Level the natural ground under the refinery's footprints to their mean height (clamped above sea level) and ease
// smoothly back to the surrounding terrain over REF_BLEND units, leaving the shore and nearby roads untouched.
export function levelRefinery(natural, plan = planRefinery()) {
  const [x0, z0, x1, z1] = plan.box
  let sum = 0, n = 0
  for (let x = x0; x <= x1; x += 6) for (let z = z0; z <= z1; z += 6) {
    if (plan.distToPlant(x, z) <= REF_PAD) { sum += natural(x, z); n++ }
  }
  const refH = Math.max(1.5, n ? sum / n : 4)
  const reach = REF_PAD + REF_BLEND
  const bx0 = x0 - reach, bz0 = z0 - reach, bx1 = x1 + reach, bz1 = z1 + reach
  const height = (x, z) => {
    const h = natural(x, z)
    if (x < bx0 || x > bx1 || z < bz0 || z > bz1) return h
    const d = plan.distToPlant(x, z)
    if (d <= REF_PAD) return refH
    if (d >= reach) return h
    return lerp(refH, h, smooth(REF_PAD, reach, d))
  }
  return { height, refH }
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
