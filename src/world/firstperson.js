// First person on the main map (issue #308): the camera at a walker's eyes, or behind a car the walker drives. The rules
// (moving, the solids, the ground, the follow camera) are walk.js's; this is the
// three.js side: the camera, the car's model, the mouse, and what blocks the way, gathered when first person starts.
//
// The player's cars stand where they were left (setCars, cars()): one gets into one that is near, and none comes from nowhere. One that
// is wrecked or stuck is stood on the nearest road again, behind a short fade (recover). One driven into deep water stalls
// and stays on the bottom (sink.js): the player gets out on the shore, and only the garage's button brings it back.
//
// Besides the cars there are Näste's van, bicycle and truck (RIDES), which most never have: prepare(kinds) loads what they look like,
// before setCars is told of one. The bicycle has only the view from its saddle, and Shift lifts its front wheel.
//
// And the boat from the cabin on Emsalö, once the player has it (setBoat): mode 'boat', boatride.js's rules; while in it `me` is where it is.
//
// createFirstPerson(o) → { active, mode, speed (km/h while driving), enter(x, z), setCars(at), cars(), near, toggleCar(),
// drive(kind), leave(instant), frame(dt), state() }.
// While it is active, frame(dt) poses the camera (and controls.target a little ahead of it, for the LOD, the shadows and
// the traffic's focus) and index.js leaves the map's camera alone. Nothing is built until it is first used.
import * as THREE from 'three/webgpu'
import { createBox } from './m5drive.js'
import { createCockpit } from '../assets/vehicles/cockpit.js'
import { playerCar } from '../assets/vehicles/m5.js'
import { poseCar, rideWheels, damageCar, resetCarDamage } from '../assets/vehicles/playercar.js'
import { avantCar } from '../assets/vehicles/avant.js'
import { s1000rrBike } from '../assets/vehicles/s1000rr.js'
import { passatCar } from '../assets/vehicles/passat.js'
import { supraCar } from '../assets/vehicles/supra.js'
import { createDebris } from './debris.js'
import { createSkidMarks } from './skidmarks.js'
import { createSnowTracks } from './snowtracks.js'
import { RECOVER, createStuck, recoverFrom, roadSpot } from './rescue.js'
import { inWater, shoreSpot, sink, sinkAll, sinkStep, sunken } from './sink.js'
import { createWindscreen } from '../assets/vehicles/windscreen.js'
import { brakeReflection, headlights } from '../assets/vehicles/lights.js'
import { CAR_SIZE, parkedBox } from './vehicles.js'
import { modelTops, parkedCars } from './vehicletops.js'
import {
  WALKER, CRASH, CAR_SPECS, MOTO_CHASE, TRUCK_CHASE, solidGrid, carSpec, createSurface, createWalker, walkStep, freeSpot, createCar, standCar, driveStep, walkerYaw,
  exitSpot, SIZES, CHASE, createChase, chaseStep, createCrashCam, crashCamStep, mapViewFrom, KMH,
} from './walk.js'
import { BOAT, BOAT_CHASE, afloat, boatStep, byBoat, createBoat, landing } from './boatride.js'
import { BOAT_EYE, playerBoat } from '../assets/vehicles/outboard.js'
import { withTrunks } from './trunks.js'
import { createLegs } from './legs.js'
import { islandSolids, offIsland } from './roundabouts.js'
import { easeInOut } from './geo.js'
import { falling, steady, stepWheelie } from './oil/oilwheelie.js'
import { stepMotoWheelie } from './motowheelie.js'
import { CAR_ENTRY_TIME, CAR_EXIT_TIME, carEntry, carExit } from './caranim.js'
import { NO_ZOOM, upright } from './zoom.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// the mouse: radians a pixel; how far up and down the walker looks
const LOOK = .0024, PITCH = 1.45
// the camera's moves: from the map down to the eyes, between walking and driving, and back up to the map (s)
const DIVE = 1.4, SWAP = .7, RISE = 1.2
// how far ahead of the camera controls.target is put (for what the frame does round it)
const AHEAD = 8
const NO_WATER = () => -Infinity
// how far round a car that sinks the camera goes (rad)
const SIDE = 1.15
// how far the camera keeps from the water's surface
const SPLIT = .35
// how high the truck's tank is (oil/oiltrucks.js TRUCK.tank)
const TANK_TOP = 4.61 * CAR_SPECS.truck.size
// how near a parked car (its middle) one gets into it, and how far off one still goes along when the board changes
const NEAR_CAR = 4, ALONG = 400
// how big a kind's model is drawn
const sizeOf = kind => carSpec(kind).size ?? CAR_SIZE
// where the smoke comes up out of a battered one: ahead of its middle, and how high
const HOOD = { m5: [1.55, .85], supra: [1.25, .72], avant: [1.4, .82], passat: [1.5, .84], s1000rr: [.45, .55], van: [1.95, 1.05], truck: [1.7, 1.1] }
// whether a vehicle is Näste's non-motorized bicycle (saddle-only view, no crashes/skids)
const isBicycle = c => { const s = carSpec(c); return !!s.leans && !!s.noCrash }
// the lens (vertical, degrees): the map's is narrow, a person's and a driver's wider, crash camera slightly tighter
export const FOV = { walk: 62, drive: 58, cockpit: 72, crash: 52, boat: 66 }

// What blocks the way that is drawn as meshes: each mesh under roots (shown, not instanced) as a box turned with it, if
// it stands at least 1.2 high, with its foot near the ground (ground(x, z)), and isn't a whole site's slab. A root that says
// itself what of it is in the way (userData.solids, in its own frame, as walk.js solidGrid takes them) is taken at its word,
// and so is a mesh under one
const _v = new THREE.Vector3(), SLAB = .35
export function meshFootprints(roots, ground) {
  const out = []
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
  for (const root of roots) {
    if (!root || !shown(root)) continue
    root.updateWorldMatrix(true, true)
    const own = o => {
      const e = o.matrixWorld.elements, a = Math.atan2(e[8], e[10]), k = Math.hypot(e[0], e[1], e[2]), size = v => v && v * k
      for (const s of o.userData.solids) { _v.set(s.x, 0, s.z).applyMatrix4(o.matrixWorld); out.push({ ...s, x: _v.x, z: _v.z, w: size(s.w), d: size(s.d), r: size(s.r), a: a + (s.a ?? 0) }) }
    }
    if (root.userData.solids) { own(root); continue }
    root.traverseVisible(m => {
      if (m.userData.solids) return own(m)
      if (!m.isMesh || m.isInstancedMesh || !m.geometry?.attributes?.position) return
      const g = m.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      const b = g.boundingBox, e = m.matrixWorld.elements
      const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10])
      const w = (b.max.x - b.min.x) * sx, h = (b.max.y - b.min.y) * sy, d = (b.max.z - b.min.z) * sz
      if (!(h >= 1.2) || w < .5 || d < .5 || w > 90 || d > 90) return
      _v.set((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2).applyMatrix4(m.matrixWorld)
      const y = ground(_v.x, _v.z)
      // (a yard's slab, dug down but flush with the ground: walked on, up to the cars parked there)
      if (_v.y > y + 2.2 || _v.y + h < y + SLAB) return
      out.push({ x: _v.x, z: _v.z, w, d, a: Math.atan2(e[8], e[10]) })
    })
  }
  return out
}

