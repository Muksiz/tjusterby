// The dump trucks' winter round (land.js SNOW_TIPS, SNOW_PILES, GRAVEL_PITS, fleet.js placeDirt/fleetRoutes legs,
// vehicles.js roam nextStop): gravel to their tips, snow from a pile to the river at Svinö, gravel from a pit (or the
// yard) back to their tips. Trucks are put near the ends of their legs (no whole trips in real time).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainMap, mainRoutes, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { SNOW_TIPS, SNOW_PILES, GRAVEL_PITS, TIPS, TIP_SPEC, WINTER_SPEC, oldAt, snowEnd } from '../src/world/land.js'
import { TIP_AT } from '../src/world/fleet.js'

afterAll(() => restoreMap())

describe('where the snow tip is', () => {
  test('a spur off Svinövägen down to the river bank, and a route from the yard along it', () => {
    const M = mainMap(), R = mainRoutes(M)
    const sp = SNOW_TIPS.svino
    expect(sp).toBeDefined()
    const [a, b] = sp, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    // (at Svinö: the south end of Svinövägen, by the river mouth)
    expect(Math.hypot(a[0] - 1855, a[1] - 580)).toBeLessThan(60)
    // from the road's edge, over dry land, to the water's edge
    expect(M.L.roadD(a[0], a[1])).toBeLessThan(4)
    // (long enough for the loader and its heap beside where the truck stands, off the road)
    expect(l).toBeGreaterThan(15)
    for (let k = 0; k <= 1; k += .1) expect(M.water(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)).toBe(false)
    expect(M.water(b[0] + u[0] * 2, b[1] + u[1] * 2)).toBe(true)
    const Q = R.snowTips.svino
    expect(Q.snowTip).toBe('svino')
    expect(Q.goal).toContain('Svinö')
    const e = snowEnd(sp), _p = [0, 0, 0]
    Q.side(Q.len, 0, _p)
    expect(Math.hypot(_p[0] - e[0], _p[2] - e[1])).toBeLessThan(1)
  })
})

