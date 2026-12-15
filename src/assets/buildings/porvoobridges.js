// Detailed custom 3D bridges over Borgå å (Porvoonjoki) in central Borgå, faithful to the real bridges:
// - mannerheimBridge: Mannerheiminkadun silta (1957, renovated 2012) — 3-span mid-century concrete beam/slab bridge
//   with haunched under-deck girders, cantilevered sidewalks, rounded-nose river piers with granite waterline plinths,
//   stepped concrete abutments, dark-steel vertical-picket bridge railings, and curved-arm bridge streetlamps.
// - alexanderBridge: Aleksanterinkadun silta (2004, arch. Mikko Pulkkinen — Concrete Structure of the Year 2004
//   honorary mention) — striking white 3-span curved prestressed concrete slab bridge with slender haunched soffit,
//   boat-hull-shaped white stream piers (virtapilarit), curved waterfront abutments, sleek modern steel railings,
//   and slim bridge streetlamps.
// Pure Three.js asset module: no world/game dependencies.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh, MAT, NIGHT_MATS } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'

// Mannerheiminkadun silta (1957 concrete & dark steel)
const CONC_LIGHT = 0xcac6bd
const CONC = 0xb4b0a7
const CONC_DARK = 0x98948b
const PLINTH = 0x5c5953
const RAIL_STEEL = 0x2f353b
const POLE_STEEL = 0x3b434b

// Aleksanterinkadun silta (2004 titanium-dioxide white concrete & brushed steel)
const WHITE_CONC = 0xf2efe9
const WHITE_SHADE = 0xe3dfd6
const WHITE_UNDER = 0xcfcac0
const ALEX_RAIL = 0x454e57
const ALEX_POLE = 0x7b838c

let _lampMat = null
export function porvooBridgeLampMat() {
  if (!_lampMat) {
    _lampMat = standardMat({
      color: 0xe6e0d0,
      roughness: .25,
      metalness: .1,
      emissive: 0xffcc76,
      emissiveIntensity: 0,
    })
    NIGHT_MATS.push([_lampMat, 0, 1.45])
  }
  return _lampMat
}

// Default straight deck centerline at the origin (for asset tests / previews)
export function defaultBridgeSamples(span = 42, y = 3.5, step = 1.5) {
  const n = Math.max(4, Math.round(span / step))
  const out = []
  for (let i = 0; i <= n; i++) {
    const f = i / n, s = f * span
    out.push({ x: -span / 2 + s, y, z: 0, tx: 1, tz: 0, rx: 0, rz: 1, s })
  }
  return out
}

// Sample a point along `samples` at arc-length `s` (linearly interpolated)
function sampleAt(samples, s) {
  const last = samples[samples.length - 1]
  if (s <= samples[0].s) return samples[0]
  if (s >= last.s) return last
  let lo = 0, hi = samples.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (samples[mid].s <= s) lo = mid; else hi = mid
  }
  const a = samples[lo], b = samples[hi]
  const d = b.s - a.s, f = d > 1e-6 ? (s - a.s) / d : 0
  const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f
  const tl = Math.hypot(tx, tz) || 1
  const utx = tx / tl, utz = tz / tl
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    tx: utx, tz: utz,
    rx: -utz, rz: utx,
    s,
  }
}

// Place a box spanning from 3D point A to 3D point B, centered vertically on the segment A->B
// (note: kit.js box() has base at y=0, so we shift by -h/2 before rotating!)
function beamBetween(list, ax, ay, az, bx, by, bz, w, h, color) {
  const dx = bx - ax, dy = by - ay, dz = bz - az
  const len = Math.hypot(dx, dy, dz)
  if (len < 1e-4) return
  const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2
  const horiz = Math.hypot(dx, dz) || 1e-6
  const ry = Math.atan2(-dz, dx)
  const rz = Math.atan2(dy, horiz)
  const g = box(len + .05, h, w)
  g.translate(0, -h / 2, 0)
  g.rotateZ(rz)
  g.rotateY(ry)
  g.translate(mx, my, mz)
  list.push(part(g, color))
}

