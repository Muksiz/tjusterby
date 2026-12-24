import { describe, expect, test, afterAll } from 'bun:test'
import { nameNodes, nearestNode, jamLog, exportLog, JAM_AFTER, LOG_README } from '../src/devtools/debuglog.js'
import { LONG_WAIT } from '../src/devtools/debug.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

const node = (x, z, ids, extra = {}, end = null) => ({ p: [x, z], m: ids.map((id, i) => ({ id, end: end?.[i] ?? null })), ...extra })

describe('junction ids', () => {
  test('every junction gets an id and a name from its roads, the same each time', () => {
    const nodes = [node(10, 0, ['r2', 'r0', 'r2']), node(50, 0, ['r10', 'r1', 'r9'], { ring: { ro: 10 } }), node(90, 5, ['r3', 'r0']), node(0, 0, ['ramp1', 'e18'], {}, [1, 0])]
    const lit = n => n === nodes[2]
    const a = nameNodes(nodes, lit), b = nameNodes([...nodes].reverse(), lit)
    expect(a.map(n => [n.id, n.name, n.kind])).toEqual(b.map(n => [n.id, n.name, n.kind]))
    const by = Object.fromEntries(a.map(n => [n.name, n]))
    // (r2 runs through, r0 ends there: a junction; two that meet end to end: a meeting)
    expect(by['r0×r2'].kind).toBe('korsning')
    expect(by['e18×ramp1'].kind).toBe('möte')
    expect(by['r0×r3'].kind).toBe('ljus')
    // (roads in their number's order, r9 before r10; a roundabout by name)
    expect(by['Rondell r1/r9/r10'].kind).toBe('rondell')
    expect(by['e18×ramp1']).toBeDefined()
    expect(new Set(a.map(n => n.id)).size).toBe(4)
    expect(a.every(n => /^K\d+$/.test(n.id))).toBe(true)
  })

  test('two junctions of the same roads are told apart', () => {
    const a = nameNodes([node(0, 0, ['r0', 'r1', 'r4']), node(100, 0, ['r0', 'r1', 'r4'])])
    expect(a.map(n => n.name).sort()).toEqual(['r0×r1×r4', 'r0×r1×r4 #2'])
    expect(a[0].kind).toBe('korsning')
  })

  test('the nearest junction within reach, or none', () => {
    const a = nameNodes([node(0, 0, ['r0', 'r1']), node(100, 0, ['r2', 'r3'])])
    expect(nearestNode(a, 90, 5).name).toBe('r2×r3')
    expect(nearestNode(a, 50, 0)).toBe(null)
  })

  test('the real map: every node of the traffic graph is named, ids unique', () => {
    const { L } = mainMap()
    const named = nameNodes(L.net.graph.nodes)
    expect(named.length).toBe(L.net.graph.nodes.length)
    expect(new Set(named.map(n => n.id)).size).toBe(named.length)
    expect(new Set(named.map(n => n.name)).size).toBe(named.length)
    expect(named.some(n => n.kind === 'rondell')).toBe(true)
  })
})

