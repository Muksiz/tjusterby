// Houses as they stand along the Nyland coast: post-war frontmannahus with steep sheet-metal roofs, a verandah
// house, a grey log sauna. Pale oil paint, thin white trim, concrete plinths.
import {
  T,
  PI,
  range,
  node,
  slab,
  drum,
  rod,
  form,
  finish,
  surfaceMat,
  instances,
  lit,
  oak,
  iron,
  steel,
  black,
  rng,
  sin,
  cos,
} from './workshop.js'

const trim = finish(0xe3dfd3, 0.75),
  plinth = surfaceMat(0x8e8c86, 'stucco', 2, 0.95, 0.01),
  dark = finish(0x28323a, 0.12, 0.35),
  warm = lit(0xffc27e, 0.95),
  brick = surfaceMat(0x7b4a3a, 'stucco', 4, 0.95, 0.01)
const paints = [0xcdb877, 0xb9bfb0, 0xd6d0bf, 0x8fa08b, 0xa5b1b5, 0xc59f63].map((c) => surfaceMat(c, 'stucco', 1, 0.85, 0.002))
const sheets = [0x4a3230, 0x3b4042, 0x2d2f30, 0x55302a].map((c) => finish(c, 0.48, 0.45))
const board = new T.BoxGeometry(1, 1, 1)

// One wide pane and a narrow vent beside it.
function pane(p, x, y, z, on = false, w = 1.35, h = 1.25) {
  const q = node(p, x, y, z)
  slab(q, trim, 0, 0, 0, w + 0.2, h + 0.2, 0.06)
  slab(q, on ? warm : dark, 0, 0, 0.025, w, h, 0.03).name = 'window'
  slab(q, trim, w * 0.2, 0, 0.045, 0.06, h, 0.03)
  slab(q, trim, 0, -h / 2 - 0.12, 0.06, w + 0.26, 0.04, 0.16)
  return q
}
function roof(p, w, d, eave, rise, sheet, over = 0.45) {
  const half = w / 2 + over,
    slope = Math.atan2(rise, w / 2),
    len = half / cos(slope)
  for (const s of [-1, 1]) {
    const r = node(p, (s * half) / 2, eave + rise - (half / 2) * Math.tan(slope) + 0.07, 0)
    r.rotation.z = -s * slope
    slab(r, sheet, 0, 0, 0, len, 0.05, d + 2 * over)
    slab(r, trim, 0, -0.09, d / 2 + over, len, 0.17, 0.035)
    slab(r, trim, 0, -0.09, -d / 2 - over, len, 0.17, 0.035)
    const seams = Math.round((d + 2 * over) / 0.55)
    instances(r, board, sheet, seams + 1, (o, i) => {
      o.position.set(0, 0.04, -d / 2 - over + (i * (d + 2 * over)) / seams)
      o.scale.set(len, 0.035, 0.022)
    })
    // gutter and ladder
    drum(p, sheet, s * (half + 0.03), eave - over * Math.tan(slope) + 0.02, 0, 0.055, d + 2 * over, 'z')
    if (s > 0) {
      for (const z of [-0.2, 0.2]) slab(r, iron, 0, 0.12, z + d * 0.2, len * 0.92, 0.03, 0.03)
      for (let i = 0; i < 12; i++) slab(r, iron, (i / 11 - 0.5) * len * 0.9, 0.12, d * 0.2, 0.025, 0.02, 0.4)
    }
  }
  slab(p, sheet, 0, eave + rise + 0.1, 0, 0.3, 0.05, d + 2 * over)
}
function gables(p, w, d, eave, rise, paint) {
  const s = new T.Shape()
  s.moveTo(-w / 2, eave)
  s.lineTo(0, eave + rise)
  s.lineTo(w / 2, eave)
  s.lineTo(-w / 2, eave)
  form(p, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), paint, 0, 0, -d / 2)
}
function cladding(p, w, d, low, eave, rise, paint) {
  // vertical battens, cut off by the roof line on the gables
  const n = Math.round(w / 0.16)
  instances(p, board, paint, 2 * n, (o, i) => {
    const x = ((i % n) + 0.5) * (w / n) - w / 2,
      top = eave + rise * (1 - Math.abs(x) / (w / 2))
    o.position.set(x, (top + low) / 2, (i < n ? 1 : -1) * (d / 2 + 0.012))
    o.scale.set(0.035, top - low, 0.026)
  })
  const m = Math.round(d / 0.16)
  instances(p, board, paint, 2 * m, (o, i) => {
    o.position.set((i < m ? 1 : -1) * (w / 2 + 0.012), (eave + low) / 2, ((i % m) + 0.5) * (d / m) - d / 2)
    o.scale.set(0.026, eave - low, 0.035)
  })
  for (const a of [-1, 1]) for (const b of [-1, 1]) slab(p, trim, (a * w) / 2, (eave + low) / 2, (b * d) / 2, 0.15, eave - low, 0.15)
}
export function chimney(p, x, y, z, h = 1.5) {
  slab(p, brick, x, y + h / 2, z, 0.75, h, 0.6)
  slab(p, brick, x, y + h - 0.08, z, 0.87, 0.16, 0.72)
  for (const s of [-1, 1]) slab(p, iron, x + s * 0.3, y + h + 0.1, z, 0.03, 0.22, 0.03)
  slab(p, iron, x, y + h + 0.22, z, 0.85, 0.03, 0.72)
}

