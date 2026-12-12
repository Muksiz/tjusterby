// Headless tests for shoreline smoothing: adaptive terrain quad diagonals (terrain.js) and
// roughness-selective, drift-free shoreline height smoothing (ground.js).
import { describe, test, expect } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { makeGrid, unpackHeights, smoothShoreHeights } from '../src/world/ground.js'
import { sampleRegionHeights, buildRegionBuffers } from '../src/world/terrain.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

// Extract y = 0 contour segments from the main grid triangles of buildRegionBuffers and measure turning angles.
function contourStats(x0, z0, w, d, q, yAt, rect, tex) {
  const heights = sampleRegionHeights(x0, z0, w, d, q, yAt, rect)
  const { pos, idx } = buildRegionBuffers(x0, z0, w, d, q, heights, rect, tex)
  const nx = Math.round(w / q) + 1, nz = Math.round(d / q) + 1
  const gridI = (nx - 1) * (nz - 1) * 6
  const segs = []
  for (let t = 0; t < gridI; t += 3) {
    const pts = [idx[t], idx[t + 1], idx[t + 2]].map(id => [pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2]])
    const cross = []
    for (let e = 0; e < 3; e++) {
      const a = pts[e], b = pts[(e + 1) % 3]
      if ((a[1] >= 0 && b[1] < 0) || (a[1] < 0 && b[1] >= 0)) {
        const u = a[1] / (a[1] - b[1])
        cross.push([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u])
      }
    }
    if (cross.length === 2) segs.push(cross)
  }
  const key = p => Math.round(p[0] * 1e3) + ',' + Math.round(p[1] * 1e3)
  const adj = new Map()
  for (let s = 0; s < segs.length; s++) {
    for (const p of segs[s]) {
      const k = key(p)
      if (!adj.has(k)) adj.set(k, [])
      adj.get(k).push(s)
    }
  }
  let verts = 0, sharp30 = 0, sharp45 = 0, sumDeg = 0, maxDeg = 0
  for (const [k, list] of adj) {
    if (list.length !== 2) continue
    const s1 = segs[list[0]], s2 = segs[list[1]]
    const p = key(s1[0]) === k ? s1[0] : s1[1]
    const p1 = key(s1[0]) === k ? s1[1] : s1[0]
    const p2 = key(s2[0]) === k ? s2[1] : s2[0]
    const v1x = p[0] - p1[0], v1z = p[1] - p1[1]
    const v2x = p2[0] - p[0], v2z = p2[1] - p[1]
    const l1 = Math.hypot(v1x, v1z), l2 = Math.hypot(v2x, v2z)
    if (l1 < 1e-4 || l2 < 1e-4) continue
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)))
    const deg = Math.acos(cos) * 180 / Math.PI
    verts++
    sumDeg += deg
    if (deg > 30) sharp30++
    if (deg > 45) sharp45++
    if (deg > maxDeg) maxDeg = deg
  }
  return {
    segs,
    verts,
    meanDeg: verts ? sumDeg / verts : 0,
    maxDeg,
    pct30: verts ? (sharp30 / verts) * 100 : 0,
    pct45: verts ? (sharp45 / verts) * 100 : 0,
  }
}

