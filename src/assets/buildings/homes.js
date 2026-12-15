// The house styles' models (homeStyles.js), drawn instanced (world/scenery.js). Each is built at its nominal size,
// its front to +z, the ground at y = 0 and the walls on down to -SKIRT for sloping ground, in five parts:
//   wall  takes the house's wall paint (white here, shaded where a part should be darker)
//   roof  takes the house's roof paint
//   fixed keeps its own colours: plinth, dark windows, doors, chimneys, balconies
//   lit   the windows that light up at night
//   trim  close-up joinery: window frames, corner boards, cladding (drawn only near the camera)
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cyl, cone, NIGHT_MATS } from '../../world/kit.js'
import { sunGlass } from '../../world/glints.js'
import { HOME_STYLES } from './homeStyles.js'

export const SKIRT = 1.4
export const HOME_PARTS = ['wall', 'roof', 'fixed', 'lit', 'trim']
// (and an open garage's car, painted its own colour)
const ALL_PARTS = [...HOME_PARTS, 'car']

const RISE = .26, TREAD = .22
const PAINT = 0xffffff, SHADE = 0xcfcfcf, TRIM = 0xf6f0de, GLASS = 0x34454f, DOOR = 0x4a3428, PLINTH = 0x6f6b65,
  STACK = 0x8a5a48, CAP = 0x3a3836, DECK = 0x8b7355, METAL = 0x394045, CONCRETE = 0xbdbab2, DRIVEWAY = 0x8f8d88

function tris(v) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
// a flat polygon from its corners, counter-clockwise seen from outside
function poly(pts) {
  const v = []
  for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1])
  return tris(v)
}