describe('the winter round', () => {
  let B, D
  const step = (n, dt = .1) => { for (let i = 0; i < n; i++) B.vehicles.update(0, dt, false, 0) }
  const until = (f, n = 3000) => { for (let i = 0; i < n; i++) { if (f()) return true; step(1) } return f() }
  beforeAll(() => { B = mainBoard({ on: mainMap() }); D = B.vehicles.dumpers; D.set(0) })
  afterAll(() => { B.vehicles.weather(0, 0); D.set(0) })

  test('stops beside the way: the snow piles and gravel pits on open ground, legs between them', () => {
    const M = mainMap(), R = mainRoutes(M)
    // (placed by the game's rules: each spur from the edge of a street near its point; an unplaced tip would be left
    // where the old board had it, off any street)
    const near = { ...Object.fromEntries(Object.entries(TIP_SPEC).map(([k, s]) => ['tip ' + k, [TIPS[k], TIP_AT[k] ?? oldAt(...s[1])]])),
      ...Object.fromEntries(Object.entries(WINTER_SPEC.piles).map(([k, at]) => ['pile ' + k, [SNOW_PILES[k], at]])),
      ...Object.fromEntries(Object.entries(WINTER_SPEC.pits).map(([k, at]) => ['pit ' + k, [GRAVEL_PITS[k], at]])) }
    for (const [name, [sp, at]] of Object.entries(near)) {
      expect(sp, name).toBeDefined()
      expect(M.L.roadD(...sp[0]), name).toBeLessThan(4)
      expect(M.L.roadD(...sp[1]), name).toBeGreaterThan(3)
      expect(Math.hypot(sp[0][0] - at[0], sp[0][1] - at[1]), name).toBeLessThan(300)
    }
    expect(Object.keys(SNOW_PILES).sort()).toEqual(['kungsporten'])  // (Tjusterby's dropped: it stood beside the tip, #316)
    expect(Object.keys(GRAVEL_PITS).sort()).toEqual(['borga', 'e18'])
    for (const id of ['pile:kungsporten']) expect(R.legs[`${id}>snow:svino`]).toBeDefined()
    for (const id of ['pit:e18', 'pit:borga']) { expect(R.legs[`snow:svino>${id}`]).toBeDefined(); expect(R.legs[`${id}>tip:tjusterby`]).toBeDefined() }
    for (const k of Object.keys(TIPS)) expect(Object.keys(R.legs).some(id => id.startsWith(`tip:${k}>pile:`))).toBe(true)
  })

  test('gravel to its tip, snow from a pile to the river at Svinö, gravel from a pit back to its tip; home in summer', () => {
    B.vehicles.weather(1, 0)
    D.set(1)
    const v = D.list[0], ud = v.obj.userData
    const kind = () => (ud.load.visible ? ud.carries ?? 'gravel' : null)
    // home: loaded with sand for its own tip
    expect(D.sendHome(v.obj)).toBe(true)
    expect(until(() => ud.load.visible && v.dir > 0)).toBe(true)
    expect(ud.carries).toBe('sand')
    const tip = v.P.tipKey
    expect(tip).toBeDefined()
    // (each leg, put near its end) at its tip it tips, and turns onto the leg to a snow pile
    v.s = v.P.len - 25
    let tipped = false
    expect(until(() => { tipped ||= v.tip; return v.P.leg && v.P.from === `tip:${tip}` && !v.tip && !v.turn && v.wait <= 0 })).toBe(true)
    expect(tipped).toBe(true); expect(kind()).toBe(null)
    expect(v.P.to.startsWith('pile:')).toBe(true)
    // at the pile the loader there fills it with snow, and it sets off for Svinö
    v.s = v.P.len - 25
    let seen = false
    expect(until(() => { seen ||= D.stopLoads().some(q => q.obj === v.obj); return v.P.leg && v.P.from.startsWith('pile:') && v.fillKind == null && !v.turn && v.wait <= 0 })).toBe(true)
    expect(seen).toBe(true); expect(kind()).toBe('snow')
    expect(v.P.to).toBe('snow:svino')
    // at Svinö it tips the snow into the river, then off for gravel: to the nearer of a pit and the yard
    v.s = v.P.len - 25
    tipped = false
    expect(until(() => { tipped ||= v.tip && ud.carries === 'snow'; return tipped && !v.tip && !v.turn && v.wait <= 0 })).toBe(true)
    expect(kind()).toBe(null)
    expect(v.P.leg ? v.P.from : 'yard').toBe('snow:svino')
    expect(v.P.to.startsWith('pit:')).toBe(true)
    // at the pit it is filled with gravel and heads for its own tip
    v.s = v.P.len - 25
    expect(until(() => v.P.leg && v.P.from.startsWith('pit:') && v.fillKind == null && !v.turn && v.wait <= 0)).toBe(true)
    expect(kind()).toBe('sand')
    expect(v.P.to).toBe(`tip:${tip}`)
    // summer: from its tip home along its own path, or the way home that path has (hem: the E18's other carriageway)
    B.vehicles.weather(0, 0)
    v.s = v.P.len - 25
    expect(until(() => !v.P.leg && v.dir < 0)).toBe(true)
    const own = B.infra.routes.dumpers[tip]
    expect(v.P === own || v.P === own.hem).toBe(true)
  }, 30000)
})

describe('snow on the low ground', () => {
  test('the snow tip patch and the fields by the river at Svinö are under the snow in winter (winter.js SNOW_LINE)', async () => {
    const { SNOW_LINE } = await import('../src/world/winter.js')
    const M = mainMap(); mainRoutes(M)
    const [a, b] = SNOW_TIPS.svino
    for (const [x, z] of [a, snowEnd([a, b]), [1880, 545], [1765, 470]]) if (!M.water(x, z)) expect(M.L.height(x, z)).toBeGreaterThanOrEqual(SNOW_LINE[1])
  })
})
