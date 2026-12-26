// Headless tests on the main map for the tractors on their fields (vehicles.js tractorFleet, game.js fieldRows), the
// tankers' ways in and out of Snigel (fleet.js, land.js SNIGEL_TANK), and the ground lying flush with the roundabouts
// and Snigel's lot (roadland.js groundOf rings and pads). Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { mainMap, mainRoutes, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { ringsOf } from '../src/world/roadland.js'
import { SITES, SNIGEL_TANK, snigelAt } from '../src/world/land.js'
import { radiusAt } from '../src/world/corners.js'

afterAll(restoreMap)

describe('tractors', () => {
  test('each drives rows up and down its field, staying on it, not round in a circle', () => {
    const M0 = mainMap(), [hx, hz] = M0.L.map.home
    const field = { x: hx + 60, z: hz + 40, w: 46, d: 30, a: .3 }
    const B = mainBoard({ on: M0, fields: [field] }), T = B.vehicles.tractors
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
    // (from where it leaves the street to the bay, and from the bay back to the street: not the bay itself, where both are,
    // nor Snigels infart, where each keeps its lane like any car)
    let gap = Infinity
    const onRoad = p => M.L.roadD(p[0], p[2]) <= 0
    for (let i = Q.len - 75; i < Q.len - 14; i += .5) for (let j = 14; j < 130; j += .5) {
      const p = drive(Q, i), q = drive(B, j)
      if (Math.abs(loc(p)[0]) > 40 || Math.abs(loc(q)[0]) > 40 || (onRoad(p) && onRoad(q))) continue
      gap = Math.min(gap, Math.hypot(p[0] - q[0], p[2] - q[2]))
    }
    expect(gap).toBeGreaterThan(2.5)
  })
  test('never doubles back on the lot: no fold in the way in or out that reads as reversing', () => {
    // (the heading over the last 1.5 units against the next 1.5: under 100 degrees, from where it leaves the street)
    const fold = (P, s0, s1) => {
      let worst = 0
      for (let sv = s0 + 1.5; sv < s1 - 1.5; sv += .5) {
        const a = drive(P, sv - 1.5), b = drive(P, sv), c = drive(P, sv + 1.5)
        const h0 = Math.atan2(b[2] - a[2], b[0] - a[0]), h1 = Math.atan2(c[2] - b[2], c[0] - b[0])
        worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0))))
      }
      return worst
    }
    const Q = R.lastbil.find(P => P.zone != null), B = R.lastbilHem.find(P => P.zoneEnd != null)
    expect(fold(Q, Q.len - 75, Q.len)).toBeLessThan(1.75)
    expect(fold(B, 0, 130)).toBeLessThan(1.75)
  })
  test('turns in off Snigels infart and back out onto it in long, wide curves, not round a corner', () => {
    // (the lane driven on Snigel's side of the roundabout, from the street to the lids and from the lids back to it:
    // no bend tighter than 5; the loop round the shop is 10.5)
    const Q = R.lastbil.find(P => P.zone != null), B = R.lastbilHem.find(P => P.zoneEnd != null)
    for (const [P, s0, s1] of [[Q, Q.len - 75, Q.len - 3], [B, 3, 130]]) {
      const pts = []
      for (let sv = s0; sv <= s1; sv += .5) { const p = drive(P, sv); pts.push([p[0], p[2], P.ids[P.index(sv)]]) }
      for (let i = 1; i < pts.length - 1; i++) if (pts[i][2] !== 'ring' && loc([pts[i][0], 0, pts[i][1]])[0] < 22) expect(radiusAt(pts, i)).toBeGreaterThan(5)
    }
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

describe('Box Schakt', () => {
  test('the dumpers keep to their own lane from the yard out to the street, so one in passes one out', () => {
    const R = mainRoutes(mainMap()), all = [...Object.values(R.dumpers), ...(R.coffee ?? [])]
    expect(all.length).toBeGreaterThan(0)
    // (past the loading spot, through the gate and along the track to the street: well off the middle each way)
    for (const P of all) for (let s = 10; s < 60; s += 1) expect(P.laneAt(s)).toBeGreaterThan(1.2)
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
  test('eases away from every roundabout, with no step down just past its edge', () => {
    // (the ground may fall away at most 1 in 2 from the ring's outer edge: not straight down under it)
    for (const nd of ringsOf(L.net.N)) for (let k = 0; k < 48; k++) for (const dr of [.5, 1.5, 2.5, 3.5, 5, 7]) {
      const a = k * Math.PI / 24, r = nd.ring.ro + dr, x = nd.x + Math.cos(a) * r, z = nd.z + Math.sin(a) * r
      expect(nd.y - .1 - L.height(x, z) - dr * .5).toBeLessThan(.05)
    }
  })
  test('nowhere rises over Snigel\'s lot, out to its edges', () => {
    const [x0, x1, z0, z1] = SNIGEL_TANK.lot, y = L.height(...snigelAt((x0 + x1) / 2, (z0 + z1) / 2))
    for (let x = x0; x <= x1; x += 1) for (const z of [z0, z0 + .5, z1 - .5, z1]) expect(L.height(...snigelAt(x, z))).toBeLessThan(y + .02)
    for (let z = z0; z <= z1; z += 1) for (const x of [x0, x0 + .5, x1 - .5, x1]) expect(L.height(...snigelAt(x, z))).toBeLessThan(y + .02)
  })
  test('is level under Snigel\'s lot', () => {
    const [x0, x1, z0, z1] = SNIGEL_TANK.lot, ys = []
    for (let x = x0 + 1; x < x1 - 1; x += 3) for (let z = z0 + 1; z < z1 - 1; z += 3) ys.push(L.height(...snigelAt(x, z)))
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(.05)
  })
})