// what a style is built with: boxes, faces, windows and roofs, each into its part
function kit() {
  const out = Object.fromEntries(ALL_PARTS.map(k => [k, []])), stacks = [], doors = [], decks = [], flights = [], balconies = []
  // where smoke can come out: a chimney's or pipe's top
  const flue = (x, y, z) => stacks.push([x, y, z])
  const add = (to, geo, color, at) => out[to].push(part(geo, color, at))
  // a box w × h × d standing at (x, y, z)
  const block = (to, color, w, h, d, x = 0, y = 0, z = 0, ry = 0) => {
    add(to, box(w, h, d), color, { x, y, z, ry })
    // (a low slab to stand on: a deck or a stoop a door may open on to)
    if (to === 'fixed' && !ry && y >= 0 && y + h <= .4 && d >= .5) decks.push({ x, z0: z - d / 2, z1: z + d / 2, w, y, top: y + h })
  }
  // the walls of a wing: a box from under the ground to `top`, and its plinth
  const walls = (w, d, top, x = 0, z = 0, color = PAINT) => {
    block('wall', color, w, top + SKIRT, d, x, -SKIRT, z)
    block('fixed', PLINTH, w + .1, SKIRT + .34, d + .1, x, -SKIRT, z)
  }
  // an upright rectangle on a wall: face { x, z, ry } is the wall's middle, u along it, y its foot, lift off it
  const panel = (to, color, f, u, y, w, h, lift) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry)
    add(to, new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), color, { x: f.x + u * c + lift * s, y, z: f.z - u * s + lift * c, ry: f.ry })
  }
  // a solid bar on that wall, standing `depth` out from it
  const bar = (color, f, u, y, w, h, depth) => {
    const c = Math.cos(f.ry), s = Math.sin(f.ry), lift = depth / 2
    block('trim', color, w, h, depth, f.x + u * c + lift * s, y, f.z - u * s + lift * c, f.ry)
  }
  // the posts and lintel round an opening
  const casing = (color, f, u, y, w, h) => {
    for (const k of [-1, 1]) bar(color, f, u + k * (w / 2 + .045), y, .09, h, .13)
    bar(color, f, u, y + h, w + .26, .11, .16)
  }
  const win = (f, u, y, w, h, { lit = false, frame = TRIM, cross = true } = {}) => {
    panel(lit ? 'lit' : 'fixed', lit ? PAINT : GLASS, f, u, y, w, h, .045)
    casing(frame, f, u, y, w, h)
    bar(frame, f, u, y - .09, w + .3, .09, .2)
    if (!cross) return
    bar(frame, f, u, y, .06, h, .085)
    bar(frame, f, u, y + h * .58, w, .06, .085)
  }
  // a row of n windows spread over `span`; `lit` says which light up, `skip` leaves a gap (a door)
  const row = (f, n, span, y, w, h, { lit = i => i % 2 === 0, skip = -1, ...o } = {}) => {
    for (let i = 0; i < n; i++) if (i !== skip) win(f, -span / 2 + (i + .5) * span / n, y, w, h, { ...o, lit: lit(i) })
  }
  const door = (f, u, { w = .9, h = 1.7, color = DOOR, y = .1 } = {}) => {
    // (all face the front, +z)
    doors.push({ x: f.x + u, z: f.z, w })
    casing(TRIM, f, u, y, w, h)
    panel('fixed', color, f, u, y, w, h, .055)
    panel('lit', PAINT, f, u, y + h * .68, w * .5, h * .2, .07)
  }
  // the four walls of a w × d wing about (x, z)
  const faces = (w, d, x = 0, z = 0) => ({
    front: { x, z: z + d / 2, ry: 0, len: w }, back: { x, z: z - d / 2, ry: Math.PI, len: w },
    right: { x: x + w / 2, z, ry: Math.PI / 2, len: d }, left: { x: x - w / 2, z, ry: -Math.PI / 2, len: d },
  })
  // a pitched roof whose profile is [[z, y], …] from the front eave to the back one (y above `y`), its ridge `len`
  // long along x (turned by ry about (x, z)): slabs over it and, unless `ends` is false, wall-painted gable ends
  const roof = (profile, len, { x = 0, y = 0, z = 0, ry = 0, over = .28, ends = true, thick = .16 } = {}) => {
    const c = Math.cos(ry), s = Math.sin(ry)
    const at = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c]
    const L = len / 2 + over
    for (let i = 0; i < profile.length - 1; i++) {
      let [z0, y0] = profile[i], [z1, y1] = profile[i + 1]
      const l = Math.hypot(z1 - z0, y1 - y0), dz = (z1 - z0) / l, dy = (y1 - y0) / l
      // (the eaves hang over the walls)
      if (i === 0) { z0 -= dz * over; y0 -= dy * over }
      if (i === profile.length - 2) { z1 += dz * over; y1 += dy * over }
      // (lifted a little, clear of the gable ends)
      const a = y0 + .03, b = y1 + .03, A = a + thick, B = b + thick
      add('roof', poly([at(-L, A, z0), at(L, A, z0), at(L, B, z1), at(-L, B, z1)]), PAINT)
      add('roof', poly([at(-L, b, z1), at(L, b, z1), at(L, a, z0), at(-L, a, z0)]), SHADE)
      for (const [u, k] of [[-L, -1], [L, 1]]) {
        const face = [at(u, a, z0), at(u, b, z1), at(u, B, z1), at(u, A, z0)]
        add('roof', poly(k > 0 ? face : face.reverse()), SHADE)
      }
      for (const [w, h] of [...(i === 0 ? [[z0, a]] : []), ...(i === profile.length - 2 ? [[z1, b]] : [])]) {
        const face = [at(-L, h, w), at(L, h, w), at(L, h + thick, w), at(-L, h + thick, w)]
        add('roof', poly(w === z0 ? face : face.reverse()), SHADE)
      }
    }
    if (!ends) return
    for (const k of [-1, 1]) {
      const face = profile.map(([w, v]) => at(k * len / 2, v, w))
      add('wall', poly(k > 0 ? face.reverse() : face), PAINT)
    }
  }
  const gableRoof = (len, depth, y, rise, o = {}) => roof([[depth / 2, 0], [0, rise], [-depth / 2, 0]], len, { y, ...o })
  // two pitches a side: steep below, flat above
  const brokenRoof = (len, depth, y, rise, o = {}) => roof(
    [[depth / 2, 0], [depth * .34, rise * .66], [0, rise], [-depth * .34, rise * .66], [-depth / 2, 0]], len, { y, ...o })
  const hipRoof = (w, d, y, rise, { x = 0, z = 0, over = .3 } = {}) => {
    const W = w / 2 + over, D = d / 2 + over, R = Math.max(0, W - D), t = y + rise
    const A = [x - W, y, z + D], B = [x + W, y, z + D], C = [x + W, y, z - D], E = [x - W, y, z - D]
    const P = [x - R, t, z], Q = [x + R, t, z]
    for (const f of [[A, B, Q, P], [B, C, Q], [C, E, P, Q], [E, A, P]]) add('roof', poly(f), PAINT)
    add('roof', poly([E, C, B, A]), SHADE)
  }
  const flatRoof = (w, d, y, { x = 0, z = 0 } = {}) => {
    block('wall', SHADE, w + .06, .34, d + .06, x, y, z)
    block('roof', PAINT, w - .3, .05, d - .3, x, y + .34, z)
  }
  const chimney = (x, y, z, h = 1.2) => {
    block('fixed', STACK, .6, h, .6, x, y, z)
    block('fixed', CAP, .76, .14, .76, x, y + h, z)
    flue(x, y + h + .14, z)
  }
  const corners = (w, d, top, x = 0, z = 0) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) block('trim', TRIM, .2, top - .3, .2, x + sx * w / 2, .3, z + sz * d / 2)
  }
  // standing boards (timber) or courses (brick) on a wing
  const boards = (f, w, y, h, step = .55) => {
    for (let u = -w / 2 + step; u < w / 2 - .2; u += step) panel('trim', 0xd8d0bd, f, u, y, .04, h, .01)
  }
  const courses = (f, w, y, h, step = .42) => {
    for (let v = y + step; v < y + h; v += step) panel('trim', 0xd5cbb8, f, 0, v, w, .035, .01)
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
      block('trim', TRIM, .11, h - .3, .11, x, .3, front)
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
    put(METAL, w, .06, .1, d - .04, y + .86)
    for (const k of [-1, 1]) put(CONCRETE, .08, .9, d, d / 2, y + .14, k * (w / 2 - .04))
  }
  // a handrail on a flight's side at x, from the landing's edge (z, top) down its first n steps
  const handrail = (x, z, top, n) => {
    const high = .75, run = n * TREAD, drop = n * RISE
    block('fixed', TRIM, .08, high, .08, x, top, z - .04)
    block('fixed', TRIM, .08, high, .08, x, top - drop, z + run - .04)
    const bar = box(.07, .07, Math.hypot(run, drop)).center().rotateX(Math.atan2(drop, run))
    add('fixed', bar, TRIM, { x, y: top + high - drop / 2 - .03, z: z - .04 + run / 2 })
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
      const top = deck?.top ?? .1, color = deck ? DECK : CONCRETE, front = deck?.z1 ?? door.z + .55
      // a stone base with a board or slab on top, its nose a little over the front
      const step = (y, z0, z1) => {
        block('fixed', PLINTH, w, y - .07 + SKIRT, z1 - z0, door.x, -SKIRT, (z0 + z1) / 2)
        block('fixed', color, w + .08, .07, z1 - z0 + .03, door.x, y - .07, (z0 + z1) / 2 + .015)
      }
      if (!deck) step(top, door.z, front)
      let z = front, n = 0
      for (let y = top - RISE; y > -SKIRT + .08; y -= RISE, z += TREAD, n++) step(y, z, z + TREAD)
      for (const k of [-1, 1]) handrail(door.x + k * (w / 2 - .02), front, top, Math.min(3, n))
      flights.push({ x: door.x, z0: front, z1: z, top })
    }
  }
  return { out, stacks, balconies, flights, stairs, flue, casing, add, block, walls, panel, win, row, door, faces, roof, gableRoof, brokenRoof, hipRoof, flatRoof, chimney, corners, boards, courses, porch, balcony, ramp }
}

