// The cabin on Emsalö: its plan holds together, one can walk to every room of it and back, and everything in it can be
// built, stays within what a frame can carry, and has the light that was baked for it.
import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import '../scripts/lib/canvas-stub.js'
import { CABIN_COUNT } from '../src/world/cabin/cabinlight.js'
import { BOUNDS, FIRES, HOUSE, JETTY, LAMPS, OPENINGS, ROOMS, SPAWN, STAIR, THINGS, WATER, YARD, boxOf, floorAt, groundAt, lamp, roofAt, roomAt } from '../src/world/cabin/cabinplan.js'
import { createEnv, stepWalk } from '../src/world/cabin/cabinwalk.js'
import { trunks } from '../src/world/cabin/cabinvista.js'
import { unpackLight } from '../src/world/home/homelight.js'

const DT = 1 / 20
// everywhere one gets to on foot from the car: a flood of steps a quarter of a metre apart, over floors of their own
function reached() {
  const env = createEnv(trunks()), G = .25, key = (x, y, z) => `${Math.round(x / G)},${Math.round(y / 1.2)},${Math.round(z / G)}`, start = { ...SPAWN, y: groundAt(SPAWN.x, SPAWN.z) }, seen = new Map([[key(start.x, start.y, start.z), start]]), queue = [start]
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    for (let k = 0; k < 8; k++) {
      const me = { x: p.x, y: p.y, z: p.z, yaw: k * Math.PI / 4, pitch: 0 }
      for (let n = 0; n < 4; n++) stepWalk(me, { f: 1, s: 0 }, DT, env)
      const id = key(me.x, me.y, me.z)
      if (!seen.has(id)) { seen.set(id, me); queue.push(me) }
    }
  }
  return [...seen.values()]
}
const been = reached(), at = (x, z, r = .7, y = null) => been.some(p => Math.hypot(p.x - x, p.z - z) < r && (y === null || Math.abs(p.y - y) < .3))

test('every room can be walked to from the car, up the stairs and out on the jetty', () => {
  const rooms = new Set(been.map(p => roomAt(p.x, p.z, p.y)))
  for (const id of Object.keys(ROOMS)) expect([id, rooms.has(id)]).toEqual([id, true])
  expect(at(YARD.bil.x, YARD.bil.z, 3)).toBe(true)
  expect(at(2, JETTY.head.z0 + 1.2, 1, JETTY.y)).toBe(true)
  for (const k of ['vedbod', 'dass', 'vaxthus', 'bathus', 'eldstad', 'brunn', 'gunga', 'bord']) expect([k, at(YARD[k].x, YARD[k].z, 3.4)]).toEqual([k, true])
}, 60000)

test('nobody walks through the walls, off the upper floor or into the sea', () => {
  for (const p of been) {
    expect(p.x).toBeGreaterThan(BOUNDS.x0); expect(p.z).toBeLessThan(BOUNDS.z1)
    expect(p.y).toBeGreaterThan(WATER - .4)
    // upstairs only over the rooms with a floor there
    if (p.y > 2.4 && roomAt(p.x, p.z, p.y) !== 'ute') expect(p.x > -.3 || p.z > 1).toBe(true)
  }
  expect(been.some(p => p.y < 1 && p.x > -5.5 && p.x < -3.7 && p.z > .5 && p.z < 1.7)).toBe(false)
}, 60000)

test('the stairs climb evenly from the hall to the loft', () => {
  const x = (STAIR.x0 + STAIR.x1) / 2, env = createEnv(trunks()), me = { x, y: 0, z: 4.5, yaw: 0, pitch: 0 }
  expect(floorAt(x, STAIR.foot - .01, 0)).toBeLessThan(.05)
  let last = 0
  for (let i = 0; i < 200 && me.z > .8; i++) { stepWalk(me, { f: 1, s: 0 }, DT, env); expect(me.y - last).toBeLessThan(.4); last = me.y }
  expect(me.y).toBeCloseTo(HOUSE.loft, 1)
})

test('the plan holds together: things stand in their rooms, lamps hang in some, openings lie in walls', () => {
  for (const [room, set] of Object.entries(THINGS)) for (const id of Object.keys(set)) {
    const b = boxOf(room, id), [x0, x1, z0, z1] = ROOMS[room].box, r = b.r ?? 0
    const inside = [(b.x0 ?? b.x - r) >= x0 - .12, (b.x1 ?? b.x + r) <= x1 + .12, (b.z0 ?? b.z - r) >= z0 - .35, (b.z1 ?? b.z + r) <= z1 + .35]
    expect([room, id, ...inside]).toEqual([room, id, true, true, true, true])
  }
  for (const [id, r] of Object.entries(ROOMS)) for (const s of r.sees) expect([id, s, s === 'ute' || s in ROOMS]).toEqual([id, s, true])
  for (const o of OPENINGS) { expect(o.b).toBeGreaterThan(o.a); expect(o.y1).toBeGreaterThan(o.y0) }
  expect(new Set([...LAMPS, ...FIRES].map(l => l[5])).size).toBe(LAMPS.length + FIRES.length)
  for (const [x, y, z] of LAMPS) if (Math.abs(x) < 7 && Math.abs(z) < 4.8) expect(y).toBeLessThan(roofAt(z))
  expect(() => lamp('ingen')).toThrow()
})

