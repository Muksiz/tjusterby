// The compare page (compare.html, dev server only): the old assets and the high-detail set drawn on the same spot of the
// real map, in three ways: side by side (two views, one camera), a slider (one view, the divider moves), and the swap
// itself (both sets in one scene, dissolving into each other by distance from the camera, the way the game will swap
// them as the view comes down from the map). The cameras: the map's, a driver's, a walker's, a close-up, the trees.
import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createWorldRenderer } from '../world/material.js'
import { MAT, NIGHT_MATS } from '../world/kit.js'
import { loadArea, buildGround, buildOld, buildNew } from './area.js'
import { swapUniforms, takePart } from './swap.js'
import { hdAmount } from './swapmath.js'
import { carGeo, carLamps } from '../assets/vehicles/car.js'
import { trafficCar } from './car.js'
import { hdMaterials } from './materials.js'
import { buildSigns } from '../world/places.js'
import { makeSignFace } from './signface.js'
import { MODELS } from '../assets/vehicles/models.js'
import { VEHICLES } from './vehicles.js'

const $ = s => document.querySelector(s)
const Q = new URLSearchParams(location.search)
const state = { mode: Q.get('mode') ?? 'side', view: Q.get('view') ?? 'map', time: Q.get('time') ?? 'day', wire: false, split: .5, blend: 1, near: 26, far: 48, playing: false }

let renderer, backend
try { ({ renderer, backend } = await createWorldRenderer({ antialias: true, forceWebGL: Q.has('webgl') })) } catch (e) { $('#err').style.display = 'grid'; $('#errmsg').textContent = String(e); throw e }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
document.body.prepend(renderer.domElement)

const data = await loadArea(`./src/assets-hd/area/${Q.get('area') ?? 'suburb'}.json`)
const buildings = document.createElement('optgroup')
buildings.label = 'Buildings'
data.houses.forEach((h, i) => buildings.append(new Option(`${i + 1} · ${h.style || h.kind}`, 'house:' + i)))
$('#views').append(buildings)
const C = new THREE.Vector3((data.box[0] + data.box[2]) / 2, 0, (data.box[1] + data.box[3]) / 2); C.y = data.height(C.x, C.z)

// ---------- scene: one rig, the two sets, shown in turn ----------
const scene = new THREE.Scene()
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4f6a3f, 1.15), sun = new THREE.DirectionalLight(0xfff1d6, 2.6)
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 })
sun.shadow.bias = -.0004; sun.shadow.normalBias = .05
scene.add(hemi, sun, sun.target)
scene.fog = new THREE.Fog(0xbcd4e6, 90, 330); scene.background = new THREE.Color(0xbcd4e6)
const ground = buildGround(data), old = new THREE.Group(), hd = new THREE.Group()
const village = [buildOld(data), buildNew(data)]
old.add(village[0]); hd.add(village[1])
scene.add(ground, old, hd)

