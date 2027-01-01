// The map's ground (issue #136): the height grid the import writes (public/map/<board>/height.bin,
// in units, the sea bed already shaped under the water), and the ground as drawn: cut and filled to the roads that run
// over it. No DOM, no three.js.
import { lerp, clamp } from './geo.js'
import { finish } from './slices.js'

// the grid: { x0, z0, step, w, d } and its samples (row by row from the north-west), in units times `scale` (an
// Int16Array of hundredths with scale .01 keeps a big grid small)
export function makeGrid(h, data, scale = 1) {
  const { x0, z0, step, w, d } = h
  const at = (x, z) => {
    const fx = clamp((x - x0) / step, 0, w - 1.0001), fz = clamp((z - z0) / step, 0, d - 1.0001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i
    return ((data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + w] * (1 - u) + data[k + w + 1] * u) * v) * scale
  }
  return { ...h, data, at }
}

// Unpack the import's height file: Int16 hundredths of a unit, each row the differences from the row above. Into
// the same hundredths (an Int16Array, for makeGrid with scale .01), or units (Float32Array) with `units`
export function unpackHeights(i16, w, d, units = true) {
  const out = units ? new Float32Array(w * d) : new Int16Array(w * d), k = units ? .01 : 1
  let prev = new Int32Array(w)
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) { const v = j ? prev[i] + i16[j * w + i] : i16[i]; prev[i] = v; out[j * w + i] = v * k }
  }
  return out
}
export function packHeights(f, w, d) {
  const q = new Int32Array(w * d), out = new Int16Array(w * d)
  for (let k = 0; k < w * d; k++) q[k] = clamp(Math.round(f[k] * 100), -32000, 32000)
  for (let k = 0; k < w * d; k++) out[k] = k < w ? q[k] : clamp(q[k] - q[k - w], -32768, 32767)
  return out
}