test('the whole cabin is built, thousands of things of it, in few meshes', async () => {
  const { Builder } = await import('../src/assets/cabin/kit.js'), { buildCabinShell } = await import('../src/assets/cabin/architecture.js'), { FURNISH } = await import('../src/assets/cabin/furnish.js')
  const B = new Builder()
  buildCabinShell(B); for (const [text, fn] of FURNISH) { expect(text.endsWith('…')).toBe(true); fn(B) }
  const things = B.things, flames = B.flames.length, made = B.finish(), rooms = new Set(made.map(m => m.room))
  let tris = 0
  for (const { room, list, geo } of made) {
    tris += geo.index.count / 3
    expect([room, list, geo.attributes.position.array.every(Number.isFinite)]).toEqual([room, list, true])
    // what is indoors stays there (but for the doors, which stand open)
    if (ROOMS[room] && room !== 'ute') { const b = geo.boundingBox, [x0, x1, z0, z1] = ROOMS[room].box; expect([room, list, b.min.x > x0 - 1, b.max.x < x1 + 1, b.min.z > z0 - 1, b.max.z < z1 + 1.2]).toEqual([room, list, true, true, true, true]) }
  }
  for (const id of Object.keys(ROOMS)) expect([id, rooms.has(id)]).toEqual([id, true])
  expect(things).toBeGreaterThan(3000); expect(flames).toBeGreaterThan(40)
  expect(tris).toBeLessThan(1.6e6); expect(made.length).toBeLessThan(230)
}, 120000)

test('nothing in the loft, the attic or the big room pokes through the roof', async () => {
  const { Builder } = await import('../src/assets/cabin/kit.js'), { FURNISH } = await import('../src/assets/cabin/furnish.js'), B = new Builder(), through = []
  for (const [, fn] of FURNISH) fn(B)
  for (const { room, list, geo } of B.finish()) if (['loft', 'vind', 'stuga'].includes(room)) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > roofAt(P.getZ(i)) + .03) { through.push([room, list, P.getX(i).toFixed(2), P.getY(i).toFixed(2), P.getZ(i).toFixed(2)].join(' ')); break } }
  expect(through).toEqual([])
}, 120000)

test('every small thing can be made, in every kind of it', async () => {
  const { Builder } = await import('../src/assets/cabin/kit.js'), { THING, put } = await import('../src/assets/cabin/items.js')
  const print = { pack: 'kaffe', carton: 'mjolk', can: 'arter', flat: 'sardiner' }
  expect(Object.keys(THING).length).toBeGreaterThan(150)
  for (const name of Object.keys(THING)) { const B = new Builder(); put(B, print[name] ? `${name}:${print[name]}` : name, 0, 0, 0); expect([name, B.finish().length > 0]).toEqual([name, true]) }
  expect(() => put(new Builder(), 'dammsugare', 0, 0, 0)).toThrow()
}, 60000)

test('every print has its place on the sheet, and none lies over another', async () => {
  const { ARTS, SHEET, SHEET_H, rectOf } = await import('../src/assets/cabin/artlist.js'), { painterOf } = await import('../src/assets/cabin/art.js')
  const rects = ARTS.map(n => ({ n, ...rectOf(n) }))
  for (const r of rects) { expect([r.n, r.x >= 0, r.y >= 0, r.x + r.w <= SHEET, r.y + r.h <= SHEET_H, typeof painterOf(r.n)]).toEqual([r.n, true, true, true, true, 'function']) }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) throw new Error(`${a.n} lies over ${b.n}`) }
})

test('the baked light fits its grid, bright where the lamps are', () => {
  const file = new URL('../public/cabin/light.bin', import.meta.url)
  expect(existsSync(file)).toBe(true)
  const { lamps, sky } = unpackLight(new Uint8Array(inflateSync(readFileSync(file))), CABIN_COUNT)
  expect(lamps.length).toBe(CABIN_COUNT * 4)
  let lit = 0, open = 0
  for (let i = 3; i < lamps.length; i += 4) { if (lamps[i] > 120) lit++; if (sky[i] > 150) open++ }
  expect(lit).toBeGreaterThan(2000); expect(open).toBeGreaterThan(20000)
})
