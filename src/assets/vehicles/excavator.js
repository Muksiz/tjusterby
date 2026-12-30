// The excavator: drawn in Tinkercad in its transport pose (boom down, stick and bucket tucked in), a file a part, and
// imported together with scripts/model-import.js --part (excavator-*.js; excavator-joints.js says where each part turns).
// Tracks, an upper house that slews on them, the boom, the stick and the bucket, the bucket's two links, and the three
// hydraulic cylinders (two side by side on the boom), which follow the arm. Its work lamps are plain white
// glass, never lit (it has no headlights), and its tail lights are dim red.
// userData.pose(boom, stick, bucket): each in radians from the transport pose, clamped to its range (BOOM, STICK,
// BUCKET): the boom up (+) or down (-), the stick out (+), the bucket out (+, opening). userData.upper: the house,
// turned (rotation.y) to slew. Its origin is the middle of its tracks, on the ground.
// excavatorStatic(…): one posed once and baked into two meshes (body, tail lights), for the idle ones.
// excavatorLoader(scale): one at work filling the trucks (sites.js loaderArm): reach(yaw, d, h, curl), lip(v), lump
import * as THREE from 'three/webgpu'
import { mesh, MAT, merge, part, cone } from '../../world/kit.js'
import { JOINTS } from './excavator-joints.js'
import * as under from './excavator-under.js'
import * as cab from './excavator-cab.js'
import * as boomM from './excavator-boom.js'
import * as stickM from './excavator-stick.js'
import * as bucketM from './excavator-bucket.js'
import * as rockerM from './excavator-link-bucketCyl-stick.js'
import * as boneM from './excavator-link-bucket-bucketCyl.js'
import * as boomBarrel from './excavator-boomCyl-barrel.js'
import * as boomRod from './excavator-boomCyl-rod.js'
import * as stickBarrel from './excavator-stickCyl-barrel.js'
import * as stickRod from './excavator-stickCyl-rod.js'
import * as bucketBarrel from './excavator-bucketCyl-barrel.js'
import * as bucketRod from './excavator-bucketCyl-rod.js'

const deg = Math.PI / 180
// how far each joint turns from the transport pose: the boom 100° in all, 30° of it down; the stick 115° out; the bucket
// 150° out (it is drawn as far in as each goes)
export const BOOM = [-30 * deg, 70 * deg], STICK = [0, 115 * deg], BUCKET = [0, 150 * deg]

// the joints (x, y: the arm's plane; they all turn about z, but for the slewing ring)
const P = k => JOINTS[k].slice(0, 2)
const SLEW = JOINTS['cab|under'], FOOT = P('boom|cab'), TIP = P('boom|stick'), PIN = P('bucket|stick')
const BOOM_CYL = [P('boomCyl|cab'), P('boom|boomCyl')], STICK_CYL = [P('boom|stickCyl'), P('stick|stickCyl')]
const BUCKET_CYL = P('bucketCyl|stick'), ROCKER = P('link|stick'), JOINT = P('bucketCyl|link'), BONE = P('bucket|link')

const rot = ([x, y], [cx, cy], a) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v))
// where two circles meet (about p, radius r1, and q, r2): the crossing on the side of the line p→q that side gives (1
// left, -1 right), so the linkage never flips over
const side = (p, q, c) => Math.sign((q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]))
const meet = (p, r1, q, r2, sd) => {
  const L = dist(p, q), a = (r1 * r1 - r2 * r2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, r1 * r1 - a * a))
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, m = [p[0] + ux * a, p[1] + uy * a]
  const s = [m[0] - uy * h, m[1] + ux * h]
  return side(p, q, s) === sd ? s : [m[0] + uy * h, m[1] - ux * h]
}
// the bucket's linkage: with the bucket turned c, where the rocker and the bone meet (the bucket cylinder's rod end), in
// the stick's frame as drawn
const R_ROCK = dist(ROCKER, JOINT), R_BONE = dist(JOINT, BONE)
const SIDE = side(ROCKER, BONE, JOINT)
const linkage = c => { const D = rot(BONE, PIN, c); return { D, C: meet(ROCKER, R_ROCK, D, R_BONE, SIDE) } }

