// The road's surface (src/world/roadsurface.js): the carriageway lies flat between the segment's own rows, faces up and
// carries the tints in its vertex colours, with nothing beside it; a dirt junction's edge fades out (dirtEdge). And the asphalt picture it is drawn over (asphalt.js).
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three/webgpu'
import { roadSurface, dirtEdge, dirtBank, vergeWidth, DIRT_FADE, asphaltLook, UV } from '../src/world/roadsurface.js'
import { asphalt, normalOf, CRACK_CELLS, CRACK_SHARE } from '../src/world/asphalt.js'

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
  test('lies flat between the segment rows, as wide as the road is', () => {
    const g = roadSurface(road(), 'vag', { thinned: false })
    const P = pos(g)
    let lo = Infinity, hi = -Infinity, y0 = Infinity, y1 = -Infinity
    for (let i = 0; i < P.count; i++) { lo = Math.min(lo, P.getZ(i)); hi = Math.max(hi, P.getZ(i)); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)) }
    expect(lo).toBeCloseTo(-2.5, 5); expect(hi).toBeCloseTo(2.5, 5); expect(y0).toBeCloseTo(10, 5); expect(y1).toBeCloseTo(10, 5)
  })

  test('every triangle faces up, and the normals say so', () => {
    const g = roadSurface(road(), 'vag', { taper: [false, false], thinned: false })
    for (const geo of [g]) {
      for (let t = 0; t < geo.index.count / 3; t++) expect(up(geo, t)).toBeGreaterThan(0)
      for (let i = 0; i < geo.attributes.normal.count; i++) expect(geo.attributes.normal.getY(i)).toBeGreaterThan(.9)
    }
  })

  test('follows a row that is not straight across (a junction end, a merge lane)', () => {
    const S = road(); S[0].row = [[0, 10, -4], [0, 10, 1.5]]
    const g = roadSurface(S, 'vag', { thinned: false })
    let lo = Infinity
    for (let i = 0; i < pos(g).count; i++) if (pos(g).getX(i) === 0) lo = Math.min(lo, pos(g).getZ(i))
    expect(lo).toBeCloseTo(-4, 5)
  })

  test('the vertex colours tint it: darker on the motorway, and patches of repair now and then', () => {
    const lum = (g, i) => g.attributes.color.getX(i)
    // (with no junction at either end: there the tones even out to the junction's, below)
    const a = roadSurface(road(), 'vag', { taper: [false, false], thinned: false }), b = roadSurface(road(), 'motorvag', { taper: [false, false], thinned: false })
    expect(lum(b, 20)).toBeLessThan(lum(a, 20))
    // (the first samples are in a patch, a column is 7 vertices)
    expect(lum(a, 3)).toBeLessThan(lum(a, 7 * 5 + 3))
  })

  test('the texture is laid by the world\'s x and z at one density, as a junction\'s asphalt is, so it runs on across the seam', () => {
    const g = roadSurface(road(), 'vag', { thinned: false })
    const uv = g.attributes.uv, P = g.attributes.position
    for (let i = 0; i < uv.count; i++) { expect(uv.getX(i)).toBeCloseTo(P.getX(i) * UV, 5); expect(uv.getY(i)).toBeCloseTo(P.getZ(i) * UV, 5) }
    expect(UV).toBeCloseTo(.42, 5)
  })

  test('its tones (lighter edges, darker wheel tracks, patches) even out to a junction\'s own towards an end that meets one', () => {
    const tone = Array.from({ length: 3 }, (_, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3)); asphaltLook(g); return g.attributes.color.array[c] })
    const met = roadSurface(road(), 'vag', { taper: [true, false], thinned: false }).attributes.color.array
    const free = roadSurface(road(), 'vag', { taper: [false, false], thinned: false }).attributes.color.array
    const col = (a, i, k) => [0, 1, 2].map(c => a[(i * 7 + k) * 3 + c])
    // (at the end: every column the junction's tone, the patch of repair there too)
    for (let k = 0; k < 7; k++) col(met, 0, k).forEach((v, c) => expect(v).toBeCloseTo(tone[c], 5))
    expect(col(free, 0, 0)[0]).not.toBeCloseTo(tone[0], 3)
    // (and past BLEND, 6, as it was)
    for (let k = 0; k < 7; k++) expect(col(met, 5, k)).toEqual(col(free, 5, k))
  })

  test('beside an opening onto a junction\'s asphalt, its edge columns even out to the junction\'s tone', () => {
    const tone = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3)); asphaltLook(g); return g.attributes.color.array[0] })()
    const a = roadSurface(road(), 'vag', { taper: [false, false], open: { [-1]: [], 1: [[24, 36]] }, thinned: false }).attributes.color.array
    const at = (i, k) => a[(i * 7 + k) * 3]
    // (sample 20, s 30, in the opening: the right edge evened out, the left as it was)
    expect(at(20, 6)).toBeCloseTo(tone, 5)
    expect(at(20, 0)).not.toBeCloseTo(tone, 3)
  })
})

