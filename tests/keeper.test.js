// The house and the map outside kept loaded while the player goes between the two (src/story/keeper.js), the map's frame
// put to sleep, woken and built ahead (src/story/outing.js), and what either side is told as the player is back.
import '../scripts/lib/canvas-stub.js'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { createKeeper, roomForBoth } from '../src/story/keeper.js'
import { createFrame, outingKey, outingQuery } from '../src/story/outing.js'
import { createGps } from '../src/story/gps.js'
import { goOutside } from '../src/story/outside.js'
import { START } from '../src/story/drive.js'
import { freshStory, wake } from '../src/story/state.js'
import { createPlaceSwitch } from '../src/world/fpplaces.js'

const world = (name, log) => ({ name, sleep() { log.push(`${name} sleeps`) }, again() { log.push(`${name} again`) }, dispose() { log.push(`${name} gone`) } })

describe('the worlds kept (keeper.js)', () => {
  test('the house and the map wait for each other, and for nowhere else', () => {
    const log = [], k = createKeeper(), home = world('home', log), ute = world('ute', log)
    expect(k.keep('home', home, 'a', 'ute')).toBe(true)
    expect(k.keep('ute', ute, 'b', 'raffinaderi')).toBe(false)
    expect(k.keep('raffinaderi', world('oil', log), 'c', 'home')).toBe(false)
    expect(log).toEqual(['home sleeps'])
    expect(k.take('home', 'a')).toBe(home)
    // (the caller's now)
    expect(k.has('home')).toBe(false)
  })
  test('one built from something else is let go of, not used', () => {
    const log = [], k = createKeeper()
    k.keep('ute', world('ute', log), 'locked', 'home')
    expect(k.fits('ute', 'locked')).toBe(true)
    expect(k.fits('ute', 'open')).toBe(false)
    expect(k.take('ute', 'open')).toBe(null)
    expect(log).toEqual(['ute sleeps', 'ute gone'])
  })
  test('nothing is kept where there is no room, nor one that cannot be put to sleep', () => {
    const log = [], error = console.error
    expect(createKeeper({ may: () => false }).keep('home', world('home', log), 'a', 'ute')).toBe(false)
    console.error = () => {}
    try { expect(createKeeper().keep('home', { sleep() { throw new Error('no') } }, 'a', 'ute')).toBe(false) } finally { console.error = error }
    expect(log).toEqual([])
    expect(roomForBoth({ coarse: false, memory: undefined })).toBe(true)
    expect(roomForBoth({ coarse: false, memory: 8 })).toBe(true)
    expect(roomForBoth({ coarse: false, memory: 4 })).toBe(false)
    expect(roomForBoth({ coarse: true })).toBe(false)
  })
})

describe('the switch with a keeper (fpplaces.js)', () => {
  function rig() {
    const log = [], k = createKeeper(), id = { home: 1, ute: 1, oil: 1 }, loaded = new Set()
    const sw = createPlaceSwitch(Object.fromEntries(Object.keys(id).map(i => [i, { entering: i }])), {
      cover() {}, uncover() {}, mapOff() {}, mapOn() {}, prepare() {}, show() {}, hide() {}, settle() {},
      keep: (p, was, to) => k.keep(was, p, '', to),
      build(to) {
        if (to === 'oil') { k.clear(); expect([...loaded]).toEqual([]) }
        const p = k.take(to, '')
        if (p) { p.again(); return p }
        loaded.add(to); log.push(`${to} built`)
        const w = world(to, log)
        return { ...w, dispose() { loaded.delete(to); w.dispose() } }
      },
    })
    return { sw, log, loaded }
  }
  test('to and fro each is built once; a level is entered with both let go of', async () => {
    const { sw, log, loaded } = rig()
    for (const to of ['home', 'ute', 'home', 'ute']) await sw.enter(to)
    expect(log).toEqual(['home built', 'home sleeps', 'ute built', 'ute sleeps', 'home again', 'home sleeps', 'ute again'])
    log.length = 0
    await sw.enter('oil')
    expect(log).toEqual(['ute gone', 'home gone', 'oil built'])
    expect([...loaded]).toEqual(['oil'])
    await sw.enter('home')
    expect([...loaded]).toEqual(['home'])
  })
})