// every style's builder, at its nominal size (w, d, h)
const BUILD = {
  stuga(k, { w, d, h }) {
    k.walls(w, d, h)
    const f = k.faces(w, d)
    k.gableRoof(w, d, h, 1.3, { over: .4 })
    k.door(f.front, -.9, { w: .75 })
    k.win(f.front, .8, .9, 1.1, .9, { lit: true })
    k.win(f.right, 0, .95, .9, .8)
    k.win(f.left, 0, .95, .9, .8)
    k.win(f.back, 0, .95, 1, .8, { lit: true })
    k.boards(f.front, w, .35, h - .4, .42)
    k.corners(w, d, h)
    k.block('fixed', DECK, w * .8, .22, .9, 0, 0, d / 2 + .45)
    k.chimney(1.2, h + .5, -.5, 1.1)
  },
  aframe(k, { w, d, h }) {
    k.walls(w, d, h)
    // (the roof comes down to the low walls: its ridge front to back)
    const rise = 4.6
    k.gableRoof(d, w, h, rise, { ry: Math.PI / 2, over: .35, thick: .2 })
    const front = { x: 0, z: d / 2, ry: 0 }, back = { x: 0, z: -d / 2, ry: Math.PI }
    k.door(front, -.7, { w: .8 })
    k.win(front, .7, .35, 1.1, 1.5, { lit: true })
    k.win(front, 0, 2.35, 1.5, 1, { lit: true })
    k.win(back, 0, .6, 1.6, 1.2)
    k.win(back, 0, 2.4, 1, .8)
    k.block('fixed', DECK, w, .25, 1.3, 0, 0, d / 2 + .65)
    k.chimney(.9, 3, -1, 1.5)
  },
  frontman(k, { w, d, h }) {
    k.walls(w, d, h)
    // (the gable to the street, the upper floor under it)
    k.gableRoof(d, w, h, 2.3, { ry: Math.PI / 2 })
    const f = k.faces(w, d)
    k.door(f.front, -1.45)
    k.win(f.front, .9, .85, 1.6, 1.15, { lit: true })
    k.row(f.front, 2, w * .72, 2.5, .95, 1.05, { lit: i => i === 1 })
    k.win(f.front, 0, 4.25, .8, .8)
    for (const side of [f.right, f.left]) k.row(side, 2, d * .8, .95, .95, 1.05)
    k.row(f.back, 2, w * .75, .95, 1, 1.05, { lit: () => false })
    k.win(f.back, 0, 2.8, 1.3, 1, { lit: true })
    k.boards(f.front, w, .35, h - .35)
    k.corners(w, d, h)
    k.porch(f.front, -1.45, { w: 1.7, d: 1 })
    k.chimney(.5, h + 1.4, -.4, 1.5)
  },
  allmoge(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.9)
    const f = k.faces(w, d)
    k.row(f.front, 6, w * .92, .9, .9, 1.35, { skip: 2, lit: i => i === 0 || i === 4 })
    k.door(f.front, -w * .92 / 2 + 2.5 * w * .92 / 6, { w: 1, h: 1.9 })
    k.row(f.back, 5, w * .9, .9, .9, 1.35, { lit: i => i === 1 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .9, .9, 1.3, { lit: i => i === 0 })
      k.win(side, 0, h + .35, .7, .7)
    }
    k.porch(f.front, -w * .92 / 2 + 2.5 * w * .92 / 6, { w: 2, d: 1.1, h: 2.3 })
    k.boards(f.front, w, .35, h - .4)
    k.boards(f.back, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4, h + 1.2, 0, 1.4)
    k.chimney(2.4, h + 1.2, 0, 1.4)
  },
  mansard(k, { w, d, h }) {
    k.walls(w, d, h)
    k.brokenRoof(w, d, h, 2.7)
    const f = k.faces(w, d)
    k.row(f.front, 5, w * .9, .9, .85, 1.4, { skip: 2, lit: i => i % 3 === 0 })
    k.door(f.front, 0, { w: 1.1, h: 2 })
    k.row(f.back, 5, w * .9, .9, .85, 1.4, { lit: i => i === 3 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .9, .85, 1.4)
      k.win(side, 0, h + .4, 1.1, 1, { lit: true })
    }
    // dormers in the steep lower pitch
    for (const x of [-w * .26, w * .26]) {
      k.block('wall', PAINT, 1.1, 1.1, .9, x, h + .35, d / 2 - .5)
      k.gableRoof(.9, 1.1, h + 1.45, .5, { x, z: d / 2 - .5, ry: Math.PI / 2, over: .12, thick: .09 })
      k.win({ x, z: d / 2 - .05, ry: 0 }, 0, h + .5, .65, .8, { lit: x < 0 })
    }
    k.block('fixed', CONCRETE, 1.9, .22, .8, 0, 0, d / 2 + .4)
    k.boards(f.front, w, .35, h - .4, .7)
    k.corners(w, d, h)
    k.chimney(-1.6, h + 1.8, 0, 1.3)
    k.chimney(1.6, h + 1.8, 0, 1.3)
  },
  gambrel(k, { w, d, h }) {
    k.walls(w, d, h)
    k.brokenRoof(w, d, h, 2.9, { over: .35 })
    const f = k.faces(w, d)
    k.row(f.front, 3, w * .88, .85, 1.05, 1.2, { skip: 0, lit: i => i === 1 })
    k.door(f.front, -w * .29)
    k.row(f.back, 3, w * .88, .85, 1.05, 1.2, { lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .75, .85, .95, 1.2)
      k.row(side, 2, d * .5, h + .35, .8, .95, { lit: i => i === 1 })
    }
    k.porch(f.front, -w * .29, { w: 1.6, d: .9, h: 2.05, pitched: false })
    k.boards(f.right, d, .35, h - .35)
    k.boards(f.left, d, .35, h - .35)
    k.corners(w, d, h)
    k.chimney(1.3, h + 2, 0, 1.4)
  },
  jugend(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 2.7, { over: .4 })
    // a cross gable over the front, off the middle
    k.walls(2.9, .7, h, -1.1, d / 2 + .1)
    k.gableRoof(2.6, 2.9, h, 1.9, { x: -1.1, z: d / 2 - .85, ry: Math.PI / 2, over: .2 })
    const f = k.faces(w, d), gf = { x: -1.1, z: d / 2 + .45, ry: 0 }
    k.win(gf, 0, .9, 1.7, 1.45, { lit: true })
    k.win(gf, 0, 2.9, 1.5, 1.1)
    k.win(gf, 0, h + .45, .65, .65, { lit: true })
    k.door(f.front, 1.3, { w: 1, h: 1.9 })
    k.win(f.front, 1.3, 2.85, .8, 1.2, { lit: true })
    for (const side of [f.right, f.left]) for (const y of [.9, 2.9]) k.row(side, 2, d * .75, y, .85, 1.2, { lit: i => y > 2 && i === 0 })
    k.row(f.back, 3, w * .85, .9, .95, 1.25, { lit: i => i === 2 })
    k.row(f.back, 3, w * .85, 2.9, .95, 1.1, { lit: i => i === 0 })
    // the corner tower and its spire
    const tx = w / 2 - .2, tz = d / 2 - .2, th = h + 1.7
    k.add('wall', cyl(1.15, 1.15, th + SKIRT, 8), PAINT, { x: tx, y: -SKIRT, z: tz })
    k.add('fixed', cyl(1.22, 1.22, SKIRT + .34, 8), PLINTH, { x: tx, y: -SKIRT, z: tz })
    k.add('roof', cone(1.5, 2.6, 8), PAINT, { x: tx, y: th, z: tz })
    k.add('fixed', cyl(.03, .03, .8, 5), METAL, { x: tx, y: th + 2.45, z: tz })
    k.add('trim', cyl(1.24, 1.24, .14, 8), TRIM, { x: tx, y: th - .14, z: tz })
    for (const a of [0, Math.PI / 2]) {
      const tf = { x: tx + Math.sin(a) * 1.07, z: tz + Math.cos(a) * 1.07, ry: a }
      k.win(tf, 0, 1, .6, 1.1)
      k.win(tf, 0, 3.1, .6, 1.1, { lit: true })
      k.win(tf, 0, h + .4, .55, .8, { lit: a === 0 })
    }
    k.porch(f.front, .9, { w: 1.5, d: 1, h: 2.2 })
    k.chimney(-1.8, h + 1.7, -.8, 1.6)
  },
  empire(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 1.8)
    k.block('trim', TRIM, w + .18, .18, d + .18, 0, h - .16, 0)
    const f = k.faces(w, d)
    k.row(f.front, 5, w * .9, .9, .95, 1.75, { skip: 2, lit: i => i < 2, cross: true })
    k.door(f.front, 0, { w: 1.2, h: 2.25 })
    k.row(f.back, 5, w * .9, .9, .95, 1.75, { lit: i => i === 3 })
    for (const side of [f.right, f.left]) k.row(side, 3, d * .9, .9, .8, 1.75, { lit: i => i === 1 })
    // a frontispiece over the door
    k.gableRoof(1, 2.6, h, .9, { z: d / 2 - .45, ry: Math.PI / 2, over: .12 })
    for (const u of [-w * .45, -w * .12, w * .12, w * .45]) k.panel('trim', TRIM, f.front, u, .34, .24, h - .45, .04)
    k.block('fixed', CONCRETE, 1.8, .22, .7, 0, 0, d / 2 + .35)
    k.corners(w, d, h)
    k.chimney(-2.2, h + 1.1, 0, 1.3)
    k.chimney(2.2, h + 1.1, 0, 1.3)
  },
  bungalow(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.15, { over: .55 })
    const f = k.faces(w, d), dark = { frame: 0x5a4636, cross: false }
    k.win(f.front, -2.7, .55, 3, 1.55, { ...dark, lit: true })
    k.door(f.front, .1, { color: 0x6b4a32 })
    k.row({ ...f.front, x: 2.9 }, 2, 3.2, 1.25, 1.15, .85, { ...dark, lit: i => i === 0 })
    k.row(f.back, 3, w * .85, .8, 1.7, 1.3, { ...dark, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, 0, 1.1, 1.3, .95, { ...dark })
    for (const x of [-4.2, -3.2, -2.2, -1.2]) k.panel('trim', 0x5a4636, f.front, x + .05, .55, .08, 1.55, .08)
    for (const side of Object.values(f)) k.courses(side, side.len, .34, h - .4)
    k.block('fixed', CONCRETE, 1.7, .18, 1, .1, 0, d / 2 + .5)
    k.block('fixed', STACK, 1.3, h + 1.7, .7, 1.8, 0, -.6)
    k.block('fixed', CAP, 1.45, .14, .85, 1.8, h + 1.7, -.6)
    k.flue(1.8, h + 1.84, -.6)
  },
  lhouse(k, { w, d, h }) {
    // the living wing along the back and the bedroom wing coming forward, a garage door in its end
    const bd = d * .62, bz = -(d - bd) / 2, ww = w * .42, wx = (w - ww) / 2, wd = d - bd, wz = bd / 2
    k.walls(w, bd, h, 0, bz)
    k.walls(ww, wd, h, wx, wz)
    k.gableRoof(w, bd, h, 1.5, { z: bz, over: .4 })
    k.gableRoof(d - bd / 2, ww, h, 1.2, { x: wx, z: (d / 2 - (d / 2 - bd / 2)) / 2, ry: Math.PI / 2, over: .3 })
    const back = k.faces(w, bd, 0, bz), wing = k.faces(ww, wd, wx, wz)
    k.win(back.front, -w / 2 + 1.3, .8, 1.5, 1.2, { lit: true })
    k.door(back.front, -w / 2 + 3.2, { color: 0x2f4a55 })
    k.panel('fixed', 0xd9d5cc, wing.front, 0, .1, ww * .8, 1.9, .04)
    for (let v = .5; v < 1.9; v += .38) k.panel('trim', 0x9a968d, wing.front, 0, v, ww * .8, .04, .06)
    k.ramp(wx, wing.front.z, ww * .8)
    k.win(wing.left, 0, .9, 1.1, 1.1)
    k.win(wing.right, 0, .9, 1.1, 1.1, { lit: true })
    k.row(back.back, 4, w * .9, .8, 1.3, 1.2, { lit: i => i === 2 })
    for (const side of [back.left, back.right]) k.win(side, 0, .9, 1.3, 1.1, { lit: side === back.left })
    k.courses(back.back, w, .34, h - .4)
    k.courses(back.front, w, .34, h - .4)
    k.chimney(-.9, h + .7, bz, 1.4)
  },
  funkis(k, { w, d, h }) {
    k.walls(w, d, h)
    k.flatRoof(w, d, h)
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    k.win(f.front, 1.2, .4, 2.6, 1.8, { ...black, lit: true })
    k.door(f.front, -2.1, { color: 0x2f3436 })
    k.win(f.front, 1.6, 2.9, 1.8, 1.5, { ...black })
    k.win(f.front, -1.5, 3.1, 2, .8, { ...black, lit: true })
    k.win(f.back, -1.2, .4, 2.4, 1.8, { ...black })
    k.row(f.back, 3, w * .85, 3, 1.1, 1.2, { ...black, lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.win(side, -.9, 1, 1.2, 1.1, { ...black })
      k.win(side, .9, 2.8, .7, 1.7, { ...black, lit: side === f.right })
    }
    // a timber-clad bay by the door and a balcony over the big window
    k.panel('fixed', TIMBER_PANEL, f.front, -2.1, 1.95, 1.7, h - 2.1, .03)
    k.balcony(f.front, 1.4, 2.6, 2.6, { d: .8, panel: 0x5c6a72 })
    k.block('fixed', METAL, 1.6, .1, .8, -2.1, 2, d / 2 + .4)
    k.block('fixed', METAL, .5, .5, .5, -1.6, h + .34, -1)
    k.flue(-1.6, h + .84, -1)
  },
  pulpet(k, { w, d, h }) {
    k.walls(w, d, h)
    // one pitch, high at the front
    const rise = 1.7
    k.roof([[d / 2, rise], [-d / 2, 0]], w, { y: h, over: .45, ends: false })
    for (const x of [-w / 2, w / 2]) {
      const face = [[x, h, d / 2], [x, h, -d / 2], [x, h + rise, d / 2]]
      k.add('wall', poly(x > 0 ? face : face.reverse()), PAINT)
    }
    k.add('wall', poly([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h + rise, d / 2], [-w / 2, h + rise, d / 2]]), PAINT)
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    for (const [u, lit] of [[.3, true], [1.4, true], [2.5, false]]) {
      k.win(f.front, u, .35, .85, 2.2, { ...black, lit })
      k.win(f.front, u, 3, .85, 1.4, { ...black, lit: !lit })
    }
    k.door(f.front, -1.7, { color: 0xb8894e, h: 2 })
    k.win(f.front, -2.7, 1.1, .5, 1.3, { ...black })
    k.row(f.back, 3, w * .85, 1.1, 1.2, 1, { ...black, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, .4, 1, 1.4, 1.2, { ...black, lit: side === f.left })
    k.boards(f.front, w, .35, h + rise - .5, .36)
    k.block('fixed', DECK, 3.6, .22, 1.4, 1.4, 0, d / 2 + .7)
    k.block('fixed', METAL, 2, .12, .9, -1.7, 2.3, d / 2 + .45)
    k.add('fixed', cyl(.16, .16, 1.8, 8), METAL, { x: -1.2, y: h, z: -1 })
    k.flue(-1.2, h + 1.8, -1)
  },
  nordic(k, { w, d, h }) {
    k.walls(w, d, h)
    // (a steep roof without eaves)
    k.gableRoof(w, d, h, 2.5, { over: .05 })
    const f = k.faces(w, d), black = { frame: 0x1c1d1e, cross: false }
    // the glazed gable
    for (const side of [f.right]) {
      k.row(side, 3, d * .8, .3, 1, 2.9, { ...black, lit: i => i < 2 })
      k.win(side, 0, h + .25, 1.3, 1, { ...black, lit: true })
    }
    k.win(f.left, 0, 1, 1.2, 1.2, { ...black })
    k.win(f.left, 0, h + .3, .9, .9, { ...black })
    k.row(f.front, 3, w * .85, 1, .8, 1.7, { ...black, skip: 0, lit: i => i === 2 })
    k.door(f.front, -w * .28, { color: 0xb8894e, h: 2.1 })
    k.row(f.back, 4, w * .9, 1.5, .9, .9, { ...black, lit: i => i === 0 })
    k.boards(f.front, w, .35, h - .4, .34)
    k.boards(f.back, w, .35, h - .4, .34)
    k.block('fixed', DECK, 1.6, .25, d + .4, w / 2 + .8, 0, 0)
    k.add('fixed', cyl(.15, .15, 1.4, 8), METAL, { x: -1, y: h + 1.6, z: -.5 })
    k.flue(-1, h + 3, -.5)
  },
  parhus(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.7)
    const f = k.faces(w, d)
    for (const s of [-1, 1]) {
      k.door(f.front, s * .85, { color: s < 0 ? 0x2f4a55 : 0x7a2e24 })
      k.porch(f.front, s * .85, { w: 1.4, d: .85, h: 2.05, pitched: false })
      k.win(f.front, s * 2.3, .85, 1, 1.25, { lit: s < 0 })
      k.win(f.front, s * 3.9, .85, 1, 1.25, { lit: s > 0 })
      // a gable dormer a side
      k.block('wall', PAINT, 1.8, 1.2, 1.2, s * 2.7, h + .2, d / 2 - .75)
      k.gableRoof(1.2, 1.8, h + 1.4, .7, { x: s * 2.7, z: d / 2 - .75, ry: Math.PI / 2, over: .15, thick: .1 })
      k.win({ x: s * 2.7, z: d / 2 - .1, ry: 0 }, 0, h + .4, 1, .85, { lit: s < 0 })
    }
    k.row(f.back, 6, w * .92, .85, 1, 1.25, { lit: i => i === 1 || i === 4 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .85, .9, 1.2)
      k.win(side, 0, h + .3, .7, .7)
    }
    // the party wall, seen in the trim
    k.panel('trim', TRIM, f.front, 0, .34, .16, h - .34, .03)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    for (const x of [-1, 1]) k.chimney(x * 1.1, h + 1, -.3, 1.2)
  },
  radhus(k, { w, d, h }) {
    // three homes in a row, the middle one forward
    const u = w / 3
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * u, z = i === 1 ? .5 : -.2, paint = i === 1 ? SHADE : PAINT, high = i === 1 ? h + .25 : h
      k.walls(u, d, high, x, z, paint)
      k.gableRoof(u, d, high, 1.5, { x, z, over: .12 })
      const f = k.faces(u, d, x, z)
      k.door(f.front, -u * .28, { color: [0x2f4a55, 0x7a2e24, 0x36543c][i] })
      k.block('roof', PAINT, 1.3, .1, .75, x - u * .28, 2, f.front.z + .35)
      k.win(f.front, u * .2, .7, 1.7, 1.3, { lit: i === 0 })
      k.row(f.front, 2, u * .8, 2.35, .95, .95, { lit: j => (i + j) % 2 === 0 })
      k.row(f.back, 2, u * .85, .6, 1.4, 1.45, { lit: j => i === 2 && j === 0 })
      k.row(f.back, 2, u * .8, 2.35, .95, .95, { lit: j => i === 1 && j === 1 })
      k.block('fixed', 0x8a6a4c, .1, 1.1, 1.1, x + u / 2, 0, f.front.z + .55)
      k.chimney(x + u * .25, high + .9, z, .95)
    }
    for (const [x, side] of [[-w / 2, -1], [w / 2, 1]]) {
      const f = { x, z: -.2, ry: side * Math.PI / 2 }
      k.row(f, 2, d * .7, .85, .9, 1.1, { lit: i => i === 0 })
      k.win(f, 0, 2.4, .9, .9)
    }
  },
  walkup(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 1.9, { over: .45 })
    const f = k.faces(w, d)
    for (const y of [.8, 3.3]) {
      k.row(f.front, 4, w * .92, y, .95, 1.3, { skip: -1, lit: i => (i + (y > 2 ? 1 : 0)) % 3 === 0 })
      k.row(f.back, 4, w * .92, y, .95, 1.3, { lit: i => (i + (y > 2 ? 0 : 2)) % 3 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .8, y, .9, 1.3, { lit: i => y > 2 && i === 0 })
    }
    // a veranda tower over the entrance: two floors of glazing under its own gable
    k.walls(2.6, 1.2, h, 0, d / 2 + .5, SHADE)
    k.gableRoof(1.6, 2.6, h, 1.1, { z: d / 2 + .35, ry: Math.PI / 2, over: .18 })
    const v = { x: 0, z: d / 2 + 1.1, ry: 0 }
    k.door(v, 0, { w: 1.1, h: 1.9 })
    k.row(v, 3, 2.4, 2.85, .6, 1.8, { lit: () => true })
    k.win({ x: 1.3, z: d / 2 + .5, ry: Math.PI / 2 }, 0, 2.85, .8, 1.8, { lit: true })
    k.win({ x: -1.3, z: d / 2 + .5, ry: -Math.PI / 2 }, 0, 2.85, .8, 1.8)
    k.block('fixed', CONCRETE, 2.2, .2, .7, 0, 0, d / 2 + 1.45)
    k.block('trim', TRIM, w + .14, .14, d + .14, 0, 2.6, 0)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4, h + 1, 0, 1.3)
    k.chimney(2.4, h + 1, 0, 1.3)
  },
  lamell(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.5, { over: .4 })
    const f = k.faces(w, d), white = { frame: 0xeeece6, cross: false }
    const floor = i => .7 + i * 2.35
    for (let n = 0; n < 3; n++) {
      const y = floor(n)
      // two stairwells, balconies between them
      k.row(f.front, 6, w * .94, y, 1.15, 1.2, { ...white, lit: i => (i * 2 + n) % 5 < 2 })
      k.row(f.back, 6, w * .94, y, 1.15, 1.2, { ...white, lit: i => (i + n * 3) % 4 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .7, y, .9, 1.2, { ...white, lit: i => (i + n) % 3 === 0 })
      if (n) for (const u of [-w * .39, 0, w * .39]) k.balcony(f.back, u, y - .55, 2.1, { panel: 0xd8d4ca })
    }
    for (const u of [-w * .235, w * .235]) {
      k.panel('fixed', CONCRETE, f.front, u, .1, 1.5, h - .4, .06)
      k.door({ ...f.front, z: f.front.z + .08 }, u, { w: 1.1, h: 1.9, color: 0x3b4a56 })
      for (const n of [1, 2]) k.win({ ...f.front, z: f.front.z + .08 }, u, floor(n) - .2, .7, 1.4, { ...white, lit: true })
      k.block('fixed', METAL, 1.9, .14, 1, u, 2.15, d / 2 + .5)
    }
    for (const side of Object.values(f)) k.courses(side, side.len, .34, h - .4, .62)
    for (const x of [-4, 0, 4]) k.chimney(x, h + .9, -.3, 1)
  },
  punkt(k, { w, d, h }) {
    k.walls(w, d, h)
    k.flatRoof(w, d, h)
    const f = k.faces(w, d), white = { frame: 0xeeece6, cross: false }
    for (let n = 0; n < 5; n++) {
      const y = .8 + n * 2.4
      for (const [i, side] of [f.front, f.right, f.back, f.left].entries()) {
        k.win(side, -2.5, y, 1.3, 1.25, { ...white, lit: (n + i * 2) % 5 < 2 })
        if (!(i === 0 && n === 0)) k.win(side, 0, y, 1, 1.25, { ...white, lit: (n * 2 + i) % 7 === 0 })
        k.win(side, 2.3, y, 1.3, 1.25, { ...white, lit: (n + i) % 4 === 0 })
        if (n) k.balcony(side, 2.3, y - .65, 2.6, { d: .75, panel: 0x6c7d86 })
      }
    }
    k.door(f.front, 0, { w: 1.4, h: 2, color: 0x3b4a56 })
    k.block('fixed', METAL, 2.4, .14, 1.1, 0, 2.3, d / 2 + .55)
    k.block('wall', SHADE, 2.6, 1.5, 2.6, -.8, h + .3, -.8)
    k.block('fixed', METAL, 2.8, .1, 2.8, -.8, h + 1.8, -.8)
    k.add('fixed', cyl(.05, .05, 2.2, 5), METAL, { x: 2, y: h + .3, z: 1.5 })
  },
  terrass(k, { w, d, h }) {
    // two full floors, and a smaller one set back on top with a terrace round it
    const low = h - 2.5, top = w * .66, deep = d * .72, x = -(w - top) / 2 + .3
    k.walls(w, d, low)
    k.flatRoof(w, d, low)
    k.block('wall', SHADE, top, 2.5, deep, x, low + .39, -.4)
    k.flatRoof(top, deep, low + 2.89, { x, z: -.4 })
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    for (let n = 0; n < 2; n++) {
      const y = .7 + n * 2.6
      k.row(f.front, 4, w * .94, y, 1.9, 1.6, { ...black, skip: n ? -1 : 1, lit: i => (i + n) % 3 === 0 })
      k.row(f.back, 5, w * .94, y, 1.3, 1.4, { ...black, lit: i => (i * 2 + n) % 5 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .75, y, 1.1, 1.4, { ...black, lit: i => (i + n) % 3 === 1 })
      if (n) for (const u of [-w * .352, w * .117, w * .352]) k.balcony(f.front, u, y - .5, 2.6, { d: .9, panel: 0x8fb0bb })
    }
    k.door(f.front, -w * .1175, { w: 1.3, h: 2.1, color: 0x3b4a56 })
    k.block('fixed', TIMBER_PANEL, 2, .14, 1, -w * .1175, 2.4, d / 2 + .5)
    const up = k.faces(top, deep, x, -.4)
    k.row(up.front, 3, top * .92, low + .6, 1.8, 1.9, { ...black, lit: i => i !== 1 })
    k.win(up.right, 0, low + .9, 2, 1.4, { ...black, lit: true })
    // the terrace's glass railing
    k.block('fixed', 0x8fb0bb, w - .3, .7, .08, 0, low + .39, d / 2 - .2)
    k.block('fixed', 0x8fb0bb, .08, .7, d - .4, w / 2 - .2, low + .39, 0)
    k.block('fixed', METAL, .9, .6, .9, x, h + .8, -.4)
  },
}
const TIMBER_PANEL = 0x9a6a40

