import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { excavator, excavatorStatic, excavatorLoader, armIK, digPose, BOOM, STICK, BUCKET } from '../src/assets/vehicles/excavator.js'
import { MAT, NIGHT_MATS } from '../src/world/kit.js'
import { JOINTS } from '../src/assets/vehicles/excavator-joints.js'

// a joint (as drawn) carried by a part (a group turning about its pivot), in the world
const on = (part, key) => { const [x, y] = JOINTS[key], [px, py] = part.userData.pivot; return part.localToWorld(new THREE.Vector3(x - px, y - py, 0)) }
const POSES = [[BOOM[0], 0, 0], [0, 0, 0], [BOOM[1], STICK[1], BUCKET[1]], [.3, .8, 1.2], [BOOM[0], STICK[1], 0], [BOOM[1], 0, BUCKET[1]]]

describe('the excavator (excavator.js)', () => {
  test('pose clamps to the ranges', () => {
    const ud = excavator().userData
    ud.pose(2, -1, 9)
    expect(ud.at.boom).toBeCloseTo(BOOM[1]); expect(ud.at.stick).toBe(0); expect(ud.at.bucket).toBeCloseTo(BUCKET[1])
    expect(ud.boom.rotation.z).toBeCloseTo(BOOM[1])
  })
  test('the linkage and the cylinders stay on their pins through the whole range', () => {
    const g = excavator(), ud = g.userData, P = ud.parts
    for (const [a, b, c] of POSES) {
      ud.pose(a, b, c); g.updateMatrixWorld(true)
      const near = (p, q) => expect(p.distanceTo(q)).toBeLessThan(1e-3)
      // (each cylinder's rod end on the part it pushes; the bucket's links meet each other and the bucket)
      near(on(P.boomRd, 'boom|boomCyl'), on(ud.boom, 'boom|boomCyl'))
      near(on(P.stickRd, 'stick|stickCyl'), on(ud.stick, 'stick|stickCyl'))
      near(on(P.bucketRd, 'bucketCyl|link'), on(P.rocker, 'bucketCyl|link'))
      near(on(P.bone, 'bucketCyl|link'), on(P.rocker, 'bucketCyl|link'))
      near(on(P.bone, 'bucket|link'), on(ud.bucket, 'bucket|link'))
      // (and the rod points the way its barrel does)
      for (const [bar, rd] of [[P.boomBar, P.boomRd], [P.stickBar, P.stickRd], [P.bucketBar, P.bucketRd]]) expect(rd.rotation.z).toBeCloseTo(bar.rotation.z)
    }
  })
  test('the cylinders never pull out of their barrels nor push through them', () => {
    // (the length between each cylinder's pins stays inside what its barrel and rod allow, as drawn: 1.35 to 2.74)
    const g = excavator(), ud = g.userData, P = ud.parts
    for (const [a, b, c] of POSES) {
      ud.pose(a, b, c); g.updateMatrixWorld(true)
      for (const [bar, rd] of [[P.boomBar, P.boomRd], [P.stickBar, P.stickRd], [P.bucketBar, P.bucketRd]]) {
        const L = bar.getWorldPosition(new THREE.Vector3()).distanceTo(rd.getWorldPosition(new THREE.Vector3()))
        expect(L).toBeGreaterThan(1.35); expect(L).toBeLessThan(2.75)
      }
    }
  })
  test('armIK puts the bucket pin where asked, and gives the transport pose for where it is drawn', () => {
    const g = excavator(), ud = g.userData, [fx, fy] = JOINTS['boom|cab'], [px, py] = JOINTS['bucket|stick']
    for (const [dx, dy] of [[5, 0], [6, 1.5], [4, -1], [7, 2]]) {
      const { boom, stick } = armIK(dx, dy)
      ud.pose(boom, stick, 0); g.updateMatrixWorld(true)
      const p = ud.bucket.getWorldPosition(new THREE.Vector3()), f = ud.boom.getWorldPosition(new THREE.Vector3())
      expect(Math.hypot(p.x - f.x - dx, p.y - f.y - dy)).toBeLessThan(.05)
    }
    const r = armIK(px - fx, py - fy)
    expect(Math.abs(r.boom)).toBeLessThan(1e-3); expect(Math.abs(r.stick)).toBeLessThan(1e-3)
  })
  test('its origin is the middle of its tracks, on the ground', () => {
    const b = new THREE.Box3().setFromObject(excavatorStatic())
    expect(b.min.y).toBeGreaterThan(-.05)
  })
  test('it has no headlights: no beam, no glare, and nothing on it that lights up white at night', () => {
    const lit = NIGHT_MATS.map(q => q[0]).filter(m => m !== MAT.red)
    for (const g of [excavator(), excavatorStatic(), excavatorLoader(1).g]) g.traverse(o => {
      expect(o.isSprite).toBeFalsy()
      expect(o.userData.beam).toBeUndefined()
      if (o.isMesh) { expect(lit.includes(o.material)).toBe(false); expect(o.material.blending).not.toBe(THREE.AdditiveBlending) }
    })
  })
  test('the baked one is two meshes; the working one reaches out and tips its bucket', () => {
    expect(excavatorStatic(.2, .8, 1).children.length).toBeLessThanOrEqual(2)
    const ld = excavatorLoader(1), lip = new THREE.Vector3(), ud = ld.upper.parent.parent.userData
    ld.reach(0, 6, 1, .3); ld.g.updateMatrixWorld(true); ld.lip(lip)
    expect(lip.x).toBeGreaterThan(5)
    const carry = ud.at.bucket
    ld.reach(0, 6, 1, -1.6)
    expect(ud.at.bucket).toBeGreaterThan(carry)
  })
})