// Place an oriented box in bridge-local frame at sample p, with its BASE at absolute world Y `baseY`
// local X = tangent (tx, tz), local Z = right (rx, rz)
function boxAt(list, p, lx, baseY, lz, sx, sy, sz, color, { ry = 0 } = {}) {
  const g = box(sx, sy, sz)
  const yaw = Math.atan2(-p.tz, p.tx) + ry
  g.rotateY(yaw)
  g.translate(p.x + p.tx * lx + p.rx * lz, baseY, p.z + p.tz * lx + p.rz * lz)
  list.push(part(g, color))
}

// Place a vertical cylinder at (x, z) with its BASE at `baseY`
function cylAt(list, x, baseY, z, rTop, rBot, h, seg, color) {
  list.push(part(cyl(rTop, rBot, h, seg), color, { x, y: baseY, z }))
}

function addBridgeLamp(solid, glass, p, side, offset, poleColor, hoodColor, height = 4.6) {
  const x = p.x + p.rx * side * offset
  const z = p.z + p.rz * side * offset
  const baseY = p.y + .18
  // Base flange & tapered pole
  cylAt(solid, x, baseY, z, .14, .2, .28, 8, poleColor)
  cylAt(solid, x, baseY + .25, z, .07, .12, height, 8, poleColor)
  // Gently curved/angled cantilevered arm reaching inward over the road
  const topY = baseY + .25 + height
  const midX = x - p.rx * side * .5, midZ = z - p.rz * side * .5
  const tipX = x - p.rx * side * 1.15, tipZ = z - p.rz * side * 1.15
  beamBetween(solid, x, topY - .15, z, midX, topY + .22, midZ, .09, .09, poleColor)
  beamBetween(solid, midX, topY + .22, midZ, tipX, topY + .3, tipZ, .08, .08, poleColor)
  // Luminaire hood & glowing underside lens
  const yaw = Math.atan2(-p.tz, p.tx)
  const hood = box(.38, .12, .72)
  hood.rotateY(yaw)
  hood.translate(tipX, topY + .24, tipZ)
  solid.push(part(hood, hoodColor))
  const lens = box(.3, .08, .58)
  lens.rotateY(yaw)
  lens.translate(tipX, topY + .18, tipZ)
  glass.push(part(lens, 0xfff0cc))
  ;(glass.lamps ??= []).push([tipX, topY + .18, tipZ, p.rx * side, p.rz * side])
}

function finishBridge(name, solid, glass) {
  const g = new THREE.Group()
  g.name = name
  if (solid.length) {
    const m = mesh(merge(solid), MAT.v, true)
    m.name = `${name}Solid`
    g.add(m)
  }
  if (glass.length) {
    const m = mesh(merge(glass), porvooBridgeLampMat(), false)
    m.name = `${name}Lamps`
    // (where they hang, for their streaks on the river: world/waterlights.js)
    m.userData.lamps = glass.lamps
    g.add(m)
  }
  return g
}

// Smooth 3-span haunch depth curve: deeper over the two river piers (at 1/3 and 2/3), slender at mid-spans
function haunchDepth(f, minD, maxD) {
  const d1 = Math.abs(f - 1 / 3), d2 = Math.abs(f - 2 / 3)
  const near = Math.min(d1, d2, f, 1 - f)
  const t = Math.max(0, 1 - near / .16)
  return minD + (maxD - minD) * t * t * (3 - 2 * t)
}

