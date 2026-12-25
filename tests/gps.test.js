// The GPS in the player's car: the way along the roads (src/world/gpsroute.js) on the real map, and what its picture holds
// (src/story/gps.js)
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'
import { HOME_SLOTS } from '../src/story/cars.js'
import { HOLE, START } from '../src/story/drive.js'
import { LOW, TILE, heldIn, tilesFor } from '../src/story/gps.js'
import { NEW, ON, createGuide, round, stretch } from '../src/world/gpsroute.js'
import { motorwayOf } from '../src/world/motorway.js'
import { nearOn, planner, pointOn, smallStreets } from '../src/world/ways.js'

const HOME = HOME_SLOTS.supra
let L, guide, motorway, hall
const fresh = () => createGuide({ ways, motorway })
let ways
beforeAll(() => {
  const M = mainMap(); mainRoutes(M); L = M.L
  motorway = motorwayOf(L.roads)
  ways = planner(L.net.graph, { weight: smallStreets(L.roads, M.N), ok: r => r.kind !== 'e18' && !M.cutIds.has(r.id), motorway })
  hall = START.simhall; guide = fresh()
})
afterAll(restoreMap)

const last = p => p.at(-1), gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// how far the way strays from the roads as drawn, and its longest step
const strays = pts => Math.max(...pts.map(p => Math.min(...L.roads.map(r => nearOn({ line: r.line, s: r.s ?? r.line.map((_, i) => i) }, ...p).d))))
const steps = pts => Math.max(...pts.slice(1).map((p, i) => gap(p, pts[i])))

test('the way from home to the hole and to the simhall is one line along the roads', () => {
  for (const to of [HOLE, hall]) {
    const w = guide.plan(HOME, to)
    expect(gap(w.pts[0], [HOME.x, HOME.z])).toBeLessThan(25)
    expect(gap(last(w.pts), [to.x, to.z])).toBeLessThan(25)
    expect(steps(w.pts)).toBeLessThan(40)
    // (a roundabout's ring is beside its streets)
    expect(strays(w.pts.filter((_, i) => i % 7 === 0))).toBeLessThan(16)
    expect(w.len).toBeGreaterThan(gap([HOME.x, HOME.z], [to.x, to.z])); expect(w.len).toBeLessThan(3 * gap([HOME.x, HOME.z], [to.x, to.z]))
  }
})

test('driven along, the way gets shorter and is never worked out again', () => {
  const g = fresh(), w = g.plan(HOME, HOLE); let pts = null, from = -1
  for (let s = 0; s < w.len - 40; s += 15) {
    const [x, z] = pointOn({ line: w.pts, s: w.s, len: w.len }, s), v = g.step(1, { x, z, h: 0 }, HOLE)
    expect(v.off).toBe(false); expect(v.pts).toBe(pts ??= v.pts); expect(v.from).toBeGreaterThan(from); from = v.from
  }
  expect(g.step(1, { x: HOLE.x, z: HOLE.z + 8, h: 0 }, HOLE)).toBeNull()
})

test('off in the fields it leads back to the road, and by another road it finds a new way', () => {
  const g = fresh(), at = (x, z) => g.step(1, { x, z, h: 0 }, HOLE), w = g.plan(HOME, HOLE), first = at(HOME.x, HOME.z).pts
  const line = { line: w.pts, s: w.s, len: w.len }, p = pointOn(line, 700), q = pointOn(line, 702), d = gap(p, q)
  // (beside the way: the same line, from the spot on the road nearest)
  const v = at(p[0] - (q[1] - p[1]) / d * 18, p[1] + (q[0] - p[0]) / d * 18)
  expect(v.off).toBe(true); expect(v.pts).toBe(first); expect(gap(v.at, p)).toBeLessThan(25)
  // (in Borgå)
  const n = at(hall.x, hall.z)
  expect(n.pts).not.toBe(first); expect(gap(n.at, [hall.x, hall.z])).toBeLessThan(ON + NEW)
  // another goal, another way at once
  expect(gap(last(g.step(0, HOME, hall).pts), [hall.x, hall.z])).toBeLessThan(25)
})

test('a car standing still off its way is thought about once', () => {
  let asked = 0
  const g = createGuide({ ways: { ...ways, roads: ways.roads, snap: (...a) => { asked++; return ways.snap(...a) } }, motorway })
  g.step(.1, HOME, HOLE); const v = g.step(1, { x: hall.x, z: hall.z, h: 0 }, HOLE).pts, n = asked
  for (let i = 0; i < 9; i++) expect(g.step(1, { x: hall.x, z: hall.z, h: 0 }, HOLE).pts).toBe(v)
  expect(asked).toBe(n)
})

test('on the motorway it goes on the way the car is going, to an exit, and by the ramp', () => {
  const M = motorway.lines.sort((a, b) => b.len - a.len)[0]; let found = 0
  for (const dir of [1, -1]) for (const k of [.3, .5, .7]) {
    const s = M.len * k, a = pointOn(M, s), b = pointOn(M, s + dir * 3), h = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), l = gap(a, b)
    const car = { x: a[0] - (b[1] - a[1]) / l * 5.3, z: a[1] + (b[0] - a[0]) / l * 5.3, h }
    const w = guide.plan(car, HOLE), ahead = motorway.ramps.some(r => !r.on && r.M === M && r.dir === dir && (r.m - s) * dir > 0)
    if (!ahead) { expect(w).toBeNull(); continue }
    found++
    const i = w.s.findIndex(v => v > 30)
    expect((w.pts[i][0] - a[0]) * (b[0] - a[0]) + (w.pts[i][1] - a[1]) * (b[1] - a[1])).toBeGreaterThan(0)
    expect(steps(w.pts)).toBeLessThan(60); expect(gap(last(w.pts), [HOLE.x, HOLE.z])).toBeLessThan(25)
  }
  expect(found).toBeGreaterThan(1)
})

test('a street is taken either way, and a roundabout against the clock', () => {
  const r = { line: [[0, 0], [10, 0], [20, 0]], s: [0, 10, 20], len: 20 }
  expect(stretch(r, 5, 15)).toEqual([[5, 0], [10, 0], [15, 0]]); expect(stretch(r, 15, 5)).toEqual([[15, 0], [10, 0], [5, 0]])
  // in from the south (z over 0) and out to the west: three quarters round, by the east first
  const p = round({ at: [0, 0], ro: 11, ri: 9 }, [0, 10], [-10, 0])
  expect(p.some(([x]) => x > 9.5)).toBe(true); expect(p.some(([, z]) => z < -9.5)).toBe(true); expect(last(p)[0]).toBeCloseTo(-10)
})

test('the picture has every square it shows, and the goal on its edge when it is farther off', () => {
  const list = tilesFor(300, 300, 150), has = (x, z) => list.some(([i, j]) => i === Math.floor(x / TILE) && j === Math.floor(z / TILE))
  for (let a = 0; a < 6.3; a += .1) for (const r of [0, 70, 149]) expect(has(300 + Math.cos(a) * r, 300 + Math.sin(a) * r)).toBe(true)
  const size = { w: 240, h: 180 }
  expect(heldIn(20, -30, size)).toEqual([20, -30, false])
  for (const [x, y] of [[900, -10], [-900, 400], [0, -2000], [3, 800]]) {
    const [u, v, far] = heldIn(x, y, size)
    expect(far).toBe(true); expect(Math.abs(u)).toBeLessThan(120); expect(v).toBeGreaterThan(-180 * LOW); expect(v).toBeLessThan(180 * (1 - LOW)); expect(u * y).toBeCloseTo(v * x)
  }
})
