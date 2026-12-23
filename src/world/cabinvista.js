// What lies round the cabin on Emsalö (cabinplan.js): the real map's west shore of Emsalö in the cabin's own metres, with
// Sköldvik across the strait, eased into the yard's own ground; the skerries off the jetty; and where everything grows,
// from the lawn's edge to the far shore. No DOM, no three.js (tests/cabinvista.test.js); drawn by assets/cabin/vista.js
// and ground.js. map: story/view.js landView's (none: the yard's own ground goes on, and the skerries are all there is).
import { DECK, HOUSE, PORCH, SAUNA, WATER, YARD, groundAt, pathAt, shoreAt } from './cabinplan.js'
import { rng } from './geo.js'
import { KINDS } from './paint.js'
import { COOLERS, FLARES, SPHERES, STACKS, TANKS, UNITS } from './refineryplan.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// ---------- the map's frame ----------
// Metres to one of the map's units (as the refinery's own level has it), which way the cabin looks on it (out over the
// jetty: due west, near enough where the sun goes down), and the point of the map's shore its jetty stands on
export const PER = 2.4, TURN = 1.7, AT = { x: 1144, z: 1725, shore: -28 }
const C = Math.cos(TURN), S = Math.sin(TURN)
export const toMap = (x, z) => { const d = z - AT.shore; return [AT.x + (x * C + d * S) / PER, AT.z + (d * C - x * S) / PER] }
export const toHere = (mx, mz) => { const u = (mx - AT.x) * PER, v = (mz - AT.z) * PER; return [u * C - v * S, u * S + v * C + AT.shore] }
export const REACH = 2600

// ---------- the ground's cover in the yard ----------
const lump = (x, z) => Math.sin(x * .71 + z * .43) * .5 + Math.sin(x * .33 - z * .87 + 2) * .5
// is (x, z) under a building, or where no grass can grow?
export const BOXED = [[HOUSE.x0 - .5, HOUSE.x1 + .5, HOUSE.z0 - .4, HOUSE.z1 + .4], [-6.7, -1, -8.3, -5], [DECK.x0, DECK.x1, DECK.z0 - 1, DECK.z1], [PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1 + 1], [SAUNA.x0 - 1.8, SAUNA.x1 + .3, SAUNA.z0 - .3, SAUNA.z1 + .3],
  ...['vedbod', 'dass', 'bathus', 'vaxthus'].map(k => { const p = YARD[k]; return [p.x - p.w / 2 - .2, p.x + p.w / 2 + .2, p.z - p.d / 2 - .2, p.z + p.d / 2 + .2] }), ...YARD.land.map(([x, z]) => [x - 1.15, x + 1.15, z - .65, z + .65])]
export const covered = (x, z, e = 0) => BOXED.some(([a, b, c, d]) => x > a - e && x < b + e && z > c - e && z < d + e)
// how much bare granite shows, how much lawn there is (the rest is the wood's floor)
export function rockAt(x, z) { const d = z - shoreAt(x); return Math.max(1 - sm(3, 8.5, d + lump(x * 1.7, z * 1.7) * 2.6), sm(.5, .75, lump(x * .6 + 3, z * .6)) * sm(-7, -12, z) * .9) }
export const lawnAt = (x, z) => (1 - sm(15, 21, Math.hypot(x, (z - 1) * 1.05) + lump(x, z) * 2)) * (1 - rockAt(x, z))

