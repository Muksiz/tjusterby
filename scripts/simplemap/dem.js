// The National Land Survey of Finland's elevation model (korkeusmalli, 10 m grid, ETRS-TM35FIN, N2000 heights): which
// map sheets cover an area, and the ground's height sampled from them. The ground model is bare earth (no trees or
// houses on it), unlike the Copernicus surface model the realistic-scale map used. No IO here.
// Elevation model © National Land Survey of Finland, CC BY 4.0.

// The TM35 sheet grid: a 1:200 000 sheet is a letter (its row, 96 km of northing from K at 6 570 000) and a number
// (its column, 192 km of easting from 1 at -268 000: 4 is 308 000 to 500 000), and each smaller sheet a quarter of the
// one above it, numbered 1 south-west, 2 north-west, 3 south-east, 4 north-east. The 10 m model comes in 1:25 000
// sheets of 24 x 12 km, four digits down (L4312).
const ROWS = 'KLMNPQRSTUVWX'
export function sheetOf(E, N) {
  const r = Math.floor((N - 6570000) / 96000), c = Math.floor((E + 268000) / 192000) + 1
  let name = ROWS[r] + c, e0 = -268000 + (c - 1) * 192000, n0 = 6570000 + r * 96000, w = 192000, h = 96000
  for (let k = 0; k < 3; k++) {
    // (each level halves both sides)
    w /= 2; h /= 2
    const east = E >= e0 + w, north = N >= n0 + h
    name += east ? (north ? 4 : 3) : (north ? 2 : 1)
    if (east) e0 += w
    if (north) n0 += h
  }
  return { name, e0, n0, e1: e0 + w, n1: n0 + h }
}
// every sheet that an area [E0, N0]-[E1, N1] touches
export function sheetsFor(E0, N0, E1, N1) {
  const out = new Map()
  for (let N = N0; N < N1 + 12000; N += 6000) for (let E = E0; E < E1 + 24000; E += 12000) {
    const s = sheetOf(Math.min(E, E1), Math.min(N, N1))
    out.set(s.name, s)
  }
  return [...out.values()]
}
export const sheetUrl = name => `https://kartat.kapsi.fi/files/korkeusmalli/hila_10m/etrs-tm35fin-n2000/${name.slice(0, 2)}/${name.slice(0, 3)}/${name}.tif`

// A height grid over the board: w x d samples, `step` units apart from (x0, z0). `at(x, z)` gives the ground's height
// in metres at a board point from the sheets (each { e0, n1, dx, w, d, g, nodata }, g its samples row by row from the
// north-west), `toTM(x, z)` a board point in TM35. Where no sheet has a value (open sea), -1.
export function sampleGrid(rect, step, sheets, toTM) {
  const w = Math.ceil((rect.x1 - rect.x0) / step) + 1, d = Math.ceil((rect.z1 - rect.z0) / step) + 1, out = new Float32Array(w * d)
  const value = (s, i, j) => { const v = s.g[j * s.w + i]; return v === s.nodata || v < -100 || !Number.isFinite(v) ? null : v }
  const at = (E, N) => {
    for (const s of sheets) {
      const fx = (E - s.e0) / s.dx - .5, fy = (s.n1 - N) / s.dx - .5
      if (fx < -.5 || fy < -.5 || fx > s.w - .5 || fy > s.d - .5) continue
      const i = Math.max(0, Math.min(s.w - 2, Math.floor(fx))), j = Math.max(0, Math.min(s.d - 2, Math.floor(fy))), u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fy - j))
      const q = [[value(s, i, j), (1 - u) * (1 - v)], [value(s, i + 1, j), u * (1 - v)], [value(s, i, j + 1), (1 - u) * v], [value(s, i + 1, j + 1), u * v]].filter(([h]) => h !== null)
      if (!q.length) return null
      const wt = q.reduce((a, [, k]) => a + k, 0)
      return wt > 1e-6 ? q.reduce((a, [h, k]) => a + h * k, 0) / wt : q[0][0]
    }
    return null
  }
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const [E, N] = toTM(rect.x0 + i * step, rect.z0 + j * step), h = at(E, N)
    out[j * w + i] = h ?? -1
  }
  return { x0: rect.x0, z0: rect.z0, step, w, d, data: out }
}