// 1. Mannerheiminkadun silta (1957 concrete beam/slab bridge, renovated 2012) — NO overhead bars
export function mannerheimBridge(samples = defaultBridgeSamples(36, 3.5), halfW = 3.5) {
  const solid = [], glass = []
  const s0 = samples[0].s, s1 = samples[samples.length - 1].s, span = s1 - s0
  const walkW = 1.15, deckHalf = halfW + walkW
  const bedY = -5.5

  // Haunched concrete beam/slab deck, cantilevered sidewalks, edge fascia, low concrete curb & steel railings
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i]
    const fa = (a.s - s0) / span, fb = (b.s - s0) / span
    const da = haunchDepth(fa, .65, 1.35), db = haunchDepth(fb, .65, 1.35)
    const dMid = (da + db) / 2

    // Main under-deck concrete box/slab (top at y - 0.12 so road asphalt is never occluded)
    beamBetween(solid, a.x, a.y - .12 - da / 2, a.z, b.x, b.y - .12 - db / 2, b.z, halfW * 2 - .2, dMid, CONC_DARK)
    // Two longitudinal haunched concrete edge girders under the carriageways
    for (const sg of [-1, 1]) {
      const oG = sg * (halfW - .55)
      beamBetween(
        solid,
        a.x + a.rx * oG, a.y - .25 - da * .55, a.z + a.rz * oG,
        b.x + b.rx * oG, b.y - .25 - db * .55, b.z + b.rz * oG,
        .75, dMid * .95, CONC,
      )
      // Overhanging cantilevered concrete sidewalk slab
      const oWalk = sg * (halfW + walkW * .5)
      beamBetween(
        solid,
        a.x + a.rx * oWalk, a.y - .02, a.z + a.rz * oWalk,
        b.x + b.rx * oWalk, b.y - .02, b.z + b.rz * oWalk,
        walkW + .15, .36, CONC_LIGHT,
      )
      // Crisp chamfered concrete outer fascia beam & low safety curb
      const oEdge = sg * (deckHalf + .05)
      beamBetween(
        solid,
        a.x + a.rx * oEdge, a.y - .04, a.z + a.rz * oEdge,
        b.x + b.rx * oEdge, b.y - .04, b.z + b.rz * oEdge,
        .28, .44, CONC_LIGHT,
      )
      const oRail = sg * (deckHalf - .06)
      beamBetween(
        solid,
        a.x + a.rx * oRail, a.y + .22, a.z + a.rz * oRail,
        b.x + b.rx * oRail, b.y + .22, b.z + b.rz * oRail,
        .22, .16, CONC,
      )
      // Dark-steel top handrail & bottom rail
      beamBetween(
        solid,
        a.x + a.rx * oRail, a.y + 1.12, a.z + a.rz * oRail,
        b.x + b.rx * oRail, b.y + 1.12, b.z + b.rz * oRail,
        .09, .08, RAIL_STEEL,
      )
      beamBetween(
        solid,
        a.x + a.rx * oRail, a.y + .38, a.z + a.rz * oRail,
        b.x + b.rx * oRail, b.y + .38, b.z + b.rz * oRail,
        .06, .06, RAIL_STEEL,
      )
    }
  }

  // Vertical steel railing pickets every 0.9 units & heavier stanchion posts every 3.6 units
  const picketN = Math.max(10, Math.round(span / .9))
  for (let k = 0; k <= picketN; k++) {
    const p = sampleAt(samples, s0 + (k / picketN) * span)
    const isPost = k % 4 === 0 || k === picketN
    for (const sg of [-1, 1]) {
      const o = sg * (deckHalf - .06)
      boxAt(solid, p, 0, p.y + (isPost ? .26 : .38), o, isPost ? .1 : .045, isPost ? .88 : .74, isPost ? .1 : .045, RAIL_STEEL)
    }
  }

  // Stepped concrete bank abutments with wing walls
  for (const [idx, s] of [[0, s0], [1, s1]]) {
    const p = sampleAt(samples, s)
    const dir = idx === 0 ? -1 : 1
    const abH = p.y - .35 - bedY
    boxAt(solid, p, dir * 1.4, bedY, 0, 3.0, abH, deckHalf * 2 + .4, CONC_DARK)
    boxAt(solid, p, dir * 1.4, p.y - .55, 0, 3.3, .32, deckHalf * 2 + .8, CONC_LIGHT)
    for (const sg of [-1, 1]) {
      boxAt(solid, p, dir * 2.2, bedY, sg * (deckHalf + .5), 2.4, abH + .7, .75, CONC)
    }
  }

  // Two robust mid-century rounded-nose concrete river piers with granite waterline plinths
  for (const frac of [1 / 3, 2 / 3]) {
    const p = sampleAt(samples, s0 + span * frac)
    const topY = p.y - 1.25
    const pierH = topY - bedY
    // Main concrete pier shaft
    boxAt(solid, p, 0, bedY, 0, 1.85, pierH, deckHalf * 2 - 1.0, CONC)
    // Concrete pier cap beam supporting the girders
    boxAt(solid, p, 0, topY - .45, 0, 2.25, .5, deckHalf * 2 + .2, CONC_LIGHT)
    // Rounded cylindrical upstream/downstream pier noses & dark granite waterline plinth collars
    for (const sg of [-1, 1]) {
      const noseZ = sg * (deckHalf - .5)
      const nx = p.x + p.rx * noseZ, nz = p.z + p.rz * noseZ
      cylAt(solid, nx, bedY, nz, .92, .92, pierH, 12, CONC)
      cylAt(solid, nx, bedY, nz, 1.12, 1.18, Math.max(2, .5 - bedY), 12, PLINTH)
    }
    // Granite waterline plinth across pier body
    boxAt(solid, p, 0, bedY, 0, 2.24, Math.max(2, .5 - bedY), deckHalf * 2 - 1.0, PLINTH)
  }

  // 8 sleek curved-arm bridge streetlamps (4 per side)
  for (const frac of [.12, .37, .63, .88]) {
    const p = sampleAt(samples, s0 + span * frac)
    for (const sg of [-1, 1]) addBridgeLamp(solid, glass, p, sg, deckHalf - .15, POLE_STEEL, CONC_LIGHT, 4.4)
  }

  return finishBridge('mannerheimBridge', solid, glass)
}

