// The player's starting house in Tjusterby (issue #416): the charcoal-and-brown A-frame beside Tjusterbyvägen,
// pushed back from the road, slightly enlarged, with a big fenced backyard (greenhouse, multi-person porch swing,
// raised garden beds, plants, and an aimlessly roaming dog) and a separate always-open garage.
// A dirt road runs from the garage out to Tjusterbyvägen (playerHomeDrive, a lane as lanes.js has them).
// Pure layout, terrain grading, painting, clearances, and entry triggers. No DOM, no three.js.
import { KIND, KINDS } from './lanes.js'

// Where the map import (public/map/main/houses.json) puts the original A-frame in Tjusterby
export const PLAYER_HOME_FROM = [922.7, 510.64]

// Enlarged A-frame pushed back from Tjusterbyvägen and slightly NNW away from Storkärrsvägen.
// Local frame: +v (+z in Three.js model space) faces ENE toward Tjusterbyvägen, -v goes into the fenced backyard,
// +u (+x in model space) goes NNW (toward the separate open garage), -u goes SSE.
export const PLAYER_HOME = {
  house: { x: 906.6, z: 506.6, a: 1.85, w: 7.4, d: 6.6, h: 1.15, wall: 0x3c4042, roof: 0x5d3a2e },
  // Separate always-open garage (no gate/door), in local (u, v) coordinates
  garage: { u: 6.8, v: 1.4, w: 4.2, d: 5.4, h: 2.55, rise: 1.05 },
  // Fenced yard rectangle in local (u, v): encloses the big backyard and sides of the house
  yard: { u0: -9.2, u1: 9.4, v0: -17.0, v1: 5.2 },
  // Backyard features in local (u, v)
  greenhouse: { u: -5.8, v: -9.6, w: 3.6, d: 2.8, h: 2.2 },
  swing: { u: 5.0, v: -8.8, w: 2.9, d: 1.7, ry: -0.35 },
  beds: [
    { u: -1.6, v: -8.6, w: 2.6, d: 1.15 },
    { u: -1.6, v: -10.8, w: 2.6, d: 1.15 },
    { u: 1.9, v: -10.4, w: 2.2, d: 1.15 },
  ],
  trees: [
    { u: -7.1, v: -5.2, s: 1.05 },
    { u: 7.3, v: -5.0, s: 0.95 },
  ],
  // The jacuzzi on its deck, at the far end
  spa: { u: .7, v: -14.4, w: 5.2, d: 3.3, tub: .2 },
  // Front door threshold & front gate in local (u, v)
  door: { u: -1.05, v: 3.6 },
  gate: { u: -1.05, v: 5.2 },
  // The gravel in front of the open garage, where the dirt road from Tjusterbyvägen ends
  drive: { u0: 4.2, u1: 9.4, v0: 3.8, v1: 7.6 },
  // Overall levelled & cleared plot in local (u, v)
  plot: { u0: -10.5, u1: 10.6, v0: -18.2, v1: 7.4 },
}

export const PLAYER_HOME_ROAD = 'Tjusterbyvägen'

// Local (u, v) -> main map world [x, z]
export function homeLocalToWorld(u, v) {
  const { x, z, a } = PLAYER_HOME.house
  const c = Math.cos(a), s = Math.sin(a)
  return [x + u * c + v * s, z - u * s + v * c]
}

// Main map world (x, z) -> local [u, v]
export function homeWorldToLocal(x, z) {
  const { x: hx, z: hz, a } = PLAYER_HOME.house
  const c = Math.cos(a), s = Math.sin(a)
  const dx = x - hx, dz = z - hz
  return [dx * c - dz * s, dx * s + dz * c]
}

// Transform the matching house from houses.json into the player's enlarged starting A-frame
export function playerHomeHouse(h) {
  if (Math.hypot(h.x - PLAYER_HOME_FROM[0], h.z - PLAYER_HOME_FROM[1]) > 1.2) return h
  const { x, z, a, w, d, h: hh, wall, roof } = PLAYER_HOME.house
  return { ...h, x, z, a, w, d, h: hh, wall, roof, style: 'aframe', playerHome: true }
}