describe('the loader at work (sites.js loaderArm)', () => {
  test('runs frame after frame, waiting at its heap and filling a truck', async () => {
    const { loaderArm } = await import('../src/world/sites.js')
    const ld = excavatorLoader(.7), root = new THREE.Group(); root.add(ld.g)
    const truck = new THREE.Group(), load = new THREE.Mesh(new THREE.BoxGeometry(3, .5, 1.6)); load.position.set(0, 1.8, 0); truck.add(load); truck.userData.load = load
    truck.position.set(5.5, 0, 1); root.add(truck); root.updateMatrixWorld(true)
    const arm = loaderArm(ld, [6.5, .5], 4.4, 4), emit = { burst() {} }
    for (let i = 0; i <= 60; i++) arm(.1, i < 10 ? null : { obj: truck, f: (i - 10) / 50 }, emit, true)
    expect(Number.isFinite(ld.upper.rotation.y)).toBe(true)
  })
})

test('digging, only the bucket is in the heap, wherever the machine stands to it', () => {
  const v = new THREE.Vector3()
  for (const [D, r, h, k] of [[6.5, 4.4, 4, .7], [6.6, 4.6, 3.8, .7], [6.6, 5, 3.4, .7], [10, 7.6, 6.4, .8], [11.8, 9.4, 7, .8], [9.4, 7, 6, .8]]) {
    const e = excavator(), g = new THREE.Group(), ud = e.userData; ud.pose(...digPose({ D, r, h }, k).pose); e.scale.setScalar(k); g.add(e)
    // (from the slewing ring, not from the middle of the tracks)
    g.updateMatrixWorld(true); const ring = ud.upper.getWorldPosition(new THREE.Vector3()).x
    const deep = o => { const p = o.children[0].geometry.attributes.position; let m = -9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.children[0].matrixWorld); m = Math.max(m, h * Math.max(0, 1 - Math.hypot(v.x - ring - D, v.z) / r) - v.y) } return m }
    expect(deep(ud.boom)).toBeLessThan(0); expect(deep(ud.stick)).toBeLessThan(0)
    expect(deep(ud.bucket)).toBeGreaterThan(.2); expect(deep(ud.bucket)).toBeLessThan(1)
  }
})
