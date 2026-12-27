// Reusable parts for the houses. Local +Z faces the street. Roofs, walls, windows and joinery are built once
// per style. Only trim is dropped at map scale.
import * as THREE from 'three/webgpu'
import { part, box } from '../../world/kit.js'

export const SKIRT = 1.4
export const HOME_PARTS = ['wall', 'roof', 'fixed', 'lit', 'trim']
// (and an open garage's car, painted its own colour)
export const ALL_PARTS = [...HOME_PARTS, 'car']

export const TIMBER_PANEL = 0x9a6a40
const RISE = .25, TREAD = .2
const TRADITIONAL = new Set(['stuga', 'frontman', 'allmoge', 'mansard', 'gambrel', 'jugend', 'empire', 'parhus',
  'walkup', 'torp', 'veranda', 'parstuga', 'herrgard', 'spetsvilla', 'tradgard', 'egnahem'])
export const PAINT = 0xffffff, SHADE = 0xcfcfcf, TRIM = 0xf6f0de, GLASS = 0x34454f, DOOR = 0x4a3428, PLINTH = 0x6f6b65,
  STACK = 0x8a5a48, CAP = 0x3a3836, DECK = 0x8b7355, METAL = 0x394045, CONCRETE = 0xbdbab2, DRIVEWAY = 0x8f8d88

function tris(v) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
// a flat polygon from its corners, counter-clockwise seen from outside
export function poly(pts) {
  const v = []
  for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1])
  return tris(v)
}

