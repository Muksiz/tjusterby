// The crops on the tractors' fields (cropplan.js says which fields and where each plant stands): an InstancedMesh a
// field, built when the camera comes near. Each plant works out in the vertex shader how long ago the tractor's header
// cut it (the last of them, where up to three work the field): stubble just behind the tractor, then green sprouts, tall and ripe again when it comes back round. So all that
// changes in a frame is one uniform. Put away in winter and from far off. No shadows cast.
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, attribute, positionLocal, positionGeometry, float, vec3, mod, step, mix, min, smoothstep, sin, varying, diffuseColor } from 'three/tsl'
import { standardMat } from './material.js'
import { autumn } from './seasons.js'
import { wind } from '../assets/nature/tree.js'
import { cropGeometry } from '../assets/nature/crop.js'
import { plantField, roomOn, GROW } from './cropplan.js'
import { pressedDown } from './pressed.js'

// near, far: the camera's distance where they stand whole and are gone; r: a field this far from where the camera looks
// is drawn; thin: between these distances half of the plants are left out, a few at a time
export const CROP_REACH = { high: { near: 480, far: 620, r: 520, thin: [200, 330] }, low: { near: 200, far: 280, r: 220, thin: [0, 1] } }
// (more than 1000: three keeps the matrices in a vertex buffer: plants.js)
const MIN_CAP = 1001
// (a field no tractor works yet: as if its tractor started in a very long time)
const NEVER = 1e9

