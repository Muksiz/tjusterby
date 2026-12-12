// The snow tip at Svinö (land.js SNOW_TIPS, fleet.js placeDirt/fleetRoutes, vehicles.js roam): in winter Box Schakt's
// loader fills the dump trucks with the yard's snow, they tip it into the river at Svinö, the loader there fills them
// with gravel and they tip that at the yard. Trucks are put near the ends of their trips (no whole trips in real time).
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainMap, mainRoutes, mainBoard, restoreMap } from './mainmap.js'
import { SNOW_TIPS, snowEnd } from '../src/world/land.js'

describe('where the snow tip is', () => {
  afterAll(() => restoreMap())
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

describe('the winter haul', () => {
  let B, D
  const step = (n, dt = .1) => { for (let i = 0; i < n; i++) B.vehicles.update(0, dt, false, null, 0) }
  const until = (f, n = 3000) => { for (let i = 0; i < n; i++) { if (f()) return true; step(1) } return f() }
  beforeAll(() => { B = mainBoard(); D = B.vehicles.dumpers; D.set(0) })
  afterAll(() => { B.vehicles.weather(0, 0); D.set(0); restoreMap() })

  test('snow from the yard to the river, gravel from there back to the yard; in summer the usual tips', () => {
    B.vehicles.weather(1, 0)
    D.set(1)
    const v = D.list[0], ud = v.obj.userData
    // home: loaded with snow, for Svinö
    expect(D.sendHome(v.obj)).toBe(true)
    expect(until(() => ud.load.visible && v.dir > 0)).toBe(true)
    expect(ud.carries).toBe('snow')
    expect(v.P.snowTip).toBe('svino')
    // (put near the end of the trip) it tips the snow, and is filled with gravel by the loader there
    v.s = v.P.len - 25
    let tipped = false, filling = false
    expect(until(() => { tipped ||= v.tip && ud.carries === 'snow'; filling ||= !!D.gravelLoading(); return v.dir < 0 && ud.load.visible && ud.carries === null && !v.gravel })).toBe(true)
    expect(tipped).toBe(true); expect(filling).toBe(true)
    expect(ud.carries).toBe(null)
    expect(v.wait).toBeLessThanOrEqual(0)
    // (put near the yard on the way back) it tips the gravel at home and takes the next load of snow
    v.s = Math.min(v.s, 40)
    let tipHome = false
    expect(until(() => { tipHome ||= v.tip && v.s === 0 && ud.carries === null; return tipHome && ud.load.visible && ud.carries === 'snow' })).toBe(true)
    // summer: back to its own tip, with gravel as drawn
    B.vehicles.weather(0, 0)
    expect(D.sendHome(v.obj)).toBe(true)
    expect(until(() => !v.gear && ud.load.visible && v.dir > 0)).toBe(true)
    expect(v.P.snowTip).toBeUndefined()
    expect(ud.carries).toBe(null)
  }, 30000)
})

describe('snow on the low ground', () => {
  afterAll(() => restoreMap())
  test('the snow tip patch and the fields by the river at Svinö are under the snow in winter (winter.js SNOW_LINE)', async () => {
    const { SNOW_LINE } = await import('../src/world/winter.js')
    const M = mainMap(); mainRoutes(M)
    const [a, b] = SNOW_TIPS.svino
    for (const [x, z] of [a, snowEnd([a, b]), [1880, 545], [1765, 470]]) if (!M.water(x, z)) expect(M.L.height(x, z)).toBeGreaterThan(SNOW_LINE[1])
  })
})