test('nothing is drawn beside the asphalt: its surface ends at its edges', () => {
  const P = pos(roadSurface(road(), 'vag', { thinned: false }))
  for (let i = 0; i < P.count; i++) expect(Math.abs(P.getZ(i))).toBeLessThanOrEqual(2.5 + 1e-6)
  expect(vergeWidth('vag')).toBe(0)
})

describe('the fading edge round a dirt junction\'s corner', () => {
  const pts = Array.from({ length: 21 }, (_, i) => [i, 0, 10])
  test('whole at the kerb, gone DIRT_FADE out, in the ground\'s own colour there: only see-through', () => {
    const g = dirtEdge(pts, () => [0, 1], () => 9.88), P = pos(g), soft = g.attributes.soft
    for (let i = 0; i < P.count; i++) {
      expect(P.getZ(i)).toBeCloseTo(soft.getX(i) ? 0 : DIRT_FADE, 5)
      for (let c = 0; c < 3; c++) expect(g.attributes.color.array[i * 3 + c]).toBe(1)
    }
  })
  test('faces up whichever way the corner runs', () => {
    for (const Q of [pts, [...pts].reverse()]) expect(dirtEdge(Q, () => [0, 1], () => 9.88).attributes.normal.getY(5)).toBeGreaterThan(.9)
  })
})

describe('the bank under a dirt road', () => {
  // (a road along x at height 10, five points across)
  const ACROSS = [[-3.3, 9.9], [-2.25, 10.01], [0, 10.06], [2.25, 10.01], [3.3, 9.9]]
  const rows = Array.from({ length: 21 }, (_, i) => ACROSS.map(([o, y]) => [i, y, o]))
  const across = g => Array.from({ length: g.attributes.position.count / 7 }, (_, i) => Array.from({ length: 7 }, (_, k) => g.attributes.position.getY(i * 7 + k)))
  test('close under a road that stands clear of the ground, and down into the ground on both sides', () => {
    for (const ground of [9.5, 9, 8.8]) for (const Q of [rows, [...rows].reverse()]) {
      const g = dirtBank(Q, () => ground)
      for (const ys of across(g)) {
        ys.slice(1, 6).forEach((y, k) => { expect(y).toBeLessThan(ACROSS[k][1]); expect(y).toBeGreaterThan(ACROSS[k][1] - .06) })
        expect(ys[0]).toBeLessThan(ground - .5); expect(ys[6]).toBeLessThan(ground - .5)
      }
      expect(g.attributes.normal.getY(3)).toBeGreaterThan(.9)
    }
  })
  test('well under a road that lies on the ground, or on other asphalt; none on a bridge', () => {
    for (const g of [dirtBank(rows, () => 9.88), dirtBank(rows, () => 9.5, undefined, () => true)])
      for (const ys of across(g)) ys.slice(1, 6).forEach((y, k) => expect(y).toBeLessThan(ACROSS[k][1] - .15))
    expect(dirtBank(rows, () => 6)).toBe(null)
  })
  test('at a corner only on the side away from the junction', () => {
    const g = dirtBank(rows.map(r => r.slice(3)), () => 9.5, [false, true])
    expect(g.attributes.position.count).toBe(21 * 3)
    expect(g.attributes.position.getY(2)).toBeLessThan(9)
    expect(g.attributes.position.getY(0)).toBeGreaterThan(9.9)
  })
})