// ---------- the land ----------
// Backs of granite in the strait: { x, z, w, h } (half as wide as long, h over the water)
export const SKERRIES = [
  { x: -19, z: -74, w: 5.5, h: 1.1 }, { x: 36, z: -88, w: 9, h: 1.7 }, { x: 47, z: -96, w: 5, h: .8 }, { x: -62, z: -138, w: 26, h: 4.2 }, { x: -92, z: -150, w: 15, h: 2.4 },
  { x: 84, z: -176, w: 32, h: 5 }, { x: 118, z: -166, w: 13, h: 1.9 }, { x: -6, z: -232, w: 13, h: 2 }, { x: 12, z: -240, w: 6, h: .9 }, { x: 205, z: -300, w: 46, h: 6 },
]
// how far (x, z) is outside the yard
export const outOf = (x, z) => Math.hypot(Math.max(Math.abs(x) - 42, 0), Math.max(-46 - z, 0, z - 38))
const FOREST = /forest|wood|scrub|orchard/
export function createVista(map = null) {
  const G = map?.G
  const kindAt = (x, z) => { if (!G) return null; const [a, b] = toMap(x, z), i = Math.floor(a - G.x0), j = Math.floor(b - G.z0); return i < 0 || j < 0 || i >= G.w || j >= G.h ? null : KINDS[map.idx[j * G.w + i]] }
  function farY(x, z) {
    const [a, b] = toMap(x, z), h = map.height(clamp(a, G.x0 + 2, G.x0 + G.w - 6), clamp(b, G.z0 + 2, G.z0 + G.h - 6))
    // (the map's grid is some ten metres wide here: what lies between its points is made up)
    const rough = (Math.sin(x * .11 + z * .05) * Math.sin(z * .083 - x * .031) + Math.sin(x * .047 - z * .071 + 1.3) * .8) * sm(.1, 1.6, h)
    return WATER + (h < 0 ? Math.max(h * PER * 2, -14) : h * PER + rough)
  }
  // the ground's height anywhere
  function y(x, z) {
    const out = outOf(x, z), near = out < 95 || !map ? Math.max(groundAt(x, z), WATER - 14) : 0
    let v = out <= 0 ? near : !map ? near : near + (farY(x, z) - near) * sm(0, 95, out)
    if (out > 0) for (const k of SKERRIES) {
      const u = (x - k.x) / k.w, w = (z - k.z) / (k.w * .5), a = Math.atan2(w, u), q = Math.hypot(u, w) * (1 + Math.sin(a * 3 + k.x) * .13 + Math.sin(a * 5 + k.z) * .08)
      if (q < 1.6) v = Math.max(v, WATER + k.h * (1 - q * q) * (1 + Math.sin(x * .5 + k.z) * Math.sin(z * .43) * .14))
    }
    return v
  }
  const onSkerry = (x, z) => SKERRIES.find(k => Math.hypot((x - k.x) / k.w, (z - k.z) / (k.w * .5)) < 1.2)
  // is it wooded there? (the yard and its paths are not)
  function wooded(x, z) {
    if (y(x, z) < WATER + 1.1) return false
    const out = outOf(x, z), k = out > 30 ? kindAt(x, z) : null
    if (k && k !== 'sea' && k !== 'shore') return FOREST.test(k) || k === 'wetland' || k === 'meadow' && lump(x * .06, z * .06) > -.25
    return out > 0 ? !onSkerry(x, z) || y(x, z) > WATER + 1.6 : lawnAt(x, z) < .25
  }
  return { map, y, kindAt, wooded, onSkerry }
}

// ---------- what grows ----------
// The trees one walks among ({ kind, x, z, s, a }): the same with and without the map, as the walker bumps into them
// (cabinplan.js createEnv)
const LEFT = [[-10.8, -7.4, 'scots'], [10.6, -6.4, 'scots'], [13.9, -8.3, 'scots'], [-9.6, 2.6, 'birch'], [9.8, 9.9, 'birch'], [-4.6, 17.5, 'birch'], [11.8, -13.2, 'scots'], [-3.6, -20.2, 'scots'], [6.6, -24.4, 'scots']]
let near = null
export function nearTrees() {
  if (near) return near
  const r = rng(901), out = LEFT.map(([x, z, kind]) => ({ x, z, kind, s: .8, a: x }))
  const clear = (x, z) => !covered(x, z, 2.2) && pathAt(x, z) === 0 && pathAt(x, z, true) === 0 && groundAt(x, z) > WATER + .75
  for (let i = 0; i < 9000 && out.length < 330; i++) {
    const x = r.range(-42, 42), z = r.range(-26, 38), d = Math.hypot(x * .95, z - 1)
    if (d < 15.5 || z < -9 && Math.abs(x) < 8 || !clear(x, z) || Object.values(YARD).some(p => p.x !== undefined && Math.hypot(x - p.x, z - p.z) < 3.2) || x < -9 && d < 19 && z > -6 && z < 9 || Math.hypot(x - 13.5, z - 7) < 7.5) continue
    // (the wood closes in away from the yard and the shore)
    const shore = z - shoreAt(x), apart = 2 + 2.6 * (1 - sm(17, 30, d)) + 1.6 * (1 - sm(5, 14, shore))
    if (out.some(t => Math.hypot(t.x - x, t.z - z) < apart)) continue
    const b = r(), kind = shore < 11 ? (b < .16 ? 'birch' : 'scots') : b < .27 ? 'birch' : b < .74 ? 'spruce' : 'scots'
    out.push({ x, z, kind, s: r.range(.7, 1.15) * (shore < 9 ? .66 : 1), a: r() * 6.28 })
  }
  return near = out
}
// trunks to bump into, for createEnv
export const trunks = () => nearTrees().filter(t => Math.abs(t.x) < 25 && t.z < 25).map(t => ({ x: t.x, z: t.z, r: .2 * t.s + .05 }))

