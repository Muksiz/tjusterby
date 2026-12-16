// First person on the main map (issue #308): the camera at a walker's eyes, or behind a car the walker drives. The rules
// (moving, the solids, the ground, the follow camera, the zoom that steps down into it) are walk.js's; this is the
// three.js side: the camera, the car's model, the mouse, and what blocks the way, gathered when first person starts.
//
// createFirstPerson(o) → { active, mode, speed (km/h while driving), wheel(e), enter(x, z), toggleCar(), leave(instant), frame(dt), state() }.
// While it is active, frame(dt) poses the camera (and controls.target a little ahead of it, for the LOD, the shadows and
// the traffic's focus) and index.js leaves the map's camera alone. Nothing is built until it is first used.
import * as THREE from 'three/webgpu'
import { createBox } from './m5drive.js'
import { createCockpit } from '../assets/vehicles/cockpit.js'
import { playerCar, poseM5 } from '../assets/vehicles/m5.js'
import { headlights } from '../assets/vehicles/lights.js'
import { CAR_SIZE } from './vehicles.js'
import {
  WALKER, solidGrid, createSurface, createWalker, walkStep, freeSpot, createCar, driveStep, carHeading, walkerYaw,
  exitSpot, createChase, chaseStep, createGate, zoomWheel, leaveGate, holdGate, wheelPx, rayGround, mapViewFrom, KMH,
} from './walk.js'

const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// the mouse: radians a pixel; how far up and down the walker looks; the follow camera's tilt
const LOOK = .0024, PITCH = 1.45, TILT = [-.15, .9]
// the camera's moves: from the map down to the eyes, between walking and driving, and back up to the map (s)
const DIVE = 1.4, SWAP = .7, RISE = 1.2
// how far ahead of the camera controls.target is put (for what the frame does round it)
const AHEAD = 8
// a parked car further than this from the walker is brought to them
const NEAR_CAR = 14
// the lens (vertical, degrees): the map's is narrow, a person's and a driver's wider
export const FOV = { walk: 62, drive: 58, cockpit: 72 }

// What blocks the way that is drawn as meshes: each mesh under roots (shown, not instanced) as a box turned with it, if
// it stands at least 1.2 high, with its foot near the ground (ground(x, z)), and isn't a whole site's slab
const _v = new THREE.Vector3()
export function meshFootprints(roots, ground) {
  const out = []
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
  for (const root of roots) {
    if (!root || !shown(root)) continue
    root.updateWorldMatrix(true, true)
    root.traverseVisible(m => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry?.attributes?.position) return
      const g = m.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      const b = g.boundingBox, e = m.matrixWorld.elements
      const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10])
      const w = (b.max.x - b.min.x) * sx, h = (b.max.y - b.min.y) * sy, d = (b.max.z - b.min.z) * sz
      if (!(h >= 1.2) || w < .5 || d < .5 || w > 90 || d > 90) return
      _v.set((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2).applyMatrix4(m.matrixWorld)
      if (_v.y > ground(_v.x, _v.z) + 2.2) return
      out.push({ x: _v.x, z: _v.z, w, d, a: Math.atan2(e[8], e[10]) })
    })
  }
  return out
}

