// The switch between the main map and the first-person places (issue #418, world/fpplaces.js): one world loaded at a
// time, one switch at a time, back on the map when something fails; the places' ways in on the map; and the house's
// side of the contract (world/home/homeworld.js): its HUD texts, its sounds, its shadows following the frame budget.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createPlaceSwitch } from '../src/world/fpplaces.js'
import { createOuting } from '../src/story/drive.js'
import { homeEntryAt, playerHomeExitPose, homeLocalToWorld, PLAYER_HOME } from '../src/world/playerhome.js'
import { HOME_LAYOUT, HOME_SPAWN } from '../src/world/home/homeplan.js'
import { roofOver } from '../src/assets/home/pieces.js'
import { garageSlope } from '../src/world/home/homeclimate.js'
import { daylight, sunAt } from '../src/world/sky.js'
import * as THREE from 'three/webgpu'

const tick = () => new Promise(r => setTimeout(r, 0))

// A switch over fake steps that log what they do and check that the map and a place are never loaded at once.
function rig(places = { a: fakePlace('a'), b: fakePlace('b') }, fail = {}) {
  const log = [], state = { map: true, place: null, covered: false, both: false, disposed: [] }
  const check = () => { if (state.map && state.place) state.both = true }
  const step = (name, fn = () => {}) => async (...a) => {
    log.push(name)
    if (fail[name]) throw new Error(`${name} failed`)
    await tick()
    const r = fn(...a)
    check()
    return r
  }
  const sw = createPlaceSwitch(places, {
    cover: step('cover', () => { state.covered = true }),
    uncover: () => { log.push('uncover'); state.covered = false },
    mapOff: step('mapOff', () => { state.map = false }),
    build: step('build', id => {
      const p = { id, scene: {}, dispose() { log.push(`dispose ${id}`); state.disposed.push(id); state.place = null } }
      state.place = id
      return p
    }),
    prepare: step('prepare'),
    show: (p, id) => log.push(`show ${id}`),
    hide: p => log.push(`hide ${p.id}`),
    mapOn: step('mapOn', from => { state.map = true; log.push(`from ${from}`) }),
    settle: step('settle', kind => log.push(`settled ${kind}`)),
    failed: err => log.push(`failed ${err.message}`),
  })
  return { sw, log, state }
}
function fakePlace(id) { return { entering: `in ${id}`, leaving: `out ${id}`, load: async () => () => ({ id }) } }

