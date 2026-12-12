// Snäckviken's Christmas snow globe (issue #222): its measures, where it stands, and how the forest inside it is laid
// out. The model's origin is at the sea's surface under its middle; +z is its front (south, where the camera looks from).
// No DOM, no three.js. Drawn by assets/buildings/snowGlobe.js and world/snowglobe.js.
import { rng, smooth } from './geo.js'

// where it stands, in the old board's coordinates (land.js oldAt): out in the bay, clear of Snäckviksvägen
export const GLOBE_AT = [719.5, 691]
// R: the glass, its centre CY up; FLOOR: the height of the ground inside; BASE: the foot's radius, DEEP how far it
// reaches under the water; KEEP: how far round it nothing else is put
export const GLOBE = { R: 17.5, CY: 15.48, FLOOR: 6.06, BASE: 20.2, DEEP: 7, KEEP: 23 }
export const GLOBE_TOP = GLOBE.CY + GLOBE.R
// the glass's radius at height y, and where the ground meets it
export const glassR = y => Math.sqrt(Math.max(0, GLOBE.R ** 2 - (y - GLOBE.CY) ** 2))
export const FLOOR_R = glassR(GLOBE.FLOOR)

// the circles nothing else stands in, as [x, z, r] (small ones: forest.js houseGrid looks only a cell away)
export function globeKeepOut(x, z) {
  const r = 12, ring = GLOBE.KEEP - r
  return [[x, z, r], ...[[6, 11], [14, ring]].flatMap(([n, d]) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2
    return [x + Math.cos(a) * d, z + Math.sin(a) * d, r]
  }))]
}

// Inside, all at the map's own scale: a forest, not a toy one. [x, z] from the middle, a the way it faces (rotation.y).
// The moose faces +x and the hunters +z as modelled. The hunters follow the tracks, which lead round the pond to the
// moose, right behind their backs.
export const POND = { x: -6.5, z: 6.3, rx: 3.2, rz: 2.2 }
export const MOOSE = { x: -.6, z: 4.6, a: -.1 }
export const HUNTERS = [{ x: 3, z: 5.8, a: 1.15, pose: 'glass' }, { x: 4.1, z: 4.5, a: 1, pose: 'point' }]
export const XMAS = { x: -4, z: -1.6, h: 10.5 }
export const LAAVU = { x: 6.2, z: -1, a: -.4 }
export const FIRE = { x: 5, z: 1.9 }
export const TRACKS = [[5.4, 6.2], [5.2, 7.9], [3.2, 9.4], [-.5, 10.1], [-4.6, 10], [-8.4, 9], [-10.8, 6.6], [-10.2, 3.6], [-6, 2.8], [-2.2, 4.7]]

// the ground inside, over FLOOR: a ridge at the back, small drifts, the pond level
export function groundIn(x, z) {
  const ridge = smooth(0, -12.5, z) * (3.6 + Math.sin(x * .22 + .6) * 1.3), drift = Math.sin(x * .45 + 1) * Math.cos(z * .4) * .14 + .4
  const pond = smooth(1, 1.5, Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz))
  return (ridge + drift) * pond + .12
}
// how far out the ground reaches in the direction a: where it meets the glass, which widens upwards
export function edgeR(a) {
  let r = FLOOR_R
  for (let i = 0; i < 12; i++) r = glassR(GLOBE.FLOOR + groundIn(Math.cos(a) * r, Math.sin(a) * r))
  return r
}

// points along a line of points, every `step`, with the way it runs (a: atan2(dz, dx))
export function along(line, step) {
  const out = []
  let left = 0
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az)
    let s = left
    for (; s < l; s += step) out.push({ x: ax + (bx - ax) * s / l, z: az + (bz - az) * s / l, a: Math.atan2(bz - az, bx - ax) })
    left = s - l
  }
  return out
}

// The trees: [{ x, z, kind: 'spruce' | 'pine' | 'birch', h, r }], as tall as the map's own (tree.js crowns, forest.js
// sizes), under the glass, off everything above and off each other, and only saplings at the sides towards the front.
export function plantGlobe(seed = 1987) {
  const r = rng(seed), out = []
  const taken = [[XMAS.x, XMAS.z, 3.2], [LAAVU.x, LAAVU.z, 3.2], [FIRE.x, FIRE.z, 1.6], [POND.x, POND.z, 3.8],
    ...HUNTERS.map(h => [h.x, h.z, 1.6]), [MOOSE.x, MOOSE.z, 3],
    ...along(TRACKS, 1).map(p => [p.x, p.z, .7])]
  for (let i = 0; i < 9000 && out.length < 60; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (FLOOR_R - .8), x = Math.cos(a) * d, z = Math.sin(a) * d
    const k = r(), kind = k < .64 ? 'spruce' : k < .82 ? 'pine' : 'birch', t = r(), size = .75 + t * .55
    // (the clearing, open towards the front)
    if (z > 1.5 && Math.abs(x) < 9.5) continue
    const front = z > 1.5, h = front ? 2.6 + t * 2.4 : size * (kind === 'birch' ? 7.4 : 8.5), w = h * (kind === 'spruce' ? .25 : .2)
    if (d + w > edgeR(a) + (front ? 0 : .6)) continue
    if (taken.some(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) < tr + w * .7)) continue
    if (out.some(o => Math.hypot(o.x - x, o.z - z) < (o.r + w) * .74)) continue
    out.push({ x, z, kind, h, r: w })
  }
  return out
}

// The falling flakes: spread evenly through the glass over the ground, [x, where in its column 0..1, z] each. A flake
// falls down its own column (flakeColumn: from the glass or the ground up to the glass) and starts again at the top.
export const FLAKE_R = GLOBE.R * .94
export function flakeColumn(d) {
  const half = Math.sqrt(Math.max(0, FLAKE_R ** 2 - d * d)), lo = Math.max(GLOBE.FLOOR, GLOBE.CY - half)
  return [lo, GLOBE.CY + half]
}
export function flakeSeeds(n, seed = 24) {
  const r = rng(seed), out = new Float32Array(n * 3)
  for (let i = 0; i < n;) {
    const x = r.range(-FLAKE_R, FLAKE_R), y = r.range(GLOBE.FLOOR, GLOBE.CY + FLAKE_R), z = r.range(-FLAKE_R, FLAKE_R)
    if (x * x + (y - GLOBE.CY) ** 2 + z * z > FLAKE_R ** 2) continue
    const [lo, hi] = flakeColumn(Math.hypot(x, z))
    out.set([x, (y - lo) / (hi - lo), z], i++ * 3)
  }
  return out
}

// The light of the embers at time t (seconds): k, how strong (about 1), breathing slowly with a faint flutter over it,
// and dx, dz, how far it has wandered from the middle of the fire, so the glow and its edge drift over the snow
export function emberLight(t) {
  return {
    k: 1 + Math.sin(t * .9) * .1 + Math.sin(t * 2.3 + 1) * .07 + Math.sin(t * 5.9 + 2) * .03,
    dx: Math.sin(t * .7) * .16 + Math.sin(t * 1.9 + 2) * .07, dz: Math.cos(t * .55 + 1) * .16 + Math.sin(t * 1.6) * .07,
  }
}
