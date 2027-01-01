// Näste's trucks that can be driven (rides.js, world/oil/oildrive.js), as they are seen. One that nobody has taken is drawn as it
// always was: the map's model in one piece (tankers.js). One that has been moved is a tractor and a trailer that bends at its
// kingpin, their bodies on their springs and every wheel turning, all cut out of that same model. And from the driver's
// seat the cab (truck.js), in place of the tractor's outside.
import * as THREE from 'three/webgpu'
import { TRACTOR } from '../../world/oil/oiltrucks.js'
import { KINDS } from '../../world/oil/oildrive.js'
import { KINGPIN, tankerPaint } from '../vehicles/tanker.js'
import { SCALE } from './tankers.js'
import { TRUCK_CAB, buildTruckCab, buildTruckSteering } from './truck.js'

const { H } = KINDS.truck
// the axles in the model's units, from the tractor's own origin and from the kingpin; a wheel reaches no farther than ROUND
// from its axle, and stands outside of INNER
export const AXLES = { cab: [5.725, 2.147], tank: [-4.727 - KINGPIN, -5.946 - KINGPIN] }, HUB = .4965, ROUND = .505, INNER = .6
// a model's geometry g cut in two on the same corners: its wheels ([axle][left, right]) and the rest
export function cutWheels(g, axles) {
  const P = g.attributes.position.array, I = g.index.array, rest = [], wheels = axles.map(() => [[], []])
  for (let i = 0; i < I.length; i += 3) {
    let to = rest
    for (let k = 0; k < axles.length; k++) {
      let n = 0
      for (let j = 0; j < 3; j++) { const v = I[i + j] * 3; if (Math.hypot(P[v] - axles[k], P[v + 1] - HUB) < ROUND && Math.abs(P[v + 2]) > INNER) n += Math.sign(P[v + 2]) }
      if (Math.abs(n) === 3) to = wheels[k][n < 0 ? 0 : 1]
    }
    to.push(I[i], I[i + 1], I[i + 2])
  }
  const make = (idx, sphere) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(new I.constructor(idx), 1)); o.boundingSphere = sphere; return o }
  return { rest: make(rest, g.boundingSphere), wheels: wheels.map((w, k) => w.map((idx, e) => make(idx, new THREE.Sphere(new THREE.Vector3(axles[k], HUB, e ? .97 : -.97), .8)))) }
}

