// The player kept where they are when a setting loads the page again (story/resume.js): what is kept is taken up once, and
// the first-person places and the map outside put the player back as they were.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { RESUME, keepPlace, peekPlace, takePlace } from '../src/story/resume.js'
import { eraseAll } from '../src/story/state.js'
import { createNaste, freshNaste } from '../src/story/naste.js'
import { goOutside } from '../src/story/outside.js'
import { besideBed } from '../src/world/home/homeplan.js'
import { json, make, noop, over, run } from './resumeworlds.js'

const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i], get length() { return m.size } } }

describe('what is kept', () => {
  const places = { home: {}, ute: {} }
  test('is there for the next load only', () => {
    const s = store()
    expect(takePlace(s, places)).toBe(null)
    expect(keepPlace(s, { place: 'ute', at: { x: 1 } })).toBe(true)
    expect(peekPlace(s)).toBe('ute')
    expect(takePlace(s, places)).toEqual({ place: 'ute', at: { x: 1 } })
    expect(takePlace(s, places)).toBe(null); expect(peekPlace(s)).toBe(null)
  })
  test('is left alone when it is broken, or a place there is not', () => {
    const s = store()
    for (const v of ['{', 'null', '3', '{"place":"toString"}', '{}']) { s.setItem(RESUME, v); expect(takePlace(s, places)).toBe(null) }
    const none = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
    expect([keepPlace(none, {}), takePlace(none, places), peekPlace(none)]).toEqual([false, null, null])
  })
  test('goes with Återställ spelet', () => {
    const s = store()
    keepPlace(s, { place: 'ute' }); eraseAll(s)
    expect(takePlace(s, places)).toBe(null)
  })
})

describe('in the levels', () => {
  test('the refinery goes on at the step it was at, and otherwise begins again', () => {
    const kept = { ...freshNaste(), begun: true, step: 'tak', tried: true, photos: { skepp: 'x' }, bensa: 'hemma', cult: 'mote' }
    const M = createNaste(kept); M.begin(true)
    expect([kept.step, kept.tried, kept.cult, M.shut, M.barred]).toEqual(['tak', true, 'mote', true, false])
    M.begin()
    expect([kept.step, kept.tried, kept.cult]).toEqual(['in', false, 'mote'])
  })
})

describe('the places', () => {
  let home
  beforeAll(async () => { home = await make('../src/world/home/homeworld.js', 'buildHomeWorld') }, 60e3)
  afterAll(() => home.dispose())
  test('at home: on the loft, the doors as they were', () => {
    const { was } = over(home, w => { w.look(0, 4, 1, .2, 3); w.back({ ...w.keep(), doors: ['front'], blinds: true, wardrobe: true }) })
    expect(was.y).toBeGreaterThan(2)
    expect(home.keep()).toMatchObject({ doors: ['front'], blinds: true, wardrobe: true, sitting: null })
  })
  test('at home: in the hammock, in bed and on a seat, and up again from it', () => {
    for (const sitting of ['hammock', 'bed', 'sofa', 'swing']) {
      over(home, w => w.back({ ...w.keep(), x: 0, z: 3, sitting, yaw: .5, pitch: .1 }))
      expect(home.sitting).toBe(sitting)
      home.look(-1.5, 4, 0, 0, .3); expect(home.sitting).toBe(null)
    }
    home.back({ ...home.keep(), sitting: 'bed', yaw: Math.PI, pitch: .75 })
    expect(home.standUp()).toBe(true)
    run(home, 20); expect(home.sitting).toBe('bed')
    run(home, 60); expect(home.sitting).toBe(null)
    const at = besideBed(), st = home.state()
    expect(st.x).toBeCloseTo(at.x, 3); expect(st.z).toBeCloseTo(at.z, 3)
  })
  test('at home: E at the bed lies down, and the night is over once the head is on the pillow', async () => {
    let slept = 0
    const bed = { may: true, onSleep: () => slept++ }, bedside = w => w.look(1.1, -4.2, -Math.PI / 2, -.4, .3)
    const w = await make('../src/world/home/homeworld.js', 'buildHomeWorld', { bed })
    bedside(w); expect(w.interact()).toBe(true)
    run(w, 30); expect([w.sitting, slept]).toEqual(['bed', 0])
    // (E on the way down changes nothing)
    w.interact(); run(w, 90); expect([w.sitting, slept]).toEqual(['bed', 1])
    expect(w.state().pitch).toBeCloseTo(.75, 3)
    w.interact(); run(w, 90); expect([w.sitting, slept]).toEqual([null, 1])
    // (put somewhere else halfway: nothing of it is left)
    bedside(w); w.interact(); run(w, 30); w.look(-1.5, 4, 0, 0, .3); run(w, 120)
    expect([w.sitting, slept]).toEqual([null, 1]); expect(w.state().x).toBeCloseTo(-1.5, 3)
    w.dispose()
    const still = await make('../src/world/home/homeworld.js', 'buildHomeWorld', { bed, reduce: true })
    bedside(still); still.interact(); expect([still.sitting, slept]).toEqual(['bed', 2])
    still.dispose()
  }, 60e3)
  test('in the cottage', async () => {
    const w = await make('../src/world/cabin/cabinworld.js', 'buildCabinWorld')
    over(w, w => w.look(-3, 0, 2, .1, 1)); w.dispose()
  }, 60e3)
  test('in the data center', async () => {
    const w = await make('../src/world/datacenter/datacenterworld.js', 'buildDatacenterWorld')
    const { was } = over(w, w => { const [id, q] = Object.entries(w.plan.rooms).find(([k, q]) => q.car && k); w.back({ ...w.keep(), room: id, x: (q.box[0] + q.box[1]) / 2, z: (q.box[2] + q.box[3]) / 2, y: q.y, turned: true, loops: 2, found: false }) })
    expect(w.state().id).toBe(was.id); expect(w.keep()).toMatchObject({ turned: true, loops: 2 })
    w.dispose()
  }, 60e3)
})