// what a style is built with: boxes, faces, windows and roofs, each into its part
export function kit(name) {
  const out = Object.fromEntries(ALL_PARTS.map(k => [k, []])), stacks = [], doors = [], decks = [], flights = [], balconies = [], lamps = []
  const traditional = TRADITIONAL.has(name)
  // where smoke can come out: a chimney's or pipe's top
  const flue = (x, y, z) => stacks.push([x, y, z])
  const add = (to, geo, color, at) => {
    const piece = part(geo, color, at)
    out[to].push(piece)
    return piece
  }
  // a box w × h × d standing at (x, y, z)
  const block = (to, color, w, h, d, x = 0, y = 0, z = 0, ry = 0) => {
    add(to, box(w, h, d), color, { x, y, z, ry })
    // (a low slab to stand on: a deck or a stoop a door may open on to)
    if (to === 'fixed' && !ry && y >= 0 && y + h <= .4 && d >= .5) decks.push({ x, z0: z - d / 2, z1: z + d / 2, w, y, top: y + h, color })
  }
  // the walls of a wing: a box from under the ground to `top`, and its plinth
  const walls = (w, d, top, x = 0, z = 0, color = PAINT) => {
    block('wall', color, w, top + SKIRT, d, x, -SKIRT, z)
    block('fixed', PLINTH, w + .1, SKIRT + .34, d + .1, x, -SKIRT, z)
  }
  // an upright rectangle on a wall: face { x, z, ry } is the wall's middle, u along it, y its foot, lift off it
  const panel = (to, color, f, u, y, w, h, lift) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    const glass = to === 'lit' || color === GLASS
    const a = w / 2
    const face = add(to, tris([-a, 0, 0, a, 0, 0, a, h, 0, -a, 0, 0, a, h, 0, -a, h, 0]), glass ? GLASS : color,
      { x: f.x + u * c + lift * s, y, z: f.z - u * s + lift * c, ry: f.ry })
    // A little sky in the upper panes, on both lit and unlit windows. No reflection pass or extra faces.
    if (glass) for (const i of [2, 4, 5]) face.attributes.color.setXYZ(i, .16, .28, .36)
  }
  // Wall-backed joinery has no rear face. The ends of a jamb are also hidden by its lintel and sill.
  const bar = (color, f, u, y, w, h, b, ends = true) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    const a = w / 2
    const vertices = [
      -a, 0, b, a, 0, b, a, h, b, -a, 0, b, a, h, b, -a, h, b,
      -a, 0, 0, -a, 0, b, -a, h, b, -a, 0, 0, -a, h, b, -a, h, 0,
      a, 0, b, a, 0, 0, a, h, 0, a, 0, b, a, h, 0, a, h, b,
    ]
    if (ends) vertices.push(
      -a, 0, 0, a, 0, 0, a, 0, b, -a, 0, 0, a, 0, b, -a, 0, b,
      -a, h, b, a, h, b, a, h, 0, -a, h, b, a, h, 0, -a, h, 0,
    )
    add('trim', tris(vertices), color, { x: f.x + u * c, y, z: f.z - u * s, ry: f.ry })
  }
  // the posts and lintel round an opening
  const casing = (color, f, u, y, w, h) => {
    for (const k of [-1, 1]) bar(color, f, u + k * (w / 2 + .045), y, .09, h, .115, false)
    bar(color, f, u, y + h, w + (traditional ? .29 : .18), .095, .14)
  }
  const win = (f, u, y, w, h, { lit = false, frame = TRIM, cross = true, six = false } = {}) => {
    panel(lit ? 'lit' : 'fixed', lit ? PAINT : GLASS, f, u, y, w, h, .045)
    casing(frame, f, u, y, w, h)
    bar(frame, f, u, y - .085, w + (traditional ? .3 : .21), .085, .2)
    if (cross) {
      panel('trim', frame, f, u, y, .055, h, .075)
      for (const v of six ? [1 / 3, 2 / 3] : [.62]) panel('trim', frame, f, u, y + h * v - .025, w, .05, .078)
    } else if (w >= 1.65) {
      // Narrow opening light beside the fixed picture window.
      panel('trim', frame, f, u + w * .27, y, .065, h, .08)
    }
  }
  // a row of n windows spread over `span`; `lit` says which light up, `skip` leaves a gap (a door)
  const row = (f, n, span, y, w, h, { lit = i => i % 2 === 0, skip = -1, ...o } = {}) => {
    for (let i = 0; i < n; i++) if (i !== skip) win(f, -span / 2 + (i + .5) * span / n, y, w, h, { ...o, lit: lit(i) })
  }
  const door = (f, u, { w = .9, h = 1.7, color = DOOR, y = .1, frame = traditional ? TRIM : METAL } = {}) => {
    // (all face the front, +z)
    doors.push({ x: f.x + u, z: f.z, w })
    casing(frame, f, u, y, w, h)
    panel('fixed', color, f, u, y, w, h, .055)
    if (traditional) {
      panel('lit', PAINT, f, u, y + h * .62, w * .68, h * .28, .07)
      panel('trim', color, f, u, y + h * .62, .045, h * .28, .08)
      for (const v of [-1, 1]) {
        panel('trim', 0x392c28, f, u + w * .185 * v, y + h * .16, w * .31, h * .335, .066)
        panel('trim', color, f, u + w * .185 * v, y + h * .17, w * .26, h * .3, .076)
      }
    } else {
      panel('lit', PAINT, f, u - w * .19, y + h * .39, w * .26, h * .51, .07)
      for (let i = 1; i < 6; i++) panel('trim', 0x362b26, f, u, y + i * h / 6, w, .019, .064)
    }
    const metal = traditional ? 0xd8ad68 : 0xadb5b4
    panel('trim', metal, f, u + w * .34, y + h * .48, .052, .135, .094)
    bar(metal, f, u + w * .28, y + h * .525, .14, .037, .13)
    panel('trim', metal, f, u, y + .23, w, .04, .09)
  }
  // the four walls of a w × d wing about (x, z)
  const faces = (w, d, x = 0, z = 0) => ({
    front: { x, z: z + d / 2, ry: 0, len: w }, back: { x, z: z - d / 2, ry: Math.PI, len: w },
    right: { x: x + w / 2, z, ry: Math.PI / 2, len: d }, left: { x: x - w / 2, z, ry: -Math.PI / 2, len: d },
  })
  // a pitched roof whose profile is [[z, y], …] from the front eave to the back one (y above `y`), its ridge `len`
  // long along x (turned by ry about (x, z)): slabs over it and, unless `ends` is false, wall-painted gable ends
  const roof = (profile, len, { x = 0, y = 0, z = 0, ry = 0, over = .28, ends = true, thick = .16, seams = true } = {}) => {
    const c = Math.cos(ry), s = Math.sin(ry)
    const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c]
    const L = len / 2 + over
    for (let i = 0; i < profile.length - 1; i++) {
      let [z0, y0] = profile[i], [z1, y1] = profile[i + 1]
      const l = Math.hypot(z1 - z0, y1 - y0), dz = (z1 - z0) / l, dy = (y1 - y0) / l
      // (the eaves hang over the walls)
      if (i === 0) { z0 -= dz * over; y0 -= dy * over }
      if (i === profile.length - 2) { z1 += dz * over; y1 += dy * over }
      // Bed the underside into the gables to close the joint even at eye level.
      const a = y0 - .01, b = y1 - .01, A = a + thick, B = b + thick
      add('roof', poly([at(-L, A, z0), at(L, A, z0), at(L, B, z1), at(-L, B, z1)]), PAINT)
      add('roof', poly([at(-L, b, z1), at(L, b, z1), at(L, a, z0), at(-L, a, z0)]), SHADE)
      // Standing seams follow the actual pitches, including roofs turned across the house.
      if (seams) {
        const n = Math.round(2 * L / .64)
        for (let j = 1; j < n; j++) {
          const u = L * (2 * j / n - 1)
          add('trim', poly([at(u - .016, A + .012, z0), at(u + .016, A + .012, z0),
            at(u + .016, B + .012, z1), at(u - .016, B + .012, z1)]), 0x242528)
        }
      }
      for (const [u, k] of [[-L, -1], [L, 1]]) {
        const face = [at(u, a, z0), at(u, b, z1), at(u, B, z1), at(u, A, z0)]
        add('roof', poly(k > 0 ? face : face.reverse()), SHADE)
        if (traditional) {
          const t = u + k * .012
          const rake = [at(t, a - .04, z0), at(t, b - .04, z1), at(t, B - .025, z1), at(t, A - .025, z0)]
          add('trim', poly(k > 0 ? rake : rake.reverse()), TRIM)
        }
      }
      for (const [w, h] of [...(i === 0 ? [[z0, a]] : []), ...(i === profile.length - 2 ? [[z1, b]] : [])]) {
        const face = [at(-L, h, w), at(L, h, w), at(L, h + thick, w), at(-L, h + thick, w)]
        add('roof', poly(w === z0 ? face : face.reverse()), SHADE)
        if (len >= 3 && h <= .04) {
          const [px, py, pz] = at(0, h - .045, w)
          block('trim', traditional ? TRIM : METAL, 2 * L, .105, .08, px, py, pz, ry)
        }
      }
    }
    if (len >= 3 && profile.length > 2) {
      const [v, rise] = profile[Math.floor(profile.length / 2)]
      const [px, py, pz] = at(0, rise + thick - .012, v)
      block('trim', CAP, L * 2 + .05, .095, .14, px, py, pz, ry)
    }
    if (!ends) return
    for (const k of [-1, 1]) {
      const face = profile.map(([w, v]) => at(k * len / 2, v, w))
      add('wall', poly(k > 0 ? face.reverse() : face), PAINT)
    }
  }
  const gableRoof = (len, depth, y, rise, o = {}) => roof([[depth / 2, 0], [0, rise], [-depth / 2, 0]], len, { y, ...o })
  // Mono-pitch with both triangular cheeks and the high wall. Negative rise puts the high edge at the back.
  const shedRoof = (len, depth, y, rise, { x = 0, z = 0, ry = 0, over = .28 } = {}) => {
    const L = len / 2, D = depth / 2, v = Math.sign(rise) * D, r = Math.abs(rise)
    roof([[D, Math.max(rise, 0)], [-D, Math.max(-rise, 0)]], len, { x, y, z, ry, over, ends: false })
    for (const u of [-L, L]) {
      const side = [[u, 0, D], [u, 0, -D], [u, r, v]]
      add('wall', poly(u > 0 ? side : side.reverse()), PAINT, { x, y, z, ry })
    }
    const face = [[-L, 0, v], [L, 0, v], [L, r, v], [-L, r, v]]
    add('wall', poly(v > 0 ? face : face.reverse()), PAINT, { x, y, z, ry })
  }
  // two pitches a side: steep below, flat above
  const brokenRoof = (len, depth, y, rise, o = {}) => roof(
    [[depth / 2, 0], [depth * .34, rise * .66], [0, rise], [-depth * .34, rise * .66], [-depth / 2, 0]], len, { y, ...o })
  const hipRoof = (w, d, y, rise, { x = 0, z = 0, over = .3 } = {}) => {
    const W = w / 2 + over, D = d / 2 + over, R = Math.max(0, W - D), t = y + rise
    const A = [x - W, y, z + D], B = [x + W, y, z + D], C = [x + W, y, z - D], E = [x - W, y, z - D]
    const P = [x - R, t, z], Q = [x + R, t, z]
    for (const f of [R ? [A, B, Q, P] : [A, B, Q], [B, C, Q], R ? [C, E, P, Q] : [C, E, P], [E, A, P]]) add('roof', poly(f), PAINT)
    add('roof', poly([E, C, B, A]), SHADE)
    // Each seam stops where its pitch meets the ridge or a hip.
    for (const [span, edge, c, s] of [[W, D, 1, 0], [W, D, -1, 0], [D, W, 0, 1], [D, W, 0, -1]]) {
      const n = Math.round(2 * span / .63)
      const at = (u, run) => [x + c * u + s * (edge - run), y + .014 + rise * run / D, z - s * u + c * (edge - run)]
      for (let i = 1; i < n; i++) {
        const u = span * (2 * i / n - 1), run = Math.min(D, span - Math.abs(u))
        add('trim', poly([at(u - .016, 0), at(u + .016, 0), at(u + .016, run), at(u - .016, run)]), CAP)
      }
    }
    const run = Math.SQRT2 * D
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cap = box(.115, .085, Math.hypot(run, rise)).center().rotateX(Math.atan2(rise, run)).rotateY(Math.atan2(sx, sz))
      add('trim', cap, CAP, { x: x + sx * (R + D / 2), y: y + rise / 2, z: z + sz * D / 2 })
    }
    if (R > 0) block('trim', CAP, 2 * R + .08, .08, .14, x, t - .025, z)
    block('trim', traditional ? TRIM : CONCRETE, 2 * W, .13, 2 * D, x, y - .135, z)
  }
  const flatRoof = (w, d, y, { x = 0, z = 0 } = {}) => {
    block('wall', SHADE, w + .06, .34, d + .06, x, y, z)
    block('roof', PAINT, w - .3, .05, d - .3, x, y + .34, z)
  }
  const chimney = (x, y, z, h = 1.2) => {
    block('fixed', STACK, .6, h, .6, x, y, z)
    block('fixed', CAP, .76, .14, .76, x, y + h, z)
    block('trim', 0xbb8062, .68, .105, .68, x, y + h - .17, z)
    block('trim', 0x191b1d, .43, .018, .43, x, y + h + .14, z)
    flue(x, y + h + .14, z)
  }
  const corners = (w, d, top, x = 0, z = 0) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) block('trim', TRIM, .2, top - .3, .2, x + sx * w / 2, .3, z + sz * d / 2)
  }
  // standing boards (timber) or courses (brick) on a wing
  const boards = (f, w, y, h, step = .55, color = traditional ? 0x9c8060 : 0x574b3e) => {
    const n = Math.round(w / step)
    for (let i = 1; i < n; i++) panel('trim', color, f, w * (i / n - .5), y, .027, h, .014)
  }
  const courses = (f, w, y, h, step = .42, color = 0xc5ac91) => {
    for (let v = y + step; v < y + h; v += step) panel('trim', color, f, 0, v, w, .026, .012)
  }
  // Flower boxes under sills or hung outside the balcony rail.
  const planter = (f, u, y, w = 1, bloom = 0xd3393b) => {
    bar(0x894834, f, u, y, w, .17, .27)
    bar(0xc2774b, f, u, y + .14, w + .045, .05, .3)
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    for (const j of [-1, 0, 1]) {
      const x = f.x + (u + j * w * .3) * c + .17 * s, z = f.z - (u + j * w * .3) * s + .17 * c
      add('trim', new THREE.OctahedronGeometry(.2), j ? 0x426436 : 0x618439, { x, y: y + .22, z, ry: f.ry, sx: w * 1.5, sy: .8 })
      add('trim', new THREE.OctahedronGeometry(.09), bloom, { x: x + .03 * s, y: y + (j ? .335 : .39), z: z + .03 * c, sx: 1.25 })
    }
  }
  // Ladder for chimney access on a gable wall, with handholds above the eaves.
  const ladder = (f, u, top) => {
    for (const s of [-1, 1]) bar(METAL, f, u + s * .23, .95, .045, top - .62, .13)
    for (let y = 1.05; y < top + .3; y += .32) panel('trim', METAL, f, u, y, .5, .05, .14)
  }
  // Rainwater head, downpipe and shoe, just inside the corner board.
  const drain = (f, u, top, reach = .26) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry), x = f.x + u * c, z = f.z - u * s
    const pipe = (y, h, depth, lift) => block('trim', 0x525554, .091, h, depth, x + s * lift, y, z + c * lift, f.ry)
    pipe(.32, top - .38, .085, .109)
    pipe(top - .14, .14, reach, reach / 2)
    pipe(.27, .095, .24, .18)
  }
  const lamp = (f, u, y) => {
    bar(METAL, f, u, y, .2, .29, .13)
    panel('lit', PAINT, f, u, y + .035, .14, .2, .142)
    bar(CAP, f, u, y + .25, .26, .059, .21)
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    lamps.push({ x: f.x + u * c + .14 * s, y: y + .135, z: f.z - u * s + .14 * c })
  }
  // Planks and a pair of solid trestles. Along a wall, or out on the deck.
  const bench = (x, y, z, w, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry)
    for (const sign of [-1, 1]) {
      block('trim', 0xb98551, w, .075, .17, x + sign * .1 * s, y + .36, z + sign * .1 * c, ry)
      block('trim', 0x654836, .13, .36, .34, x + sign * .37 * w * c, y, z - sign * .37 * w * s, ry)
    }
  }
  // a driveway from a garage door's sill at z0 down to the foot of the skirt, where the ground falls away from it
  const ramp = (x, z0, w, len = 2.8) => {
    const a = x - w / 2, b = x + w / 2, top = .03, foot = -SKIRT, z1 = z0 + len
    add('fixed', poly([[a, top, z0], [a, foot, z1], [b, foot, z1], [b, top, z0]]), DRIVEWAY)
    add('fixed', poly([[a, top, z0], [a, foot, z0], [a, foot, z1]]), PLINTH)
    add('fixed', poly([[b, top, z0], [b, foot, z1], [b, foot, z0]]), PLINTH)
  }
  // a canopy on two posts over a stoop, in front of the face at u, with a low rail at each side
  const porch = (f, u, { w = 1.7, d = 1.1, h = 2, pitched = true } = {}) => {
    const z = f.z + d / 2, front = f.z + d - .1
    block('fixed', DECK, w, .3, d, f.x + u, 0, z)
    for (const k of [-1, 1]) {
      const x = f.x + u + k * (w / 2 - .1)
      block('fixed', TRIM, .11, h - .3, .11, x, .3, front)
      // (a beam from the post back to the wall, a rail under it)
      block('trim', TRIM, .09, .11, d - .1, x, h - .11, f.z + (d - .1) / 2)
      block('trim', TRIM, .08, .07, d - .1, x, .93, f.z + (d - .1) / 2)
      for (const t of [1 / 3, 2 / 3]) block('trim', TRIM, .05, .63, .05, x, .3, f.z + (d - .1) * t)
    }
    block('trim', TRIM, w - .09, .11, .09, f.x + u, h - .11, front)
    if (pitched) roof([[w / 2, 0], [0, .3], [-w / 2, 0]], d, { x: f.x + u, y: h, z, ry: Math.PI / 2, over: .1, thick: .09 })
    else block('roof', PAINT, w + .2, .12, d + .1, f.x + u, h, z)
  }
  const balcony = (f, u, y, w, { d = .7, panel: color = METAL } = {}) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    const put = (col, bw, bh, bd, lift, v, du = 0) => block('fixed', col, bw, bh, bd, f.x + (u + du) * c + lift * s, v, f.z - (u + du) * s + lift * c, f.ry)
    // (where someone would stand out on it: on the slab, by the rail)
    const out = d - .28, side = w * .18
    balconies.push({ x: f.x + (u + side) * c + out * s, y: y + .14, z: f.z - (u + side) * s + out * c, ry: f.ry })
    put(CONCRETE, w, .14, d, d / 2, y)
    put(color, w, .6, .07, d - .04, y + .14)
    // The thin handrail and its stanchions are only visible close up.
    const rail = { x: f.x + d * s, z: f.z + d * c, ry: f.ry }
    block('trim', METAL, w, .06, .1, rail.x + u * c - .04 * s, y + .86, rail.z - u * s - .04 * c, f.ry)
    for (const k of [-.4, 0, .4]) panel('trim', METAL, rail, u + k * w, y + .15, .043, .72, .01)
    for (const k of [-1, 1]) put(CONCRETE, .08, .9, d, d / 2, y + .14, k * (w / 2 - .04))
  }
  // The posts stand on the landing and the first tread. Only the stairs need to follow the whole buried skirt.
  const handrail = (x, z, top) => {
    const high = .65, run = .49, drop = top / 2
    const color = traditional ? TRIM : METAL
    const end = z + TREAD - .04
    for (const [v, y] of [[end - run, top], [end, drop]]) block('trim', color, .065, high, .065, x, y, v)
    const rail = box(.082, .068, Math.hypot(run, drop) + .13).center().rotateX(Math.atan2(drop, run))
    add('trim', rail, traditional ? DOOR : METAL, { x, y: top + high - drop / 2, z: end - run / 2 })
  }
  // steps down from every front door to the foot of the skirt, however far the ground falls away: from the edge of
  // its deck, or from a stoop of its own. Decks, stoops and steps all stand on stone, so none of them hangs in the air
  const stairs = () => {
    for (const k of decks) block('fixed', PLINTH, k.w - .08, k.y + SKIRT, k.z1 - k.z0 - .04, k.x, -SKIRT, (k.z0 + k.z1) / 2)
    for (const door of doors) {
      const deck = decks.filter(k => Math.abs(k.x - door.x) <= k.w / 2 && k.z0 <= door.z + .2 && k.z1 > door.z + .2)
        .sort((a, b) => b.z1 - a.z1)[0]
      // (no wider than the deck it leads from)
      const w = deck ? Math.min(door.w + .5, deck.w - 2 * Math.abs(deck.x - door.x)) : door.w + .5
      const top = deck?.top ?? .33, color = deck?.color ?? CONCRETE, front = deck?.z1 ?? door.z + .55
      // Only the tread, riser and two visible cheeks. A pile of closed boxes mostly draws buried faces.
      const a = door.x - w / 2, b = a + w
      const step = (y, z0, z1, bottom = y - RISE > -SKIRT + .08 ? y - RISE : -SKIRT) => {
        add('fixed', poly([[a, y, z0], [a, y, z1], [b, y, z1], [b, y, z0]]), color)
        add('fixed', poly([[a, bottom, z1], [b, bottom, z1], [b, y, z1], [a, y, z1]]), PLINTH)
        add('fixed', poly([[a, -SKIRT, z0], [a, -SKIRT, z1], [a, y, z1], [a, y, z0]]), PLINTH)
        add('fixed', poly([[b, -SKIRT, z1], [b, -SKIRT, z0], [b, y, z0], [b, y, z1]]), PLINTH)
      }
      if (!deck) step(top, door.z, front, top / 2)
      let z = front
      for (let y = top / 2; y > -SKIRT + .08; y -= RISE, z += TREAD) step(y, z, z + TREAD)
      for (const k of [-1, 1]) handrail(door.x + k * (w / 2 - .04), front, top)
      flights.push({ x: door.x, z0: front, z1: z, top })
    }
  }
  return { out, stacks, balconies, lamps, flights, stairs, flue, casing, add, block, walls, panel, bar, win, row, door, faces,
    roof, gableRoof, shedRoof, brokenRoof, hipRoof, flatRoof, chimney, corners, boards, courses, planter, ladder, drain,
    lamp, bench, porch, balcony, ramp }
}
