// The excavator: drawn in Tinkercad in its transport pose (boom down, stick and bucket tucked in), a file a part, and
// imported together with scripts/model-import.js --part (excavator-*.js; excavator-joints.js says where each part turns).
// Tracks, an upper house that slews on them, the boom, the stick and the bucket, the bucket's two links, and the three
// hydraulic cylinders (two side by side on the boom), which follow the arm. Work lamps on the cab (front and back, lit as
// headlights, the front pair casting a beam: headlights(userData.upper, night)) and dim red tail lights.
// userData.pose(boom, stick, bucket): each in radians from the transport pose, clamped to its range (BOOM, STICK,
// BUCKET): the boom up (+) or down (-), the stick out (+), the bucket out (+, opening). userData.upper: the house,
// turned (rotation.y) to slew
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import { addBeams } from './lights.js'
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
// where two circles meet (about p, radius r1, and q, r2): the crossing nearer `near`
const meet = (p, r1, q, r2, near) => {
  const L = dist(p, q), a = (r1 * r1 - r2 * r2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, r1 * r1 - a * a))
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, m = [p[0] + ux * a, p[1] + uy * a]
  const s = [[m[0] - uy * h, m[1] + ux * h], [m[0] + uy * h, m[1] - ux * h]]
  return dist(s[0], near) < dist(s[1], near) ? s[0] : s[1]
}
// the bucket's linkage: with the bucket turned c, where the rocker and the bone meet (the bucket cylinder's rod end), in
// the stick's frame as drawn
const R_ROCK = dist(ROCKER, JOINT), R_BONE = dist(JOINT, BONE)
const linkage = c => { const D = rot(BONE, PIN, c); return { D, C: meet(ROCKER, R_ROCK, D, R_BONE, JOINT) } }

// a part's geometry moved so it turns about its own origin (at, a joint), in a group there, under parent (whose own
// origin is at from)
const merged = M => [M.rest, M.paint, M.paint2].filter(Boolean)
const hinge = (parent, from, at, M) => {
  const g = new THREE.Group(); g.position.set(at[0] - from[0], at[1] - from[1], 0); parent.add(g)
  for (const geo of merged(M)) g.add(mesh(geo.clone().translate(-at[0], -at[1], 0), MAT.vcShiny))
  return g
}

// the front work lamps: the frontmost of the cab's white lamps, where they shine from (x, height, and z each side of the
// house's middle)
const WORK = (() => { const p = cab.front.attributes.position, v = []
  for (let i = 0; i < p.count; i++) v.push([p.getX(i), p.getY(i), p.getZ(i)])
  const x = Math.max(...v.map(q => q[0])), F = v.filter(q => q[0] > x - .3)
  return { x, y: F.reduce((a, q) => a + q[1], 0) / F.length, z: Math.max(...F.map(q => Math.abs(q[2] - SLEW[2]))) } })()

export const excavator = () => {
  const g = new THREE.Group()
  g.add(mesh(under.rest, MAT.vcShiny))
  // the house, slewing about the ring's axis (its middle, x and z)
  const upper = new THREE.Group(); upper.position.set(SLEW[0], 0, SLEW[2]); g.add(upper)
  const house = geo => geo.clone().translate(-SLEW[0], 0, -SLEW[2])
  upper.add(mesh(house(cab.rest), MAT.vcShiny))
  const lamps = new THREE.Mesh(house(cab.front), MAT.ledLamp), tail = new THREE.Mesh(house(cab.rear), MAT.red)
  upper.add(lamps, tail)
  // the front work lamps (on the cab's roof) light the ground ahead of the house as it slews: headlights(upper, night)
  addBeams(upper, WORK.x - SLEW[0], WORK.z, WORK.y)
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
  Object.assign(g.userData, { upper, boom, stick, bucket, lamps, tail, pose, at: {} })
  pose(0, 0, 0)
  g.rotation.order = 'YZX'
  return g
}