// A single-car wing, shared across styles. The front sits proud of the plinth. An `open` one has its door rolled up
// and a car inside, its paint a part of its own (car)
export function garageGeos({ w, d, h }, open = false) {
  const k = kit(), front = k.faces(w, d).front
  if (open) openGarage(k, w, d, h)
  else k.walls(w, d, h)
  k.gableRoof(d, w, h, .86, { ry: Math.PI / 2, over: .22 })
  k.casing(TRIM, front, 0, 0, 2.94, 2.17)
  if (!open) {
    k.panel('fixed', METAL, front, 0, 0, 2.92, 2.16, .08)
    for (let i = 0; i < 5; i++) k.panel('fixed', 0xd9d5cc, front, 0, .04 + i * .42, 2.86, .395, .095)
    for (const x of [-.92, 0, .92]) {
      k.panel('fixed', GLASS, front, x, 1.37, .7, .24, .11)
      k.casing(TRIM, front, x, 1.37, .7, .24)
    }
    k.block('fixed', METAL, .34, .065, .08, 0, .64, d / 2 + .12)
  }
  k.ramp(0, d / 2, 3.1)
  return partsOf(k)
}

// the walls round an open door, the floor, and the car that stands in there, its back to the street
function openGarage(k, w, d, h) {
  const t = .16, gap = 2.94, jamb = (w - gap) / 2
  const wall = (ww, wd, x, z) => {
    k.block('wall', PAINT, ww, h + SKIRT, wd, x, -SKIRT, z)
    k.block('fixed', PLINTH, ww + .1, SKIRT + .34, wd + .1, x, -SKIRT, z)
  }
  wall(w, t, 0, -(d - t) / 2)
  for (const s of [-1, 1]) {
    wall(t, d - t, s * (w - t) / 2, t / 2)
    wall(jamb - t, t, s * (gap + jamb - t) / 2, (d - t) / 2)
  }
  k.block('wall', PAINT, gap, h - 2.17, t, 0, 2.17, (d - t) / 2)
  k.block('fixed', PLINTH, w - .1, SKIRT + .03, d - .1, 0, -SKIRT, 0)
  k.block('wall', SHADE, w - t, .06, d - t, 0, h - .06, 0)
  // (the door, rolled up under the lintel)
  k.block('fixed', 0xd9d5cc, gap - .04, .24, .1, 0, 1.93, d / 2 - .12)
  k.panel('lit', PAINT, { x: 0, z: -d / 2 + t, ry: 0 }, -.9, 1.7, .5, .16, .02)

  const x = 0, z = .5, y = .03
  k.block('car', PAINT, 1.55, .5, 3.3, x, y + .24, z)
  k.block('fixed', GLASS, 1.4, .42, 1.75, x, y + .74, z - .1)
  k.block('car', PAINT, 1.44, .09, 1.45, x, y + 1.16, z - .1)
  for (const s of [-1, 1]) {
    for (const along of [-1.05, 1.05]) {
      k.add('fixed', new THREE.CylinderGeometry(.3, .3, .2, 12).rotateZ(Math.PI / 2), 0x1c1c1e, { x: x + s * .72, y: y + .3, z: z + along })
    }
    k.block('fixed', 0xb02a22, .28, .14, .04, x + s * .55, y + .52, z + 1.66)
  }
  k.block('fixed', 0xe8e6de, .42, .12, .03, x, y + .4, z + 1.66)
}

