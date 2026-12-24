// What the data center's plan (world/datacenter/dcplan.js) looks like: its meshes, and the few materials everything shares. Every pixel
// takes the light baked for its room (world/datacenter/dclight.js) from one volume texture, twice for what shines, and on top of it
// comes three.js's own: a shadow-casting lamp in the room one is in, a few that move, and the room's picture in what is polished.
import { Fn, atan, attribute, cameraPosition, clamp, cos, dot, float, floor, fract, hash, instanceIndex, max, min, mix, mx_noise_float, normalLocal, normalMap, normalView, normalWorld, positionGeometry, positionLocal, positionViewDirection, positionWorld, pow, reflect, renderGroup, select, sin, smoothstep, step, texture, texture3D, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { Buf } from '../../world/datacenter/dckit.js'
import { SHEET } from './artlist.js'

const NONE = { b0: new THREE.Vector3(), sc: new THREE.Vector3(1, 1, 1), n: new THREE.Vector3(1, 1, 1), row: 0, power: { v: 1 }, flip: new THREE.Vector2(0, 0) }
const per = (v, f) => uniform(v).onObjectUpdate(({ object }) => f(object.userData.dc ?? NONE))
export const roomLight = b => ({ b0: new THREE.Vector3(b.x0, b.y0, b.z0), sc: new THREE.Vector3(b.w / (b.x1 - b.x0), b.h / (b.y1 - b.y0), b.d / (b.z1 - b.z0)), n: new THREE.Vector3(b.w, b.h, b.d), row: b.row, power: { v: 1 }, flip: new THREE.Vector2(0, 0) })

export function dcMaterials({ tone, relief, sheet, baked, low = false }) {
  const U = v => uniform(v).setGroup(renderGroup), clock = U(0), wind = U(new THREE.Vector2(.3, .1)), glowK = U(1), eye = U(new THREE.Vector3())
  const half = new Uint16Array(baked.light.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.min(200, baked.light[i]))
  const vol = (data, type) => { const t = new THREE.Data3DTexture(data, baked.w, baked.h, baked.d); t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t }
  const light = vol(half, THREE.HalfFloatType), way = vol(baked.way, THREE.UnsignedByteType), dims = vec3(baked.w, baked.h, baked.d)
  const b0 = per(new THREE.Vector3(), d => d.b0), sc = per(new THREE.Vector3(), d => d.sc), n3 = per(new THREE.Vector3(), d => d.n), row = per(0, d => d.row), power = per(1, d => d.power.v), flip = per(new THREE.Vector2(), d => d.flip)
  // (what is mirrored under the lake reads the light of what it mirrors)
  const real = p => vec3(p.x, mix(p.y, flip.x.mul(2).sub(p.y), flip.y), p.z)
  const cellOf = p => { const c = clamp(real(p).sub(b0).mul(sc), vec3(.5), n3.sub(.5)); return vec3(c.x, c.y.add(row), c.z).div(dims) }
  const col = attribute('color', 'vec4'), fin = attribute('finish', 'vec4'), ink = col.rgb.pow(2.2), surf = fin.x.mul(255).round(), isArt = step(250, surf)

  function make({ instanced = false, sway = 0, glass = false, grow = '' } = {}) {
    const m = new THREE.MeshStandardNodeMaterial(), tint = instanced ? attribute('tint', 'vec3') : vec3(1), layer = min(surf, 60).toVar()
    const t = texture(tone, uv()).depth(layer), art = texture(sheet, uv()), base = mix(t.rgb.mul(2), art.rgb, isArt).mul(ink).mul(tint).toVar()
    const rough = clamp(fin.y.add(t.a.sub(.5).mul(isArt.oneMinus())), .04, 1).toVar(), metal = fin.z
    const bump = texture(relief, uv()).depth(layer).xyz
    m.normalNode = normalMap(mix(bump, vec3(.5, .5, 1), isArt))
    m.colorNode = glass ? vec4(base, 1) : base; m.roughnessNode = rough; m.metalnessNode = metal
    const N = normalWorld, at = positionWorld.add(N.mul(.45)), c = cellOf(at).toVar(), E = texture3D(light, c).rgb.mul(power).toVar(), w4 = texture3D(way, c).toVar(), D = w4.xyz.mul(2).sub(1), one = w4.a
    const falls = max(float(.16), one.mul(dot(D, N)).mul(1.5).add(one.mul(-.35)).add(1)), V = cameraPosition.sub(positionWorld).normalize(), R = reflect(V.negate(), N), facing = max(0, dot(N, V))
    // what a smooth thing mirrors: the light further on the way its reflection goes, and the lamp itself
    const E2 = low ? E : texture3D(light, cellOf(positionWorld.add(R.mul(rough.oneMinus().mul(3).add(.7))))).rgb.mul(power), F = mix(vec3(.04), base, metal), fres = F.add(max(vec3(rough.oneMinus()).sub(F), 0).mul(pow(facing.oneMinus(), 5)))
    const lobe = pow(max(0, dot(R, D)), mix(90, 3, rough)).mul(mix(7, .7, rough)).mul(one)
    // blinking: each lamp its own beat, on its own machine
    const id = instanced ? float(instanceIndex) : float(0), beat = fin.w.mul(255), tick = floor(clock.mul(beat.mul(.037).add(1.2)).add(beat.mul(3.7)).add(id.mul(.37))), on = select(beat.lessThan(.5), 1, step(.42, hash(tick.add(beat.mul(17)).add(id.mul(31)))).mul(.93).add(.07))
    const glow = base.mul(col.a).mul(3.4).mul(on).mul(glowK).mul(mix(float(1), power, .8))
    m.emissiveNode = base.mul(metal.oneMinus()).mul(E).mul(falls).add(fres.mul(E2.mul(rough.oneMinus().mul(.7).add(.25)).add(E.mul(lobe)))).add(glow)
    m.envMapIntensity = .5
    if (sway) { const k = positionGeometry.y.max(0), p = positionWorld.xz, g = sin(clock.mul(1.7).add(p.x.mul(.35)).add(p.y.mul(.22))).add(sin(clock.mul(3.1).add(p.x.mul(1.3)).sub(p.y.mul(.9))).mul(.35)); m.positionNode = positionLocal.add(vec3(wind.x, 0, wind.y).mul(g.mul(.5).add(.5)).mul(k.mul(k)).mul(sway)) }
    // what is only there when one comes near: a floor that rises, things that take the place of a grey block
    // what hangs in the air and turns; what always has its face to whoever looks (the way it is lit turns with it)
    if (grow === 'svavar' || grow === 'foljer') { const o = attribute('org', 'vec3'), f = o.x.mul(1.7).add(o.z.mul(2.3)), a = grow === 'svavar' ? sin(clock.mul(.23).add(f)).mul(1.1) : atan(eye.x.sub(o.x), eye.z.sub(o.z)), c = cos(a), s = sin(a), turn = v => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); m.positionNode = Fn(() => { normalLocal.assign(turn(normalLocal)); return o.add(turn(positionLocal.sub(o))).add(vec3(0, grow === 'svavar' ? sin(clock.mul(.6).add(f)).mul(.12) : 0, 0)) })() } else if (grow) { const o = attribute('org', 'vec3'), k = smoothstep(grow === 'golv' ? 13 : 9, grow === 'golv' ? 8 : 6.5, o.distance(eye)), q = grow === 'kub' ? k.oneMinus() : k; m.positionNode = o.add(positionLocal.sub(o).mul(q)).add(vec3(0, grow === 'golv' ? k.oneMinus().mul(-2.4) : 0, 0)) }
    if (glass) { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.forceSinglePass = true; m.opacityNode = clamp(pow(facing.abs().oneMinus(), 3).mul(.55).add(.1).add(col.a), 0, .95) }
    return m
  }
  const made = new Map(), get = o => { const k = JSON.stringify(o); if (!made.has(k)) made.set(k, make(o)); return made.get(k) }
  // the same shape with no colour, for depthFirst below: a hair further off, so that the two passes can't fight over a pixel
  const depths = new Map(), depthOf = m => { let d = depths.get(m); if (!d) { d = new THREE.MeshBasicNodeMaterial({ fog: false, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); d.positionNode = m.positionNode; depths.set(m, d) } return d }
  // the soft dark under things
  const blob = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  blob.colorNode = vec3(0); blob.opacityNode = col.a.mul(pow(max(0, uv().dot(uv()).oneMinus()), 1.5))
  return { get, depthOf, blob, clock, wind, glowK, eye, textures: [light, way], cellOf, light, power, dispose() { for (const m of made.values()) m.dispose(); for (const m of depths.values()) m.dispose(); blob.dispose(); light.dispose(); way.dispose() } }
}

export function geometryOf(b) {
  const g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm))
  set('position', b.pos.slice(0, b.n * 3), 3, false); set('normal', b.nrm.slice(0, b.n * 4), 4, true); set('color', b.col.slice(0, b.n * 4), 4, true); set('finish', b.fin.slice(0, b.n * 4), 4, true); set('uv', b.uv.slice(0, b.n * 2), 2, false)
  g.setIndex(new THREE.BufferAttribute(b.n < 65536 ? new Uint16Array(b.idx.subarray(0, b.m)) : b.idx.slice(0, b.m), 1)); g.computeBoundingSphere()
  return g
}
// Lays a mesh's depth down before anything is coloured, so that a pixel covered a dozen times (shelves, stalks, racks) is lit
// once: the light is what costs here, not the triangles. A child of the mesh, so it is hidden, moved and left out with it.
export function depthFirst(m, M) {
  const d = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, M.depthOf(m.material), m.count) : new THREE.Mesh(m.geometry, M.depthOf(m.material))
  if (d.isInstancedMesh) { d.instanceMatrix = m.instanceMatrix; d.boundingSphere = m.boundingSphere }
  d.name = `${m.name} depth`; d.renderOrder = -1; d.matrixAutoUpdate = false; d.userData.dc = m.userData.dc; m.add(d)
}
// a model set down at it.m written into b as if it had been built there: what there are few of costs no draw of its own
const byte = new Uint8Array(256 * 256); for (let i = 0; i < 256; i++) for (let j = 0; j < 256; j++) byte[i * 256 + j] = Math.round(i * j / 255)
function pour(b, src, { m, tint }) {
  const at = b.n, l = [0, 1, 2].map(i => m[i] ** 2 + m[i + 4] ** 2 + m[i + 8] ** 2), T = [tint >> 16 & 255, tint >> 8 & 255, tint & 255]
  b.room(src.n, src.m)
  for (let i = 0; i < src.n; i++) {
    const p = i * 3, q = i * 4, x = src.pos[p], y = src.pos[p + 1], z = src.pos[p + 2], e = src.nrm[q] / l[0], f = src.nrm[q + 1] / l[1], g = src.nrm[q + 2] / l[2], o = (at + i) * 3, u = (at + i) * 4
    for (let k = 0; k < 3; k++) b.pos[o + k] = m[k * 4] * x + m[k * 4 + 1] * y + m[k * 4 + 2] * z + m[k * 4 + 3]
    const nx = m[0] * e + m[1] * f + m[2] * g, ny = m[4] * e + m[5] * f + m[6] * g, nz = m[8] * e + m[9] * f + m[10] * g, n = 127 / (Math.hypot(nx, ny, nz) || 1)
    b.nrm[u] = nx * n; b.nrm[u + 1] = ny * n; b.nrm[u + 2] = nz * n
    for (let k = 0; k < 3; k++) b.col[u + k] = byte[src.col[q + k] * 256 + T[k]]
    b.col[u + 3] = src.col[q + 3]; b.fin.set(src.fin.subarray(q, q + 4), u); b.uv[(at + i) * 2] = src.uv[i * 2]; b.uv[(at + i) * 2 + 1] = src.uv[i * 2 + 1]
  }
  // (mirrored: the other way round)
  const turned = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]) < 0
  for (let i = 0; i < src.m; i += 3) { b.idx[b.m + i] = at + src.idx[i]; b.idx[b.m + i + 1] = at + src.idx[i + (turned ? 2 : 1)]; b.idx[b.m + i + 2] = at + src.idx[i + (turned ? 1 : 2)] }
  b.n += src.n; b.m += src.m
}
// A room's meshes: its own walls and things, and what stands in it many times over, in squares of 24 m. small: what is left out from further off
const SWAY = { stalk: .035, reed: .06 }, GROW = ['golv', 'sak', 'kub', 'svavar', 'foljer'], CELL = 24, POUR = 9000, _m = new THREE.Matrix4(), _c = new THREE.Color()
export function buildRoom(r, kit, M, geos) {
  const group = new THREE.Group(), small = [], moving = {}
  group.name = r.id
  const add = (m, name) => { m.name = name; m.userData.dc = r.light; m.matrixAutoUpdate = false; group.add(m); return m }
  for (const [list, b] of Object.entries(r.buf)) {
    if (!b.n) continue
    const g = geometryOf(b), m = add(new THREE.Mesh(g, list === 'blob' ? M.blob : M.get({ glass: list === 'glass' })), `${r.id} ${list}`)
    m.receiveShadow = list === 'solid'; m.castShadow = list === 'solid'; if (list === 'blob') m.renderOrder = 1; if (list === 'glass') m.renderOrder = 3
    if (list === 'fine') small.push(m)
  }
  const poured = new Map()
  for (const [name, all] of Object.entries(r.put)) {
    const [model, tag] = name.split('@'), cells = new Map(), src = kit.models.get(model)
    // contact shadows are always poured: they lie flat, and are drawn in one go
    if (src.buf.blob) for (const it of all) { const k = `blob|${Math.floor(it.m[3] / CELL)},${Math.floor(it.m[7] / CELL)},${Math.floor(it.m[11] / CELL)}`; let b = poured.get(k); if (!b) poured.set(k, b = new Buf(256)); pour(b, src.buf.blob, it) }
    for (const it of all) { const k = tag ? tag : `${Math.floor(it.m[3] / CELL)},${Math.floor(it.m[7] / CELL)},${Math.floor(it.m[11] / CELL)}`; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(it) }
    for (const [k, items] of cells) for (const list of Object.keys(src.buf)) {
      if (list === 'blob') continue
      if (!tag && !SWAY[model] && src.buf[list].m / 3 * items.length < POUR) { const q = `${list}|${k}`; let b = poured.get(q); if (!b) poured.set(q, b = new Buf(1024)); for (const it of items) pour(b, src.buf[list], it); continue }
      let base = geos.get(`${model}|${list}`)
      if (!base) geos.set(`${model}|${list}`, base = geometryOf(src.buf[list]))
      const g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.boundingSphere = base.boundingSphere
      const tint = new Float32Array(items.length * 3), m = new THREE.InstancedMesh(g, M.get({ instanced: true, sway: SWAY[model] ?? 0, glass: list === 'glass', grow: GROW.includes(tag) ? tag : '' }), items.length)
      items.forEach((it, i) => { const a = it.m; _m.set(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0, 0, 0, 1); m.setMatrixAt(i, _m); _c.set(it.tint); tint[i * 3] = _c.r; tint[i * 3 + 1] = _c.g; tint[i * 3 + 2] = _c.b })
      g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3)); m.computeBoundingSphere()
      if (GROW.includes(tag)) g.setAttribute('org', new THREE.InstancedBufferAttribute(new Float32Array(items.flatMap(it => [it.m[3], it.m[7], it.m[11]])), 3))
      add(m, `${r.id} ${model}`); m.castShadow = list === 'solid' && !SWAY[model]; m.receiveShadow = list === 'solid'
      if (list === 'fine') small.push(m)
      if (tag) (moving[tag] ??= []).push(m)
    }
  }
  for (const [k, b] of poured) {
    const list = k.split('|')[0], m = add(new THREE.Mesh(geometryOf(b), list === 'blob' ? M.blob : M.get({ glass: list === 'glass' })), `${r.id} things ${list}`)
    m.receiveShadow = m.castShadow = list === 'solid'; if (list === 'blob') m.renderOrder = 1; if (list === 'glass') m.renderOrder = 3
    if (list === 'fine') small.push(m)
  }
  return { group, small, moving }
}