// M: rideMaterials; tankers: buildTankers(); keep(geometry): to be disposed of at the end; dash(): the dash's group, made when asked for;
// rock(hull, q), seat: rides.js's, for the bodies on their springs
export function createTruckRigs({ air, M, tankers, keep, join, dash, rock }) {
  const cuts = new Map(), insides = new Map()
  let cab = null
  const inv = new THREE.Matrix4(), eye = new THREE.Vector3(), full = new THREE.Matrix4()
  const mesh = (g, m, parent, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; parent.add(o); return o }
  // a wheel, or the two on an axle, turning about its middle (metres, in the frame of what it is on). dx: how the model lies there
  function wheel(geos, parent, x, z, dx) {
    const o = new THREE.Group(); o.rotation.order = 'YZX'; o.position.set(x, TRUCK_CAB.r, z); parent.add(o)
    for (const g of geos) { const m = mesh(g, air.solid, o); m.scale.setScalar(SCALE); m.position.set(dx - x, -TRUCK_CAB.r, -z) }
    return o
  }
  // the parts of one that has been moved, made as it is
  function loosen(r) {
    const [c, t] = tankers.models(r.q.paint).map((g, i) => {
      if (!cuts.has(g)) { const p = cutWheels(g, i ? AXLES.tank : AXLES.cab); cuts.set(g, p); for (const o of [p.rest, ...p.wheels.flat()]) keep(o) }
      return cuts.get(g)
    })
    const trailer = r.trailer = new THREE.Group(), swings = r.swings = new THREE.Group(), rolling = r.rolling = new THREE.Group(), hauled = r.hauled = new THREE.Group()
    trailer.rotation.order = 'YZX'; trailer.add(swings, hauled); r.g.parent.add(trailer); r.g.add(rolling)
    r.shell = mesh(c.rest, air.solid, r.near); r.shell.scale.setScalar(SCALE); r.shell.position.x = -TRACTOR
    mesh(t.rest, air.solid, swings).scale.setScalar(SCALE)
    const { front, back, track } = TRUCK_CAB
    r.wheels = [wheel([c.wheels[0][0]], rolling, front, -track, -TRACTOR), wheel([c.wheels[0][1]], rolling, front, track, -TRACTOR), wheel(c.wheels[1], rolling, back, 0, -TRACTOR), ...t.wheels.map((w, i) => wheel(w, hauled, AXLES.tank[i] * SCALE, 0, 0))]
    // (far off: the plainer ones, wheels and all)
    r.far = tankers.driving(r.q.paint); r.far.a.position.x = -TRACTOR; r.g.add(r.far.a); trailer.add(r.far.b)
  }
  // the cab as one sits in it, with what is seen of its outside in the truck's colour i
  function inside(i) {
    const colour = tankerPaint(i)
    if (!insides.has(colour)) { const { body, glass } = buildTruckCab(colour); insides.set(colour, { body: keep(join(body)), steer: keep(join([buildTruckSteering(colour)])), glass }) }
    const { body, steer: rim, glass } = insides.get(colour)
    if (cab) { cab.body.geometry = body; cab.steer.geometry = rim; return cab }
    const g = new THREE.Group()
    g.name = 'truckCab'; const shell = mesh(body, M.paint, g); mesh(keep(join([glass])), M.glass, g, 4)
    const steer = mesh(rim, M.paint, g); steer.position.set(...TRUCK_CAB.wheel); steer.rotation.order = 'ZXY'; steer.rotation.z = -TRUCK_CAB.lean
    g.add(dash())
    return cab = { g, steer, body: shell }
  }
  return {
    // r: { q, g, hull, near } of rides.js
    add(r) { r.whole = tankers.parked(r.q.paint); r.whole.g.position.x = -TRACTOR; r.g.add(r.whole.g); this.stand(r) },
    stand(r) { const q = r.q; r.g.position.set(q.x, q.y, q.z); r.g.rotation.set(-q.roll, q.h, q.pitch) },
    // into its cab, or (null) out of it
    ride(r) { cab?.g.removeFromParent(); if (r) r.near.add(inside(r.q.paint).g) },
    // d: how far off; seen: tankers.js detail
    pose(r, d, on, eyes, seen) {
      const q = r.q, loose = q.moved || on
      r.whole.g.visible = !loose
      if (loose && !r.trailer) loosen(r)
      if (r.trailer) r.trailer.visible = r.rolling.visible = r.near.visible = r.far.a.visible = loose
      if (!loose) { tankers.detail(r.whole, d, seen); return }
      rock(r.hull, q)
      const close = on || d < 60, t = r.trailer, y = q.y + Math.sin(q.pitch) * H.pin
      t.position.set(q.x + Math.cos(q.h) * H.pin, y, q.z - Math.sin(q.h) * H.pin); t.rotation.set(-q.tr, q.th, q.tp)
      r.near.visible = r.rolling.visible = r.swings.visible = r.hauled.visible = close; r.far.a.visible = r.far.b.visible = !close
      if (!close) { tankers.detail(r.far, d, seen); return }
      r.swings.rotation.x = q.tsway; r.swings.position.set(0, TRUCK_CAB.r * (1 - Math.cos(q.tsway)), -TRUCK_CAB.r * Math.sin(q.tsway))
      r.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? q.steer : 0; w.rotation.z = -(i < 3 ? q.spin : q.haul) })
      r.shell.visible = true
      if (!on) return
      // (the eye in the cab: it is the cab one sees)
      r.g.updateMatrix(); r.hull.updateMatrix(); full.multiplyMatrices(r.g.matrix, r.hull.matrix)
      eye.copy(eyes).applyMatrix4(inv.copy(full).invert())
      const [x0, x1, y0, y1, z] = TRUCK_CAB.room, there = eye.x > x0 && eye.x < x1 && eye.y > y0 && eye.y < y1 && Math.abs(eye.z) < z
      r.shell.visible = !there; cab.g.visible = there; cab.steer.rotation.x = -q.steer * TRUCK_CAB.steered
    },
    // those nobody has taken, for the sun's shadows: [{ geometry, matrix }]
    parked: rigs => rigs.filter(r => r.whole && !r.q.moved).map(r => { r.g.updateMatrixWorld(true); const u = r.whole.units[0]; return { geometry: u.children[0].geometry, matrix: u.matrixWorld.clone() } }),
  }
}
