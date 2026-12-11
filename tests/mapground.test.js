// The OpenStreetMap import's ground (src/map/ground.js) and reading a map's grid files (src/map/store.js).
import { test, expect, describe } from 'bun:test'
import { makeHeights, shoreOf, groundY, REACH } from '../src/map/ground.js'
import { heightBytes } from '../src/map/store.js'

const empty = (ix, iz) => ({ ix, iz, roads: [], buildings: [], areas: {}, lines: {} })
const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

describe('heights', () => {
  const H = makeHeights({ x0: -100, z0: -100, step: 30, w: 3, d: 2, unit: .1 }, Int16Array.from([0, 100, 200, 300, 400, 500]))
  test('read in metres, straight between the samples, and held past the edge', () => {
    expect(H.at(-100, -100)).toBeCloseTo(0, 6)
    expect(H.at(-70, -100)).toBeCloseTo(10, 6)
    expect(H.at(-85, -85)).toBeCloseTo((0 + 10 + 30 + 40) / 4, 6)
    expect(H.at(-9999, -9999)).toBeCloseTo(0, 6)
    expect(H.at(9999, 9999)).toBeCloseTo(50, 2)
  })
})

describe('the shore', () => {
  // tile (0, 0): the sea west of x = 400, with an island; its neighbours bare land, the one to the west open sea
  const t = empty(0, 0)
  t.areas.sea = [[sq(0, 0, 400, 1000), sq(100, 100, 200, 200)]]
  const tileAt = (ix, iz) => ix === 0 && iz === 0 ? t : ix === -1 ? null : empty(ix, iz)
  const allSea = ix => ix === -1
  const S = shoreOf(0, 0, tileAt, allSea)
  test('the field is metres to the shore: positive on land, negative in the water', () => {
    expect(S.at(450, 500)).toBeCloseTo(50, 0)
    expect(S.at(350, 500)).toBeCloseTo(-50, 0)
    expect(S.at(400, 500)).toBeCloseTo(0, 0)
    expect(S.at(150, 150)).toBeGreaterThan(40) // on the island
    expect(S.at(900, 500)).toBe(REACH) // far inland: no further than the reach
    expect(S.at(10, 600)).toBe(-REACH)
  })
  test('open sea beside the tile is water, so no shore runs along the tile edge', () => {
    expect(S.at(1, 600)).toBe(-REACH)
    // without that knowledge the neighbour would count as land
    expect(shoreOf(0, 0, tileAt).at(1, 600)).toBeGreaterThan(-10)
  })
  test('past the board edge the field carries on as it is at the edge', () => {
    const rect = { x0: 0, z0: 0, x1: 27000, z1: 22000 }
    const edge = shoreOf(0, 0, (ix, iz) => ix === 0 && iz === 0 ? t : ix < 0 || iz < 0 ? null : empty(ix, iz), () => false, rect)
    expect(edge.at(2, 600)).toBe(-REACH) // the sea runs off the board's west edge
    expect(edge.at(700, 2)).toBe(REACH) // and the land off its north edge
  })
  test('the ground: a beach out of the water, never under it on land, a sea bed that slopes away', () => {
    expect(groundY(0, 0)).toBeGreaterThan(0)
    expect(groundY(0, 10)).toBeGreaterThan(groundY(0, 1))
    expect(groundY(25, 10)).toBe(25)
    expect(groundY(25, -1)).toBeLessThan(0)
    expect(groundY(0, -40)).toBeLessThan(groundY(0, -5))
    expect(groundY(0, -500)).toBe(groundY(0, -REACH))
  })
  test('two tiles give the same heights along the edge they share', () => {
    // the shore crosses from tile (0, 0) into tile (1, 0) at an angle
    const a = empty(0, 0), b = empty(1, 0)
    a.areas.sea = [[[[0, 366.7], [1000, 500], [1000, 1000], [0, 1000]]]]
    b.areas.sea = [[[[1000, 500], [2000, 633.3], [2000, 1000], [1000, 1000]]]]
    const at = (ix, iz) => ix === 0 && iz === 0 ? a : ix === 1 && iz === 0 ? b : iz >= 1 ? null : empty(ix, iz)
    const seaBelow = (ix, iz) => iz >= 1
    const H = { at: (x, z) => 3 + x / 500 }
    const q = 16, sa = shoreOf(0, 0, at, seaBelow), sb = shoreOf(1, 0, at, seaBelow)
    const edge = (shore, z) => groundY(H.at(1000, z), shore.at(1000, z))
    for (let j = 0; j <= q; j++) expect(edge(sa, j * 1000 / q)).toBeCloseTo(edge(sb, j * 1000 / q), 5)
    // and the edge does go from dry land down under the water
    expect(edge(sa, 0)).toBeGreaterThan(1); expect(edge(sa, 1000)).toBeLessThan(-1)
  })
})

describe('the height grid file', () => {
  test('as a .json of base64 (for hosts that serve no .bin) it reads the same bytes as the .bin', async () => {
    const raw = new Int16Array([0, 1, -1, 32767, -32768, 1234])
    const bytes = new Uint8Array(raw.buffer)
    const b64 = Buffer.from(bytes).toString('base64')
    const files = { 'height.bin': bytes, 'height.json': JSON.stringify({ b64 }) }
    const fetchFile = async f => ({ ok: true, arrayBuffer: async () => files[f].buffer.slice(0), json: async () => JSON.parse(files[f]) })
    expect([...new Int16Array(await heightBytes(fetchFile, 'height.bin'))]).toEqual([...raw])
    expect([...new Int16Array(await heightBytes(fetchFile, 'height.json'))]).toEqual([...raw])
  })
})
