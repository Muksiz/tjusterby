// The villagers' road blocks on the real map (src/world/protestplan.js): where they stand, the trucks' ways round them, and the
// traffic while one is up and after (vehicles.js setBlocks, reroute).
import { test, expect, beforeAll, afterAll } from 'bun:test'
import '../scripts/lib/canvas-stub.js'
import { mainMap, mainBoard, mainBlocks, restoreMap } from '../scripts/lib/mainmap.js'
import { VILLAGES } from '../src/tycoon/villages.js'
import { passes, detours, standAt, crowdOf, CROWD } from '../src/world/protestplan.js'

let B, R, blocks
beforeAll(() => { B = mainBoard({ on: mainMap() }); R = B.infra.routes; blocks = mainBlocks(B) })
afterAll(restoreMap)
const V = Object.fromEntries(VILLAGES.map(v => [v.id, v]))
const block = s => ({ id: s.id, x: s.x, z: s.z })
const all = Q => [...['lastbil', 'lastbilHem', 'naste', 'nasteHem', 'buss', 'bussHem'].flatMap(k => Q[k] ?? []), ...Object.values(Q.dumpers ?? {})]
const run = (secs, each) => { for (let i = 0; i < secs * 20; i++) { run.t += .05; B.vehicles.update(run.t, .05, false, 0); each?.(run.t) } }
run.t = 0

test('every village has a place by a street near it, and where trucks pass they have another way', () => {
  for (const v of VILLAGES) {
    const s = blocks.spotOf(v)
    expect(s, v.n).not.toBeNull()
    expect(blocks.spotOf(v)).toBe(s)
    expect(B.L.net.graph.roads[s.id].kind).toBe('road')
  }
  expect(VILLAGES.filter(v => blocks.spotOf(v).trucks > 0).length).toBeGreaterThan(5)
})

test('the crowd stands across the whole road when it blocks it, and off it when not', () => {
  const s = blocks.spotOf(V.kullo), across = q => (q.x - s.x) * s.nx + (q.z - s.z) * s.nz
  const out = Array.from({ length: CROWD }, (_, j) => across(standAt(s, j, true)))
  expect(Math.max(...out) - Math.min(...out)).toBeGreaterThan(s.half)
  for (const v of out) expect(Math.abs(v)).toBeLessThan(s.half)
  for (let j = 0; j < CROWD; j++) expect(Math.abs(across(standAt(s, j, false)))).toBeGreaterThan(s.half)
  expect(crowdOf(90, true)).toBe(CROWD)
  expect(crowdOf(20, false)).toBeLessThan(crowdOf(49, false))
})

test('a route without another way to the same place keeps its own', () => {
  const s = blocks.spotOf(V.kullo), P = R.lastbil.findIndex(P => passes(P, s))
  const none = detours(R, null, [s])
  expect(none.lastbil[P]).toBe(R.lastbil[P])
  const wrong = detours(R, { ...R, lastbil: R.lastbil.map(() => R.naste[0]) }, [s])
  expect(wrong.lastbil[P]).toBe(R.lastbil[P])
})

test('a road block: the trucks go round, no car drives through, and after it all is as before', async () => {
  const s = blocks.spotOf(V.kullo), b = block(s), v = B.vehicles
  v.trucks.set(8)
  run(5)
  const given = [], keep = v.reroute
  v.reroute = Q => { given.push(Q); keep(Q) }
  const fleet = [...v.trucks.list, ...v.naste.list, ...v.buses.list], where = new Map()
  let worst = 0
  const jump = () => { for (const t of fleet) { const p = t.obj.position, w = where.get(t); if (w && t.obj.scale.x > .5) worst = Math.max(worst, Math.hypot(p.x - w[0], p.z - w[1])); where.set(t, t.obj.scale.x > .5 ? [p.x, p.z] : null) } }
  jump()
  await blocks.set([s])
  const before = all(R).filter(P => passes(P, b)).length, left = all(given[0]).filter(P => passes(P, b)).length
  expect(before).toBeGreaterThan(3)
  expect(left).toBe(0)
  let through = 0
  const side = new Map()
  run(100, () => {
    jump()
    for (const c of v.cars) {
      if (!c.P) continue
      const u = (c.x - s.x) * s.tx + (c.z - s.z) * s.tz, a = Math.abs((c.x - s.x) * s.nx + (c.z - s.z) * s.nz), was = side.get(c)
      if (a < s.half && Math.abs(u) < 12) { if (was && Math.sign(u) !== was && !(c.ghost > 0)) through++; side.set(c, Math.sign(u)) } else side.delete(c)
    }
  })
  expect(through).toBe(0)
  // (at most what it drives in a twentieth of a second: none is put somewhere else as its way changes)
  expect(worst).toBeLessThan(2)
  await blocks.set([])
  v.reroute = keep
  expect(all(given.at(-1)).every((P, i) => P === all(R)[i])).toBe(true)
  run(20, jump)
  expect(worst).toBeLessThan(2)
  expect(blocks.blocks).toEqual([])
}, 120000)

test('a change that is out of date is left out', async () => {
  let n = 0
  const v = B.vehicles, keep = v.reroute
  v.reroute = Q => { n++; keep(Q) }
  blocks.set([blocks.spotOf(V.kullo)])
  await blocks.set([])
  v.reroute = keep
  expect(n).toBe(1)
})
