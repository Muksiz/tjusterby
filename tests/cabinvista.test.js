// What lies round the cabin on Emsalö: the map's shore laid out in the cabin's metres, eased into its yard, with
// Sköldvik over the water, and the woods, which keep clear of the houses, the paths and the sea.
import { beforeAll, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { landView } from '../src/story/view.js'
import { unpack } from '../src/story/pack.js'
import { BOUNDS, SPAWN, WATER, groundAt, pathAt } from '../src/world/cabin/cabinplan.js'
import { createEnv, stepWalk } from '../src/world/cabin/cabinwalk.js'
import { SKERRIES, canopy, covered, createVista, farTrees, houses, lee, nearTrees, outOf, skyline, toHere, toMap, trunks, woods } from '../src/world/cabin/cabinvista.js'

let map, vista, bare
beforeAll(() => { map = landView(unpack(new Uint8Array(inflateSync(readFileSync(new URL('../public/story/land.bin', import.meta.url)))))); vista = createVista(map); bare = createVista() })

test('the map and the cabin\'s metres turn into each other', () => {
  for (const [x, z] of [[0, 0], [2, -28], [-310, 45], [900, -700]]) { const [a, b] = toHere(...toMap(x, z)); expect(a).toBeCloseTo(x, 6); expect(b).toBeCloseTo(z, 6) }
})

test('the yard is its own ground, and the map\'s land joins it without a step', () => {
  for (const v of [vista, bare]) {
    for (let x = -40; x <= 40; x += 5) for (let z = -44; z <= 36; z += 5) expect(v.y(x, z)).toBe(Math.max(groundAt(x, z), WATER - 14))
    // (on land: under the water nobody sees it)
    for (let a = 0; a < 6.28; a += .05) for (let d = 30; d < 220; d += 1) { const p = v.y(Math.cos(a) * d, Math.sin(a) * d), q = v.y(Math.cos(a) * (d + 1), Math.sin(a) * (d + 1)); if (Math.min(p, q) > WATER) expect(Math.abs(p - q)).toBeLessThan(1.6) }
  }
})

test('sea lies before the jetty with skerries in it, and woods behind the house', () => {
  for (const v of [vista, bare]) {
    for (let z = -50; z > -400; z -= 10) if (!v.onSkerry(2, z)) expect([z, v.y(2, z) < WATER]).toEqual([z, true])
    for (const k of SKERRIES) expect(v.y(k.x, k.z)).toBeGreaterThan(WATER + k.h * .6)
    for (const [x, z] of [[0, 60], [-50, 40], [30, 90]]) expect([x, z, v.wooded(x, z)]).toEqual([x, z, true])
    expect(v.wooded(2, -45)).toBe(false); expect(v.wooded(0, 10)).toBe(false)
  }
})

test('Sköldvik stands on its shore across the strait, its flares in front of the jetty', () => {
  const s = skyline(vista)
  expect(s.parts.length).toBeGreaterThan(100); expect(s.lights.length).toBeGreaterThan(200); expect(s.flares.length).toBe(2)
  for (const p of s.parts) { expect(p.z).toBeLessThan(-250); expect(p.y).toBeGreaterThan(WATER); expect(Object.values(p).every(v => typeof v !== 'number' || Number.isFinite(v))).toBe(true) }
  expect(skyline(bare).parts).toEqual([]); expect(houses(bare)).toEqual([])
  for (const h of houses(vista)) { expect(outOf(h.x, h.z)).toBeGreaterThan(60); expect(h.y).toBeGreaterThan(WATER) }
})

test('nothing grows in the houses, on the paths or out at sea', () => {
  for (const low of [false, true]) {
    const all = woods(vista, { low }), far = farTrees(vista, { low })
    expect(all.length).toBeLessThan(low ? 4500 : 9000); expect(far.length).toBeLessThanOrEqual(low ? 5000 : 15000); expect(far.length).toBeGreaterThan(low ? 1500 : 5000)
    for (const p of all) {
      expect([p.kind, covered(p.x, p.z)]).toEqual([p.kind, false])
      if (p.kind !== 'reed' && p.kind !== 'rock' && p.kind !== 'moss') { expect([p.kind, p.y > WATER]).toEqual([p.kind, true]); expect([p.kind, pathAt(p.x, p.z) < .3 && pathAt(p.x, p.z, true) < .3]).toEqual([p.kind, true]) }
    }
    for (const t of far) expect(vista.y(t.x, t.z)).toBeGreaterThan(WATER)
  }
  expect(canopy(vista, 0, 60)).toBe(0)
})

test('the wood is the same every time, and one bumps into its trunks', () => {
  expect(woods(vista)).toEqual(woods(vista)); expect(nearTrees().length).toBeGreaterThan(200)
  const t = trunks().find(t => t.z > 12 && Math.abs(t.x) < BOUNDS.x1 - 3 && t.z < BOUNDS.z1 - 3), env = createEnv(trunks()), me = { ...SPAWN, x: t.x, z: t.z + 2, y: groundAt(t.x, t.z + 2), yaw: 0, pitch: 0 }
  let least = 9
  for (let i = 0; i < 60; i++) { stepWalk(me, { f: 1, s: 0 }, .05, env); least = Math.min(least, Math.hypot(me.x - t.x, me.z - t.z)) }
  expect(least).toBeGreaterThan(t.r)
})

test('the sea mirrors woods only at the foot of a shore', () => {
  const at = lee(vista), k = SKERRIES[3]
  expect(at(2, -60)).toBeLessThan(.1); expect(at(9000, 0)).toBe(0)
  const d = Math.hypot(k.x, k.z), t = 1 - (k.w * .5 + 8) / d
  expect(at(k.x * t, k.z * t)).toBeGreaterThan(.2)
})

test('each vista uses its own skerries for both terrain and planting', () => {
  const island = { x: 0, z: -98, w: 18, h: 4 }
  const withIsland = createVista(null, [island]), channel = createVista(null, [])
  expect(withIsland.y(0, -98)).toBeGreaterThan(WATER)
  expect(channel.y(0, -98)).toBeLessThan(WATER)
  const onIsland = p => withIsland.onSkerry(p.x, p.z)
  expect(woods(withIsland).some(onIsland)).toBe(true)
  expect(woods(channel).some(onIsland)).toBe(false)
})