// tended: cropplan.js tendedFields; free(x, z), yAt(x, z): plants.js createPlants'
export function createCrops(scene, tended, { free, yAt, low = false }) {
  let quality = low ? 'low' : 'high'
  const group = new THREE.Group()
  group.name = 'crops'
  group.matrixAutoUpdate = false
  group.visible = false
  scene.add(group)
  const uRound = uniform(0).setGroup(renderGroup), uGrow = uniform(1).setGroup(renderGroup)
  const mat = standardMat({ vertexColors: true, roughness: .96, metalness: 0 })
  mat.userData.noSnow = true
  // (crop: where on the round it is cut, as an offset to what the tractors have driven; what they had driven when this
  // field's first started; the round's length; the plant's size. more: the same for its second and its third, and how far
  // apart on the round they drive)
  const crop = attribute('crop', 'vec4'), more = attribute('more', 'vec3'), h = positionGeometry.y
  // (how far one has driven since it cut the plant: a whole round, so ripe, if it hasn't yet)
  const since = (ahead, from) => { const d = mod(uRound.add(ahead), crop.z); return mix(crop.z, d, step(d, uRound.sub(from))) }
  const age = min(since(crop.x, crop.y), min(since(crop.x.add(more.z), more.x), since(crop.x.add(more.z.mul(2)), more.y))).div(crop.z)
  const grown = step(GROW.stubble, age)
  const height = mix(float(GROW.cut), smoothstep(GROW.stubble, GROW.tall, age).mul(1 - GROW.from).add(GROW.from), grown)
  const young = varying(grown.mul(smoothstep(GROW.green, GROW.ripe, age).oneMinus()))
  mat.fx.plants = {
    key: 'crops',
    post() {
      const k = height.mul(float(1).sub(autumn.mul(.6))).mul(uGrow)
      // (the whole plant sunk a little as they go, so what is gone is under the ground)
      positionLocal.y.subAssign(h.mul(crop.w).mul(float(1).sub(k)).add(float(1).sub(uGrow).mul(.2)))
      const sway = sin(wind.mul(1.7).add(positionLocal.x.mul(.35)).add(positionLocal.z.mul(.22))).mul(h).mul(k)
      positionLocal.x.addAssign(sway.mul(.1))
      positionLocal.z.addAssign(sway.mul(.05))
      pressedDown()
    },
    // (a sprout is green whatever it ripens to)
    tint() { diffuseColor.rgb.assign(mix(diffuseColor.rgb, vec3(.12, .3, .045), young.mul(.85))) },
  }
  const geos = {}
  const planted = q => ({ ...q, len: roundOf(q.P), mesh: null, s: null, stale: true, start: null, n: 0 })
  const fields = tended.map(planted)
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0)

  function build(q) {
    const list = plantField(q, { free }), n = list.length / 5
    q.stale = false
    q.n = n
    if (!q.mesh || q.mesh.instanceMatrix.count < n) {
      if (q.mesh) { group.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.dispose() }
      const cap = Math.max(MIN_CAP, n), g = new THREE.BufferGeometry(), own = geos[q.crop] ??= cropGeometry(q.crop)
      for (const k of ['position', 'normal', 'color']) g.setAttribute(k, own.attributes[k])
      g.setIndex(own.index)
      g.setAttribute('crop', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4))
      g.setAttribute('more', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3))
      const m = q.mesh = new THREE.InstancedMesh(g, mat, cap)
      m.name = 'crop ' + q.crop
      m.receiveShadow = true
      m.matrixAutoUpdate = false
      m.setColorAt(0, _c.setRGB(1, 1, 1))
      m.boundingSphere = new THREE.Sphere()
      group.add(m)
    }
    const m = q.mesh, C = m.geometry.attributes.crop
    q.s = new Float32Array(n)
    let y0 = Infinity, y1 = -Infinity
    for (let i = 0; i < n; i++) {
      const o = i * 5, y = yAt(list[o], list[o + 1]) - .03, size = list[o + 2], shade = .92 + .16 * ((i * .618) % 1)
      y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      m.setMatrixAt(i, _m.compose(_p.set(list[o], y, list[o + 1]), _q.setFromAxisAngle(UP, list[o + 3]), _s.setScalar(size)))
      m.setColorAt(i, _c.setRGB(shade, shade, shade))
      C.setZ(i, q.len); C.setW(i, size)
      q.s[i] = list[o + 4]
    }
    if (n) m.boundingSphere.set(_p.set(q.f.x, (y0 + y1) / 2, q.f.z), Math.hypot(q.f.w, q.f.d) / 2 + (y1 - y0) / 2 + 2)
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    time(q)
  }
  // the plants' times to be cut, by where the field's tractors started
  function time(q) {
    const { crop: C, more: M } = q.mesh.geometry.attributes, at = q.start, from = k => at?.from[k] ?? NEVER, apart = q.len / roomOn(q.f)
    for (let i = 0; i < q.n; i++) { C.setX(i, (at ? at.s0 : 0) - q.s[i] + q.len); C.setY(i, from(0)); M.setXYZ(i, from(1), from(2), apart) }
    C.needsUpdate = M.needsUpdate = true
  }

  return {
    group, fields,
    // one more field tilled (a tractor put down on it)
    add(q) { fields.push(planted(q)) },
    // every frame: how far the tractors have driven, and where those on each field started (vehicles.js tractors.round, starts)
    drive(round, starts) {
      uRound.value = round
      for (let i = 0; i < fields.length; i++) {
        const q = fields[i], at = starts[i] ?? null
        if (q.start === at) continue
        q.start = at
        if (q.mesh && !q.stale) time(q)
      }
    },
    // every frame, as plants.js update. Plants at most one field
    update(target, dist, hidden = false) {
      const R = CROP_REACH[quality]
      group.visible = !hidden && dist < R.far
      if (!group.visible) return
      uGrow.value = Math.min(1, (R.far - dist) / (R.far - R.near))
      const share = 1 - .5 * Math.min(1, Math.max(0, (dist - R.thin[0]) / (R.thin[1] - R.thin[0])))
      let built = false
      for (const q of fields) {
        const on = Math.hypot(q.f.x - target.x, q.f.z - target.z) < R.r
        if (on && q.stale && !built) { build(q); built = true }
        if (!q.mesh) continue
        q.mesh.count = Math.round(q.n * share)
        q.mesh.visible = on && q.n > 0
      }
    },
    // the ground or what stands on it changed in (x0, z0)-(x1, z1): those fields planted again
    refresh(x0 = -Infinity, z0 = -Infinity, x1 = Infinity, z1 = Infinity) {
      for (const q of fields) { const r = Math.hypot(q.f.w, q.f.d) / 2; if (q.f.x + r >= x0 && q.f.x - r <= x1 && q.f.z + r >= z0 && q.f.z - r <= z1) q.stale = true }
    },
    setQuality(isLow) { quality = isLow ? 'low' : 'high' },
  }
}
// the length of a closed round of points
export function roundOf(P) {
  let len = 0
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]) }
  return len
}