// Smooth choppy, stair-stepped shorelines in-place on an unpacked centi-unit Int16 height grid without shifting
// the coast or over-smoothing edges that are already smooth. Operates in 128x128 tiles with a halo so memory stays
// tiny (~400 KB) and tile boundaries are bit-identical.
// - Smooths a symmetric ±1 wet/dry field (zero erosion on flat shores, zero expansion on steep cliffs).
// - Measures local roughness from the normal angle and normalized contour offset between a 1-pass ramp (phiL) and
//   a wider pass (phiH): straight 0°/45°/90°/135° edges score 0 and keep only the minimal 1-cell ramp, while rough
//   oblique stair-steps and jagged teeth blend toward phiH.
// - Preserves narrow channels/rivers and narrow spits, and supports inland lakes/rivers via `water` ({ data, x0, z0, w, h }).
const WATER_NONE = -32768
export function smoothShoreHeights(data, grid, water = null, { passes = 6 } = {}) {
  const { w, d, x0, z0, step } = grid
  if (w < 3 || d < 3 || passes < 1) return data
  const TILE = 128
  const HALO = passes + 6
  const R = passes + 4
  const RB = 7
  const T = .95
  const MAX_S = TILE + HALO * 2
  const MAX_N = MAX_S * MAX_S

  const sub = new Int16Array(MAX_N)
  const lvGrid = new Int16Array(MAX_N)
  const nearA = new Uint8Array(MAX_N)
  const nearB = new Uint8Array(MAX_N)
  const nearIdx = new Int32Array(MAX_N)
  const bankIdx = new Int32Array(MAX_N)
  const phi0 = new Float32Array(MAX_N)
  const phiL = new Float32Array(MAX_N)
  const phiA = new Float32Array(MAX_N)
  const phiB = new Float32Array(MAX_N)
  const roughA = new Float32Array(MAX_N)
  const roughB = new Float32Array(MAX_N)
  const dryA = new Float32Array(MAX_N)
  const dryB = new Float32Array(MAX_N)
  const dryW = new Float32Array(MAX_N)
  const wetA = new Float32Array(MAX_N)
  const wetB = new Float32Array(MAX_N)
  const wetW = new Float32Array(MAX_N)
  const tmp = new Float32Array(MAX_N)
  const tmpW = new Float32Array(MAX_N)
  // Original-value halo snapshots so writing tiles in-place never leaks smoothed values into neighbouring tiles' halos
  let prevTopRows = new Int16Array(w * HALO)
  let nextTopRows = new Int16Array(w * HALO)
  const prevLeftCols = new Int16Array(TILE * HALO)
  const nextLeftCols = new Int16Array(TILE * HALO)

  const wData = water?.data ?? null
  const wx0 = water?.x0 ?? 0, wz0 = water?.z0 ?? 0, ww = water?.w ?? 0, wh = water?.h ?? 0

  const tileHasInland = (i0, j0, i1, j1) => {
    if (!wData) return false
    const a0 = Math.max(0, Math.floor(x0 + i0 * step - wx0))
    const a1 = Math.min(ww - 1, Math.floor(x0 + (i1 - 1) * step - wx0))
    const b0 = Math.max(0, Math.floor(z0 + j0 * step - wz0))
    const b1 = Math.min(wh - 1, Math.floor(z0 + (j1 - 1) * step - wz0))
    for (let wj = b0; wj <= b1; wj++) {
      const r = wj * ww
      for (let wi = a0; wi <= a1; wi++) if (wData[r + wi] !== WATER_NONE) return true
    }
    return false
  }

  const blurSparse = (src, dst, sw, count) => {
    for (let m = 0; m < count; m++) {
      const k = nearIdx[m]
      tmp[k] = (src[k - 1] + 2 * src[k] + src[k + 1]) * .25
    }
    for (let m = 0; m < count; m++) {
      const k = nearIdx[m]
      dst[k] = (tmp[k - sw] + 2 * tmp[k] + tmp[k + sw]) * .25
    }
  }

  const blurWeighted = (val, wt, valOut, wtOut, sw, idx, count) => {
    for (let m = 0; m < count; m++) {
      const k = idx[m]
      tmp[k] = (val[k - 1] + 2 * val[k] + val[k + 1]) * .25
      tmpW[k] = (wt[k - 1] + 2 * wt[k] + wt[k + 1]) * .25
    }
    for (let m = 0; m < count; m++) {
      const k = idx[m]
      valOut[k] = (tmp[k - sw] + 2 * tmp[k] + tmp[k + sw]) * .25
      wtOut[k] = (tmpW[k - sw] + 2 * tmpW[k] + tmpW[k + sw]) * .25
    }
  }

  for (let tj = 0; tj < d; tj += TILE) {
    const tj1 = Math.min(d, tj + TILE)
    const j0 = Math.max(0, tj - HALO), j1 = Math.min(d, tj1 + HALO), sd = j1 - j0
    const topStart = tj - HALO
    // Snapshot the untouched bottom halo of this tile-row for the next tile-row
    const nextTopStart = tj1 - HALO
    if (tj1 < d) {
      for (let r = 0; r < HALO; r++) {
        const gj = nextTopStart + r
        if (gj >= 0 && gj < d) nextTopRows.set(data.subarray(gj * w, (gj + 1) * w), r * w)
      }
    }

    for (let ti = 0; ti < w; ti += TILE) {
      const ti1 = Math.min(w, ti + TILE)
      const i0 = Math.max(0, ti - HALO), i1 = Math.min(w, ti1 + HALO), sw = i1 - i0
      const leftStart = ti - HALO
      const nextLeftStart = ti1 - HALO
      // Snapshot the untouched right halo of this tile (before writing to data) for the next tile in the row
      if (ti1 < w) {
        const rows = tj1 - tj
        for (let r = 0; r < rows; r++) {
          const gr = (tj + r) * w + nextLeftStart, lr = r * HALO
          for (let c = 0; c < HALO; c++) {
            const gi = nextLeftStart + c
            nextLeftCols[lr + c] = gi >= 0 && gi < w ? data[gr + c] : 0
          }
        }
      }

      const origAt = (gi, gj) => {
        if (gj < tj) return prevTopRows[(gj - topStart) * w + gi]
        if (gj < tj1 && gi < ti) return prevLeftCols[(gj - tj) * HALO + (gi - leftStart)]
        return data[gj * w + gi]
      }

      const inland = tileHasInland(i0, j0, i1, j1)
      let hasDry = false, hasWet = false

      if (!inland) {
        const firstDry = origAt(i0, j0) >= 0
        scan: for (let gj = j0; gj < j1; gj++) {
          for (let gi = i0; gi < i1; gi++) {
            if ((origAt(gi, gj) >= 0) !== firstDry) { hasDry = hasWet = true; break scan }
          }
        }
        if (!hasDry) {
          if (ti1 < w) prevLeftCols.set(nextLeftCols)
          continue
        }
        for (let j = 0; j < sd; j++) {
          const gj = j0 + j, sr = j * sw
          for (let i = 0; i < sw; i++) {
            const v = origAt(i0 + i, gj)
            sub[sr + i] = v
            lvGrid[sr + i] = 0
            phi0[sr + i] = v >= 0 ? 1 : -1
          }
        }
      } else {
        for (let j = 0; j < sd; j++) {
          const gj = j0 + j, sr = j * sw
          const wj = Math.floor(z0 + gj * step - wz0)
          const wRow = wj >= 0 && wj < wh ? wj * ww : -1
          for (let i = 0; i < sw; i++) {
            const gi = i0 + i
            const v = origAt(gi, gj)
            let lv = 0
            if (wRow >= 0) {
              const wi = Math.floor(x0 + gi * step - wx0)
              if (wi >= 0 && wi < ww) { const wl = wData[wRow + wi]; if (wl !== WATER_NONE) lv = wl }
            }
            sub[sr + i] = v
            lvGrid[sr + i] = lv
            const dry = v >= lv
            phi0[sr + i] = dry ? 1 : -1
            if (dry) hasDry = true; else hasWet = true
          }
        }
        if (!hasDry || !hasWet) {
          if (ti1 < w) prevLeftCols.set(nextLeftCols)
          continue
        }
      }

      const len = sw * sd
      nearA.fill(0, 0, len)
      let anyCross = false
      for (let j = 1; j < sd - 1; j++) {
        const sr = j * sw
        for (let i = 1; i < sw - 1; i++) {
          const k = sr + i, s = phi0[k]
          if (s !== phi0[k + 1] || s !== phi0[k + sw] || s !== phi0[k + sw + 1] || s !== phi0[k + sw - 1]) {
            nearA[k] = 1
            anyCross = true
          }
        }
      }
      if (!anyCross) {
        if (ti1 < w) prevLeftCols.set(nextLeftCols)
        continue
      }

      // Separable box dilation of radius R (and inner bank band RB) around crossings
      // Store remaining distance (R + 1 down to 1) in nearB/nearA so we extract both bands in one pass
      nearB.fill(0, 0, len)
      for (let j = 1; j < sd - 1; j++) {
        const sr = j * sw
        let run = 0
        for (let i = 1; i < sw - 1; i++) {
          if (nearA[sr + i]) run = R + 1
          if (run > nearB[sr + i]) nearB[sr + i] = run
          if (run > 0) run--
        }
        run = 0
        for (let i = sw - 2; i >= 1; i--) {
          if (nearA[sr + i]) run = R + 1
          if (run > nearB[sr + i]) nearB[sr + i] = run
          if (run > 0) run--
        }
      }
      nearA.fill(0, 0, len)
      for (let i = 1; i < sw - 1; i++) {
        let run = 0
        for (let j = 1; j < sd - 1; j++) {
          const k = j * sw + i
          if (nearB[k] > run) run = nearB[k]
          if (run > nearA[k]) nearA[k] = run
          if (run > 0) run--
        }
        run = 0
        for (let j = sd - 2; j >= 1; j--) {
          const k = j * sw + i
          if (nearB[k] > run) run = nearB[k]
          if (run > nearA[k]) nearA[k] = run
          if (run > 0) run--
        }
      }

      const bThresh = R + 1 - RB
      let nCount = 0, bCount = 0
      for (let j = 1; j < sd - 1; j++) {
        const sr = j * sw
        for (let i = 1; i < sw - 1; i++) {
          const k = sr + i, v = nearA[k]
          if (v) {
            nearIdx[nCount++] = k
            if (v >= bThresh) bankIdx[bCount++] = k
          }
        }
      }

      phiL.set(phi0.subarray(0, len))
      tmp.set(phi0.subarray(0, len))
      blurSparse(phi0, phiL, sw, nCount)

      phiA.set(phiL.subarray(0, len))
      phiB.set(phiL.subarray(0, len))
      let cur = phiA, nxt = phiB
      for (let p = 1; p < passes; p++) {
        for (let m = 0; m < nCount; m++) { const k = nearIdx[m]; tmp[k] = cur[k] }
        blurSparse(cur, nxt, sw, nCount)
        const swp = cur; cur = nxt; nxt = swp
      }
      const phiH = cur

      // Normalized weighted smooth of dry and wet bank magnitudes so steep curved banks lose 1-cell jagged height teeth
      // without shifting the y = 0 shoreline crossing.
      for (let k = 0; k < len; k++) {
        const rel = sub[k] - lvGrid[k]
        if (phi0[k] > 0) { dryA[k] = rel > 0 ? rel : 0; dryW[k] = 1; wetA[k] = 0; wetW[k] = 0 }
        else { dryA[k] = 0; dryW[k] = 0; wetA[k] = rel < 0 ? -rel : 0; wetW[k] = 1 }
      }
      for (let p = 0; p < 3; p++) {
        if (p === 0) { tmp.set(dryA.subarray(0, len)); tmpW.set(dryW.subarray(0, len)) }
        else { for (let m = 0; m < bCount; m++) { const k = bankIdx[m]; tmp[k] = dryA[k]; tmpW[k] = dryW[k] } }
        blurWeighted(dryA, dryW, dryB, roughB, sw, bankIdx, bCount)
        for (let m = 0; m < bCount; m++) { const k = bankIdx[m]; dryA[k] = dryB[k]; dryW[k] = roughB[k] }
      }
      for (let p = 0; p < 3; p++) {
        if (p === 0) { tmp.set(wetA.subarray(0, len)); tmpW.set(wetW.subarray(0, len)) }
        else { for (let m = 0; m < bCount; m++) { const k = bankIdx[m]; tmp[k] = wetA[k]; tmpW[k] = wetW[k] } }
        blurWeighted(wetA, wetW, wetB, roughB, sw, bankIdx, bCount)
        for (let m = 0; m < bCount; m++) { const k = bankIdx[m]; wetA[k] = wetB[k]; wetW[k] = roughB[k] }
      }

      // Roughness metric along the shoreline: 0 on already-smooth straight edges (0°/45°/90°/135°), high on
      // stair-stepped oblique edges and jagged sawtooth kinks.
      roughA.fill(0, 0, len)
      for (let m = 0; m < nCount; m++) {
        const k = nearIdx[m]
        const pl = phiL[k]
        if (pl >= .82 || pl <= -.82) continue
        const gx1 = (phiL[k + 1] - phiL[k - 1]) * .5, gz1 = (phiL[k + sw] - phiL[k - sw]) * .5
        const gx2 = (phiH[k + 1] - phiH[k - 1]) * .5, gz2 = (phiH[k + sw] - phiH[k - sw]) * .5
        const l1sq = gx1 * gx1 + gz1 * gz1, l2sq = gx2 * gx2 + gz2 * gz2
        if (l1sq > .0025 && l2sq > .0025) {
          const l1 = Math.sqrt(l1sq), l2 = Math.sqrt(l2sq)
          const c = (gx1 * gx2 + gz1 * gz2) / (l1 * l2)
          const ang = c < 1 ? (c > -1 ? 1 - c : 2) : 0
          const shift = Math.abs(pl / l1 - phiH[k] / l2)
          const sr = shift > .10 ? (shift - .10) * 3.0 : 0
          const r = ang * 150 > sr ? ang * 150 : sr
          roughA[k] = r < 1 ? r : 1
        }
      }
      tmp.fill(0, 0, len)
      roughB.fill(0, 0, len)
      blurSparse(roughA, roughB, sw, nCount)
      for (let m = 0; m < nCount; m++) { const k = nearIdx[m]; tmp[k] = roughB[k] }
      blurSparse(roughB, roughA, sw, nCount)

      const lj0 = tj - j0, lj1 = tj1 - j0, li0 = ti - i0, li1 = ti1 - i0
      for (let j = lj0; j < lj1; j++) {
        const sr = j * sw, gr = (j0 + j) * w + i0
        for (let i = li0; i < li1; i++) {
          const k = sr + i
          if (!nearA[k]) continue
          const s0 = phi0[k]
          // Keep narrow channels/rivers and narrow spits intact so they never pinch closed
          const thinX = phi0[k - 1] !== s0 && phi0[k + 1] !== s0 && (phi0[k - sw] === s0 || phi0[k + sw] === s0)
          const thinZ = phi0[k - sw] !== s0 && phi0[k + sw] !== s0 && (phi0[k - 1] === s0 || phi0[k + 1] === s0)
          const thin = thinX || thinZ
          const smDry = dryW[k] > .01 ? dryA[k] / dryW[k] : 12
          const smWet = wetW[k] > .01 ? wetA[k] / wetW[k] : 45
          // Steep riverbanks also widen their transition smoothly so they never form pleated vertical ledges
          const steepW = smDry > 55 ? Math.min(1, (smDry - 55) / 60) * .75 : 0
          const rt = thin ? 0 : Math.max(roughA[k] * 2.1, steepW)
          const t = rt < 1 ? rt : 1
          let p = phiL[k] + (phiH[k] - phiL[k]) * t
          if (thin && p * s0 < .15) p = s0 * .15
          if (p >= T || p <= -T) continue

          let lv = 0
          if (inland) {
            let lvSum = 0, lvCnt = 0
            for (let dj = -1; dj <= 1; dj++) {
              const rr = (j + dj) * sw
              for (let di = -1; di <= 1; di++) {
                const kk = rr + i + di
                if (phi0[kk] < 0) { lvSum += lvGrid[kk]; lvCnt++ }
              }
            }
            if (!lvCnt) {
              const r0 = Math.max(0, j - 3), r1 = Math.min(sd - 1, j + 3)
              const c0 = Math.max(0, i - 3), c1 = Math.min(sw - 1, i + 3)
              for (let jj = r0; jj <= r1; jj++) {
                const rr = jj * sw
                for (let ii = c0; ii <= c1; ii++) {
                  const kk = rr + ii
                  if (phi0[kk] < 0) { lvSum += lvGrid[kk]; lvCnt++ }
                }
              }
            }
            lv = lvCnt ? Math.round(lvSum / lvCnt) : lvGrid[k]
            // Never dip below an inland water level outside water.bin's coverage where no water mesh exists
            if (lv > 0 && lvGrid[k] === 0 && p < 0) continue
          }

          const curRel = sub[k] - lv
          const u = (p < 0 ? -p : p) / T
          const bankMix = (1 - u) * Math.max(steepW > 0 ? .92 : 0, t * .82)
          const rawDry = s0 > 0 && curRel >= 0 ? curRel : smDry
          const rawWet = s0 < 0 && curRel < 0 ? -curRel : smWet
          const dryT = rawDry + (smDry - rawDry) * bankMix
          const wetT = rawWet + (smWet - rawWet) * bankMix
          const target = p >= 0 ? dryT : wetT

          // Wide symmetric near-zero ramp (same slope on dry and wet sides) prevents terrain quads from snapping y = 0 to grid lines
          const sym = Math.min(55, dryT < wetT ? dryT : wetT)
          const v = u > .6 ? (u - .6) / .4 : 0
          const e = v * v * (3 - 2 * v)
          const mag = u * (sym * (1 - e) + target * e)
          const next = clamp(Math.round(lv + (p >= 0 ? mag : -mag)), -32000, 32000)
          if (next !== sub[k]) data[gr + i] = next
        }
      }
      if (ti1 < w) prevLeftCols.set(nextLeftCols)
    }
    const swapRows = prevTopRows; prevTopRows = nextTopRows; nextTopRows = swapRows
  }
  return data
}

