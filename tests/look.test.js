// Looking round the world for agents (scripts/look.js): the command line, places by name, the moves and the held camera.
import { test, expect, describe } from 'bun:test'
import { parseArgs, namedPlaces, findPlaces, coords, nextPose, roundPoses, worldPose } from '../scripts/lib/lookplan.js'
import { frameGate } from '../scripts/lib/lookframes.js'
import { SPOTS } from '../scripts/lib/lookspots.js'
import { HOME_BOUNDS } from '../src/world/home/homeplan.js'
import { ROOMS, roomAt } from '../src/world/bath/bathplan.js'
import { heldPose } from '../src/world/camera.js'
import { rayGround, WALKER } from '../src/world/walk.js'

const near = (a, b) => { for (const k in b) expect(a[k]).toBeCloseTo(b[k], 5) }

describe('the command line', () => {
  test('a place of several words, options with a space or =, negative numbers', () => {
    expect(parseArgs(['Borgå', 'torg', '--pitch', '-20', '--season=winter', '--stand'])).toEqual({ command: 'shot', target: 'Borgå torg', opts: { pitch: -20, season: 'winter', stand: true } })
    expect(parseArgs(['-12,40']).target).toBe('-12,40')
    expect(parseArgs(['find', 'bilt'])).toEqual({ command: 'find', target: 'bilt', opts: {} })
    expect(parseArgs([])).toEqual({ command: 'shot', target: null, opts: {} })
  })
  test('what it does not know is refused', () => {
    for (const a of [['--heding', '3'], ['--pitch', 'up'], ['--pitch'], ['--season', 'monsoon'], ['--time', '1.5'], ['--time', 'noon'], ['--size', 'big'], ['--around', '1'], ['--name', '../x'], ['--fov', '0']]) expect(() => parseArgs(a)).toThrow()
    expect(parseArgs(['--time', '.7']).opts.time).toBe('.7')
  })
})

describe('places', () => {
  const list = namedPlaces({ labels: [['Borgå', 1, 2, 'big']], sites: { refinery: [5, 6, 0] } }, { segs: {
    a: { street: 'Borgågatan', pts: [[0, 0, 0], [1, 1, 0]] }, b: { street: 'Borgågatan', pts: [[0, 0, 0], [7, 8, 0], [9, 9, 0]] }, c: { pts: [[0, 0, 0], [1, 1, 0]] },
  } })
  test('labels, sites and each street once', () => {
    expect(list.map(p => p.name)).toEqual(['Borgå', 'refinery', 'Borgågatan'])
    expect(list[2]).toMatchObject({ x: 7, z: 8 })
  })
  test('found without å or capitals, the whole name first', () => {
    expect(findPlaces([...list].reverse(), 'borga').map(p => p.name)).toEqual(['Borgå', 'Borgågatan'])
    expect(findPlaces(list, 'xyz')).toEqual([])
  })
  test('coordinates', () => {
    expect(coords('-1.5, 20')).toEqual({ x: -1.5, z: 20 })
    expect(coords('1,2,3')).toEqual({ x: 1, y: 2, z: 3 })
    for (const t of ['1', '1,', 'a,b', '1,2,3,4']) expect(coords(t)).toBeNull()
  })
})

describe('the moves', () => {
  test('nowhere yet: null; standing is at the eyes of the walker', () => {
    expect(nextPose(null, null, {})).toBeNull()
    expect(nextPose(null, { x: 1, z: 2 }, { stand: true })).toMatchObject({ x: 1, z: 2, dist: 0, up: WALKER.eye, pitch: 0 })
  })
  test('forward and right go the way it faces after the turn', () => {
    const p = nextPose(null, { x: 0, z: 0 }, { stand: true })
    near(nextPose(p, null, { forward: 10 }), { x: 0, z: -10 })
    near(nextPose(p, null, { turn: 90, forward: 10 }), { x: 10, z: 0, heading: 90 })
    near(nextPose(p, null, { right: 10 }), { x: 10, z: 0 })
    near(nextPose(p, null, { turn: -90 }), { heading: 270 })
  })
  test('the rest is kept when it stays, and starts over at a new place', () => {
    const p = nextPose(null, { x: 0, z: 0 }, { heading: 30, dist: 200, fov: 20 })
    expect(nextPose(p, null, { tilt: 10 })).toMatchObject({ heading: 30, dist: 200, fov: 20, pitch: -20 })
    expect(nextPose(p, { x: 5, z: 5 })).toMatchObject({ heading: 0, dist: 60 })
    expect(nextPose(p, null, { tilt: 500 }).pitch).toBe(89)
  })
  test('all the way round', () => {
    expect(roundPoses(nextPose(null, { x: 0, z: 0 }, { heading: 180 }), 4).map(p => p.heading)).toEqual([180, 270, 0, 90])
  })
})