describe('the traffic log', () => {
  const held = (id, why, node = 'K1', by = null) => ({ id, kind: 'bil', why, node, x: 1, z: 2, by })

  test('a vehicle held LONG_WAIT s is a jam, which ends when it moves; an ordinary wait at a light is not', () => {
    const L = jamLog()
    let t = 0
    for (; t <= LONG_WAIT + 1; t += .5) L.sample(t, .5, [held('BIL-1', 'light', 'K1', 'BUS-2'), ...(t < JAM_AFTER + 5 ? [held('BIL-2', 'light', 'K1')] : [])])
    const jam = L.events.filter(e => e.type === 'jam')
    expect(jam.length).toBe(1)
    expect(jam[0]).toMatchObject({ id: 'BIL-1', why: 'light', node: 'K1', by: 'BUS-2' })
    // (BIL-2 waited 20 s at the light and went: an ordinary wait, never a jam)
    expect(L.events.some(e => e.id === 'BIL-2')).toBe(false)
    expect(L.longest(1)[0]).toMatchObject({ id: 'BIL-1', node: 'K1' })
    L.sample(t, .5, [])
    const end = L.events.find(e => e.type === 'jamEnd')
    expect(end.id).toBe('BIL-1')
    expect(end.dur).toBeGreaterThanOrEqual(LONG_WAIT)
    expect(L.longest()).toEqual([])
  })

  test('a queue takes its head\'s reason; a ring of vehicles waiting on each other is a jam after JAM_AFTER s', () => {
    const L = jamLog()
    let t = 0
    for (; t <= JAM_AFTER + 1; t += .5) L.sample(t, .5, [
      held('A', 'light', 'K2'), held('B', 'car', 'K2', 'A'), held('C', 'mover', 'K2', 'B'),
      held('X', 'path', 'K7', 'Y'), held('Y', 'car', 'K7', 'Z'), held('Z', 'ahead', 'K7', 'X'),
    ])
    const now = Object.fromEntries(L.heldNow.map(h => [h.id, h]))
    expect(now.B).toMatchObject({ why: 'light', behind: 'car', head: 'A' })
    expect(now.C).toMatchObject({ why: 'light', behind: 'mover', head: 'A' })
    expect(now.X.loop).toBe(true)
    const jams = L.events.filter(e => e.type === 'jam').map(e => e.id).sort()
    expect(jams).toEqual(['X', 'Y', 'Z'])
    const [first] = L.hotspots()
    expect(first.node).toBe('K7')
    expect(first.stuck).toBeGreaterThan(0)
    expect(L.hotspots().find(h => h.node === 'K2').stuck).toBe(0)
  })

  test('junctions add up their waiting, the peak at once and the reasons; the worst first', () => {
    const L = jamLog()
    for (let t = 0; t < 10; t += 1) L.sample(t, 1, [held('A', 'light', 'K2'), held('B', 'j:right', 'K2'), held('C', 'car', 'K5'), held('D', 'car', null)])
    const [first, second] = L.hotspots()
    expect(first).toMatchObject({ node: 'K2', held: 20, peak: 2 })
    expect(first.reasons).toEqual({ light: 10, 'j:right': 10 })
    expect(second.node).toBe('K5')
    // (held away from any junction is not a hotspot)
    expect(L.hotspots().some(h => h.node === '-')).toBe(false)
    expect(L.span).toBe(9)
    expect(L.samples[0]).toMatchObject({ t: 0, held: 4, reasons: { light: 1, 'j:right': 1, car: 2 } })
  })

  test('other events, clearing, and the saved file', () => {
    const L = jamLog()
    L.sample(0, .5, [held('A', 'path')])
    L.note(1, 'ghost', { id: 'DUMP-3', node: 'K4' })
    expect(L.events.at(-1)).toMatchObject({ t: 1, type: 'ghost', id: 'DUMP-3' })
    // (a junction in focus is in the file even with nothing stuck there: the one followed, or looked at)
    const file = exportLog(L, { meta: { board: 'main' }, junctions: nameNodes([node(0, 0, ['r0', 'r1'])]), routes: [{ id: 'BUS:Box' }], vehicles: [{ id: 'BUS-1' }], reasons: { path: 'Något står i vägen' }, focus: ['K1'] })
    expect(file.readme).toBe(LOG_README)
    expect(file.readme.join(' ')).toMatch(/Felsökningsläge/)
    expect(file.meta).toMatchObject({ board: 'main', jamAfter: JAM_AFTER })
    expect(file.junctions[0]).toEqual({ id: 'K1', name: 'r0×r1', kind: 'korsning', x: 0, z: 0, roads: ['r0', 'r1'] })
    expect(file.junctions[0].node).toBeUndefined()
    // (the ghost was at K4, not in the file: only the events of the junctions and vehicles in it)
    expect(JSON.parse(JSON.stringify(file)).events.length).toBe(0)
    L.clear()
    expect([L.events.length, L.samples.length, L.hotspots().length, L.span]).toEqual([0, 0, 0, 0])
  })

  test('the saved file holds only what is blocked, not the whole map', () => {
    const L = jamLog()
    // X and Y wait on each other at K7 (a ring: stuck after JAM_AFTER s); A waits at a red light at K2, not stuck
    for (let t = 0; t <= JAM_AFTER + 1; t += .5) L.sample(t, .5, [held('A', 'light', 'K2'), held('X', 'path', 'K7', 'Y'), held('Y', 'path', 'K7', 'X')])
    L.note(3, 'ghost', { id: 'DUMP-9', node: 'K9' })
    const junctions = nameNodes([node(0, 0, ['r0', 'r1']), node(50, 0, ['r0', 'r2']), node(90, 0, ['r0', 'r3'])]).map((n, i) => ({ ...n, id: ['K2', 'K7', 'K9'][i] }))
    const vehicles = [{ id: 'A', route: 'BUS:Box' }, { id: 'X', route: 'DUMP:borga:tillbaka', why: 'path' }, { id: 'Y', why: 'path' }, { id: 'Q', route: 'TANK:e18-2' }]
    const routes = [{ id: 'BUS:Box' }, { id: 'DUMP:borga' }, { id: 'TANK:e18-2' }]
    const file = exportLog(L, { junctions, vehicles, routes, reasons: { light: 'Rött ljus', path: 'Något står i vägen', loop: 'Låst' } })
    expect(file.junctions.map(j => j.id)).toEqual(['K7'])
    expect(file.vehicles.map(v => v.id)).toEqual(['X', 'Y'])
    expect(file.routes.map(r => r.id)).toEqual(['DUMP:borga'])
    expect(file.hotspots.map(h => h.node)).toEqual(['K7'])
    expect(file.events.every(e => ['X', 'Y'].includes(e.id))).toBe(true)
    expect(Object.keys(file.reasons)).toEqual(['path'])
    expect(file.meta).toMatchObject({ stuckNow: 2, heldNow: 3 })
    // the vehicle followed, and the junction looked at, come too
    const f2 = exportLog(L, { junctions, vehicles, routes, focus: ['K2'], details: { text: 'x', followed: { id: 'Q' } } })
    expect(f2.junctions.map(j => j.id).sort()).toEqual(['K2', 'K7'])
    expect(f2.vehicles.map(v => v.id).sort()).toEqual(['A', 'Q', 'X', 'Y'])
    // who waits at a junction now, longest first, stuck or not
    expect(L.heldAt('K7').map(h => [h.id, h.stuck])).toEqual([['X', true], ['Y', true]])
    expect(L.heldAt('K2')[0]).toMatchObject({ id: 'A', why: 'light', stuck: false })
  })
})