// a part's geometry moved so it turns about its own origin (at, a joint), in a group there, under parent (whose own
// origin is at from)
// (each part's geometry made once, shared by every excavator)
const about = (M, at) => merge([M.rest, M.paint, M.paint2].filter(Boolean)).translate(-at[0], -at[1], 0)
const GEO = new Map()
const hinge = (parent, from, at, M) => {
  const g = new THREE.Group(); g.position.set(at[0] - from[0], at[1] - from[1], 0); g.userData.pivot = at; parent.add(g)
  if (!GEO.has(M)) GEO.set(M, about(M, at))
  g.add(mesh(GEO.get(M), MAT.vcShiny))
  return g
}
// the middle of the tracks (x, z): the excavator's origin
const UC = (under.rest.computeBoundingBox(), under.rest.boundingBox.getCenter(new THREE.Vector3()))
let HOUSE = null

export const excavator = () => {
  const g = new THREE.Group(), m = new THREE.Group(); m.position.set(-UC.x, 0, -UC.z); g.add(m)
  m.add(mesh(under.rest, MAT.vcShiny))
  // the house, slewing about the ring's axis (its middle, x and z)
  const upper = new THREE.Group(); upper.position.set(SLEW[0], 0, SLEW[2]); m.add(upper)
  // (the lamps' glass is part of the body: unlit)
  HOUSE ??= [merge([cab.rest, cab.front]), cab.rear.clone()].map(q => q.translate(-SLEW[0], 0, -SLEW[2]))
  upper.add(mesh(HOUSE[0], MAT.vcShiny))
  const tail = new THREE.Mesh(HOUSE[1], MAT.red)
  upper.add(tail)
  // (the house's own frame has its origin at the ring, in z too: the arm's parts are moved back by SLEW's z)
  const arm = new THREE.Group(); arm.position.z = -SLEW[2]; upper.add(arm)
  const O = [SLEW[0], 0]
  const boom = hinge(arm, O, FOOT, boomM)
  const boomBar = hinge(arm, O, BOOM_CYL[0], boomBarrel), boomRd = hinge(arm, O, BOOM_CYL[1], boomRod)
  const stick = hinge(boom, FOOT, TIP, stickM)
  const stickBar = hinge(boom, FOOT, STICK_CYL[0], stickBarrel), stickRd = hinge(boom, FOOT, STICK_CYL[1], stickRod)
  const bucket = hinge(stick, TIP, PIN, bucketM)
  const rocker = hinge(stick, TIP, ROCKER, rockerM), bone = hinge(stick, TIP, JOINT, boneM)
  const bucketBar = hinge(stick, TIP, BUCKET_CYL, bucketBarrel), bucketRd = hinge(stick, TIP, JOINT, bucketRod)
  // a cylinder from foot to end (both in its parent's frame as drawn; end0 where its end was drawn): the barrel turned to
  // point at it, the rod there, turned with it
  const cylinder = (bar, rd, foot, end0, end, from) => {
    const t = ang(foot, end) - ang(foot, end0)
    bar.rotation.z = rd.rotation.z = t
    rd.position.set(end[0] - from[0], end[1] - from[1], 0)
  }
  const pose = (a = 0, b = 0, c = 0) => {
    a = clamp(a, BOOM); b = clamp(b, STICK); c = clamp(c, BUCKET)
    boom.rotation.z = a; stick.rotation.z = b; bucket.rotation.z = c
    cylinder(boomBar, boomRd, BOOM_CYL[0], BOOM_CYL[1], rot(BOOM_CYL[1], FOOT, a), O)
    cylinder(stickBar, stickRd, STICK_CYL[0], STICK_CYL[1], rot(STICK_CYL[1], TIP, b), FOOT)
    const { C, D } = linkage(c)
    rocker.rotation.z = ang(ROCKER, C) - ang(ROCKER, JOINT)
    bone.position.set(C[0] - TIP[0], C[1] - TIP[1], 0); bone.rotation.z = ang(C, D) - ang(JOINT, BONE)
    cylinder(bucketBar, bucketRd, BUCKET_CYL, JOINT, C, TIP)
    Object.assign(g.userData.at, { boom: a, stick: b, bucket: c })
  }
  Object.assign(g.userData, { upper, boom, stick, bucket, tail, pose, at: {}, parts: { boomBar, boomRd, stickBar, stickRd, bucketBar, bucketRd, rocker, bone } })
  pose(0, 0, 0)
  g.rotation.order = 'YZX'
  return g
}