describe('out on the map', () => {
  const world = (putBack = async () => true) => {
    const W = { log: [], at: { board: 'main', fp: { mode: 'walk', x: 5, y: 1, z: 6 }, view: {} } }
    return Object.assign(W, { host() {}, setBoat(b) { W.sea = b }, boat: () => W.sea, prepareCars: () => null, setCars: c => { W.set = c }, cars: () => ({ m5: null, supra: { x: 1, z: 2, h: 3, board: 'main' } }), driveCar: (...a) => { W.log.push(['drive', ...a]); return true }, enterWalk: (...a) => { W.log.push(['walk', ...a]); return true }, keep: () => W.at, putBack: a => { W.log.push(['back', a]); return putBack() } })
  }
  test('the frame tells where the player is, and the next one puts them there, with the cars and the hour', async () => {
    const a = world(), o = goOutside(a, new URLSearchParams({ at: 'hal', tod: '0.6', boat: '{"x":1,"z":2,"h":3}' })), kept = json(o.keep())
    const b = world(), next = goOutside(b, new URLSearchParams({ at: 'hem', tod: '.3', drive: 'supra', kept: JSON.stringify(kept) }))
    await next.ready
    expect(b.log).toEqual([['back', a.at]]); expect(b.set).toEqual(kept.cars); expect(b.sea).toEqual({ x: 1, z: 2, h: 3 })
    expect(next.keep()).toMatchObject({ tod: .6, me: kept.me, homeward: false })
  })
  test('where that cannot be, one comes out as usual', async () => {
    const error = console.error; console.error = noop
    try {
      for (const fails of [async () => false, async () => { throw new Error('no') }]) {
        const a = world(fails), o = goOutside(a, new URLSearchParams({ at: 'hal', kept: JSON.stringify({ at: { board: 'main' } }) }))
        await o.ready
        expect(a.log.map(l => l[0])).toEqual(['back', 'walk'])
      }
    } finally { console.error = error }
  })
  test("one of Näste's becomes the player's as it is driven into Tjusterby, and the Supra stands out no longer", async () => {
    const was = ['window', 'parent', 'location'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), said = []
    const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })
    put('window', globalThis); put('location', { origin: 'x' }); put('parent', { postMessage: m => said.push(m) })
    try {
      const a = world(), cars = { supra: { x: 860, z: 1745, h: 0, board: 'main' }, van: { x: 753, z: 1552, h: 3, board: 'main' } }, prepared = []
      let guest
      Object.assign(a, { prepareCars: k => { prepared.push(...k); return Promise.resolve() }, setCars: c => { a.set = c }, cars: () => a.set, host: make => { guest = make({ scene: { add() {} }, emit: { add: () => ({}) }, ground: () => 0, board: () => 'main', map: () => null }) } })
      const o = goOutside(a, new URLSearchParams({ at: 'port', done: '1', drive: 'van', mine: 'supra', cars: JSON.stringify(cars) }))
      await o.ready
      expect(prepared).toEqual(['supra', 'van']); expect(a.set).toEqual(cars); expect(a.log).toEqual([['drive', 'van', true]])
      const drive = (x, z) => guest.update(.1, { body: { x, z }, mode: 'drive', carKind: 'van', driven: null, state: () => ({ mode: 'drive', car: { h: 0 } }) }), arrived = () => said.filter(m => m.arrived)
      drive(800, 1000); expect(arrived()).toEqual([]); expect(o.keep().mine).toBe('supra')
      drive(910, 560); drive(910, 550)
      expect(arrived()).toMatchObject([{ arrived: 'van' }]); expect(Object.keys(a.set)).toEqual(['van']); expect(o.keep().mine).toBe('van')
    } finally { for (const [k, d] of was) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k] }
  })
})