describe('a junction\'s asphalt', () => {
  test('wears the carriageway\'s picture at its scale, its middle tone, and is shaded by its own slope', () => {
    // (a fan sloping up 1 in 5 along x, round a middle at (100, 200))
    const pos = [100, 10, 200], idx = []
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.cos(a) * 6, z = Math.sin(a) * 6; pos.push(100 + x, 10 + x / 5, 200 + z) }
    for (let k = 0; k < 8; k++) idx.push(0, 1 + (k + 1) % 8, 1 + k)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx)
    asphaltLook(geo)
    const plain = roadSurface(road(), 'vag', { thinned: false }), mid = 5 * 7 + 3   // (the middle column, a sample off the patches of repair)
    expect(geo.attributes.uv.getX(0)).toBeCloseTo(100 * UV, 4); expect(geo.attributes.uv.getY(0)).toBeCloseTo(200 * UV, 4)
    for (let c = 0; c < 3; c++) expect(geo.attributes.color.array[c]).toBeCloseTo(plain.attributes.color.array[mid * 3 + c], 5)
    // (the normal leans back down the slope, as the road's do on a hill)
    expect(geo.attributes.normal.getY(0)).toBeGreaterThan(.95)
    expect(geo.attributes.normal.getX(0)).toBeLessThan(-.1)
    const dark = asphaltLook(geo.clone(), true)
    expect(dark.attributes.color.array[0]).toBeLessThan(geo.attributes.color.array[0])
  })
})

describe('thinning', () => {
  const rows = g => g.attributes.position.count / 7
  test('a straight road of one slope and one colour is a few rows, not one a sample', () => {
    const S = road(300)
    const full = roadSurface(S, 'vag', { thinned: false, taper: [false, false] }), thin = roadSurface(S, 'vag', { taper: [false, false] })
    expect(rows(full)).toBe(S.length)
    // (and the patches of repair keep their rows: three samples in thirty-seven)
    expect(rows(thin)).toBeLessThan(S.length / 6)
    expect(thin.index.count).toBeLessThan(full.index.count / 6)
  })
  test('the thinned surface is within a few centimetres of the full one everywhere', () => {
    // a bend, a slope that changes and a bank to one side
    const S = []
    for (let i = 0; i <= 120; i++) {
      const s = i * 1.5, a = Math.sin(s / 25) * .6, x = s * Math.cos(a / 2), z = Math.sin(s / 17) * 9, y = 10 + Math.sin(s / 40) * 2
      S.push({ x, z, y, s, rx: 0, rz: 1, row: [[x, y, z - 2.5], [x, y, z + 2.5]] })
    }
    const full = roadSurface(S, 'vag', { thinned: false }), thin = roadSurface(S, 'vag')
    expect(thin.attributes.position.count).toBeLessThan(full.attributes.position.count)
    // (every full vertex lies near the thinned surface: its column's polyline through the kept rows)
    const cols = (g, n) => { const P = g.attributes.position, out = Array.from({ length: n }, () => []); for (let i = 0; i < P.count; i++) out[i % n].push([P.getX(i), P.getY(i), P.getZ(i)]); return out }
    for (const [F, T] of [[cols(full, 7), cols(thin, 7)]]) {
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
  test('its cracks are apart from the picture, one in each cell and none over a cell\'s edge, so few of them can show', () => {
    const n = 256, { rgb, crack } = asphalt(n), side = n / CRACK_CELLS, per = Array.from({ length: CRACK_CELLS ** 2 }, () => 0)
    let on = 0, off = 0, cracked = 0
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x
      if (!crack[i]) { off += rgb[i * 3]; continue }
      on += rgb[i * 3]; cracked++
      per[Math.floor(y / side) * CRACK_CELLS + Math.floor(x / side)]++
      expect(Math.min(x % side, y % side)).toBeGreaterThan(1); expect(Math.max(x % side, y % side)).toBeLessThan(side - 2)
    }
    for (const c of per) expect(c).toBeGreaterThan(side * .8)
    // (no darker in the picture itself where a crack is)
    expect(Math.abs(on / cracked - off / (n * n - cracked))).toBeLessThan(12)
    // (the share of the road under a crack: a fortieth of the 5 % it was)
    expect(cracked / (n * n) * CRACK_SHARE).toBeLessThan(.005)
  })
  test('its normal map points mostly up', () => {
    const a = asphalt(64), nm = normalOf(a.height, 64, 2.6)
    let z = 0; for (let i = 2; i < nm.length; i += 3) z += nm[i]
    expect(z / (nm.length / 3)).toBeGreaterThan(200)
  })
})