// Keep the road clear. Each inspection uses a single matching pair at the origin.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x777e81 }))
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
scene.add(floor)
const exhibits = new Map(), M = hdMaterials()
function exhibit(name, base, detail, length, height, centre = 0, shared = new THREE.Group()) {
  old.add(base); hd.add(detail); scene.add(shared)
  exhibits.set(name, { base, detail, shared, length, height, centre })
}
{
  const car = trafficCar(M), paint = 0xc8312a
  const body = new THREE.Mesh(carGeo, MAT.vcShiny.clone()), detail = new THREE.Group()
  const shell = new THREE.Mesh(car.paint, M.carPaint.clone())
  body.material.color.set(paint); shell.material.color.set(paint)
  detail.add(shell, new THREE.Mesh(car.rest, M.carRest))
  const lights = new THREE.Group()
  lights.add(new THREE.Mesh(carLamps.front, MAT.drl), new THREE.Mesh(carLamps.rear, MAT.red))
  exhibit('cars', body, detail, 4.5, 1, 0, lights)
}
for (const name of [...Object.keys(VEHICLES), 'jokerit']) {
  const jokerit = name === 'jokerit', kind = jokerit ? 'dumper' : name
  const shared = MODELS[kind](), base = new THREE.Group(), detail = new THREE.Group()
  if (jokerit) shared.userData.setSponsor(true)
  const model = VEHICLES[kind](M, jokerit), paint = shared.userData.hdPaint
  // Leave the original lamps, displays and hydraulics in the shared group as in game.
  for (const [part, host] of [['root', shared], ['trailer', shared.userData.trailer], ['bed', shared.userData.bed]]) {
    if (!model[part] || !host) continue
    const a = new THREE.Group(), b = new THREE.Group()
    a.position.copy(host.position); b.position.copy(host.position)
    for (const m of host.children.slice()) {
      if (m === paint || (m.isMesh && m.material === MAT.vcShiny && !m.userData.revLamp)) a.add(m)
    }
    for (const [mat, geo] of model[part]) {
      const material = mat === M.carPaint ? mat.clone() : mat
      if (mat === M.carPaint && paint) material.color.set(jokerit ? 0xa8231d : paint.material.color)
      b.add(new THREE.Mesh(geo, material))
    }
    base.add(a); detail.add(b)
  }
  // Some accessories use village materials. Keep them out of the village dissolve.
  shared.traverse(m => { if (m.isMesh && m.material.isWorldStandardMaterial) m.material = m.material.clone() })
  const bounds = new THREE.Box3().setFromObject(base)
  exhibit(kind === 'lastbil' ? 'vehicles' : name, base, detail, bounds.max.x - bounds.min.x,
    bounds.max.y * .48, (bounds.min.x + bounds.max.x) / 2, shared)
}
{
  const signs = [{ x: -4, z: 0, a: 0, text: 'Tjusterby', kind: 'place' }, { x: 4, z: 0, a: 0, text: 'E18', kind: 'e18' }]
  const base = new THREE.Group()
  buildSigns(base, signs, () => 0)
  const detail = buildNew({ ...data, signs, face: makeSignFace(), height: () => 0, houses: [], trees: [], roads: [], box: [0, 0, 0, 0] })
  exhibit('signs', base, detail, 17, 3)
}
for (const { base, detail } of exhibits.values()) {
  for (const root of [base, detail]) root.traverse(m => { if (m.isMesh) m.castShadow = true })
}
for (const [root, side] of [[old, 'old'], [hd, 'hd']]) root.traverse(m => {
  if (m.isMesh) for (const mat of [].concat(m.material)) if (!mat.fx?.swap) takePart(mat, side)
})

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
  if (exhibits.has(state.view)) sunOff.z *= -1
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
    const hh = data.houses[+name.slice(6)] ?? data.houses[0], fv = new THREE.Vector2(Math.sin(hh.a), Math.cos(hh.a))
    const aspect = innerWidth / innerHeight / (state.mode === 'side' ? 2 : 1)
    const dist = hh.d * .5 + Math.max((hh.w + hh.d * .28) * 1.48 / aspect, hh.h * 1.9, 8)
    return { pos: new THREE.Vector3(hh.x + fv.x * dist - fv.y * dist * .35, hh.y + 2.2, hh.z + fv.y * dist + fv.x * dist * .35), target: new THREE.Vector3(hh.x, hh.y + hh.h * .55, hh.z), fov: 45 }
  }
  const item = exhibits.get(name)
  if (item) {
    const { centre, height, length } = item
    const aspect = innerWidth / innerHeight / (state.mode === 'side' ? 2 : 1)
    const target = new THREE.Vector3(centre, height, 0)
    const dist = Math.max(length * 1.65 / aspect, height * 4.8, length * .82)
    return { pos: target.clone().addScaledVector(new THREE.Vector3(.38, .24, -.93), dist), target, fov: 42 }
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
  const inspecting = exhibits.has(name)
  instant ||= inspecting || exhibits.has(state.view)
  tween = null
  floor.visible = inspecting
  ground.visible = village[0].visible = village[1].visible = !inspecting
  for (const [key, { base, detail, shared }] of exhibits) base.visible = detail.visible = shared.visible = name === key
  state.view = name
  $('#views').value = name
  setTime(state.time)
  const v = viewOf(name)
  if (instant) { camera.position.copy(v.pos); controls.target.copy(v.target); camera.fov = v.fov; camera.updateProjectionMatrix(); return }
  tween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), f0: camera.fov, v }
}

