// The articulated tanker: a tractor unit and a tank trailer hinged at the kingpin, with its delivery hose. Both drawn in
// Tinkercad and imported together (tanker-cab.js, tanker-cab-trailer.js: scripts/model-import.js --trailer), coupled
// where their green cylinders meet (HINGE).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, MAT, mesh, signMesh } from '../../world/kit.js'
import { vehicle, splitReverse, reverseLamp, reversing } from './parts.js'
import { addBeams, BLINK_OFF, BLINK_ON, MARK_ON } from './lights.js'
import { splitTris } from './shape.js'
import { shadowBox, makeShadowProxy, boxRay } from './proxy.js'
import * as cab from './tanker-cab.js'
import * as tr from './tanker-cab-trailer.js'

// The tankers are articulated (a semi-trailer): a tractor unit, and the tank on a trailer hinged at the fifth wheel,
// KINGPIN ahead of the middle, that follows it round the bends (userData.trailer, swung by `articulate`). The trailer's
// geometry is drawn in the truck's own frame and moved back by KINGPIN, so it pivots about the kingpin; TRAILER_AXLE:
// where its wheels run on the road, behind the kingpin (the middle of its wheels)
const KINGPIN = cab.HINGE[0], TRAILER_AXLE = cab.TRAILER_AXLE - KINGPIN
// the tractor's own axles (x, from its origin): front, rear (articulate steers by them)
const CAB_AXLES = cab.AXLES
const inTrailer = g => g && g.clone().translate(-KINGPIN, 0, 0)

// the orange lamps sorted by where they are (so they follow them in the asset editor), left (-z) or right (+z): the
// indicators at the front low at its end (the outer tenth of its length and a little, below .3 of its height), at the back beside its
// tail lights (within REAR of the rearmost of them, below half its height: a rubbish truck's sit higher there, a
// low-loader's further in from its end); the rest (along the sides, higher on the cab's front) marker lamps, always lit
const REAR = .6
const sortAmber = (blink, rest, tail = null) => {
  rest.computeBoundingBox(); tail?.computeBoundingBox()
  const { min, max } = rest.boundingBox, end = (max.x - min.x) * .1, h = max.y - min.y, low = min.y + h * .3, rearLow = min.y + h * .5
  const back = tail ? tail.boundingBox.min.x + REAR : min.x + end
  // (front: the outer tenth and a bit, so a side repeater just behind the corner is whole in it: each triangle is sorted
  // on its own)
  const front = max.x - end * 1.3
  return splitTris(blink, (x, y, z) => ((x > front && y < low) || (x < back && y < rearLow) ? 'ind' : 'mark') + (z < 0 ? 'L' : 'R'))
}
const CAB = sortAmber(cab.blink, cab.rest, cab.rear), TR = sortAmber(tr.blink, tr.rest, tr.rear)
// (drl: the trailer's white front marker lamps, lit day and night as running lights are; its red ones at the back are its
// tail lights, lit day and night too)
const trailerGeo = { rest: inTrailer(tr.rest), rear: inTrailer(tr.rear), drl: inTrailer(tr.drl) }
for (const k in TR) TR[k] = inTrailer(TR[k])
// the headlights proper, which cast the beams: the outermost of the low white lamps (below .3 of the cab's height, at
// its front corners by the indicators); the rest are spotlights, lit but without beams of their own
cab.rest.computeBoundingBox()
const LOW = cab.rest.boundingBox.min.y + (cab.rest.boundingBox.max.y - cab.rest.boundingBox.min.y) * .3
const HEAD = new THREE.Box3()
{ const p = cab.front.attributes.position, v = new THREE.Vector3(), low = []
  for (let i = 0; i < p.count; i++) if (p.getY(i) < LOW && p.getZ(i) > 0) low.push(v.fromBufferAttribute(p, i).clone())
  const outer = Math.max(...low.map(q => q.z)) - .4 // (a lamp is narrower than that, and further from the next)
  for (const q of low) if (q.z > outer) HEAD.expandByPoint(q) }
