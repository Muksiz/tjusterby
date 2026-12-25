// The cabin on Emsalö (docs/story-mode.md, "Det som blir kvar"): a first-person place (fpplaces.js) for the story, built when
// one travels there and disposed of on the way out. Its plan is cabinplan.js, its models are in assets/cabin/. The place
// only: nothing to be done in it yet but to walk about and to leave. 1 unit = 1 metre.
//
// How it holds so many things: they are packed into one mesh a room for each kind of material (cabin/kit.js), all of them
// share one set of surfaces and one sheet of prints, nothing in them moves, their shadows are drawn once, and only the
// rooms that can be seen from where one stands are drawn, the small things in them only from near by.
import { cameraPosition, exp, fog, lights, max, min, positionWorld, renderGroup, step, uniform, vec2 } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { buildCabinShell } from '../../assets/cabin/architecture.js'
import { paintArt } from '../../assets/cabin/art.js'
import { buildDust, buildFlames, buildSmoke } from '../../assets/cabin/fire.js'
import { buildGrass, groundSteps, landGrid } from '../../assets/cabin/ground.js'
import { FURNISH } from '../../assets/cabin/furnish.js'
import { Builder } from '../../assets/cabin/kit.js'
import { cabinMaterials } from '../../assets/cabin/materials.js'
import { createCabinSurfaces, paintSteps } from '../../assets/cabin/surfaces.js'
import { buildSea, buildVista, createDaylight } from '../../assets/cabin/vista.js'
import { contactShadows } from '../../assets/home/finish.js'
import { loadLight } from '../../assets/home/surfaces.js'
import { CABIN_COUNT } from './cabinlight.js'
import { CHIMNEY, HEARTH, HOUSE, ROOMS, SAUNA, SPAWN, YARD, roomAt } from './cabinplan.js'
import { WALKER, createEnv, stepWalk } from './cabinwalk.js'
import { createVista, trunks } from './cabinvista.js'
import { homeClimate } from '../home/homeclimate.js'
import { buildSky } from '../sky.js'
import { NO_ZOOM } from '../zoom.js'
import { nightExposure } from '../daytime.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = .0024, PITCH_MAX = 1.48, WHITE = new THREE.Color(1, 1, 1)
export const CABIN_FOV = 66
// how far one sees: over the strait and the hills behind Sköldvik (cabinvista.js REACH)
const FAR = 3900
// how far from a room its small things are still drawn, by quality
const SMALL = { high: 11, low: 5 }

