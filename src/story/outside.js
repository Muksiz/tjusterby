// Out on the real map in the story (map.html?story=ute, in a frame of the story's page: outing.js): the main game's world,
// with what drive.js says goes on there. Loaded by main.js in that mode only.
import * as THREE from 'three/webgpu'
import { createGps } from './gps.js'
import { RECT } from './regions.js'
import { workerSmoker } from '../assets/people/smoker.js'
import { WORKER_MOUTH as MOUTH } from '../assets/people/worker.js'
import { part, merge, mesh } from '../world/kit.js'
import { walkerYaw } from '../world/walk.js'
import { CAR, CARS, CAR_NAMES, HOME_SLOTS, atHome, inTown } from './cars.js'
import { garageAt } from '../world/playerhome.js'
import { readClock } from '../climate.js'
import { BOAT_MOORED, HOLE, SMOKERS, START, START_T, createOuting, oilParked, waitsByHole } from './drive.js'

export { HOLE }
const SMOKE = { rate: 1.1, size: .3, grow: .8, life: 2.6, color: 0xc4c9cf, rise: .4, drift: .2, spread: .04, alpha: .5 }
// what the page tells its parent
export const tellParent = m => { if (parent !== window) parent.postMessage({ ute: true, ...m }, location.origin) }

// world: createWorld()'s, just built; params: tod (clock: it runs by itself there instead, tycoon/main.js, and the page is told of it), at (START), seen, job, done, nightfall, swim, cars (cars.js carsOut), mine (the kind that is the player's: another is on loan, until it has come to Tjusterby), cabin (createOuting's), boat (where the one from the cabin lies, or none), drive (one of CARS: at its wheel), kept (keep()'s, when the page was loaded again: the
// player goes on from there, once ready is done)
// held(): whether developer mode holds the hour (climate.js): the world has it then too; sound(name): a sound effect
export function goOutside(world, params, held = () => false, sound = () => {}) {
  let kept = null
  try { kept = JSON.parse(params.get('kept')) } catch { /* as if there were none */ }
  const num = +(kept?.tod ?? params.get('tod')), start = START[params.get('at')] ?? START.hem
  // (come out of the hall: the way does not lead back in)
  const swum = kept ? !!kept.swum : params.get('at') === 'simhall'
  let mine = CARS.find(k => k === (kept?.mine ?? params.get('mine'))) ?? CAR, cars = { [mine]: HOME_SLOTS[mine] }
  try { cars = kept?.cars ?? JSON.parse(params.get('cars')) ?? cars } catch { /* as they stand at home */ }
  const out = createOuting({ cars: Object.values(cars).filter(c => c && c.board !== 'lovisa'), tod: num > 0 && num < 1 ? num : START_T, seen: params.get('seen') === '1' || !!kept?.seen, job: params.get('job') !== '0', called: params.get('called') !== '0', done: params.get('done') === '1', nightfall: params.get('nightfall') === '1', swim: params.get('swim') === '1', swum, cabin: params.get('cabin') ?? '' })
  let boat = null
  try { boat = kept?.boat ?? JSON.parse(params.get('boat')) } catch { /* none */ }
  const running = params.has('clock')
  // (a map that was here before goes on from the clock the player has had at home)
  if (running) { let clock = null; try { clock = readClock(JSON.parse(params.get('clock'))) } catch { /* its own goes on */ } if (clock) world.setClock?.(clock) }
  // (come up from inside the house: the way back down is in there, until the player has been out here)
  let inside = kept ? !!kept.inside : start === START.inne
  const above = start === START.hem || start === START.inne
  let guest = null, gone = false, told = 0, was = null
  // (seen from above first, the player stands before the house already: that is where first person begins)
  const me = { x: start.x, z: start.z, board: 'main', yaw: start.yaw, drive: null, ...kept?.me }
  // where the GPS leads when no mission does: home for whoever comes out of a level with it done, else nowhere
  const homeward = kept ? kept.homeward ? HOME_SLOTS[mine] : null : params.get('done') === '1' && !above && start !== START.grind ? HOME_SLOTS[mine] : null
  let gps = null, men = null
  world.host(({ scene, emit, ground, board, map }) => {
    // (at the wheel on the main map only, not on the way to Lovisa past its edge)
    const navigate = (dt, car) => {
      if (!car || car.sunk || board() !== 'main' || car.x < RECT.x0 || car.x > RECT.x1 || car.z < RECT.z0 || car.z > RECT.z1) return gps?.hide()
      gps ??= createGps(document.querySelector('.mapbox'), map())
      gps.update(dt, car, out.target ?? homeward)
    }
    men = atHole({ scene, emit, ground, spots: out.men.length ? out.men : SMOKERS })
    men.show(out.men.length > 0)
    const happen = e => {
      // (the film is the page's: nightfall.js. It has the view black before 'night', and then leaves here for the refinery behind it)
      if (e === 'film') tellParent({ film: 'fade' })
      if (e === 'night') { const cars = world.cars(), kind = me.drive ?? mine; gone = true; tellParent({ film: 'play', tod: out.tod, seen: out.seen, cars: { ...cars, [kind]: waitsByHole(cars[kind]) } }) }
    }
    // (the others there are out)
    const besides = kind => Object.entries(world.cars()).filter(([k]) => k !== kind).map(([, c]) => c)
    // Come to Tjusterby at the wheel of one on loan: it is the player's from here on, and the one before it stands out no longer
    function arrive(kind) { mine = kind; world.setCars({ [kind]: world.cars()[kind] }); tellParent({ arrived: kind }) }
    return guest = {
      // (null: the world's own clock runs)
      get tod() { return running || held() ? null : out.tod },
      solids: () => out.solids,
      // (in the garage at home: what hangs on its wall. yaw: the way the walker looks)
      placeAt: (x, z, yaw) => gone ? null : onWall(x, z, yaw) ?? out.placeAt(x, z),
      driveAt: (x, z, h) => gone ? null : out.driveAt(x, z, h),
      prompt: id => id === 'recall' ? `Hämta ${CAR_NAMES[mine]}` : id === 'fleet' ? 'Byt fordon' : 'Gå in',
      // (by: the way into the refinery. Driven in by the gate, the car is left in the car park before it)
      go(id, by) { if (gone) return; if (id === 'recall') return callHome(); if (id === 'fleet') { sound('paper'); return tellParent({ fleet: true }) } gone = true; const cars = { ...world.cars() }; if (by === 'port' && me.drive) cars[me.drive] = oilParked(besides(me.drive), me.drive); leave(id, by, cars) },
      // where the player is, for the marker on the map
      you() {
        const c = me.drive && !world.walking ? world.cars()[me.drive] : null
        return { x: (c ?? me).x, z: (c ?? me).z, board: (c ?? me).board }
      },
      // pressed, or chosen in the pause menu: on foot or at the wheel where one was, inside the house for whoever came straight
      // up from there (home if that can't be)
      back() {
        // (an ending goes on: it is not cut short)
        if (world.filming) return
        if (inside) return guest.go('home', 'inne')
        const wait = world.readyFor(guest.you().board)
        if (wait) wait.then(down); else down()
      },
      // another vehicle on the drive, chosen on the clipboard
      change(kind, paint) { swap(kind, paint); sound('doorShut') },
      setOff() { const wait = world.readyFor('main'); if (wait) wait.then(setOff); else setOff() },
      update(dt, fp) {
        const body = fp.body
        if (body) { inside = false; me.x = body.x; me.z = body.z; me.board = board(); me.drive = fp.mode === 'walk' ? null : fp.mode === 'boat' ? 'bat' : fp.carKind }
        if (me.drive && me.drive !== mine && CARS.includes(me.drive) && me.board === 'main' && inTown(me)) arrive(me.drive)
        for (const e of out.step(dt, body, fp.mode)) happen(e)
        men.turn(dt, body)
        navigate(dt, fp.driven)
        if ((told -= dt) < 0) { told = .2; tell(fp) }
      },
    }
    // the button and the clipboard on the garage's wall, as at home: the button only while the player's vehicle is away
    function away() { const at = world.cars()[mine]; return !at || !!at.sunk || !atHome(mine, at) }
    function onWall(x, z, yaw) { const id = garageAt(x, z, yaw, away); return id && { id, near: true, enter: false } }
    function callHome() { swap(mine, world.cars()[mine]?.paint); sound('doorShut') }
    // kind on the drive, and the one before it gone from wherever it stood (cars.js choose). One on loan stays
    function swap(kind, paint) {
      const stand = { ...world.cars(), [mine]: null, [kind]: { ...HOME_SLOTS[kind], ...kind === 'truck' && { paint: paint ?? 0 } } }
      mine = kind; me.drive = null
      const load = world.prepareCars([kind]), put = () => { if (!gone && mine === kind) world.setCars(stand) }
      if (load) return load.then(put, err => console.error(err))
      put()
    }
    // (what it is like there: one of the two)
    function hour() { return running ? { clock: world.clock() } : { tod: out.tod } }
    function leave(id, by, cars) { tellParent({ go: id, by, ...hour(), seen: out.seen, cars, boat: world.boat() }) }
    // From the map straight into the player's own car, wherever it stands (on the drive at home, if it lies in the sea or is left in Lovisa)
    function setOff() {
      const at = world.cars()[mine]
      if (!at || at.sunk || at.board === 'lovisa') world.setCars({ ...world.cars(), [mine]: HOME_SLOTS[mine] })
      me.drive = mine; down()
    }
    function down() { if (!(me.drive === 'bat' ? world.takeBoat() : me.drive ? world.driveCar(me.drive) : world.enterWalk(me.x, me.z, me.yaw))) guest.go('home') }
    function tell(fp) {
      const s = fp.state(), yaw = s.mode === 'drive' ? walkerYaw(s.car.h) : s.me?.yaw ?? 0
      if (fp.body) me.yaw = yaw
      const m = { ...hour(), seen: out.seen }, b = fp.boat
      // (where it lies, as it comes to rest there)
      if (b && Math.abs(b.v) < .3) m.boat = { x: Math.round(b.x * 2) / 2, z: Math.round(b.z * 2) / 2, h: Math.round(b.h * 10) / 10 }
      const key = JSON.stringify(m)
      if (key !== was) { was = key; tellParent(m) }
    }
  })
  const wheel = CARS.find(k => k === params.get('drive'))
  // (come: seen from above first, whatever the player is in)
  if (params.get('come') && wheel) me.drive = wheel
  const begin = () => {
    if (params.get('come')) return
    if (wheel) world.driveCar(wheel, true)
    else if (start === START.bat && world.takeBoat(true)) return
    else if (!above) world.enterWalk(start.x, start.z, start.yaw, true)
  }
  // (Näste's own have to be loaded before they can stand there)
  const there = async () => {
    const load = world.prepareCars(Object.keys(cars).filter(k => cars[k]))
    if (load) await load
    world.setCars(cars)
    world.setBoat(boat, BOAT_MOORED)
    if (kept?.at && await world.putBack(kept.at).catch(err => { console.error(err); return false })) return
    begin()
  }
  return {
    you: () => guest.you(), back: () => guest.back(), setOff: () => guest.setOff(),
    // the vehicle chosen on the clipboard in the garage
    setCar: (kind, paint) => { if (CARS.includes(kind)) guest.change(kind, paint) },
    // the first mission has been told of: the way leads there from now on
    call: () => out.call(),
    // where the player is and what it is like there, for a page loaded again (JSON)
    keep: () => ({ tod: out.tod, seen: out.seen, cars: world.cars(), mine, boat: world.boat(), me, homeward: !!homeward, inside, swum, at: world.keep() }),
    // the player has come out anew, and another one of these takes over
    dispose() { gone = true; men.dispose(); gps?.dispose() },
    // done when the player is where they were, or where one comes out if that can't be
    ready: there(),
  }
}