// ---------- light in the air ----------
export function airMaterials(M) {
  const add = () => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  const shaft = new THREE.MeshBasicNodeMaterial({ ...add(), side: THREE.DoubleSide }), c = attribute('color', 'vec4'), edge = normalView.dot(positionViewDirection).abs()
  const drift = mx_noise_float(positionWorld.mul(vec3(.5, .22, .5)).add(vec3(M.clock.mul(.05), M.clock.mul(-.04), 0))).mul(.5).add(.75)
  shaft.colorNode = c.rgb; shaft.opacityNode = c.a.mul(pow(edge, 2.2)).mul(pow(uv().y.oneMinus(), 1.4)).mul(drift).mul(smoothstep(.4, 3, positionWorld.distance(cameraPosition))).mul(M.power)
  const halo = new THREE.MeshBasicNodeMaterial({ ...add() }), h = attribute('tint', 'vec4'), d = uv().sub(.5).length().mul(2)
  halo.colorNode = h.rgb; halo.opacityNode = h.a.mul(pow(max(0, d.oneMinus()), 2.6)).mul(M.power)
  return { shaft, halo }
}
export function buildAir(r, A) {
  const out = new THREE.Group()
  if (r.shafts.length) {
    const pos = [], nor = [], col = [], uvs = [], idx = [], N = 14, a = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3()
    for (const [x, y, z, x1, y1, z1, r0, r1, c, k] of r.shafts) {
      a.set(x, y, z); d.set(x1 - x, y1 - y, z1 - z); const l = d.length(); d.normalize(); u.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); v.crossVectors(d, u); _c.set(c)
      const b = pos.length / 3
      for (let i = 0; i <= N; i++) for (const t of [0, 1]) { const g = i / N * Math.PI * 2, R = t ? r1 : r0, e = Math.cos(g), f = Math.sin(g); pos.push(x + d.x * l * t + (u.x * e + v.x * f) * R, y + d.y * l * t + (u.y * e + v.y * f) * R, z + d.z * l * t + (u.z * e + v.z * f) * R); nor.push(u.x * e + v.x * f, u.y * e + v.y * f, u.z * e + v.z * f); col.push(_c.r, _c.g, _c.b, k); uvs.push(i / N, t) }
      for (let i = 0; i < N; i++) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeBoundingSphere()
    const m = new THREE.Mesh(g, A.shaft); m.name = `${r.id} shafts`; m.userData.dc = r.light; m.renderOrder = 6; m.matrixAutoUpdate = false; out.add(m)
  }
  if (r.halos.length) {
    const g = new THREE.PlaneGeometry(1, 1), m = new THREE.InstancedMesh(g, A.halo, r.halos.length), t = new Float32Array(r.halos.length * 4)
    r.halos.forEach(([, , , , c, k], i) => { _c.set(c); t.set([_c.r, _c.g, _c.b, k], i * 4) })
    g.setAttribute('tint', new THREE.InstancedBufferAttribute(t, 4)); m.frustumCulled = false; m.name = `${r.id} halos`; m.userData.dc = r.light; m.renderOrder = 7; m.matrixAutoUpdate = false
    const at = new THREE.Vector3(), s = new THREE.Vector3()
    // turned to the eye, and drawn a little nearer than they are, off the lamp's own face
    m.userData.face = (cam, eye) => { r.halos.forEach(([x, y, z, w], i) => { at.set(x, y, z); s.copy(eye).sub(at); const l = s.length(); at.addScaledVector(s, Math.min(.3, .3 / Math.max(l, .01) * .8)); _m.compose(at, cam.quaternion, s.setScalar(w)); m.setMatrixAt(i, _m) }); m.instanceMatrix.needsUpdate = true }
    m.userData.face({ quaternion: new THREE.Quaternion() }, at); out.add(m)
  }
  return out
}
// Motes round the eye, the same few thousand everywhere: dust, fireflies, drops that fall upwards. fall: metres a second; set() takes a room's
export function buildMotes(M, n = 1500) {
  const U = v => uniform(v).setGroup(renderGroup), colour = U(new THREE.Color(1, 1, 1)), size = U(.01), fall = U(new THREE.Vector3(0, -.05, 0)), share = U(1), strength = U(.5), stretch = U(1), twinkle = U(0), S = 14
  const g = new THREE.PlaneGeometry(1, 1), m = new THREE.InstancedMesh(g, null, n), id = float(instanceIndex), seed = varying(hash(id.add(3))), start = vec3(hash(id), hash(id.add(7919)), hash(id.add(15013))).mul(S)
  const p = start.add(fall.mul(M.clock)).add(vec3(sin(M.clock.mul(.4).add(id)), 0, cos(M.clock.mul(.33).add(id.mul(1.7)))).mul(.22)), near = fract(p.sub(cameraPosition).div(S)).sub(.5).mul(S).add(cameraPosition)
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), dir = cameraPosition.sub(near).normalize(), side = vec3(dir.z, 0, dir.x.negate()).normalize(), up = mix(dir.cross(side), vec3(0, 1, 0), step(1.5, stretch)), q = positionGeometry.xy.mul(size).mul(seed.mul(.8).add(.5)).mul(vec2(1, stretch))
  mat.positionNode = near.add(side.mul(q.x)).add(up.mul(q.y)); mat.colorNode = colour
  const away = varying(near.distance(cameraPosition)), flick = mix(float(1), sin(M.clock.mul(seed.mul(2).add(.6)).add(seed.mul(60))).max(0).pow(3), twinkle)
  mat.opacityNode = strength.mul(max(0, uv().sub(.5).length().mul(2).oneMinus())).mul(step(varying(hash(id.add(77))), share)).mul(smoothstep(.3, 1.2, away)).mul(smoothstep(7, 4, away)).mul(flick)
  m.material = mat; m.frustumCulled = false; m.renderOrder = 8; m.name = 'motes'; const I = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, I)
  m.userData.set = ({ c = 0xffffff, s = .012, v = [0, -.03, 0], share: h = .5, k = .35, stretch: e = 1, twinkle: w = 0 } = {}) => { colour.value.set(c); size.value = s; fall.value.fromArray(v); share.value = h; strength.value = k; stretch.value = e; twinkle.value = w }
  return m
}

