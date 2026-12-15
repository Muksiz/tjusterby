// The compare page (compare.html, dev server only): the old assets and the high-detail set drawn on the same spot of the
// real map, in three ways: side by side (two views, one camera), a slider (one view, the divider moves), and the swap
// itself (both sets in one scene, dissolving into each other by distance from the camera, the way the game will swap
// them as the view comes down from the map). The cameras: the map's, a driver's, a walker's, a close-up, the trees.
import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createWorldRenderer } from '../world/material.js'
import { NIGHT_MATS } from '../world/kit.js'
import { loadArea, buildGround, buildOld, buildNew } from './area.js'
import { swapUniforms, takePart } from './swap.js'
import { hdAmount } from './swapmath.js'
import { carGeo } from '../assets/vehicles/car.js'
import { trafficCar } from './car.js'
import { hdMaterials } from './materials.js'
import { MAT } from '../world/kit.js'
import { MODELS } from '../assets/vehicles/models.js'
import { VEHICLES } from './vehicles.js'

const $ = s => document.querySelector(s)
const Q = new URLSearchParams(location.search)
const state = { mode: Q.get('mode') ?? 'side', view: Q.get('view') ?? 'map', time: Q.get('time') ?? 'day', wire: Q.has('wire'), split: .5, blend: 1, near: 26, far: 48, playing: false }

let renderer, backend
try { ({ renderer, backend } = await createWorldRenderer({ antialias: true, forceWebGL: Q.has('webgl') })) } catch (e) { $('#err').style.display = 'grid'; $('#errmsg').textContent = String(e); throw e }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
document.body.prepend(renderer.domElement)

const data = await loadArea(`./src/assets-hd/area/${Q.get('area') ?? 'suburb'}.json`)
const C = new THREE.Vector3((data.box[0] + data.box[2]) / 2, 0, (data.box[1] + data.box[3]) / 2); C.y = data.height(C.x, C.z)