// The roads' beds. From the streets (roadgraph.js streets: lines of [x, z] with .y and .w), a lookup of the road near a
// point: near(x, z) -> { d: distance from the road's middle, y: its surface there, w: its width } for the nearest road
// within `reach`, or null; all(x, z) -> every road piece within `reach` (its nearest point each), for groundAt;
// heightAt(nat, x, z) -> groundAt(nat, all(x, z)) without allocating; distAt(x, z) -> distance off the nearest road's
// edge within `reach` (0 on the road, 99 beyond `reach`) without allocating. Points are kept in cells of C units.
// natural(x, z), when given: the ground before any road, so the pieces of a bridge's deck (more than FILL over it) are
// left out.
export function roadBeds(...of) { return finish(roadBedSteps(...of)) }
// (the same some streets at a time: slices.js)
export function* roadBedSteps(streets, reach = REACH, natural = null) {
  const C = 8, cells = new Map(), key = (i, j) => i * 65536 + j
  let n = 0
  for (const r of streets) {
    if (++n % 20 === 0) yield
    const l = r.line
    for (let i = 0; i < l.length - 1; i++) {
      // (a street can be as long as the E18 to Lovisa)
      if (i % 100 === 99) yield
      const a = l[i], b = l[i + 1]
      // (how much of a bank it stands on at either end: all of one where it is low over the natural ground, none where it is
      // high: a bridge, the ground under it left be; banked)
      const fa = natural && !r.disc ? banked(a.y - natural(a[0], a[1]), a.w ?? r.w) : 1, fb = natural && !r.disc ? banked(b.y - natural(b[0], b[1]), b.w ?? r.w) : 1
      if (!fa && !fb) continue
      const ax = a[0], az = a[1], ay = a.y, bx = b[0], bz = b[1], by = b.y
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
      const w = Math.max(a.w ?? r.w, b.w ?? r.w), hw = w * .5
      const lim = reach + hw, lim2 = lim >= 0 ? (lim + 1e-9) * (lim + 1e-9) : -1
      const piece = { ax, az, ay, dx, dz, by, l2, w, hw, lim2, fa, fb, disc: !!r.disc }
      // (in every cell within reach of its edge: a wide piece's, a roundabout's disc, reaches further from its line)
      const R = reach + hw
      for (let cj = Math.floor((Math.min(az, bz) - R) / C); cj <= Math.floor((Math.max(az, bz) + R) / C); cj++)
        for (let ci = Math.floor((Math.min(ax, bx) - R) / C); ci <= Math.floor((Math.max(ax, bx) + R) / C); ci++) {
          const k = key(ci, cj)
          let cell = cells.get(k)
          if (!cell) { cell = []; cells.set(k, cell) }
          cell.push(piece)
        }
    }
  }
  const bedOf = (p, x, z) => {
    const px = x - p.ax, pz = z - p.az
    let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
    if (u < 0) u = 0
    else if (u > 1) u = 1
    const ex = px - p.dx * u, ez = pz - p.dz * u
    return { d: Math.sqrt(ex * ex + ez * ez), y: lerp(p.ay, p.by, u), w: p.w, bank: lerp(p.fa, p.fb, u) }
  }
  return {
    near(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return null
      let best = null, bestEdge = Infinity
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i], bed = bedOf(p, x, z), edge = bed.d - p.hw
        // (nearest by how far outside its own edge: a wide road's edge counts, not its middle)
        if (edge > reach || edge >= bestEdge) continue
        best = bed; bestEdge = edge
      }
      return best
    },
    all(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return []
      const out = []
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i], bed = bedOf(p, x, z)
        if (bed.d - p.hw <= reach) out.push(bed)
      }
      return out
    },
    // zero-allocation hot path identical to groundAt(nat, all(x, z))
    heightAt(nat, x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return nat
      let up = 0, down = 0, cap = Infinity, hit = false, discY = 0, discE = Infinity, nextY = 0, nextE = Infinity
      const natFill = nat + FILL
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i]
        const px = x - p.ax, pz = z - p.az
        let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
        if (u < 0) u = 0
        else if (u > 1) u = 1
        const ex = px - p.dx * u, ez = pz - p.dz * u
        const d2 = ex * ex + ez * ez
        if (d2 > p.lim2) continue
        const edge = Math.sqrt(d2) - p.hw
        if (edge > reach) continue
        hit = true
        const by = p.ay + (p.by - p.ay) * u
        // (a roundabout's disc or a lot's pad: level with it on it and just round it, whatever the roads tucked under its
        // ring do; further out eased back to the ground the other roads give, below)
        // (and the nearest one at another height: between two, from one's over to the other's)
        if (p.disc) {
          const y = by - ROAD_UP, same = Math.abs(y - discY) < .05
          if (edge < discE) { if (!same) { nextE = discE; nextY = discY } discE = edge; discY = y } else if (!same && edge < nextE) { nextE = edge; nextY = y }
          continue
        }
        const top = by - ROAD_UP < natFill ? by - ROAD_UP : natFill
        const delta = top > nat ? (top - nat) * (p.fa + (p.fb - p.fa) * u) : top - nat
        const out = edge - SHELF
        if (out <= 0) {
          if (delta > up) up = delta
          if (delta < down) down = delta
        } else {
          const ease = easeOf(delta)
          if (out < ease) {
            const k = out / ease
            const dy = delta * (1 - k * k * (3 - 2 * k))
            if (dy > up) up = dy
            if (dy < down) down = dy
          }
        }
        // (never over the road's own bed, but under a road raised more than FILL that is the road's height, not FILL's: the
        // ground may come up to it from something else, a roundabout's disc)
        const c = by - ROAD_UP + (edge > CAP ? edge - CAP : 0)
        if (c < cap) cap = c
      }
      let res = nat + up + down
      if (res > cap) res = cap
      if (discE === Infinity) return hit ? res : nat
      const out = discE - SHELF
      if (out <= 0) return discY
      // (how much of each is left here, 1 by it and 0 where it has eased out; each counts for more the nearer it is)
      const a = leftOf(res - discY, out); if (a <= 0) return res
      const far = Math.max(1e-6, nextE - SHELF), b = nextE === Infinity ? 0 : leftOf(res - nextY, far), wa = a / out, wb = b / far
      const y = res + ((discY - res) * a * wa + (nextY - res) * b * wb) / (wa + wb)
      // (never over another road's bed: the cap the other roads give)
      return y < cap ? y : cap
    },
    // zero-allocation hot path identical to: const b = near(x, z); return b ? Math.max(0, b.d - b.w / 2) : 99
    distAt(x, z) {
      const list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
      if (!list) return 99
      let best = Infinity
      for (let i = 0, len = list.length; i < len; i++) {
        const p = list[i]
        const px = x - p.ax, pz = z - p.az
        let u = p.l2 ? (px * p.dx + pz * p.dz) / p.l2 : 0
        if (u < 0) u = 0
        else if (u > 1) u = 1
        const ex = px - p.dx * u, ez = pz - p.dz * u
        const d2 = ex * ex + ez * ez
        if (d2 > p.lim2) continue
        const edge = Math.sqrt(d2) - p.hw
        if (edge > reach || edge >= best) continue
        if (edge <= 0) return 0
        best = edge
      }
      return best === Infinity ? 99 : best
    },
  }
}

