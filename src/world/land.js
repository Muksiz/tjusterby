// The shape of the land: distance fields, heights, fields and sites. No three.js here.
import { SEA, ISL, RIVER, RAIL, E18, ROADS, BORGA, REF, AIR } from '../data.js'
import { BOARD, rng, makeNoise, clamp, lerp, smooth, sampleCurve, clipToBoard, inPoly } from './geo.js'

// ---------- sites (map units) ----------
export const DC_SPOTS = [[440, 120, .3], [395, 78, -.2], [482, 58, .5], [105, 375, .1], [160, 560, -.4], [60, 585, .2], [840, 40, -.1], [930, 250, .4], [780, 420, -.3]]
export const SITES = {
  station: [302, 257], depot: [240, 440], rink: [286, 186], party: [262, 214], swim: [668, 172],
  busA: [318, 198], busB: [574, 116], townhall: [612, 84], cathedral: [630, 104], manor: [312, 232],
  crossing: [361, 236],
}
// extra town road: E18 into Borgå (the bus terminus)
export const TOWN_ROAD = [[480, 147], [512, 128], [540, 118], [578, 112]]
export const ROAD_DEFS = [
  { id: 'e18', pts: E18, w: 11, kind: 'e18' },
  ...ROADS.map((pts, i) => ({ id: 'r' + i, pts, w: 5, kind: 'road' })),
  { id: 'town', pts: TOWN_ROAD, w: 5, kind: 'road' },
]
const AR = -AIR.a * Math.PI / 180
export const runwayLocal = (x, z) => {
  const c = Math.cos(AR), s = Math.sin(AR), dx = x - AIR.x, dz = z - AIR.y
  return [dx * c - dz * s, dx * s + dz * c]
}
export const fromRunway = (u, v) => {
  const c = Math.cos(-AR), s = Math.sin(-AR)
  return [AIR.x + u * c - v * s, AIR.y + u * s + v * c]
}

// ---------- distance fields ----------
const G = 4, X0 = BOARD.x0 - 16, Z0 = BOARD.z0 - 16
const GX = Math.ceil((BOARD.x1 - BOARD.x0 + 32) / G) + 1, GZ = Math.ceil((BOARD.z1 - BOARD.z0 + 32) / G) + 1

function field(init) { return new Float32Array(GX * GZ).fill(init) }
function stamp(F, pts, radius, offset = 0) {
  const rc = Math.ceil(radius / G)
  for (const [x, z] of pts) {
    const ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) {
      const dz = Z0 + j * G - z
      for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
        const d = Math.hypot(X0 + i * G - x, dz) - offset, k = j * GX + i
        if (d < F[k]) F[k] = d
      }
    }
  }
}
function sampleField(F, x, z) {
  const fx = clamp((x - X0) / G, 0, GX - 1.001), fz = clamp((z - Z0) / G, 0, GZ - 1.001)
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * GX + i
  return lerp(lerp(F[k], F[k + 1], tx), lerp(F[k + GX], F[k + GX + 1], tx), tz)
}
// densify a polyline so stamps are at most `step` apart
function dense(P, step = 1.5) {
  const out = []
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n])
  }
  out.push(P[P.length - 1])
  return out
}
const ellipsePts = ([cx, cy, rx, ry, r], n = 48) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry
  return [cx + u * Math.cos(r) - v * Math.sin(r), cy + u * Math.sin(r) + v * Math.cos(r)]
})
const inEllipse = (x, y, [cx, cy, rx, ry, r]) => {
  const c = Math.cos(-r), s = Math.sin(-r), u = (x - cx) * c - (y - cy) * s, v = (x - cx) * s + (y - cy) * c
  return u * u / (rx * rx) + v * v / (ry * ry) < 1
}