// ---------- scene: one rig, the two sets, shown in turn ----------
const scene = new THREE.Scene()
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4f6a3f, 1.15), sun = new THREE.DirectionalLight(0xfff1d6, 2.6)
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 })
sun.shadow.bias = -.0004; sun.shadow.normalBias = .05
scene.add(hemi, sun, sun.target)
scene.fog = new THREE.Fog(0xbcd4e6, 90, 330); scene.background = new THREE.Color(0xbcd4e6)
const ground = buildGround(data), old = buildOld(data), hd = buildNew(data)
scene.add(ground, old, hd)
// a row of cars on the road, the old car in the old set and the new car (on the same places) in the new (?view=cars)
{
  const road0 = data.roads.find(r => r.name === 'Tolkisvägen') ?? data.roads[0], M = hdMaterials(), cm = trafficCar(M), n = 7
  const paints = [0xc8312a, 0xf4f4f2, 0x2f6fb3, 0x1d1f21, 0x9aa3a8, 0xe4b45c, 0x3d7a4d]
  const oldM = new THREE.InstancedMesh(carGeo, MAT.vcShiny, n), p = new THREE.InstancedMesh(cm.paint, M.carPaint, n), r = new THREE.InstancedMesh(cm.rest, M.carRest, n)
  p.instanceMatrix = r.instanceMatrix = oldM.instanceMatrix
  const o3 = new THREE.Object3D(), i0 = Math.floor(road0.pts.length * .35)
  for (let i = 0; i < n; i++) {
    const a = road0.pts[Math.min(road0.pts.length - 2, i0 + i * 4)], b = road0.pts[Math.min(road0.pts.length - 1, i0 + i * 4 + 1)], lane = i % 2 ? 1.2 : -1.2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
    o3.position.set(a[0] - dz / l * lane, a[2] + .05, a[1] + dx / l * lane); o3.rotation.set(0, -Math.atan2(dz, dx) + (i % 2 ? Math.PI : 0), 0); o3.scale.setScalar(.9); o3.updateMatrix()
    oldM.setMatrixAt(i, o3.matrix); oldM.setColorAt(i, new THREE.Color(paints[i])); p.setColorAt(i, new THREE.Color(paints[i]))
  }
  oldM.frustumCulled = p.frustumCulled = r.frustumCulled = false; p.castShadow = r.castShadow = oldM.castShadow = true
  old.add(oldM); hd.add(p, r)
}
// the single vehicles that have a new model (VEHICLES), the old one in the old set and the new in the new, in a row on the road at
// the size they are drawn at in the game (?view=vehicles)
const row = { at: [0, 0, 0], d: [1, 0], n: 0 }
{
  const road0 = data.roads.find(r => r.name === 'Tolkisvägen') ?? data.roads[0], M = hdMaterials(), i0 = Math.floor(road0.pts.length * .35)
  const a = road0.pts[i0], b = road0.pts[Math.min(road0.pts.length - 1, i0 + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  let k = 0
  for (const kind of Object.keys(VEHICLES).filter(q => q !== 'dragbil')) {
    const o = MODELS[kind](), at = k++ * 16, lane = -1.2
    o.scale.setScalar(.7); o.rotation.y = -Math.atan2(d[1], d[0])
    o.position.set(a[0] + d[0] * (at + 8) - d[1] * lane, a[2] + .05, a[1] + d[1] * (at + 8) + d[0] * lane)
    const n = new THREE.Group(); n.position.copy(o.position); n.rotation.copy(o.rotation); n.scale.copy(o.scale)
    // (each part of the new model in the place of the old part: the vehicle's own, its trailer, its tipper)
    const model = VEHICLES[kind](M), paint = o.userData.hdPaint?.material.color.getHex() ?? 0xffffff
    for (const [name, host] of [['root', o], ['trailer', o.userData.trailer], ['bed', o.userData.bed]]) {
      if (!model[name] || !host) continue
      const part = new THREE.Group(); if (host !== o) part.position.copy(host.position)
      for (const [mat, geo] of model[name]) {
        const m = new THREE.Mesh(geo, mat === M.carPaint ? M.carPaint.clone() : mat); if (mat === M.carPaint) { m.material.color.set(paint); takePart(m.material, 'hd') }
        m.castShadow = true; part.add(m)
      }
      n.add(part)
    }
    old.add(o); hd.add(n)
    Object.assign(row, { at: [a[0], a[2] + .05, a[1]], d, n: k })
  }
}
// materials of the old set take part in the swap too (dithered away where the high-detail set takes over)
old.traverse(m => { if (m.isMesh) for (const mat of [].concat(m.material)) takePart(mat, 'old') })

const camera = new THREE.PerspectiveCamera(36, 1, .1, 900)
const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true; controls.dampingFactor = .12; controls.maxPolarAngle = Math.PI * .497

// ---------- times of day ----------
const TIMES = {
  day: { sun: [.9, .55, .5], sunC: 0xfff1d6, sunI: 2.6, hemi: 1.15, bg: 0xbcd4e6, night: 0 },
  dusk: { sun: [-.9, .16, .4], sunC: 0xffa860, sunI: 1.9, hemi: .55, bg: 0xe8a77e, night: .55 },
  night: { sun: [-.3, .5, -.4], sunC: 0x7f9bd6, sunI: .35, hemi: .22, bg: 0x0d1626, night: 1 },
}
const sunOff = new THREE.Vector3()
function setTime(t) {
  const T = TIMES[t]; state.time = t
  sunOff.set(T.sun[0] * 90, T.sun[1] * 90 + 8, T.sun[2] * 90)
  sun.color.set(T.sunC); sun.intensity = T.sunI; hemi.intensity = T.hemi
  scene.background.set(T.bg); scene.fog.color.set(T.bg)
  for (const [m, day, night] of NIGHT_MATS) m.emissiveIntensity = day + (night - day) * T.night
}

// ---------- cameras ----------
const road = data.roads.find(r => r.name === 'Tolkisvägen') ?? data.roads[0]
const nearest = (list, p) => list.reduce((b, t) => Math.hypot(t.x - p.x, t.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? t : b)
function viewOf(name) {
  const eye = (x, z, up = 1.3) => new THREE.Vector3(x, data.height(x, z) + up, z)
  if (name === 'map') return { pos: C.clone().add(new THREE.Vector3(0, 62, 58)), target: C.clone(), fov: 36 }
  if (name === 'drive') {
    // on the road, a little behind the middle of the line, looking along it, at a driver's eye
    const i = Math.floor(road.pts.length * .35), p = road.pts[i], q = road.pts[Math.min(road.pts.length - 1, i + 6)]
    const d = new THREE.Vector2(q[0] - p[0], q[1] - p[1]).normalize(), side = new THREE.Vector2(-d.y, d.x)
    const x = p[0] - side.x * 1.2, z = p[1] - side.y * 1.2
    return { pos: new THREE.Vector3(x, p[2] + 1.1, z), target: new THREE.Vector3(x + d.x * 16, p[2] + .9, z + d.y * 16), fov: 58 }
  }
  // (a house of the showroom by number: ?view=house:3, seen from its front a little to the side)
  if (name.startsWith('house:')) {
    const hh = data.houses[+name.slice(6)] ?? data.houses[0], fv = new THREE.Vector2(Math.sin(hh.a), Math.cos(hh.a)), dist = Math.max(hh.w, hh.d) * .9 + 6
    return { pos: new THREE.Vector3(hh.x + fv.x * dist - fv.y * dist * .35, hh.y + 2.2, hh.z + fv.y * dist + fv.x * dist * .35), target: new THREE.Vector3(hh.x, hh.y + hh.h * .55, hh.z), fov: 45 }
  }
  if (name === 'vehicles') {
    // (from the road's other side and a little ahead of the row's middle, looking across it)
    const { at: [x, y, z], d, n } = row, mid = 8 + (n - 1) * 8, cx = x + d[0] * mid, cz = z + d[1] * mid
    return { pos: new THREE.Vector3(cx + d[1] * 14 - d[0] * 12, y + 4.5, cz - d[0] * 14 - d[1] * 12), target: new THREE.Vector3(cx, y + 1.8, cz), fov: 46 }
  }
  if (name === 'cars') {
    const i = Math.floor(road.pts.length * .35), a = road.pts[Math.max(0, i - 4)], t = road.pts[Math.min(road.pts.length - 1, i + 12)], d = new THREE.Vector2(t[0] - a[0], t[1] - a[1]).normalize()
    return { pos: new THREE.Vector3(a[0] - d.y * 3.2, a[2] + 2.4, a[1] + d.x * 3.2), target: new THREE.Vector3(t[0], t[2] + .6, t[1]), fov: 46 }
  }
  const red = data.houses.find(h => h.kind === 'red') ?? data.houses[0]
  const f = new THREE.Vector2(Math.sin(red.a), Math.cos(red.a))
  if (name === 'walk') {
    const x = red.x + f.x * 10, z = red.z + f.y * 10 - 0
    return { pos: eye(x - f.y * 3, z + f.x * 3), target: new THREE.Vector3(red.x, red.y + 1.7, red.z), fov: 62 }
  }
  // (dev views by URL: ?view=porch, ?view=roof, ?view=trees2)
  if (name === 'porch') {
    const x = red.x + f.x * (red.d / 2 + 2.6), z = red.z + f.y * (red.d / 2 + 2.6)
    return { pos: new THREE.Vector3(x + f.y * 2.2, red.y + 1.4, z - f.x * 2.2), target: new THREE.Vector3(red.x, red.y + 1, red.z), fov: 55 }
  }
  if (name === 'roof') {
    const x = red.x + f.x * 14, z = red.z + f.y * 14
    return { pos: new THREE.Vector3(x - f.y * 8, red.y + 6, z + f.x * 8), target: new THREE.Vector3(red.x, red.y + 3.5, red.z), fov: 50 }
  }
  if (name === 'close') {
    const x = red.x + f.x * (red.d / 2 + 3.6), z = red.z + f.y * (red.d / 2 + 3.6)
    return { pos: new THREE.Vector3(x - f.y * 1.2, red.y + 1.5, z + f.x * 1.2), target: new THREE.Vector3(red.x, red.y + 1.5, red.z + 0), fov: 62 }
  }
  // the trees: from the road, towards the nearest to the area's edge with the most trees round it
  const tr = nearest(data.trees.filter(t => t.kind === 0), new THREE.Vector3(C.x + 14, 0, C.z - 14))
  const p = eye(tr.x - 7, tr.z + 7, 1.4)
  return { pos: p, target: new THREE.Vector3(tr.x, tr.y + 3.2, tr.z), fov: 60 }
}
let tween = null
function goto(name, instant = false) {
  state.view = name
  const v = viewOf(name)
  if (instant) { camera.position.copy(v.pos); controls.target.copy(v.target); camera.fov = v.fov; camera.updateProjectionMatrix(); return }
  tween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), f0: camera.fov, v }
}

// ---------- the page ----------
function setMode(m) {
  state.mode = m
  for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === m)
  $('#divider').style.display = m === 'split' ? 'block' : 'none'
  $('#trans').style.display = m === 'swap' ? 'flex' : 'none'
  $('#hint').style.display = m === 'swap' ? 'none' : 'block'
  $('#labL').style.display = m === 'swap' ? 'none' : ''
  $('#labR').textContent = m === 'swap' ? 'OLD → HIGH DETAIL' : 'HIGH DETAIL'
  $('#labR').append(Object.assign(document.createElement('small'), { id: 'statR' }))
  layout()
}
function layout() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h)
  $('#divider').style.left = w * state.split + 'px'
  $('#labL').style.left = '10px'; $('#labR').style.right = '10px'
}
for (const b of document.querySelectorAll('#modes button')) b.onclick = () => setMode(b.dataset.mode)
for (const b of document.querySelectorAll('#views button')) b.onclick = () => { goto(b.dataset.view); mark('#views', 'view') }
for (const b of document.querySelectorAll('#times button')) b.onclick = () => { setTime(b.dataset.time); mark('#times', 'time') }
const mark = (sel, key) => { for (const b of document.querySelectorAll(sel + ' button')) b.classList.toggle('on', b.dataset[key] === state[key]) }
$('#wire').onclick = () => { state.wire = !state.wire; $('#wire').classList.toggle('on', state.wire); for (const g of [old, hd]) g.traverse(m => { if (m.isMesh) for (const mat of [].concat(m.material)) mat.wireframe = state.wire }) }
let dragging = false
$('#divider').onpointerdown = e => { dragging = true; $('#divider').setPointerCapture(e.pointerId) }
$('#divider').onpointermove = e => { if (dragging) { state.split = Math.min(.97, Math.max(.03, e.clientX / innerWidth)); layout() } }
$('#divider').onpointerup = () => { dragging = false }
for (const id of ['blend', 'near', 'far']) $('#' + id).oninput = e => { state[id] = +e.target.value; state.playing = false; $('#play').textContent = 'Play' }
$('#play').onclick = () => { state.playing = !state.playing; $('#play').textContent = state.playing ? 'Pause' : 'Play' }
addEventListener('resize', layout)