// the point [x, z, height] of Tjusterbyvägen nearest to local (u, v): of the road as the map has it, also when the
// player has bulldozed some or all of it (roadgraph.js keepWhole)
function roadPoint(N, u, v) {
  const [x, z] = homeLocalToWorld(u, v)
  let best = Infinity, at = null
  const lines = N.whole
    ? Object.entries(N.whole).filter(([id]) => id === PLAYER_HOME_ROAD || id.startsWith(PLAYER_HOME_ROAD + '.')).map(([, w]) => w.line)
    : Object.values(N.segs).filter(s => s.street === PLAYER_HOME_ROAD).map(s => s.pts)
  for (const pts of lines) {
    for (const p of pts) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best && p[2] != null) { best = d; at = p } }
  }
  return at
}

// The dirt road from the garage's gravel out to Tjusterbyvägen, in one easy bend: a lane ({ kind, w, pts }: lanes.js)
export function playerHomeDrive(N) {
  const { garage, drive } = PLAYER_HOME, kind = KIND.grus, a = [garage.u, drive.v0 + .4]
  const road = roadPoint(N, garage.u + 1.5, 18), [ru, rv] = homeWorldToLocal(road[0], road[1])
  // (up to the road's edge, straight on to it)
  const b = [ru, rv - 2.6], pts = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, s = t * t * (3 - 2 * t)
    pts.push(homeLocalToWorld(a[0] + (b[0] - a[0]) * s + Math.sin(t * Math.PI) * .7, a[1] + (b[1] - a[1]) * t))
  }
  return { kind, w: KINDS[kind].w, pts }
}

// The map's lanes with that road among them, and without the stub of the driveway the map import knows there
export function withPlayerHomeDrive(lanes, N) {
  const { x, z } = PLAYER_HOME_STUB
  return [...lanes.filter(l => l.kind !== KIND.infart || !l.pts.every(p => Math.hypot(p[0] - x, p[1] - z) < 3)), playerHomeDrive(N)]
}
const PLAYER_HOME_STUB = { x: 926.5, z: 508.6 }

// Level pads covering the entire house + fenced yard + garage plot at Tjusterbyvägen's roadside height
export function playerHomePads(N = null, up = 0) {
  const { u0, u1, v0, v1 } = PLAYER_HOME.plot
  const out = [], r = 5.5
  const at = N && roadPoint(N, 2.5, 17), h = at ? at[2] - up : null
  const step = (a, b) => Math.max(1, Math.ceil((b - a) / 6.5))
  const nu = step(u0, u1), nv = step(v0, v1)
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const [x, z] = homeLocalToWorld(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv)
      out.push({ x, z, r, key: 'playerHome', ...(h != null && { h }) })
    }
  }
  return out
}

// Clearance boxes for townplan.js siteList so no random tree, boulder, house, or dirt tip spawns on the player's plot
export function playerHomeClear() {
  const { u0, u1, v0, v1 } = PLAYER_HOME.plot
  const boxes = []
  // Cover the rotated plot + driveway with overlapping squares for houseGrid
  for (let u = u0 + 3; u <= u1 - 1; u += 6) {
    for (let v = v0 + 3; v <= v1 + 3; v += 6) {
      const [x, z] = homeLocalToWorld(u, v)
      boxes.push({ x, z, w: 7.5, d: 7.5 })
    }
  }
  return boxes
}

// Paint lush meadow over the fenced yard, and gravel in front of the garage
export function paintPlayerHome(idx, G, { meadow, gravel }) {
  const { u0, u1, v0, v1 } = PLAYER_HOME.plot
  const dr = PLAYER_HOME.drive
  // Compute world AABB covering plot + gravel
  const pts = [
    homeLocalToWorld(u0 - 2, v0 - 2),
    homeLocalToWorld(u1 + 2, v0 - 2),
    homeLocalToWorld(u0 - 2, dr.v1 + 2),
    homeLocalToWorld(u1 + 2, dr.v1 + 2),
  ]
  const x0 = Math.floor(Math.min(...pts.map(p => p[0])))
  const x1 = Math.ceil(Math.max(...pts.map(p => p[0])))
  const z0 = Math.floor(Math.min(...pts.map(p => p[1])))
  const z1 = Math.ceil(Math.max(...pts.map(p => p[1])))
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = Math.floor(x + 0.5 - G.x0), j = Math.floor(z + 0.5 - G.z0)
      if (i < 0 || j < 0 || i >= G.w || j >= G.h) continue
      const [u, v] = homeWorldToLocal(x + 0.5, z + 0.5)
      const inDrive = u >= dr.u0 && u <= dr.u1 && v >= dr.v0 && v <= dr.v1
      if (inDrive) {
        const edge = Math.min(u - dr.u0, dr.u1 - u, v - dr.v0, dr.v1 - v)
        if (edge > 0.5 || ((x * 73856093) ^ (z * 19349663)) % 3 !== 0) {
          idx[j * G.w + i] = gravel
          continue
        }
      }
      // Meadow lawn across the fenced yard
      if (u >= u0 + 0.6 && u <= u1 - 0.6 && v >= v0 + 0.6 && v <= v1 - 0.8) {
        idx[j * G.w + i] = meadow
      }
    }
  }
}