// The frontmannahus: nearly square, one and a half storeys, entrance porch on the long side.
export function house(p, x, z, i = 0, on = false) {
  const h = node(p, x, 0, z)
  const w = 7.2,
    d = 8,
    low = 0.7,
    eave = 3.5,
    rise = 4.1
  const paint = paints[i % paints.length],
    sheet = sheets[(i * 3 + 1) % sheets.length]
  slab(h, plinth, 0, 0.2, 0, w - 0.06, 1, d - 0.06)
  slab(h, paint, 0, (low + eave) / 2, 0, w, eave - low, d)
  gables(h, w, d, eave, rise, paint)
  cladding(h, w, d, low, eave, rise, paint)
  roof(h, w, d, eave, rise, sheet)
  chimney(h, 0.2, eave + rise - 0.6, -0.5)
  for (const f of [-1, 1]) {
    const end = node(h)
    end.rotation.y = f > 0 ? 0 : PI
    for (const s of [-1, 1]) pane(end, s * 1.75, 2.15, d / 2 + 0.03, on && s === 1 && f === 1)
    pane(end, 0, 5, d / 2 + 0.03, on && f === 1, 1.2, 1.15)
    pane(end, -1.7, 0.42, d / 2, false, 0.6, 0.26)
    slab(end, trim, 0, eave - 0.02, d / 2 + 0.03, w, 0.1, 0.04)
  }
  for (const s of [-1, 1]) {
    const side = node(h, s * (w / 2 + 0.03), 0, 0)
    side.rotation.y = (s * PI) / 2
    pane(side, s > 0 ? -2.3 : 1.9, 2.15, 0, on && s > 0)
    pane(side, s > 0 ? 2.6 : -1.6, 2.15, 0)
  }
  // the porch: half glazed, with its own small roof and two concrete steps
  const porch = node(h, w / 2 + 0.95, 0, 0.35)
  slab(porch, plinth, 0, 0.3, 0, 1.9, 0.8, 2.2)
  slab(porch, paint, 0, 1.15, 0, 1.9, 0.95, 2.2)
  slab(porch, dark, 0, 2.05, 0, 1.86, 0.95, 2.16)
  for (const a of [-1, 1])
    for (const b of [-1, 0, 1]) {
      slab(porch, trim, a * 0.93, 2.05, b * 1.08, 0.1, 0.95, 0.1)
      slab(porch, trim, b * 0.93, 2.05, a * 1.08, 0.1, 0.95, 0.1)
    }
  slab(porch, paint, 0, 2.62, 0, 1.94, 0.22, 2.24)
  const lid = slab(porch, sheet, 0.02, 2.9, 0, 2.3, 0.06, 2.6)
  lid.rotation.z = -0.16
  slab(porch, oak, 0.97, 1.62, 0, 0.04, 1.96, 0.86)
  for (let k = 0; k < 2; k++) slab(porch, plinth, 1.15 + 0.3 * k, 0.34 - 0.2 * k, 0, 0.34, 0.2, 1.3)
  return h
}

