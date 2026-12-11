// The articulated tanker: a tractor unit and a tank trailer hinged at the kingpin, with its delivery hose. Both drawn in
// Tinkercad and imported together (tanker-cab.js, tanker-cab-trailer.js: scripts/model-import.js --trailer), coupled
// where their green cylinders meet (HINGE).
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, MAT, mesh } from '../../world/kit.js'
import { vehicle } from './parts.js'
import { addBeams, BLINK_OFF, BLINK_ON, MARK_ON } from './lights.js'
import { splitTris } from './shape.js'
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

// the orange lamps sorted by where they are (so they follow them in the asset editor): low at an end of the cab or the
// trailer (the outer tenth of its length, below .3 of its height) the indicators, the rest (along the sides, higher on
// the cab's front) marker lamps, always lit; left (-z) or right (+z)
const sortAmber = (blink, rest) => {
  rest.computeBoundingBox()
  const { min, max } = rest.boundingBox, end = (max.x - min.x) * .1, low = min.y + (max.y - min.y) * .3
  return splitTris(blink, (x, y, z) => ((x > max.x - end || x < min.x + end) && y < low ? 'ind' : 'mark') + (z < 0 ? 'L' : 'R'))
}
const CAB = sortAmber(cab.blink, cab.rest), TR = sortAmber(tr.blink, tr.rest)
const trailerGeo = { rest: inTrailer(tr.rest), rear: inTrailer(tr.rear) }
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

// lightweight box shadow proxies (inset slightly so they never expand the tanker's bounding box) and AABB raycasting
// so the high-poly Tinkercad meshes neither submit ~39K triangles to the shadow map nor brute-force raycast on hover
const SHADOW_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
SHADOW_MAT.userData.noSnow = true
SHADOW_MAT.userData.noGem = true
function shadowBox(geo) {
  if (!geo.boundingBox) geo.computeBoundingBox()
  const { min, max } = geo.boundingBox, inset = .05
  const bg = new THREE.BoxGeometry(Math.max(.1, max.x - min.x - inset * 2), Math.max(.1, max.y - min.y - inset * 2), Math.max(.1, max.z - min.z - inset * 2))
  bg.translate((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2)
  return bg
}
const cabShadowGeo = shadowBox(cab.rest), trailerShadowGeo = shadowBox(trailerGeo.rest)
const makeShadowProxy = bg => {
  const m = new THREE.Mesh(bg, SHADOW_MAT)
  m.castShadow = true; m.receiveShadow = false
  m.raycast = () => {}
  m.userData.noSnow = true; m.userData.noGem = true
  return m
}
const _inv = new THREE.Matrix4(), _ray = new THREE.Ray(), _pt = new THREE.Vector3()
function boxRay(geo) {
  if (!geo.boundingBox) geo.computeBoundingBox()
  const bb = geo.boundingBox
  return function raycast(raycaster, intersects) {
    if (this.material === undefined || this.matrixWorld.determinant() === 0) return
    _inv.copy(this.matrixWorld).invert()
    _ray.copy(raycaster.ray).applyMatrix4(_inv)
    if (!_ray.intersectBox(bb, _pt)) return
    const pt = _pt.clone().applyMatrix4(this.matrixWorld)
    const distance = raycaster.ray.origin.distanceTo(pt)
    if (distance < raycaster.near || distance > raycaster.far) return
    intersects.push({ distance, point: pt, object: this })
  }
}

// the cab's paint (the model's magenta, cab.paint) in the hauliers' colours, one a truck (i): the model's own blue, then
// white, green, grey and gold, as the tankers had before; one material a colour, shared
const TANKER_PAINT = [0x3b55a3, 0xf4f4f2, 0x3a8a4a, 0x6a6e72, 0xe4b45c]
const PAINT_MAT = new Map()
const paintMat = c => { if (!PAINT_MAT.has(c)) { const m = MAT.vcShiny.clone(); m.color.set(c); PAINT_MAT.set(c, m) } return PAINT_MAT.get(c) }
export const lastbil = (i = 0) => {
  const g = vehicle(cab.rest, { front: cab.front, rear: cab.rear })
  const cabMesh = g.children[0], cabFront = g.children[1]
  cabMesh.castShadow = false
  g.add(makeShadowProxy(cabShadowGeo))
  addBeams(g, BEAM.x, BEAM.z, BEAM.y)
  if (cab.paint) {
    const pm = mesh(cab.paint, paintMat(TANKER_PAINT[((i | 0) % TANKER_PAINT.length + TANKER_PAINT.length) % TANKER_PAINT.length]), { shadow: false })
    if (!globalThis.__ASSET_TRACE) pm.raycast = boxRay(cab.paint)
    g.add(pm)
  }
  const trailer = new THREE.Group(); trailer.position.x = KINGPIN
  const trailerMesh = mesh(trailerGeo.rest, MAT.vcShiny, { shadow: false })
  const hose = mesh(hoseGeo, MAT.vc)
  trailer.add(trailerMesh, makeShadowProxy(trailerShadowGeo), new THREE.Mesh(trailerGeo.rear, MAT.red), hose)
  if (!globalThis.__ASSET_TRACE) {
    cabMesh.raycast = boxRay(cab.rest)
    cabFront.raycast = boxRay(cab.front)
    trailerMesh.raycast = boxRay(trailerGeo.rest)
  }
  hose.visible = false; g.add(trailer)
  g.userData.hose = hose; g.userData.trailer = trailer
  // the marker lamps (always lit) and the indicators (userData.markers(side, t): side -1 left, 1 right, 2 all), on the
  // cab and on the trailer
  const lamp = (parent, geo) => { const m = new THREE.Mesh(geo, BLINK_OFF); parent.add(m); return m }
  const marks = ['L', 'R'].map(sd => [CAB['mark' + sd] && lamp(g, CAB['mark' + sd]), TR['mark' + sd] && lamp(trailer, TR['mark' + sd])].filter(Boolean))
  const ind = ['L', 'R'].flatMap((sd, k) => [[g, CAB], [trailer, TR]].filter(([, A]) => A['ind' + sd]).map(([p, A]) => ({ m: lamp(p, A['ind' + sd]), sd: k ? 1 : -1 })))
  for (const m of marks.flat()) m.material = MARK_ON
  g.userData.markers = (side, t) => {
    const on = (t * 1.6) % 1 < .5
    for (const { m, sd } of ind) m.material = side != null && (side === sd || side === 2) && on ? BLINK_ON : BLINK_OFF
  }
  return g
}

export { KINGPIN, TRAILER_AXLE, CAB_AXLES, TANKER_PAINT }