// Solid collision boxes on the main map (walk.js solidGrid format) for the separate open garage walls,
// greenhouse, fence perimeter (with front gate open!), and swing frame.
export function playerHomeSolids() {
  const { a } = PLAYER_HOME.house
  const boxLocal = (u, v, w, d, da = 0) => {
    const [x, z] = homeLocalToWorld(u, v)
    return { x, z, w, d, a: a + da }
  }
  const g = PLAYER_HOME.garage
  const gh = PLAYER_HOME.greenhouse
  const sw = PLAYER_HOME.swing
  const y = PLAYER_HOME.yard
  const wallT = 0.35
  return [
    // Separate open garage: back wall + left/right walls (front +v stays completely open!)
    boxLocal(g.u, g.v - g.d / 2 + wallT / 2, g.w, wallT),
    boxLocal(g.u - g.w / 2 + wallT / 2, g.v, wallT, g.d),
    boxLocal(g.u + g.w / 2 - wallT / 2, g.v, wallT, g.d),
    // Greenhouse
    boxLocal(gh.u, gh.v, gh.w, gh.d),
    // The jacuzzi's tub
    boxLocal(PLAYER_HOME.spa.tub, PLAYER_HOME.spa.v, 1.8, 1.8),
    // Backyard swing
    boxLocal(sw.u, sw.v, sw.w, sw.d, sw.ry),
    // Perimeter fence (back, left, right, and front left/middle segments; leaving front gate & garage drive open)
    boxLocal((y.u0 + y.u1) / 2, y.v0, y.u1 - y.u0, 0.35),
    boxLocal(y.u0, (y.v0 + y.v1) / 2, 0.35, y.v1 - y.v0),
    boxLocal(y.u1, (y.v0 + g.v - g.d / 2) / 2, 0.35, (g.v - g.d / 2) - y.v0),
    boxLocal((y.u0 + -2.6) / 2, y.v1, -2.6 - y.u0, 0.35),
    boxLocal((0.8 + g.u - g.w / 2) / 2, y.v1, (g.u - g.w / 2) - 0.8, 0.35),
  ]
}

// Entry trigger check for first-person walker on the main map:
// - near: within reach of the front door/porch/gate to show the "Tryck E för att gå in i huset" prompt
// - enter: stepped directly onto the front doorstep/doorway to walk straight in
export function homeEntryAt(x, z) {
  const [u, v] = homeWorldToLocal(x, z)
  const { door, gate } = PLAYER_HOME
  const dDoor = Math.hypot(u - door.u, v - (door.v + 0.85))
  const dGate = Math.hypot(u - gate.u, v - (gate.v + 0.6))
  // Walking right onto the front porch steps toward the front door walks straight in
  const enter = Math.abs(u - door.u) < 1.35 && v >= door.v - 0.3 && v <= door.v + 1.55
  const near = enter || dDoor < 3.4 || dGate < 2.6
  return { near, enter, dist: Math.min(dDoor, dGate) }
}

// Where the player spawns on the main map when walking out of their house/backyard:
// just outside the front gate, facing ENE toward Tjusterbyvägen (clear of auto-enter).
export function playerHomeExitPose() {
  const [x, z] = homeLocalToWorld(PLAYER_HOME.gate.u, PLAYER_HOME.gate.v + 3.2)
  // Facing away from house toward Tjusterbyvägen (+v direction -> yaw where (-sin yaw, -cos yaw) = (sin a, cos a))
  const a = PLAYER_HOME.house.a
  const yaw = Math.atan2(-Math.sin(a), -Math.cos(a))
  return { x, z, yaw }
}
