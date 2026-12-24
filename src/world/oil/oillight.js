// The refinery's night light: near two thousand lamps, worked out once as the place is built, in a volume of cells: how much
// light comes to a cell (rgb) and from where most of it does (a direction, and how much of it is from there). The shaders
// read it for everything, so a lamp costs nothing in the frame. No DOM, no three.js (tests/oil.test.js).
export const LAMPS = {
  sodium: { c: [1, .5, .14], i: 13 }, cold: { c: [.8, .93, 1], i: 12 }, green: { c: [.42, 1, .62], i: 12 }, warm: { c: [1, .76, .46], i: 9 },
  ember: { c: [1, .32, .06], i: 9 }, red: { c: [1, .07, .03], i: 3.5 },
}
const FADED = .014
// how far a lamp reaches (metres)
export const reachOf = l => Math.min(62, Math.sqrt(LAMPS[l.kind].i * l.k / FADED))
// box: { x0, x1, y0, y1, z0, z1 }; cell: [across, up]. Steps: hands over now and then; returns { w, h, d, light, way }:
// light 4 floats a cell (rgb, then how open it is), way 4 bytes (a direction as 0..255, and how one-sided it is)
export function* lightSteps(lamps, box, cell = [3.5, 3]) {
  const [cw, ch] = cell, w = Math.ceil((box.x1 - box.x0) / cw), h = Math.ceil((box.y1 - box.y0) / ch), d = Math.ceil((box.z1 - box.z0) / cw)
  const light = new Float32Array(w * h * d * 4), dir = new Float32Array(w * h * d * 3)
  let n = 0
  for (const l of lamps) {
    const { c, i } = LAMPS[l.kind], I = i * l.k, R = reachOf(l), R2 = R * R, lum = c[0] * .3 + c[1] * .6 + c[2] * .1
    const i0 = Math.max(0, Math.floor((l.x - R - box.x0) / cw)), i1 = Math.min(w - 1, Math.floor((l.x + R - box.x0) / cw)), j0 = Math.max(0, Math.floor((l.y - R - box.y0) / ch)), j1 = Math.min(h - 1, Math.floor((l.y + R * .5 - box.y0) / ch)), k0 = Math.max(0, Math.floor((l.z - R - box.z0) / cw)), k1 = Math.min(d - 1, Math.floor((l.z + R - box.z0) / cw))
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) {
      const dx = l.x - (box.x0 + (q + .5) * cw), dy = l.y - (box.y0 + (j + .5) * ch), dz = l.z - (box.z0 + (k + .5) * cw), r2 = dx * dx + dy * dy + dz * dz
      if (r2 >= R2) continue
      // (fittings throw their light down and out, little of it up)
      const r = Math.sqrt(r2) + 1e-3, t = 1 - r2 / R2, down = dy / r, e = I / (r2 + 3.2) * t * t * (down < -.1 ? Math.max(.22, 1 + (down + .1) * 1.6) : 1), o = (k * h + j) * w + q
      light[o * 4] += e * c[0]; light[o * 4 + 1] += e * c[1]; light[o * 4 + 2] += e * c[2]
      dir[o * 3] += dx / r * e * lum; dir[o * 3 + 1] += dy / r * e * lum; dir[o * 3 + 2] += dz / r * e * lum
    }
    if (++n % 120 === 0) yield n
  }
  const way = new Uint8Array(w * h * d * 4)
  for (let o = 0; o < w * h * d; o++) {
    const x = dir[o * 3], y = dir[o * 3 + 1], z = dir[o * 3 + 2], l = Math.hypot(x, y, z), e = light[o * 4] * .3 + light[o * 4 + 1] * .6 + light[o * 4 + 2] * .1
    light[o * 4 + 3] = 1
    if (l > 1e-6) { way[o * 4] = 127.5 + x / l * 127; way[o * 4 + 1] = 127.5 + y / l * 127; way[o * 4 + 2] = 127.5 + z / l * 127; way[o * 4 + 3] = Math.min(255, l / e * 255) } else { way[o * 4] = way[o * 4 + 2] = 127; way[o * 4 + 1] = 254 }
  }
  return { w, h, d, light, way, box: { ...box, x1: box.x0 + w * cw, y1: box.y0 + h * ch, z1: box.z0 + d * cw } }
}
