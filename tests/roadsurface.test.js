// The road's surface (src/world/roadsurface.js): the carriageway lies flat between the segment's own rows, faces up and
// carries the tints in its vertex colours; the shoulder and verge beside it follow the ground, lie down on a bridge and
// draw in where the segment meets a junction. And the asphalt picture it is drawn over (asphalt.js).
import { test, expect, describe } from 'bun:test'
import { roadSurface, SURFACED } from '../src/world/roadsurface.js'
import { asphalt, normalOf } from '../src/world/asphalt.js'

// a straight road along +x from (0, 0) to (len, 0), w wide, samples every 1.5; the right-hand side is +z
const road = (len = 60, w = 5, y = 10) => {
  const S = []
  for (let s = 0; s <= len + 1e-6; s += 1.5) S.push({ x: s, z: 0, y, rx: 0, rz: 1, s, row: [[s, y, -w / 2], [s, y, w / 2]] })
  return S
}
const pos = g => g.attributes.position, tri = (g, t) => [0, 1, 2].map(k => g.index.array[t * 3 + k])
const up = (g, t) => {
  const [a, b, c] = tri(g, t).map(i => [pos(g).getX(i), pos(g).getY(i), pos(g).getZ(i)])
  const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2]
  return uz * vx - ux * vz   // the normal's y: (b - a) x (c - a)
}

describe('the carriageway', () => {
  test('is for the country roads, the ramps and the motorway', () => { expect([...SURFACED].sort()).toEqual(['motorvag', 'ramp', 'vag']) })

  test('lies flat between the segment rows, as wide as the road is', () => {
    const { road: g } = roadSurface(road(), 'vag', { ground: () => 10, thinned: false })
    const P = pos(g)
    let lo = Infinity, hi = -Infinity, y0 = Infinity, y1 = -Infinity
    for (let i = 0; i < P.count; i++) { lo = Math.min(lo, P.getZ(i)); hi = Math.max(hi, P.getZ(i)); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)) }
    expect(lo).toBeCloseTo(-2.5, 5); expect(hi).toBeCloseTo(2.5, 5); expect(y0).toBeCloseTo(10, 5); expect(y1).toBeCloseTo(10, 5)
  })

  test('every triangle faces up, and the normals say so', () => {
    const { road: g, edge } = roadSurface(road(), 'vag', { ground: () => 9.9, taper: [false, false], thinned: false })
    for (const geo of [g, edge]) {
      for (let t = 0; t < geo.index.count / 3; t++) expect(up(geo, t)).toBeGreaterThan(0)
      for (let i = 0; i < geo.attributes.normal.count; i++) expect(geo.attributes.normal.getY(i)).toBeGreaterThan(.9)
    }
  })

  test('follows a row that is not straight across (a junction end, a merge lane)', () => {
    const S = road(); S[0].row = [[0, 10, -4], [0, 10, 1.5]]
    const { road: g } = roadSurface(S, 'vag', { ground: () => 10, thinned: false })
    let lo = Infinity
    for (let i = 0; i < pos(g).count; i++) if (pos(g).getX(i) === 0) lo = Math.min(lo, pos(g).getZ(i))
    expect(lo).toBeCloseTo(-4, 5)
  })

  test('the vertex colours tint it: darker on the motorway, and patches of repair now and then', () => {
    const lum = (g, i) => g.attributes.color.getX(i)
    const a = roadSurface(road(), 'vag', { ground: () => 10, thinned: false }).road, b = roadSurface(road(), 'motorvag', { ground: () => 10, thinned: false }).road
    expect(lum(b, 20)).toBeLessThan(lum(a, 20))
    // (the first samples are in a patch, a column is 7 vertices)
    expect(lum(a, 3)).toBeLessThan(lum(a, 7 * 5 + 3))
  })

  test('the texture runs along the road at one density', () => {
    const { road: g } = roadSurface(road(), 'vag', { ground: () => 10, thinned: false })
    const uv = g.attributes.uv, n = uv.count / 7
    expect(uv.getY(7 * (n - 1))).toBeCloseTo(60 * .42, 5)
    expect(uv.getX(6) - uv.getX(0)).toBeCloseTo(5 * .42, 5)
  })
})