// What there is to see by the hole, on the map and in the film (cinematics/nightfall/): the cut fence and the men who smoke
// in front of it, or where else they stand (spots). show(on): the men; turn(dt, body): they look at whoever comes near
export function atHole({ scene, emit, ground, spots = SMOKERS }) {
  const group = new THREE.Group(); group.name = 'story'; scene.add(group)
  const men = spots.map((p, i) => {
    const g = workerSmoker(i), y = ground(p.x, p.z)
    g.position.set(p.x, y, p.z); group.add(g)
    return { p, g, smoke: emit.add({ x: 0, y: 0, z: 0, ...SMOKE, on: false }) }
  })
  group.add(torn(ground))
  let there = true
  return {
    dispose() { scene.remove(group); for (const m of men) emit.remove(m.smoke); group.traverse(o => o.geometry?.dispose()) },
    show(on) { there = on; for (const m of men) m.g.visible = m.smoke.on = on },
    turn(dt, body) {
      if (!there || !body) return
      for (const { p, g, smoke } of men) {
        const d = Math.hypot(body.x - p.x, body.z - p.z), to = d < 14 ? Math.atan2(body.x - p.x, body.z - p.z) : (p.x - HOLE.x) * .5
        g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * Math.min(1, dt * 2)
        const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y)
        smoke.on = d < 90; smoke.x = p.x + MOUTH.z * s; smoke.y = g.position.y + MOUTH.y; smoke.z = p.z + MOUTH.z * c
      }
    },
  }
}

// the mesh cut and folded back on both sides of the hole
function torn(ground) {
  const y = ground(HOLE.x, HOLE.z), wires = []
  const wire = (a, b, r) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); wires.push(part(new THREE.CylinderGeometry(r, r, l, 4), 0x7d858a, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z })) }
  for (const s of [-1, 1]) {
    const x = HOLE.x + s * HOLE.w / 2, at = (k, m) => [x - s * .12 * m * (1.3 - k / 7), y + .08 + k * .2 + .05 * m, HOLE.z - (.42 * Math.sin(k / 7 * 2.5 + .4)) * m]
    wire([x, y - .2, HOLE.z], [x + s * .05, y + 1.7, HOLE.z], .035)
    for (let k = 0; k < 8; k++) { wire(at(k, 0), at(k, 1), .012); if (k) for (const m of [.35, .7, 1]) wire(at(k - 1, m), at(k, m), .01) }
  }
  return mesh(merge(wires))
}