describe("the map's frame (outing.js)", () => {
  const was = {}, NAMES = ['window', 'document', 'location', 'addEventListener', 'removeEventListener']
  let hears, frame
  beforeEach(() => {
    for (const n of NAMES) was[n] = Object.getOwnPropertyDescriptor(globalThis, n)
    hears = new Set()
    const put = (n, value) => Object.defineProperty(globalThis, n, { value, configurable: true, writable: true })
    put('window', { focus() {} }); put('location', { origin: 'x' })
    put('addEventListener', (t, f) => hears.add(f)); put('removeEventListener', (t, f) => hears.delete(f))
    put('document', { createElement() { const sent = []; return frame = { dataset: {}, style: {}, sent, contentWindow: { postMessage: m => sent.push(m), focus() {} }, focus() {}, blur() {}, remove() { frame.removed = true } } } })
  })
  afterEach(() => { for (const n of NAMES) if (was[n]) Object.defineProperty(globalThis, n, was[n]); else delete globalThis[n] })
  const say = m => { for (const f of hears) f({ source: frame.contentWindow, origin: 'x', data: { ute: true, ...m } }) }
  const open = more => { const told = [], S = freshStory(); return { told, S, ...createFrame({ box: { append() {} }, S, at: 'hem', dev: false, tell: ({ ute: _u, ...m }) => told.push(m), ...more }) } }

  test('asleep it is hidden, stands still and is not listened to; again, it is told how the player comes out', async () => {
    const { place, ready, told, S } = open()
    say({ ready: true }); await ready
    say({ walking: 'walk' })
    place.sleep()
    say({ walking: null }); say({ tod: .9 })
    expect(told).toEqual([{ walking: 'walk' }])
    expect(frame.style.visibility).toBe('hidden')
    expect(frame.sent).toEqual([{ story: 'pause', esc: 0 }])
    S.tod = .5; S.missions.simmaren.out = true; S.prizes = 500
    const back = place.again({ at: 'grind', drive: 'supra' })
    await Promise.resolve()
    const { story, q } = frame.sent.at(-1), params = new URLSearchParams(q)
    expect(story).toBe('again')
    expect([params.get('at'), params.get('drive'), params.get('swim'), params.get('prizes')]).toEqual(['grind', 'supra', '1', '500'])
    say({ tod: .5 }); say({ woken: true })
    expect(await back).toBe(true)
    expect(frame.style.visibility).toBe('')
    expect(told.at(-1)).toEqual({ tod: .5 })
  })
  test('one that cannot go on says so', async () => {
    const { place, ready } = open()
    say({ ready: true }); await ready
    place.sleep()
    const back = place.again({ at: 'hem' })
    await Promise.resolve()
    say({ woken: false })
    expect(await back).toBe(false)
  })
  test('built ahead: unseen and at the pace it is given; gone out to before it is done, all of each frame is its own', async () => {
    const { place, told } = open({ ahead: true }), pct = []
    expect(new URLSearchParams(frame.src.split('?')[1]).has('ahead')).toBe(true)
    expect(frame.style.visibility).toBe('hidden')
    place.pace(4); say({ progress: .4 })
    const back = place.again({ at: 'hem', progress: p => pct.push(p) })
    expect(frame.sent).toEqual([{ story: 'pace', ms: 4 }, { story: 'pace', ms: Infinity }])
    say({ progress: .7 }); say({ tod: .1 }); say({ ready: true })
    await new Promise(r => setTimeout(r)); say({ woken: true })
    expect(await back).toBe(true)
    expect(pct).toEqual([.4, .7])
    expect(frame.style.visibility).toBe('')
    expect(told.filter(m => m.ready)).toEqual([])
  })
  test('let go of or failed while it is built, nothing waits for it', async () => {
    const a = open({ ahead: true })
    say({ failed: true })
    await expect(a.ready).rejects.toThrow()
    expect(frame.removed).toBe(true); expect(hears.size).toBe(0)
  })
  test('the map is built anew when what it is made of has changed, and only then', () => {
    const S = freshStory(), key = outingKey(S, false)
    S.tod = .7; S.missions.naste.seen = true; S.garage.chosen = 'm5'
    expect(outingKey(S, false)).toBe(key)
    expect(outingKey(S, true)).not.toBe(key)
    S.missions.naste.done = true; wake(S)
    expect(outingKey(S, false)).not.toBe(key)
    // (the clock goes on without that)
    const on = outingKey(S, false); S.clock.tod = .6; S.clock.year = 99
    expect(outingKey(S, false)).toBe(on)
    expect(outingQuery({ S, at: 'hem', dev: false }).get('clock')).toBe('{"tod":0.6,"year":99}')
    // (on the camera's way to the map the sky is clear, whatever it was before)
    S.clock.front = { time: 5, t: 20, duration: 60 }
    expect(JSON.parse(outingQuery({ S, at: 'hem', dev: false }).get('clock')).front).toBeTruthy()
    expect(JSON.parse(outingQuery({ S, at: 'hem', come: 'glide', dev: false }).get('clock'))).toEqual({ tod: .6, year: 99 })
  })
})