// one posed once (boom, stick, bucket as for pose; slew: the house's turn) and baked: a mesh a material
export const excavatorStatic = (a = 0, b = 0, c = 0, slew = 0) => {
  const e = excavator(); e.userData.pose(a, b, c); e.userData.upper.rotation.y = slew; e.updateMatrixWorld(true)
  const by = new Map()
  e.traverse(o => { if (o.isMesh) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrixWorld)) } })
  const g = new THREE.Group()
  for (const [mat, L] of by) { const q = mesh(merge(L), mat); if (mat !== MAT.vcShiny) q.castShadow = false; g.add(q) }
  g.rotation.order = 'YZX'
  return g
}

// ---------- at work ----------
// the arm's two links (in the arm's plane, unscaled): the boom, foot to tip, and the stick, tip to the bucket's pin, and
// their directions as drawn
const L1 = dist(FOOT, TIP), L2 = dist(TIP, PIN), A1 = ang(FOOT, TIP), A2 = ang(TIP, PIN)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
// the boom and stick turns (from the transport pose) that put the bucket's pin at (dx, dy) from the boom's foot, the
// stick bent down (elbow up); out of reach, as near as it goes
export function armIK(dx, dy) {
  const r = Math.min(L1 + L2 - 1e-3, Math.max(Math.abs(L1 - L2) + 1e-3, Math.hypot(dx, dy)))
  const t1 = Math.atan2(dy, dx) + Math.acos((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r))
  const t2 = t1 - (Math.PI - Math.acos((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2)))
  const a = wrap(t1 - A1)
  return { boom: a, stick: wrap(t2 - A2 - a) }
}
// the bucket's tip (its lip: the point of it furthest from its pin), in the bucket's frame
const LIP = (() => { const p = bucketM.rest.attributes.position; let best = null, bd = -1
  for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - PIN[0], p.getY(i) - PIN[1]); if (d > bd) { bd = d; best = [p.getX(i) - PIN[0], p.getY(i) - PIN[1], p.getZ(i)] } }
  return best })()
