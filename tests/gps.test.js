// The GPS in the player's car: the way along the roads (src/world/gpsroute.js) on the real map, and what its picture holds
// (src/story/gps.js)
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'
import { HOME_SLOTS } from '../src/story/cars.js'
import { HOLE, START } from '../src/story/drive.js'
import { TILE, tilesFor } from '../src/story/gps.js'
import { BACK, LEFT, LOST, createGuide, round, stretch } from '../src/world/gpsroute.js'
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

test('it leads round every roundabout, not over its island', () => {
  let n = 0
  for (const { ring } of L.net.graph.nodes) if (ring) for (let k = 0; k < 8; k++) for (const turn of [2, 3, 4]) {
    const at = a => ({ x: ring.at[0] + Math.cos(a) * 80, z: ring.at[1] + Math.sin(a) * 80 }), a = k * Math.PI / 4
    const w = guide.plan({ ...at(a), h: 0 }, at(a + turn * Math.PI / 4))
    if (!w) continue
    for (let s = 0; s < w.len; s++) { const d = gap(pointOn({ line: w.pts, s: w.s, len: w.len }, s), ring.at); if (d < ring.ro) n++; expect(d).toBeGreaterThan(ring.ri) }
  }
  expect(n).toBeGreaterThan(0)
})

test('driven along, the way gets shorter and is never worked out again', () => {
  const g = fresh(), w = g.plan(HOME, HOLE); let pts = null, from = -1
  for (let s = 0; s < w.len - 40; s += 15) {
    const [x, z] = pointOn({ line: w.pts, s: w.s, len: w.len }, s), v = g.step(1, { x, z, h: 0 }, HOLE)
    expect(v.off).toBe(false); expect(v.pts).toBe(pts ??= v.pts); expect(v.from).toBeGreaterThan(from); from = v.from
  }
  // there: the map without a way, whether or not the goal is taken away and given back, until one has left the place
  const near = d => g.step(1, { x: HOLE.x, z: HOLE.z + d, h: 0 }, HOLE)
  expect(near(15)).toMatchObject({ pts: null, lost: false })
  expect(g.step(1, { x: HOLE.x, z: HOLE.z + 15, h: 0 }, null)).toMatchObject({ pts: null, lost: false })
  for (const d of [15, 60, LEFT - 5]) expect(near(d).pts).toBeNull()
  // (then the same way as before, not another one)
  expect(near(LEFT + 5).pts).toBe(pts)
})

test('a little off it leads back to the road; far off there is no GPS, until the car is near the same way again', () => {
  const g = fresh(), at = (x, z) => ({ ...g.step(1, { x, z, h: 0 }, HOLE) }), w = g.plan(HOME, HOLE), first = at(HOME.x, HOME.z).pts
  const line = { line: w.pts, s: w.s, len: w.len }, p = pointOn(line, 700), q = pointOn(line, 702), d = gap(p, q)
  const beside = r => [p[0] - (q[1] - p[1]) / d * r, p[1] + (q[0] - p[0]) / d * r], v = at(...beside(18))
  expect(v).toMatchObject({ off: true, lost: false }); expect(v.pts).toBe(first); expect(gap(v.at, p)).toBeLessThan(25)
  // (in Borgå: gone, and no other way is found from there)
  expect(at(hall.x, hall.z).lost).toBe(true)
  // (out from the way and in again: the borders differ, so it doesn't flicker at one)
  const far = r => nearOn(line, ...beside(r)).d, out = [], back = []
  for (let r = 0; r < 400; r += 5) out.push([far(r), at(...beside(r)).lost])
  expect(out.at(-1)[1]).toBe(true)
  for (let r = 400; r >= 0; r -= 5) back.push([far(r), at(...beside(r)).lost])
  for (const [f, lost] of [...out, ...back]) { if (f > LOST) expect(lost).toBe(true); if (f < BACK) expect(lost).toBe(false) }
  expect(at(...beside(0))).toMatchObject({ off: false, lost: false }); expect(at(...beside(0)).pts).toBe(first)
  // another goal, another way at once
  expect(gap(last(g.step(0, HOME, hall).pts), [hall.x, hall.z])).toBeLessThan(25)
})

test('with nowhere to go there is a map and no way', () => {
  expect(fresh().step(1, HOME, null)).toMatchObject({ pts: null, lost: false })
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

test('the picture has every square it shows', () => {
  const list = tilesFor(300, 300, 150), has = (x, z) => list.some(([i, j]) => i === Math.floor(x / TILE) && j === Math.floor(z / TILE))
  for (let a = 0; a < 6.3; a += .1) for (const r of [0, 70, 149]) expect(has(300 + Math.cos(a) * r, 300 + Math.sin(a) * r)).toBe(true)
})