// Squared grey logs, a low roof and a stovepipe.
export function logSauna(p, x, z) {
  const h = node(p, x, 0, z)
  const log = surfaceMat(0x83796b, 'oak', 1, 0.95, 0.01)
  for (let j = 0; j < 11; j++) {
    const y = 0.35 + j * 0.2
    for (const s of [-1, 1]) {
      slab(h, log, 0, y, s * 1.9, 5.5, 0.185, 0.17, 0.03)
      slab(h, log, s * 2.5, y + 0.1, 0, 0.17, 0.185, 4.3, 0.03)
    }
  }
  slab(h, log, 0, 1.3, 0, 4.9, 2.2, 3.7)
  for (const [a, b] of [
    [-2.4, -1.8],
    [2.4, -1.8],
    [-2.4, 1.8],
    [2.4, 1.8],
  ])
    slab(h, plinth, a, 0.1, b, 0.5, 0.4, 0.5)
  gables(h, 5, 3.9, 2.5, 1.3, log)
  roof(h, 5, 3.9, 2.5, 1.3, sheets[2], 0.55)
  drum(h, iron, 0.9, 4, -0.6, 0.11, 1.1)
  pane(h, 1.2, 1.5, 2, true, 0.8, 0.6)
  slab(h, oak, -1, 1.3, 2, 0.85, 1.9, 0.06)
  return h
}

// A jetty on posts, going out along +z.
export function jetty(p, x, z, n = 22) {
  const q = node(p, x, 0, z)
  const grey = surfaceMat(0x8f877a, 'oak', 1, 0.95, 0.006)
  instances(q, board, grey, n, (o, i) => {
    o.position.set(0.02 * sin(i * 7), 0.42, i * 0.2)
    o.scale.set(1.7, 0.05, 0.175)
  })
  for (let i = 0; i <= n; i += 7) for (const s of [-1, 1]) drum(q, grey, s * 0.7, 0.05, i * 0.2, 0.07, 1)
  return q
}

// Rounded granite, scraped flat by the ice.
export function granite(p, x, z, w = 4, h = 1, seed = 1) {
  const g = new T.SphereGeometry(1, 48, 24),
    a = g.attributes.position,
    rand = rng(seed * 17)
  const k = range(5, () => rand() * 6)
  for (let i = 0; i < a.count; i++) {
    const [X, Y, Z] = [a.getX(i), a.getY(i), a.getZ(i)]
    const f = 1 + 0.14 * sin(X * 3 + k[0]) * cos(Z * 2.6 + k[1]) + 0.07 * sin(Y * 6 + X * 5 + k[2]) + 0.03 * sin(Z * 13 + k[3])
    a.setXYZ(i, X * f, Math.min(Y * f, 0.72 + 0.05 * sin(X * 4 + k[4])), Z * f)
  }
  g.computeVertexNormals()
  const rock = form(p, g, surfaceMat(0x9a8f88, 'stucco', 3, 0.95, 0.03), x, 0, z)
  rock.scale.set(w, h, w * 0.7)
  rock.rotation.y = seed
  return rock
}

export function postboxes(p, x, z, n = 5) {
  const q = node(p, x, 0, z)
  for (const s of [-1, 1]) slab(q, oak, s * n * 0.17, 0.5, 0, 0.08, 1, 0.08)
  slab(q, oak, 0, 1, 0, n * 0.4, 0.05, 0.36)
  for (let i = 0; i < n; i++) {
    const b = slab(q, finish([0x2f4a3a, 0x7a1f1a, 0x3a4248, 0x7d7a70, 0x24364c][i % 5], 0.5, 0.3), (i - (n - 1) / 2) * 0.38, 1.17, 0, 0.3, 0.3, 0.4, 0.03)
    b.rotation.y = 0.05 * sin(i * 5)
    slab(q, steel, (i - (n - 1) / 2) * 0.38, 1.22, 0.205, 0.16, 0.02, 0.01)
  }
  slab(q, black, 0, 0.98, 0.18, n * 0.4, 0.02, 0.01)
  return q
}
export const twig = (p, a, b) => rod(p, oak, 0.03, a, b)
