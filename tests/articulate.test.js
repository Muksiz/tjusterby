// The tanker steered by its axles (articulate in world/vehicles.js): driven round a circle and then straight on, its
// rear wheels and its trailer's cut inside the bend, the trailer swings, and it straightens out again.
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { articulate, poseOnPath } from '../src/world/vehicles.js'
import { lastbil, CAB_AXLES, KINGPIN } from '../src/assets/vehicles/tanker.js'

// a lane round a circle of radius RC (anticlockwise seen from above: a left bend), then straight on along its tangent
const RC = 22, ARC = RC * Math.PI * 1.5
const path = {
  len: ARC + 60, laneAt: () => 0,
  side(s, off, out) {
    if (s <= ARC) { const a = s / RC, r = RC - off; out[0] = Math.cos(a) * r; out[1] = 0; out[2] = -Math.sin(a) * r; return out }
    const e = s - ARC, a = ARC / RC
    out[0] = Math.cos(a) * RC - Math.sin(a) * e; out[1] = 0; out[2] = -Math.sin(a) * RC - Math.cos(a) * e; return out
  },
}
const radius = ([x, z]) => Math.hypot(x, z)
function drive(o, from, to, step = .3) {
  for (let s = from; s <= to; s += step) { poseOnPath(o, path, s, 0, 4.9, 1); articulate(o, { P: path, s, dir: 1, m: 1 }) }
}

describe('a semi-trailer steered by its axles', () => {
  test('round a bend: the rear wheels and the trailer cut inside, the trailer swings in; then it straightens', () => {
    const o = lastbil(0); o.base = .7; o.scale.setScalar(.7)
    drive(o, 0, ARC * .8)
    const { F, R, T } = o.userData.rig, k = .7
    // the front axle in the lane, the rear one inside it, the trailer's further in still
    expect(radius(F)).toBeCloseTo(RC, 1)
    expect(radius(R)).toBeLessThan(RC - .1)
    expect(radius(T)).toBeLessThan(radius(R) - .3)
    // the wheelbase kept
    expect(Math.hypot(F[0] - R[0], F[1] - R[1])).toBeCloseTo((CAB_AXLES[0] - CAB_AXLES[1]) * k, 3)
    // the trailer angled against the cab, trailing it round the bend (a left bend: it points right of the cab, a
    // negative angle), about 14 degrees at this radius
    const rel = o.userData.trailer.rotation.y
    expect(rel).toBeLessThan(-.2)
    // the kingpin on the cab, where the trailer turns
    const kp = new THREE.Vector3(KINGPIN, 0, 0); o.updateMatrixWorld(); o.localToWorld(kp)
    expect(Math.hypot(kp.x - T[0], kp.z - T[1])).toBeGreaterThan(4)
    // out of the bend, straight on: it straightens out
    drive(o, ARC + .3, ARC + 55)
    expect(Math.abs(o.userData.trailer.rotation.y)).toBeLessThan(.05)
  })
  test('put down somewhere new it starts straight, and off a path it stays straight behind the cab', () => {
    const o = lastbil(0); o.base = .7
    drive(o, 0, 20)
    poseOnPath(o, path, ARC + 40, 0, 4.9, 1); articulate(o, { P: path, s: ARC + 40, dir: 1, m: 1 })
    expect(Math.abs(o.userData.trailer.rotation.y)).toBeLessThan(1e-6)
    drive(o, 0, 20)
    articulate(o, null)
    expect(o.userData.trailer.rotation.y).toBe(0); expect(o.userData.rig).toBe(null)
  })
})