// The wood as one sees it from the yard: whole trees, and what grows, lies and stands under them. sun: how much of it
// reaches there. low: fewer
export function woods(vista, { low = false } = {}) {
  const r = rng(77), out = [], { y, wooded } = vista, shade = (x, z) => 1 - .72 * (1 - lawnAt(x, z)) * sm(14, 24, Math.hypot(x, z - 1))
  const put = (kind, x, z, s, sunk = 0, more = null) => out.push({ kind, x, y: y(x, z) - sunk, z, s, a: r() * 6.283, sun: shade(x, z), ...more })
  for (const t of nearTrees()) out.push({ ...t, y: y(t.x, t.z) - .12, sun: 1 })
  const bare = (x, z) => covered(x, z, .5) || pathAt(x, z) > .02 || pathAt(x, z, true) > .02 || Object.values(YARD).some(p => p.x !== undefined && Math.hypot(x - p.x, z - p.z) < 1.9) || Math.hypot(x - 13.5, z - 6) < 6.5
  // round the near trees, out to where they become cones
  const R = low ? 78 : 112, step = low ? 4 : 3.3
  for (let x = -R; x < R; x += step) for (let z = -R; z < R; z += step) {
    const px = x + r() * step, pz = z + r() * step, a = r(), b = r(), d = Math.hypot(px, pz)
    if (Math.abs(px) < 42 && pz > -26 && pz < 38 || d > R || a > .84 || vista.onSkerry(px, pz) || !wooded(px, pz)) continue
    const low1 = sm(1.1, 4, y(px, pz) - WATER)
    if (pathAt(px, pz, true) > 0) continue
    put(low1 < .5 ? (b < .8 ? 'scots' : 'birch') : b < .24 ? 'birch' : b < .7 ? 'spruce' : 'scots', px, pz, r.range(.7, 1.3) * (.7 + .3 * low1), .15, { sun: 1 })
  }
  // the floor of it: moss and blueberry, bracken, stones, windfalls, seedlings
  const Q = low ? 1.9 : 1.15, X = low ? 34 : 56
  for (let x = -X; x < X; x += Q) for (let z = -30; z < X; z += Q) {
    const px = x + r() * Q, pz = z + r() * Q, a = r(), b = r(), far = Math.hypot(px, pz)
    if (far > X || bare(px, pz) || y(px, pz) < WATER + .9) continue
    const lawn = lawnAt(px, pz), rock = rockAt(px, pz), berry = lump(px * .55 + 9, pz * .55) > -.1
    if (lawn > .35) continue
    if (rock > .5) { if (a < .035) put('rock', px, pz, r.range(.16, .5), .05, { sun: 1 }); else if (a < .1) put('grass', px, pz, r.range(.4, .8), 0, { sun: .9 }); else if (a < .13) put('berry', px, pz, r.range(.5, .9)); continue }
    if (a < .2) put('moss', px, pz, r.range(.3, .85), .02)
    else if (berry && a < .6) put('berry', px, pz, r.range(.7, 1.35))
    else if (a < .3) put('fern', px, pz, r.range(.6, 1.15))
    else if (a < .4) put('grass', px, pz, r.range(.6, 1.2))
    else if (a > .987) { const s = r.range(.35, 1.1); put('rock', px, pz, s, s * .12); for (let k = 0; k < 3; k++) put('moss', px + Math.cos(k * 2) * s, pz + Math.sin(k * 2) * s, .7, .02) }
    else if (a > .975) put('spruce', px, pz, r.range(.1, .24), .04)
    else if (a > .968) put('stump', px, pz, r.range(.7, 1.1))
    else if (a > .962 && far > 24) put('bush', px, pz, r.range(.6, 1.1))
    else if (a > .9605 && far > 26 && pz > -8) put(b < .7 ? 'log' : 'snag', px, pz, r.range(.7, 1.05), .1)
  }
  // along the water: boulders, and reeds in the bays, clear of the jetty, the boats and the boathouse
  for (let x = -80; x < 80; x += low ? .9 : .5) {
    const z = shoreAt(x) + r.range(-2.6, 1.8), px = x + r() * .5, a = r(), open = px > -18 && px < 8
    if (outOf(px, z) > 25) continue
    if (!open && lump(px * .3, 4) > .12 && a < .85) for (let k = 0; k < (low ? 1 : 3); k++) { const qx = px + r.range(-.6, .6), qz = shoreAt(px) - r.range(.3, 3.4), h = y(qx, qz); if (h > WATER - .75 && h < WATER + .15) put('reed', qx, qz, r.range(.8, 1.25), .05, { sun: 1 }) }
    else if (a < .22 && Math.abs(px - 2) > 2.4 && !(px > -11 && px < -5.5)) put('rock', px, z, r() < .25 ? r.range(.45, open ? .6 : 1.1) : r.range(.12, .4), .06, { sun: 1 })
  }
  // the skerries: wind-bent pines and a birch or two on the bigger ones, grass and stones on all
  for (const k of SKERRIES) if (k.h > 2) for (let i = 0, placed = []; i < k.w * 3; i++) {
    const x = k.x + r.range(-.75, .75) * k.w, z = k.z + r.range(-.4, .4) * k.w, b = r()
    if (y(x, z) < WATER + 1.3 || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.7)) continue
    placed.push([x, z]); put(b < .62 ? 'scots' : b < .8 ? 'birch' : 'spruce', x, z, r.range(.42, .85), .1, { sun: 1 })
  }
  for (const k of SKERRIES) if (k.w < 30) for (let i = 0; i < k.w * 1.6; i++) { const x = k.x + r.range(-.8, .8) * k.w, z = k.z + r.range(-.4, .4) * k.w; if (y(x, z) > WATER + .35) put(i % 3 ? 'grass' : 'rock', x, z, i % 3 ? r.range(.6, 1.1) : r.range(.2, .6), .04, { sun: 1 }) }
  return out
}

