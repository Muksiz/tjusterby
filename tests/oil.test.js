// Sköldvik's refinery from the inside (oilplan.js, oilwalk.js, oiltrucks.js, oillight.js): the way in and out, that every
// floor laid can be climbed to and nobody gets out, off the edge or aboard Eagle S, that the woods stand where the map has
// them, and that Näste's trucks keep coming.
import './canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { BOX, DECK, FLARE_AT, GATE_AT, LOTS, PARK, SEA, SHIP_AT, SPAWN, X, Z, buildPlan, fromHarbour, ground, inside, mapX, mapZ, whereAt, wooded } from '../src/world/oilplan.js'
import { BODY, createClimber, createEnv, grab, stepClimber } from '../src/world/oilwalk.js'
import { reach } from '../src/world/oilreach.js'
import { PARKED, createTrucks } from '../src/world/oiltrucks.js'
import { LAMPS, lightSteps, reachOf } from '../src/world/oillight.js'
import { oilDoor, oilEntryAt, oilExitPose } from '../src/world/oilentry.js'
import { PLACES, placeAt, placeOfKind } from '../src/world/fpplaces.js'
import { FLARES, GATE, STACKS, TANKS, UNITS } from '../src/world/refineryplan.js'

let plan, env
beforeAll(() => { plan = buildPlan(); env = createEnv(plan.site, ground) })
afterAll(() => { plan = env = null })
const lcg = s => () => (s = s * 16807 % 2147483647) / 2147483647
const walk = (me, input, secs, dt = 1 / 30) => { let ev = null; for (let t = 0; t < secs; t += dt) ev = stepClimber(me, input, dt, env) ?? ev; return ev }

describe('the way in and out', () => {
  test('the main gate takes the player in, on foot and by a click', () => {
    const [x, z] = oilDoor()
    expect(placeAt(x, z)).toEqual({ id: 'raffinaderi', near: true, enter: true })
    expect(oilEntryAt(x - 10, z)).toEqual({ near: true, enter: false })
    expect(oilEntryAt(x - 40, z).near).toBe(false)
    expect(placeOfKind('refinery')).toBe('raffinaderi')
  })
  test('one comes out before the gate, not in it, facing away', () => {
    const p = oilExitPose()
    expect(oilEntryAt(p.x, p.z).enter).toBe(false)
    expect(p.x).toBeLessThan(GATE.x)
    expect(-Math.sin(p.yaw)).toBeLessThan(-.9)
    expect(Math.hypot(p.x - PLACES.raffinaderi.at[0], p.z - PLACES.raffinaderi.at[1])).toBeLessThan(PLACES.raffinaderi.reach)
  })
  test('one starts on the ground inside, free to walk on', () => {
    const me = createClimber(SPAWN)
    walk(me, { f: 1 }, 3)
    expect(Math.hypot(me.x - SPAWN.x, me.z - SPAWN.z)).toBeGreaterThan(8)
    expect(inside(me.x, me.z)).toBe(true)
  })
  test('out through the gate is the only way past the fence', () => {
    const out = createClimber({ ...SPAWN, yaw: Math.PI / 2 })
    walk(out, { f: 1 }, 6)
    expect(out.x).toBeLessThan(GATE_AT.x - 5)
    const r = lcg(5)
    for (let i = 0; i < 24; i++) {
      // run at the fence from somewhere inside, all round
      const a = i / 24 * Math.PI * 2, me = createClimber({ x: r() * 40 - 20 - 88, z: r() * 60 - 40, y: 0, yaw: a })
      for (let k = 0; k < 40; k++) { walk(me, { f: 1, run: true }, 1); if (k % 5 === 4) me.yaw += (r() - .5) * 1.4; if (me.x < GATE_AT.x - 4) break }
      if (me.x < GATE_AT.x - 4 && Math.abs(me.z - GATE_AT.z) < 40) continue
      expect(inside(me.x, me.z) || me.x > X(970)).toBe(true)
      expect(me.y).toBeGreaterThan(DECK - .1)
    }
  }, 60000)
})

