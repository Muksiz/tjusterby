// The faceted bodies of the player's cars (m5.js, supra.js, avant.js, passat.js): flat panels between a few sections, the way the traffic's
// cars (car.js) are drawn. hull() and glasshouse() give a body's right half as faces, wrap() cuts a flat outline (a lamp, a
// window, a grille) out of the faces it lies over, so it follows their edges, and panels() draws faces on either side.
// +X forward, +Y up, +Z right, in metres.
import { ShapeUtils, Vector2 } from 'three/webgpu'
import { panel } from './playercar.js'

const mix = (a, b, t) => a + (b - a) * t

// a face: { c: its colour, points }; dir: a direction it must face (its corners are turned round if they don't)
function facing(c, points, dir) {
  const [a, b, d] = points, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i])
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
  return { c, points: n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? points.toReversed() : points }
}

// The body under the windows. sections, from the tail to the nose: { x, bottom, low: half width at the sill, waist: [y, half
// width] (the widest line), shoulder: [y, half width], top: [y, half width] (where the bonnet or the boot begins),
// crown: how much the middle rises }. The first and the last may have ends: { flat: the half width of the flat middle, mid: the
// middle's height at the edge between its two faces, back: how far the corners lie behind it, lean: how far its top does }.
// arches: [{ x, y, r }], the wheels' cut-outs. paint, under: colours
export function hull({ sections, arches, paint, under, inner = .5 }) {
  const ring = (q, x = q.x, bottom = q.bottom) => {
    // (up an arch's edge the side stays on the same plane)
    const at = y => mix(q.low, q.waist[1], Math.min(1, Math.max(0, (y - .3) / (q.waist[0] - .3))))
    const low = Math.min(q.waist[0] - .005, Math.max(.3, bottom + .01)), sill = bottom < .3
    return [
      [x, bottom, inner], [x, bottom, sill ? q.low - .05 : at(bottom)], [x, low, at(low)], [x, ...q.waist], [x, ...q.shoulder],
      [x, ...q.top], [x, q.top[0] + q.crown * .7, inner], [x, q.top[0] + q.crown, 0],
    ]
  }
  // the point of a ring moved back to where the nose or the tail has it (dir 1 the nose, -1 the tail)
  const ended = (q, dir) => {
    const { flat, back, lean } = q.ends, r = ring(q), y0 = q.ends.mid, y1 = q.top[0]
    r[0][2] = r[6][2] = flat
    return r.map(([x, y, z]) => [x - dir * (back * Math.max(0, z - flat) / (q.waist[1] - flat) + lean * Math.max(0, (y - y0) / (y1 - y0))), y, z])
  }
  const between = (a, b, x) => {
    const t = (x - a.x) / (b.x - a.x), m = k => [mix(a[k][0], b[k][0], t), mix(a[k][1], b[k][1], t)]
    return { x, bottom: mix(a.bottom, b.bottom, t), low: mix(a.low, b.low, t), crown: mix(a.crown, b.crown, t), waist: m('waist'), shoulder: m('shoulder'), top: m('top') }
  }
  const rings = [], faces = []
  sections.forEach((q, i) => {
    rings.push(q.ends ? ended(q, i ? 1 : -1) : ring(q))
    const next = sections[i + 1], arch = next && arches.find(a => a.x > q.x && a.x < next.x)
    if (arch) for (let k = 0; k <= 6; k++) {
      const t = k * Math.PI / 6, x = arch.x - arch.r * Math.cos(t)
      rings.push(ring(between(q, next, x), x, arch.y + arch.r * Math.sin(t)))
    }
  })
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < 7; j++) {
    const a = rings[i - 1], b = rings[i], middle = ([x, y]) => [x, y, 0]
    // (closed underneath, but for the arches, so no light comes through it into its shadow)
    if (!j && a[0][1] < .3 && b[0][1] < .3) faces.push({ c: under, points: [middle(a[0]), middle(b[0]), b[0], a[0]] })
    faces.push({ c: j ? paint : under, points: [a[j], b[j], b[j + 1], a[j + 1]] })
  }
  // the nose and the tail: a flat middle and a slanted corner, each folded once
  for (const [q, r, dir] of [[sections[0], rings[0], -1], [sections.at(-1), rings.at(-1), 1]]) {
    const { flat, mid } = q.ends, m0 = [q.x, mid, 0], m1 = [q.x, mid, flat], to = [dir, 0, 0]
    faces.push(facing(paint, [[q.x, q.bottom, 0], r[0], m1, m0], to), facing(paint, [m0, m1, r[6], r[7]], to),
      facing(paint, [m1, r[0], r[1], r[2], r[3]], to), facing(paint, [m1, r[3], r[4], r[5], r[6]], to))
  }
  return faces
}

