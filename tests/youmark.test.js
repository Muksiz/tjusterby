// Where the player is, shown on the map seen from above (src/world/youmark.js) and on the simple map (src/story/places.js):
// always in sight, clear of the panel, and at the right place; and the way out from home by car (src/story/drive.js)
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { markAt } from '../src/world/youmark.js'
import { freeRect } from '../src/world/view.js'
import { PLACES } from '../src/story/places.js'
import { HOME_SLOTS } from '../src/story/cars.js'
import { OIL_PARKED, START, homeAt } from '../src/story/drive.js'
import { MISSIONS, freshStory, levelsDone } from '../src/story/state.js'
import { RECT } from '../src/story/regions.js'
import { homeEntryAt, playerHomeSolids } from '../src/world/playerhome.js'
import { solidGrid } from '../src/world/walk.js'

// what stands out on the map as the game begins: only the vehicle the player has chosen
const OUT = { passat: HOME_SLOTS.passat }

const W = 1200, H = 800

describe('the marker on the map from above', () => {
  const free = freeRect(W, H)
  test('it stands on the place while that is in the picture', () => {
    expect(markAt({ x: 0, y: 0 }, W, H, free)).toEqual({ x: 600, y: 400, off: false })
    expect(markAt({ x: .5, y: .5 }, W, H, free)).toEqual({ x: 900, y: 200, off: false })
  })
  test('out of the picture it waits at the edge on the side the place is', () => {
    const right = markAt({ x: 5, y: 0 }, W, H, free), up = markAt({ x: 0, y: 9 }, W, H, free)
    expect(right.off && up.off).toBe(true)
    expect(right.x).toBeGreaterThan(W - 60); expect(right.y).toBeCloseTo(400); expect(up.y).toBeLessThan(60); expect(up.x).toBeCloseTo(600)
    // (behind the camera things project mirrored)
    expect(markAt({ x: 5, y: 0 }, W, H, free, true).x).toBeLessThan(60)
  })
  test('it is always inside the part no panel covers', () => {
    const open = freeRect(W, H, { left: 400 })
    for (let x = -4; x <= 4; x += .5) for (let y = -4; y <= 4; y += .5) for (const behind of [false, true]) {
      const m = markAt({ x, y }, W, H, open, behind)
      expect(m.x).toBeGreaterThan(400); expect(m.x).toBeLessThan(W); expect(m.y).toBeGreaterThan(0); expect(m.y).toBeLessThan(H)
    }
  })
})

test('the simple map knows where the house and the levels are', () => {
  for (const [id, at] of [['home', homeAt[0]], ['raffinaderi', MISSIONS.naste.at], ['simmaren', MISSIONS.simmaren.at]]) expect(Math.hypot(PLACES[id].at[0] - at[0], PLACES[id].at[1] - at[1]), id).toBeLessThan(40)
  for (const { at } of Object.values(PLACES)) if (at) { expect(at[0]).toBeGreaterThan(RECT.x0); expect(at[0]).toBeLessThan(RECT.x1); expect(at[1]).toBeGreaterThan(RECT.z0); expect(at[1]).toBeLessThan(RECT.z1) }
})

test('at home the cars stand by the garage, clear of its walls and of the front door', () => {
  const solids = solidGrid(playerHomeSolids())
  for (const { x, z, h } of Object.values(HOME_SLOTS)) {
    expect(Math.hypot(x - homeAt[0][0], z - homeAt[0][1])).toBeLessThan(15)
    expect(homeEntryAt(x, z).enter).toBe(false)
    for (const k of [-1.6, 0, 1.6]) expect(solids.hit(x + Math.cos(h) * k, z - Math.sin(h) * k, .8)).toBeFalsy()
  }
})