describe('adaptive terrain quad diagonals (buildRegionBuffers)', () => {
  const rect = { x0: 0, z0: 0, x1: 64, z1: 64 }
  const tex = { x0: 0, z0: 0, w: 64, h: 64 }

  test('splits a \\-oriented shoreline along the flatter diagonal so it is as smooth as a /-oriented one', () => {
    // 45° (/) and 135° (\) straight shorelines with a smooth ramp (offset slightly from grid vertices)
    const ySlash = (x, z) => (32.3 - x) + (32 - z)
    const yBackslash = (x, z) => (x - 32.3) - (z - 32)
    const sSlash = contourStats(8, 8, 48, 48, 2, ySlash, rect, tex)
    const sBack = contourStats(8, 8, 48, 48, 2, yBackslash, rect, tex)
    expect(sSlash.verts).toBeGreaterThan(15)
    expect(sBack.verts).toBeGreaterThan(15)
    expect(sSlash.maxDeg).toBeLessThan(1e-3)
    expect(sBack.maxDeg).toBeLessThan(1e-3)
  })

  test('preserves upward (+Y) CCW winding on every grid triangle regardless of diagonal orientation', () => {
    const yAt = (x, z) => Math.sin(x * .2) * Math.cos(z * .17) * 3
    const heights = sampleRegionHeights(0, 0, 32, 32, 2, yAt, rect)
    const { pos, idx } = buildRegionBuffers(0, 0, 32, 32, 2, heights, rect, tex)
    const nx = 17, nz = 17, gridI = (nx - 1) * (nz - 1) * 6
    let slashCount = 0, backslashCount = 0
    for (let t = 0; t < gridI; t += 6) {
      // Check first quad triangle's third vertex: a + 1 for '/', b + 1 for '\'
      if (idx[t + 2] === idx[t] + 1) slashCount++
      else backslashCount++
    }
    expect(slashCount).toBeGreaterThan(0)
    expect(backslashCount).toBeGreaterThan(0)
    for (let t = 0; t < gridI; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3
      const e1x = pos[b] - pos[a], e1z = pos[b + 2] - pos[a + 2]
      const e2x = pos[c] - pos[a], e2z = pos[c + 2] - pos[a + 2]
      // Y-component of (e1 x e2) = e1z * e2x - e1x * e2z > 0 for upward CCW triangles in XZ
      expect(e1z * e2x - e1x * e2z).toBeGreaterThan(0)
    }
  })
})

