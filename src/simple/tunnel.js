// Östbanan's tunnel on the simplified map (issue #185): as the board has it (world/land.js MAIN.tunnel), between
// Tjusterby C and Gammelbacka, down a cutting to a mouth, under the ground, and up another cutting. The board gives it
// as x along its own line (where it starts down, the two mouths, where it is back up); here those points are found on
// this map's line, and the land's tunnel lookups (L.tunnel, tunnelAt, tunnelDrop, inTunnel, the ones world/infra.js
// buildRail draws the cuttings, walls and headwalls from) made for it. No DOM, no three.js.
import { clamp, lerp } from '../world/geo.js'

// line: this map's line ([x, z], evenly spaced); oldLine: the board's ([x, z], its own units); toNew(x, z): a point on
// the board onto this map; spec: { x: [x0, x1, x2, x3], depth } (MAIN.tunnel). Returns null if the line has no such
// stretch, else { tunnel: { s0, s1, s2, s3, i0, i3, depth }, at(x, z), drop(s), inside(s), span(x, z) } as land.js
// (span: within the stretch, its cuttings and all, where the line keeps to the ground: no viaduct, no embankment).
// roads: the streets' lines ([[x, z], …] each): one that would cross a cutting has the tunnel run on under it instead,
// its mouth CLEAR past the street (and the cutting moved with it), as no road crosses the board's cuttings
export const CLEAR = 14
export function tunnelOn(line, oldLine, toNew, spec, roads = []) {
  const s = line.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), a), [])
  // (each of the board's x: the first point of its line that far east, onto this map, and the nearest point of this one)
  const sOf = X => {
    const p = oldLine.find(q => q[0] >= X)
    if (!p) return null
    const [x, z] = toNew(p[0], p[1])
    let bi = 0, bd = Infinity
    line.forEach((q, i) => { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; bi = i } })
    return s[bi]
  }
  const S4 = spec.x.map(sOf)
  if (S4.some(v => v == null)) return null
  // (in order along the line, whichever way it runs)
  S4.sort((a, b) => a - b)
  let [s0, s1, s2, s3] = S4
  if (!(s1 > s0 && s2 > s1 && s3 > s2)) return null
  // (where the streets cross the stretch: the s of each crossing, within a road's width of the line)
  const sAt = (x, z) => { let bi = -1, bd = 100; line.forEach((q, i) => { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; bi = i } }); return bi < 0 ? null : s[bi] }
  const cross = []
  for (const P of roads) for (const p of P) { const v = sAt(p[0], p[1]); if (v != null && v > s0 - 400 && v < s3 + 400) cross.push(v) }
  // (a mouth moved, its cutting with it, until no street crosses either cutting)
  for (let k = 0; k < 20; k++) {
    const w = cross.filter(v => v > s0 - 4 && v < s1 + CLEAR), e = cross.filter(v => v > s2 - CLEAR && v < s3 + 4)
    if (!w.length && !e.length) break
    if (w.length) { const m = Math.min(...w) - CLEAR; s0 -= s1 - m; s1 = m }
    if (e.length) { const m = Math.max(...e) + CLEAR; s3 += m - s2; s2 = m }
  }
  if (!(s0 >= 0 && s1 > s0 && s2 > s1 + 20 && s3 <= s.at(-1))) return null
  const i0 = Math.max(0, s.findIndex(v => v >= s0 - 6)), i3 = s.findIndex(v => v >= s3 + 6) < 0 ? line.length - 1 : s.findIndex(v => v >= s3 + 6)
  const tunnel = { s0, s1, s2, s3, i0, i3, depth: spec.depth }
  // the nearest point on the line inside the stretch: its s and distance (null outside it)
  const at = (x, z) => {
    let bi = -1, bd = 1e18
    for (let i = i0; i <= i3; i++) { const d = (line[i][0] - x) ** 2 + (line[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i } }
    return bi < 0 ? null : { s: s[bi], d: Math.sqrt(bd) }
  }
  // how far down the track is at s: down a cutting to the first mouth, and up another from the second (land.js)
  const easeIn = t => 1 - Math.cos(clamp(t, 0, 1) * Math.PI / 2)
  const drop = v => v <= s0 || v >= s3 ? 0 : spec.depth * (v < s1 ? easeIn((v - s0) / (s1 - s0)) : v > s2 ? easeIn((s3 - v) / (s3 - s2)) : 1)
  const inside = v => v > s1 && v < s2
  const span = (x, z) => { const t = at(x, z); return !!t && t.d < 12 && t.s > s0 - 4 && t.s < s3 + 4 }
  return { tunnel, at, drop, inside, span }
}

// The line's height with the tunnel (T: tunnelOn's): y(x, z) the line's height as laid over the ground (rail.js
// railProfile), ground(x, z) the ground's. Down its cuttings, and in the tunnel well under the ground over it (a train
// out of sight, under a river bed too: land.js railY's -11)
export function tunnelY(T, y, ground) {
  const { tunnel } = T
  return (x, z) => {
    const y0 = y(x, z), t = T.at(x, z)
    if (!t || t.d > 4) return y0
    if (!T.inside(t.s)) return y0 - T.drop(t.s)
    const deep = Math.min(clamp((t.s - tunnel.s1) / 20, 0, 1), clamp((tunnel.s2 - t.s) / 20, 0, 1))
    return Math.min(y0 - tunnel.depth, lerp(y0 - tunnel.depth, -11, deep), ground(x, z) - 7)
  }
}
