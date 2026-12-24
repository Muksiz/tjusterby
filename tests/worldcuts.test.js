// The roads the game cuts off on the map (issue #184, src/world/cuts.js): the streets across the airport's
// plot and the ones in Hammars made streets of their own, which the map hides and closes, with cones at their ways in.
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { cutOut, cutEnds, sinks } from '../src/world/cuts.js'
import { onPlot } from '../src/world/airport.js'
import { useGamePlaces } from '../src/world/game.js'
import { MAPS, fromOld } from '../src/world/scale.js'
import { streets } from '../src/world/roadgraph.js'
import { HAMMARS } from '../src/world/flood.js'
import { SITES, DC_SPOTS, TJ, OLD_AT } from '../src/world/land.js'
import { AIR, KREPPELBY } from '../src/world/data.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

// a street a-b-c-d along x, in three segments, and a side street off c
const net = () => ({
  nodes: { a: {}, b: {}, c: {}, d: {}, e: {} },
  segs: {
    s1: { id: 's1', a: 'a', b: 'b', type: 'vag', street: 'Långvägen', pts: [[0, 0], [50, 0]] },
    s2: { id: 's2', a: 'b', b: 'c', type: 'vag', street: 'Långvägen', pts: [[50, 0], [75, 0], [100, 0]] },
    s3: { id: 's3', a: 'c', b: 'd', type: 'vag', street: 'Långvägen', pts: [[100, 0], [150, 0]] },
    s4: { id: 's4', a: 'c', b: 'e', type: 'grus', street: 'Stigen', pts: [[100, 0], [100, 40]] },
  },
})

describe('cutting a piece out of a street', () => {
  test('the piece a street of its own, the rest of the street left whole', () => {
    const N = net()
    const c = cutOut(N, s => s.pts.some(p => p[0] > 60 && p[0] < 90), 'test')
    expect(c.ids).toEqual(['s2'])
    expect(c.names).toEqual(['Långvägen (test)'])
    const list = streets(N), names = list.map(s => s.name)
    expect(names).toContain('Långvägen (test)')
    // (the piece apart from the rest: no street runs through it)
    const piece = list.find(s => s.name === 'Långvägen (test)')
    expect(piece.segs).toEqual(['s2'])
    for (const s of list) if (s !== piece) expect(s.segs).not.toContain('s2')
  })
  test('cones at each way in from the streets that stay, facing into the piece', () => {
    const N = net(), c = cutOut(N, s => s.id === 's2', 'test')
    const ends = cutEnds(N, c.ids).sort((p, q) => p.x - q.x)
    expect(ends.length).toBe(2)
    expect(ends[0]).toMatchObject({ x: 50, z: 0, dx: 1, dz: 0 })
    expect(ends[1]).toMatchObject({ x: 100, z: 0, dx: -1, dz: 0 })
    expect(ends[0].w).toBeGreaterThan(3)
  })
  test('a dead end has no way in to close', () => {
    const N = net(), c = cutOut(N, s => s.id === 's4', 'test')
    expect(cutEnds(N, c.ids).map(e => [e.x, e.z])).toEqual([[100, 0]])
  })
  test('nothing taken: nothing changed', () => {
    const N = net(), c = cutOut(N, () => false, 'test')
    expect(c).toEqual({ ids: [], names: [] })
    expect(N.segs.s2.street).toBe('Långvägen')
  })
})

describe('what goes under in Hammars', () => {
  test('a segment well inside the flood goes, one on its edge stays', () => {
    const take = sinks([0, 0], 100)
    expect(take({ pts: [[0, 0], [10, 0], [20, 0]] })).toBe(true)
    expect(take({ pts: [[30, 0], [50, 0], [70, 0], [90, 0], [110, 0]] })).toBe(true)
    expect(take({ pts: [[55, 0], [70, 0], [90, 0], [110, 0], [130, 0]] })).toBe(false)
    expect(take({ pts: [[200, 0], [300, 0]] })).toBe(false)
  })
})

describe('on the map', () => {
  const meta = JSON.parse(readFileSync(ROOT + 'public/map/main/meta.json', 'utf8'))
  const read = () => JSON.parse(readFileSync(ROOT + 'public/map/main/' + meta.roads, 'utf8'))
  const places = JSON.parse(readFileSync(ROOT + 'public/map/main/places.json', 'utf8'))
  const S = MAPS.main
  // (the board's tables as they were, put back after: the other tests read them)
  const keep = { sites: structuredClone(SITES), dc: structuredClone(DC_SPOTS), tj: [...TJ], air: [AIR.x, AIR.y], krep: [...KREPPELBY], f: OLD_AT.f }
  beforeAll(() => useGamePlaces(S, structuredClone(places.game)))
  afterAll(() => {
    Object.assign(SITES, keep.sites); keep.dc.forEach((d, i) => { DC_SPOTS[i] = d }); TJ[0] = keep.tj[0]; TJ[1] = keep.tj[1]
    AIR.x = keep.air[0]; AIR.y = keep.air[1]; KREPPELBY[0] = keep.krep[0]; KREPPELBY[1] = keep.krep[1]; OLD_AT.f = keep.f
  })
  test('the streets across the airport plot are cut out, each with a way in to close', () => {
    const N = read(), c = cutOut(N, s => s.pts.some(p => onPlot(p[0], p[1], 6)), 'flygplatsen')
    expect(c.ids.length).toBeGreaterThan(0)
    // (none of the motorway)
    for (const id of c.ids) expect(N.segs[id].type).not.toBe('e18')
    const ends = cutEnds(N, c.ids)
    expect(ends.length).toBeGreaterThan(0)
    // (the ways in lie off the plot or at its edge: the streets that stay run up to it)
    const ids = new Set(streets(N).filter(s => c.names.includes(s.name)).flatMap(s => s.segs))
    expect([...ids].sort()).toEqual([...c.ids].sort())
  })
  test("Hammars' own roads go under, not the roads through the country round it", () => {
    const o = (x, z) => fromOld(S, x, z), at = o(...HAMMARS), k = Math.hypot(o(100, 0)[0] - o(0, 0)[0], o(100, 0)[1] - o(0, 0)[1]) / 100
    const N = read(), c = cutOut(N, sinks(at, 58 * k), 'under vattnet')
    expect(c.ids.length).toBeGreaterThan(0)
    expect(c.names.some(n => n.startsWith('Hammarsvägen'))).toBe(true)
    expect(c.names.some(n => n.startsWith('Tolkisvägen'))).toBe(false)
    expect(cutEnds(N, c.ids).length).toBeGreaterThan(0)
  })
})