describe('the shoulder and the verge', () => {
  const spread = g => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < pos(g).count; i++) { lo = Math.min(lo, pos(g).getZ(i)); hi = Math.max(hi, pos(g).getZ(i)) } return [lo, hi] }
  const at = (g, x) => { const out = []; for (let i = 0; i < pos(g).count; i++) if (Math.abs(pos(g).getX(i) - x) < 1e-6) out.push([pos(g).getZ(i), pos(g).getY(i)]); return out }

  test('reach 2.1 beyond each edge of a road lying on the ground', () => {
    const { edge } = roadSurface(road(), 'vag', { ground: () => 10, thinned: false })
    const [lo, hi] = spread(edge)
    expect(lo).toBeCloseTo(-2.5 - 2.1, 5); expect(hi).toBeCloseTo(2.5 + 2.1, 5)
  })

  test('follow the ground, a hair above it: up a bank, down a low embankment', () => {
    const bank = roadSurface(road(), 'vag', { ground: (x, z) => 10 + Math.abs(z) * .5, thinned: false }).edge
    const low = roadSurface(road(), 'vag', { ground: () => 9.5, thinned: false }).edge
    expect(Math.max(...at(bank, 30).map(p => p[1]))).toBeGreaterThan(10.5)
    expect(Math.min(...at(low, 30).map(p => p[1]))).toBeCloseTo(9.63, 5)
  })

  test('lie down on a bridge: nothing hangs beside the deck', () => {
    const { edge } = roadSurface(road(), 'vag', { ground: () => 5, thinned: false })   // the ground 5 under a deck at 10
    const [lo, hi] = spread(edge)
    expect(lo).toBeCloseTo(-2.5, 5); expect(hi).toBeCloseTo(2.5, 5)
  })

  test('draw in where the segment meets a junction, and only there', () => {
    const { edge } = roadSurface(road(), 'vag', { ground: () => 10, taper: [true, false], thinned: false })
    const reach = x => Math.max(...at(edge, x).map(p => Math.abs(p[0])))
    expect(reach(0)).toBeCloseTo(2.5, 5)
    expect(reach(1.5)).toBeLessThan(reach(30))
    expect(reach(30)).toBeCloseTo(4.6, 5); expect(reach(60)).toBeCloseTo(4.6, 5)
  })
})

describe('thinning', () => {
  const rows = g => g.attributes.position.count / 7
  test('a straight road of one slope and one colour is a few rows, not one a sample', () => {
    const S = road(300)
    const full = roadSurface(S, 'vag', { ground: () => 10, thinned: false, taper: [false, false] }), thin = roadSurface(S, 'vag', { ground: () => 10, taper: [false, false] })
    expect(rows(full.road)).toBe(S.length)
    // (and the patches of repair keep their rows: three samples in thirty-seven)
    expect(rows(thin.road)).toBeLessThan(S.length / 6)
    expect(thin.road.index.count).toBeLessThan(full.road.index.count / 6)
  })
  test('the thinned surface is within a few centimetres of the full one everywhere', () => {
    // a bend, a slope that changes and a bank to one side
    const S = []
    for (let i = 0; i <= 120; i++) {
      const s = i * 1.5, a = Math.sin(s / 25) * .6, x = s * Math.cos(a / 2), z = Math.sin(s / 17) * 9, y = 10 + Math.sin(s / 40) * 2
      S.push({ x, z, y, s, rx: 0, rz: 1, row: [[x, y, z - 2.5], [x, y, z + 2.5]] })
    }
    const ground = (x, z) => 9.8 + Math.max(0, z) * .3
    const full = roadSurface(S, 'vag', { ground, thinned: false }), thin = roadSurface(S, 'vag', { ground })
    expect(thin.edge.attributes.position.count).toBeLessThan(full.edge.attributes.position.count)
    // (every full vertex lies near the thinned surface: its column's polyline through the kept rows)
    const cols = (g, n, from = 0, to = g.attributes.position.count) => { const P = g.attributes.position, out = Array.from({ length: n }, () => []); for (let i = from; i < to; i++) out[(i - from) % n].push([P.getX(i), P.getY(i), P.getZ(i)]); return out }
    const half = g => g.attributes.position.count / 2
    for (const [F, T] of [
      [cols(full.road, 7), cols(thin.road, 7)],
      [cols(full.edge, 4, 0, half(full.edge)), cols(thin.edge, 4, 0, half(thin.edge))],
      [cols(full.edge, 4, half(full.edge)), cols(thin.edge, 4, half(thin.edge))],
    ]) {
      F.forEach((col, k) => col.forEach(p => {
        let best = Infinity
        for (let j = 0; j < T[k].length - 1; j++) {
          const a = T[k][j], b = T[k][j + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1
          const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l2))
          best = Math.min(best, Math.hypot(p[0] - a[0] - d[0] * u, p[1] - a[1] - d[1] * u, p[2] - a[2] - d[2] * u))
        }
        expect(best).toBeLessThan(.06)
      }))
    }
  })
})

describe('the asphalt picture', () => {
  test('is seeded, grey and tiles', () => {
    const a = asphalt(64), b = asphalt(64)
    expect(a.rgb).toEqual(b.rgb)
    expect(a.rgb.length).toBe(64 * 64 * 3); expect(a.height.length).toBe(64 * 64)
    const m = a.rgb.reduce((s, v) => s + v, 0) / a.rgb.length
    expect(m).toBeGreaterThan(80); expect(m).toBeLessThan(160)
  })
  test('its normal map points mostly up', () => {
    const a = asphalt(64), nm = normalOf(a.height, 64, 2.6)
    let z = 0; for (let i = 2; i < nm.length; i += 3) z += nm[i]
    expect(z / (nm.length / 3)).toBeGreaterThan(200)
  })
})
