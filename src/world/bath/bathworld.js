// Borgå simhall from the inside (issue #427): a first-person place (fpplaces.js), built when the player walks in and
// disposed of on the way out, while the map is unloaded. The plan, and how one walks and swims in it, is bathplan.js;
// what it is made of is assets/bath/. This file runs it: the sun and the sky over it, which rooms are drawn, the mirrored
// picture in the water, the rooms' pictures in what shines, the rings round a swimmer, and what one can do there.
// 1 unit = 1 metre.
import { viewHeight } from '../viewheight.js'
import { emptyScene } from '../unload.js'
import * as THREE from 'three/webgpu'
import { cameraPosition, exp, float, fog, lights, max, mix, positionWorld, select } from 'three/tsl'
import { paintSurfaces } from '../../assets/home/surfaces.js'
import { createBathSurfaces, FLOORS, WATERS } from '../../assets/bath/surfaces.js'
import { createWater } from '../../assets/bath/water.js'
import { buildModel } from '../../assets/bath/model.js'
import { buildOutside } from '../../assets/bath/outside.js'
import { pontoons } from '../../assets/bath/pontoons.js'
import { townSteps } from '../../assets/bath/town.js'
import { buildEffects } from '../../assets/bath/effects.js'
import { buildSpray } from '../../assets/bath/spray.js'
import { MURK } from '../../assets/bath/skins.js'
import { buildSky } from '../sky.js'
import { homeClimate } from '../home/homeclimate.js'
import { HALL_TURN } from '../bathentry.js'
import { LOOKS_OUT } from './bathtown.js'
import { createMirrorChoice, createRects, fillRect, roomsMirrored, roomsSeen, wetAt } from './bathsight.js'
import { eyeAdapt, eyeLight, unpackLight } from './bathlight.js'
import { BATHER, POOLS, ROOMS, ROOM_IDS, SLIDE_LENGTH, SPAWN, SPOTS, UP, createBather, floorAt, nearestSpot, roomAt, slideAt, stepBather, waterAt, wayOut } from './bathplan.js'
import { BACK_FLOAT_IN, BACK_FLOAT_OUT, CLIMB_TIME, SIT_DOWN_TIME, SLIDE_LAUNCH_TIME, STAND_UP_TIME, backFloat, climbOut, liesBack, sitPose, slideLaunch, standPose } from './bathanim.js'
import { bathWalk } from './bathway.js'
import { shiftingHall } from './bathshift.js'
import { createBathEnv } from './bathsolids.js'
import { createRipples } from '../ripples.js'
import { CASTER_LAYER, walkMatrices } from '../scenewalk.js'
import { NO_ZOOM } from '../zoom.js'
import { nightExposure } from '../daytime.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = .0024, PITCH_MAX = 1.5, FAR = 2600
export const BATH_FOV = 70
const WHITE = new THREE.Color(1, 1, 1), LAWN = new THREE.Color(0x6d7f4a), SNOW = new THREE.Color(0xdfe9f7)
const EXIT = '← Gå ut till Borgå'

