// The pictures behind the simhall's water (issue #427), worked out in code: a tile of small waves as slopes, and the
// net of light such waves throw on a pool's floor, found by sending light down through them. Both repeat. No three.js.
const TAU = Math.PI * 2
// waves whose length fits the tile a whole number of times: [turns along x, along z, height, phase]
function sea(count, most, seed) {
  let s = seed
  const rnd = () => { s = Math.imul(s, 1664525) + 1013904223 >>> 0; return s / 4294967296 }
  return Array.from({ length: count }, () => {
    const a = rnd() * TAU, k = 2 + rnd() * (most - 2), kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k), l = Math.hypot(kx, kz) || 1
    return [kx, kz || (kx ? 0 : 1), 1 / l ** 1.35, rnd() * TAU]
  })
}
function slopesOf(size, waves) {
  const gx = new Float32Array(size * size), gz = new Float32Array(size * size), sin = Float32Array.from({ length: 4096 }, (_, i) => Math.cos(i / 4096 * TAU))
  let sum = 0
  for (const [kx, kz, h, f] of waves) {
    const p0 = f / TAU * 4096
    for (let z = 0, i = 0; z < size; z++) for (let x = 0; x < size; x++, i++) {
      const c = sin[Math.floor((kx * x + kz * z) / size * 4096 + p0) & 4095] * h
      gx[i] += c * kx; gz[i] += c * kz
    }
  }
  for (let i = 0; i < gx.length; i++) sum += gx[i] ** 2 + gz[i] ** 2
  const k = 1 / Math.sqrt(sum / gx.length)
  for (let i = 0; i < gx.length; i++) { gx[i] *= k; gz[i] *= k }
  return { gx, gz }
}
const byte = v => v < 0 ? 0 : v > 255 ? 255 : Math.round(v)
export function waveMap(size = 256) {
  const { gx, gz } = slopesOf(size, sea(46, 15, 77)), out = new Uint8Array(size * size * 4)
  for (let i = 0; i < gx.length; i++) { out[i * 4] = byte(127.5 + gx[i] * 42); out[i * 4 + 1] = byte(127.5 + gz[i] * 42); out[i * 4 + 2] = 128; out[i * 4 + 3] = 255 }
  return out
}
// brightness round 1, stored as a quarter
export function causticMap(size = 256) {
  const { gx, gz } = slopesOf(size, sea(20, 6, 5)), sum = new Float32Array(size * size), fine = 3, reach = size * .043, m = size - 1
  const read = (a, x, z) => { const x0 = Math.floor(x), z0 = Math.floor(z), u = x - x0, v = z - z0, p = (z0 & m) * size, q = (z0 + 1 & m) * size, l = x0 & m, r = x0 + 1 & m; return (a[p + l] * (1 - u) + a[p + r] * u) * (1 - v) + (a[q + l] * (1 - u) + a[q + r] * u) * v }
  for (let z = 0; z < size * fine; z++) for (let x = 0; x < size * fine; x++) {
    const px = x / fine, pz = z / fine, tx = px + read(gx, px, pz) * reach, tz = pz + read(gz, px, pz) * reach
    const x0 = Math.floor(tx), z0 = Math.floor(tz), u = tx - x0, v = tz - z0, p = (z0 & m) * size, q = (z0 + 1 & m) * size, l = x0 & m, r = x0 + 1 & m
    sum[p + l] += (1 - u) * (1 - v); sum[p + r] += u * (1 - v); sum[q + l] += (1 - u) * v; sum[q + r] += u * v
  }
  const out = new Uint8Array(size * size)
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    let s = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += sum[(z + j & m) * size + (x + i & m)] * (i || j ? i && j ? 1 : 2 : 4)
    out[z * size + x] = byte(s / 16 / fine / fine * 255 / 4)
  }
  return out
}
