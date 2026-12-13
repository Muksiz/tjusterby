import { describe, expect, test } from 'bun:test'
import { PROJECTS } from '../src/game.js'
import { DC_SPOTS } from '../src/world/land.js'
import { kmh } from '../src/world/speeds.js'
import { CROSS_ROWS, debugOn, debugLines, debugFleet, selLines, tagText, kmhOf, reasonText, reasonColor, REASONS, REASON_COLORS, MANY, settle, settleRows, isStuck, LONG_WAIT } from '../src/debug.js'

describe('debug mode', () => {
  test('is on only in developer mode with the switch on', () => {
    expect(debugOn(true, { debug: true })).toBe(true)
    expect(debugOn(false, { debug: true })).toBe(false)
    expect(debugOn(true, { debug: false })).toBe(false)
    expect(debugOn(true, {})).toBe(false)
    expect(debugOn(true, null)).toBe(false)
  })

  test('puts every vehicle on the map, with what they need, and leaves the rest of the state alone', () => {
    const G = { traktor: 1, lastbil: 0, dumper: 0, buss: 2, tag: 0, grav: 0, depot: false, busStops: false, rail: false, ang: 40, dc: 3, lovisa: { open: true, sopbil: 1 } }
    const D = debugFleet(G)
    for (const k of ['traktor', 'lastbil', 'dumper', 'buss', 'tag']) expect(D[k]).toBe(MANY)
    expect(D.lovisa.sopbil).toBe(MANY)
    expect(D.lovisa.open).toBe(true)
    expect(D.grav).toBe(1)
    expect(D.depot && D.busStops && D.rail).toBe(true)
    expect(D.dumpMode).toBe('work')
    expect(D.ang).toBe(40)
    // every building bought (Biltema, the åkeri's depot, Box Schakt, ...), every data centre and Kreppelby tower, and the
    // camera not sent round them all
    for (const k of ['biltema', 'kross', 'strom', 'damm', 'haxPaved', 'station', 'rink', 'swim', 'krepSt', 'hq']) expect(D[k]).toBe(true)
    expect(D.dc).toBe(DC_SPOTS.length)
    expect(D.krep).toBe(PROJECTS.filter(p => p.krep).length)
    expect([D.benkku, D.gupi]).toEqual(['up', 'mast'])
    expect(D.animate).toBe(false)
    // (what the game had already stays: Benkku knocked down stays down)
    expect(debugFleet({ ...G, benkku: 'down' }).benkku).toBe('down')
    // not the airport, the flood nor the blockade: they close roads
    expect([D.airCut, D.airLevel, D.flood, D.blockade]).toEqual([undefined, undefined, undefined, undefined])
    // (a copy: the game's own state is untouched)
    expect(G.lastbil).toBe(0)
    expect(G.lovisa.sopbil).toBe(1)
    expect(debugFleet({ ...G, grav: 3 }).grav).toBe(3)
  })

  test('every reason has Swedish text and a colour of its kind', () => {
    for (const [code, [text, kind]] of Object.entries(REASONS)) {
      expect(reasonText(code)).toBe(text)
      expect(reasonColor(code)).toBe(REASON_COLORS[kind])
    }
    expect(reasonColor('light')).not.toBe(reasonColor('j:right'))
    expect(reasonText('nyss')).toBe('Väntar (nyss)')
    expect(reasonText(null)).toBe(null)
    expect(reasonColor('nyss')).toBe(0xffffff)
  })

  test('the readout lists the frame rate, the cars, the fleets on the road and why vehicles wait', () => {
    const lines = debugLines({ fps: 58, cars: 31, fleets: { Tankbilar: { n: 4, held: 1 }, Bussar: { n: 2, held: 0 }, Dumprar: { n: 0, held: 0 } }, held: { car: 2, light: 5, park: 0 } })
    expect(lines.slice(0, 4)).toEqual(['58 fps', 'Bilar: 31', 'Tankbilar: 4 (1 står)', 'Bussar: 2'])
    // (the reasons, most first, none with none)
    expect(lines.slice(4, 8)).toEqual(['', 'Väntar:', '  5 × Rött ljus', '  2 × I kö bakom en bil'])
    expect(lines.at(-1)).toBe('Klicka på ett fordon eller en korsning (K-märket) för att följa den')
  })

  test('the readout copes with no snapshot or missing parts', () => {
    expect(debugLines(null)).toEqual([])
    expect(debugLines({})).toEqual(['0 fps', 'Bilar: 0', '', 'Klicka på ett fordon eller en korsning (K-märket) för att följa den'])
  })

  test('the readout shows the active renderer backend (WebGPU or WebGL 2) when provided', () => {
    expect(debugLines({ fps: 89, backend: 'webgpu', cars: 12 })[0]).toBe('89 fps · WebGPU')
    expect(debugLines({ fps: 60, backend: 'webgl2', cars: 12 })[0]).toBe('60 fps · WebGL 2')
  })

  test('the vehicle followed: what it does and why, its goal and its roads', () => {
    expect(selLines({ name: 'Buss', state: 'moving', why: 'j:right', wt: 4.4, goal: 'Linje Pellinge, av kartan', roads: ['r0', 'r3'] }))
      .toEqual(['Buss', '  Högerregeln (4 s)', '  Mål: Linje Pellinge, av kartan', '  Väg: r0 → r3'])
    expect(selLines({ name: 'Bil', state: 'moving', why: null, wt: 0, speed: 10, goal: 'Av kartan via r6', roads: [] }))
      .toEqual(['Bil', '  Kör', '  49 km/h', '  Mål: Av kartan via r6'])
    expect(selLines({ name: 'Dumper', state: 'tip', why: null, goal: null, boss: true, ghost: false })).toEqual(['Dumper', '  Tippar, tar sig fram'])
    expect(selLines({ name: 'Tankbil', state: 'moving', why: 'light', wt: .4, ghost: true })[1]).toBe('  Rött ljus, kör igenom')
  })
})