async function loadLight(url) {
  try {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status}`)
    return unpackLight(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))
  } catch (err) { console.error('bath light', err); return null }
}

// A camera under a level surface at height y, looking up as the eye looks down (its picture is upside down: water.js
// turns it back), with everything under the surface cut away: its near plane is laid along the water.
const _q = new THREE.Vector4(), _plane = new THREE.Vector4(), _inv = new THREE.Matrix4()
export function mirrorCamera(cam, from, y) {
  cam.position.set(from.position.x, 2 * y - from.position.y, from.position.z)
  cam.quaternion.set(-from.quaternion.x, from.quaternion.y, -from.quaternion.z, from.quaternion.w)
  cam.updateMatrixWorld(true)
  cam.coordinateSystem = from.coordinateSystem
  if (from.reversedDepth !== undefined) cam._reversedDepth = from.reversedDepth
  const P = cam.projectionMatrix.copy(from.projectionMatrix), e = P.elements
  _plane.set(0, 1, 0, -(y - .02)).applyMatrix4(_inv.copy(cam.matrixWorld).transpose())
  // (the corner of the far side opposite the plane keeps its depth)
  const reversed = !!from.reversedDepth, gpu = from.coordinateSystem === THREE.WebGPUCoordinateSystem
  _q.set(Math.sign(_plane.x), Math.sign(_plane.y), reversed ? 0 : 1, 1).applyMatrix4(_inv.copy(P).invert())
  const a = -_q.z / _plane.dot(_q), k = reversed ? -a : gpu ? a : 2 * a, w = reversed ? 1 : gpu ? 0 : -1
  e[2] = k * _plane.x; e[6] = k * _plane.y; e[10] = k * _plane.z - w; e[14] = k * _plane.w
  cam.projectionMatrixInverse.copy(P).invert()
  return cam
}

// route: the changing doors (story/swimroute.js). The earlier swimworld.js mission can still be mounted separately.
export async function buildBathWorld({ el, keys, lock = null, zoom = NO_ZOOM, renderer = null, skyMaps = null, quality = 'high', reduce = false, winter = false, surroundings = null, mission = null, route = null, parkour = null, progress = () => {}, onExit, onState, onSound }) {
  const breathe = () => new Promise(r => typeof requestAnimationFrame === 'undefined' ? r() : setTimeout(r))
  progress('Fyller bassängerna…')
  await breathe()
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x9bc4e8)
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x808e5c, .98), climate = { exposure: 1 }
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.45)
  sun.castShadow = true; sun.shadow.autoUpdate = false
  const low = () => quality === 'low'
  let shadowBase = low() ? 2048 : 4096, shadowScale = 1
  const sizeShadow = () => { const n = shadowBase * shadowScale; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.needsUpdate = true } }
  sizeShadow()
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 2.2
  sun.shadow.camera.layers.set(CASTER_LAYER)
  if (renderer) renderer.shadowMap.enabled = true
  scene.add(sun, sun.target)
  const clouds = skyMaps?.clouds.clone() ?? new THREE.Texture(), deck = skyMaps?.deck.clone() ?? new THREE.Texture(), moonMap = skyMaps?.moonMap.clone() ?? new THREE.Texture()
  const sky = buildSky(scene, renderer, { hemi, sun, bg: scene.background, quality, clouds, deck, moonMap, air: { rise: 3.6, zenith: 0x2a70bd } })
  sky.dome.rotation.y = sky.stars.rotation.y = -HALL_TURN
  const skyState = { eye: null, at: sun.target.position, far: FAR, weather: climate, lit: [] }, toHall = new THREE.Matrix4().makeRotationY(-HALL_TURN)

  progress('Lägger kakel, ett i taget…')
  const loading = typeof location === 'undefined' ? null : loadLight((import.meta.env?.BASE_URL ?? '/') + 'bath/light.bin')
  const size = low() ? 256 : 512, painter = paintSurfaces(size)
  let art = painter.next()
  for (let t = performance.now(); !art.done; art = painter.next()) if (performance.now() - t > 40) { await breathe(); t = performance.now() }
  const light = await loading
  const S = createBathSurfaces({ size, painted: art.value, anisotropy: low() ? 4 : 8, light, quality })
  S.lights = lights([sun])
  sun.colorNode = S.sunNode

  // the pictures: the water's mirror, and the room round the eye (one shown while the next is taken)
  const mirror = renderer && new THREE.RenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 })
  if (mirror) S.setMirror(mirror.texture)
  const shots = renderer && !low() ? [0, 1].map(() => new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })) : []
  if (shots.length) S.room = shots[0].texture
  const ripples = createRipples(), water = createWater(S, { ripples, mirror: mirror?.texture ?? null, bent: !low() })

  // the rooms, one a turn
  const maker = buildModel(S, { water, low: low(), shifting: !!route })
  let made = maker.next()
  for (let n = 0; !made.done; made = maker.next(), n++) { progress(`Bygger ${ROOMS[ROOM_IDS[Math.min(n + 1, ROOM_IDS.length - 1)]].name.toLowerCase()}…`); await breathe() }
  const rooms = made.value, casters = new THREE.Group(), caster = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), cutter = S.foliageCaster()
  for (const r of Object.values(rooms)) {
    scene.add(r.group)
    // (what throws the sun's shadow: drawn into its map alone, whatever rooms are on show)
    for (const k of ['wall', 'floor', 'thing', 'leaf', 'basin']) if (r.meshes[k]) { const m = new THREE.Mesh(r.meshes[k].geometry, caster); m.castShadow = true; m.layers.set(CASTER_LAYER); m.matrixAutoUpdate = false; casters.add(m) }
    if (r.meshes.card) { const m = new THREE.Mesh(r.meshes.card.geometry, cutter); m.castShadow = true; m.layers.set(CASTER_LAYER); m.matrixAutoUpdate = false; casters.add(m) }
  }
  scene.add(casters)
  const shift = route && shiftingHall(route, rooms)
  progress('Tänder i manetlamporna…')
  await breathe()
  const outside = buildOutside(S, { winter, low: low() })
  scene.add(outside.group)
  // (Borgå itself, a piece a turn)
  progress('Bygger upp Borgå utanför fönstren…')
  const building = townSteps(S, surroundings, { low: low(), autumn: surroundings?.season === 'autumn' })
  let town = building.next()
  for (let t = performance.now(); !town.done; town = building.next()) if (performance.now() - t > 30) { await breathe(); t = performance.now() }
  town = town.value
  if (shift) scene.add(shift.town.add(town.group))
  else scene.add(town.group)
  const spray = buildSpray(S)
  scene.add(spray.group)
  const effects = buildEffects(S)
  scene.add(effects.group)

  // under the water everything fades into its colour
  // (and in the rain forest the air itself is thick)
  const { under, murk, haze } = S.uniforms, level = S.uniforms.eyeLevel
  const off = positionWorld.sub(cameraPosition), long = off.length(), wetWay = long.mul(select(positionWorld.y.greaterThan(level), level.sub(cameraPosition.y).div(max(positionWorld.y.sub(cameraPosition.y), .02)).clamp(0, 1), 1))
  scene.fogNode = fog(mix(haze.xyz, murk.xyz, under), float(1).sub(exp(mix(long.mul(haze.w), wetWay.mul(murk.w), under).negate())))

  // ---------- the bather ----------
  const env = createBathEnv(), walker = createBather(), me = route ? route.local(walker) : walker, input = { f: 0, s: 0, run: false, jump: false, crouch: false }, out = {}
  route?.walking(env, me)
  parkour?.attach(me)
  const course = parkour && pontoons(scene, parkour)
  let space = false
  const exposure0 = renderer?.toneMappingExposure ?? 1
  let sitting = null, saved = null, slide = null, exiting = false, hintKey = '', drag = null, showering = 0, loyly = 0, settled = false, stroke = 0
  // (the way on foot to somewhere: footway.js)
  const way = { walk: bathWalk(env, { blocked: mission?.blocked }) }
  mission?.start({ scene, me, env, drop: (x, z, size, deep) => ripples.drop(x, z, size, deep) })
  const eyes = new THREE.Vector3(me.x, me.y + BATHER.eye, me.z), seat = new THREE.Vector3()
  const anim = {
    kind: null, t: 0, side: 1, sound: 0,
    from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    to: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 },
  }
  const backF = { k: 0, pitch: 0, now: { dy: 0, pitch: 0, roll: 0, bob: 0 } }
  const onBlur = () => { drag = null }
  const captured = () => !!lock?.locked
  const onDown = e => { if (e.button === 0 && !captured()) drag = { x: e.clientX, y: e.clientY } }, onUp = () => { drag = null }
  const onMove = e => {
    let dx, dy
    if (captured()) { dx = e.movementX || 0; dy = e.movementY || 0 } else if (drag && e.buttons) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY } else return
    me.yaw -= dx * LOOK * zoom.turn; me.pitch = clamp(me.pitch - dy * LOOK * zoom.turn, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown)
  for (const [k, f] of [['pointerup', onUp], ['pointermove', onMove], ['blur', onBlur]]) addEventListener(k, f)

  const landingPool = () => POOLS.find(p => p.id === 'manet')
  function startAnim(kind, tx, ty, tz, tyaw = me.yaw, tpitch = me.pitch, side = 1) {
    anim.kind = kind; anim.t = 0; anim.side = side; anim.sound = 0
    anim.from.x = eyes.x; anim.from.y = eyes.y; anim.from.z = eyes.z; anim.from.yaw = me.yaw; anim.from.pitch = me.pitch
    anim.to.x = tx; anim.to.y = ty; anim.to.z = tz; anim.to.yaw = tyaw; anim.to.pitch = tpitch
    anim.now.x = eyes.x; anim.now.y = eyes.y; anim.now.z = eyes.z; anim.now.yaw = me.yaw; anim.now.pitch = me.pitch; anim.now.roll = 0
  }
  function finishClimb() {
    me.x = anim.to.x; me.z = anim.to.z; me.y = anim.to.y
    me.swim = false; me.under = false; me.dive = 0; me.vy = 0; me.wade = 0; me.pool = null; me.lift = 0; me.smooth = 0
    anim.kind = null
  }
  function standUp(snap = reduce) {
    if (!sitting) return false
    sitting = null
    const dest = saved; saved = null
    if (snap || !dest) {
      anim.kind = null
      if (dest) Object.assign(me, dest)
      eyes.set(me.x, me.y + BATHER.eye + me.lift, me.z)
    } else {
      Object.assign(me, dest)
      startAnim('stand', dest.x, dest.y + BATHER.eye, dest.z, me.yaw, me.pitch, 1)
    }
    say(true)
    return true
  }
  function sitDown(s, snap = reduce) {
    saved = { x: me.x, y: me.y, z: me.z }; sitting = s
    if (snap) {
      anim.kind = null; seat.set(...s.at); eyes.copy(seat)
      me.yaw = s.yaw; me.pitch = s.pitch
    } else {
      seat.copy(eyes)
      startAnim('sit', s.at[0], s.at[1], s.at[2], s.yaw, s.pitch, Math.sin(s.yaw - me.yaw) >= 0 ? 1 : -1)
    }
    say(true)
  }
  function leaveRace() {
    if (!exiting) { exiting = true; onExit?.() }
  }
  function interact() {
    if (parkour) {
      if (parkour.advance()) leaveRace()
      say()
      return true
    }
    if (exiting || slide || (anim.kind && anim.kind !== 'sit')) return false
    if (sitting) return standUp()
    const own = mission?.spot()
    if (own) { own.use(); say(true); return true }
    if (mission?.driving) return false
    const up = wayOut(me, out)
    if (up) {
      if (reduce) {
        me.x = up.x; me.z = up.z; me.y = up.y; me.swim = false; me.under = false; me.dive = 0; me.vy = 0; me.wade = 0; me.pool = null; me.lift = 0; me.smooth = 0
        backF.k = 0; backF.pitch = 0
        eyes.set(me.x, me.y + BATHER.eye, me.z)
      } else {
        startAnim('climb', up.x, up.y, up.z, me.yaw, me.pitch, Math.sin(me.yaw) >= 0 ? 1 : -1)
        ripples.drop(me.x, me.z, .7, .2)
      }
      onSound?.('drip'); say(true); return true
    }
    const s = nearestSpot(me, me.y + me.legs.h)
    if (!s) return false
    if (mission?.takes(s)) { say(true); return true }
    if (s.kind === 'sit') sitDown(s)
    else if (s.kind === 'loyly') { loyly = 1; onSound?.('loyly') }
    else if (s.kind === 'shower') { showering = 7; spray.shower(s, UP); onSound?.('shower') }
    else if (s.kind === 'locker') { rooms[s.room].extra.locker?.toggle(); onSound?.('locker') }
    else if (s.kind === 'slide') {
      slideAt(0, out)
      if (reduce) { slide = { s: 0, v: 1.6 }; me.yaw = out.yaw; me.pitch = out.pitch * .8; onSound?.('slide') }
      else { startAnim('launch', out.x, out.y, out.z, out.yaw, out.pitch); onSound?.('wetstep') }
      say(true)
    }
    else if (s.kind === 'exit') { exiting = true; onExit?.() }
    mission?.used(s)
    return true
  }
  function say(force = false) {
    if (parkour) {
      const prompt = parkour.action
      if (force || hintKey !== prompt) onState?.({ prompt })
      hintKey = prompt
      return
    }
    const busy = !!slide || (anim.kind && anim.kind !== 'sit')
    const free = !sitting && !busy, own = free && mission?.spot(), away = own || mission?.driving, near = free ? own || (away ? null : nearestSpot(me, me.y + me.legs.h)) : null, edge = free && !away && wayOut(me, out)
    const key = `${sitting?.id ?? ''}|${edge ? 'up' : near?.id ?? ''}|${near?.label ?? ''}|${busy}`
    if (!force && key === hintKey) return
    hintKey = key
    onState?.({
      sitting: sitting?.id ?? null, exit: EXIT,
      prompt: sitting || busy ? null : edge ? 'Kliv upp' : near?.label ?? null, promptId: sitting ? 'stand' : busy ? null : edge ? 'up' : near?.id ?? null,
    })
  }

  // ---------- the pictures ----------
  const mirrorEye = new THREE.PerspectiveCamera()
  mirrorEye.matrixAutoUpdate = true
  const cube = renderer && shots.length ? new THREE.CubeCamera(.1, FAR, shots[0]) : null
  if (cube) { cube.layers.enable(FLOORS); cube.coordinateSystem = renderer.coordinateSystem; cube.updateCoordinateSystem() }
  const shot = { room: null, face: -1, wanted: null, light: 0, taken: 0 }
  let mirrorShare = low() ? .3 : .5
  // which height of water is mirrored, and the rooms in that picture
  const choice = createMirrorChoice(), mirrored = new Set(), mirrorView = new THREE.Matrix4()
  // (before the hall is drawn: what the town outside does depends on whether either picture shows it)
  function aimMirror(camera, here, dt) {
    choice.step(settled ? dt : Infinity, camera.position, all.elements, seen, rects, here)
    S.uniforms.mirror.value = choice.k
    S.uniforms.mirrorY.value = choice.on ? choice.level : -99
    mirrored.clear()
    if (!choice.on) return
    // (before the first frame the eye does not know yet how this renderer counts depth)
    if (camera.coordinateSystem !== renderer.coordinateSystem || camera.reversedDepth !== !!renderer.reversedDepthBuffer) { camera.coordinateSystem = renderer.coordinateSystem; camera._reversedDepth = !!renderer.reversedDepthBuffer; camera.updateProjectionMatrix() }
    mirrorCamera(mirrorEye, camera, choice.level)
    mirrorView.multiplyMatrices(mirrorEye.projectionMatrix, mirrorEye.matrixWorldInverse)
    if (route?.room) shift.reflect(mirrored)
    else roomsMirrored(mirrorEye.position, mirrorView.elements, choice.level, seen, rects, mirrored)
  }
  function drawMirror(camera, townSeen) {
    if (!choice.on) return
    renderer.getDrawingBufferSize(size2)
    const w = Math.max(16, Math.round(size2.x * mirrorShare)), h = Math.max(16, Math.round(size2.y * mirrorShare))
    if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h)
    // (the furniture of the rooms beyond is not worth its triangles there)
    for (const id of ROOM_IDS) { const on = mirrored.has(id); rooms[id].group.visible = on; if (on) things(id, wetAt(id, choice.level) && near(id, camera.position)) }
    town.group.visible = !space && looksOut(mirrored)
    town.lean(true)
    renderer.setRenderTarget(mirror); renderer.render(scene, mirrorEye); renderer.setRenderTarget(null)
    town.lean(false)
    town.group.visible = townSeen
    showRooms(camera.position)
  }
  const looksOut = set => { for (const id of set) if (LOOKS_OUT.has(id)) return true; return false }
  const showRooms = eye => { for (const id of ROOM_IDS) { const on = seen.has(id); rooms[id].group.visible = on; if (on) things(id, id === route?.link?.id || near(id, eye)) } }
  const things = (id, on) => { const { thing } = rooms[id].meshes; if (thing) thing.visible = on }
  // near enough for its furniture to be made out
  const near = (id, eye) => { const b = ROOMS[id].box; return Math.hypot(Math.max(b[0] - eye.x, 0, eye.x - b[1]), Math.max(b[2] - eye.z, 0, eye.z - b[3])) < (low() ? 22 : 45) }
  const size2 = new THREE.Vector2(), seen = new Set(), rects = createRects(), all = new THREE.Matrix4()
  // The room the eye has come into is pictured from its middle, a face a frame. The old picture fades out meanwhile, and the
  // new one in (never at once: a whole wet floor would blink). Between them what shines shows the baked light alone. Again
  // when the light has changed
  // (strength: the hour's light, the same wherever in the room one stands)
  function drawRoom(id, strength, dt) {
    if (!cube || !id) return
    const { pictured } = S.uniforms
    if (id !== shot.room || Math.abs(strength - shot.light) > .25 * (shot.light + .1)) {
      if (shot.wanted !== id) { shot.wanted = id; shot.face = 0 }
    } else if (shot.wanted) { shot.wanted = null; shot.face = -1 } // (back again before it was done)
    pictured.value = clamp(pictured.value + (shot.wanted && shot.wanted !== shot.room ? -dt : dt) * 2.5, 0, 1)
    if (shot.face >= 0 && shot.face < 6) {
      const b = ROOMS[shot.wanted].box, r = ROOMS[shot.wanted], y = r.y + Math.min(r.h * .5, 2.4)
      const spot = PICTURE_AT[shot.wanted] ?? [(b[0] + b[1]) / 2, y, (b[2] + b[3]) / 2], back = shots[1 - shot.taken]
      if (!shot.face) { cube.position.set(...spot); cube.updateMatrixWorld(true) }
      const shown = ROOM_IDS.filter(i => rooms[i].group.visible), { mirror: wet, under } = S.uniforms, k = wet.value, dived = under.value
      // (the water's mirror and the murk are the eye's own, not this picture's)
      wet.value = under.value = 0
      if (!route?.room) for (const i of ROOM_IDS) rooms[i].group.visible = i === shot.wanted || NEXT[shot.wanted].includes(i)
      for (let n = shot.room ? 1 : 6; n--;) {
        const f = shot.face++
        back.texture.mipmapsAutoUpdate = f === 5
        renderer.setRenderTarget(back, f); renderer.render(scene, cube.children[f])
      }
      renderer.setRenderTarget(null)
      wet.value = k; under.value = dived
      for (const i of ROOM_IDS) rooms[i].group.visible = shown.includes(i)
    }
    if (shot.face === 6 && (!settled || !shot.room || shot.wanted === shot.room || pictured.value === 0)) {
      const b = ROOMS[shot.wanted].box, r = ROOMS[shot.wanted], again = shot.wanted === shot.room
      shot.taken = 1 - shot.taken; shot.room = shot.wanted; shot.wanted = null; shot.light = strength; shot.face = -1
      S.setRoom(shots[shot.taken].texture); if (!again) pictured.value = settled ? 0 : 1
      const top = r.crown ?? r.h, { at, mid, half } = S.roomBox, low0 = POOLS.some(p => p.room === shot.room) ? r.y - 1 : r.y
      at.value.copy(cube.position); mid.value.set((b[0] + b[1]) / 2, (low0 + r.y + top) / 2, (b[2] + b[3]) / 2); half.value.set((b[1] - b[0]) / 2 + .02, (r.y + top - low0) / 2 + .02, (b[3] - b[2]) / 2 + .02)
    }
  }

  // ---------- the light ----------
  let lastSun = null, fittedFor = null, shaded = null
  const townState = { winter: 0, autumn: 0, lamps: 0, thick: 0, reduce }
  const corner = new THREE.Vector3(), lamp = new THREE.Color(1.02, .97, .9)
  // The shadow's square round the rooms on show, as small as it can be seen from the sun (way: towards it). While one stays
  // in a room it only grows: turning round never makes the shadows sharper and softer by turns
  const fitted = new Set(), acrossX = new THREE.Vector3(), acrossY = new THREE.Vector3()
  function fitShadow(here, way) {
    let grown = false
    if (here !== fittedFor) { fittedFor = here; fitted.clear() }
    for (const id of seen) if (!fitted.has(id)) { fitted.add(id); grown = true }
    if (!grown && lastSun && lastSun.distanceToSquared(way) < 2e-5) return
    if (!fitted.size) return
    acrossX.set(way.z, 0, -way.x); if (acrossX.lengthSq() < 1e-8) acrossX.set(1, 0, 0)
    acrossX.normalize(); acrossY.crossVectors(way, acrossX)
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, d0 = Infinity, d1 = -Infinity
    for (const id of fitted) {
      const r = ROOMS[id], b = r.box
      for (let i = 0; i < 8; i++) {
        const p = _p.set(b[i & 1], r.y + (i & 2 ? r.crown ?? r.h : -1.5), b[2 + (i >> 2)]), x = p.dot(acrossX), y = p.dot(acrossY), d = p.dot(way)
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); d0 = Math.min(d0, d); d1 = Math.max(d1, d)
      }
    }
    sun.target.position.set(0, 0, 0).addScaledVector(acrossX, (x0 + x1) / 2).addScaledVector(acrossY, (y0 + y1) / 2).addScaledVector(way, (d0 + d1) / 2)
    sun.target.updateMatrixWorld()
    const c = sun.shadow.camera, R = Math.min(110, Math.max(x1 - x0, y1 - y0) / 2 + 1)
    c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 320; c.updateProjectionMatrix()
    lastSun = (lastSun ?? new THREE.Vector3()).copy(way); sun.shadow.needsUpdate = true
  }
  const _p = new THREE.Vector3()

  function update(clock, dt, playerCamera, conditions = {}) {
    const camera = shift?.view ?? playerCamera
    if (shift) { camera.aspect = playerCamera.aspect; camera.fov = playerCamera.fov }
    if (mission) conditions = mission.conditions(conditions, dt)
    const c = homeClimate(climate, conditions, reduce, HALL_TURN), u = S.uniforms
    const k = keys.held
    input.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0); input.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0); input.run = !!keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    const wasDeep = me.wade, settling = anim.kind === 'sit'
    let bob = 0, roll = 0
    const driven = !slide && !sitting && !anim.kind && !!mission?.drive(dt, input, eyes)
    if (parkour) {
      const sound = parkour.tick(dt, input, env)
      if (sound) onSound?.(sound)
      if (sound === 'splash') ripples.drop(me.x, me.z, .9, .3)
      eyes.set(me.x, me.y + BATHER.eye, me.z)
      space = course.update()
    } else if (driven) { /* (the story has the eyes) */ } else if (anim.kind === 'climb') {
      const prevPitch = anim.now.pitch
      climbOut(anim.t += dt, anim.from, anim.to, anim.side, anim.now)
      me.pitch = clamp(me.pitch + (anim.now.pitch - prevPitch), -PITCH_MAX, PITCH_MAX)
      eyes.set(anim.now.x, anim.now.y, anim.now.z); roll = anim.now.roll
      if (!anim.sound && anim.t >= .48) { anim.sound = 1; onSound?.('wetstep') }
      if (anim.t >= CLIMB_TIME) { finishClimb(); say(true) }
    } else if (anim.kind === 'launch') {
      const prevYaw = anim.now.yaw, prevPitch = anim.now.pitch
      slideLaunch(anim.t += dt, anim.from, anim.to, anim.now)
      me.yaw += anim.now.yaw - prevYaw; me.pitch = clamp(me.pitch + (anim.now.pitch - prevPitch), -PITCH_MAX, PITCH_MAX)
      eyes.set(anim.now.x, anim.now.y, anim.now.z); roll = anim.now.roll
      if (!anim.sound && anim.t >= .42) { anim.sound = 1; onSound?.('wade'); onSound?.('slide') }
      if (anim.t >= SLIDE_LAUNCH_TIME) { anim.kind = null; slide = { s: 0, v: 1.6 }; say(true) }
    } else if (anim.kind === 'stand') {
      const prevPitch = anim.now.pitch
      standPose(anim.t += dt, anim.from, anim.to, anim.side, anim.now)
      me.pitch = clamp(me.pitch + (anim.now.pitch - prevPitch), -PITCH_MAX, PITCH_MAX)
      eyes.set(anim.now.x, anim.now.y, anim.now.z); roll = anim.now.roll
      if (anim.t >= STAND_UP_TIME) { anim.kind = null; me.lift = 0; me.smooth = 0; say(true) }
    } else if (slide) {
      // down the tube: faster with the slope, slower round the bends, and out with a splash
      slideAt(slide.s, out)
      slide.v = clamp(slide.v + (-out.pitch * 11 - slide.v * .22) * dt, 1.4, 8.5); slide.s += slide.v * dt
      const yaw = out.yaw; let turn = yaw - me.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn))
      me.yaw += turn * Math.min(1, dt * 7)
      me.pitch += (out.pitch * .8 - me.pitch) * Math.min(1, dt * 5); roll = clamp(turn * .35, -.3, .3)
      eyes.set(out.x, out.y + .12, out.z)
      if (slide.s >= SLIDE_LENGTH) { const p = landingPool(); Object.assign(me, { x: out.x, z: out.z, y: p.level - 1.9, vy: 0 }); slide = null; ripples.drop(me.x, me.z, 1.3, .5); onSound?.('splash'); say(true) }
    } else if (sitting) {
      if (anim.kind === 'sit') {
        const prevYaw = anim.now.yaw, prevPitch = anim.now.pitch
        sitPose(anim.t += dt, anim.from, anim.to, anim.side, anim.now)
        me.yaw += anim.now.yaw - prevYaw; me.pitch = clamp(me.pitch + (anim.now.pitch - prevPitch), -PITCH_MAX, PITCH_MAX)
        seat.set(anim.now.x, anim.now.y, anim.now.z); roll = anim.now.roll
        if (anim.t >= SIT_DOWN_TIME) { anim.kind = null; seat.set(...sitting.at) }
      }
      eyes.copy(seat)
    }
    else {
      route?.approach(me, dt)
      const x0 = me.x, z0 = me.z, event = stepBather(me, input, dt, env)
      if (mission?.blocked(me.x, me.z, me.y)) { me.x = x0; me.z = z0 }
      if (event === 'splash') { onSound?.('splash'); ripples.drop(me.x, me.z, .9, .3) }
      if (event === 'land') onSound?.('wetstep')
      if (event === 'exit' && !exiting) { exiting = true; onExit?.() }
      const speed = Math.hypot(me.x - x0, me.z - z0) / Math.max(dt, .001)
      route?.walked(me)
      if (me.pool && me.wade > .15) {
        // strokes and strides send rings; a swimmer rises and falls with them
        stroke += dt * (speed > .2 ? 1 + speed * .5 : .55)
        if (stroke > .42) { stroke = 0; ripples.drop(me.x - Math.sin(me.yaw) * .35, me.z - Math.cos(me.yaw) * .35, .34, speed > .2 ? .05 + speed * .02 : .012); if (speed > .8 && !me.under) onSound?.(me.swim ? 'stroke' : 'wade') }
        if (me.swim && !me.under && !reduce) { const f = 1 - backF.k; bob = (Math.sin(clock * 1.7) * .02 + Math.sin(clock * 2.9 + 1) * .012 * (1 + speed * .4)) * f; roll = Math.sin(clock * 1.7) * .006 * (1 + speed) * f }
      } else if (!me.legs.up && speed > .5) { const n = Math.floor(me.stride / 1.5); if (n !== stroke) { stroke = n; onSound?.(ROOMS.aula.box[2] < me.z && me.y > 4 ? 'step' : 'wetstep') } if (!reduce) bob = Math.abs(Math.sin(me.stride / 1.5 * Math.PI)) * .022 }
      if (wasDeep > .3 && me.wade < .1) onSound?.('drip')
      eyes.set(me.x, me.y + BATHER.eye + me.lift + bob, me.z)
    }
    // Floating back in Kupolen: ease into a starry-dome back-float without fighting mouse-look
    const wantFloat = !reduce && !driven && !slide && !sitting && !anim.kind && liesBack(me, input)
    const nextK = clamp(backF.k + (wantFloat ? dt / BACK_FLOAT_IN : -dt / BACK_FLOAT_OUT), 0, 1)
    if (nextK > 0 || backF.k > 0) {
      backF.k = nextK
      backFloat(backF.k, clock, backF.now)
      const dp = backF.now.pitch - backF.pitch
      backF.pitch = backF.now.pitch
      if (dp) me.pitch = clamp(me.pitch + dp, -PITCH_MAX, PITCH_MAX)
      if (!anim.kind && !driven && !slide && !sitting) eyes.y += backF.now.dy + backF.now.bob
      roll += backF.now.roll
    }
    if (mission) { mission.tick(dt, input, eyes, roomAt(eyes.x, eyes.z, eyes.y - 1)?.id ?? null, sitting?.id ?? null, settling); roll += mission.roll }
    camera.position.copy(eyes)
    euler.set(me.pitch, me.yaw, roll, 'YXZ'); camera.quaternion.setFromEuler(euler)
    camera.near = .07; camera.far = FAR; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    camera.layers.enable(FLOORS); camera.layers.enable(WATERS)

    // the sky and the sun, in the hall's own frame
    skyState.eye = camera.position; skyState.clock = reduce ? 0 : clock; skyState.winter = c.winter; skyState.autumn = c.autumn; skyState.spring = c.spring
    skyState.lapse = conditions.lapse; skyState.blood = conditions.rare?.blood; skyState.aurora = conditions.rare?.aurora; skyState.meteors = conditions.rare?.meteors
    sky.apply(conditions.tod ?? .34, skyState)
    if (space) sky.dome.visible = sky.stars.visible = false
    if (conditions.sun) sky.disc.fromArray(conditions.sun)
    all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    // (carried through a wall one sees what one saw)
    shift?.layout(seen, rects)
    // The old outer skin crosses the interiors of rooms fitted to a new opening.
    outside.group.visible = !space && !route?.room
    if (mission?.alone) seen.clear(); else if (!route?.room && (!driven || !settled || roomAt(eyes.x, eyes.z, eyes.y - 1))) roomsSeen(camera.position, all.elements, seen, rects)
    // (a diver sees the room overhead through the water's round window, and no other)
    if (!driven && me.under && me.pool) { seen.clear(); seen.add(me.pool.room); fillRect(rects[me.pool.room]) }
    showRooms(camera.position)
    const local = roomAt(eyes.x, eyes.z, eyes.y - 1)?.id
    const here = route?.room && !seen.has(local) ? route.room : local ?? shot.room ?? 'aula'
    sky.moon.position.sub(sky.moon.target.position).applyMatrix4(toHall).add(sky.moon.target.position)
    corner.set(c.x, c.y, c.z)
    sun.intensity = 4.6 * c.direct * (1 - c.winter * .22) * clamp(c.y * 5, 0, 1) + c.flash * 1.5
    if (sky.moon.intensity > sun.intensity) { corner.copy(sky.moon.position).sub(sky.moon.target.position).normalize(); sun.color.copy(sky.moon.color); sun.intensity = sky.moon.intensity }
    const daylight = route?.daylight(me) ?? 1
    sun.intensity *= daylight
    u.shine.value = daylight
    fitShadow(here, corner)
    sun.position.copy(corner).multiplyScalar(150).add(sun.target.position)
    u.sunLight.value.copy(sun.color).multiplyScalar(sun.intensity); u.sunWay.value.copy(corner); u.sunK.value = c.direct
    const { night, fill, direct, flash } = c
    // (the baked sky is a white one of strength 1: here it gets the hour's. A little of the sun comes in with it, for what the
    // sunlit floors throw back, which the bake leaves out)
    u.skyLight.value.copy(hemi.color).lerp(WHITE, .6 * (1 - night)).multiplyScalar(.05 + 4.2 * fill + 1.5 * direct + flash * 2)
    u.skyBelow.value.copy(LAWN).lerp(SNOW, c.winter).multiplyScalar(.05 + 1.1 * fill + .8 * direct + flash)
    u.lampLight.value.copy(lamp).multiplyScalar(2.6); u.lamps.value = .32 + c.lamps * .68
    u.time.value = reduce ? clock * .35 : clock
    // the eye gets used to the room: by what falls on it there
    // (and to the next one's on the way to its door: eyeLight)
    const shine = light ? eyeLight(light, eyes.x, Math.max(eyes.y, .4), eyes.z, .05 + 4.2 * fill + 1.5 * direct, u.lamps.value, here) : .5
    climate.exposure = eyeAdapt(climate.exposure, shine, settled ? dt : Infinity)
    mission?.light(u, shine, here)
    if (renderer) renderer.toneMappingExposure = exposure0 * climate.exposure * nightExposure(night)
    // (the pools' own lamps take over as the day goes)
    u.glow.value = clamp(1.05 - (fill * 1.6 + direct * 1.2), 0, 1) * (reduce ? .7 : 1)
    const damp = here === 'djungel' ? .0045 : here === 'dAnga' || here === 'hAnga' ? .05 : 0, sky1 = .05 + 4.2 * fill + 1.5 * direct
    if (damp) { const k = here === 'djungel' ? sky1 * .16 + .025 : .3, e = settled && haze.value.w > damp * .02 ? 1 - Math.exp(-dt * 1.5) : 1; haze.value.x += (.74 * k - haze.value.x) * e; haze.value.y += (.86 * k - haze.value.y) * e; haze.value.z += (.7 * k - haze.value.z) * e }
    haze.value.w += (damp - haze.value.w) * (settled ? 1 - Math.exp(-dt * 1.5) : 1)
    // under the water
    const pool = !driven && me.pool?.murk ? me.pool : null, wet = pool && eyes.y < pool.level - .01
    u.under.value = wet ? 1 : 0
    if (pool) { const m = MURK[pool.murk]; u.eyeLevel.value = pool.level; murk.value.set(m[0] * m[0], m[1] * m[1], m[2] * m[2], 0).multiplyScalar(.2 + shine * .55); murk.value.w = m[3] * .85 }
    ripples.follow(eyes.x, eyes.z)
    for (const p of falls) if (seen.has(p[0]) && Math.hypot(p[1] - eyes.x, p[2] - eyes.z) < 9) ripples.drop(p[1] + (Math.random() - .5) * p[3], p[2] + (Math.random() - .5) * .3, .3, .03)
    if (ripples.step(dt) || !settled) water.send()
    showering = Math.max(0, showering - dt); loyly = Math.max(0, loyly - dt / 9)
    spray.update(clock, dt, { showering, loyly, room: here, seen, eye: eyes, reduce })
    effects.update(dt, camera, { seen, under: !!wet, bright: shine, night, here, showering, sun: direct * clamp(c.y * 4, 0, 1) })
    for (const id of seen) rooms[id].extra.update?.(clock, dt, c)
    outside.update(clock, c)
    // the town: only where a window shows it, in the hour's own light
    if (renderer) { aimMirror(camera, here, dt); u.mirror.value *= daylight }
    const townSeen = !space && !wet && looksOut(seen)
    town.group.visible = townSeen
    if (townSeen || (!space && looksOut(mirrored))) {
      const t = town.air.u
      t.sun.value.copy(u.sunLight.value).multiplyScalar(.95); t.sunAt.value.copy(corner.copy(sun.position).sub(sun.target.position).normalize())
      t.zenith.value.copy(scene.background).lerp(hemi.color, .35).multiplyScalar(.05 + .62 * fill + .25 * direct + flash)
      town.tint.value.copy(scene.background).lerp(hemi.color, .6).multiplyScalar(.04 + .58 * fill + .24 * direct + flash)
      t.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / viewHeight(el)
      townState.winter = c.winter; townState.autumn = c.autumn; townState.lamps = c.lamps * .55 + night * .75; townState.thick = 1 / ((2700 - c.cloud * 1100) * (1 - c.mist) ** 2 + 60 * c.mist); townState.reduce = reduce
      town.update(dt, eyes, townState)
      if (renderer && (!shaded || shaded.distanceToSquared(t.sunAt.value) > 2e-5)) { shaded = (shaded ?? new THREE.Vector3()).copy(t.sunAt.value); town.shadows.draw(renderer, shaded) }
    }
    if (renderer) {
      walkMatrices(scene)
      drawRoom(here, .05 + 4.2 * fill + 1.5 * direct + u.lamps.value, dt)
      drawMirror(camera, townSeen)
    }
    shift?.camera(playerCamera)
    settled = true
    say()
  }
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const falls = [['hall', -41, -26.8, 11], ['hall', -43.4, -49.4, 3.4], ['djungel', -105, -87.6, 3.4]]

  function dispose() {
    course?.dispose()
    mission?.dispose()
    el.removeEventListener('pointerdown', onDown)
    for (const [k, f] of [['pointerup', onUp], ['pointermove', onMove], ['blur', onBlur]]) removeEventListener(k, f)
    sky.disposeTextures(); clouds.dispose(); deck.dispose(); moonMap.dispose()
    mirror?.dispose(); for (const s of shots) s.dispose()
    for (const r of Object.values(rooms)) r.extra.dispose?.()
    town.dispose(); water.dispose(); S.dispose(); spray.dispose(); effects.dispose()
    emptyScene(scene)
    if (renderer) { renderer.toneMappingExposure = exposure0; renderer.shadowMap.enabled = !low() }
    sun.shadow?.map?.dispose?.()
    scene.clear()
  }

  // what is heard: the hall's own din is a bed of its own (main.js, sound.js pool); from outside a little weather
  const scape = { sea: 0, leaves: 0, crickets: 0, road: 0, dc: 0, gulls: 0, birds: 0, owls: 0, pan: 0, night: 0, winter: 0, rain: 0, thunder: 0, autumn: 0, near: 1, inside: 1, pool: 0, fall: 0, under: 0 }
  function hear(eye, { night = 0, winter: w = 0, weather = null } = {}) {
    if (shift) eye = eyes
    const id = roomAt(eye.x, eye.z, eye.y - 1)?.id, r = ROOMS[id] ?? ROOMS.aula, wet = POOLS.some(p => p.room === r.id)
    scape.pool = r.id === 'hall' ? 1 : wet ? .55 : /Bastu|Omk|gang/.test(r.id) ? .12 : .3
    // (the falls: louder the nearer)
    let fall = 0; for (const f of falls) if (f[0] === r.id) fall = Math.max(fall, 1 / (1 + Math.hypot(f[1] - eye.x, f[2] - eye.z) * .16))
    scape.fall = fall
    scape.under = me.under ? 1 : 0; scape.night = night; scape.winter = w
    scape.rain = (weather?.rain ?? 0) * (r.custom === 'glasshouse' ? .8 : .3); scape.thunder = (weather?.thunder ?? 0) * .5; scape.birds = r.id === 'vinter' ? .4 : r.id === 'djungel' ? 1 : 0
    return scape
  }
  // (a camera handed back to the map sees what it saw)
  say(true)
  return {
    scene, town, renderCamera: shift?.view, way: route || parkour ? null : way, quitGame: parkour ? leaveRace : null, fov: BATH_FOV, update, hear, interact, standUp,
    leave(camera) { camera.layers.disable(FLOORS); camera.layers.disable(WATERS) },
    setQuality(q) { quality = q; lastSun = null; if (renderer) renderer.shadowMap.enabled = true; sky.setQuality(q); shadowBase = q === 'low' ? 2048 : 4096; mirrorShare = q === 'low' ? .3 : .5; sizeShadow() },
    setBudget(b) { shadowScale = b.shadowSize < 4096 ? .5 : 1; mirrorShare = (low() ? .3 : .5) * (b.shadowSize < 4096 ? .7 : 1); sizeShadow() },
    get sitting() { return sitting?.id ?? null },
    // stand (or float) somewhere, looking some way (pictures and debugging). y: near which floor
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = 0) {
      anim.kind = null; backF.k = 0; backF.pitch = 0
      if (sitting) { sitting = null; saved = null }
      slide = null; const floor = floorAt(x, z, y); Object.assign(me, createBather({ x, z, y: Number.isFinite(floor) ? floor : y, yaw, pitch }))
      const p = waterAt(x, z, me.y); if (p) stepBather(me, {}, 1, env)
      eyes.set(me.x, me.y + BATHER.eye + me.lift, me.z)
      shot.room = shot.wanted = null; shot.face = -1; settled = false; effects.dry()
    },
    sit(id) { const s = nearestSpot(me); if (s?.id === id) interact() },
    // where the player is and what they have changed there, as JSON; and back to it in a place just built (story/resume.js)
    keep: () => ({
      x: anim.kind === 'climb' ? anim.to.x : me.x, y: anim.kind === 'climb' ? anim.to.y : me.y, z: anim.kind === 'climb' ? anim.to.z : me.z,
      yaw: me.yaw, pitch: me.pitch, dive: me.dive, sitting: sitting?.id ?? null,
      slide: slide ? { ...slide } : anim.kind === 'launch' ? { s: 0, v: 1.6 } : null, mission: mission?.keep?.() ?? null, route: route?.keep(), parkour: parkour?.keep(),
    }),
    back(k) {
      if (parkour) { parkour.back(k.parkour); say(true); return }
      if (k.route) route?.back(k.route)
      this.look(k.x, k.z, k.yaw, k.pitch, k.y)
      if (k.dive && me.pool) { me.dive = k.dive; stepBather(me, {}, .05, env) }
      const s = k.sitting && SPOTS.find(s => s.kind === 'sit' && s.id === k.sitting)
      if (s) { sitDown(s, true); me.yaw = k.yaw; me.pitch = k.pitch }
      slide = k.slide
      if (k.mission) mission?.back?.(k.mission)
      say(true)
    },
    state: () => ({ x: walker.x, y: walker.y, z: walker.z, yaw: walker.yaw, pitch: me.pitch, sitting: sitting?.id ?? null, sliding: !!(slide || anim.kind === 'launch') || !!mission?.driving, air: me.legs.up, room: roomAt(me.x, me.z, me.y + .6)?.id ?? null, wade: me.wade, under: me.under, seen: [...seen], pool: me.pool?.id ?? null, mirror: choice.on ? choice.level : null, lost: !!mission?.lost }),
    dispose,
  }
}
// where a room's picture is taken from, if not its middle; and the rooms next door, seen in it through the doors
const PICTURE_AT = { hall: [-7.5, 3.2, -33], spiral: [58, 2.2, -29], lykta: [58, 7.6, -29], trapp: [-70, 3.4, -76], aula: [18, 6.8, 13], vita: [2.75, 2.2, 12], kolonnad: [-69, 1.8, -17.5], blakalla: [-18, 2, 12.6] }
const NEXT = Object.fromEntries(ROOM_IDS.map(id => [id, id === 'aula' || id === 'spiral' ? ['hall'] : []]))
void SPAWN
