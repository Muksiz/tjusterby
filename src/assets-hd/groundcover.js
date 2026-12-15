// What shows only close by, on the ground (src/assets-hd/README.md): grass tufts, wild flowers and garden shrubs,
// scattered deterministically over an area, off the roads and out of the houses. The old map has none of it (its grass is
// the ground's own colour), so these only add; they are drawn by the high-detail set alone and dissolve in with it.
// The scatter is pure (cover() returns plain lists); instanced meshes are made from them by area.js.
import { rng } from '../world/geo.js'

// A tuft's colours run from the ground's own to a lighter tip (the old meadow's palette, paint.js PAL), so a tuft sits
// in the ground rather than on it: the caller gives the ground's colour at the place
export const SHRUBS = [0x3f6a3a, 0x4a7541, 0x365d36, 0x58803f, 0x6a5a8a]

// box: [x0, z0, x1, z1]. free(x, z, r): nothing there (no road, house or tree within r). Returns { tufts, flowers, shrubs }
export function cover(box, { free, seed = 5, density = .55, houses = [] }) {
  const r = rng(seed), tufts = [], flowers = [], shrubs = []
  const area = (box[2] - box[0]) * (box[3] - box[1])
  const nT = Math.round(area * density), nF = Math.round(area * .06)
  for (let i = 0; i < nT; i++) {
    const x = r.range(box[0], box[2]), z = r.range(box[1], box[3])
    if (!free(x, z, .25)) continue
    tufts.push({ x, z, s: r.range(.6, 1.35), a: r() * 6.28, kind: r() < .3 ? 1 : 0, shade: r.range(.85, 1.12) })
  }
  const palette = [0xf2efe4, 0xf4d03a, 0xb99ad1, 0xe8e8f0, 0xe07a8f, 0xf5e07a]
  let cx = 0, cz = 0, col = 0, kind = 0
  for (let i = 0; i < nF * 4 && flowers.length < nF * 3; i++) {
    // flowers grow in drifts: pick a centre, then a few round it
    if (i % 4 === 0) { cx = r.range(box[0], box[2]); cz = r.range(box[1], box[3]); col = r.pick(palette); kind = r.int(0, 2) }
    const x = cx + r.range(-1.6, 1.6), z = cz + r.range(-1.6, 1.6)
    if (x < box[0] || x > box[2] || z < box[1] || z > box[3] || !free(x, z, .2)) continue
    flowers.push({ x, z, s: r.range(.7, 1.15), a: r() * 6.28, color: col, kind })
  }
  // a shrub or two against the walls of each house, on its sides and corners, and a hedge-like row at the back
  for (const h of houses) {
    const c = Math.cos(h.a), s = Math.sin(h.a), n = Math.round(h.w / 2.2) + 1
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n - .5, side = i % 2 ? 1 : -1
      const lu = u * h.w * .94, lw = side * (h.d / 2 + .55 + r.range(0, .25))
      const x = h.x + lu * c + lw * s, z = h.z - lu * s + lw * c
      if (!free(x, z, .45, h)) continue
      shrubs.push({ x, z, s: r.range(.7, 1.15), a: r() * 6.28, color: r.pick(SHRUBS) })
    }
  }
  return { tufts, flowers, shrubs }
}