// o: { scene, camera, controls, el, keys, reduce, hooks (onWalk(state), onFollow), ground(x, z) (as drawn), drawn (what a car's wheels stand on: walk.js createSurface), winter() and snowFall() (0..1), roadSnow() (roadsnow.js, or null), water(x, z)
// (deep), level(x, z) (the water's surface, -Infinity on land), board() ('main' or 'lovisa': the one on show), between(x, z) (out on the road between them), fade(then) (black, then() and light again), roads() (the streets now), bounds, solids() (boxes and circles: walk.js solidGrid's), trunks() (the trees: trunks.js createTrunks'), night(), letGo() (stop
// following and flights), zoom (the right mouse button's: zoom.js), fov(deg) (sets the camera's lens and frames the view again) }
export function createFirstPerson(o) {
  const { camera, controls, el, keys } = o
  const zoom = o.zoom ?? NO_ZOOM
  let on = false, mode = null // 'walk', 'drive', or 'leave' on the way back up
  // Sample successive beam rows on the current deck, below any overpass.
  let beamY = 0
  function beamHeight(d) {
    return beamY = env.surface.at(car.x + d * Math.cos(car.h), car.z - d * Math.sin(car.h), beamY + 1.5)
  }
  // the cars there are, each with the board it stands on; car: the one driven, or last driven
  const KINDS = Object.keys(CAR_SPECS), none = () => Object.fromEntries(KINDS.map(k => [k, null])), own = none(), board = () => o.board?.() ?? 'main'
  const stuck = createStuck()
  let near = null, recovering = false, put = null
  const out = [], drawn = []
  const models = none(), interiors = none()
  let env = null, envRoads = null, me = null, car = null, carModel = null, chase = null, crashCam = null, debris = null, skids = null, tracks = null, lookAt = new THREE.Vector3()
  // (inside: the driver's own view, which is where one starts; seat: it was so before the crash, and is again after it)
  let reflection = null, interior = null, inside = false, seat = false, timeScale = 1, shake = 0, smokeAcc = 0, snowAcc = 0, wetAcc = 0, lastHitSfx = -1e9, bubbles = 0
  const boxes = Object.fromEntries(KINDS.map(k => [k, { x: 0, y: 0, z: 0, hx: 1, hz: 0, ...SIZES[k], vx: 0, vz: 0, kind: 'car', ref: null, rise: 0, tops: null }]))
  // (and what the truck pulls)
  const trailer = { x: 0, y: 0, z: 0, hx: 1, hz: 0, ...SIZES.trailer, vx: 0, vz: 0, kind: 'car', ref: null, rise: 0, tops: null }
  // (Näste's: assets/vehicles/nasterides.js, once it is there)
  let rides = null, pedal = 0
  const _land = { land: 0, fell: false }
  const crashInput = { f: 0, s: 0, handbrake: false }
  // the camera's move from where it was (a dive, a swap or the rise): from pos and quat over dur s
  const blend = { t: 1, dur: 1, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 36 }
  // embodied walk <-> cockpit entry/exit animation (caranim.js)
  const carMove = {
    dir: null, t: 0, dur: 0, kind: 'm5', fov0: FOV.walk,
    from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    to: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, inside: false },
  }
  const _seatE = new THREE.Euler(0, 0, 0, 'YXZ')
  function cancelCarMove() {
    if (!carMove.dir) return
    carMove.dir = null
    if (interior) interior.group.visible = inside
    if (carModel?.userData?.exterior) carModel.userData.exterior.visible = !inside
  }
  // a car's model where the car is (its body leaning or rocking over its wheels, if it does)
  function stand(m, c) {
    m.position.set(c.x, c.y, c.z); m.rotation.set(-c.roll, c.h, c.pitch)
    m.userData.tilt?.(c)
  }
  // the driver's eyes (at ex, ey, ez in the model) into pos, and the way they look into quat
  function seated(ex, ey, ez, pos, quat) {
    const hull = carModel.userData.hull
    pos.set(ex, ey, ez)
    if (hull) pos.applyQuaternion(hull.quaternion).add(hull.position)
    pos.multiplyScalar(sizeOf(car.kind)).applyQuaternion(carModel.quaternion).add(carModel.position)
    // (the wheel in view, but zoomed in it is the road that is looked at)
    const down = .22
    euler.set(-down * (1 - zoom.in) - chase.tilt, -Math.PI / 2 + chase.orbit, 0)
    quat.copy(carModel.quaternion)
    // (whoever leans with a bicycle or motorcycle keeps their head partially upright in turns, while pitching dramatically in a wheelie)
    if (hull) {
      const sp = carSpec(car)
      if (sp.moto) {
        _seatE.set(-((car.lean || 0) * .45), 0, (car.up || 0) * .72, 'YZX')
        quat.multiply(_q3.setFromEuler(_seatE))
      } else quat.multiply(sp.leans ? _q3.identity().slerp(hull.quaternion, .5) : hull.quaternion)
    }
    quat.multiply(_q2.setFromEuler(euler))
  }
  function cockpitPose(outPose) {
    stand(carModel, car)
    seated(...interior.eye, _p, _q)
    _seatE.setFromQuaternion(_q, 'YXZ')
    outPose.x = _p.x; outPose.y = _p.y; outPose.z = _p.z; outPose.yaw = _seatE.y; outPose.pitch = _seatE.x
    return _seatE.z
  }
  // (the map's lens, put back on the way up)
  let mapFov = camera.fov
  const toMap = { pos: new THREE.Vector3(), target: new THREE.Vector3(), quat: new THREE.Quaternion() }
  const input = { f: 0, s: 0, run: false }
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const body = { x: 0, y: 0, z: 0, h: 0, v: 0, driving: false }
  let drag = null, mouseAt = 0, frames = 0
  // the boat (boatride.js createBoat), how it looks, where it is put if nobody can get to it from land where it lay, whether
  // it has been looked into, when that is asked again, and the wake still to be thrown up
  let boat = null, boatModel = null, mooring = null, moored = false, askLand = 0, wake = 0

  // what blocks the way, and the ground underfoot: built when first person starts (again only if the roads changed)
  const base = { surface: null, water: null, level: null, bounds: null }
  // the vehicles in the way: the board's, and the player's own that nobody drives
  function vehicles(x, z, y, r, out) {
    o.vehicles?.(x, z, y, r, out)
    for (const k of KINDS) {
      const c = own[k]
      if (!c || c.board !== board() || c === car && mode !== 'walk' && on || Math.abs(c.y - y) > 2.6 || Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14) continue
      const b = boxes[k]
      b.x = c.x; b.y = c.y; b.z = c.z; b.hx = Math.cos(c.h); b.hz = -Math.sin(c.h); b.rise = Math.tan(c.pitch)
      out.push(b)
      const t = c.haul
      if (t) { trailer.x = t.x; trailer.y = t.y; trailer.z = t.z; trailer.hx = Math.cos(t.h); trailer.hz = -Math.sin(t.h); trailer.rise = Math.tan(t.pitch); out.push(trailer) }
    }
  }
  function envNow() {
    const roads = o.roads()
    if (!env || envRoads !== roads || env.roadsN !== roads.length) {
      const islands = o.islands?.() ?? []
      env = {
        walls: null, solids: null, carSolids: null, islands,
        surface: createSurface({ ground: o.ground, roads, segments: o.segments(), shapes: o.shapes?.(), drawn: o.drawn, islands }),
        water: o.water,
        level: o.level ?? NO_WATER,
        bounds: o.bounds,
        vehicles, standing: null,
        onVehicleHit: o.onVehicleHit ?? null,
        roadsN: roads.length,
      }
      envRoads = roads
      base.surface = env.surface; base.water = env.water; base.level = env.level; base.bounds = env.bounds
    } else {
      env.surface = base.surface; env.water = base.water; env.level = base.level; env.bounds = base.bounds
      env.onVehicleHit = o.onVehicleHit ?? null
    }
    // (the cars that only stand there, drawn with their streets and yards)
    env.standing = parkedCars(o.scene, parkedBox).near
    env.walls = solidGrid([...o.solids(), ...islandSolids(env.islands)])
    env.solids = withTrunks(env.walls, o.trunks?.())
    // (the car is kept off the roundabouts' islands whole)
    env.carSolids = withTrunks(env.solids, solidGrid(env.islands))
    // (the E18's corridor joined to the board: tripdrive.js)
    return env = o.join?.(env) ?? env
  }
  const tell = () => o.hooks.onWalk?.(on && mode !== 'leave' ? { mode, cockpit: inside, locked: locked(), damage: car?.damage.total ?? 0, carKind: car?.kind ?? null, near } : null)
  // (the mouse captured for as long as first person is on: mouselock.js, shared with the first-person places)
  const locked = () => !!o.lock?.locked

  function startBlend(dur) {
    blend.t = 0; blend.dur = o.reduce ? 0 : dur
    blend.pos.copy(camera.position); blend.quat.copy(camera.quaternion); blend.fov = camera.fov
  }
  // the lens at k of the way from where the blend began to fov
  const lens = (fov, k) => { const f = blend.fov + (fov - blend.fov) * k; if (Math.abs(f - camera.fov) > 1e-3) o.fov(f) }

  // the camera the player last chose in a car, kept from ride to ride (o.carView: and shared with every other car's, src/prefs.js)
  const view = o.carView ?? { outside: false }

  // ---------- in and out ----------
  // into first person at (x, z) (or the nearest free place), facing the way the camera did (or yawOverride)
  function enter(x, z, yawOverride = null, instant = false) {
    if (on) return false
    const E = envNow(), at = freeSpot(E, x, z, WALKER.r)
    if (!at) return false
    begin(at, yawOverride, instant)
    return true
  }
  function begin(at, yawOverride, instant) {
    const E = env
    o.letGo()
    mapFov = camera.fov
    camera.getWorldDirection(_v)
    const yaw = yawOverride != null ? yawOverride : Math.atan2(-_v.x, -_v.z)
    me = createWalker(at.x, at.z, E.surface.at(at.x, at.z), yaw, -.08)
    on = true; mode = 'walk'
    showCars(E)
    moorBoat()
    near = nearBy()
    o.lock?.want(true)
    tracks?.show(true)
    controls.enabled = false
    startBlend(instant ? 0 : DIVE)
    zoom.reset()
    tell()
  }
  // back to the map (instant: no rise, when something else takes the camera)
  // (keepMouse: still captured, for a first-person place taking over: index.js)
  function leave(instant = false, keepMouse = false) {
    if (!on) return
    if (mode === 'leave' && !instant) return
    cancelCarMove()
    // (a wreck is not left lying; a car in the water is)
    const under = mode === 'drive' && !!car.sunk
    if (under) recovering = false; else if (mode === 'crash' || recovering) putOnRoad()
    const at = mode === 'drive' ? car : me
    // (out between the boards there is no map to rise to: straight to the view o gives, and the car stays behind)
    const away = mode !== 'leave' && o.awayView?.(at.x, at.z)
    // (a car driven out there waits at that end of the road)
    if (away && mode === 'drive' && !under) { car.x = away.target.x; car.z = away.target.z; putOnRoad() }
    const yaw = mode === 'drive' ? walkerYaw(car.h) : me.yaw
    const v = mapViewFrom(at.x, at.y, at.z, yaw, 45, .95)
    toMap.target.set(v.tx, v.ty, v.tz); toMap.pos.set(v.x, v.y, v.z)
    if (mode === 'drive') { me.x = car.x; me.z = car.z; me.y = car.y }
    if (inside) toggleView()
    mode = 'leave'
    if (boat) showDriver()
    timeScale = 1
    crashCam = null
    shake = 0
    if (!keepMouse) o.lock?.want(false)
    keys.clear()
    zoom.drop()
    tell()
    if (away) {
      toMap.target.copy(away.target); toMap.pos.copy(away.pos)
      finish()
      return
    }
    if (instant || o.reduce) { finish(); return }
    // (the map's view as the camera will look from there; the rise starts from the camera as last drawn)
    aim.position.copy(toMap.pos); aim.lookAt(toMap.target)
    toMap.quat.copy(aim.quaternion)
    startBlend(RISE)
  }
  const aim = new THREE.PerspectiveCamera()
  function finish() {
    on = false; mode = null
    timeScale = 1; crashCam = null; shake = 0
    lens(mapFov, 1)
    for (const k of KINDS) if (own[k]?.sunk && own[k].board === board()) sinkAll(own[k], env)
    if (car && carModel) { carModel.userData.sits?.(false); if (!car.sunk) parkCar(); poseCar(carModel, 0, 0, false, null, 0, 0); headlights(carModel, 0, 0, 0, beamHeight) }
    // (one left standing between the boards has gone home)
    for (const k of KINDS) if (own[k] && own[k].board === board() && o.between?.(own[k].x, own[k].z)) { if (own[k] === car) car = null; own[k] = null }
    showCars()
    if (reflection) reflection.visible = false
    debris?.clear()
    skids?.clear()
    tracks?.lift()
    tracks?.show(false)
    controls.target.copy(toMap.target)
    camera.position.copy(toMap.pos)
    camera.up.set(0, 1, 0)
    controls.enabled = true
    controls.update()
    tell()
  }

  // ---------- from board to board ----------
  // The world has changed under first person (o's scene and all the rest are the other board's now, its coordinates
  // (dx, dz) off): everything of it moved along, the camera too, so nothing is seen to happen. What lies on the ground
  // behind (skid marks, tracks in the snow, debris) is left in the scene it was made in, for the way back
  const left = new Map()
  let inScene = o.scene
  function shift(dx, dz) {
    // (board() is the new one already. A car goes along if one is near it, and else stays on the board it stands on)
    const at = mode === 'drive' || mode === 'crash' ? car : me, along = []
    if (dx || dz) for (const k of KINDS) { const c = own[k]; if (c && c.board !== board() && (c === at || at && Math.hypot(c.x - at.x, c.z - at.z) < ALONG)) { c.board = board(); along.push(c) } }
    for (const b of [me, ...along, chase, crashCam]) if (b) { b.x += dx; b.z += dz; if (b.tx != null) { b.tx += dx; b.tz += dz } if (b.sunk?.shore) { b.sunk.shore.x += dx; b.sunk.shore.z += dz } }
    for (const v of [blend.pos, toMap.pos, toMap.target, lookAt, eyes.pos, camera.position, controls.target]) { v.x += dx; v.z += dz }
    if (carMove.dir) { for (const p of [carMove.from, carMove.to, carMove.now]) { p.x += dx; p.z += dz } }
    debris?.clear(); skids?.clear(); tracks?.lift(); tracks?.show(false)
    left.set(inScene, { debris, skids, tracks })
    inScene = o.scene;
    ({ debris, skids, tracks } = left.get(inScene) ?? { debris: null, skids: null, tracks: null })
    tracks?.clear(); tracks?.show(on)
    for (const m of [...Object.values(models), reflection]) if (m) inScene.add(m)
    showCars()
    renew()
  }
  // to the other board by train (off one's feet): the cars stay behind
  function travelled() {
    if (reflection) reflection.visible = false
    shift(0, 0)
  }
  // what is round gathered again (the corridor has come, or the board is another)
  function renew() { env = null; if (on) envNow() }

  // ---------- the car ----------
  function model(kind) {
    if (!models[kind]) {
      const m = rides?.RIDES[kind]?.(own[kind]?.paint) ?? ({ passat: passatCar, supra: supraCar, avant: avantCar, s1000rr: s1000rrBike }[kind] ?? playerCar)()
      m.scale.setScalar(sizeOf(kind))
      m.userData.kind = 'mycar'
      m.visible = false
      o.scene.add(m)
      models[kind] = m
      // (how high it is, for whoever gets up on it)
      const b = boxes[kind], k = sizeOf(kind), haul = m.userData.haul
      if (haul) haul.visible = false
      b.tops = modelTops(m, b.half / k, b.hw / k, k)
      // (a trailer's box has its middle where the trailer has its own)
      if (haul) { haul.visible = true; trailer.tops = { y: [TANK_TOP, TANK_TOP], back: -trailer.half, front: trailer.half } }
    }
    return models[kind]
  }
  // What Näste's own look like, loaded if one of kinds is theirs. Null when there is nothing to wait for
  const prepare = kinds => rides || !kinds.some(k => carSpec(k).rocks || isBicycle(k)) ? null : import('../assets/vehicles/nasterides.js').then(m => { rides = m })
  // the one driven from now on
  function use(c) {
    car = c; carModel = model(c.kind); interior = interiors[c.kind]
  }
  // where the cars stand: at, by kind: { x, z, h, board, sunk (on the bottom) }, or null for one that isn't out
  // (a truck's paint: its colour, tanker.js tankerPaint)
  function setCars(at) {
    for (const k of KINDS) {
      const p = at[k]
      if (mode === 'drive' && car === own[k]) continue
      own[k] = p ? createCar(p.x, p.z, 0, p.h, k, p.th) : null
      if (own[k]) { if (p.paint !== undefined) repaint(k, own[k].paint = p.paint); own[k].board = p.board ?? board(); if (p.sunk) sunken(own[k], o.ground); if (models[k]) resetCarDamage(models[k]) }
      if (car?.kind === k) { car = own[k]; if (car) use(car) }
    }
    showCars()
  }
  // (the cab one sits in is made again in the new colour, as it is next sat in)
  function repaint(k, paint) {
    const u = models[k]?.userData
    if (!u?.repaint || u.paint === paint) return
    u.repaint(paint)
    interiors[k]?.group.removeFromParent(); interiors[k] = null
  }
  const cars = () => Object.fromEntries(KINDS.map(k => [k, own[k] && { x: own[k].x, z: own[k].z, h: own[k].h, ...own[k].haul && { th: own[k].th }, ...own[k].paint !== undefined && { paint: own[k].paint }, board: own[k].board, ...own[k].sunk && { sunk: true } }]))
  // those on this board drawn where they stand (E: the ground with its roads, once there is one)
  function showCars(E = null) {
    for (const k of KINDS) {
      const c = own[k], here = !!c && c.board === board()
      if (here && !c.sunk && !(c === car && (mode === 'drive' || mode === 'crash'))) {
        const on = E ?? env
        if (on) { offIsland(c, on.islands, carSpec(c)); standCar(c, on) } else c.y = o.ground(c.x, c.z)
      }
      if (!here && !models[k]) continue
      const m = model(k)
      m.visible = here
      if (here) { stand(m, c); rideWheels(m, c.ride); lamps(m, c) }
    }
  }
  // (the lamps' own faces of one that has them on a switch)
  const lamps = (m, c) => { if (m.userData.lit) m.userData.lit.visible = c.box.lights }
  // the car one can get into from here, or null
  function nearCar() {
    let best = null, d = NEAR_CAR
    if (me) for (const k of KINDS) {
      const c = own[k], e = c && !c.sunk && c.board === board() && Math.abs(c.y - me.y) < 3 ? Math.hypot(c.x - me.x, c.z - me.z) : Infinity
      if (e < d) { d = e; best = c }
    }
    return best
  }
  // what one can get into from here: a car's kind, 'bat' or null
  const nearBy = () => nearCar()?.kind ?? (boat && me && board() === 'main' && Math.abs(me.y - boat.y) < 3 && byBoat(boat, me.x, me.z) ? 'bat' : null)
  // ---------- the boat ----------
  // at: { x, z, h } or null: there is none; spare: where it is put instead if nobody could get to it from land (or it can't float there)
  function setBoat(at, spare = null) {
    boat = at ? createBoat(at.x, at.z, at.h) : null; mooring = spare; moored = false
    if (boat) { boatModel ??= playerBoat(); if (!boatModel.parent) o.scene.add(boatModel); poseBoat() }
    if (boatModel) boatModel.visible = !!boat
  }
  function moorBoat() {
    if (!boat || moored || board() !== 'main') return
    moored = true
    if (mooring && (!afloat(boat.x, boat.z, boat.h, env) || !landing(boat, env))) { Object.assign(boat, createBoat(mooring.x, mooring.z, mooring.h)); poseBoat() }
  }
  // (the player in it is seen only from outside)
  const showDriver = () => { boatModel.userData.driver.visible = on && mode === 'boat' && view.outside }
  function poseBoat() { boatModel.position.set(boat.x, boat.y, boat.z); boatModel.rotation.set(boat.roll, boat.h, boat.pitch) }
  // in at the motor, from the land by it or straight from the map (or where a level has come out)
  function takeBoat(instant = false) {
    if (!boat || board() !== 'main' || on && mode !== 'walk') return false
    if (!on) { envNow(); moored = true; begin(boat, walkerYaw(boat.h), instant) }
    cancelCarMove(); keys.still?.()
    boat.v = boat.side = 0
    mode = 'boat'; near = null; askLand = 0; chase = createChase()
    startBlend(instant ? 0 : SWAP)
    sitInBoat(); showDriver(); tell()
    return true
  }
  function leaveBoat() {
    const at = landing(boat, envNow())
    if (!at) return
    boat.v = boat.side = boat.gas = boat.steer = 0
    const yaw = me.yaw
    standAt(at.x, at.z, env.surface.at(at.x, at.z)); me.yaw = yaw; me.pitch = -.05
    mode = 'walk'; near = nearBy()
    showDriver(); startBlend(SWAP); tell()
  }
  const sitInBoat = () => { me.x = boat.x; me.y = boat.y; me.z = boat.z; me.yaw = walkerYaw(boat.h) }
  function boatFrame(dt) {
    boatStep(boat, input, dt, env); poseBoat(); sitInBoat()
    if (boat.bumped > 2.5) o.hooks.onImpact?.({ speed: boat.bumped * KMH, severity: Math.min(.6, boat.bumped / 20), fatal: false })
    // (whether one can step ashore: asked now and then, as it is looked for all round)
    if ((askLand -= dt) <= 0) { askLand = .35; const by = Math.abs(boat.v) < 4 && landing(boat, env) ? 'land' : null; if (by !== near) { near = by; tell() } }
    const c = Math.cos(boat.h), s = Math.sin(boat.h)
    if (!o.reduce && o.emit) {
      for (wake += dt * Math.max(0, Math.abs(boat.v) - 1.5) * 2.4; wake >= 1; wake--) {
        const side = Math.random() < .5 ? -1 : 1, aft = -2.3 - Math.random() * .5, out = side * (.25 + Math.random() * .5)
        o.emit.puff(boat.x + c * aft + s * out, boat.y + .02, boat.z - s * aft + c * out, { color: 0xe6f1f5, size: .3, grow: 1.1, life: 1.5, rise: .12, drift: .5, spread: .3, alpha: .5 })
      }
    }
    if (view.outside) {
      if (performance.now() - mouseAt > 1500 && Math.abs(boat.v) > 2) { const k = 1 - Math.exp(-1.5 * dt); chase.orbit -= Math.atan2(Math.sin(chase.orbit), Math.cos(chase.orbit)) * k; chase.tilt -= chase.tilt * k }
      chaseStep(chase, boat, dt, env, BOAT_CHASE)
      camera.position.set(chase.x, Math.max(chase.y, boat.y + BOAT_CHASE.clear), chase.z); camera.up.set(0, 1, 0); camera.lookAt(_p.set(chase.tx, chase.ty, chase.tz))
    } else {
      // (the head rocks less than the boat)
      camera.position.set(...BOAT_EYE).multiplyScalar(BOAT.size).applyQuaternion(boatModel.quaternion).add(boatModel.position)
      euler.set(-.06 * (1 - zoom.in) - chase.tilt, walkerYaw(boat.h) + chase.orbit, -boat.roll * .35)
      camera.quaternion.setFromEuler(euler)
    }
  }

  // Keep the engine warm and idling, without a stored shift, launch or pop.
  function parkCar() {
    const { heat, charge, dsc, honks } = car.box, bike = isBicycle(car)
    // (a bicycle's lamp is left as it is)
    car.box = Object.assign(createBox(car.box.rnd, car.kind), { heat, charge, dsc, honks, lights: bike && car.box.lights })
    if (carSpec(car).leans) { steady(car); car.wheelieT = 0 }
    car.v = car.accel = car.gSmooth = car.latG = car.wheelKmh = car.slip = car.beta = car.turning = car.castor = car.workF = car.workR = car.skid = car.spin = car.lock = car.steer = car.throttle = 0
    car.abs = car.launched = false
    car.chirp = car.split = 0
    skids?.breakTrails()
    tracks?.lift()
  }
  // the walker put down on their feet at (x, z): nothing of a jump or a ride they were in the middle of goes with them
  function standAt(x, z, y) { Object.assign(me, { x, z, y, eyeY: y + WALKER.eye, aboard: null, gx: 0, gz: 0, legs: createLegs(), lift: 0 }) }
  // in (a car near the walker, or the one given) or out (by the driver's door)
  // (E: what is in the way, if it was worked out just now)
  function toggleCar(into = nearCar(), instant = false, E = null) {
    if (!on || mode === 'leave' || mode === 'crash' || recovering) return
    if (mode === 'drive' && car.sunk) { swimOut(); return }
    cancelCarMove()
    E ??= envNow()
    if (mode === 'walk') {
      if (!into) return
      carMove.from.x = me.x; carMove.from.y = me.eyeY; carMove.from.z = me.z; carMove.from.yaw = me.yaw; carMove.from.pitch = me.pitch
      keys.still?.()
      use(into)
      if (carSpec(car).rocks) { car.box.lights = true; car.swayV -= car.haul ? .03 : .22 }
      chase = createChase()
      stuck.reset(car)
      mode = 'drive'
      seat = false
      carModel.visible = true
      if (view.outside && !isBicycle(car)) {
        carModel.userData.sits?.(true)
        if (instant || o.reduce) blend.t = 1; else startBlend(SWAP)
        tell()
      } else {
        const fov0 = camera.fov
        toggleView()
        if (!instant && !o.reduce) {
          carMove.dir = 'in'; carMove.t = 0; carMove.dur = CAR_ENTRY_TIME; carMove.kind = car.kind; carMove.fov0 = fov0
          carMove.now.inside = false
          interior.group.visible = false
          carModel.userData.exterior.visible = true
        }
      }
      return
    } else {
      const at = exitSpot(car, E)
      if (!at) return
      const wasInside = inside
      if (wasInside && !instant && !o.reduce) {
        cockpitPose(carMove.from)
        carMove.fov0 = camera.fov
      }
      parkCar()
      if (inside) toggleView()
      carModel.userData.sits?.(false)
      standAt(at.x, at.z, E.surface.at(at.x, at.z, car.y + 1))
      me.yaw = walkerYaw(car.h); me.pitch = -.05
      mode = 'walk'
      near = nearBy()
      if (wasInside && !instant && !o.reduce) {
        carMove.dir = 'out'; carMove.t = 0; carMove.dur = CAR_EXIT_TIME; carMove.kind = car.kind
        carMove.now.inside = true
        interior.group.visible = true
        carModel.userData.exterior.visible = false
        blend.t = 1
        tell()
        return
      }
      if (wasInside) { blend.t = 1; tell(); return }
    }
    startBlend(instant ? 0 : SWAP)
    tell()
  }
  // out of the car under the water: black for a moment, and the player is up on the shore
  function swimOut() {
    cancelCarMove()
    recovering = true
    const then = () => {
      if (!recovering || !on || mode !== 'drive') return
      recovering = false
      const E = envNow(), at = shoreSpot(car, E)
      if (!at) return
      if (inside) toggleView()
      standAt(at.x, at.z, E.surface.at(at.x, at.z))
      // (looking out over the water it went down in)
      me.yaw = Math.atan2(at.x - car.x, at.z - car.z); me.pitch = -.12
      mode = 'walk'
      near = nearBy()
      blend.t = 1
      keys.clear()
      tell()
    }
    if (o.fade) o.fade(then); else then()
  }
  // the car in deep water: it stalls there, having come from (x, z)
  function goUnder(x, z) {
    cancelCarMove()
    const kmh = Math.abs(car.v) * KMH, y = env.level(car.x, car.z)
    sink(car, x, z)
    skids?.breakTrails(); tracks?.lift()
    bubbles = 0
    o.hooks.onSplash?.(Math.min(1, kmh / 90))
    if (o.reduce || !o.emit) return
    const k = Math.min(1, .25 + kmh / 90), fx = Math.cos(car.h) * 1.4, fz = -Math.sin(car.h) * 1.4
    o.emit.burst(car.x + fx, y + .1, car.z + fz, Math.round(26 + 50 * k), { color: 0xe6f1f5, size: .22 + .16 * k, grow: .7, life: .6 + .5 * k, rise: 2 + 4 * k, speed: 2 + 4 * k, spread: 1.8, alpha: .7 })
  }
  // the air coming up over a car that sinks
  function bubble(dt) {
    if (o.reduce || !o.emit || !car?.sunk || car.sunk.t > 9) return
    bubbles += dt * 14
    for (; bubbles >= 1; bubbles--) o.emit.puff(car.x, env.level(car.x, car.z) + .04, car.z, { color: 0xe6f1f5, size: .12, grow: .4, life: .7, rise: .25, drift: .5, spread: 1.7, alpha: .5 })
  }
  // from the map straight to the wheel of that car, where it stands (on the shore by it if it sank). Whether it could be done
  function drive(kind, instant = false) {
    const c = own[kind]
    if (c?.sunk && c.board === board()) { const at = shoreSpot(c, envNow()); return !!at && enter(at.x, at.z, null, instant) }
    if (!c || c.board !== board() || !enter(c.x, c.z, walkerYaw(c.h), instant)) return false
    toggleCar(c, instant, env)
    return true
  }
  // Where the player is, as JSON, or null over the map; and back there (index.js putBack), the cars set out already (setCars).
  // A car is whole again and stands still, a wreck stands on the road
  const keep = () => {
    if (!on || mode === 'leave') return null
    if (mode === 'boat') return { mode, x: boat.x, y: boat.y, z: boat.z }
    const b = mode === 'walk' ? me : car
    return { mode, x: b.x, y: b.y, z: b.z, yaw: mode === 'walk' ? me.yaw : 0, pitch: mode === 'walk' ? me.pitch : 0, kind: mode === 'walk' ? null : car.kind, cockpit: inside || mode === 'crash' && seat }
  }
  function putBack(k) {
    if (k.mode === 'boat') return takeBoat(true)
    if (k.mode === 'walk') {
      if (!enter(k.x, k.z, k.yaw, true)) return false
      // (under a bridge, or on it)
      if (Math.hypot(me.x - k.x, me.z - k.z) < .01) standAt(me.x, me.z, env.surface.at(k.x, k.z, k.y + 1))
      me.pitch = k.pitch
      return true
    }
    if (!drive(k.kind, true)) return false
    if (mode !== 'drive') return true // (it lies in the water: they stand on the shore)
    if (k.mode === 'crash') putOnRoad(); else standCar(car, env, k.y + 1)
    if (inside !== k.cockpit) toggleView()
    return true
  }
  // the wreck, or the car that got stuck, whole again on the nearest road
  function putOnRoad(min = 0) {
    cancelCarMove()
    const E = envNow(), h = car.wreckH ?? car.h
    // (the length of the car as it will stand there: along the road)
    const E2 = { ...E, solids: E.carSolids, standing: null }, free = (x, z, a) => [-1.5, 0, 1.5].every(k => freeSpot(E2, x + Math.cos(a) * k, z - Math.sin(a) * k, 1.1, 0))
    // (with no road to be had: where it is, or beside it)
    const at = roadSpot(o.roads(), car.x, car.z, h, free, min) ?? { ...(freeSpot(E2, car.x, car.z, 2.4, 30) ?? { x: car.x, z: car.z }), h }
    const next = createCar(at.x, at.z, at.y ?? E.surface.at(at.x, at.z), at.h, car.kind)
    next.board = car.board
    own[car.kind] = next
    use(next)
    resetCarDamage(carModel)
    carModel.position.set(next.x, next.y, next.z); carModel.rotation.set(0, next.h, 0)
    crashCam = null; timeScale = 1; shake = 0; recovering = false
    if (on && mode !== 'leave') mode = 'drive'
  }
  // the same as the player sees it: black for a moment, and there it stands
  function recover(min = 0) {
    if (recovering) return
    recovering = true
    const then = () => {
      if (!recovering || !on || mode === 'leave') return
      const back = inside || seat
      if (inside) toggleView()
      seat = false
      putOnRoad(min); put = { x: car.x, z: car.z }
      chase = createChase()
      stuck.reset(car)
      blend.t = 1
      skids?.breakTrails(); debris?.clear(); keys.clear()
      if (back) toggleView(); else tell()
    }
    if (o.fade) o.fade(then); else then()
  }

  // Cut directly between views so the camera never travels through the
  // opaque rear glass. Lights stay on the car while the shell is hidden.
  function toggleView() {
    if (mode !== 'drive') return
    cancelCarMove()
    const kind = car.kind
    if (!interiors[kind]) {
      interiors[kind] = rides?.RIDES[kind] ? rides.rideCockpit(carModel) : createCockpit(kind);
      (carModel.userData.hull ?? carModel).add(interiors[kind].group)
    }
    interior = interiors[kind]
    inside = !inside
    interior.group.visible = inside
    carModel.userData.exterior.visible = !inside
    carModel.userData.sits?.(!inside && on && mode === 'drive')
    chase.orbit = car.sunk && !inside ? SIDE : 0; chase.tilt = 0
    chase.fresh = true
    blend.t = 1
    tell()
  }

  // the player's own choice, kept for the next ride
  function chooseView() {
    if (mode === 'boat') { view.outside = !view.outside; chase.orbit = chase.tilt = 0; chase.fresh = true; blend.t = 1; showDriver(); return }
    if (mode !== 'drive' || isBicycle(car)) return
    toggleView()
    view.outside = !inside
  }

  // ---------- the mouse ----------
  function look(dx, dy) {
    if (!on || mode === 'leave' || mode === 'crash') return
    dx *= LOOK * zoom.turn; dy *= LOOK * zoom.turn
    if (mode === 'walk') {
      me.yaw -= dx
      me.pitch = clamp(me.pitch - dy, -PITCH, PITCH)
    } else {
      chase.orbit -= dx
      if (inside) chase.orbit = clamp(chase.orbit, -1.32, 1.32)
      const seated = mode === 'boat' && !view.outside
      if (seated) chase.orbit = clamp(chase.orbit, -2.5, 2.5)
      chase.tilt = clamp(chase.tilt + dy, seated ? -1 : CHASE.tilt[0], seated ? 1.1 : CHASE.tilt[1])
      mouseAt = performance.now()
    }
  }
  // (a drag looks round where the mouse is not captured: a touch screen, or before the first click; mouselock.js takes
  // the click that captures it)
  el.addEventListener('pointerdown', e => {
    if (!on || mode === 'leave') return
    if (mode === 'crash') { if (e.button !== 2 && crashCam && crashCam.t >= CRASH.skipAfter) recover(); return }
    drag = { x: e.clientX, y: e.clientY }
  })
  addEventListener('pointermove', e => {
    if (!on) return
    if (locked()) look(e.movementX, e.movementY)
    else if (drag && e.buttons) { look(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY }
  })
  addEventListener('pointerup', () => { drag = null })
  addEventListener('pointercancel', () => { drag = null })
  // (the HUD's look follows the lock: taken, or freed by Esc)
  document.addEventListener('pointerlockchange', () => { if (on) tell() })

  // ---------- collision effects ----------
  function emitImpact(imp, heavy = false) {
    if (!o.emit || !imp) return
    const sev = imp.severity
    const sparks = heavy ? 52 : Math.round(8 + sev * 18)
    o.emit.burst(imp.x, imp.y, imp.z, sparks, {
      color: 0xffc84f, size: .75 + sev * .75, grow: -.25, life: .5 + sev * .55,
      rise: 3.5 + sev * 5.5, speed: 7 + sev * 13, spread: 1.1, bright: true, alpha: 1,
    })
    const dust = heavy ? 28 : Math.round(3 + sev * 10)
    o.emit.burst(imp.x, imp.y + .2, imp.z, dust, {
      color: heavy ? 0x1d1f23 : 0x4c5056, size: 1.4 + sev * 1.4, grow: 4.5 + sev * 3.8,
      life: 1.2 + sev * 1.5, rise: 2.2 + sev * 3.2, speed: 4 + sev * 7.5, spread: 1.4, alpha: .75,
    })
    if (heavy) {
      // Shattered windscreen & headlight glass glint cloud
      o.emit.burst(imp.x, imp.y + .45, imp.z, 22, {
        color: 0xdbe9f4, size: .6, grow: -.1, life: .95,
        rise: 5, speed: 11, spread: 1.3, bright: true, alpha: .9,
      })
      // Brief intense fiery engine-bay impact flash & flying hot embers
      o.emit.burst(imp.x, imp.y + .3, imp.z, 16, {
        color: 0xff5a1f, size: 1.25 + sev * .7, grow: 1.6, life: .38 + sev * .28,
        rise: 3.2, speed: 6 + sev * 6, spread: .9, bright: true, alpha: .92,
      })
    }
    if (!o.reduce && (heavy || imp.speed >= CRASH.minKmh + 6)) {
      if (!debris) debris = createDebris(o.scene)
      debris.burst(imp.x, imp.y, imp.z, imp.nx, imp.nz, heavy ? 44 : Math.round(6 + sev * 14), heavy ? 15 : 6 + sev * 6, car?.kind)
    }
  }
  function handleImpact(imp) {
    if (!imp || imp.speed < 6) return
    const now = performance.now()
    if (!o.reduce) shake = Math.max(shake, Math.min(1, imp.severity * (imp.fatal ? 1.2 : .85)))
    if (imp.speed >= CRASH.minKmh && carModel) damageCar(carModel, imp, car.damage)
    emitImpact(imp, imp.fatal)
    if (imp.fatal || now - lastHitSfx > 160) {
      lastHitSfx = now
      o.hooks.onImpact?.(imp)
    }
    if (imp.fatal && mode === 'drive') {
      cancelCarMove()
      seat = inside
      if (inside) toggleView()
      crashCam = createCrashCam(car, imp, o.reduce)
      mode = 'crash'
      car.wreckH = car.h
      timeScale = crashCam.timeScale
      blend.t = 1
      keys.clear()
      tell()
    }
  }
  function emitSmoke(dt) {
    if (!o.emit || !car || !carModel?.visible || isBicycle(car)) return
    const dmg = car.damage.total
    if (dmg <= .35 && !car.crashed) return
    const rate = car.crashed ? 26 : (dmg - .35) * 14
    smokeAcc += dt * rate
    while (smokeAcc >= 1) {
      smokeAcc--
      const fx = Math.cos(car.h), fz = -Math.sin(car.h)
      const [hood, high] = HOOD[car.kind]
      const hx = car.x + fx * hood, hy = car.y + high, hz = car.z + fz * hood
      const dark = car.crashed || dmg > .7
      o.emit.puff(hx, hy, hz, {
        color: dark ? 0x1e2024 : 0xb8bec6,
        size: dark ? 1.7 : .9,
        grow: dark ? 5.6 : 2.8,
        life: dark ? 2.6 : 1.4,
        rise: dark ? 3.2 : 2.0,
        drift: 1.4, spread: .65, alpha: dark ? .72 : .42,
      })
      // Flickering engine-bay fire embers pouring from a totalled wreck
      if (car.crashed && Math.random() < .35) {
        o.emit.puff(hx, hy - .1, hz, {
          color: Math.random() < .5 ? 0xff6218 : 0xffb830,
          size: .85, grow: .7, life: .36, rise: 3.4, drift: .8, spread: .45, bright: true, alpha: .9,
        })
      }
    }
  }
  function emitWheelSpray(dt) {
    if (!o.emit || !car || !carModel?.visible || car.crashed || inside || isBicycle(car)) return
    const kmh = Math.abs(car.v) * KMH
    const spin = car.spin || 0
    const slide = Math.min(1, Math.max(0, (Math.abs(car.slip || 0) - .1) / .45)) * Math.min(1, kmh / 18)
    const intensity = Math.max(spin, slide)
    const snow = (car.winter || 0) > .25
    const loose = !snow && car.surface !== 'asphalt'
    const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
    const { awd, moto, wheels: [axleF, axleB, track] } = carSpec(car)
    if (intensity > .1) {
      snowAcc += dt * (snow ? 18 + intensity * 46 : 16 + intensity * 42)
      const jet = snow ? 4.5 + intensity * 8.5 : loose ? 4 + intensity * 7 : 1.4 + intensity * 3.2
      const slipDir = Math.sign(car.slip || 0)
      while (snowAcc >= 1) {
        snowAcc--
        // RWD Supra & S1000RR spin their rear tyre; lateral slides also kick plumes off the rear (and slightly outer front).
        const rear = moto || (slide > spin ? Math.random() < .86 : (!awd ? true : Math.random() < (snow ? .75 : .88)))
        const ax = rear ? axleB - (moto ? .22 : .4) : axleF - .2
        const side = moto ? 0 : (Math.random() < .5 ? -1 : 1) * (track + .11)
        const wx = car.x + fx * ax + rx * side
        const wz = car.z + fz * ax + rz * side
        const wy = car.y + .14
        const latPush = slide > .15 ? -slipDir * (1.5 + slide * 3.2) : side * (snow ? 1.1 : loose ? .9 : .6)
        if (snow) {
          o.emit.puff(wx, wy, wz, {
            color: 0xeaf2fa, size: .5 + intensity * .5, grow: 1.8 + intensity * 1.3,
            life: .45 + intensity * .4, rise: 1.2 + intensity * 1.8, drift: 1.4, spread: .22,
            alpha: .55 + intensity * .25, vx: -fx * jet + rx * latPush, vz: -fz * jet + rz * latPush,
          })
        } else if (loose) {
          o.emit.puff(wx, wy, wz, {
            color: 0xa29074, size: .55 + intensity * .55, grow: 2.2 + intensity * 1.6,
            life: .6 + intensity * .5, rise: 1.1 + intensity * 1.6, drift: 1.3, spread: .26,
            alpha: .5 + intensity * .25, vx: -fx * jet + rx * latPush, vz: -fz * jet + rz * latPush,
          })
        } else {
          // Thick white burnout / drift tyre smoke on asphalt
          o.emit.puff(wx, wy, wz, {
            color: 0xe2e6ec, size: .7 + intensity * .85, grow: 3.2 + intensity * 2.8,
            life: 1.1 + intensity * 1.1, rise: 1.0 + intensity * 1.6, drift: 1.5, spread: .3,
            alpha: .42 + intensity * .32, vx: -fx * jet + rx * latPush, vz: -fz * jet + rz * latPush,
          })
        }
      }
    }
    // High-speed wet-road rooster-tail water spray behind all four tyres in rain
    const wet = !snow && !loose && (car.wet || 0) > .15 && kmh > 35
      ? car.wet * Math.min(1, (kmh - 35) / 140) : 0
    if (wet > .05) {
      wetAcc += dt * (10 + wet * 32)
      const jet = 2.8 + wet * 7.2
      while (wetAcc >= 1) {
        wetAcc--
        const rear = moto || Math.random() < .68
        const ax = rear ? axleB - (moto ? .22 : .4) : axleF
        const side = moto ? 0 : (Math.random() < .5 ? -1 : 1) * (track + .11)
        const wx = car.x + fx * ax + rx * side
        const wz = car.z + fz * ax + rz * side
        o.emit.puff(wx, car.y + .18, wz, {
          color: 0xcbd9e6, size: .45 + wet * .55, grow: 1.8 + wet * 1.6,
          life: .38 + wet * .32, rise: 1.1 + wet * 1.8, drift: 1.6, spread: .24,
          alpha: .18 + wet * .22, vx: -fx * jet + rx * side * .9, vz: -fz * jet + rz * side * .9,
        })
      }
    }
  }

  // In the saddle Shift lifts the front wheel and Space brakes (oilwheelie.js), as at the refinery
  const fallSide = () => {
    const free = s => !env.solids.hit(car.x + Math.sin(car.h) * s, car.z + Math.cos(car.h) * s, .4), left = free(-.9), right = free(.9)
    return left === right ? car.lean < 0 ? -1 : 1 : left ? 1 : -1
  }
  function saddle(dt) {
    if (input.handbrake) input.f = car.v > .15 ? -1 : 0
    if (falling(car)) input.f = input.s = 0
    pedal = input.f
    stepWheelie(car, input.clutch, input.f < 0, dt, fallSide, _land)
    input.handbrake = input.clutch = false
    if (_land.fell) { car.v *= .3; o.hooks.onImpact?.({ speed: 14, severity: .12, fatal: false }) }
  }

  // ---------- every frame ----------
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _p = new THREE.Vector3(), _rollAxis = new THREE.Vector3(0, 0, 1)
  // (the pose worked out this frame, before the blend from where the camera was)
  const eyes = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() }
  function frame(dt) {
    frames++
    // (the snow fills the tracks while the map is looked at from above too)
    tracks?.update(dt, o.winter(), o.snowFall?.() ?? 0)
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
    // (at the wheel both at once are both pedals: a burnout)
    input.brake = mode === 'drive' && held.has('fwd') && held.has('back')
    if (input.brake) input.f = 1
    input.s = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
    input.run = keys.fast; input.jump = !!keys.jump; input.crouch = !!keys.crouch
    let simDt = dt
    if (car?.sunk && car.board === board()) { sinkStep(car, dt, env); bubble(dt) }
    if (mode === 'walk') {
      if (carMove.dir === 'out' && carMove.now.inside) { input.f = input.s = 0; input.jump = false }
      walkStep(me, input, dt, env)
      const by = nearBy()
      if (by !== near) { near = by; tell() }
      camera.position.set(me.x, me.eyeY, me.z)
      euler.set(me.pitch, me.yaw, 0)
      camera.quaternion.setFromEuler(euler)
    } else if (mode === 'boat') boatFrame(dt)
    else if (mode === 'drive') {
      // (Space the handbrake, Shift the clutch: on the bicycle the brakes and the wheelie, on the S1000RR Shift lifts a wheelie)
      input.handbrake = keys.jump; input.clutch = keys.fast
      if (carSpec(car).moto) {
        stepMotoWheelie(car, input.clutch, input.f < 0 || input.handbrake, Math.max(0, input.f), dt, _land, car.box.age < car.box.duration)
        input.clutch = false
        if (_land.land > .2) {
          car.vp -= _land.land * .14
          car.chirp = Math.max(car.chirp, Math.min(.14, _land.land * .04))
        }
      } else if (isBicycle(car)) saddle(dt)
      if (recovering || (carMove.dir === 'in' && !carMove.now.inside)) input.f = input.s = 0
      env.wet = o.weather.wet
      env.winter = Math.max(o.winter(), o.weather.snow ?? 0)
      env.ice = o.winter() > .5
      if (!car.sunk) {
        const { x, z } = car
        driveStep(car, input, dt, env)
        if (car.impact) handleImpact(car.impact)
        if (mode === 'drive' && !recovering && inWater(car, env)) goUnder(x, z)
      }
      if (mode === 'drive' && !car.sunk && stuck.step(dt, car, input.f, input.handbrake)) { stuck.reset(car); recover(5) }
      if (mode === 'drive') {
        // (the camera swings back behind the car a while after the mouse let go of it, once it moves)
        if (!car.sunk && performance.now() - mouseAt > 1500 && Math.abs(car.v) > 2) {
          const k = 1 - Math.exp(-1.5 * dt)
          chase.orbit -= Math.atan2(Math.sin(chase.orbit), Math.cos(chase.orbit)) * k
          chase.tilt -= chase.tilt * k
        }
        // (and round to its side as it sinks: behind it the bottom climbs to the shore, and there is no room for it)
        if (car.sunk && !inside && !car.sunk.rest && performance.now() - mouseAt > 1500) chase.orbit += (SIDE - chase.orbit) * (1 - Math.exp(-.7 * dt))
        if (!inside) {
          chaseStep(chase, car, dt, env, car.haul ? TRUCK_CHASE : carSpec(car).moto ? MOTO_CHASE : CHASE)
          camera.position.set(chase.x, chase.y, chase.z)
          // (never half under: the surface would cut the picture in two)
          if (car.sunk) {
            const top = env.level(chase.x, chase.z), off = chase.y - top
            if (Math.abs(off) < SPLIT) camera.position.y = top + (off < 0 && top - SPLIT > env.surface.ground(chase.x, chase.z) + .3 ? -SPLIT : SPLIT)
          }
          camera.up.set(0, 1, 0)
          camera.lookAt(_p.set(chase.tx, chase.ty, chase.tz))
        }
      }
    }
    if (mode === 'crash') {
      crashCamStep(crashCam, car, dt, env, o.reduce)
      timeScale = crashCam.timeScale
      simDt = dt * timeScale
      driveStep(car, crashInput, simDt, env)
      if (car.impact && car.impact.speed >= CRASH.minKmh) handleImpact(car.impact)
      if (car.bounced) {
        const bSev = Math.max(.45, car.bounceSev || .55)
        // Secondary slam crushes whichever side or roof hit the asphalt
        if (carModel) {
          const inv = Math.cos(car.rollOff) < -.25, side = Math.sin(car.rollOff)
          const zone = inv ? 'roof' : Math.abs(side) > .45 ? (side > 0 ? 'right' : 'left') : 'front'
          damageCar(carModel, { lx: zone === 'front' ? 1.4 : 0, lz: zone === 'right' ? .85 : zone === 'left' ? -.85 : 0, zone, severity: bSev, fatal: true }, car.damage)
        }
        if (o.emit) {
          o.emit.burst(car.x, car.y + .25, car.z, 28, { color: 0xffc84f, size: .85, grow: -.2, life: .55, rise: 3.2, speed: 9.5, spread: 1.5, bright: true, alpha: 1 })
          o.emit.burst(car.x, car.y + .2, car.z, 14, { color: 0x26282c, size: 1.35, grow: 3.8, life: 1.1, rise: 2.2, speed: 5, spread: 1.4, alpha: .68 })
        }
        if (!o.reduce) {
          if (!debris) debris = createDebris(o.scene)
          debris.burst(car.x, car.y + .3, car.z, Math.cos(car.h), -Math.sin(car.h), 16, 8 + bSev * 6, car?.kind)
          crashCam.jolt = Math.max(crashCam.jolt || 0, .9 * bSev)
        }
        o.hooks.onImpact?.({ speed: 30 + bSev * 50, severity: bSev, fatal: false })
      }
      // Continuous grinding spark trail while sliding across the road on its side or roof
      if (car.scrape > .12 && o.emit && !o.reduce && Math.random() < car.scrape) {
        o.emit.burst(car.x, car.y + .15, car.z, 4, {
          color: 0xffc84f, size: .55, grow: -.15, life: .32, rise: 1.8, speed: 6 + car.scrape * 5, spread: .9, bright: true, alpha: 1,
        })
      }
      camera.position.set(crashCam.x, crashCam.y, crashCam.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(_p.set(crashCam.tx, crashCam.ty, crashCam.tz))
      if (crashCam.roll) camera.quaternion.multiply(_q.setFromAxisAngle(_rollAxis, crashCam.roll))
      const rumble = Math.max(crashCam.shake, crashCam.jolt || 0)
      if (rumble > 0) {
        const s = rumble * .42
        camera.position.x += Math.sin(frames * 2.1) * s
        camera.position.y += Math.cos(frames * 2.9) * s * .75
        camera.position.z += Math.sin(frames * 3.7) * s * .5
      }
    }
    if (debris) debris.update(simDt, o.ground)
    if (skids) skids.update(simDt)
    if (car && carModel) {
      stand(carModel, car)
      rideWheels(carModel, car.ride)
      const braking = mode === 'drive' && !car.sunk && (input.handbrake || input.brake || input.f * car.v < 0)
      car.braking = braking
      const reflect = braking && !isBicycle(car) && !car.haul && !inside && !carModel.userData.brokenRear && car.wet > .1 && car.surface === 'asphalt'
      if (reflect) {
        if (!reflection) { reflection = brakeReflection(); o.scene.add(reflection) }
        const dx = Math.cos(car.h), dz = -Math.sin(car.h), back = car.kind === 's1000rr' ? 1.7 : car.kind === 'supra' || car.kind === 'avant' ? 2.75 : car.kind === 'van' ? 3.2 : 3.1
        const x = car.x - back * dx, z = car.z - back * dz
        const y = env.surface.at(x, z, car.y + 1)
        reflection.position.set(x, y + .045, z)
        reflection.rotation.set(0, car.h, Math.atan2(car.y - y, back), 'YXZ')
        reflection.material.opacity = car.wet * (.24 + .68 * o.night())
      }
      if (reflection) reflection.visible = reflect
      const roadDist = car.v * simDt / sizeOf(car.kind)
      const spinDist = (car.v < 0 ? car.v : car.wheelKmh / KMH) * simDt / sizeOf(car.kind)
      const frontDist = !carSpec(car).awd ? roadDist : roadDist + (spinDist - roadDist) * .28
      const wheelieFront = carSpec(car).moto && car.up > .08 ? frontDist * Math.max(.2, 1 - car.up * 1.05) : frontDist
      poseCar(carModel, wheelieFront, car.steer, braking, mode === 'drive' ? car.box : null, o.night(), spinDist)
      carModel.userData.roll?.(wheelieFront, car.steer, pedal > 0, spinDist)
      lamps(carModel, car)
      if (!o.reduce && mode === 'drive' && !car.crashed && !car.sunk && !isBicycle(car)) {
        if (!skids && ((car.spin || 0) > .12 || Math.abs(car.slip || 0) > .12 || (braking && car.abs))) skids = createSkidMarks(o.scene)
        skids?.record(car, env.surface, braking)
      }
      if (mode === 'drive' && !car.sunk && !isBicycle(car) && o.winter() > .25) (tracks ??= createSnowTracks(o.scene)).record(car, env.surface, o.winter(), o.roadSnow?.() ?? null)
      if (!car.sunk) { emitSmoke(simDt); emitWheelSpray(simDt) }
      if (inside && mode === 'drive') {
        interior.update(car, dt, o.night())
        const rain = o.reduce ? 0 : o.weather.rain ?? 0
        if (rain > .01 && !interior.windscreen) interior.group.add((interior.windscreen = createWindscreen(car.kind)).group)
        interior.windscreen?.update(dt, rain, Math.abs(car.v) * KMH, o.night())
        const gHead = o.reduce ? 0 : Math.max(0, Math.min(1, (car.gSmooth || 0) / 10)) * .025
        const motoBuzz = !o.reduce && carSpec(car).moto && car.box.rpm > 9500 ? Math.sin(frames * 3.3) * ((car.box.rpm - 9500) / 5100) * .0024 : 0
        const vib = (o.reduce || !(car.spin > .15) ? 0 : Math.sin(frames * 2.7) * car.spin * .006) + motoBuzz
        const [ex, ey, ez] = interior.eye
        seated(ex - gHead, ey + vib, ez, camera.position, camera.quaternion)
      }
      beamY = car.y
      // (one with a switch for them has them on by day too, which hardly shows)
      const switched = !!carModel.userData.lit, lampOn = (mode === 'drive' || switched) && !car.sunk && !carModel.userData.brokenFront && (!switched || car.box.lights) ? Math.max(o.night(), switched ? .32 : 0) : 0
      headlights(carModel, lampOn, 0, 0, beamHeight)
    }
    if (!o.reduce && mode === 'drive' && car.box.shiftKick) {
      camera.translateZ(-car.box.shiftKick * (inside ? .016 : .055))
    }
    // Brief damped impact shake during driving
    if (shake > 0 && mode === 'drive') {
      const s = shake * (inside ? .09 : .2)
      camera.position.x += Math.sin(frames * 2.1) * s
      camera.position.y += Math.cos(frames * 2.9) * s * .7
      shake = Math.max(0, shake - dt * 3.6)
    }
    eyes.pos.copy(camera.position); eyes.quat.copy(camera.quaternion)
    // Subtle G-force FOV punch under smooth hard acceleration in chase view, plus exhilarating superbike speed rush
    const motoRush = !o.reduce && mode === 'drive' && car && carSpec(car).moto
      ? Math.max(0, Math.min(1, (Math.abs(car.v) * KMH - 90) / 210)) * (inside ? 5.2 : 4.2) : 0
    const driveFov = !o.reduce && mode === 'drive' && !inside && car
      ? FOV.drive + Math.max(0, Math.min(1, (car.gSmooth || 0) / 10)) * 2.8 + motoRush
      : FOV[mode] + (inside ? motoRush : 0)
    // (drawn in by the right mouse button, but for the crash camera, which has a lens of its own)
    zoom.step(dt)
    // the move from where the camera was
    if (carMove.dir === 'in' && mode === 'drive' && inside) {
      carMove.t = Math.min(carMove.dur, carMove.t + dt)
      _seatE.setFromQuaternion(eyes.quat, 'YXZ')
      carMove.to.x = eyes.pos.x; carMove.to.y = eyes.pos.y; carMove.to.z = eyes.pos.z
      carMove.to.yaw = _seatE.y; carMove.to.pitch = _seatE.x
      carEntry(carMove.t, carMove.kind, carMove.from, carMove.to, car, carMove.now)
      interior.group.visible = carMove.now.inside
      carModel.userData.exterior.visible = !carMove.now.inside
      const k = easeInOut(carMove.t / carMove.dur)
      camera.position.set(carMove.now.x, carMove.now.y, carMove.now.z)
      euler.set(carMove.now.pitch, carMove.now.yaw, carMove.now.roll + _seatE.z * k)
      camera.quaternion.setFromEuler(euler)
      blend.fov = carMove.fov0
      lens(zoom.lens(upright(FOV.cockpit, camera.aspect)), k)
      if (carMove.t >= carMove.dur) cancelCarMove()
    } else if (carMove.dir === 'out' && mode === 'walk') {
      carMove.t = Math.min(carMove.dur, carMove.t + dt)
      carMove.to.x = me.x; carMove.to.y = me.eyeY; carMove.to.z = me.z
      carMove.to.yaw = me.yaw; carMove.to.pitch = me.pitch
      carExit(carMove.t, carMove.kind, carMove.from, carMove.to, car, carMove.now)
      if (interior) interior.group.visible = carMove.now.inside
      if (carModel?.userData?.exterior) carModel.userData.exterior.visible = !carMove.now.inside
      const k = easeInOut(carMove.t / carMove.dur)
      camera.position.set(carMove.now.x, carMove.now.y, carMove.now.z)
      euler.set(carMove.now.pitch, carMove.now.yaw, carMove.now.roll)
      camera.quaternion.setFromEuler(euler)
      blend.fov = carMove.fov0
      lens(zoom.lens(upright(FOV.walk, camera.aspect)), k)
      if (carMove.t >= carMove.dur) cancelCarMove()
    } else if (blend.t < 1) {
      blend.t = blend.dur > 0 ? Math.min(1, blend.t + dt / blend.dur) : 1
      const k = easeInOut(blend.t)
      _q.copy(camera.quaternion)
      camera.position.lerpVectors(blend.pos, eyes.pos, k)
      camera.quaternion.slerpQuaternions(blend.quat, _q, k)
      lens(mode === 'crash' ? driveFov : zoom.lens(upright(driveFov, camera.aspect)), k)
    } else lens(mode === 'crash' ? crashCam?.fov ?? driveFov : zoom.lens(upright(inside ? FOV.cockpit + motoRush : driveFov, camera.aspect)), 1)
    // Lamp glare falls away to the sides and cannot shine backwards
    // over the bonnet when the chase camera follows the car.
    if (mode === 'drive' && !inside) {
      const flares = carModel.userData.flare
      if (flares[0].visible) {
        const eye = _v.copy(camera.position).sub(carModel.position)
        const facing = (eye.x * Math.cos(car.h) - eye.z * Math.sin(car.h) - flares[0].position.x * sizeOf(car.kind)) / Math.max(1, eye.length())
        flares[0].material.opacity *= Math.max(0, facing)
        if (facing <= 0) flares[0].visible = flares[1].visible = false
      }
    }
    // (what the frame does round where the camera looks: a little ahead of it)
    camera.getWorldDirection(_v)
    lookAt.copy(camera.position).addScaledVector(_v, AHEAD)
    controls.target.copy(lookAt)
    if (mode === 'crash' && crashCam?.done) recover()
    return true
  }

  return {
    get cockpit() { return inside },
    get carKind() { return car?.kind ?? null },
    prepare, setCars, cars, drive, keep, putBack, setBoat, takeBoat,
    // where the boat lies ({ x, z, h }), or null: there is none
    get boatAt() { return boat && { x: boat.x, z: boat.z, h: boat.h } },
    // the boat the player is in, or null
    get boat() { return on && mode === 'boat' ? boat : null },
    // the map's view the camera is on its way up to, or null
    get mapView() { return on && mode === 'leave' ? toMap : null },
    // the car one can get into (its kind), on foot, or null
    get near() { return on && mode === 'walk' ? near : null },
    toggleView: chooseView,
    get active() { return on },
    get mode() { return on ? mode : null },
    get timeScale() { return on && mode === 'crash' ? timeScale : 1 },
    // (Road speed stays stable during wheelspin)
    get speed() { return on && mode === 'drive' ? Math.abs(car.v) * KMH : null },
    get audibleCar() { return on && mode !== 'leave' && mode !== 'crash' && car && carModel?.visible && !car.crashed && !car.sunk ? car : null },
    // whether the camera is under the water
    get under() { return on && mode !== 'leave' && !!env && camera.position.y < env.level(camera.position.x, camera.position.z) },
    // the player's cars on this board, for the traffic to mind (looked at from above it goes on past them)
    get carsHere() {
      out.length = 0
      if (on) for (const k of KINDS) if (own[k]?.board === board() && !own[k].sunk) { out.push(own[k]); if (own[k].haul) out.push(own[k].haul) }
      return out
    },
    // the models of those that are out, two at most, for what they press down (pressed.js)
    get models() { drawn.length = 0; for (const k of KINDS) if (own[k] && models[k] && drawn.length < 2) drawn.push(models[k]); return drawn },
    get engineDistance() {
      return mode === 'walk' && car && carModel?.visible ? Math.hypot(car.x - me.x, car.z - me.z) : 0
    },
    get driven() { return on && mode === 'drive' ? car : null },
    // where the player is (the car, driving), or null; as a body: { x, y, z, h, v, driving }
    get body() {
      if (!on || mode === 'leave') return null
      const b = mode === 'drive' || mode === 'crash' ? car : me
      body.x = b.x; body.y = b.y; body.z = b.z; body.h = b.h ?? 0; body.yaw = b.yaw ?? 0; body.v = b.v ?? 0; body.driving = mode === 'drive'
      return body
    },
    shift,
    travelled,
    // a scene that is gone, with what was left lying in it
    forget(scene) { left.delete(scene) },
    renew,
    // the player's own key for it: from the wheel or the wreck, not at speed. Whether it did
    recover() {
      if (!on || recovering || mode !== 'crash' && (mode !== 'drive' || carMove.dir || Math.abs(car.v) * KMH > RECOVER.kmh)) return false
      recover(mode === 'drive' ? recoverFrom(car, put) : 0)
      return true
    },
    skipCrash() { if (on && mode === 'crash' && crashCam && crashCam.t >= CRASH.skipAfter) recover() },
    enter,
    leave,
    toggleCar: () => mode === 'boat' ? leaveBoat() : mode === 'walk' && near === 'bat' ? takeBoat() : toggleCar(),
    frame,
    // for the tests and the dev tools: where the walker and the car are
    state: () => ({
      on, mode, cockpit: inside, carKind: car?.kind ?? null, near, locked: locked(), blending: on && (blend.t < 1 || !!carMove.dir), timeScale: on && mode === 'crash' ? timeScale : 1,
      me: me && { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, blocked: me.blocked },
      car: car && { kind: car.kind, x: car.x, y: car.y, z: car.z, h: car.h, v: car.v, slip: car.slip, surface: car.surface, grip: car.grip, blocked: car.blocked, sunk: !!car.sunk, shown: !!carModel?.visible, crashed: car.crashed, damage: car.damage.total },
      solids: env?.solids.count ?? 0,
    }),
    // a walker's look (dx, dy in px), as the mouse would
    look,
  }
}