// 2. Aleksanterinkadun silta (2004 white curved 3-span prestressed concrete slab bridge with boat-hull piers) — NO overhead bars
export function alexanderBridge(samples = defaultBridgeSamples(44, 3.0), halfW = 3.5) {
  const solid = [], glass = []
  const s0 = samples[0].s, s1 = samples[samples.length - 1].s, span = s1 - s0
  const walkW = 1.3, deckHalf = halfW + walkW
  const bedY = -5.5

  // Slender curved white prestressed concrete slab, sculpted angled white edge fascia & sleek modern railings
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i]
    const fa = (a.s - s0) / span, fb = (b.s - s0) / span
    // Gracefully haunched slender soffit: 0.52u thin at mid-span, curving smoothly to 1.35u over the boat-hull piers
    const da = haunchDepth(fa, .52, 1.35), db = haunchDepth(fb, .52, 1.35)
    const dMid = (da + db) / 2

    // Main curved white prestressed concrete slab soffit
    beamBetween(solid, a.x, a.y - .12 - da / 2, a.z, b.x, b.y - .12 - db / 2, b.z, halfW * 2 + .6, dMid, WHITE_UNDER)
    // Tapered outer wing soffit giving the slab its signature light, curved cross-section
    for (const sg of [-1, 1]) {
      const oWing = sg * (halfW + walkW * .48)
      beamBetween(
        solid,
        a.x + a.rx * oWing, a.y - .12 - da * .28, a.z + a.rz * oWing,
        b.x + b.rx * oWing, b.y - .12 - db * .28, b.z + b.rz * oWing,
        walkW + .15, Math.max(.34, dMid * .42), WHITE_SHADE,
      )
      // Crisp titanium-white concrete edge fascia & sidewalk surface
      const oWalk = sg * (halfW + walkW * .52)
      beamBetween(
        solid,
        a.x + a.rx * oWalk, a.y + .06, a.z + a.rz * oWalk,
        b.x + b.rx * oWalk, b.y + .06, b.z + b.rz * oWalk,
        walkW, .2, WHITE_CONC,
      )
      const oEdge = sg * (deckHalf + .08)
      beamBetween(
        solid,
        a.x + a.rx * oEdge, a.y - .02, a.z + a.rz * oEdge,
        b.x + b.rx * oEdge, b.y - .02, b.z + b.rz * oEdge,
        .24, .44, WHITE_CONC,
      )
      // Sleek modern multi-rail steel pedestrian railing
      const oRail = sg * (deckHalf - .06)
      for (const [ry, rh, rw] of [[1.12, .08, .09], [.84, .04, .05], [.58, .04, .05], [.34, .04, .05]]) {
        beamBetween(
          solid,
          a.x + a.rx * oRail, a.y + ry, a.z + a.rz * oRail,
          b.x + b.rx * oRail, b.y + ry, b.z + b.rz * oRail,
          rw, rh, ALEX_RAIL,
        )
      }
    }
  }

  // Clean vertical railing stanchions every 2.2 units
  const postN = Math.max(8, Math.round(span / 2.2))
  for (let k = 0; k <= postN; k++) {
    const p = sampleAt(samples, s0 + (k / postN) * span)
    for (const sg of [-1, 1]) {
      boxAt(solid, p, 0, p.y + .16, sg * (deckHalf - .06), .08, .98, .08, ALEX_RAIL)
    }
  }

  // Curved white concrete waterfront abutments with stepped architectural wing walls
  for (const [idx, s] of [[0, s0], [1, s1]]) {
    const p = sampleAt(samples, s)
    const dir = idx === 0 ? -1 : 1
    const abH = p.y - .3 - bedY
    boxAt(solid, p, dir * 1.4, bedY, 0, 3.0, abH, deckHalf * 2 + .6, WHITE_SHADE)
    boxAt(solid, p, dir * 1.4, p.y - .45, 0, 3.3, .34, deckHalf * 2 + 1.0, WHITE_CONC)
    for (const sg of [-1, 1]) {
      // Stepped white waterfront wing walls (echoing the curved harbor terraces)
      boxAt(solid, p, dir * 2.2, bedY, sg * (deckHalf + .55), 2.4, abH + .75, .75, WHITE_CONC)
      boxAt(solid, p, dir * 3.1, bedY, sg * (deckHalf + 1.15), 1.8, Math.max(2, abH - .6), .65, WHITE_SHADE)
    }
  }

  // Two iconic boat-hull-shaped white concrete stream piers (virtapilarit)
  // Built as 4 stepped curved tiers flaring upward like a graceful boat hull from a slender waterline keel
  for (const frac of [1 / 3, 2 / 3]) {
    const p = sampleAt(samples, s0 + span * frac)
    const topY = p.y - 1.15
    const tiers = [
      // [yBot, yTop, thickX, spanZ, prowSize, color]
      [bedY, .35, 1.35, deckHalf * 1.35, 1.05, WHITE_UNDER],
      [.35, Math.min(topY, 1.25), 1.6, deckHalf * 1.55, 1.2, WHITE_SHADE],
      [Math.min(topY, 1.25), Math.min(topY, 2.15), 1.9, deckHalf * 1.75, 1.35, WHITE_CONC],
      [Math.min(topY, 2.15), topY, 2.2, deckHalf * 1.92, 1.5, WHITE_CONC],
    ]
    for (const [y0, y1, tx, sz, prow, col] of tiers) {
      const h = y1 - y0
      if (h <= .05) continue
      boxAt(solid, p, 0, y0, 0, tx, h, sz, col)
      // Tapered pointed boat-hull bow & stern at upstream/downstream ends
      for (const sg of [-1, 1]) {
        boxAt(solid, p, 0, y0, sg * (sz / 2), prow, h, prow, col, { ry: Math.PI / 4 })
      }
    }
  }

  // 8 slim modern bridge streetlamps (4 per side)
  for (const frac of [.1, .36, .64, .9]) {
    const p = sampleAt(samples, s0 + span * frac)
    for (const sg of [-1, 1]) addBridgeLamp(solid, glass, p, sg, deckHalf - .12, ALEX_POLE, WHITE_CONC, 4.8)
  }

  return finishBridge('alexanderBridge', solid, glass)
}