describe('the held camera', () => {
  const flat = () => 2, held = (p, g = flat) => heldPose(p, g, (e, d, max) => rayGround(e, d, g, max))
  const from = (o, y = 2) => ({ ...worldPose(nextPose(null, { x: 0, z: 0 }, o)), y })
  test('standing, it looks the way it is told, up at the sky too', () => {
    const p = held(from({ stand: true, heading: 90 }, 3.35))
    near(p.eye, { x: 0, y: 3.35, z: 0 })
    expect(p.target.x).toBeGreaterThan(7); expect(p.target.z).toBeCloseTo(0, 5); expect(p.target.y).toBeCloseTo(3.35, 5)
    expect(held(from({ stand: true, pitch: 60 }, 3.35)).target.y).toBeGreaterThan(10)
  })
  test('the target is the ground it looks at', () => {
    const p = held(from({ stand: true, pitch: -45 }, 32))
    near(p.target, { x: 0, y: 2 }); expect(p.target.z).toBeCloseTo(-30, 1)
  })
  test('from further back it looks at the place, facing the heading', () => {
    const p = held(from({ heading: 90, pitch: -30, dist: 100 }))
    near(p.target, { x: 0, y: 2, z: 0 }); near(p.eye, { x: -100 * Math.cos(Math.PI / 6), y: 52, z: 0 })
  })
  test('never under the ground', () => {
    const hill = x => x < -20 ? 90 : 2
    expect(held(from({ heading: 90, dist: 60, pitch: 0 }), hill).eye.y).toBeGreaterThan(90)
    expect(held(from({ stand: true }, -50)).eye.y).toBeGreaterThan(2)
  })
})

describe('indoors', () => {
  test('every spot stands in its place, and every room of the simhall can be asked for', () => {
    for (const p of SPOTS.home) { expect(p.x).toBeGreaterThan(HOME_BOUNDS.x0); expect(p.x).toBeLessThan(HOME_BOUNDS.x1); expect(p.z).toBeGreaterThan(HOME_BOUNDS.z0); expect(p.z).toBeLessThan(HOME_BOUNDS.z1) }
    for (const [id, r] of Object.entries(ROOMS)) {
      const p = findPlaces(SPOTS.simhall, id)[0], q = findPlaces(SPOTS.simhall, r.name)[0]
      expect(roomAt(p.x, p.z, p.y + .6)?.id).toBe(p.room)
      expect(ROOMS[q.room].name).toBe(r.name)
    }
  })
  test('a view faces the way the simhall review has it', () => {
    const p = findPlaces(SPOTS.simhall, 'gang')[0]
    expect(p.heading).toBeCloseTo(270, 5)
  })
})

describe('the frames held between pictures (lookframes.js)', () => {
  // (a page with a loop as the game's, its screen's frames given by hand)
  const page = () => {
    const asked = [], errors = [], win = { requestAnimationFrame: f => asked.push(f), cancelAnimationFrame() {}, reportError: e => errors.push(e.message) }
    frameGate(win)
    const p = { win, errors, drawn: 0, screen(n = 1) { for (; n; n--) for (const f of asked.splice(0)) f(0) }, get asked() { return asked.length } }
    const loop = () => { win.requestAnimationFrame(loop); p.drawn++ }
    win.requestAnimationFrame(loop)
    return p
  }
  test('runs as any page until held, then asks the browser for nothing', () => {
    const p = page()
    p.screen(5); expect(p.drawn).toBe(5)
    p.win.__frames.hold(); p.screen(5)
    expect(p.drawn).toBe(5); expect(p.asked).toBe(0)
    p.win.__frames.run(); p.screen(3)
    expect(p.drawn).toBe(8)
  })
  test('steps that many frames and stands still again', async () => {
    const p = page()
    p.win.__frames.hold(); p.screen()
    let done = false
    const s = p.win.__frames.step(3).then(() => { done = true })
    p.screen(2); await Promise.resolve(); expect(done).toBe(false)
    p.screen(10); await s
    expect(p.drawn).toBe(3); expect(p.asked).toBe(0)
  })
  test('held and let go within a frame: still one frame at a time', () => {
    const p = page()
    p.win.__frames.hold(); p.win.__frames.run(); p.win.__frames.hold(); p.win.__frames.run()
    p.screen(4); expect(p.drawn).toBe(4)
  })
  test('a step is over when the page is held or run instead, and with nothing to draw', async () => {
    const p = page()
    const a = p.win.__frames.step(9); p.win.__frames.hold(); await a
    const b = p.win.__frames.step(9); p.win.__frames.run(); await b
    const asked = [], win = { requestAnimationFrame: f => asked.push(f) }
    frameGate(win)
    const c = win.__frames.step(2)
    for (let i = 0; i < 2; i++) for (const f of asked.splice(0)) f(0)
    await c
  })
  test('a cancelled callback is not called, and one that throws stops no other', () => {
    const p = page(), said = []
    p.win.requestAnimationFrame(() => { p.win.cancelAnimationFrame(k); throw new Error('oh') })
    const k = p.win.requestAnimationFrame(() => said.push('cancelled'))
    p.win.requestAnimationFrame(() => said.push('last'))
    p.screen()
    expect(said).toEqual(['last']); expect(p.errors).toEqual(['oh'])
  })
})