describe('the switch between the map and a place (fpplaces.js)', () => {
  test('into a place: the map let go of before the place is built, the veil up until it has settled', async () => {
    const { sw, log, state } = rig()
    const p = sw.enter('a')
    await tick()
    // (the veil up, the map going: nothing to update or draw, the frame loop idles)
    expect(sw.phase).toBe('entering')
    expect(sw.inside).toBe(true)
    expect(sw.place).toBe(null)
    expect(await p).toBe(true)
    expect(log).toEqual(['cover', 'mapOff', 'build', 'prepare', 'show a', 'settle', 'settled place', 'uncover'])
    expect(sw.phase).toBe('place')
    expect(sw.id).toBe('a')
    expect(state.both).toBe(false)
    expect(state.covered).toBe(false)
  })

  test('out again: the place disposed of before the map is loaded, the walker put at its door', async () => {
    const { sw, log, state } = rig()
    await sw.enter('a')
    log.length = 0
    expect(await sw.leave(true)).toBe(true)
    expect(log).toEqual(['cover', 'hide a', 'dispose a', 'mapOn', 'from a', 'settle', 'settled map', 'uncover'])
    expect(sw.phase).toBe('map')
    expect(sw.inside).toBe(false)
    expect(state.both).toBe(false)
    // (to the map's view instead: no door)
    await sw.enter('a')
    log.length = 0
    await sw.leave(false)
    expect(log).toContain('from null')
  })

  test('straight from one place into another: the first disposed of, the map not loaded in between', async () => {
    const { sw, log, state } = rig()
    await sw.enter('a')
    log.length = 0
    await sw.enter('b')
    expect(log).toEqual(['cover', 'hide a', 'dispose a', 'build', 'prepare', 'show b', 'settle', 'settled place', 'uncover'])
    expect(sw.id).toBe('b')
    expect(state.map).toBe(false)
  })

  test('the veil is told where the player is going, for its scenes: into a place, or out to the map', async () => {
    const told = [], none = () => {}
    const sw = createPlaceSwitch({ a: fakePlace('a') }, { cover: async (...a) => { told.push(a) }, uncover: none, mapOff: none, build: () => ({ dispose: none }), prepare: none, show: none, hide: none, mapOn: none, settle: none })
    await sw.enter('a')
    await sw.leave(true)
    expect(told).toEqual([['in a', 'a'], ['out a', null]])
  })

  test('the same place asked for twice is built once', async () => {
    const { sw, log } = rig()
    const [one, two] = await Promise.all([sw.enter('a'), sw.enter('a')])
    expect([one, two]).toEqual([true, false])
    expect(log.filter(l => l === 'build')).toHaveLength(1)
  })

  test('a request made during a switch waits for it, and a trip out from a place is never asked round again', async () => {
    const { sw, log } = rig()
    // (index.js travel: out of the place first, then on; asked while still going in)
    const going = sw.enter('a')
    const trips = []
    const travel = () => sw.inside || sw.busy ? sw.leave(false).then(() => sw.inside ? undefined : travel()) : (trips.push('map'), Promise.resolve())
    expect(sw.busy).toBe(true)
    await Promise.all([going, travel()])
    expect(trips).toEqual(['map'])
    expect(log.indexOf('uncover')).toBeLessThan(log.lastIndexOf('cover'))
    expect(sw.phase).toBe('map')
    expect(sw.busy).toBe(false)
  })

  test('leaving when not in a place does nothing', async () => {
    const { sw, log } = rig()
    expect(await sw.leave()).toBe(false)
    expect(log).toEqual([])
  })

  test('a build that fails goes back to the map, which is loaded and shown again, and the veil comes down', async () => {
    const { sw, log, state } = rig(undefined, { build: true })
    expect(await sw.enter('a')).toBe(false)
    expect(log).toEqual(['cover', 'mapOff', 'build', 'mapOn', 'from null', 'failed build failed', 'uncover'])
    expect(sw.phase).toBe('map')
    expect(state.map).toBe(true)
    expect(state.covered).toBe(false)
  })

  test('a place that fails to get ready is disposed of on the way back', async () => {
    const { sw, log, state } = rig(undefined, { prepare: true })
    expect(await sw.enter('a')).toBe(false)
    expect(state.disposed).toEqual(['a'])
    expect(log.indexOf('dispose a')).toBeLessThan(log.indexOf('mapOn'))
    expect(sw.phase).toBe('map')
    expect(sw.place).toBe(null)
  })

  test('an unknown place is refused', async () => {
    const { sw } = rig()
    await expect(sw.enter('nowhere')).rejects.toThrow()
    expect(sw.phase).toBe('map')
  })
})

describe('the ways in from the map', () => {
  const { placeAt } = createOuting()
  test('the house: its way in found where homeEntryAt sees it, and nowhere else', () => {
    const [x0, z0] = homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v)
    // (the quick check of how far off it is never cuts off part of the way in)
    let near = 0
    for (let dx = -20; dx <= 20; dx += .5) for (let dz = -20; dz <= 20; dz += .5) {
      const x = x0 + dx, z = z0 + dz, e = homeEntryAt(x, z), at = placeAt(x, z)
      if (e.near || e.enter) { near++; expect(at).toEqual({ id: 'home', near: e.near, enter: e.enter }) } else expect(at).toBe(null)
    }
    expect(near).toBeGreaterThan(20)
    // (on the doorstep: in; at the gate coming out: the prompt only, not straight back in)
    const [dx, dz] = homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v + .6)
    expect(placeAt(dx, dz)?.enter).toBe(true)
    const ex = playerHomeExitPose()
    expect(placeAt(ex.x, ex.z)?.enter ?? false).toBe(false)
    expect(placeAt(x0 + 200, z0)).toBe(null)
  })

  test('daylight gives the night and dusk the sky would, with no sky to draw', () => {
    for (const tod of [0, .2, .34, .6, .68, .75, .85, .95]) {
      const d = daylight(tod)
      expect(d.night).toBeCloseTo(sunAt(tod).night, 9)
      expect(d.twilight).toBeGreaterThanOrEqual(0)
      expect(d.twilight).toBeLessThanOrEqual(1)
    }
    expect(daylight(.34).night).toBeLessThan(.05)
    expect(daylight(.85).night).toBeGreaterThan(.95)
    expect(daylight(.34).twilight).toBeLessThan(daylight(.66).twilight)
  })
})

