// Terrain heights for the map import: a grid over the board sampled from a surface model. No IO.

// Copernicus GLO-30 is a surface model: it reads the treetops and roofs, not the ground. Take the lowest of each
// cell's neighbourhood (which drops single houses and narrow belts of trees) and blur the result, so the ground
// rolls gently. `h` is a Float32Array of w * d metres, row by row from the north.
export function smoothHeights(h, w, d, erode = 1, blur = 2) {
  const at = (a, x, z) => a[Math.max(0, Math.min(d - 1, z)) * w + Math.max(0, Math.min(w - 1, x))]
  let cur = new Float32Array(w * d)
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    let m = Infinity
    for (let j = -erode; j <= erode; j++) for (let i = -erode; i <= erode; i++) m = Math.min(m, at(h, x + i, z + j))
    cur[z * w + x] = m
  }
  // a box blur run three times is close to a Gaussian
  for (let pass = 0; pass < 3 && blur > 0; pass++) for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const out = new Float32Array(w * d)
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      let s = 0
      for (let k = -blur; k <= blur; k++) s += at(cur, x + k * dx, z + k * dz)
      out[z * w + x] = s / (2 * blur + 1)
    }
    cur = out
  }
  return cur
}

// a regular grid of samples (row by row from the north) read at a point between them
export function bilinear(g, w, d, fx, fz) {
  const x = Math.max(0, Math.min(w - 1.0001, fx)), z = Math.max(0, Math.min(d - 1.0001, fz))
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j
  return (g[j * w + i] * (1 - u) + g[j * w + i + 1] * u) * (1 - v) + (g[(j + 1) * w + i] * (1 - u) + g[(j + 1) * w + i + 1] * u) * v
}

// metres -> the file's whole decimetres (Int16, never below sea level)
export function packHeights(h) {
  const o = new Int16Array(h.length)
  for (let i = 0; i < h.length; i++) o[i] = Math.max(0, Math.min(32767, Math.round(h[i] * 10)))
  return o
}