// Resample a road polyline `pts` ([[x, z, y], ...]) every `step` units, find the water crossing via `isWater(x, z)`,
// and return the span samples padded by `pad` units onto each dry bank (arc-length `s` starting at 0).
export function bridgeSpanSamples(pts, isWater, { pad = 2.5, step = 1.5 } = {}) {
  if (!pts || pts.length < 2) return null
  const res = []
  let acc = 0
  res.push({ x: pts[0][0], y: pts[0][2] ?? 0, z: pts[0][1], s: 0 })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (d < 1e-4) continue
    const n = Math.max(1, Math.ceil(d / step))
    for (let k = 1; k <= n; k++) {
      const f = k / n
      acc += d / n
      res.push({
        x: a[0] + (b[0] - a[0]) * f,
        y: (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * f,
        z: a[1] + (b[1] - a[1]) * f,
        s: acc,
      })
    }
  }
  if (res.length < 2) return null
  for (let i = 0; i < res.length; i++) {
    const p0 = res[Math.max(0, i - 1)], p1 = res[Math.min(res.length - 1, i + 1)]
    const dx = p1.x - p0.x, dz = p1.z - p0.z, dl = Math.hypot(dx, dz) || 1
    res[i].tx = dx / dl; res[i].tz = dz / dl
    res[i].rx = -res[i].tz; res[i].rz = res[i].tx
  }
  let w0 = -1, w1 = -1
  for (let i = 0; i < res.length; i++) {
    if (isWater(res[i].x, res[i].z)) {
      if (w0 < 0) w0 = i
      w1 = i
    }
  }
  if (w0 < 0 || w1 <= w0) return null
  const sStart = Math.max(0, res[w0].s - pad)
  const sEnd = Math.min(res[res.length - 1].s, res[w1].s + pad)
  if (sEnd - sStart < 4) return null
  const out = []
  const count = Math.max(6, Math.round((sEnd - sStart) / step))
  for (let i = 0; i <= count; i++) {
    const s = sStart + (i / count) * (sEnd - sStart)
    const p = sampleAt(res, s)
    out.push({ ...p, s: s - sStart })
  }
  return out
}