export function buildLand() {
  const noise = makeNoise(7), noise2 = makeNoise(23)
  const seaPoly = sampleCurve(SEA, 2, true)
  const islands = ISL.map(e => ellipsePts(e))

  // coast: signed distance, positive on land
  const coast = field(70)
  stamp(coast, dense(seaPoly.concat([seaPoly[0]])), 70)
  for (const p of islands) stamp(coast, dense(p.concat([p[0]])), 70)
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const x = X0 + i * G, z = Z0 + j * G
    if (inPoly(x, z, seaPoly) && !ISL.some(e => inEllipse(x, z, e))) coast[j * GX + i] *= -1
  }
  const river = field(60)
  const riverLine = sampleCurve(RIVER, 1.5)
  stamp(river, dense(riverLine), 60)

  const roads = ROAD_DEFS.map(r => ({ ...r, line: clipToBoard(sampleCurve(r.pts, 1.5), -4) }))
  const roadF = field(40)
  for (const r of roads) stamp(roadF, dense(r.line), 30, r.w / 2)
  const railLine = clipToBoard(sampleCurve(RAIL, 1.5), -4)
  const railF = field(40)
  stamp(railF, dense(railLine), 30)

  const sdf = (x, z) => sampleField(coast, x, z)
  const riverD = (x, z) => sampleField(river, x, z)
  const roadD = (x, z) => sampleField(roadF, x, z)
  const railD = (x, z) => sampleField(railF, x, z)

  // ---------- heights ----------
  const hills = (x, z) => {
    const n = clamp(noise.fbm(x * .0042 + 11.3, z * .0042 - 4.1, 4) * .9 + .5, 0, 1)
    return 1.2 + 16 * n ** 1.7
  }
  const raw = (x, z) => {
    const sd = sdf(x, z)
    let h = hills(x, z) * lerp(.22, 1, smooth(8, 95, riverD(x, z)))
    if (sd >= 0) h = .7 + (h - .7) * smooth(0, 80, sd)
    else h = .7 - 3.2 * smooth(0, 12, -sd) - Math.min(9, -sd * .06)
    return h
  }
  // flat pads for things that get built later
  const pads = []
  const addPad = (x, z, r, blend, h = raw(x, z)) => pads.push({ x, z, r, blend, h })
  for (const [x, z] of DC_SPOTS) addPad(x, z, 22, 24)
  for (const k of ['station', 'depot', 'rink', 'party']) addPad(...SITES[k], 16, 18)
  let airH = 0, airN = 0
  for (let u = -AIR.len / 2; u <= AIR.len / 2; u += 10) for (let v = -80; v <= 25; v += 10) { const [x, z] = fromRunway(u, v); airH += raw(x, z); airN++ }
  airH /= airN
  const airW = (x, z) => {
    const [u, v] = runwayLocal(x, z)
    const du = Math.max(0, Math.abs(u) - AIR.len / 2 - 14), dv = Math.max(0, v - 26, -86 - v)
    return 1 - smooth(0, 40, Math.hypot(du, dv))
  }
  const padW = (x, z) => {
    let w = airW(x, z)
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.blend) w = Math.max(w, 1 - smooth(p.r, p.r + p.blend, d)) }
    return w
  }
  const base = (x, z) => {
    let h = raw(x, z)
    const aw = airW(x, z)
    if (aw > 0) h = lerp(h, airH, aw)
    for (const p of pads) {
      const d = Math.hypot(x - p.x, z - p.z)
      if (d < p.r + p.blend) h = lerp(h, p.h, 1 - smooth(p.r, p.r + p.blend, d))
    }
    return h
  }
  // the E18 and the Tjusterby road climb over the railway near Tjusterby
  const [cx, cz] = SITES.crossing
  const lift = (x, z) => 6.2 * (1 - smooth(18, 58, Math.hypot(x - cx, z - cz)))
  const roadY = (x, z) => Math.max(base(x, z), .55) + lift(x, z) + .14
  const railY = (x, z) => Math.max(base(x, z), .9) + .55

  const height = (x, z) => {
    const sd = sdf(x, z), b = base(x, z), re = roadD(x, z), rl = railD(x, z)
    let h = b
    const m = smooth(1, 10, Math.min(re, rl - 6.5)) * (sd > 0 ? smooth(0, 25, sd) : .5) * (1 - padW(x, z))
    h += noise2.fbm(x * .03, z * .03, 3) * 2.6 * m
    const L = lift(x, z)
    if (L > .05) h = Math.max(h, b + L * smooth(9, -.5, re) * smooth(6.5, 9.5, rl) - .25)
    const rd = riverD(x, z)
    if (rd < 11) h = lerp(Math.min(h, -1.9), h, smooth(3.5, 11, rd))
    return h
  }
  const isWater = (x, z) => sdf(x, z) < 0 || riverD(x, z) < 6
  const builtUp = (x, z) => inPoly(x, z, BORGA) || inPoly(x, z, REF) || (x > 278 && x < 372 && z > 178 && z < 236)
  const nearSite = (x, z, pad = 0) => {
    if (airW(x, z) > .02) return true
    for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < p.r + 6 + pad) return true
    return false
  }

  // ---------- fields (patchwork) ----------
  const r = rng(11)
  const zones = [[20, 300, 15, 150], [10, 270, 270, 360], [400, 520, 10, 110], [670, 980, 150, 320], [690, 990, 330, 540], [60, 230, 470, 680], [220, 420, 270, 440], [0, 1000, -55, 0], [10, 290, 690, 735], [230, 300, 195, 240], [760, 990, -50, 120]]
  const fields = []
  const fieldOk = (x, z) => !isWater(x, z) && sdf(x, z) > 5 && riverD(x, z) > 9 && !builtUp(x, z) && roadD(x, z) > 2 && railD(x, z) > 9 && !nearSite(x, z) &&
    x > BOARD.x0 + 4 && x < BOARD.x1 - 4 && z > BOARD.z0 + 4 && z < BOARD.z1 - 4
  for (const [x0, x1, z0, z1] of zones) for (let i = 0; i < 22; i++) {
    const x = r.range(x0, x1), z = r.range(z0, z1), w = r.range(26, 66), d = r.range(18, 42), a = r.range(-.5, .5)
    const c = Math.cos(a), s = Math.sin(a)
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
    if (!corners.every(([px, pz]) => fieldOk(px, pz))) continue
    fields.push({ x, z, w, d, a, crop: r.pick(['hay', 'hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']), rows: r() < .7 })
  }
  const inField = (x, z, pad = 0) => fields.some(f => {
    const c = Math.cos(-f.a), s = Math.sin(-f.a), u = (x - f.x) * c - (z - f.z) * s, v = (x - f.x) * s + (z - f.z) * c
    return Math.abs(u) < f.w / 2 + pad && Math.abs(v) < f.d / 2 + pad
  })

  return {
    sdf, riverD, roadD, railD, base, height, roadY, railY, lift, isWater, builtUp, nearSite, padW, airH,
    fields, inField, roads, railLine, riverLine, seaPoly, noise,
  }
}