// ---------- the page ----------
function setMode(m) {
  const refit = state.mode !== m && exhibits.has(state.view)
  state.mode = m
  if (refit) goto(state.view, true)
  for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === m)
  $('#divider').style.display = m === 'split' ? 'block' : 'none'
  $('#trans').style.display = m === 'swap' ? 'flex' : 'none'
  $('#hint').style.display = m === 'swap' ? 'none' : ''
  $('#labL').style.display = m === 'swap' ? 'none' : ''
  $('#labR').style.display = m === 'swap' ? 'none' : ''
  layout()
}
function layout() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h)
  $('#divider').style.left = w * state.split + 'px'
}
for (const b of document.querySelectorAll('#modes button')) b.onclick = () => setMode(b.dataset.mode)
$('#views').onchange = e => goto(e.target.value)
for (const b of document.querySelectorAll('#times button')) b.onclick = () => { setTime(b.dataset.time); mark('#times', 'time') }
const mark = (sel, key) => { for (const b of document.querySelectorAll(sel + ' button')) b.classList.toggle('on', b.dataset[key] === state[key]) }
$('#wire').onclick = () => { state.wire = !state.wire; $('#wire').classList.toggle('on', state.wire); for (const g of [old, hd]) g.traverse(m => { if (m.isMesh) for (const mat of [].concat(m.material)) mat.wireframe = state.wire }) }
let dragging = false
$('#divider').onpointerdown = e => { dragging = true; $('#divider').setPointerCapture(e.pointerId) }
$('#divider').onpointermove = e => { if (dragging) { state.split = Math.min(.97, Math.max(.03, e.clientX / innerWidth)); $('#divider').style.left = state.split * 100 + '%' } }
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
function renderPane(id) {
  // Three accumulates every pass in a frame. Count the two panes independently.
  renderer.info.reset()
  renderer.render(scene, camera)
  const info = renderer.info.render, calls = info.drawCalls ?? info.calls, el = $(id)
  if (+el.dataset.calls === calls && +el.dataset.tris === info.triangles) return
  el.textContent = ` ${calls} draws · ${(info.triangles / 1000).toFixed(0)}k tris`
  el.dataset.calls = calls; el.dataset.tris = info.triangles
}
function draw() {
  const w = innerWidth, h = innerHeight
  renderer.setScissorTest(true)
  if (state.mode === 'swap') {
    set(true, true); uniformsFor('both'); camera.aspect = w / h; camera.updateProjectionMatrix()
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(scene, camera)
    $('#tinfo').textContent = `HD share here: ${(hdAmount(0, state.blend, state.near, state.far) * 100).toFixed(0)}% under the camera · ${(hdAmount(state.far, state.blend, state.near, state.far) * 100).toFixed(0)}% at ${state.far}`
  } else if (state.mode === 'side') {
    camera.aspect = w / 2 / h; camera.updateProjectionMatrix()
    set(true, false); uniformsFor('old'); renderer.setViewport(0, 0, w / 2, h); renderer.setScissor(0, 0, w / 2, h); renderPane('#statL')
    set(false, true); uniformsFor('hd'); renderer.setViewport(w / 2, 0, w / 2, h); renderer.setScissor(w / 2, 0, w / 2, h); renderPane('#statR')
  } else {
    camera.aspect = w / h; camera.updateProjectionMatrix()
    const x = Math.round(w * state.split)
    set(true, false); uniformsFor('old'); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, x, h); renderPane('#statL')
    set(false, true); uniformsFor('hd'); renderer.setViewport(0, 0, w, h); renderer.setScissor(x, 0, w - x, h); renderPane('#statR')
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
setMode(state.mode); goto(state.view, true); mark('#times', 'time')
if (Q.has('wire')) $('#wire').click()
if (Q.has('blend')) { state.blend = +Q.get('blend'); $('#blend').value = state.blend }
if (Q.has('near')) { state.near = +Q.get('near'); $('#near').value = state.near }
if (Q.has('far')) { state.far = +Q.get('far'); $('#far').value = state.far }
if (Q.has('split')) { state.split = +Q.get('split'); layout() }
if (Q.has('cam')) { const [x, y, z, tx, ty, tz, f] = Q.get('cam').split(',').map(Number); camera.position.set(x, y, z); controls.target.set(tx, ty, tz); camera.fov = f ?? camera.fov; camera.updateProjectionMatrix() }
window.__hd = { state, goto, setTime, setMode, camera, controls, renderer, backend, scene, data }
requestAnimationFrame(frame)