// The woods beyond: { x, z, kind (0 spruce, 1 pine, 2 birch), s, a }, close together near by and thinner, and so the
// broader, the farther off. Only those that can be seen: this island's near side, and each far shore's front
export function farTrees(vista, { low = false } = {}) {
  const r = rng(404), out = [], { y, wooded } = vista, near1 = low ? 78 : 112, end = low ? 1000 : 1500
  for (let d = near1; d < end;) {
    const apart = Math.min(low ? 11 : 8.5, 4 + d * .007), n = Math.floor(6.2832 * d / apart)
    for (let k = 0; k < n; k++) {
      const a = (k + r()) / n * 6.2832, e = d + r() * apart, x = Math.cos(a) * e, z = Math.sin(a) * e
      if (z > 60 && e > (low ? 230 : 330) || vista.onSkerry(x, z) || !wooded(x, z)) continue
      if (e > 300) { const t = 1 - 130 / e, h = y(x, z); if (y(x * t, z * t) > WATER + .8 && y(x * t, z * t) > h - 2.5) continue }
      const b = r()
      out.push({ x, z, kind: b < .2 ? 2 : b < .62 ? 0 : 1, s: r.range(.7, 1.25), a: r() * 6.28, d: e })
    }
    d += apart
  }
  const cap = low ? 5000 : 15000
  return out.length > cap ? out.sort((a, b) => a.d - b.d).slice(0, cap) : out
}

// how near before a wooded shore the water lies, seen from the cabin: 1 at its foot, 0 some 60 m out; what the sea mirrors.
// Worked out on a grid of its own, six metres a cell
export function lee(vista) {
  const x0 = -480, z0 = -700, cell = 6, w = 160, h = 108, a = new Float32Array(w * h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, d = Math.hypot(x, z)
    if (d < 56 || vista.y(x, z) > WATER) continue
    for (let e = 6; e < 60; e += 9) { const t = 1 + e / d; if (vista.y(x * t, z * t) > WATER + 1.4) { a[j * w + i] = 1 - e / 60; break } }
  }
  for (let pass = 0; pass < 2; pass++) for (const s of [1, w]) { const b = a.slice(); for (let i = s; i < a.length - s; i++) a[i] = (b[i - s] + b[i] * 2 + b[i + s]) / 4 }
  return (x, z) => { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return 0; const p = u - i, q = v - j, o = j * w + i; return (a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + w] * (1 - p) + a[o + w + 1] * p) * q }
}

// how high the woods' tops stand over the ground far off, where they are only a sheet of them
export function canopy(vista, x, z) {
  const d = Math.hypot(x, z)
  if (d < 230 || !vista.wooded(x, z)) return 0
  return sm(230, 340, d) * sm(2, 6.5, vista.y(x, z) - WATER) * (8.5 + 2 * Math.sin(x * .07) * Math.sin(z * .061))
}