// Build both detailed Borgå å bridges from the board's road graph `N` and water predicate `isWater(x, z)`
export function buildPorvooBridges(N, isWater, halfW = 3.5) {
  const g = new THREE.Group()
  g.name = 'porvooBridges'
  const segs = Object.values(N?.segs ?? {})
  // 1. Mannerheiminkadun silta (Västra Mannerheimleden + Mannerheimgatan joined across their shared mid-river node)
  const mw = segs.find(s => s.street === 'Västra Mannerheimleden' && s.pts.some(p => isWater(p[0], p[1])))
  const me = segs.find(s => s.street === 'Mannerheimgatan' && s.pts.some(p => isWater(p[0], p[1])))
  if (mw && me) {
    const shared = mw.a === me.a || mw.a === me.b ? mw.a : mw.b === me.a || mw.b === me.b ? mw.b : null
    if (shared) {
      const p1 = mw.b === shared ? mw.pts : mw.pts.slice().reverse()
      const p2 = me.a === shared ? me.pts : me.pts.slice().reverse()
      const span = bridgeSpanSamples([...p1, ...p2.slice(1)], isWater, { pad: 2.5 })
      if (span) g.add(mannerheimBridge(span, halfW))
    }
  }
  // 2. Aleksanterinkadun silta
  const alex = segs.find(s => s.street === 'Alexandersgatan' && s.pts.some(p => isWater(p[0], p[1])))
  if (alex) {
    const span = bridgeSpanSamples(alex.pts, isWater, { pad: 2.5 })
    if (span) g.add(alexanderBridge(span, halfW))
  }
  return g
}
