// Out on the real map in the story (map.html?story=ute, in a frame of the story's page: outing.js): the main game's world,
// with what drive.js says goes on there. Loaded by main.js in that mode only.
import * as THREE from 'three/webgpu'
import { smoker } from '../assets/people/smoker.js'
import { fox } from '../assets/nature/fox.js'
import { part, merge, mesh } from '../world/kit.js'
import { walkerYaw } from '../world/walk.js'
import { MOUTH } from '../world/balconies.js'
import { CARS, HOME_SLOTS } from './cars.js'
import { regionAt } from './regions.js'
import { FILM, FOX, HOLE, SEEN, SMOKERS, START, START_T, createOuting, filmAt, foxAt, homeAt, turnTo } from './drive.js'

export { HOLE }
const SMOKE = { rate: 1.1, size: .3, grow: .8, life: 2.6, color: 0xc4c9cf, rise: .4, drift: .2, spread: .04, alpha: .5 }
// what the page tells its parent
export const tellParent = m => { if (parent !== window) parent.postMessage({ ute: true, ...m }, location.origin) }

// world: createWorld()'s, just built; params: tod, at (START), seen, job, done, swim, cars (cars.js carsOut), drive (one of CARS: at its wheel); film: play it at once (dev). hint(text or null)
// open: the regions of the map found so far (null: nothing is dark); found(open): there was one more
export function goOutside(world, params, { reduce = false, hint = () => {}, open = null, found = () => {} } = {}) {
  const num = +params.get('tod'), start = START[params.get('at')] ?? START.hem
  const out = createOuting({ tod: num > 0 && num < 1 ? num : START_T, seen: params.get('seen') === '1', job: params.get('job') !== '0', done: params.get('done') === '1', swim: params.get('swim') === '1' })
  let guest = null, gone = false, told = 0, was = null
  // (home: the map is seen from above and the player is in the house still, out through its front door)
  const me = { x: start.x, z: start.z, board: 'main', yaw: start.yaw, drive: null, home: start === START.hem }
  world.host(({ scene, emit, ground, board, renew }) => {
    const group = new THREE.Group(); group.name = 'story'; scene.add(group)
    const men = SMOKERS.map((p, i) => {
      const g = smoker(i * 2 + 1), y = ground(p.x, p.z)
      g.position.set(p.x, y, p.z); group.add(g)
      return { p, g, smoke: emit.add({ x: 0, y: 0, z: 0, ...SMOKE, on: false }) }
    })
    group.add(torn(ground))
    const den = fox(); den.scale.setScalar(1.15); den.visible = false; group.add(den)
    const cam = { eye: new THREE.Vector3(), target: new THREE.Vector3() }, car = { x: 0, y: 0, z: 0, h: 0 }
    const smokersOut = () => { for (const m of men) m.g.visible = m.smoke.on = !out.dark }
    // they look at whoever comes near
    const turn = (dt, body) => {
      if (out.dark || !body) return
      for (const { p, g, smoke } of men) {
        const d = Math.hypot(body.x - p.x, body.z - p.z), to = d < 14 ? Math.atan2(body.x - p.x, body.z - p.z) : (p.x - HOLE.x) * .5
        g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * Math.min(1, dt * 2)
        const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y)
        smoke.on = d < 90; smoke.x = p.x + MOUTH.z * s; smoke.y = g.position.y + MOUTH.y; smoke.z = p.z + MOUTH.z * c
      }
    }
    smokersOut()
    const happen = (e, body) => {
      if (e === 'film') { car.x = body.x; car.y = body.y; car.z = body.z; car.h = body.h; hint('Mellanslag: hoppa över'); tellParent({ film: true }) }
      if (e === 'over') { guest.cam = null; den.visible = false; hint(null); tellParent({ film: false }) }
      if (e === 'dark' || e === 'over') { smokersOut(); renew() }
    }
    return guest = {
      happen,
      get tod() { return out.tod },
      cam: null,
      // the men, and the way they bar
      solids: () => out.dark ? [] : [...SMOKERS, { x: HOLE.x, z: HOLE.z, w: HOLE.w + .4, d: .4, a: 0 }],
      placeAt: (x, z) => gone ? null : out.placeAt(x, z),
      prompt: id => id === 'home' ? 'Gå in' : id === 'simmaren' ? 'Gå in i simhallen' : 'Kryp in genom hålet',
      go(id) { if (gone) return; gone = true; tellParent({ go: id, tod: out.tod, seen: out.seen, cars: world.cars() }) },
      skip: () => out.skip(),
      // where the player is, for the marker on the map
      you() {
        const c = me.drive && !world.walking ? world.cars()[me.drive] : null
        return me.home ? { x: homeAt[0][0], z: homeAt[0][1], board: 'main' } : { x: (c ?? me).x, z: (c ?? me).z, board: (c ?? me).board }
      },
      // pressed: home again, or on foot or at the wheel where one was (home if that can't be)
      back() {
        if (me.home || !(me.drive ? world.driveCar(me.drive) : world.enterWalk(me.x, me.z, me.yaw))) guest.go('home')
      },
      update(dt, fp) {
        const body = fp.body
        if (body) { me.x = body.x; me.z = body.z; me.board = board(); me.drive = fp.mode === 'walk' ? null : fp.carKind; me.home = false }
        for (const e of out.step(dt, body, fp.mode)) happen(e, body)
        turn(dt, body)
        if (out.film) {
          const t = out.film.t, q = filmAt(t, car, ground, reduce), f = foxAt(t)
          cam.eye.set(...q.eye); cam.target.set(...q.target); guest.cam = cam
          // (never through a hill)
          cam.eye.y = Math.max(cam.eye.y, ground(cam.eye.x, cam.eye.z) + .7)
          den.visible = q.shot === 'fox'
          if (den.visible) { den.position.set(FOX.x, ground(FOX.x, FOX.z), FOX.z); den.rotation.y = -.9; den.userData.pose(f.down, f.eyes) }
        }
        if ((told -= dt) < 0) { told = .2; tell(fp) }
      },
    }
    function tell(fp) {
      const region = open && fp.body && me.board === 'main' && regionAt(me.x, me.z)?.id
      if (region && !open.includes(region)) { open.push(region); found(open); tellParent({ found: region }) }
      const s = fp.state(), drive = s.mode === 'drive', to = out.target
      const yaw = drive ? walkerYaw(s.car.h) : s.me?.yaw ?? 0
      if (fp.body) me.yaw = yaw
      const m = { tod: out.tod, seen: out.seen, goal: out.goal, away: to && out.goal ? Math.round(Math.hypot(to.x - me.x, to.z - me.z) * 1.35) : null, turn: to ? +turnTo(me.x, me.z, yaw, to.x, to.z).toFixed(2) : 0 }
      const key = JSON.stringify(m)
      if (key !== was) { was = key; tellParent(m) }
    }
  })
  let cars = HOME_SLOTS
  try { cars = JSON.parse(params.get('cars')) ?? cars } catch { /* as they stand at home */ }
  world.setCars(cars)
  const wheel = CARS.find(k => k === params.get('drive'))
  if (wheel) world.driveCar(wheel, true)
  else if (start !== START.hem) world.enterWalk(start.x, start.z, start.yaw, true)
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__out = { out, get guest() { return guest }, me, FILM, SEEN, film(t) { const b = { x: HOLE.x, y: 0, z: HOLE.z + 8, h: 1.57 }; for (const m of ['walk', 'drive']) if (!out.film) for (const e of out.step(0, b, m)) guest.happen(e, b); if (out.film) out.film.t = t; return !!out.film } }
  return { you: () => guest.you(), back: () => guest.back() }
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