// The houses along the shores, as assets/oil/land.js farHouses draws them
export function houses(vista) {
  if (!vista.map) return []
  const out = [], add = (h, w, d, tall, rise, walls, roof) => {
    const [x, z] = toHere(h.x, h.z), far = Math.hypot(x, z)
    if (far < 1700 && outOf(x, z) > 60 && !(z > 40 && far > 300) && vista.y(x, z) > WATER + .3) out.push({ x, z, y: vista.y(x, z), a: (h.a ?? 0) - TURN, w: w * PER, d: d * PER, h: tall * PER, r: rise * PER, walls, roof })
  }
  for (const h of vista.map.houses) add(h, h.w, h.d, h.h, h.rh > 0 ? h.rh : h.d * .4, h.wall || 0xb5a58c, h.roof || 0x4a3a33)
  return out
}

// ---------- Sköldvik's skyline ----------
// The refinery across the strait, from the map's own plan of it: { parts: [{ kind: 'drum' | 'box' | 'ball', x, y, z, r |
// w, d, a, h, c }], lights: [{ x, y, z, c, s, k, blink }], flares: [{ x, y, z }] }
export function skyline(vista) {
  if (!vista.map) return { parts: [], lights: [], flares: [] }
  const r = rng(1965), parts = [], lights = [], foot = (mx, mz) => { const [x, z] = toHere(mx, mz); return { x, z, y: vista.y(x, z) } }
  const SODIUM = [1, .52, .16], COLD = [.8, .92, 1], RED = [1, .05, .02], STEEL = 0x8f9698, PALE = 0xc9ccc6
  const drum = (p, rad, h, c, up = 0) => parts.push({ kind: 'drum', x: p.x, y: p.y + up - 1, z: p.z, r: rad, h: h + 1, c })
  const lamp = (p, up, c, s = 1.6, k = 1, blink = 0) => lights.push({ x: p.x, y: p.y + up, z: p.z, c, s, k, blink })
  for (const [mx, mz, h] of STACKS) {
    const p = foot(mx, mz), H = h * PER
    drum(p, 2, H, PALE); drum(p, 2.15, H * .07, 0xb0392e, H * .93); drum(p, 2.15, H * .07, 0xb0392e, H * .79); lamp(p, H, RED, 2.2, 1.7, .35); lamp(p, H * .5, RED, 1.8, 1.2)
  }
  for (const t of TANKS) { const p = foot(t.x, t.z); drum(p, t.r * PER, t.h * PER, t.roof === 'float' ? 0xa9b2b0 : 0xd2d0c4); if (r() < .7) lamp(p, t.h * PER + 2, SODIUM) }
  for (const s of SPHERES) { const p = foot(s.x, s.z); parts.push({ kind: 'ball', x: p.x, y: p.y + (s.r + 1.8) * PER, z: p.z, r: s.r * PER, c: 0xd8d6cc }); lamp(p, (s.r * 2 + 2.4) * PER, SODIUM) }
  for (const c of COOLERS) { const p = foot(c.x, c.z); parts.push({ kind: 'box', ...p, w: c.w * PER, d: c.d * PER, h: c.h * PER, a: -TURN, c: 0x9b9a90 }) }
  for (const u of UNITS) {
    const tall = { cdu: 46, fcc: 58, hydro: 30, reformer: 34, frame: 38, sulfur: 24 }[u.kind] ?? 30
    for (let k = 0; k < 2; k++) { const p = foot(u.x + (k - .5) * u.w * .45, u.z); parts.push({ kind: 'box', ...p, w: u.w * PER * .36, d: u.d * PER * .5, h: tall * r.range(.28, .5), a: -TURN, c: u.old ? 0x6f5a4a : STEEL }) }
    for (let k = 0; k < 5; k++) {
      const p = foot(u.x + r.range(-.42, .42) * u.w, u.z + r.range(-.4, .4) * u.d), h = tall * r.range(.5, 1)
      drum(p, r.range(1, 2.4), h, u.old ? 0x7a5c46 : k % 2 ? PALE : STEEL)
      if (!u.old) for (let q = .2; q <= 1; q += .2) lamp(p, h * q + 1, r() < .75 ? SODIUM : COLD, 1.7, r.range(.6, 1.2))
    }
  }
  const flares = FLARES.map(([mx, mz]) => { const p = foot(mx, mz); drum(p, .8, 62, STEEL); lamp(p, 30, RED, 1.8, 1.2); return { x: p.x, y: p.y + 63, z: p.z } })
  return { parts, lights, flares }
}