describe('roughness-selective shoreline height smoothing (smoothShoreHeights)', () => {
  function makeStepGrid(fn, { w = 128, d = 128, step = .625, land = 20, sea = -55 } = {}) {
    const data = new Int16Array(w * d)
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      data[j * w + i] = fn(i * step, j * step) ? land : sea
    }
    return { grid: { x0: 0, z0: 0, step, w, d }, data }
  }

  test('smooths rough oblique stair-stepped and jagged shorelines without degrading already-smooth edges', () => {
    const rect = { x0: 0, z0: 0, x1: 80, z1: 80 }
    const tex = { x0: 0, z0: 0, w: 80, h: 80 }

    // Already-smooth 0°, 45°, 90°, 135° straight edges stay straight and do not drift
    for (const deg of [0, 45, 90, 135]) {
      const rad = deg * Math.PI / 180, nx = Math.cos(rad), nz = Math.sin(rad)
      const { grid, data } = makeStepGrid((x, z) => (x - 39.7) * nx + (z - 39.7) * nz <= 0)
      smoothShoreHeights(data, grid)
      const stats = contourStats(16, 16, 48, 48, 1, makeGrid(grid, data, .01).at, rect, tex)
      expect(stats.pct30).toBe(0)
      let maxErr = 0
      for (const [a, b] of stats.segs) {
        for (const p of [a, b]) maxErr = Math.max(maxErr, Math.abs((p[0] - 39.7) * nx + (p[1] - 39.7) * nz))
      }
      expect(maxErr).toBeLessThan(.4)
    }

    // Rough oblique 20° and 110° stair-stepped coastlines lose their 30°+ sawtooth kinks
    for (const deg of [20, 110]) {
      const rad = deg * Math.PI / 180, nx = Math.cos(rad), nz = Math.sin(rad)
      const { grid, data } = makeStepGrid((x, z) => (x - 40) * nx + (z - 40) * nz <= 0)
      const before = contourStats(16, 16, 48, 48, 1, makeGrid(grid, data, .01).at, rect, tex)
      smoothShoreHeights(data, grid)
      const after = contourStats(16, 16, 48, 48, 1, makeGrid(grid, data, .01).at, rect, tex)
      expect(before.pct30).toBeGreaterThan(10)
      expect(after.pct30).toBeLessThan(before.pct30 * .25)
      expect(after.maxDeg).toBeLessThan(28)
    }

    // Jagged sawtooth shore gets significantly smoother
    const { grid, data } = makeStepGrid((x, z) => z < 40 + ((Math.floor(x / 1.8) % 2) ? 1.2 : -1.2))
    const before = contourStats(16, 16, 48, 48, 1, makeGrid(grid, data, .01).at, rect, tex)
    smoothShoreHeights(data, grid)
    const after = contourStats(16, 16, 48, 48, 1, makeGrid(grid, data, .01).at, rect, tex)
    expect(after.meanDeg).toBeLessThan(before.meanDeg * .7)
    expect(after.pct30).toBeLessThan(before.pct30 * .6)
  })

  test('has zero shoreline drift on both flat beaches (+0.12/-0.55) and steep cliffs (+4.0/-0.55)', () => {
    for (const land of [12, 400]) {
      const { grid, data } = makeStepGrid((x) => x < 40, { land, sea: -55 })
      smoothShoreHeights(data, grid)
      const at = makeGrid(grid, data, .01).at
      // Midpoint between last land sample (39.375) and first sea sample (40.0) is 39.6875
      let zeroX = 39.375
      for (let x = 39; x <= 40.5; x += .01) {
        if (at(x, 40) <= 0) { zeroX = x; break }
      }
      expect(Math.abs(zeroX - 39.6875)).toBeLessThan(.12)
      // Far inland and far offshore are untouched
      expect(data[64 * grid.w + 10]).toBe(land)
      expect(data[64 * grid.w + 115]).toBe(-55)
    }
  })

  test('preserves narrow channels/rivers and narrow spits without pinching them shut', () => {
    // 2-cell (1.25-unit) narrow channel running north-south through land
    const chan = makeStepGrid((x) => x < 39.3 || x > 40.7)
    smoothShoreHeights(chan.data, chan.grid)
    const chanAt = makeGrid(chan.grid, chan.data, .01).at
    for (let z = 15; z <= 65; z += 5) expect(chanAt(40, z)).toBeLessThan(0)

    // 2-cell (1.25-unit) narrow spit running north-south through sea
    const spit = makeStepGrid((x) => x >= 39.3 && x <= 40.7)
    smoothShoreHeights(spit.data, spit.grid)
    const spitAt = makeGrid(spit.grid, spit.data, .01).at
    for (let z = 15; z <= 65; z += 5) expect(spitAt(40, z)).toBeGreaterThan(0)
  })

  test('smooths inland lake/river banks around their own water level without dipping outside water.bin coverage', () => {
    const step = .625, w = 80, d = 80
    const grid = { x0: 0, z0: 0, step, w, d }
    // Lake at elevation lv = 2.00 (200 centi-units), bank at 2.40 (240), bed at 1.40 (140)
    const ww = 50, wh = 50, wData = new Int16Array(ww * wh).fill(-32768)
    const data = new Int16Array(w * d)
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const x = i * step, z = j * step
      const dist = Math.hypot(x - 25, z - 25)
      data[j * w + i] = dist < 10 ? 140 : 240
    }
    // water.bin covers lake + 1-unit halo (dist <= 11)
    for (let wj = 0; wj < wh; wj++) for (let wi = 0; wi < ww; wi++) {
      if (Math.hypot(wi + .5 - 25, wj + .5 - 25) <= 11) wData[wj * ww + wi] = 200
    }
    smoothShoreHeights(data, grid, { data: wData, x0: 0, z0: 0, w: ww, h: wh })
    const at = makeGrid(grid, data, .01).at
    // Center of lake stays below 2.00, far bank stays at 2.40
    expect(at(25, 25)).toBeCloseTo(1.4, 2)
    expect(at(5, 5)).toBeCloseTo(2.4, 2)
    // Shore crosses 2.00 smoothly (intermediate values exist between 1.5 and 2.3)
    let midCount = 0
    for (let k = 0; k < data.length; k++) if (data[k] > 150 && data[k] < 230) midCount++
    expect(midCount).toBeGreaterThan(40)
    // Cells outside water.bin halo never dip below lake level (200)
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const wi = Math.floor(i * step), wj = Math.floor(j * step)
      if (wData[wj * ww + wi] === -32768) expect(data[j * w + i]).toBeGreaterThanOrEqual(200)
    }
  })

  test('produces bit-identical results across 128-cell tile boundaries', () => {
    // Compare a choppy shoreline straddling i = 128 and j = 128 against the exact same pattern shifted inside one tile
    const step = .625, w = 180, d = 180
    const fn = (x, z) => (x - 80) * .85 + (z - 80) * .52 < Math.sin((x - z) * .5) * 1.4
    const big = new Int16Array(w * d)
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) big[j * w + i] = fn(i * step, j * step) ? 25 : -60
    smoothShoreHeights(big, { x0: 0, z0: 0, step, w, d })

    // Crop the 80x80 region centered on tile seam (128, 128) -> [88..168) x [88..168), which fits in a single 128x128 tile
    const cw = 80, cd = 80, ox = 88, oz = 88
    const single = new Int16Array(cw * cd)
    for (let j = 0; j < cd; j++) for (let i = 0; i < cw; i++) {
      single[j * cw + i] = fn((ox + i) * step, (oz + j) * step) ? 25 : -60
    }
    smoothShoreHeights(single, { x0: ox * step, z0: oz * step, step, w: cw, d: cd })

    // Compare interior [16..64) x [16..64) right across the seam at local index 40 (global index 128)
    for (let j = 16; j < cd - 16; j++) {
      for (let i = 16; i < cw - 16; i++) {
        expect(big[(oz + j) * w + (ox + i)]).toBe(single[j * cw + i])
      }
    }
  })

  const MAIN_META = ROOT + '/public/map/main/meta.json'
  test.skipIf(!existsSync(MAIN_META))('reduces shoreline choppiness on the real main map while leaving inland heights untouched', () => {
    const meta = JSON.parse(readFileSync(MAIN_META, 'utf8'))
    const H = meta.height, Wm = meta.water
    const hbuf = inflateSync(readFileSync(ROOT + '/public/map/main/' + H.file))
    const wbuf = inflateSync(readFileSync(ROOT + '/public/map/main/' + Wm.file))
    const raw = unpackHeights(new Int16Array(hbuf.buffer, hbuf.byteOffset, hbuf.byteLength / 2), H.w, H.d, false)
    const wlev = new Int16Array(wbuf.buffer, wbuf.byteOffset, wbuf.byteLength / 2)

    // Extract a coastal crop around Kråkö / Haiko (x = 1400..1670, z = 760..1030) so the test stays fast
    const i0 = Math.floor((1400 - H.x0) / H.step), j0 = Math.floor((760 - H.z0) / H.step)
    const cw = Math.ceil(270 / H.step), cd = Math.ceil(270 / H.step)
    const cropGrid = { x0: H.x0 + i0 * H.step, z0: H.z0 + j0 * H.step, step: H.step, w: cw, d: cd }
    const orig = new Int16Array(cw * cd)
    for (let j = 0; j < cd; j++) {
      orig.set(raw.subarray((j0 + j) * H.w + i0, (j0 + j) * H.w + i0 + cw), j * cw)
    }
    const smoothed = new Int16Array(orig)
    smoothShoreHeights(smoothed, cropGrid, { data: wlev, ...Wm })

    const before = contourStats(1408, 768, 256, 256, 1, makeGrid(cropGrid, orig, .01).at, meta.rect, meta.ground)
    const after = contourStats(1408, 768, 256, 256, 1, makeGrid(cropGrid, smoothed, .01).at, meta.rect, meta.ground)
    expect(after.pct30).toBeLessThan(before.pct30 * .5)
    expect(after.meanDeg).toBeLessThan(before.meanDeg)

    // Deep inland cells stay bit-identical
    let unchangedInland = 0
    for (let k = 0; k < orig.length; k++) if (orig[k] > 300 && smoothed[k] === orig[k]) unchangedInland++
    expect(unchangedInland).toBeGreaterThan(1000)
  })

  test.skipIf(!existsSync(MAIN_META))('smooths both the Borgå river shoreline and steep curved bank below the cathedral', () => {
    const meta = JSON.parse(readFileSync(MAIN_META, 'utf8'))
    const H = meta.height, Wm = meta.water
    const hbuf = inflateSync(readFileSync(ROOT + '/public/map/main/' + H.file))
    const wbuf = inflateSync(readFileSync(ROOT + '/public/map/main/' + Wm.file))
    const raw = unpackHeights(new Int16Array(hbuf.buffer, hbuf.byteOffset, hbuf.byteLength / 2), H.w, H.d, false)
    const wlev = new Int16Array(wbuf.buffer, wbuf.byteOffset, wbuf.byteLength / 2)

    const i0 = Math.floor((1636 - H.x0) / H.step), j0 = Math.floor((256 - H.z0) / H.step)
    const cw = Math.ceil(100 / H.step), cd = Math.ceil(80 / H.step)
    const cropGrid = { x0: H.x0 + i0 * H.step, z0: H.z0 + j0 * H.step, step: H.step, w: cw, d: cd }
    const orig = new Int16Array(cw * cd)
    for (let j = 0; j < cd; j++) {
      orig.set(raw.subarray((j0 + j) * H.w + i0, (j0 + j) * H.w + i0 + cw), j * cw)
    }
    const smoothed = new Int16Array(orig)
    smoothShoreHeights(smoothed, cropGrid, { data: wlev, ...Wm })

    const gRaw = makeGrid(cropGrid, orig, .01).at
    const gSm = makeGrid(cropGrid, smoothed, .01).at
    const before = contourStats(1656, 276, 60, 34, 1, gRaw, meta.rect, meta.ground)
    const after = contourStats(1656, 276, 60, 34, 1, gSm, meta.rect, meta.ground)
    expect(after.pct30).toBeLessThan(before.pct30 * .35)
    expect(after.meanDeg).toBeLessThan(before.meanDeg)

    // Steep curved bank below the church (x = 1696..1712, z = 285..304) loses jagged pleated triangle-normal jumps
    const cliffJump = fn => {
      const q = .5, w = 32, d = 32, nx = Math.round(w / q) + 1, nz = Math.round(d / q) + 1
      const heights = sampleRegionHeights(1688, 280, w, d, q, fn, meta.rect)
      const { pos } = buildRegionBuffers(1688, 280, w, d, q, heights, meta.rect, meta.ground)
      let hi = 0
      const triNy = (p, r, s) => {
        const ux = pos[r * 3] - pos[p * 3], uy = pos[r * 3 + 1] - pos[p * 3 + 1], uz = pos[r * 3 + 2] - pos[p * 3 + 2]
        const vx = pos[s * 3] - pos[p * 3], vy = pos[s * 3 + 1] - pos[p * 3 + 1], vz = pos[s * 3 + 2] - pos[p * 3 + 2]
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
        return Math.abs(y) / (Math.hypot(x, y, z) || 1)
      }
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = (j + 1) * nx + i, c = (j + 1) * nx + i + 1, dd = j * nx + i + 1
        const mx = (pos[a * 3] + pos[c * 3]) / 2, mz = (pos[a * 3 + 2] + pos[c * 3 + 2]) / 2
        if (mx < 1696 || mx > 1712 || mz < 285 || mz > 304) continue
        const ys = [pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[dd * 3 + 1]]
        if (Math.min(...ys) > .8 || Math.max(...ys) < .2) continue
        const d0 = Math.abs(ys[0] - ys[2]), d1 = Math.abs(ys[3] - ys[1])
        const diff = d0 < d1
          ? Math.abs(triNy(a, b, c) - triNy(a, c, dd))
          : Math.abs(triNy(a, b, dd) - triNy(dd, b, c))
        if (diff > .15) hi++
      }
      return hi
    }
    expect(cliffJump(gSm)).toBeLessThan(cliffJump(gRaw) * .35)
    expect(cliffJump(gSm)).toBeLessThanOrEqual(8)
  })
})