// ---------- drawing ----------
const set = (a, b) => { old.visible = a; hd.visible = b }
function uniformsFor(side) {
  // side by side: each set alone at full strength; the swap mode: the dissolve by distance
  const u = swapUniforms
  if (side === 'old') { u.blend.value = 0; u.near.value = 1e6; u.far.value = 2e6 } else if (side === 'hd') { u.blend.value = 1; u.near.value = 1e6; u.far.value = 2e6 } else { u.blend.value = state.blend; u.near.value = state.near; u.far.value = state.far }
  u.focus.value.copy(camera.position)
}
const statOf = id => { const i = renderer.info.render, calls = i.drawCalls ?? i.calls; $(id).textContent = ` ${calls} draws · ${(i.triangles / 1000).toFixed(0)}k tris`; $(id).dataset.calls = calls; $(id).dataset.tris = i.triangles }
function draw() {
  const w = innerWidth, h = innerHeight
  renderer.setScissorTest(true)
  if (state.mode === 'swap') {
    set(true, true); uniformsFor('both'); camera.aspect = w / h; camera.updateProjectionMatrix()
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(scene, camera)
    $('#tinfo').textContent = `HD share here: ${(hdAmount(0, state.blend, state.near, state.far) * 100).toFixed(0)}% under the camera · ${(hdAmount(state.far, state.blend, state.near, state.far) * 100).toFixed(0)}% at ${state.far}`
    statOf('#statR')
  } else if (state.mode === 'side') {
    camera.aspect = w / 2 / h; camera.updateProjectionMatrix()
    set(true, false); uniformsFor('old'); renderer.setViewport(0, 0, w / 2, h); renderer.setScissor(0, 0, w / 2, h); renderer.render(scene, camera); statOf('#statL')
    set(false, true); uniformsFor('hd'); renderer.setViewport(w / 2, 0, w / 2, h); renderer.setScissor(w / 2, 0, w / 2, h); renderer.render(scene, camera); statOf('#statR')
    $('#labL').style.left = '10px'; $('#labR').style.right = '10px'
  } else {
    camera.aspect = w / h; camera.updateProjectionMatrix()
    const x = Math.round(w * state.split)
    set(true, false); uniformsFor('old'); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, x, h); renderer.render(scene, camera); statOf('#statL')
    set(false, true); uniformsFor('hd'); renderer.setViewport(0, 0, w, h); renderer.setScissor(x, 0, w - x, h); renderer.render(scene, camera); statOf('#statR')
    $('#labL').style.left = '10px'; $('#labR').style.right = '10px'
  }
}
let last = performance.now(), t = 0
async function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / .9)
    const k = tween.t < .5 ? 4 * tween.t ** 3 : 1 - (-2 * tween.t + 2) ** 3 / 2
    camera.position.lerpVectors(tween.p0, tween.v.pos, k); controls.target.lerpVectors(tween.t0, tween.v.target, k)
    camera.fov = tween.f0 + (tween.v.fov - tween.f0) * k; camera.updateProjectionMatrix()
    if (tween.t >= 1) tween = null
  }
  if (state.playing) {
    t += dt
    // the dive: the blend rises 0 → 1 over 3 s, holds, falls back; the ring of the high-detail set is the slider's
    const k = (t % 8) / 8, tri = k < .4 ? k / .4 : k < .6 ? 1 : 1 - (k - .6) / .4
    state.blend = tri; $('#blend').value = tri
  }
  controls.update()
  // (the sun's shadows follow what the camera looks at: the showroom is wider than one shadow map)
  sun.target.position.copy(controls.target); sun.position.copy(controls.target).add(sunOff)
  draw()
  window.__frames = (window.__frames ?? 0) + 1
  requestAnimationFrame(frame)
}
setMode(state.mode); setTime(state.time); goto(state.view, true); mark('#views', 'view'); mark('#times', 'time')
if (state.wire) $('#wire').click()
if (Q.has('blend')) { state.blend = +Q.get('blend'); $('#blend').value = state.blend }
if (Q.has('near')) { state.near = +Q.get('near'); $('#near').value = state.near }
if (Q.has('far')) { state.far = +Q.get('far'); $('#far').value = state.far }
if (Q.has('split')) { state.split = +Q.get('split'); layout() }
if (Q.has('cam')) { const [x, y, z, tx, ty, tz, f] = Q.get('cam').split(',').map(Number); camera.position.set(x, y, z); controls.target.set(tx, ty, tz); camera.fov = f ?? camera.fov; camera.updateProjectionMatrix() }
window.__hd = { state, goto, setTime, setMode, camera, controls, renderer, backend, scene, data }
requestAnimationFrame(frame)