const BEAM = { x: HEAD.max.x - .05, z: (HEAD.min.z + HEAD.max.z) / 2, y: (HEAD.min.y + HEAD.max.y) / 2 } // (the right one; the left mirrors it)

// the delivery hose (userData.hose, shown while it unloads): from the tank's right side down to the lids on the ground
const hoseGeo = merge([part(cyl(.1, .1, 2.3, 8), 0x1d1f21, { x: -3, y: 1.4, z: 1.25, rx: 2.164 }), part(box(.4, .4, .4), 0x9aa0a3, { x: -3, y: 1.25, z: 1.3 })])
hoseGeo.translate(-KINGPIN, 0, 0)

const cabShadowGeo = shadowBox(cab.rest), trailerShadowGeo = shadowBox(trailerGeo.rest)

// the cab's paint (the model's magenta, cab.paint) in the hauliers' colours, one a truck (i): the model's own blue, then
// white, green, grey and gold, as the tankers had before; one material a colour, shared
const TANKER_PAINT = [0x3b55a3, 0xf4f4f2, 0x3a8a4a, 0x6a6e72, 0xe4b45c]
const PAINT_MAT = new Map()
const paintMat = c => { if (!PAINT_MAT.has(c)) { const m = MAT.vcShiny.clone(); m.color.set(c); PAINT_MAT.set(c, m) } return PAINT_MAT.get(c) }
// the tractor unit (dragbil): the cab, painted (i), with its lamps; userData.markers(side, t) its indicators
function cabUnit(i, paint = null) {
  const g = vehicle(cab.rest, { front: cab.front, rear: cab.rear })
  const cabMesh = g.children[0], cabFront = g.children[1]
  cabMesh.castShadow = false
  g.add(makeShadowProxy(cabShadowGeo))
  addBeams(g, BEAM.x, BEAM.z, BEAM.y)
  if (cab.paint) {
    const pm = mesh(cab.paint, paintMat(paint ?? TANKER_PAINT[((i | 0) % TANKER_PAINT.length + TANKER_PAINT.length) % TANKER_PAINT.length]), { shadow: false })
    if (!globalThis.__ASSET_TRACE) pm.raycast = boxRay(cab.paint)
    g.add(pm)
  }
  if (!globalThis.__ASSET_TRACE) { cabMesh.raycast = boxRay(cab.rest); cabFront.raycast = boxRay(cab.front) }
  g.userData.markers = lampsOf(g, CAB)
  // (its axles: articulate steers it by them, alone or with a trailer)
  g.userData.axles = CAB_AXLES
  return g
}
// a unit's orange lamps (A: sortAmber's, left and right): the marker lamps always lit, the indicators flashing on the side
// it turns to (side -1 left, 1 right, 2 all): the function that sets them
function lampsOf(parent, A) {
  const lamp = geo => { const m = new THREE.Mesh(geo, BLINK_OFF); parent.add(m); return m }
  for (const sd of ['L', 'R']) if (A['mark' + sd]) lamp(A['mark' + sd]).material = MARK_ON
  const ind = ['L', 'R'].filter(sd => A['ind' + sd]).map(sd => ({ m: lamp(A['ind' + sd]), sd: sd === 'L' ? -1 : 1 }))
  return (side, t) => {
    const on = (t * 1.6) % 1 < .5
    for (const { m, sd } of ind) m.material = side != null && (side === sd || side === 2) && on ? BLINK_ON : BLINK_OFF
  }
}
// a semi-trailer (T: its geometry, drawn about the kingpin), its origin at the kingpin; userData.markers its indicators,
// userData.axle where its wheels run (x, behind the kingpin: articulate drags it by them)
function trailerUnit(T) {
  const trailer = new THREE.Group()
  // (its reversing lights apart, lit with the tractor's: parts.js reversing)
  const body = mesh(splitReverse(T.rest).body, MAT.vcShiny, { shadow: false })
  trailer.add(body, makeShadowProxy(T.shadow), new THREE.Mesh(T.rear, MAT.red), reverseLamp(T.rest))
  if (T.drl) trailer.add(new THREE.Mesh(T.drl, MAT.drl))
  if (!globalThis.__ASSET_TRACE) body.raycast = boxRay(T.rest)
  trailer.userData.markers = lampsOf(trailer, T.amber); trailer.userData.axle = T.axle
  return trailer
}
const TANK = { ...trailerGeo, amber: TR, shadow: trailerShadowGeo, axle: TRAILER_AXLE }
export const lastbil = (i = 0) => {
  const g = cabUnit(i), trailer = trailerUnit(TANK), cabMarkers = g.userData.markers
  trailer.position.x = KINGPIN
  const hose = mesh(hoseGeo, MAT.vc)
  trailer.add(hose)
  hose.visible = false; g.add(trailer)
  g.userData.hose = hose; g.userData.trailer = trailer
  // (the cab's indicators and the trailer's together)
  g.userData.markers = (side, t) => { cabMarkers(side, t); trailer.userData.markers(side, t) }
  return g
}
// Näste's own tankers (world/vehicles.js naste: out of the refinery's gate with gasoline and diesel): the cab in Näste's
// green, NÄSTE in white on green along both sides of the tank (one sign shared by them all)
export const NASTE_GREEN = 0x1f7a46
let nasteSign = null
export const nasteTruck = (i = 0) => {
  const g = cabUnit(i, NASTE_GREEN), trailer = trailerUnit(TANK), cabMarkers = g.userData.markers
  trailer.position.x = KINGPIN
  nasteSign ??= signMesh('NÄSTE', 4.2, .9, { w: 256, h: 54, bg: '#1f7a46', fg: '#fff', font: '800 40px Rubik, sans-serif' })
  // (on the tank's sides, in the trailer's frame: its middle between the kingpin and its rear end)
  for (const sd of [1, -1]) {
    const m = nasteSign.clone()
    m.position.set(-2.6 - KINGPIN, 2.35, sd * 1.52); m.rotation.y = sd > 0 ? 0 : Math.PI
    trailer.add(m)
  }
  const hose = mesh(hoseGeo, MAT.vc)
  trailer.add(hose)
  hose.visible = false; g.add(trailer)
  g.userData.hose = hose; g.userData.trailer = trailer
  g.userData.markers = (side, t) => { cabMarkers(side, t); trailer.userData.markers(side, t) }
  return g
}
// the tractor unit alone (Box Schakt's, which pulls the low-loader, lavett.js: hitched with hitch(g, trailer))
export const dragbil = (i = 0) => cabUnit(i)
// a semi-trailer hitched to a tractor (dragbil) at its kingpin, or unhitched (null: the trailer stays where it is in the
// world, put in parent), so articulate swings it (userData.trailer); its indicators with the cab's
export function hitch(g, trailer, parent = null) {
  const cabMarkers = g.userData.cabMarkers ??= g.userData.markers, old = g.userData.trailer
  // (a trailer hitched or left: its reversing lights as the tractor's, dark once left)
  if (old && !trailer) { parent?.attach(old); reversing(old, false, true); g.userData.trailer = null; g.userData.rig = null; g.userData.markers = cabMarkers; return }
  if (!trailer) return
  trailer.position.set(KINGPIN, 0, 0); trailer.rotation.set(0, 0, 0); trailer.scale.setScalar(1); g.add(trailer)
  g.userData.trailer = trailer; g.userData.rig = null
  reversing(g, !!g.userData.revOn, true)
  g.userData.markers = (side, t) => { cabMarkers(side, t); trailer.userData.markers?.(side, t) }
}
export { trailerUnit, sortAmber, shadowBox, lampsOf }

export { KINGPIN, TRAILER_AXLE, CAB_AXLES, TANKER_PAINT }