// The glasshouse: stations from its rear foot to the windscreen's, { x, y, z: the roof's edge, foot: [y, z] under it, over: the
// colour of the roof or glass up to the next one }; edge: the painted strip along it (its width), rise: how much the middle
// lies above the edge, bubble: how much more it does halfway out (the Supra's double-bubble roof)
export function glasshouse({ stations, paint, edge = .07, rise = .04, bubble = 0 }) {
  const row = ({ x, y, z, over }, roof) => [[x, y, z], [x, y + .02, z - edge], [x, y + rise + (roof ? bubble : 0), z * .5], [x, y + rise, 0], over]
  const faces = []
  for (let i = 1; i < stations.length; i++) {
    const p = stations[i - 1], q = stations[i]
    const up = [0, 1, 0], roof = k => k > 0 && k < stations.length - 1 && !!bubble
    const a = row(p, roof(i - 1)), b = row(q, roof(i))
    faces.push(facing(paint, [a[0], b[0], b[1], a[1]], up), facing(p.over, [a[1], b[1], b[2], a[2]], up), facing(p.over, [a[2], b[2], b[3], a[3]], up),
      facing(paint, [[p.x, ...p.foot], [q.x, ...q.foot], b[0], a[0]], [0, 0, 1]))
  }
  return faces
}

// a flat slab between two heights, its right half's outline [x, z] from the middle in front, round the side and back to the middle
export function slab(c, y0, y1, outline) {
  const at = y => outline.map(([x, z]) => [x, y, z]), a = at(y0), b = at(y1)
  return [facing(c, b, [0, 1, 0]), facing(c, a, [0, -1, 0]), ...outline.slice(1).map((_, i) => ({ c, points: [a[i], b[i], b[i + 1], a[i + 1]] }))]
}

// (a face that isn't quite flat is folded from its first corner, which panel() turns round on the left: the same fold there)
export const panels = (faces, s) => faces.map(({ c, points: [first, ...rest] }) => panel(c, s, ...s < 0 ? [...rest, first] : [first, ...rest]))

// cut the polygon (its corners [x, y, z]) to the inside of the triangle tri, both seen along an axis (at: a corner's [u, v])
function clip(points, tri, at) {
  for (let i = 0; i < 3 && points.length; i++) {
    const p = tri[i], q = tri[(i + 1) % 3], side = c => { const [u, v] = at(c); return (q.x - p.x) * (v - p.y) - (q.y - p.y) * (u - p.x) }
    const out = []
    points.forEach((a, k) => {
      const b = points[(k + 1) % points.length], da = side(a), db = side(b)
      if (da >= 0) out.push(a)
      if (da * db < 0) out.push(a.map((v, n) => mix(v, b[n], da / (da - db))))
    })
    points = out
  }
  return points
}

// An outline laid on faces, seen from where it looks (from: 'front' and 'rear', its corners [z, y], or 'side', [x, y]) and
// lifted towards there by lift, so layers over each other never flicker
export function wrap(c, faces, from, lift, outline) {
  const [axis, dir] = { front: [0, 1], rear: [0, -1], side: [2, 1] }[from], at = axis ? p => [p[0], p[1]] : p => [p[2], p[1]]
  const flat = outline.map(p => new Vector2(...p))
  if (ShapeUtils.isClockWise(flat)) flat.reverse()
  const tris = ShapeUtils.triangulateShape(flat, []).map(t => t.map(i => flat[i])), out = []
  for (const { points } of faces) for (let i = 2; i < points.length; i++) {
    const [a, b, d] = [points[0], points[i - 1], points[i]], u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n)
    // (only the faces that look that way: not the bonnet, the roof or the far side of an arch)
    if (len < 1e-9 || n[axis] * dir / len < .45) continue
    for (const tri of tris) {
      const cut = clip([a, b, d], tri, at)
      if (cut.length > 2) out.push({ c, points: cut.map(p => p.map((v, k) => k === axis ? v + dir * lift : v)) })
    }
  }
  return out
}