describe('out on the map (src/story/outside.js)', () => {
  // the guest over a map that only notes what is asked of it
  async function out(at, params = {}) {
    const { goOutside } = await import('../src/story/outside.js')
    const said = [], asked = [], world = {
      host(make) { this.guest = make({ scene: { add() {} }, emit: { add: () => ({}) }, ground: () => 0, board: () => 'main', renew() {} }) },
      enterWalk: (...a) => { asked.push(['walk', ...a]); return true }, driveCar: (...a) => { asked.push(['car', ...a]); return world.can },
      can: true, prepareCars() {}, setCars(c) { world.stand = c }, cars: () => world.stand, setBoat(b) { world.sea = b }, boat: () => world.sea, takeBoat: (...a) => { asked.push(['boat', ...a]); return !!world.sea }, walking: null, filming: false, wait: null, readyFor: board => { world.board = board; return world.wait },
    }
    const parentWas = globalThis.parent, windowWas = globalThis.window, locationWas = globalThis.location
    globalThis.window = {}; globalThis.parent = { postMessage: m => said.push(m) }; globalThis.location = { origin: '' }
    const o = goOutside(world, new URLSearchParams({ at, tod: '.34', ...params })), done = () => { globalThis.parent = parentWas; globalThis.window = windowWas; globalThis.location = locationWas }
    // (first person, as firstperson.js tells of it)
    const step = (mode, x = 0, z = 0) => world.guest.update(.25, { mode, carKind: 'passat', body: mode === 'walk' || mode === 'drive' || mode === 'crash' ? { x, y: 0, z, h: 1, driving: mode === 'drive' } : null, state: () => ({ mode, me: { x, z, yaw: 2 }, car: { h: 1 } }) })
    return { o, said, asked, step, done, world }
  }
  test('away from the cabin one comes out at the motor of its boat, and the page is told where it is left lying', async () => {
    const t = await out('bat', { boat: '{"x":1131,"z":1723,"h":3}' })
    try {
      expect(t.asked).toEqual([['boat', true]]); expect(t.world.sea).toEqual({ x: 1131, z: 1723, h: 3 })
      const at = v => t.world.guest.update(.25, { mode: 'boat', boat: { x: 900.2, z: 1700, h: 1, v }, body: { x: 900.2, y: 0, z: 1700, h: 1, driving: false }, state: () => ({ mode: 'boat', me: { x: 900.2, z: 1700, yaw: 1 } }) })
      for (let i = 0; i < 20; i++) at(9)
      expect(t.said.some(m => m.boat)).toBe(false)
      for (let i = 0; i < 20; i++) at(0)
      expect(t.said.findLast(m => m.boat).boat).toEqual({ x: 900, z: 1700, h: 1 })
    } finally { t.done() }
  })
  test('to Tycoon from home the map is seen from above, and first person begins before the house, by the car, not in it', async () => {
    const t = await out('hem', { cars: JSON.stringify(OUT) }), { x, z, yaw } = START.hem
    try {
      t.step(null)
      expect(t.asked).toEqual([]); expect(t.o.you()).toEqual({ x, z, board: 'main' })
      t.o.back(); expect(t.asked).toEqual([['walk', x, z, yaw]]); expect(t.said.some(m => m.go)).toBe(false)
    } finally { t.done() }
    // (nothing asks to go in again at once, and the car is close by, in the view)
    expect(homeEntryAt(x, z).near).toBe(false); expect(solidGrid(playerHomeSolids()).hit(x, z, .5)).toBeFalsy()
    const { passat } = t.world.stand, dx = passat.x - x, dz = passat.z - z, far = Math.hypot(dx, dz)
    expect(far).toBeGreaterThan(3); expect(far).toBeLessThan(10); expect((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / far).toBeGreaterThan(.9)
  })
  test('out by Lämna huset? one stands in the same spot at once, on foot, and the GPS leads nowhere', async () => {
    const t = await out('grind', { cars: JSON.stringify(OUT), done: '1' }), { x, z, yaw } = START.hem
    try { expect(t.asked).toEqual([['walk', x, z, yaw, true]]); t.world.keep = () => null; expect(t.o.keep().homeward).toBe(false) } finally { t.done() }
  })
  const CARS = { drive: 'passat', cars: JSON.stringify(OUT) }
  test('off by car, the marker is where the car stands, and pressed one sits in it again', async () => {
    const t = await out('hem', CARS)
    try {
      expect(t.asked).toEqual([['car', 'passat', true]]); expect(t.world.stand).toEqual(OUT)
      t.step('drive', 700, 900); t.step('leave'); t.step(null); t.asked.length = 0
      t.world.stand = { passat: { x: 703, z: 900, h: 1, board: 'main' } }
      expect(t.o.you()).toEqual({ x: 703, z: 900, board: 'main' })
      t.o.back(); expect(t.asked).toEqual([['car', 'passat']])
      t.step('walk', 710, 905); t.step(null); t.asked.length = 0
      t.o.back(); expect(t.asked).toEqual([['walk', 710, 905, 2]])
      expect(t.said.some(m => m.go)).toBe(false)
    } finally { t.done() }
  })
  test('a wrecked car does not end the outing, nor take the player from its wheel', async () => {
    const t = await out('hem', CARS)
    try {
      t.step('drive', 700, 900); t.step('crash', 700, 900); t.step('drive', 705, 903)
      expect(t.said.some(m => m.go)).toBe(false)
      t.step('crash', 700, 900); t.step('leave'); t.asked.length = 0
      t.o.back(); expect(t.asked).toEqual([['car', 'passat']])
    } finally { t.done() }
  })
  test('back down from the pause menu: first when the train is there, on the board the player is on, and never out of an ending', async () => {
    const t = await out('hal')
    try {
      t.step('walk', 710, 905); t.step(null); t.asked.length = 0
      let there; t.world.wait = new Promise(done => { there = done })
      t.o.back(); expect(t.asked).toEqual([]); expect(t.world.board).toBe('main')
      there(); await t.world.wait; expect(t.asked).toEqual([['walk', 710, 905, 2]])
      t.asked.length = 0; t.world.wait = null; t.world.filming = true
      t.o.back(); expect(t.asked).toEqual([]); expect(t.said.some(m => m.go)).toBe(false)
    } finally { t.done() }
  })
  test('going in tells where the cars were left, and so does going home when there is no way back down', async () => {
    const t = await out('hem', CARS)
    try {
      t.step('drive', 700, 900); t.world.can = false
      t.o.back(); expect(t.said.filter(m => m.go)).toEqual([expect.objectContaining({ go: 'home', cars: OUT })])
    } finally { t.done() }
  })
  test('while the clock runs the map keeps the hour itself, and the page is told where it has got to', async () => {
    const t = await out('hem', { done: '1', clock: '0.1,30', levels: 'raffinaderi' }); t.world.clock = () => ({ tod: .2, year: 90 })
    try {
      expect(t.world.guest.tod).toBeNull(); t.step(null); expect(t.said.at(-1)).toEqual({ ute: true, clock: { tod: .2, year: 90 }, seen: false })
      t.world.guest.travel('refinery'); expect(t.said.at(-1)).toMatchObject({ go: 'raffinaderi', clock: { tod: .2, year: 90 } })
    } finally { t.done() }
    const before = await out('hem'); try { expect(before.world.guest.tod).toBe(.34) } finally { before.done() }
  })
  test('pressed on the map, a level is travelled to once its mission is completed, and the car waits by it', async () => {
    const S = freshStory(); expect(levelsDone(S)).toEqual([])
    const before = await out('hem', { levels: levelsDone(S).join(',') })
    try {
      expect(before.world.guest.travels('refinery')).toBe(false)
      before.world.guest.travel('refinery'); expect(before.said.some(m => m.go)).toBe(false)
    } finally { before.done() }
    S.missions.naste.done = true; expect(levelsDone(S)).toEqual(['raffinaderi'])
    const params = { done: '1', levels: levelsDone(S).join(','), cars: JSON.stringify(OUT) }
    // (from home, off the wheel far away, and on foot from a car at the bottom of the sea)
    for (const start of [() => {}, t => { t.step('drive', 700, 900); t.step(null) }, t => { t.step('walk', 300, 300); t.step(null); t.world.stand = { passat: { x: 1, z: 2, h: 0, board: 'main', sunk: true } } }]) {
      const t = await out('hem', params)
      try {
        start(t); const { guest } = t.world
        for (const kind of ['swim', 'depot', 'toString']) { expect(guest.travels(kind), kind).toBe(false); guest.travel(kind) }
        t.world.filming = true; guest.travel('refinery'); expect(t.said.some(m => m.go)).toBe(false)
        t.world.filming = false; expect(guest.travels('refinery')).toBe(true)
        // (pressed twice, one goes once)
        guest.travel('refinery'); guest.travel('refinery')
        expect(t.said.filter(m => m.go)).toEqual([expect.objectContaining({ go: 'raffinaderi', by: 'port', cars: { passat: OIL_PARKED } })])
      } finally { t.done() }
    }
  })
})