export async function buildCabinWorld({ el, keys, lock = null, zoom = NO_ZOOM, renderer = null, skyMaps = null, quality = 'high', reduce = false, progress = () => {}, surroundings = null, onExit, onState }) {
  const low = quality === 'low', breath = () => new Promise(r => setTimeout(r))
  // (a generator run in slices, so the page lives on behind the veil)
  const spread = async g => { let s, t = performance.now(); do { s = g.next(); if (performance.now() - t > 40) { await breath(); t = performance.now() } } while (!s.done); return s.value }
  progress('Letar efter nyckeln…'); await breath()

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x9bc4e8); scene.fog = new THREE.Fog(0xb9d6ec, 40, 3400)
  // the haze is outdoors only: the part of the line of sight inside the house gathers none
  const U = v => uniform(v).setGroup(renderGroup), thick = U(1 / 2600), tint = U(scene.fog.color), half = vec2(7.2, 5)
  const clear = p => {
    const ray = p.sub(cameraPosition), delta = ray.xz.abs().max(.00001).mul(step(0, ray.xz).mul(2).sub(1)), a = half.negate().sub(cameraPosition.xz).div(delta), b = half.sub(cameraPosition.xz).div(delta), enter = min(a, b), exit = max(a, b)
    const indoors = min(1, min(exit.x, exit.y)).sub(max(0, max(enter.x, enter.y))).max(0)
    return exp(ray.length().mul(indoors.oneMinus()).mul(thick).negate())
  }
  scene.fogNode = fog(tint, clear(positionWorld).oneMinus())

  const climate = { exposure: 1 }, ground = new THREE.Color(0x8a6f48)
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x808e5c, .98), sun = new THREE.DirectionalLight(0xfff1d2, 2.4)
  scene.add(hemi, sun, sun.target)
  sun.target.position.set(0, 0, -4); sun.castShadow = true; sun.shadow.autoUpdate = false
  if (renderer) renderer.shadowMap.enabled = true
  sun.shadow.mapSize.setScalar(low ? 2048 : 4096)
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24, near: 1, far: 130 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .022; sun.shadow.radius = 2.2
  const copy = k => skyMaps?.[k].clone() ?? new THREE.Texture(), clouds = copy('clouds'), deck = copy('deck'), moonMap = copy('moonMap')
  const sky = buildSky(scene, renderer, { hemi, sun, bg: scene.background, quality, clouds, deck, moonMap, air: { rise: 3.6, zenith: 0x2a70bd } })
  sky.dome.rotation.y = sky.stars.rotation.y = -HOUSE.turn
  const skyState = { eye: null, at: sun.target.position, far: FAR, weather: climate, lit: [] }, toHouse = new THREE.Matrix4().makeRotationY(-HOUSE.turn)

  progress('Bilar timret och väver mattorna…')
  const light = typeof location === 'undefined' ? null : loadLight((import.meta.env?.BASE_URL ?? '/') + 'cabin/light.bin', CABIN_COUNT)
  const size = low ? 256 : 512, anisotropy = low ? 2 : 8, painted = await spread(paintSteps(size))
  progress('Ramar in fotografierna…')
  const atlas = await spread(paintArt(low ? .5 : 1, anisotropy))
  const S = createCabinSurfaces({ size, painted, anisotropy, atlas, light: await light })
  S.lights = lights([sun])
  const pmrem = renderer && new THREE.PMREMGenerator(renderer), pictures = {}
  if (pmrem) {
    const plain = new THREE.Scene(), base = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a7a58 }))
    plain.background = new THREE.Color(0xc8dff2); base.position.y = -2; plain.add(base)
    pictures.plain = pmrem.fromScene(plain, .04); base.geometry.dispose(); base.material.dispose()
    S.setEnv(pictures.plain.texture)
  }
  const time = U(0), M = cabinMaterials(S)

  // ---------- the house and all that is in it ----------
  const B = new Builder()
  progress('Reser stugan…'); await breath(); buildCabinShell(B)
  for (const [text, fn] of FURNISH) { progress(text); await breath(); fn(B) }
  await breath()
  const rooms = new Map(), roomOf = id => { let r = rooms.get(id); if (!r) { r = { id, group: new THREE.Group(), small: [], box: ROOMS[id]?.box ?? null }; r.group.name = id; rooms.set(id, r); scene.add(r.group) } return r }
  for (const { room, list, geo } of B.finish()) {
    const r = roomOf(room), m = new THREE.Mesh(geo, M.of(list, room === 'ute'))
    m.name = `${room} ${list}`; m.castShadow = list !== 'glass' && list !== 'glow' && !(low && list === 'small'); m.receiveShadow = true
    if (list === 'glass') m.renderOrder = 3
    if (list === 'small') r.small.push(m)
    r.group.add(m)
  }
  for (const [id, spots] of Object.entries(B.blobs)) { const m = contactShadows(spots); m.name = `${id} contact`; m.renderOrder = 2; roomOf(id).group.add(m) }

  progress('Krattar löv…'); await breath()
  const out = new THREE.Group(); out.name = 'outside'; scene.add(out)
  const vista = createVista(surroundings), land = await spread(landGrid(vista, low)), air = createDaylight({ above: S.uniforms.skyAbove, below: S.uniforms.skyBelow, haze: tint, time, clear }), { u } = air
  const grass = buildGrass(S, low, reduce, time); await breath()
  out.add(await spread(groundSteps(S, land)), grass, buildSea(air, land)); await breath()
  progress('Tittar ut över fjärden…'); await breath()
  const view = buildVista(air, vista, { low }); out.add(view.group); await breath()
  const smoke = buildSmoke([[(HEARTH.x0 + HEARTH.x1) / 2 - .28, HEARTH.top + .3, 1.05, 1.9, 5.5, .3], [(HEARTH.x0 + HEARTH.x1) / 2 + .28, HEARTH.top + .3, 1.05, 1.5, 4.6, .22], [CHIMNEY.x - .15, 7.7, CHIMNEY.z, 1.4, 4.2, .2], [SAUNA.x0 + 4.1, 3.0, -17.6, 1.5, 4.4, .24], ...B.steam ?? []], time)
  const flames = buildFlames(B.flames, time), dust = buildDust([[-6.8, -2, .4, 2.6, -4.4, 0], [-6.8, -3.4, 1, 2.3, 2, 4], [4.6, 6.9, .8, 2.2, -.2, 3], [3.6, 6.9, 3.2, 5.6, -2, 2]], time)
  flames.renderOrder = 4; smoke.renderOrder = 5; scene.add(flames, smoke, dust); dust.visible = !reduce
  for (const g of [out, ...[...rooms.values()].map(r => r.group)]) g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })

  // ---------- the walker ----------
  const env = createEnv(trunks()), me = { ...SPAWN }, input = { f: 0, s: 0, run: false, jump: false, crouch: false }, euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const exposure0 = renderer?.toneMappingExposure ?? 1
  let drag = null, near = null, told, exiting = false, here = '', lastSun = null, settled = false, pictured = 0
  const captured = () => !!lock?.locked, onBlur = () => { drag = null }, onDown = e => { if (e.button === 0 && !captured()) drag = { x: e.clientX, y: e.clientY } }, onUp = () => { drag = null }
  const onMove = e => {
    let dx, dy
    if (captured()) { dx = e.movementX || 0; dy = e.movementY || 0 } else if (drag && e.buttons) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY } else return
    me.yaw -= dx * LOOK * zoom.turn; me.pitch = clamp(me.pitch - dy * LOOK * zoom.turn, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown); addEventListener('pointerup', onUp); addEventListener('pointermove', onMove); addEventListener('blur', onBlur)
  function tell(force = false) {
    near = onExit && Math.hypot(me.x - YARD.bil.x, me.z - YARD.bil.z) < 3.1 ? 'exit' : null
    if (!force && near === told) return
    told = near; onState?.({ sitting: null, prompt: near && 'Kör hem', promptId: near, exit: '← Kör hem' })
  }
  function interact() { if (!near || exiting) return false; exiting = true; onExit(); return true }

  // ---------- what is drawn ----------
  const away = ([x0, x1, z0, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
  function sight(room, eye, all = false) {
    const sees = room === 'ute' ? null : ROOMS[room].sees, far = SMALL[low ? 'low' : 'high']
    for (const r of rooms.values()) {
      const on = all || r.id === room || r.id === 'ute' ? true : !sees || sees.includes(r.id), d = r.box ? away(r.box, eye.x, eye.z) : 0
      r.group.visible = on && (all || d < 45)
      for (const m of r.small) m.visible = all || (r.box ? d < far : m.geometry.boundingSphere.center.distanceTo(eye) - m.geometry.boundingSphere.radius < (low ? 14 : 24))
    }
    // (always autumn here: nothing in the yard knows snow)
    view.update(eye, 0)
    for (const m of grass.children) m.visible = m.boundingSphere.center.distanceTo(eye) < (low ? 15 : room === 'ute' ? 26 : 19)
  }
  // what shines mirrors the room it is in: a picture of each, taken on arrival
  const middle = id => { const { box: [x0, x1, z0, z1], y, top } = ROOMS[id]; return new THREE.Vector3((x0 + x1) / 2, y + (top === undefined ? 1.7 : (top - y) * .56), (z0 + z1) / 2) }
  function takePictures() {
    const was = renderer.toneMappingExposure, take = (id, room, at, far) => { sight(room, at); pictures[id]?.dispose(); pictures[id] = pmrem.fromScene(scene, .012, .1, far, { size: 128, position: at }) }
    sky.stars.visible = false; scene.updateMatrixWorld()
    take('ute', 'ute', new THREE.Vector3(1, 1.4, 11), FAR)
    for (const id of low ? ['stuga'] : Object.keys(ROOMS)) take(id, id, middle(id), 60)
    sky.stars.visible = true; renderer.toneMappingExposure = was
    here = ''
  }
  function mirror(room) {
    if (room === here || !pmrem || !pictures.ute) return
    here = room
    const id = pictures[room] && room !== 'ute' ? room : 'stuga', [x0, x1, z0, z1] = ROOMS[id].box, r = ROOMS[id]
    S.setEnv(pictures[id].texture, pictures.ute.texture)
    S.room.at.copy(middle(id)); S.room.size.set(x1 - x0, (r.top ?? 5.6) - r.y, z1 - z0)
  }

  function update(clock, dt, camera, conditions = {}) {
    const { night, lamps, direct, fill, cloud, mist, flash, x, y, z } = homeClimate(climate, conditions, reduce, HOUSE.turn), k = keys.held
    input.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0); input.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0); input.run = !!keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    stepWalk(me, input, dt, env)
    camera.position.set(me.x, me.y + WALKER.eye + me.lift, me.z); camera.quaternion.setFromEuler(euler.set(me.pitch, me.yaw, 0, 'YXZ'))
    camera.near = .05; camera.far = FAR; camera.updateProjectionMatrix()
    const eye = camera.position, room = roomAt(me.x, me.z, me.y)
    time.value = reduce ? 0 : clock;

    Object.assign(skyState, { eye, clock: reduce ? 0 : clock, winter: climate.winter, autumn: climate.autumn, spring: climate.spring, lapse: conditions.lapse, blood: conditions.rare?.blood, aurora: conditions.rare?.aurora, meteors: conditions.rare?.meteors })
    sky.apply(conditions.tod ?? .34, skyState)
    if (conditions.sun) sky.disc.fromArray(conditions.sun)
    sky.moon.position.sub(sky.moon.target.position).applyMatrix4(toHouse).add(sky.moon.target.position)
    sun.position.set(x, y, z).multiplyScalar(60).add(sun.target.position); sun.intensity = 3.6 * direct + flash * 1.5
    if (sky.moon.intensity > sun.intensity) { sun.position.copy(sky.moon.position).sub(sky.moon.target.position).setLength(60).add(sun.target.position); sun.color.copy(sky.moon.color); sun.intensity = sky.moon.intensity }
    // (what sees no shadows, the woods and the sea, is lit by whichever shines, sun or moon)
    u.sunAt.value.copy(sun.position).sub(sun.target.position).normalize(); u.sun.value.copy(sun.color).multiplyScalar(sun.intensity); u.zenith.value.copy(scene.background).lerp(hemi.color, .5).multiplyScalar(hemi.intensity * .8)
    u.lamps.value = .3 + lamps * .8 + night * 1.8; u.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(200, el.clientHeight || 800)
    if (!reduce) { u.fire[0].value = .9 + Math.sin(clock * 5.3) * .12 + Math.sin(clock * 11.9) * .06; u.fire[1].value = .5 + Math.sin(clock * 4.1 + 2) * .1 }

    const { skyAbove, skyBelow, lampLight, fireLight, shine } = S.uniforms, storm = flash * 2
    skyAbove.value.copy(hemi.color).lerp(WHITE, .45 * (1 - night)).multiplyScalar(.2 + 2.35 * fill + storm)
    skyBelow.value.copy(hemi.groundColor).lerp(ground, .62 * (1 - night)).multiplyScalar(.1 + 1.5 * fill + .9 * direct + storm)
    const glow = .75 + lamps * 1.5, flicker = reduce ? 1 : 1 + Math.sin(clock * 10.5) * .08 + Math.sin(clock * 17.3) * .05 + Math.sin(clock * 3.1) * .05
    lampLight.value.setRGB(1, .7, .4).multiplyScalar(glow * 1.15); fireLight.value.setRGB(1, .46, .15).multiplyScalar((1 + lamps * 1.2) * flicker)
    M.lit.value = .8 + lamps * .55; M.fire.value = flicker
    const bright = .12 + fill + lamps * .25
    shine.value = pictured ? Math.min(1.6, bright / pictured) : .5
    smoke.light.copy(skyAbove.value).lerp(sun.color, .25 * direct).multiplyScalar(.55); dust.light.copy(sun.color).multiplyScalar(direct * .5)
    const wanted = room === 'ute' ? 1.18 : room === 'veranda' ? 1.2 : 1.55 - night * .3
    climate.exposure += (wanted - climate.exposure) * (settled ? 1 - Math.exp(-dt * 2.2) : 1); settled = true
    if (renderer) renderer.toneMappingExposure = exposure0 * climate.exposure * nightExposure(night)
thick.value = 1 / ((2600 - cloud * 1100) * (1 - mist) ** 2 + 24 * mist)

    // Its shadows are drawn when the light has moved, with everything in place; then nothing out of sight is
    const moved = !lastSun || lastSun.distanceToSquared(sun.position) > .4
    if (pmrem && (!pictured || Math.abs(lamps - M.shot) > .45)) { sun.shadow.needsUpdate = true; sight(room, eye, true); takePictures(); pictured = bright; M.shot = lamps }
    if (moved) { lastSun = (lastSun ?? new THREE.Vector3()).copy(sun.position); sun.shadow.needsUpdate = true }
    sight(room, eye, moved); mirror(room)
    tell()
  }

  // what is heard: the sea below, the wind in the pines, muffled indoors
  const scape = { sea: 0, leaves: 0, crickets: 0, road: 0, dc: 0, gulls: 0, birds: 0, owls: 0, pan: 0, night: 0, winter: 0, rain: 0, thunder: 0, autumn: 0 }
  function hear(eye, { night = 0, winter = 0, weather = null, autumn = 0 } = {}) {
    const k = roomAt(me.x, me.z, me.y) === 'ute' ? 1 : .25, shore = clamp(1 - (eye.z + 26) / 30, .12, 1)
    Object.assign(scape, { sea: .6 * shore * k, leaves: .5 * k, birds: .35 * k, owls: .3 * k, gulls: .3 * shore * k, night, winter, autumn, rain: (weather?.rain ?? 0) * k, thunder: (weather?.thunder ?? 0) * (k < 1 ? .6 : 1) })
    return scape
  }
  function dispose() {
    el.removeEventListener('pointerdown', onDown); removeEventListener('pointerup', onUp); removeEventListener('pointermove', onMove); removeEventListener('blur', onBlur)
    sky.disposeTextures(); view.dispose(); air.dispose(); clouds.dispose(); deck.dispose(); moonMap.dispose()
    for (const p of Object.values(pictures)) p.dispose()
    pmrem?.dispose(); S.dispose()
    const geos = new Set(), mats = new Set()
    scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) geos.add(o.geometry); if (o.material) mats.add(o.material) })
    for (const g of geos) g.dispose()
    for (const m of mats) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose() }
    if (renderer) { renderer.toneMappingExposure = exposure0; renderer.shadowMap.enabled = !low }
    sun.shadow?.map?.dispose?.(); scene.clear()
  }
  tell(true)
  return {
    scene, fov: CABIN_FOV, update, hear, interact, dispose, sitting: null,
    things: B.things,
    standUp: () => false,
    setQuality(q) { sky.setQuality(q); if (renderer) renderer.shadowMap.enabled = true },
    // (its shadows cost nothing once they are drawn, so there is nothing to give up)
    setBudget() {},
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = 0) { Object.assign(me, { x, z, y: env.floorAt(x, z, y), yaw, pitch, lift: 0, legs: undefined }) },
    // where the player is and what they have changed there, as JSON; and back to it in a place just built (story/resume.js)
    keep: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }),
    back(k) { this.look(k.x, k.z, k.yaw, k.pitch, k.y) },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting: null, room: ROOMS[roomAt(me.x, me.z, me.y)]?.name ?? 'Ute' }),
  }
}