describe('climbing', () => {
  test('every floor over the ground, and every ladder, can be reached', () => {
    const { met } = reach(env), { site } = plan
    const lost = site.decks.filter(d => d.y > .5 && !met.decks.has(d))
    expect(site.decks.length).toBeGreaterThan(600)
    // (the odd tank's rim whose steps start on its bund's own floor, which the flood takes for open ground)
    expect(lost.map(d => whereAt(d.x ?? d.x0, d.z ?? d.z0, d.y)).filter(n => n !== 'Cisternparken')).toEqual([])
    expect(lost.length).toBeLessThan(4)
    expect(site.ladders.filter(l => !met.ladders.has(l))).toEqual([])
    // the tops: every stack's and flare's galleries, the tall columns
    const tops = [...met.decks].map(d => d.y).sort((a, b) => b - a)
    expect(tops[0]).toBeGreaterThan(60)
    for (const f of FLARE_AT) expect([...met.decks].some(d => d.y > 55 && Math.hypot((d.x ?? (d.x0 + d.x1) / 2) - f.x, (d.z ?? (d.z0 + d.z1) / 2) - f.z) < 8)).toBe(true)
  }, 60000)
  test('up a ladder with forward, down with back, and off at both ends', () => {
    const l = plan.site.ladders.find(q => q.y0 < .3 && q.y1 > 5), me = createClimber({ x: l.x, z: l.z, y: l.y0, yaw: Math.atan2(-l.fx, -l.fz) })
    grab(me, { ladder: l, end: 'foot' })
    expect(walk(me, { f: 1 }, (l.y1 - l.y0) / BODY.climb + 2)).toBeTruthy()
    expect(me.on).toBe(null)
    expect(me.y).toBeCloseTo(l.y1, 1)
    grab(me, env.ladderAt(me.x, me.z, me.y))
    walk(me, { f: -1 }, (l.y1 - l.y0) / BODY.climb + 3)
    expect(me.on).toBe(null)
    expect(me.y).toBeLessThan(l.y0 + .6)
  })
  test('a ledge without stairs stops the walker', () => {
    const d = plan.site.decks.find(q => !q.r1 && q.y > 12 && q.x1 - q.x0 > 12 && q.z1 - q.z0 > 12)
    for (let i = 0; i < 8; i++) { const me = createClimber({ x: (d.x0 + d.x1) / 2, z: (d.z0 + d.z1) / 2 + 1.5, y: d.y, yaw: i * .785 }); for (let t = 0; t < 8; t += 1 / 30) { const y = me.y; stepClimber(me, { f: 1, run: true }, 1 / 30, env); expect(y - me.y).toBeLessThan(BODY.drop) } }
  })
  test('the control room is up its stairs, with its desk, its button and its coffee', () => {
    const { met } = reach(env), id = k => plan.site.spots.find(s => s.id === k)
    for (const k of ['seat', 'flare', 'coffee', 'model', 'ship']) expect(id(k)).toBeTruthy()
    expect([...met.decks].some(d => Math.abs(d.y - id('seat').y) < .1 && id('seat').x > d.x0 && id('seat').x < d.x1 && id('seat').z > d.z0 && id('seat').z < d.z1)).toBe(true)
    expect(whereAt(id('seat').x, id('seat').z, id('seat').y)).toBe('Kontrollrummet')
  }, 30000)
})

describe('Eagle S', () => {
  test('lies at the jetty, and nothing on her can be stood on', () => {
    const [x, z] = fromHarbour(SHIP_AT.x, SHIP_AT.z)
    expect(plan.ship.chunks.get('ship').main.n).toBeGreaterThan(5000)
    for (let u = -100; u <= 100; u += 4) for (const w of [-12, -6, 0, 6, 12]) { const [px, pz] = fromHarbour(SHIP_AT.x + u, SHIP_AT.z + w); for (const y of [DECK, 0, 6, 12]) expect(env.floorAt(px, pz, y)).toBeLessThan(SEA) }
    expect(Math.hypot(x - X(1009), z - Z(1546))).toBeLessThan(80)
  })
  test('the jetty is walked out to, and its railings hold', () => {
    const [x, z] = fromHarbour(-30, 0), r = lcg(9)
    for (let i = 0; i < 16; i++) { const me = createClimber({ x, z, y: DECK, yaw: i * .39 }); for (let k = 0; k < 14; k++) { walk(me, { f: 1, run: true }, 1); me.yaw += (r() - .5) * 2 } expect(me.y).toBeGreaterThan(DECK - .1) }
  })
})

describe('the layout is the map\'s', () => {
  test('units, tanks and stacks stand where the map has them', () => {
    const { site } = plan, by = (x, z, r) => site.solids.some(o => o.ax === undefined && Math.hypot(o.x - x, o.z - z) < r)
    for (const u of UNITS) expect(by(X(u.x), Z(u.z), u.w * 2.4)).toBe(true)
    for (const t of TANKS) expect(by(X(t.x), Z(t.z), 1)).toBe(true)
    for (const [x, z] of [...STACKS, ...FLARES]) expect(by(X(x), Z(z), 4)).toBe(true)
    expect(mapX(X(800))).toBeCloseTo(800); expect(mapZ(Z(1500))).toBeCloseTo(1500)
  })
  test('there is forest on the hills, none on the asphalt, and the old corner is overgrown', () => {
    const trees = plan.site.plants.filter(p => /spruce|pine|birch/.test(p.kind)), at = p => whereAt(p.x, p.z)
    expect(trees.length).toBeGreaterThan(1500)
    expect(trees.filter(p => wooded(p.x, p.z)).length).toBeGreaterThan(1200)
    for (const p of trees) expect(p.x > PARK[0] && p.x < PARK[2] && p.z > PARK[1] && p.z < PARK[3]).toBe(false)
    const old = plan.site.plants.filter(p => at(p) === 'Gamla delen')
    for (const k of ['ivy', 'fern', 'grass', 'fireweed', 'birch', 'hang']) expect(old.some(p => p.kind === k)).toBe(true)
    // (nothing of it is lit)
    expect(plan.site.lamps.filter(l => l.kind !== 'red' && at(l) === 'Gamla delen').length).toBeLessThan(12)
  })
  test('faces are wound the way their normals point', () => {
    for (const s of [plan.site, plan.harbour, plan.ship]) for (const c of s.chunks.values()) for (const k of ['main', 'fine', 'grate']) {
      const { pos: P, nrm: N, idx, m, n } = c[k]
      let bad = 0
      for (let i = 0; i < m; i += 3) { const [a, b, e] = [idx[i], idx[i + 1], idx[i + 2]], u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), v = [0, 1, 2].map(q => P[e * 3 + q] - P[a * 3 + q]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if ([a, b, e].reduce((t, w) => t + f[0] * N[w * 4] + f[1] * N[w * 4 + 1] + f[2] * N[w * 4 + 2], 0) < -1e-3) bad++ }
      expect(bad).toBe(0)
      for (let i = 0; i < n * 3; i += 97) expect(Number.isFinite(P[i])).toBe(true)
    }
  }, 60000)
})

