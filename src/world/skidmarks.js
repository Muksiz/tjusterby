// Temporary, fading tyre skid marks for the player's car (drifts, burnouts, hard braking).
// One pooled InstancedMesh draw call, built lazily on first skid, hidden when empty, zero GC per frame.
import * as THREE from 'three/webgpu'
import { abs, attribute, float, pow, saturate, uv } from 'three/tsl'
import { carSpec } from './walk.js'

export const SKID_MAX = 280
export const SKID_LIFE = 14
const SKID_FADE = 4.5
const MIN_STEP = .28
const MAX_STEP = 3.5

export function createSkidMarks(scene) {
  const geo = new THREE.PlaneGeometry(1, 1)
  geo.rotateX(-Math.PI / 2)
  const tints = new Float32Array(SKID_MAX * 4)
  const tintAttr = new THREE.InstancedBufferAttribute(tints, 4).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('tint', tintAttr)

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  })
  // Softly feather left/right edges across the tyre tread width so stamps read like real rubber/tracks.
  const across = pow(saturate(float(1).sub(abs(uv().x.sub(.5)).mul(2))), 1.3)
  const tintNode = attribute('tint', 'vec4')
  mat.colorNode = tintNode.rgb
  mat.opacityNode = tintNode.a.mul(across)

  const mesh = new THREE.InstancedMesh(geo, mat, SKID_MAX)
  mesh.castShadow = false
  mesh.receiveShadow = false
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.userData.dynamic = true
  mesh.raycast = () => {}

  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  for (let i = 0; i < SKID_MAX; i++) mesh.setMatrixAt(i, ZERO)
  mesh.instanceMatrix.needsUpdate = true
  scene.add(mesh)

  const ages = new Float32Array(SKID_MAX)
  const baseA = new Float32Array(SKID_MAX)
  ages.fill(SKID_LIFE + 1)

  // Previous contact point per tyre: [RL, RR, FL, FR]
  const prev = Array.from({ length: 4 }, () => ({ has: false, x: 0, y: 0, z: 0 }))
  const dummy = new THREE.Object3D()
  dummy.rotation.order = 'YXZ'
  let next = 0, alive = 0

  function breakTrails() {
    for (let i = 0; i < 4; i++) prev[i].has = false
  }

  function stamp(x0, y0, z0, x1, y1, z1, width, r, g, b, alpha) {
    const dx = x1 - x0, dz = z1 - z0, dist = Math.hypot(dx, dz)
    if (dist < MIN_STEP || dist > MAX_STEP) return false
    const idx = next
    next = (next + 1) % SKID_MAX
    const wasAlive = ages[idx] < SKID_LIFE
    ages[idx] = 0
    baseA[idx] = alpha
    if (!wasAlive) alive++

    dummy.position.set((x0 + x1) * .5, (y0 + y1) * .5 + .035, (z0 + z1) * .5)
    dummy.rotation.set(-Math.atan2(y1 - y0, dist), Math.atan2(dx, dz), 0)
    dummy.scale.set(width, 1, dist + .08)
    dummy.updateMatrix()
    mesh.setMatrixAt(idx, dummy.matrix)

    const o = idx * 4
    tints[o] = r; tints[o + 1] = g; tints[o + 2] = b; tints[o + 3] = alpha
    mesh.visible = true
    return true
  }

  function record(car, surface, braking = false) {
    if (!car || car.crashed || Math.abs(car.v) < .35) {
      breakTrails()
      return 0
    }
    const { awd, moto, wheels: [frontX, rearX, halfTrack] } = carSpec(car)
    const slip = Math.abs(car.slip || 0)
    const spin = car.spin || 0
    const hardBrake = braking && car.abs ? .85 : braking && Math.abs(car.accel || 0) > 6 ? .55 : 0
    const rearI = Math.min(1, Math.max(spin * 1.15, slip > .11 ? (slip - .11) * 2.2 : 0, hardBrake * .75))
    const frontI = Math.min(1, Math.max(hardBrake * .85, slip > .24 ? (slip - .24) * 1.6 : 0, awd ? spin * .45 : 0))
    if (rearI <= .12 && frontI <= .14) {
      breakTrails()
      return 0
    }
    const snow = (car.winter || 0) > .25
    const loose = !snow && car.surface !== 'asphalt'
    const wet = !snow && !loose && (car.wet || 0) > .25
    const r = snow ? .52 : loose ? .26 : .05
    const g = snow ? .59 : loose ? .22 : wet ? .06 : .05
    const b = snow ? .68 : loose ? .17 : wet ? .07 : .06
    const maxA = snow ? .48 : loose ? .44 : wet ? .34 : .58

    const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
    const width = { m5: .31, supra: .29, avant: .22, passat: .23, s1000rr: .2, van: .2 }[car.kind] ?? .3

    let stamped = 0
    for (let i = 0; i < 4; i++) {
      if (moto && (i & 1)) { prev[i].has = false; continue }
      const isFront = i >= 2
      if (moto && isFront && (car.up || 0) > .08) { prev[i].has = false; continue }
      const inten = isFront ? frontI : rearI
      const p = prev[i]
      if (inten <= (isFront ? .14 : .12)) { p.has = false; continue }
      const ax = isFront ? frontX : rearX
      const side = moto ? 0 : ((i & 1) ? halfTrack : -halfTrack)
      const wx = car.x + fx * ax + rx * side
      const wz = car.z + fz * ax + rz * side
      const wy = surface ? surface.wheel(wx, wz, car.y + 1) : car.y
      if (!p.has) {
        p.has = true; p.x = wx; p.y = wy; p.z = wz
        continue
      }
      const d = Math.hypot(wx - p.x, wz - p.z)
      if (d > MAX_STEP) {
        p.x = wx; p.y = wy; p.z = wz
        continue
      }
      if (d >= MIN_STEP) {
        if (stamp(p.x, p.y, p.z, wx, wy, wz, width, r, g, b, maxA * inten)) stamped++
        p.x = wx; p.y = wy; p.z = wz
      }
    }
    if (stamped > 0) {
      mesh.instanceMatrix.needsUpdate = true
      tintAttr.needsUpdate = true
    }
    return stamped
  }

  function update(dt) {
    if (!alive || !(dt > 0)) return
    let matDirty = false, tintDirty = false, count = 0
    for (let i = 0; i < SKID_MAX; i++) {
      const a = ages[i]
      if (a >= SKID_LIFE) continue
      const na = a + dt
      ages[i] = na
      if (na >= SKID_LIFE) {
        mesh.setMatrixAt(i, ZERO)
        tints[i * 4 + 3] = 0
        matDirty = true
        tintDirty = true
        continue
      }
      count++
      if (na > SKID_LIFE - SKID_FADE) {
        tints[i * 4 + 3] = baseA[i] * ((SKID_LIFE - na) / SKID_FADE)
        tintDirty = true
      }
    }
    alive = count
    if (matDirty) mesh.instanceMatrix.needsUpdate = true
    if (tintDirty) tintAttr.needsUpdate = true
    if (!alive) mesh.visible = false
  }

  function clear() {
    breakTrails()
    if (!alive) return
    ages.fill(SKID_LIFE + 1)
    for (let i = 0; i < SKID_MAX; i++) {
      mesh.setMatrixAt(i, ZERO)
      tints[i * 4 + 3] = 0
    }
    mesh.instanceMatrix.needsUpdate = true
    tintAttr.needsUpdate = true
    mesh.visible = false
    alive = 0
  }

  return {
    mesh,
    record,
    update,
    clear,
    breakTrails,
    get count() { return alive },
  }
}