describe('debug readout, ids and the log', () => {
  test('the followed vehicle shows its id, route, junction and what holds it', () => {
    const l = selLines({ id: 'BUS-3', kind: 'buss', name: 'Buss', state: 'moving', why: 'ahead', wt: 3, goal: 'Borgå busstation', route: 'BUS:Box:hem', junction: 'K7 r0×r4', by: 'BIL-12' })
    expect(l[0]).toBe('Buss · BUS-3')
    expect(l).toContain('  Rutt: BUS:Box:hem')
    expect(l).toContain('  Korsning: K7 r0×r4')
    expect(l).toContain('  Står bakom: BIL-12')
  })
  test('the junctions where something got stuck, not those with ordinary queues', () => {
    const lines = debugLines({ fps: 1, cars: 0, hot: [{ node: 'K3', name: 'r0×r2', stuck: 40, held: 300, jams: 2 }, { node: 'K4', name: 'r0×r2', stuck: 0, held: 500 }], span: 120.4 })
    expect(lines).toContain('Fastnat (120 s logg):')
    expect(lines).toContain('  K3 r0×r2: 40 s, 2 gånger')
    expect(lines.some(l => l.includes('K4'))).toBe(false)
  })
  test('settle: a queue reads as its head, a ring is a loop, a queue behind a moving one keeps its own reason', () => {
    const out = Object.fromEntries(settle([
      { id: 'A', why: 'j:main' }, { id: 'B', why: 'car', by: 'A' }, { id: 'C', why: 'ahead', by: 'B' },
      { id: 'D', why: 'car', by: 'MOVING' }, { id: 'E', why: 'path', by: 'F' }, { id: 'F', why: 'car', by: 'E' }, { id: 'G', why: 'car' },
    ]).map(h => [h.id, h]))
    expect(out.C).toMatchObject({ why: 'j:main', behind: 'ahead', head: 'A' })
    expect(out.D.why).toBe('car'); expect(out.G.why).toBe('car')
    expect(out.E.loop).toBe(true); expect(out.F.loop).toBe(true)
    expect(out.A).toEqual({ id: 'A', why: 'j:main' })
    expect(settleRows([[1, 2, 3, 'light', 'A', null], [4, 5, 6, 'car', 'B', 'A']])[1]).toEqual([4, 5, 6, 'light', 'B', 'A', false])
    expect(isStuck({ why: 'light' }, LONG_WAIT - 1)).toBe(false); expect(isStuck({ why: 'light' }, LONG_WAIT)).toBe(true)
    expect(isStuck({ why: 'car', loop: true }, 15)).toBe(true)
    // a parked car is parked, not stuck; one queued behind a car parking is held all the same
    expect(isStuck({ why: 'park' }, 500)).toBe(false); expect(isStuck({ why: 'park', behind: 'car', head: 'A' }, LONG_WAIT)).toBe(true)
  })
})

import { fresh, exposeDue, albertStep, gemProject, visibleGem, canGem, GEM_PROJECTS, EXPOSE_JAIL, ALBERT_T } from '../src/game.js'
import { jamLog, exportLog, LOG_README } from '../src/debuglog.js'

describe('no bad ending in debug mode (S.noEnd)', () => {
  test('the story run a second time sends nobody to prison', () => {
    for (const noEnd of [false, true]) {
      const S = fresh()
      Object.assign(S, { exposed: EXPOSE_JAIL - 1, susp: 100, noEnd })
      expect(exposeDue(S)).toBe(true)
      expect(S.jailed).toBe(!noEnd)
    }
  })
  test('Albert does not sabotage', () => {
    for (const noEnd of [false, true]) {
      const S = fresh()
      Object.assign(S, { riotT: ALBERT_T + 5, noEnd })
      expect(albertStep(S)).toBe(!noEnd)
      expect(!!S.albert).toBe(!noEnd)
      expect(!!S.jailed).toBe(!noEnd)
    }
  })
  test("GEM-1's last project, the end, is never carried out", () => {
    const end = GEM_PROJECTS.find(p => p.end)
    for (const noEnd of [false, true]) {
      const S = fresh()
      // (the talk with GEM-Ω over: every question answered)
      Object.assign(S, { gemOn: true, gem: 1e15, stage: 5, noEnd, said: Array(10).fill('ja') })
      for (const p of GEM_PROJECTS) if (p !== end) S.done[p.id] = true
      expect(visibleGem(S)[0]).toBe(end)
      expect(canGem(S, end)).toBe(true)
      expect(gemProject(S, end.id)).toBe(!noEnd)
      expect(!!S.lost).toBe(!noEnd)
    }
  })
})