// ---------- skies and surfaces of their own ----------
// a sky on a ceiling of screens: clouds in big pixels, the sun a square, and a patch that has lost its signal
export function screenSky(M, sheet, rect, { evening = false } = {}) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), p = positionWorld.xz, px = floor(p.mul(4)).div(4), tile = floor(p.div(3)), wide = px.mul(.055).add(vec2(M.clock.mul(.012), 0)), n = mx_noise_float(vec3(wide, M.clock.mul(.01))).add(mx_noise_float(vec3(wide.mul(3.1), 4)).mul(.4))
  const blue = evening ? mix(vec3(.95, .42, .2), vec3(.32, .3, .55), smoothstep(-40, 50, p.x)) : mix(vec3(.16, .42, .86), vec3(.4, .66, .95), smoothstep(-30, 40, p.y)), sky = mix(blue, evening ? vec3(1, .68, .5) : vec3(.96, .97, 1), smoothstep(.02, .5, n)), sun = step(max(px.x.sub(62).abs(), px.y.add(6).abs()), 2.4)
  const seam = step(.985, max(fract(p.x.div(3)), fract(p.y.div(3)))), off = step(.965, hash(tile.x.mul(31).add(tile.y.mul(57)).add(400))), flicker = step(.997, hash(tile.x.add(tile.y.mul(91)).add(floor(M.clock.mul(7)).mul(13)).add(900)))
  // (u, v over the patch, onto the sheet's picture)
  const [u0, v0, u1, v1] = [rect.x / SHEET, 1 - (rect.y + rect.h) / SHEET, (rect.x + rect.w) / SHEET, 1 - rect.y / SHEET], q = p.sub(vec2(36, 9)).div(vec2(12, 9)), inside = step(0, q.x).mul(step(q.x, 1)).mul(step(0, q.y)).mul(step(q.y, 1)), lost = texture(sheet, vec2(mix(u0, u1, clamp(q.x, 0, 1)), mix(v0, v1, clamp(q.y, 0, 1)))).rgb
  let c = mix(sky, evening ? vec3(1, .8, .5).mul(2) : vec3(1, .97, .8).mul(2.6), evening ? 0 : sun)
  if (!evening) c = mix(c, lost, inside)
  m.colorNode = mix(c.mul(off.oneMinus().mul(.97).add(.03)).mul(flicker.oneMinus()), vec3(.02), seam.mul(.7)).mul(1.15)
  return m
}
// still black water: what stands in it is drawn once more upside down below (datacenterworld.js); this veils it
export function blackWater(M) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p = positionWorld.xz, r = mx_noise_float(vec3(p.mul(.9), M.clock.mul(.35))).add(mx_noise_float(vec3(p.mul(2.7), M.clock.mul(.6))).mul(.4)), V = cameraPosition.sub(positionWorld).normalize(), f = pow(V.y.oneMinus(), 3)
  m.colorNode = mix(vec3(.004, .012, .018), vec3(.05, .16, .2), smoothstep(.35, .9, r).mul(.6).mul(f)); m.opacityNode = mix(float(.86), .34, f).add(r.mul(.08))
  return m
}
// a screen that shows a picture taken in the place itself
export function liveScreen(map, M) { const m = new THREE.MeshBasicNodeMaterial({ fog: false }), line = sin(uv().y.mul(340)).mul(.06).add(.94), n = hash(floor(uv().mul(vec2(160, 100))).dot(vec2(1, 160)).add(floor(M.clock.mul(12)).mul(7))).mul(.022); m.colorNode = texture(map, vec2(uv().x, uv().y.oneMinus())).rgb.mul(vec3(.8, 1, .95)).mul(3).mul(line).add(n); return m }