export const ROAD_UP = .12 // a road's surface over the ground under it
// Beside a road the ground lies level with it for SHELF, then eases back to the natural ground over one or two lane widths
// (EASE), further out the more height it has to make up (BANK times that), as far as REACH out from the road's edge
export const REACH = 16, BANK = 3
const SHELF = 1.2, EASE = 5
const easeOf = d => Math.min(REACH - SHELF, (d < 0 ? -d : d) * BANK + EASE)
// how much of a level bed's difference dy is left at out from it: 1 by it, 0 where it has eased out
const leftOf = (dy, out) => { const k = out / easeOf(dy); return k >= 1 ? 0 : 1 - k * k * (3 - 2 * k) }
export const FILL = 3.5 // the most the ground is raised under a road
// How much of a bank a road rise over the natural ground stands on: whole up to BANKED[0], none from BANKED[1] on, where
// it stands on a bridge instead (roadmesh.js draws one where it is 1.4 over the ground)
export const BANKED = [1.5, 1.9]
// (a dirt road, narrower than DIRT_W, keeps to the ground: the bank goes on up to FILL under it)
const DIRT_W = 5, DIRT_BANKED = [3, 3.5]
export const banked = (rise, w = Infinity) => { const [lo, hi] = w < DIRT_W ? DIRT_BANKED : BANKED, k = clamp((hi - rise) / (hi - lo), 0, 1); return k * k * (3 - 2 * k) }
// The ground as drawn: natural at `nat`, cut down or filled up to a road's bed near it. Under a road and SHELF out from
// its edge it lies ROAD_UP under the surface (raised by FILL at most, and by its bank, bed.bank, where it goes over to a
// bridge); beyond it eases back to the natural ground (easeOf).
export function groundY(nat, bed) {
  if (!bed) return nat
  const full = Math.min(bed.y - ROAD_UP, nat + FILL) - nat, dy = full > 0 ? full * (bed.bank ?? 1) : full, top = nat + dy
  const out = Math.max(0, bed.d - bed.w / 2 - SHELF), ease = easeOf(dy)
  if (out >= ease) return nat
  const k = out / ease, t = k * k * (3 - 2 * k)
  return lerp(top, nat, t)
}