// one style's geometry by part ({ wall, roof, fixed, lit, trim }), at its nominal size
export function homeGeos(name) {
  return partsOf(styled(name))
}

function styled(name) {
  const k = kit()
  BUILD[name](k, HOME_STYLES[name])
  k.stairs()
  return k
}

// one style's steps up to its front doors, at its nominal size: [{ x, z0, z1, top }], from the deck at z0 out to z1
export const homeSteps = name => styled(name).flights

function partsOf(k) {
  return Object.fromEntries(ALL_PARTS.filter(p => k.out[p].length).map(p => [p, merge(k.out[p])]))
}

// where one can stand on a style's balconies, at its nominal size: [{ x, y, z, ry }] (none on most styles)
export const homeBalconies = name => styled(name).balconies

// where one style's smoke comes out, at its nominal size: [[x, y, z], …] (none on some styles)
export function homeFlues(name) {
  const k = kit()
  BUILD[name](k, HOME_STYLES[name])
  return k.stacks
}

// the materials every style shares (made once; the lit windows registered for the night)
let _mats = null
export function homeMats() {
  if (!_mats) {
    const painted = () => standardMat({ vertexColors: true, roughness: .8 })
    const lit = standardMat({ color: GLASS, roughness: .25, metalness: .3, emissive: 0xffca72, emissiveIntensity: 0 })
    NIGHT_MATS.push([lit, 0, 1.05])
    sunGlass(lit)
    _mats = { wall: painted(), roof: standardMat({ vertexColors: true, roughness: .7 }), fixed: painted(), trim: painted(), lit }
  }
  return _mats
}