// o: { scene, camera, controls, el, keys, reduce, hooks (onWalk(state), onFollow), ground(x, z) (as drawn), water(x, z)
// (deep), roads() (the streets now), bounds, solids() (boxes and circles: walk.js solidGrid's), night(), letGo() (stop
// following and flights), rect() (the canvas's rect), fov(deg) (sets the camera's lens and frames the view again) }
export function createFirstPerson(o) {
  const { camera, controls, el, keys } = o
  let on = false, mode = null // 'walk', 'drive', or 'leave' on the way back up
  // Sample successive beam rows on the current deck, below any overpass.
  let beamY = 0
  function beamHeight(d) {
    return beamY = env.surface.at(car.x + d * Math.cos(car.h), car.z - d * Math.sin(car.h), beamY + 1.5)
  }
  let env = null, envRoads = null, me = null, car = null, carModel = null, chase = null, lookAt = new THREE.Vector3()
  let interior = null, inside = false
  const gate = createGate()
  // the camera's move from where it was (a dive, a swap or the rise): from pos and quat over dur s
  const blend = { t: 1, dur: 1, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 36 }
  // (the map's lens, put back on the way up)
  let mapFov = camera.fov
  const toMap = { pos: new THREE.Vector3(), target: new THREE.Vector3(), quat: new THREE.Quaternion() }
  const input = { f: 0, s: 0, run: false }
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  let drag = null, lockedOnce = false, letLock = false, mouseAt = 0, frames = 0

  // what blocks the way, and the ground underfoot: built when first person starts (again only if the roads changed)
  function envNow() {
    const roads = o.roads()
    if (!env || envRoads !== roads || env.roadsN !== roads.length) {
      env = {
        solids: solidGrid(o.solids()),
        surface: createSurface({ ground: o.ground, roads, segments: o.segments() }),
        water: o.water,
        bounds: o.bounds,
        roadsN: roads.length,
      }
      envRoads = roads
    } else env.solids = solidGrid(o.solids())
    return env
  }
  const tell = () => o.hooks.onWalk?.(on && mode !== 'leave' ? { mode, cockpit: inside, locked: locked() } : null)
  const locked = () => document.pointerLockElement === el

  function startBlend(dur) {
    blend.t = 0; blend.dur = o.reduce ? 0 : dur
    blend.pos.copy(camera.position); blend.quat.copy(camera.quaternion); blend.fov = camera.fov
  }
  // the lens at k of the way from where the blend began to fov
  const lens = (fov, k) => { const f = blend.fov + (fov - blend.fov) * k; if (Math.abs(f - camera.fov) > 1e-3) o.fov(f) }

  // ---------- in and out ----------
  // a wheel event on the map (after MapControls has zoomed): into first person at the ground under the pointer once
  // it has zoomed in far enough (walk.js zoomWheel)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  function wheel(e) {
    const t = performance.now() / 1000
    // (in first person and on the way back up the wheel only keeps the gate shut, so a swipe still going on after Esc
    // doesn't take the map straight back down)
    if (on) { holdGate(gate, t, frames); return }
    const dist = camera.position.distanceTo(controls.target)
    if (!zoomWheel(gate, wheelPx(e), dist, controls.minDistance, t, frames)) return
    const r = o.rect()
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = rayGround(camera.position, ray.ray.direction, o.ground, 400) ?? controls.target
    enter(hit.x, hit.z)
  }
  // into first person at (x, z) (or the nearest free place), facing the way the camera did
  function enter(x, z) {
    if (on) return false
    const E = envNow(), at = freeSpot(E, x, z, WALKER.r)
    if (!at) return false
    o.letGo()
    mapFov = camera.fov
    camera.getWorldDirection(_v)
    const yaw = Math.atan2(-_v.x, -_v.z)
    me = createWalker(at.x, at.z, E.surface.at(at.x, at.z), yaw, -.08)
    on = true; mode = 'walk'
    controls.enabled = false
    gate.armed = false
    startBlend(DIVE)
    tell()
    return true
  }
  // back to the map (instant: no rise, when something else takes the camera)
  function leave(instant = false) {
    if (!on) return
    if (mode === 'leave' && !instant) return
    const at = mode === 'drive' ? car : me
    const yaw = mode === 'drive' ? walkerYaw(car.h) : me.yaw
    const v = mapViewFrom(at.x, at.y, at.z, yaw, 45, .95)
    toMap.target.set(v.tx, v.ty, v.tz); toMap.pos.set(v.x, v.y, v.z)
    if (mode === 'drive') { me.x = car.x; me.z = car.z; me.y = car.y }
    if (inside) toggleView()
    mode = 'leave'
    if (locked()) { letLock = true; document.exitPointerLock?.() }
    leaveGate(gate, performance.now() / 1000, frames)
    keys.clear()
    tell()
    if (instant || o.reduce) { finish(); return }
    // (the map's view as the camera will look from there; the rise starts from the camera as last drawn)
    aim.position.copy(toMap.pos); aim.lookAt(toMap.target)
    toMap.quat.copy(aim.quaternion)
    startBlend(RISE)
  }
  const aim = new THREE.PerspectiveCamera()
  function finish() {
    on = false; mode = null
    lens(mapFov, 1)
    if (carModel) { parkCar(); carModel.visible = false }
    controls.target.copy(toMap.target)
    camera.position.copy(toMap.pos)
    camera.up.set(0, 1, 0)
    controls.enabled = true
    controls.update()
    tell()
  }

  // ---------- the car ----------
  function model() {
    if (carModel) return carModel
    carModel = playerCar()
    carModel.scale.setScalar(CAR_SIZE)
    carModel.userData.kind = 'mycar'
    carModel.visible = false
    o.scene.add(carModel)
    return carModel
  }
  // Keep the engine warm and idling, without a stored shift, launch or pop.
  function parkCar() {
    const heat = car.box.heat
    car.box = createBox()
    car.box.heat = heat
    car.v = car.slip = car.skid = car.lock = car.steer = car.throttle = 0
  }
  // in (the car near the walker, or one brought beside them) or out (by the driver's door)
  function toggleCar() {
    if (!on || mode === 'leave') return
    const E = envNow()
    if (mode === 'walk') {
      let c = car && Math.hypot(car.x - me.x, car.z - me.z) < NEAR_CAR ? car : null
      if (!c) {
        const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw)
        // (just ahead, else wherever there's room nearby)
        const at = freeSpot(E, me.x + fx * 2.8, me.z + fz * 2.8, 2.4, 30)
        if (!at) return
        c = createCar(at.x, at.z, E.surface.at(at.x, at.z, me.y + 1), carHeading(me.yaw))
        car = c
      }
      chase = createChase()
      mode = 'drive'
      model().visible = true
    } else {
      const at = exitSpot(car, E)
      if (!at) return
      parkCar()
      if (inside) toggleView()
      me.x = at.x; me.z = at.z; me.y = E.surface.at(at.x, at.z, car.y + 1); me.eyeY = me.y + WALKER.eye
      me.yaw = walkerYaw(car.h); me.pitch = -.05
      mode = 'walk'
    }
    startBlend(SWAP)
    tell()
  }

  // Cut directly between views so the camera never travels through the
  // opaque rear glass. Lights stay on the car while the shell is hidden.
  function toggleView() {
    if (mode !== 'drive') return
    if (!interior) {
      interior = createCockpit()
      carModel.add(interior.group)
    }
    inside = !inside
    interior.group.visible = inside
    carModel.userData.exterior.visible = !inside
    chase.orbit = chase.tilt = 0
    chase.fresh = true
    blend.t = 1
    tell()
  }

  // ---------- the mouse ----------
  function look(dx, dy) {
    if (!on || mode === 'leave') return
    if (mode === 'walk') {
      me.yaw -= dx * LOOK
      me.pitch = clamp(me.pitch - dy * LOOK, -PITCH, PITCH)
    } else {
      chase.orbit -= dx * LOOK
      if (inside) chase.orbit = clamp(chase.orbit, -1.32, 1.32)
      chase.tilt = clamp(chase.tilt + dy * LOOK, TILT[0], TILT[1])
      mouseAt = performance.now()
    }
  }
  el.addEventListener('pointerdown', e => {
    if (!on || mode === 'leave') return
    drag = { x: e.clientX, y: e.clientY }
    if (e.pointerType === 'mouse' && !locked()) {
      try { const p = el.requestPointerLock?.(); p?.catch?.(() => {}) } catch { /* no pointer lock here: dragging looks round */ }
    }
  })
  addEventListener('pointermove', e => {
    if (!on) return
    if (locked()) look(e.movementX, e.movementY)
    else if (drag && e.buttons) { look(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY }
  })
  // (the pointer locked only while a button is held: a click on the car's button or Esc after it reaches the page, and
  // the cursor shows between looks)
  const unlock = () => { if (locked()) { letLock = true; document.exitPointerLock?.() } }
  addEventListener('pointerup', () => { drag = null; unlock() })
  addEventListener('pointercancel', () => { drag = null; unlock() })
  // the lock let go: by Esc (the browser takes the key itself), back to the map; not when the window lost the focus
  document.addEventListener('pointerlockchange', () => {
    if (locked()) { lockedOnce = true; if (!drag) unlock(); tell(); return }
    if (letLock) { letLock = false; return }
    if (!on || !lockedOnce) return
    tell()
    setTimeout(() => { if (on && mode !== 'leave' && document.hasFocus() && !document.hidden) leave() }, 80)
  })

  // ---------- every frame ----------
  const _q = new THREE.Quaternion(), _p = new THREE.Vector3()
  // (the pose worked out this frame, before the blend from where the camera was)
  const eyes = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }
  function frame(dt) {
    frames++
    if (!on) return false
    if (mode === 'leave') {
      blend.t = blend.dur > 0 ? Math.min(1, blend.t + dt / blend.dur) : 1
      const k = easeInOut(blend.t)
      camera.position.lerpVectors(blend.pos, toMap.pos, k)
      camera.quaternion.slerpQuaternions(blend.quat, toMap.quat, k)
      controls.target.lerpVectors(lookAt, toMap.target, k)
      lens(mapFov, k)
      if (blend.t >= 1) finish()
      return true
    }
    const held = keys.held
    input.f = (held.has('fwd') ? 1 : 0) - (held.has('back') ? 1 : 0)
    input.s = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
    input.run = keys.fast
    if (mode === 'walk') {
      walkStep(me, input, dt, env)
      camera.position.set(me.x, me.eyeY, me.z)
      euler.set(me.pitch, me.yaw, 0)
      camera.quaternion.setFromEuler(euler)
    } else {
      if (!held.has('fwd') && !held.has('back') && held.has('turnR')) input.f = .36
      input.handbrake = keys.fast
      env.wet = o.weather.wet
      env.winter = Math.max(o.winter(), o.weather.snow ?? 0)
      driveStep(car, input, dt, env)
      // (the camera swings back behind the car a while after the mouse let go of it, once it moves)
      if (performance.now() - mouseAt > 1500 && Math.abs(car.v) > 2) {
        const k = 1 - Math.exp(-1.5 * dt)
        chase.orbit -= Math.atan2(Math.sin(chase.orbit), Math.cos(chase.orbit)) * k
        chase.tilt -= chase.tilt * k
      }
      if (!inside) {
        chaseStep(chase, car, dt, env)
        camera.position.set(chase.x, chase.y, chase.z)
        camera.up.set(0, 1, 0)
        camera.lookAt(_p.set(chase.tx, chase.ty, chase.tz))
      }
    }
    if (car && carModel) {
      carModel.position.set(car.x, car.y, car.z)
      carModel.rotation.set(-car.roll, car.h, car.pitch)
      poseM5(carModel, car.v * dt / CAR_SIZE, car.steer, mode === 'drive' && (input.handbrake || input.f * car.v < 0), mode === 'drive' ? car.box : null, o.night())
      if (inside) {
        interior.update(car, dt, o.night())
        camera.position.set(-.26, 1.273, -.36).multiplyScalar(CAR_SIZE).applyQuaternion(carModel.quaternion).add(carModel.position)
        euler.set(-.22 - chase.tilt, -Math.PI / 2 + chase.orbit, 0)
        camera.quaternion.copy(carModel.quaternion).multiply(_q.setFromEuler(euler))
      }
      beamY = car.y
      headlights(carModel, mode === 'drive' ? o.night() : 0, 0, 0, beamHeight)
    }
    eyes.pos.copy(camera.position); eyes.quat.copy(camera.quaternion)
    // the move from where the camera was
    if (blend.t < 1) {
      blend.t = blend.dur > 0 ? Math.min(1, blend.t + dt / blend.dur) : 1
      const k = easeInOut(blend.t)
      _q.copy(camera.quaternion)
      camera.position.lerpVectors(blend.pos, eyes.pos, k)
      camera.quaternion.slerpQuaternions(blend.quat, _q, k)
      lens(FOV[mode], k)
    } else lens(inside ? FOV.cockpit : FOV[mode], 1)
    // Lamp glare falls away to the sides and cannot shine backwards
    // over the bonnet when the chase camera follows the car.
    if (mode === 'drive' && !inside) {
      const flares = carModel.userData.flare
      if (flares[0].visible) {
        const eye = _v.copy(camera.position).sub(carModel.position)
        const facing = (eye.x * Math.cos(car.h) - eye.z * Math.sin(car.h) - flares[0].position.x * CAR_SIZE) / Math.max(1, eye.length())
        flares[0].material.opacity *= Math.max(0, facing)
        if (facing <= 0) flares[0].visible = flares[1].visible = false
      }
    }
    // (what the frame does round where the camera looks: a little ahead of it)
    camera.getWorldDirection(_v)
    lookAt.copy(camera.position).addScaledVector(_v, AHEAD)
    controls.target.copy(lookAt)
    return true
  }

  return {
    get cockpit() { return inside },
    toggleView,
    get active() { return on },
    get mode() { return on ? mode : null },
    // (the car's speed in km/h while it is driven, else null)
    get speed() { return on && mode === 'drive' ? car.v * KMH : null },
    get audibleCar() { return on && mode !== 'leave' && carModel?.visible ? car : null },
    get engineDistance() {
      return mode === 'walk' && carModel?.visible ? Math.hypot(car.x - me.x, car.z - me.z) : 0
    },
    get driven() { return on && mode === 'drive' ? car : null },
    wheel,
    enter,
    leave,
    toggleCar,
    frame,
    // for the tests and the dev tools: where the walker and the car are
    state: () => ({
      on, mode, cockpit: inside, locked: locked(), blending: on && blend.t < 1,
      me: me && { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, blocked: me.blocked },
      car: car && { x: car.x, y: car.y, z: car.z, h: car.h, v: car.v, slip: car.slip, surface: car.surface, grip: car.grip, blocked: car.blocked, shown: !!carModel?.visible },
      solids: env?.solids.count ?? 0,
    }),
    // a walker's look (dx, dy in px), as the mouse would
    look,
  }
}