// The ground as drawn with every road near (beds: roadBeds(…).all there). One road at a time (groundY) breaks where two
// meet or run side by side at different heights: the ground jumps from one's bed to the other's, and the slope drawn
// across the jump covers the lower road. So: the most any road raises the ground, less the most any lowers it, and never
// above any road's bed under that road (to CAP out from its edge, then rising 1 in 1). Each part runs smooth, so the
// ground does too.
export const CAP = .6
export function groundAt(nat, beds) {
  if (!beds.length) return nat
  let up = 0, down = 0, cap = Infinity
  for (const bed of beds) {
    const dy = groundY(nat, bed) - nat
    if (dy > up) up = dy
    if (dy < down) down = dy
    cap = Math.min(cap, bed.y - ROAD_UP + Math.max(0, bed.d - bed.w / 2 - CAP))
  }
  return Math.min(nat + up + down, cap)
}

// How wet each pixel of the ground picture is, 0 to 255 (wet(k): whether pixel k is a lake, river or the sea), blurred
// `passes` times 1-2-1 each way, so read between pixels (fieldAt) it runs smooth across a shore, not in steps.
export function wetness(wet, w, h, passes = 2) {
  let a = new Float32Array(w * h), b = new Float32Array(w * h)
  for (let k = 0; k < w * h; k++) a[k] = wet(k) ? 1 : 0
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < h; j++) { const r = j * w; for (let i = 0; i < w; i++) b[r + i] = (a[r + Math.max(0, i - 1)] + 2 * a[r + i] + a[r + Math.min(w - 1, i + 1)]) / 4 }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = (b[Math.max(0, j - 1) * w + i] + 2 * b[j * w + i] + b[Math.min(h - 1, j + 1) * w + i]) / 4
  }
  const out = new Uint8Array(w * h)
  for (let k = 0; k < w * h; k++) out[k] = Math.round(a[k] * 255)
  return out
}
// a field of pixels (one a unit, from (x0, z0)) read between their middles (bilinear), times scale
export function fieldAt(f, w, h, x0, z0, scale = 1) {
  return (x, z) => {
    const fx = clamp(x - x0 - .5, 0, w - 1.001), fz = clamp(z - z0 - .5, 0, h - 1.001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i
    return ((f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + w] * (1 - u) + f[k + w + 1] * u) * v) * scale
  }
}