// (the bucket's turn as seen from the ground, boom + stick + bucket, from the transport pose: about 150° carries a load
// upright, about 280° tips it out; curl as the old loader had it: .3 carrying, lower tipping)
const CARRY = 150 * deg, TIP_PER = 68 * deg
// The arm digging in a heap (a cone r round and h high, its middle D from the slewing ring) at size scale: only the
// bucket goes in, its lip bite under the surface; the stick and the boom stay clear over it. { d, h (the bucket's pin from the boom's foot, as
// reach has them), curl, pose: [boom, stick, bucket] as excavatorStatic takes them }, tried out over the near side of the heap
const LIP_A = Math.atan2(LIP[1], LIP[0]), LIP_R = Math.hypot(LIP[0], LIP[1]), THICK = .42
export function digPose({ D, r, h }, scale = 1, bite = .45) {
  const X0 = (FOOT[0] - SLEW[0]) * scale, Y0 = FOOT[1] * scale, top = x => h * Math.max(0, 1 - Math.abs(x - D) / r)
  let best = null, bs = -Infinity
  for (let u = D - r * .92; u <= D - r * .1; u += .1 * scale) for (let T = 60; T <= 250; T += 10) {
    // (T: the bucket's turn as seen from the ground, clockwise as the arm folds)
    const a = LIP_A + T * deg, d = u - X0 - Math.cos(a) * LIP_R * scale, y = top(u) - bite * scale - Y0 - Math.sin(a) * LIP_R * scale
    const { boom, stick } = armIK(d / scale, y / scale), c = T * deg - boom - stick
    if (boom < BOOM[0] || boom > BOOM[1] || stick < STICK[0] || stick > STICK[1] || c < BUCKET[0] || c > BUCKET[1] || Math.hypot(d, y) > (L1 + L2 - .1) * scale) continue
    // how clear the stick is of the heap, all the way down it, and the boom's last half; and the teeth point down into it
    const e = [Math.cos(A1 + boom) * L1 * scale, Math.sin(A1 + boom) * L1 * scale]
    let free = Infinity
    for (let k = 0; k <= 10; k++) for (const [p, q] of [[e, [d, y]], [[e[0] / 2, e[1] / 2], e]]) {
      const x = p[0] + (q[0] - p[0]) * k / 10, v = p[1] + (q[1] - p[1]) * k / 10
      free = Math.min(free, v + Y0 - THICK * scale - top(x + X0))
    }
    const s = Math.min(free / scale, .5) * 4 - Math.abs(Math.sin(a) + 1) * 1.5 - Math.abs(u - (D - r * .62)) / r
    if (s > bs) { bs = s; best = { d, h: y, curl: .3 - (T * deg - CARRY) / TIP_PER, pose: [boom, stick, c], free } }
  }
  return best
}
const LUMP = () => {
  const bb = (bucketM.rest.computeBoundingBox(), bucketM.rest.boundingBox), up = [-Math.sin(-CARRY), Math.cos(-CARRY)]
  const c = [(bb.min.x + bb.max.x) / 2 - PIN[0], (bb.min.y + bb.max.y) / 2 - PIN[1]], down = LUMP_SINK
  const lump = mesh(merge([part(cone(.6, .55, 7), 0x9a8a6a, { x: c[0] - up[0] * down, y: c[1] - up[1] * down, z: (bb.min.z + bb.max.z) / 2, rz: -CARRY })]))
  lump.castShadow = false
  return lump
}
const LUMP_SINK = .1
// a working excavator (scale: its size), its origin at the slewing ring: { g, upper, lump, pivot, reach(yaw, d, h, curl):
// the house turned to yaw and the bucket's pin d out and h up from the boom's foot, the bucket by curl; lip(v): where
// the bucket's tip is (in the world); lump: the load in the bucket }
export function excavatorLoader(scale = 1) {
  const g = new THREE.Group(), e = excavator(); e.scale.setScalar(scale)
  e.position.set((UC.x - SLEW[0]) * scale, 0, (UC.z - SLEW[2]) * scale); g.add(e)
  const ud = e.userData, pivot = new THREE.Vector3((FOOT[0] - SLEW[0]) * scale, FOOT[1] * scale, (JOINTS['boom|cab'][2] - SLEW[2]) * scale)
  // (the load: a heap in the bucket's hollow, standing up as it is carried (the bucket turned CARRY from as drawn), its
  // base a little below the middle of the bucket so the walls hide it)
  ud.bucket.add(LUMP())
  const lump = ud.bucket.children.at(-1)
  return {
    g, lump, pivot, upper: ud.upper, scale,
    reach(yaw, d, h, curl) {
      ud.upper.rotation.y = yaw
      const { boom, stick } = armIK(d / scale, h / scale)
      const a = clamp(boom, BOOM), b = clamp(stick, STICK)
      ud.pose(a, b, CARRY + (.3 - curl) * TIP_PER - a - b)
    },
    lip(v) { return ud.bucket.localToWorld(v.set(...LIP)) },
  }
}
