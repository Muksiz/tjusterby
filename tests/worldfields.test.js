// Headless tests on the main map for the tractors on their fields (vehicles.js tractorFleet, game.js fieldRows), the
// tankers' ways in and out of Snigel (fleet.js, land.js SNIGEL_TANK), and the ground lying flush with the roundabouts
// and Snigel's lot (roadland.js groundOf rings and pads). Run with `bun test`.
import './canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { mainMap, mainRoutes, mainBoard, restoreMap } from './mainmap.js'
import { ringsOf } from '../src/world/roadland.js'
import { SITES, SNIGEL_TANK, snigelAt } from '../src/world/land.js'

afterAll(restoreMap)

describe('tractors', () => {
  test('each drives rows up and down its field, staying on it, not round in a circle', () => {
    const M0 = mainMap(), [hx, hz] = M0.L.map.home
    const field = { x: hx + 60, z: hz + 40, w: 46, d: 30, a: .3 }
    const B = mainBoard({ fields: [field] }), T = B.vehicles.tractors
    T.set(1)
    const o = B.vehicles.all.find(q => q.userData.kind === 'traktor')
    expect(o).toBeTruthy()
    const c = Math.cos(field.a), s = Math.sin(field.a), seen = []
    for (let t = 0; t < 400; t += .5) {
      T.update(t, false, .5)
      const dx = o.position.x - field.x, dz = o.position.z - field.z, u = dx * c + dz * s, v = -dx * s + dz * c
      expect(Math.abs(u)).toBeLessThanOrEqual(field.w / 2 + .01)
      expect(Math.abs(v)).toBeLessThanOrEqual(field.d / 2 + .01)
      seen.push([u, v])
    }
    // (rows: at several offsets across the field it runs along most of its length)
    const rows = new Set(seen.filter(([u]) => Math.abs(u) < 4).map(([, v]) => Math.round(v / 2)))
    expect(rows.size).toBeGreaterThanOrEqual(4)
  })
})

describe('Snigel', () => {
  const M = mainMap(), R = mainRoutes(M)
  const [x0, z0] = SITES.snigel, a = SITES.snigelFace, c = Math.cos(a), s = Math.sin(a)
  const loc = p => { const dx = p[0] - x0, dz = p[2] - z0; return [dx * c - dz * s, dx * s + dz * c] }
  const drive = (P, sv) => P.side(sv, P.laneAt(sv), [0, 0, 0])
  test('the ways in and out keep apart on the lot and at the mouth', () => {
    const there = R.lastbil.filter(Q => Q.zone != null), back = R.lastbilHem.filter(Q => Q.zoneEnd != null)
    expect(there.length).toBeGreaterThan(0)
    const Q = there[0], B = back[0]
    // (from where it leaves the street to the bay, and from the bay back to the street: not the bay itself, where both are)
    let gap = Infinity
    for (let i = Q.len - 75; i < Q.len - 14; i += .5) for (let j = 14; j < 130; j += .5) {
      const p = drive(Q, i), q = drive(B, j)
      if (Math.abs(loc(p)[0]) > 40 || Math.abs(loc(q)[0]) > 40) continue
      gap = Math.min(gap, Math.hypot(p[0] - q[0], p[2] - q[2]))
    }
    expect(gap).toBeGreaterThan(2.5)
  })
  test('the next one waits inside the mouth on the way in, clear of the way out', () => {
    const Q = R.lastbil.find(P => P.zone != null), B = R.lastbilHem.find(P => P.zoneEnd != null)
    const w = drive(Q, Q.zone), wl = loc(w)
    expect(Math.abs(wl[0] - SNIGEL_TANK.wait)).toBeLessThan(1)
    // (the way out passes it a lane and more away: a tanker is about 2.5 wide)
    let near = Infinity
    for (let j = 0; j < B.len; j += .5) { const q = drive(B, j); near = Math.min(near, Math.hypot(q[0] - w[0], q[2] - w[2])) }
    expect(near).toBeGreaterThan(4.5)
  })
})

describe('the ground', () => {
  const M = mainMap(), L = M.L
  test('lies flush with every roundabout, all round its ring', () => {
    const rings = ringsOf(L.net.N)
    expect(rings.length).toBeGreaterThan(0)
    for (const nd of rings) for (let k = 0; k < 24; k++) for (const r of [nd.ring.ri, nd.ring.ro - .3]) {
      const x = nd.x + Math.cos(k * Math.PI / 12) * r, z = nd.z + Math.sin(k * Math.PI / 12) * r
      expect(Math.abs(L.height(x, z) - nd.y)).toBeLessThan(.3)
    }
  })
  test('is level under Snigel\'s lot', () => {
    const [x0, x1, z0, z1] = SNIGEL_TANK.lot, ys = []
    for (let x = x0 + 1; x < x1 - 1; x += 3) for (let z = z0 + 1; z < z1 - 1; z += 3) ys.push(L.height(...snigelAt(x, z)))
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(.05)
  })
})