test('out again on the same map: the clock and the boat as they are by now, and the one before it takes its things along', async () => {
  const things = new Set(), smoke = new Set(), clocks = [], boats = []
  const W = { setClock: c => clocks.push(c), setBoat: b => boats.push(b), boat: () => boats.at(-1), host(make) { W.guest = make({ scene: { add: o => things.add(o), remove: o => things.delete(o) }, emit: { add: e => { smoke.add(e); return e }, remove: e => smoke.delete(e) }, ground: () => 0, board: () => 'main', map: () => null }) }, prepareCars: () => null, setCars: c => { W.at = c }, cars: () => W.at, enterWalk() {}, driveCar() {} }
  const first = goOutside(W, new URLSearchParams({ at: 'hem', clock: '{"tod":0.2,"year":10}' })), old = W.guest
  const n = [things.size, smoke.size]
  expect(n[0]).toBeGreaterThan(0); expect(n[1]).toBeGreaterThan(0)
  first.dispose()
  goOutside(W, new URLSearchParams({ at: 'hem', clock: '{"tod":0.4,"year":500}', boat: '{"x":1,"z":2,"h":3}' }))
  expect([things.size, smoke.size]).toEqual(n)
  expect(clocks).toEqual([{ tod: .2, year: 10 }, { tod: .4, year: 500 }])
  // (the boat got since then lies there too)
  expect(boats).toEqual([null, { x: 1, z: 2, h: 3 }])
  expect(old.placeAt(START.hal.x, START.hal.z)).toBeNull()
})

test('the night after the first mission: the map keeps the hour it was told until the player has slept, unless the hour is held', () => {
  let guest = null, held = false
  const W = { setClock() {}, setBoat() {}, boat: () => null, prepareCars: () => null, setCars() {}, cars: () => ({}), enterWalk: () => true, host(make) { guest = make({ scene: { add() {}, remove() {} }, emit: { add: () => ({}), remove() {} }, ground: () => 0, board: () => 'main' }) } }
  const hour = night => { goOutside(W, new URLSearchParams({ at: 'hal', clock: '{"tod":0.85,"year":10}', night }), () => held); return guest.tod }
  expect(hour('0')).toBeNull(); expect(hour('1')).toBe(.85)
  held = true; expect(hour('1')).toBeNull()
})

test("the car's GPS goes with the time out it was made for", () => {
  const had = globalThis.ResizeObserver, make = document.createElement, watched = new Set(), box = new Set()
  globalThis.ResizeObserver = class { observe(o) { watched.add(o); this.o = o } disconnect() { watched.delete(this.o) } }
  document.createElement = (...a) => Object.assign(make(...a), { setAttribute() {}, remove() { box.delete(this) } })
  try {
    const gps = createGps({ append: c => box.add(c) }, { roads: [], lanes: [], ways: { roads: [] } })
    expect([box.size, watched.size]).toEqual([1, 1])
    gps.dispose()
    expect([box.size, watched.size]).toEqual([0, 0])
  } finally { globalThis.ResizeObserver = had; document.createElement = make }
})