describe('the house as a place (homeworld.js)', () => {
  // (no browser: a canvas element is an EventTarget, the keys a set, frames come on a timer)
  globalThis.requestAnimationFrame ??= fn => setTimeout(fn, 0)
  globalThis.document ??= { pointerLockElement: null }
  let buildHomeWorld, HOME_FOV
  beforeAll(async () => ({ buildHomeWorld, HOME_FOV } = await import('../src/world/home/homeworld.js')))
  const build = async (more = {}) => {
    const states = [], sounds = [], el = new EventTarget()
    const place = await buildHomeWorld({ el, keys: { held: new Set(), fast: false }, quality: 'high', onState: st => states.push(st), onSound: n => sounds.push(n), ...more })
    return { place, states, sounds }
  }
  // one house for the tests that need nothing special of it (it takes seconds to build): as it was when it was new
  let shared = null
  const home = async () => {
    if (!shared) { const driven = []; shared = { ...await build({ onDrive: k => driven.push(k) }), driven }; shared.start = shared.place.keep() }
    shared.states.length = shared.sounds.length = 0
    shared.place.back(shared.start)
    return shared
  }
  afterAll(() => shared?.place.dispose())

  test('kept while the player was out on the map, it is as new to whoever comes in, with the vehicle that is there now', async () => {
    const { place } = await home(), start = place.keep()
    place.look(0, 0, 1, .2); place.back({ ...place.keep(), doors: [], blinds: !start.blinds })
    place.sleep()
    await place.again({ kind: 'supra', home: false })
    expect(place.keep()).toEqual(start)
    const seen = () => new Set(place.scene.children.filter(o => o.visible)), away = seen()
    await place.again({ kind: 'supra', home: true })
    expect([...seen()].filter(o => !away.has(o)).length).toBe(1)
  })

  test('its lens and HUD texts come with it', async () => {
    const { place, states } = await home()
    expect(place.fov).toBe(HOME_FOV)
    const st = states.at(-1)
    expect(st.sitting).toBe(null)
    expect(st.hint).toBeUndefined()
    // (nothing says that one can go out: one walks off the plot)
    expect(st.exit).toBeUndefined()
  })

  test("the game starts in the hammock, looking up at the roof; getting up one stands on the floor beside it", async () => {
    const { place } = await build({ start: 'hammock' }), camera = new THREE.PerspectiveCamera(), { hammock, house } = HOME_LAYOUT
    const { night, twilight, dir } = daylight(.7)
    place.update(0, .016, camera, { night, twilight, tod: .7, sun: dir, winterK: 0, weather: { mode: 'clear' } })
    expect(place.sitting).toBe('hammock')
    expect(Math.hypot(camera.position.x - hammock.x, camera.position.z - hammock.z)).toBeLessThan(.6)
    expect(camera.getWorldDirection(new THREE.Vector3()).y).toBeGreaterThan(.7)
    place.standUp()
    for (let i = 0; i < 200; i++) place.update(i * .016, .016, camera, { night, twilight, tod: .7, sun: dir, winterK: 0, weather: { mode: 'clear' } })
    const at = place.state()
    expect(at.sitting).toBe(null); expect(at.y).toBeCloseTo(house.floorY, 2)
    expect(Math.hypot(at.x - hammock.x, at.z - hammock.z)).toBeLessThan(1.85)
    // (free to walk off: nothing of the furniture round him)
    for (let i = 0; i < 5; i++) place.update(i * .016, .016, camera, { night, twilight, tod: .7, sun: dir, winterK: 0, weather: { mode: 'clear' } })
    expect(Math.hypot(place.state().x - at.x, place.state().z - at.z)).toBeLessThan(.01)
    place.dispose()
  })

  test('the front door is shut when one comes in, and E opens and shuts it', async () => {
    const { place, sounds } = await home(), door = place.scene.getObjectByName('home-door-front'), camera = new THREE.PerspectiveCamera(), { night, twilight, dir } = daylight(.34)
    const wait = () => { for (let i = 0; i < 60; i++) place.update(i / 60, 1 / 60, camera, { night, twilight, tod: .34, sun: dir, winterK: 0, weather: { mode: 'clear' } }) }
    const shut = door.rotation.y
    expect(Math.abs(shut)).toBeCloseTo(Math.PI / 2, 5)
    place.look(-1.5, 4.4, Math.PI)
    expect(place.interact()).toBe(true); wait()
    expect(door.rotation.y).toBeCloseTo(0, 5)
    place.interact(); wait()
    expect(door.rotation.y).toBeCloseTo(shut, 5); expect(sounds).toEqual(['doorOpen', 'doorShut'])
  })

  test('nothing of the side walls sticks out through the roof', async () => {
    const { place } = await home(), { house: h } = HOME_LAYOUT, tris = [], v = [0, 1, 2].map(() => new THREE.Vector3())
    place.scene.updateMatrixWorld(true)
    // (only the triangles by the eaves, where the rays go down: the house has hundreds of thousands)
    const by = (p, x) => Math.min(p[0].x, p[1].x, p[2].x) <= x + .02 && Math.max(p[0].x, p[1].x, p[2].x) >= x - .02
    place.scene.traverse(o => {
      if (!o.isMesh || o.material.transparent || !o.castShadow) return
      const P = o.geometry.attributes.position, I = o.geometry.index, n = (I ?? P).count
      for (let i = 0; i < n; i += 3) {
        v.forEach((p, k) => p.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld))
        if (by(v, h.x1) || by(v, -h.x1)) for (const p of v) tris.push(p.x, p.y, p.z)
      }
    })
    const eaves = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)))
    for (const side of [-1, 1]) for (const x of [h.x1 - .005, h.x1 + .015]) for (let z = h.z0 + .15; z < h.z1 - .1; z += .07) {
      const hit = new THREE.Raycaster(new THREE.Vector3(side * x, 4, z), new THREE.Vector3(0, -1, 0), 0, 4).intersectObject(eaves)[0]
      // (the roof's sheets there, or a seam on them)
      expect(hit.point.y).toBeLessThan(roofOver(x) + .08)
      expect(hit.point.y).toBeGreaterThan(roofOver(x) - .02)
    }
  })

  test('the blanket lies on top of the hammock, with no stripe of its cloth poking through', async () => {
    const { place } = await build(), { x, z, ry } = HOME_LAYOUT.hammock
    place.scene.updateMatrixWorld(true)
    const cloths = []; place.scene.traverse(o => { if (o.isMesh && o.geometry.attributes.color && Math.hypot(o.getWorldPosition(new THREE.Vector3()).x - x, o.getWorldPosition(new THREE.Vector3()).z - z) < .01) cloths.push(o) })
    const seen = new Set()
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 60; j++) {
      const u = (20.3 + 4.4 * i / 30) / 32 * 2 - 1, w = (j / 30 - 1) * .5, at = new THREE.Vector3(u * 1.02, 0, w).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry)
      const h = new THREE.Raycaster(new THREE.Vector3(x + at.x, 2.2, z + at.z), new THREE.Vector3(0, -1, 0), 0, 3).intersectObjects(cloths, false)[0]
      seen.add(h ? new THREE.Color().fromBufferAttribute(h.object.geometry.attributes.color, h.face.a).getHexString() : 'nothing')
    }
    expect([...seen]).toHaveLength(1); expect(seen.has('nothing')).toBe(false)
    place.dispose()
  })

  test('the sun shines into the garage through its roof window, and only there', async () => {
    const { place } = await home(), { garage: g } = HOME_LAYOUT, { t0, t1, z0, z1 } = g.window, { E, L, a } = garageSlope()
    place.scene.updateMatrixWorld(true)
    const up = new THREE.Vector3(0, 1, 0), mid = (g.x0 + g.x1) / 2
    const solid = []; place.scene.traverse(o => { if (o.isMesh && !o.material.transparent && o.castShadow) solid.push(o) })
    // (from the beams' height straight up: is there anything solid?)
    const roofed = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, g.h + .12, z), up, 0, 4).intersectObjects(solid, false).length > 0
    const at = t => mid - E + t * L * Math.cos(a)
    let open = 0, n = 0
    for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { n++; if (!roofed(at(t0 + (t1 - t0) * i / 6), z0 + (z1 - z0) * j / 6)) open++ }
    // (the trusses cross it)
    expect(open / n).toBeGreaterThan(.6)
    for (const z of [z0 - .6, z1 + .6]) expect(roofed(at((t0 + t1) / 2), z)).toBe(true)
    expect(roofed(2 * mid - at((t0 + t1) / 2), (z0 + z1) / 2)).toBe(true)
  })

  test('a car that is away is not there; the button in the garage brings the Supra back', async () => {
    const calls = [], { place, states } = await build({ car: { kind: 'supra', home: false }, onDrive: k => calls.push(k), onRecall: k => calls.push('recall ' + k) }), { supra, recall } = HOME_LAYOUT, car = place.scene.getObjectByName('home-supra')
    expect(car.visible).toBe(false)
    place.look(supra.x + 1.4, supra.z, Math.PI / 2)
    expect(place.interact()).toBe(false)
    const press = () => { place.look(recall.x - 1, recall.z, -Math.PI / 2); return place.interact() }
    expect(press()).toBe(true); expect(car.visible).toBe(true); expect(calls).toEqual(['recall supra'])
    // (home already: nothing to press for)
    expect(press()).toBe(false); expect(states.at(-1).promptId).not.toBe('recall')
    place.look(supra.x + 1.4, supra.z, Math.PI / 2)
    // (E or F gets in, and the prompt tells of both; F does nothing where there is no car)
    place.look(0, 0, 0); expect(place.getInOut()).toBe(false)
    place.look(supra.x + 1.4, supra.z, Math.PI / 2); place.update(2, .05, new THREE.PerspectiveCamera(), { sun: [0, .84, .54] })
    expect(states.at(-1)).toMatchObject({ prompt: 'Kör', keys: 'EF' })
    expect(place.getInOut()).toBe(true); expect(calls).toEqual(['recall supra', 'supra'])
    place.dispose()
  })

  test('the garden is heard, muffled indoors, with the hour and the weather outside', async () => {
    const { place } = await home()
    const out = { ...place.hear({ x: 0, z: -12 }, { night: .3, winter: 0, weather: { rain: .5, thunder: 0 }, autumn: 0 }) }
    const inside = { ...place.hear({ x: HOME_SPAWN.x, z: 0 }, { night: .3, winter: 0, weather: { rain: .5, thunder: 0 }, autumn: 0 }) }
    expect(inside.birds).toBeLessThan(out.birds)
    expect(inside.rain).toBeLessThan(out.rain)
    expect(out.night).toBe(.3)
    expect(out.sea).toBe(0)
  })

  test('in the hammock: no keys told, the way out of it after 10 seconds', async () => {
    const { place, states } = await home()
    const camera = new THREE.PerspectiveCamera(), lie = secs => { for (let t = 0; t < secs; t += .05) place.update(t, .05, camera, { sun: [0, .84, .54] }) }
    for (let visit = 0; visit < 2; visit++) {
      place.look(HOME_LAYOUT.hammock.x, HOME_LAYOUT.hammock.z)
      expect(place.interact()).toBe(true)
      lie(9.8)
      expect(states.at(-1)).toMatchObject({ sitting: 'hammock', prompt: null })
      lie(.4)
      expect(states.at(-1)).toMatchObject({ sitting: 'hammock', prompt: 'Res dig ur hängmattan' })
      expect(place.interact()).toBe(true)
      expect(states.at(-1).prompt).toBe(null)
      lie(3.1)
      expect(place.sitting).toBe(null)
    }
  })

  test('getting up from the hammock is seen: the eyes go smoothly from the cloth to standing, and E or keys meanwhile change nothing', async () => {
    const held = new Set(), { place } = await build({ start: 'hammock', keys: { held, fast: false } }), camera = new THREE.PerspectiveCamera(), { floorY } = HOME_LAYOUT.house
    const step = () => place.update(0, 1 / 60, camera, { sun: [0, .84, .54] }), was = new THREE.Vector3(), turn = new THREE.Quaternion()
    step()
    expect(place.interact()).toBe(true)
    held.add('fwd')
    let secs = 0, low = Infinity
    while (place.sitting && secs < 5) {
      was.copy(camera.position); turn.copy(camera.quaternion)
      if (secs > 1 && secs < 1.02) expect(place.interact()).toBe(true)
      step(); secs += 1 / 60
      expect(camera.position.distanceTo(was)).toBeLessThan(.04)
      expect(camera.quaternion.angleTo(turn)).toBeLessThan(.06)
      low = Math.min(low, camera.getWorldDirection(new THREE.Vector3()).y)
    }
    expect(secs).toBeGreaterThan(1.5); expect(secs).toBeLessThan(2.5)
    expect(low).toBeLessThan(-.4) // (a look at the floor on the way)
    held.clear(); was.copy(camera.position); step()
    // (no jump as the walker takes over)
    expect(camera.position.distanceTo(was)).toBeLessThan(.02)
    expect(camera.position.y).toBeCloseTo(floorY + 1.62, 1)
    place.dispose()
  })

  test('with reduced motion one stands beside the hammock at once', async () => {
    const { place } = await build({ start: 'hammock', reduce: true })
    expect(place.interact()).toBe(true)
    expect(place.sitting).toBe(null)
    place.dispose()
  })

  test('what one sits down on says so, and nothing says how to get up again: E does it', async () => {
    const { place, states } = await home(), camera = new THREE.PerspectiveCamera(), { swing, beanbags, loft, house: { floorY: F } } = HOME_LAYOUT
    const [bag] = beanbags
    for (const [id, x, z, yaw, y] of [['sofa', 2.1, 3, Math.PI / 2, F], ['toilet', -2.2, -2.75, Math.PI, F], ['bench', -2.4, -4, 0, F], ['stool', -3.35, 1.5, -Math.PI / 2, F], ['deckchair', -1.4, -7.05, Math.PI / 2, F], ['swing', swing.x, swing.z + 1.2, 0, 0], ['beanbag', bag.x + .7, bag.z, Math.PI / 2, loft.y]]) {
      const wait = () => { for (let t = 0; t < 12; t += .1) place.update(t, .1, camera, { sun: [0, .84, .54] }) }
      place.look(x, z, yaw, 0, y)
      place.update(1, .05, camera, { sun: [0, .84, .54] })
      expect(states.at(-1)).toMatchObject({ prompt: 'Sätt dig', promptId: id })
      const from = place.state()
      expect(place.interact()).toBe(true); wait()
      expect(states.at(-1)).toEqual({ sitting: id, prompt: null, promptId: 'stand' })
      expect(place.interact()).toBe(true); wait()
      const at = place.state()
      expect(at.sitting).toBe(null); expect(Math.hypot(at.x - from.x, at.z - from.z)).toBeLessThan(.05); expect(at.y).toBeCloseTo(from.y, 1)
    }
  })

  test('water is thrown on the sauna stove from inside the sauna only', async () => {
    const { place, sounds, states } = await home(), camera = new THREE.PerspectiveCamera(), { sauna, floorY = HOME_LAYOUT.house.floorY } = HOME_LAYOUT
    const { x, z } = sauna.kiuas, look = (at, to) => { place.look(at, to, Math.atan2(at - x, to - z), 0, floorY); place.update(1, .05, camera, { sun: [0, .84, .54] }) }
    // (in the bathroom, by the glass and in the doorway)
    for (const [at, to] of [[x, sauna.z1 + .4], [-3.2, sauna.z1 + .35], [-2.6, sauna.z1 + .1]]) {
      look(at, to)
      expect(states.at(-1).promptId).not.toBe('sauna'); place.interact(); place.standUp()
    }
    expect(sounds).not.toContain('loyly')
    look(-3.2, -4)
    expect(states.at(-1)).toMatchObject({ prompt: 'Basta', promptId: 'sauna' }); place.interact()
    expect(sounds).toContain('loyly')
  })

  test('the chimney ends well below the ridge, and over the roof it comes through', async () => {
    const { place } = await home(), { ridgeY } = HOME_LAYOUT.house, solid = []
    place.scene.updateMatrixWorld(true)
    place.scene.traverse(o => { if (o.isMesh && !o.material.transparent && o.castShadow) solid.push(o) })
    const top = new THREE.Raycaster(new THREE.Vector3(3.15, 12, .35), new THREE.Vector3(0, -1, 0)).intersectObjects(solid, false)[0].point.y
    expect(top).toBeLessThan(ridgeY - 1.5); expect(top).toBeGreaterThan(roofOver(3.15) + 1)
  })

  test('what opens and shuts says which of the two E does now, and no more', async () => {
    const { place, states } = await home(), { doors, hammock } = HOME_LAYOUT
    // (each looked at from a step inside)
    for (const [id, x, z, yaw, first] of [['frontdoor', -1.5, doors.front.z - 1, Math.PI, null], ['blinds', 1.85, 4.6, Math.PI, 'Stäng']]) {
      place.look(x, z, yaw)
      place.update(1, .05, new THREE.PerspectiveCamera(), { sun: [0, .84, .54] })
      expect(states.at(-1).promptId).toBe(id)
      const was = states.at(-1).prompt
      if (first) expect(was).toBe(first)
      expect(['Öppna', 'Stäng']).toContain(was)
      place.interact()
      expect(states.at(-1).prompt).toBe(was === 'Stäng' ? 'Öppna' : 'Stäng')
    }
    place.look(hammock.x, hammock.z)
    place.update(1, .05, new THREE.PerspectiveCamera(), { sun: [0, .84, .54] })
    expect(states.at(-1).prompt).toBe('Hängmatta')
  })

  test('its sun shadow follows the frame budget and the quality', async () => {
    const { place } = await build()
    const casters = place.scene.children.filter(o => o.isDirectionalLight && o.castShadow)
    expect(casters).toHaveLength(1)
    const [sun] = casters
    expect(sun.shadow.autoUpdate).toBe(false)
    expect(sun.shadow.mapSize.x).toBe(2048)
    // (drawn when the sun has moved, and every other frame while the swing swings, every fourth on a tight budget)
    const camera = new THREE.PerspectiveCamera(66, 1.5)
    const frame = at => { sun.shadow.needsUpdate = false; place.update(1, 1 / 60, camera, { sun: at }); return sun.shadow.needsUpdate }
    const drawn = n => { let k = 0; for (let i = 0; i < n; i++) if (frame([0, .84, .54])) k++; return k }
    expect(frame([0, .84, .54])).toBe(true)
    expect(frame([.5, .7, .5])).toBe(true)
    frame([0, .84, .54])
    place.look(HOME_LAYOUT.swing.x, HOME_LAYOUT.swing.z)
    expect(place.interact()).toBe(true)
    expect(place.sitting).toBe('swing')
    expect(drawn(8)).toBe(4)
    place.setBudget({ shadowEvery: 2, shadowSize: 2048, res: 1 })
    expect(sun.shadow.mapSize.x).toBe(1024)
    expect(drawn(8)).toBe(2)
    place.setQuality('low')
    frame([0, .84, .54])
    expect(drawn(8)).toBe(0)
    expect(frame([.5, .7, .5])).toBe(true)
    expect(sun.shadow.mapSize.x).toBe(512)
    place.setBudget({ shadowEvery: 1, shadowSize: 4096, res: 1 })
    place.setQuality('high')
    expect(sun.shadow.mapSize.x).toBe(2048)
    place.dispose()
  })

  // (the last two in the shared house: the car gone, and the house let go of)
  test('E at the car at home drives it off, once', async () => {
    const { place, driven } = await home(), at = HOME_LAYOUT.supra
    expect(place.scene.getObjectByName('home-supra').visible).toBe(true)
    expect(place.scene.getObjectByName('home-m5')).toBeUndefined()
    place.look(at.x + 1.4, at.z, Math.PI / 2)
    expect(place.interact()).toBe(true); expect(place.interact()).toBe(false)
    expect(driven).toEqual(['supra'])
  })

  test('the same visit follows the sky, snow cover and weather changes', async () => {
    const { place } = await home()
    const camera = new THREE.PerspectiveCamera()
    const sun = place.scene.children.find(o => o.isDirectionalLight && o.castShadow)
    const change = (tod, winterK, weather) => {
      const { night, twilight, dir } = daylight(tod)
      place.update(tod, .016, camera, { night, twilight, tod, sun: dir, winterK, weather })
    }
    change(.16, 0, { mode: 'clear' })
    const morning = sun.position.clone()
    expect(place.scene.fogNode).toBeTruthy()
    const haze = place.state().haze
    expect(sun.intensity).toBeGreaterThan(1)
    change(.56, 1, { mode: 'mist', mist: 1 })
    expect(morning.distanceTo(sun.position)).toBeGreaterThan(20)
    expect(place.state().haze).toBeGreaterThan(haze * 2)
    change(.85, 1, { mode: 'snow', snow: 1 })
    expect(place.state().dog.mode).toBe('sleep')
    // (the one light is the moon's by night: faint, and from the other side)
    expect(sun.intensity).toBeGreaterThan(0)
    expect(sun.intensity).toBeLessThan(1)
    expect(sun.color.b).toBeGreaterThan(sun.color.r)
    change(.34, 0, { mode: 'overcast', cloud: 1 })
    expect(sun.intensity).toBe(0)
    change(.34, 0, { mode: 'storm', cloud: 1, rain: 1, flash: .7 })
    expect(sun.intensity).toBeGreaterThan(0)
    place.dispose(); shared = null
    expect(place.scene.children).toHaveLength(0)
  })
})