describe('Näste\'s trucks', () => {
  test('come and go for twenty minutes without a jam, waiting for the barrier', () => {
    const T = createTrucks({ rnd: lcg(77) }), trips = T.list.map(() => 0)
    let stuck = 0, early = 0
    for (let i = 0; i < 20 * 60 * 20; i++) {
      const was = T.list.map(t => t.out); T.update(1 / 20)
      T.list.forEach((t, k) => { if (t.out && !was[k]) trips[k]++; stuck = Math.max(stuck, t.stuck); if (!t.out) t.route.bars.forEach((s, b) => { if (s !== null && Math.abs(s - t.s - 9.4) < .4 && T.bars[b] < .5) early++ }) })
    }
    for (const n of trips) expect(n).toBeGreaterThan(1)
    expect(stuck).toBeLessThan(40)
    expect(early).toBe(0)
  }, 60000)
  test('load at the bays, rest in the park, and never drive through one another', () => {
    const T = createTrucks({ rnd: lcg(3) }), seen = new Set()
    let least = 99
    for (let i = 0; i < 12 * 60 * 20; i++) {
      T.update(1 / 20)
      const on = T.list.filter(t => !t.out)
      for (const t of on) if (t.loading) seen.add(t.bay ? 'bay' : 'lot')
      if (i % 10 === 0) for (const a of on) for (const b of on) if (a.id < b.id) least = Math.min(least, Math.hypot(a.x + Math.cos(a.h) * 6 - b.x - Math.cos(b.h) * 6, a.z - Math.sin(a.h) * 6 - b.z + Math.sin(b.h) * 6))
    }
    expect([...seen].sort()).toEqual(['bay', 'lot'])
    expect(least).toBeGreaterThan(2.4)
    expect(PARKED.length).toBeLessThan(LOTS.length)
  }, 60000)
  test('stop for somebody in their way, and nobody walks through them', () => {
    const T = createTrucks({ rnd: lcg(8) }), t = T.list[2], p = { x: 0, z: 0 }
    const [x, z] = t.route.p[Math.round((t.s + 26) * 2)], you = { x, z, y: 0 }
    for (let i = 0; i < 400; i++) T.update(1 / 20, you)
    expect(t.v).toBe(0)
    expect(T.push(you.x, you.z, 0, BODY.r, p)).toBe(false)
    expect(T.push(t.x + Math.cos(t.h) * 6, t.z - Math.sin(t.h) * 6, 0, BODY.r, p)).toBe(true)
    expect(T.push(t.x + Math.cos(t.h) * 6, t.z - Math.sin(t.h) * 6, 8, BODY.r, p)).toBe(false)
  })
})

describe('the light', () => {
  test('is brightest by a lamp, from the lamp, and ends where the lamp reaches no more', () => {
    const lamp = { x: 50, y: 10, z: 50, kind: 'sodium', k: 1 }, it = lightSteps([lamp], { x0: 0, x1: 120, y0: 0, y1: 30, z0: 0, z1: 120 }, [3, 3])
    let s = it.next(); while (!s.done) s = it.next()
    const { w, h, light, way } = s.value, cell = (x, y, z) => (Math.floor(z / 3) * h + Math.floor(y / 3)) * w + Math.floor(x / 3)
    const near = cell(50, 6, 50), off = cell(68, 6, 50)
    expect(light[near * 4]).toBeGreaterThan(light[off * 4] * 5)
    expect(light[off * 4]).toBeGreaterThan(light[off * 4 + 2]) // orange
    expect(way[off * 4]).toBeLessThan(80) // it comes from -x
    expect(light[cell(50 + Math.min(66, reachOf(lamp) + 6), 6, 50) * 4]).toBe(0)
  })
  test('every lamp stands inside the site or on its jetty', () => {
    for (const l of plan.site.lamps) { expect(LAMPS[l.kind]).toBeTruthy(); expect(l.x).toBeGreaterThan(BOX.x0 - 30); expect(l.x).toBeLessThan(BOX.x1 + 120); expect(Number.isFinite(l.y)).toBe(true) }
    expect(plan.site.lamps.length).toBeGreaterThan(1200)
  })
})