describe('the saved log asks for details', () => {
  test('what the person saw comes first in the file, and the readme says to start there', () => {
    const file = exportLog(jamLog(), { details: { text: 'BUS-3 står i K4', followed: { id: 'BUS-3' }, camera: [1, 2, 3] } })
    expect(Object.keys(file).slice(0, 2)).toEqual(['readme', 'details'])
    expect(file.details.text).toBe('BUS-3 står i K4')
    expect(LOG_README.some(l => l.startsWith('Start with details'))).toBe(true)
    expect(exportLog(jamLog()).details).toBe(null)
  })
})

describe('fleet caps and the stress test', () => {
  test('normal play draws a small fleet of each', async () => {
    const { MAP_CAP, STRESS_MAX } = await import('../src/caps.js')
    expect(MAP_CAP.dumper).toBe(8)
    expect(MAP_CAP.lastbil).toBe(5)
    expect(STRESS_MAX).toBeGreaterThan(1)
  })

  test('the stress factor is 1 unless debug mode asks for more, and never past STRESS_MAX', async () => {
    const { stressOf } = await import('../src/debug.js')
    const { STRESS_MAX } = await import('../src/caps.js')
    expect(stressOf({})).toBe(1)
    expect(stressOf(null)).toBe(1)
    expect(stressOf({ debugStress: 2 })).toBe(2)
    expect(stressOf({ debugStress: 99 })).toBe(STRESS_MAX)
    expect(stressOf({ debugStress: 'x' })).toBe(1)
  })

  test('Jokerit\'s sticker always lands on one of the dump trucks the map draws', async () => {
    const { fresh, buy, JOK_BY, JOK_SHOWN, JOK_STEP } = await import('../src/game.js')
    const { MAP_CAP } = await import('../src/caps.js')
    expect(JOK_SHOWN).toBe(MAP_CAP.dumper)
    expect(JOK_BY).toBeLessThanOrEqual(JOK_SHOWN)
    // (certain by the JOK_BY-th)
    expect(JOK_STEP * JOK_BY).toBeGreaterThanOrEqual(1)
    for (let run = 0; run < 50; run++) {
      const S = fresh()
      S.money = 1e12; S.done.p_lastbil = true
      for (let i = 0; i < 12; i++) buy(S, 'dumper')
      expect(S.jokIdx.length).toBe(1)
      expect(S.jokIdx[0]).toBeLessThan(MAP_CAP.dumper)
    }
  })

  test('a junction followed: its lights and who waits there, longest first, the stuck marked', () => {
    const held = [{ id: 'BUS-2', why: 'box', for: 80, stuck: true, by: 'BUS-4' }, { id: 'BIL-3', why: 'light', for: 12, stuck: false }]
    const lines = selLines({ cross: true, id: 'K7', name: 'r0×r7', kind: 'ljus', lights: 'r0 rött · r7 grönt', held })
    expect(lines[0]).toBe('K7 · r0×r7 (trafikljus)')
    expect(lines).toContain('  Ljus: r0 rött · r7 grönt')
    expect(lines).toContain('  Väntar här: 2, fast: 1')
    expect(lines).toContain('  ! BUS-2: Ingen plats efter korsningen (80 s), bakom BUS-4')
    expect(lines).toContain('  · BIL-3: Rött ljus (12 s)')
    expect(selLines({ cross: true, id: 'K1', name: 'Rondell r1/r6', kind: 'rondell', held: [] })).toEqual(['K1 · Rondell r1/r6 (rondell)', '  Ingen väntar här'])
    const many = Array.from({ length: CROSS_ROWS + 3 }, (_, i) => ({ id: 'BIL-' + i, why: 'light', for: 1 }))
    expect(selLines({ cross: true, id: 'K2', name: 'r0×r1', held: many }).at(-1)).toBe('  … och 3 till')
  })
})

describe('speeds in debug mode', () => {
  test('km/h from the map\'s units a second (1.35 m a unit)', () => {
    expect(kmhOf(kmh(80))).toBe(80)
    expect(kmhOf(10)).toBe(49)
    expect(kmhOf(undefined)).toBe(0)
  })
  test('a vehicle\'s tag: its id and its speed while it moves', () => {
    expect(tagText({ id: 'BIL-4', speed: kmh(110) })).toBe('BIL-4 · 110')
    expect(tagText({ id: 'TANK-2', speed: 0 })).toBe('TANK-2')
    expect(tagText({ id: 'BUS-1' })).toBe('BUS-1')
  })
})
