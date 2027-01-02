// What the upgrades' places (farm.js, haulage.js, town.js, googol.js beside this) are built with: a yard of gravel that runs out
// into the grass, halls of profiled sheet, doors, windows, steel sections, hoses, straw bales, pallets, barrels and people.
// A paint says what it is made of too: [colour, a facade.js KIND, 'gloss' (painted or bare metal, plastic), 'glass' (a window one
// doesn't see in through), 'clear' (one does), 'lamp' or 'red' (lit at night)]. done() merges all of each into one mesh, so a place costs a handful of draw calls however much there
// is in it, tells the walker what is in the way (solid: firstperson.js meshFootprints), and darkens what is close to the ground.
// Sizes are the board's: a person is HUMAN_H (1.44) tall, a door about 1.8.
import * as THREE from 'three/webgpu'
import { MAT, NIGHT_MATS, ball, box, cyl, gable, merge, mesh, part, signMesh } from '../../../world/kit.js'
import { KIND, facade } from '../../../world/facade.js'
import { NASTE_BLUE } from '../../../world/refineryplan.js'
import { rng, smooth } from '../../../world/geo.js'
import { standardMat } from '../../../world/material.js'
import { person } from '../../people/person.js'
import { workerParts } from '../../people/worker.js'

// (the yard's top, over the ground; how deep it goes, for a slope)
export const TOP = .1
const SUNK = .9

export const C = {
  gravel: [0x8f8778, KIND.gravel], asphalt: [0x4b4e50, KIND.gravel], concrete: [0xa3a098, KIND.plaster], plaster: [0xe4dece, KIND.plaster], brick: [0x9a5342, KIND.brick],
  wood: [0x8b6440, KIND.clapboard], plank: [0xa98258, KIND.clapboard], tar: [0x4a3528, KIND.clapboard], pallet: [0xb08d5e, KIND.clapboard], log: [0x7d5836, KIND.clapboard],
  hay: [0xcfae5c, KIND.straw], tin: [0x565d61, 'gloss'], steel: [0x9aa2a6, 'gloss'], chrome: [0xd5dadd, 'gloss'], iron: [0x3b4145, 'gloss'], dark: [0x1f2224, 0], rubber: [0x232425, 0],
  white: [0xe9e7df, 'gloss'], red: [0xa23023, 'gloss'], green: [0x35603f, 'gloss'], blue: [0x2b5f97, 'gloss'], yellow: [0xdba32a, 'gloss'], orange: [0xd0661f, 'gloss'], brass: [0xb8923f, 'gloss'],
  glass: [0xffffff, 'glass'], clear: [0xffffff, 'clear'], lamp: [0xffffff, 'lamp'], tail: [0xffffff, 'red'],
}
const _c = new THREE.Color()
// a paint k times as light
export const tone = (c, k) => { const [hex, made] = Array.isArray(c) ? c : [c, 0]; return [_c.set(hex).multiplyScalar(k).getHex(), made] }

// ---------- shapes ----------
// a box with its edges taken off, base on y = 0: what machines are made of
export function bevel(w, h, d, r = .04) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01)
  const S = [w / 2, h / 2, d / 2], v = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mid = new THREE.Vector3()
  // (each face wound so that it looks away from the middle)
  const tri = (p, q, s) => {
    a.fromArray(p); b.fromArray(q); c.fromArray(s); mid.copy(a).add(b).add(c)
    const out = b.clone().sub(a).cross(c.clone().sub(a)).dot(mid) > 0
    v.push(...p, ...(out ? q : s), ...(out ? s : q))
  }
  const quad = (p, q, s, t) => { tri(p, q, s); tri(p, s, t) }
  // the corner (x, y, z signs) as it is on the face of axis k
  const at = (s, k) => s.map((u, i) => u * (i === k ? S[i] : S[i] - r))
  for (let k = 0; k < 3; k++) {
    const i = (k + 1) % 3, j = (k + 2) % 3
    for (const u of [-1, 1]) {
      const p = (m, n) => { const s = [0, 0, 0]; s[k] = u; s[i] = m; s[j] = n; return at(s, k) }
      quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1))
      // (the edges along axis k)
      for (const n of [-1, 1]) { const e = (q, f) => { const s = [0, 0, 0]; s[k] = q; s[i] = u; s[j] = n; return at(s, f) }; quad(e(-1, i), e(1, i), e(1, j), e(-1, j)) }
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g.translate(0, h / 2, 0)
}
// profiled sheet w wide and h high, facing +z, its ribs upright
export function ribbed(w, h, pitch = .42, depth = .06) {
  const n = Math.max(1, Math.round(w / pitch)), p = w / n, v = [], line = [[0, 0]]
  for (let i = 0; i < n; i++) for (const [u, z] of [[.34, 0], [.44, depth], [.9, depth], [1, 0]]) line.push([(i + u) * p, z])
  for (let i = 1; i < line.length; i++) {
    const [a, za] = line[i - 1], [b, zb] = line[i], x = a - w / 2, X = b - w / 2
    v.push(x, 0, za, X, 0, zb, X, h, zb, x, 0, za, X, h, zb, x, h, za)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
// a turned shape: [[radius, y], …] from the bottom up
export const turned = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg)
export const ring = (r, tube, seg = 18, sides = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, sides, seg, arc)
const UP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _d = new THREE.Vector3()
const V = p => new THREE.Vector3(...p)
// geo, standing on the origin along +y, laid from a towards b
function laid(geo, a, b) { _d.copy(V(b)).sub(V(a)).normalize(); return geo.applyQuaternion(_q.setFromUnitVectors(UP, _d)).translate(...a) }

const noise = (x, z) => Math.sin(x * 1.7 + Math.sin(z * 1.3) * 1.4) * .5 + Math.sin(z * 2.3 - x * .8 + 1) * .3 + Math.sin(x * 4.7 + z * 3.9) * .2

// ---------- a place being built ----------
// (seed: what lies about differs from place to place, and is the same each time)
export function yard(w, d, seed = 1) {
  const R = rng(seed * 7919 + 13), lists = new Map(), solids = [], extra = [], grounds = []
  const list = key => lists.get(key) ?? lists.set(key, []).get(key)
  // a coloured part: into the mesh its paint belongs to
  function keep(g, made, grime = true) {
    const key = typeof made === 'string' ? made : 'rough', n = g.attributes.position.count
    if (key === 'rough') g.setAttribute('facade', new THREE.BufferAttribute(new Float32Array(n).fill(made || 0), 1))
    // (dirt and the shade near the ground)
    if (grime && (key === 'rough' || key === 'gloss')) {
      const P = g.attributes.position, K = g.attributes.color
      for (let i = 0; i < n; i++) { const k = .74 + .26 * smooth(TOP - .1, 1.5, P.getY(i)); K.setXYZ(i, K.getX(i) * k, K.getY(i) * k, K.getZ(i) * k) }
    }
    list(key).push(g)
    return g
  }
  const add = (geo, paint, at) => { const [hex, made] = Array.isArray(paint) ? paint : [paint, 0]; return keep(part(geo, hex, at), made) }
  // (parts coloured elsewhere)
  const put = (parts, x = 0, y = TOP, z = 0, ry = 0, s = 1) => { for (const p of parts) { const g = p.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); keep((g.index ? g.toNonIndexed() : g).scale(s, s, s).rotateY(ry).translate(x, y, z), 0, false) } }
  const b = (c, x, y, z, w, h, d, at) => add(box(w, h, d), c, { x, y, z, ...at })
  const bb = (c, x, y, z, w, h, d, r = .04, at) => add(bevel(w, h, d, r), c, { x, y, z, ...at })
  const tube = (c, x, y, z, r, h, seg = 14, at) => add(cyl(r, r, h, seg), c, { x, y, z, ...at })
  const rod = (c, p, q, r = .04, seg = 7) => add(laid(cyl(r, r, V(p).distanceTo(V(q)), seg), p, q), c)
  // a pipe or a hose through pts, its bends rounded; sag: a hose hangs so much between its first and last
  const pipe = (c, pts, r = .05, { smooth: soft = false, n = pts.length * 5, seg = 7 } = {}) => {
    if (soft) return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, seg), c)
    for (let i = 1; i < pts.length; i++) rod(c, pts[i - 1], pts[i], r, seg)
    for (const p of pts.slice(1, -1)) add(ball(r * 1.12, 1), c, { x: p[0], y: p[1], z: p[2] })
  }
  // a rolled steel section from p to q, h deep (upright where it lies down) and w wide
  const beam = (c, p, q, h = .3, w = .2, t = .04, turn = false) => {
    const l = V(p).distanceTo(V(q)), z = Math.abs(q[2] - p[2]) > Math.abs(q[0] - p[0]) + 1e-6
    for (const g of [box(t, l, w).translate(-h / 2 + t / 2, 0, 0), box(t, l, w).translate(h / 2 - t / 2, 0, 0), box(h - t * 2, l, t)]) add(laid(z !== turn ? g.rotateY(Math.PI / 2) : g, p, q), c)
  }
  const bolts = (c, pts, r = .035, h = .04, at = {}) => { for (const [x, y, z] of pts) add(new THREE.CylinderGeometry(r, r, h, 6), c, { x, y, z, ...at }) }
  // what is in the way of who walks there: and the ground is darker close to it
  const solid = (x, z, w, d, a = 0) => { solids.push({ x, z, w, d, a }) }

  // a face of a wall: u along it, y up, o out from it, where it stands at (x, z) facing ry (0: +z)
  function face(x, z, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (u, y, o) => [x + u * c + o * s, y, z - u * s + o * c]
    const on = (geo, paint, u, y, o = 0) => { const [X, Y, Z] = at(u, y, o); return add(geo, paint, { x: X, y: Y, z: Z, ry }) }
    const fb = (c, u, y, o, w, h, d = .06) => on(box(w, h, d), c, u, y, o)
    const F = {
      on, at, b: fb,
      // a window, its sill at y: a frame set into the wall with a ledge under it; bars: [upright, lying]
      win(u, y, w, h, { frame = C.white, bars = [1, 0], ledge = true, head = false } = {}) {
        const f = .07
        for (const k of [-1, 1]) fb(frame, u + k * (w / 2 + f / 2), y - f, .04, f, h + f * 2, .12)
        fb(frame, u, y - f, .04, w, f, .12); fb(frame, u, y + h, .04, w, f, .12)
        on(box(w, h, .03), C.glass, u, y, .015)
        for (let i = 1; i <= bars[0]; i++) fb(frame, u - w / 2 + w * i / (bars[0] + 1), y, .05, .045, h, .05)
        for (let i = 1; i <= bars[1]; i++) fb(frame, u, y + h * i / (bars[1] + 1) - .02, .05, w, .045, .05)
        if (ledge) on(box(w + f * 4, .04, .2).rotateX(.12), C.tin, u, y - f - .035, .1)
        if (head) fb(frame, u, y + h + f, .06, w + .3, .12, .16)
      },
      // a door, its foot at y
      door(u, y, { w = .85, h = 1.75, c = C.tar, frame = C.white, pane = true, step = true } = {}) {
        for (const k of [-1, 1]) fb(frame, u + k * (w / 2 + .045), y, .04, .09, h + .09, .14)
        fb(frame, u, y + h, .04, w, .09, .14); fb(c, u, y, .02, w, h, .06)
        for (const q of [.14, pane ? .5 : .55]) if (!(pane && q === .5)) fb(tone(c, 1.16), u, y + h * q, .055, w * .7, h * .3, .02)
        if (pane) { fb(frame, u, y + h * .55, .055, w * .66, h * .36, .03); on(box(w * .56, h * .32, .03), C.glass, u, y + h * .57, .065) }
        on(ball(.035, 1), C.brass, u + w * .38, y + h * .48, .1); on(box(.03, .12, .02), C.brass, u + w * .38, y + h * .44, .06)
        if (step) { fb(C.concrete, u, y - .16, .36, w + .5, .14, .7); fb(C.dark, u, y - .02, .36, w * .8, .025, .4) }
      },
      // a sectional door, shut: lines of plate, a row of panes, its rails
      plates(u, y, w, h, c = C.white, { frame = C.tin, panes = true, n = Math.round(h / .62) } = {}) {
        for (const k of [-1, 1]) fb(frame, u + k * (w / 2 + .08), y, .06, .16, h + .16, .16)
        fb(frame, u, y + h, .06, w, .16, .16)
        const e = h / n
        for (let i = 0; i < n; i++) {
          on(bevel(w, e - .03, .08, .03), c, u, y + i * e + .015, .07)
          if (panes && i === Math.floor(n * .55)) { const m = Math.max(2, Math.round(w / .9)); for (let j = 0; j < m; j++) { const q = u + (j - (m - 1) / 2) * w / m; fb(C.dark, q, y + i * e + e * .2, .1, w / m * .72, e * .6, .03); on(box(w / m * .62, e * .46, .02), C.glass, q, y + i * e + e * .27, .12) } }
        }
        fb(C.rubber, u, y - .02, .07, w, .06, .1); fb(C.iron, u, y + e * 1.1, .13, .3, .05, .06)
      },
      // the frame of an opening one sees into
      opening(u, y, w, h, c = C.tin) { for (const k of [-1, 1]) fb(c, u + k * (w / 2 + .09), y, .05, .18, h + .18, .24); fb(c, u, y + h, .05, w, .18, .24) },
      // a lamp on a bent arm, lit at night
      lamp(u, y, { reach = .5, c = C.iron } = {}) {
        const [x0, y0, z0] = at(u, y, 0), [x1, , z1] = at(u, y, reach)
        pipe(c, [[x0, y0, z0], [x0 + (x1 - x0) * .3, y0 + .22, z0 + (z1 - z0) * .3], [x1, y0 + .2, z1]], .025)
        on(turned([[.02, .2], [.05, .17], [.19, .04], [.2, 0]], 12), c, u, y, reach); on(turned([[.19, 0], [.05, .16]], 12).scale(-1, 1, 1), C.white, u, y, reach)
        on(ball(.075, 1), C.lamp, u, y + .05, reach)
      },
      // a board with text on a tin back
      sign(text, u, y, o, w, h, opts = {}) {
        fb(opts.back ?? C.iron, u, y - h / 2 - .05, o, w + .1, h + .1, .08)
        const px = Math.min(1024, Math.round(w / h * 128)), m = signMesh(text, w, h, { w: px, h: Math.round(px * h / w), bg: '#f3f0e6', fg: '#26302b', font: `800 ${Math.round(px * h / w * .6)}px Rubik, sans-serif`, ...opts })
        m.position.set(...at(u, y, o + .046)); m.rotation.y = ry
        extra.push(m)
      },
      // a cabinet, a vent, a meter box with its pipe down
      cabinet(u, y, w = .5, h = .7, c = C.steel) { on(bevel(w, h, .22, .02), c, u, y, .11); fb(C.iron, u + w * .32, y + h * .45, .23, .03, .12, .03); const [x0, , z0] = at(u, y, .1); rod(C.steel, [x0, TOP, z0], [x0, y, z0], .03) },
      vent(u, y, w = .6, h = .4) { fb(C.steel, u, y, .04, w, h, .08); for (let i = 0; i < 4; i++) on(box(w * .88, .02, .09).rotateX(.5), C.iron, u, y + h * (.18 + i * .2), .07) },
      light(u, y, o, w = .5) { fb(C.iron, u, y, o, w, .1, .16); fb(C.lamp, u, y - .02, o + .02, w * .86, .04, .1) },
    }
    return F
  }

  // the walls round w × d, h high from y: a skin of profiled sheet (or none: skin false, when the paint says what it is made of),
  // a plinth, and what is open: front, [[from, to, top], …] along the wall facing +z. One sees in through those: a floor and the
  // walls' inner sides are there. → its four faces
  function hall({ x = 0, z = 0, w, d, h, y = TOP, c, inner = C.plaster, skin = true, plinth = .3, open = [], corner = C.white, pitch = .42 }) {
    const T = .14, out = skin ? .012 : 0, sides = { front: [w, d / 2, 0], back: [w, d / 2, Math.PI], right: [d, w / 2, Math.PI / 2], left: [d, w / 2, -Math.PI / 2] }, F = {}
    const sheet = (f, u0, u1, y0, y1) => {
      const l = u1 - u0, u = (u0 + u1) / 2
      if (l < .02 || y1 - y0 < .02) return
      f.b(skin ? inner : c, u, y0, -T / 2, l, y1 - y0, T)
      if (skin) f.on(ribbed(l, y1 - y0, pitch), c, u, y0, out)
    }
    for (const [name, [l, off, ry]] of Object.entries(sides)) {
      const f = F[name] = face(x + Math.sin(ry) * off, z + Math.cos(ry) * off, ry), gaps = name === 'front' ? open : []
      let from = -l / 2
      for (const [a, e, top] of [...gaps, [l / 2, l / 2, h]]) {
        sheet(f, from, a, y + plinth, y + h)
        if (plinth && a > from) f.b(C.concrete, (from + a) / 2, y - SUNK * (gaps.length ? .1 : 1), -.04, a - from, plinth + SUNK * (gaps.length ? .1 : 1), T + .14)
        if (e > a) sheet(f, a, e, y + top, y + h)
        from = e
      }
      if (corner) for (const k of [-1, 1]) f.b(corner, k * (l / 2 - .07), y + plinth, skin ? .05 : .02, .18, h - plinth, .1)
    }
    if (open.length) b(C.concrete, x, y - .5, z, w - .1, .54, d - .1)
    solid(x, z, w, d)
    return F
  }
  // a saddle roof over w × d, its ridge along x, its eaves at y. made: 'sheet' (profiled, painted c), 'tiles', 'felt'
  function roof({ x = 0, z = 0, w, d, y, rise, over = .35, c = C.tin, under = C.white, made = 'sheet', gutters = true, ends = null }) {
    const D = d / 2, a = Math.atan2(rise, D), run = D + over, L = run / Math.cos(a), W = w + over * 2, low = y + rise - Math.tan(a) * run
    if (ends) add(gable(w, d, rise, 0, false), ends, { x, y: y - .09, z })
    for (const s of [0, 1]) {
      const lay = (geo, paint, lift = 0) => { geo.rotateX(-Math.PI / 2 + a).translate(0, low + lift, run); if (s) geo.rotateY(Math.PI); add(geo, paint, { x, z }) }
      lay(box(W, L, .1).translate(0, 0, -.05), under)
      if (made === 'sheet') lay(ribbed(W + .06, L + .05, .46, .055), c, .005)
      else if (made === 'tiles') {
        const n = Math.round(L / .36), e = L / n
        for (let i = 0; i < n; i++) lay(box(W + .06, e + .04, .06).rotateX(.09).translate(0, i * e, .03), tone([c[0], KIND.tiles], .94 + R() * .12), .005)
      } else lay(box(W + .06, L + .04, .05), c)
      const q = s ? -1 : 1
      // (the boards along the gables and the gutter)
      for (const k of [-1, 1]) { const g = box(.07, L + .02, .2).translate(k * (W / 2 + .03), 0, -.03); lay(g, under) }
      if (gutters) {
        const gy = low - .03, gz = z + q * (run + .07)
        rod(C.steel, [x - W / 2, gy, gz], [x + W / 2, gy, gz], .075, 8)
        const px = x + q * (w / 2 - .12), wall = z + q * (D + .12)
        pipe(C.steel, [[px, gy, gz], [px, gy - .3, wall], [px, TOP + .15, wall], [px, TOP + .06, wall + q * .2]], .05)
      }
    }
    b(tone(c, .9), x, y + rise - .01, z, W + .08, .09, .34)
    return { a, low, run, at: (u, v, side = 1) => [x + u, low + Math.sin(a) * v, z + side * (run - Math.cos(a) * v)] }
  }

  // ---------- what stands about ----------
  // n × … straws lying round (x, z)
  function litter(x, z, r, n = 50, y = TOP) {
    const v = []
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, q = Math.sqrt(R()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, t = R() * 6.28, l = .1 + R() * .16, c = Math.cos(t), s = Math.sin(t), py = y + .012 + R() * .03
      if (Math.abs(px) > w / 2 - .3 || Math.abs(pz) > d / 2 - .3) continue
      v.push(px - c * l, py, pz - s * l, px - s * .018, py + .01, pz + c * .018, px + c * l, py + .02, pz + s * l)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
    g.computeVertexNormals()
    keep(part(g, 0xd9bd6c), 0, false)
  }
  // a pressed square bale, lying along x: its slices one by one, and the twine round it
  function bale(x, y, z, ry = 0, [l, h, t] = [1.3, .62, .62], twine = 0x3f6e9a) {
    const g = [], n = Math.round(l / .115), k0 = .93 + R() * .14
    for (let i = 0; i < n; i++) { const s = R() * .035; g.push([box(l / n + .004, h - s, t - s * 1.4).translate((i + .5) * l / n - l / 2, s / 2, 0), tone(C.hay, k0 * (.84 + R() * .3))]) }
    for (const u of [-.28, .28]) { const r = .012; g.push([box(.022, h + r * 2, t + r * 2).translate(u * l, -r, 0), twine]) }
    for (const [geo, c] of g) add(geo.rotateY(ry), c, { x, y, z })
  }
  // a round bale lying along the axis ry: of straw in its net, or wrapped
  function round(x, y, z, ry = 0, { r = .62, l = 1, wrap = null } = {}) {
    const c = wrap ?? C.hay, lay = (g, paint) => add(g.rotateZ(Math.PI / 2).rotateY(ry), paint, { x, y: y + r, z }), e = r * .07
    lay(turned([[r * .1, -l / 2 - .02], [r - e, -l / 2], [r, -l / 2 + e], [r + .008, 0], [r, l / 2 - e], [r - e, l / 2], [r * .1, l / 2 + .02]], wrap ? 16 : 20), c)
    if (wrap) { for (const u of [-.3, -.1, .1, .3]) lay(new THREE.CylinderGeometry(r + .012, r + .012, .02, 18, 1, true).translate(0, u * l, 0), tone(c, .86)) }
    else for (const s of [-1, 1]) for (let i = 1; i < 5; i++) lay(ring(r * i / 5, .014, 16, 4).rotateX(Math.PI / 2).translate(0, s * (l / 2 + .012), 0), tone(c, .68 + i * .05))
  }
  function pallet(x, y, z, ry = 0, w = 1, d = .8) {
    const lay = (c, px, py, pz, a, h, e) => add(box(a, h, e).translate(px, py, pz).rotateY(ry), c, { x, y, z })
    for (const u of [-1, 0, 1]) lay(C.pallet, 0, 0, u * (d / 2 - .05), w, .1, .09)
    for (let i = 0; i < 6; i++) lay(tone(C.pallet, .88 + R() * .24), (i - 2.5) * w / 6, .1, 0, w / 6 - .035, .025, d)
    return y + .125
  }
  const barrel = (x, y, z, c = C.blue, r = .24, h = .72) => { add(turned([[0, 0], [r, 0], [r + .012, .02], [r, .04], [r, h * .33], [r + .016, h * .35], [r, h * .37], [r, h * .64], [r + .016, h * .66], [r, h * .68], [r, h - .04], [r + .012, h - .01], [r - .01, h], [r - .02, h - .03], [0, h - .03]], 16), c, { x, y, z }); tube(C.iron, x + r * .5, y + h - .03, z, .03, .03, 8) }
  // a tyre: lying, or standing with its axle along ry
  function tyre(x, y, z, { r = .42, t = .15, stand = null, rim = false } = {}) {
    const lay = (g, c) => add(stand == null ? g : g.rotateX(Math.PI / 2).rotateY(stand), c, { x, y: stand == null ? y : y + r, z }), R1 = r - t, m = stand == null ? t : 0
    lay(turned([[R1, -t * .7], [r - t * .3, -t], [r, -t * .6], [r, t * .6], [r - t * .3, t], [R1, t * .7], [R1, -t * .7]], 20).translate(0, m, 0), C.rubber)
    for (let i = 0; i < 14; i++) lay(box(.035, t * 1.5, .05).translate(r, m - t * .75, 0).rotateY(i / 14 * 6.283), C.dark)
    if (rim) { lay(turned([[0, t * .2], [R1 * .35, t * .25], [R1 * .8, -t * .2], [R1, t * .5]], 14).translate(0, m, 0), C.steel); lay(turned([[R1, -t * .5], [R1 * .8, -t * .2], [0, -t * .2]], 14).translate(0, m, 0), C.steel) }
  }
  const cone = (x, z) => { bb([0x26282a, 0], x, TOP, z, .32, .04, .32, .02); add(turned([[.12, .04], [.03, .46], [0, .47]], 12), C.orange, { x, y: TOP, z }); add(turned([[.096, .18], [.073, .28]], 12), C.white, { x, y: TOP, z }) }
  const bollard = (x, z, c = C.yellow) => { add(turned([[.075, 0], [.075, .68], [.05, .73], [0, .74]], 12), c, { x, y: TOP, z }); for (const y of [.28, .5]) tube(C.dark, x, TOP + y, z, .078, .09, 12) }
  const gas = (x, z, c, h = 1.05) => { add(turned([[.1, 0], [.11, .02], [.11, h * .78], [.085, h * .88], [.035, h * .92], [.035, h], [0, h]], 12), c, { x, y: TOP, z }); tube(C.brass, x, TOP + h * .96, z, .025, .09, 6) }
  // a railing of tube along pts ([x, z], …)
  function railing(pts, c = C.yellow, { h = .8, y = TOP, every = 1.1, r = .025 } = {}) {
    for (let i = 1; i < pts.length; i++) {
      const [a, e] = [pts[i - 1], pts[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / every))
      for (const k of [1, .55]) rod(c, [a[0], y + h * k, a[1]], [e[0], y + h * k, e[1]], r, 6)
      for (let j = i > 1 ? 1 : 0; j <= n; j++) { const x = a[0] + (e[0] - a[0]) * j / n, z = a[1] + (e[1] - a[1]) * j / n; rod(c, [x, y, z], [x, y + h, z], r, 6); b(C.iron, x, y, z, .12, .015, .12) }
    }
  }
  // a belt from p up to q, w wide, on legs: its frame, rollers and cleats
  function conveyor(p, q, { w = .7, c = C.yellow, legs = [.3, .75], cleats = 0, belt = C.rubber } = {}) {
    const dir = V(q).sub(V(p)), l = dir.length(), n = dir.clone().normalize(), side = new THREE.Vector3(-n.z, 0, n.x).normalize(), up = side.clone().cross(n), M = new THREE.Matrix4().makeBasis(n, up, side.clone())
    const lay = (g, paint) => add(g.applyMatrix4(M).translate(...p), paint)
    lay(box(l, .035, w - .08).translate(l / 2, .09, 0), belt); lay(box(l, .03, w - .1).translate(l / 2, -.13, 0), belt)
    for (const s of [-1, 1]) { lay(box(l, .2, .05).translate(l / 2, -.1, s * w / 2), c); lay(box(l, .03, .1).translate(l / 2, .1, s * w / 2), c) }
    for (const u of [0, l]) lay(cyl(.12, .12, w - .06, 12).rotateX(Math.PI / 2).translate(u, 0, -(w - .06) / 2), C.steel)
    for (let u = .5; u < l; u += .55) lay(cyl(.035, .035, w, 6).rotateX(Math.PI / 2).translate(u, -.16, -w / 2), C.steel)
    for (let i = 0; i < cleats; i++) lay(box(.03, .07, w - .16).translate((i + .5) * l / cleats, .12, 0), C.iron)
    for (const k of legs) {
      const m = V(p).addScaledVector(n, l * k), f = [m.clone().addScaledVector(side, w / 2), m.clone().addScaledVector(side, -w / 2)]
      for (const e of f) { rod(c, [e.x, TOP, e.z], [e.x, e.y - .05, e.z], .045, 4); b(C.iron, e.x, TOP, e.z, .2, .02, .2) }
      if (m.y > 1) { rod(c, [f[0].x, TOP + .15, f[0].z], [f[1].x, m.y - .25, f[1].z], .025, 4); rod(c, [f[1].x, TOP + .15, f[1].z], [f[0].x, m.y - .25, f[0].z], .025, 4) }
    }
    return { at: (u, v = .12, s = 0) => V(p).addScaledVector(n, l * u).addScaledVector(up, v).addScaledVector(side, s).toArray() }
  }
  // a stone, or a heap of them: r wide, h high, ragged
  const stone = (x, y, z, r, c = 0x86827a) => { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position, at = new Map(); for (let i = 0; i < P.count; i++) { const key = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(), k = at.get(key) ?? at.set(key, .78 + R() * .34).get(key); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .8, P.getZ(i) * k) } g.computeVertexNormals(); add(g, tone([c, 0], .86 + R() * .28), { x, y, z, ry: R() * 6 }) }
  function heap(x, z, r, h, c, { y = TOP - .05, rocks = 0 } = {}) {
    const rows = 6, n = 20, pt = [], ph = R() * 6
    for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.283, t = j / rows, k = 1 + Math.sin(a * 3 + ph) * .08 + Math.sin(a * 5 - ph) * .05 + (R() - .5) * .07; pt.push([Math.cos(a) * r * t * k, h * (1 - t) ** 1.15 * (1 + (R() - .5) * .09) + (j ? 0 : -h * .06), Math.sin(a) * r * t * k]) }
    const v = [], k = []
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, e = j * n + (i + 1) % n, q = a + n, s = e + n; for (const t of j ? [a, e, s, a, s, q] : [a, s, q]) v.push(...pt[t]); const m = .87 + R() * .24; for (let u = 0; u < (j ? 6 : 3); u++) k.push(m) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals()
    const p = add(g, c, { x, y, z }), K = p.attributes.color
    for (let i = 0; i < K.count; i++) K.setXYZ(i, K.getX(i) * k[i], K.getY(i) * k[i], K.getZ(i) * k[i])
    for (let i = 0; i < rocks; i++) { const a = R() * 6.28, q = r * (.55 + R() * .5), s = .06 + R() * .1; stone(x + Math.cos(a) * q, y + Math.max(.05, h * Math.max(0, 1 - q / r) ** 1.15), z + Math.sin(a) * q, s, c[0]) }
  }
  // people: someone of the village (person.js), or a worker (worker.js) in a pose
  const folk = (x, z, ry = 0, i = 1, y = TOP) => put([person(i, false).children[0].geometry], x, y, z, ry)
  // (a worker's jacket is Näste's blue: here each place has its own, coat)
  const worker = (x, z, ry = 0, i = 0, pose = 'stand', { y = TOP, coat = 0x3f5a45, look } = {}) => {
    const from = new THREE.Color(NASTE_BLUE), to = new THREE.Color(coat), parts = workerParts(i, pose, look)
    for (const g of parts) { const K = g.attributes.color; if (Math.abs(K.getX(0) - from.r) + Math.abs(K.getY(0) - from.g) + Math.abs(K.getZ(0) - from.b) < 1e-4) for (let k = 0; k < K.count; k++) K.setXYZ(k, to.r, to.g, to.b) }
    put(parts, x, y, z, ry)
  }
  // a flat patch with a soft outline: a green, a pond, a puddle; ragged: how far its edge wanders
  function patch(x, z, rx, rz, c, { y = TOP + .03, ragged = .06, seg = 44 } = {}) {
    const v = [], ph = R() * 6, at = i => { const a = i / seg * Math.PI * 2, k = 1 + (Math.sin(a * 2 + ph) + Math.sin(a * 3 - ph) * .6) * ragged; return [Math.cos(a) * rx * k, 0, Math.sin(a) * rz * k] }
    for (let i = 0; i < seg; i++) v.push(0, 0, 0, ...at(i + 1), ...at(i))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals()
    const [hex, made] = Array.isArray(c) ? c : [c, 0]
    keep(part(g, hex, { x, y, z }), made, false)
    return i => { const [px, , pz] = at(i * seg); return [x + px, z + pz] }
  }
  // a floodlight on a pole
  function post(x, z, h = 4, ry = 0) {
    b(C.concrete, x, TOP - .1, z, .3, .2, .3); add(cyl(.05, .075, h, 8), C.steel, { x, y: TOP, z })
    const s = Math.sin(ry), c = Math.cos(ry)
    for (const u of [-.25, .25]) { const X = x + u * c + .1 * s, Z = z - u * s + .1 * c; add(bevel(.32, .24, .12, .02).rotateX(.5), C.iron, { x: X, y: TOP + h - .1, z: Z, ry }); add(box(.27, .19, .02).rotateX(.5).translate(0, -.01, .07), C.lamp, { x: X, y: TOP + h - .08, z: Z, ry }) }
    b(C.steel, x, TOP + h - .04, z, .7, .05, .05, { ry })
  }
  // whole models made elsewhere (vehicles): drawn as they are, size times their own
  function model(o, x, z, ry, size, y = TOP) {
    for (const q of [...o.userData.beam ?? [], ...o.userData.flare ?? []]) q.visible = false
    // (a part that other paints of it fill is empty in this one)
    o.traverse(q => { if (q.isMesh && !q.geometry.attributes.position) q.visible = false })
    o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(size); o.userData.solids = []
    extra.push(o)
  }

  // ---------- the ground ----------
  // what lies under it all: gravel, its edge running out into the grass. tracks: [[x, z], [x, z]] where wheels go; stains: [x, z, r]
  function ground({ c = C.gravel, tracks = [], stains = [], inset = .1, ragged = .5, step = .5 } = {}) { grounds.push({ c, w: w - inset * 2, d: d - inset * 2, tracks, stains, ragged, step }) }
  // a cast or asphalted pad on it
  function pad(x, z, w, d, c = C.concrete, { y = TOP, joints = 2.4, lip = .05 } = {}) {
    add(bevel(w, .3 + lip, d, .03), c, { x, y: y - .3, z })
    if (joints) { for (let u = joints; u < w - .4; u += joints) b(tone(c, .7), x - w / 2 + u, y + lip, z, .025, .004, d - .1); for (let u = joints; u < d - .4; u += joints) b(tone(c, .7), x, y + lip, z - d / 2 + u, w - .1, .004, .025) }
    return y + lip
  }
  const off = (s, x, z) => { const c = Math.cos(s.a), q = Math.sin(s.a), dx = x - s.x, dz = z - s.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * q) - s.w / 2), Math.max(0, Math.abs(dx * q + dz * c) - s.d / 2)) }
  const toLine = ([[ax, az], [bx, bz]], x, z) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
  function spread({ c: [hex, made], w, d, tracks, stains, ragged, step }) {
    const nx = Math.round(w / step), nz = Math.round(d / step), pos = [], col = [], index = [], base = new THREE.Color(hex)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const rim = i === 0 || j === 0 || i === nx || j === nz, u = i / nx * 2 - 1, v = j / nz * 2 - 1
      let x = u * w / 2, z = v * d / 2
      // (the corners rounded off, the edge drawn in here and there)
      const round = 1 - .1 * Math.max(0, Math.abs(u) + Math.abs(v) - 1.25) / .75, edge = Math.max(Math.abs(u), Math.abs(v)) ** 6, pull = 1 - edge * ragged * (.5 + .5 * noise(x * 1.9 + 3, z * 1.9)) / Math.min(w, d) * 1.6
      x *= round * pull; z *= round * pull
      pos.push(x, rim ? -.07 : TOP + noise(x * 2, z * 2) * .012, z)
      let k = 1 + noise(x, z) * .09 + (R() - .5) * .1
      for (const t of tracks) k *= 1 - .17 * (1 - smooth(.12, .5, Math.abs(toLine(t, x, z) - .55)))
      for (const [sx, sz, r] of stains) k *= 1 - .35 * (1 - smooth(r * .5, r, Math.hypot(x - sx, z - sz)))
      let near = 9
      for (const s of solids) near = Math.min(near, off(s, x, z))
      k *= .66 + .34 * smooth(-.1, .9, near)
      col.push(base.r * k, base.g * k, base.b * k)
    }
    const W = nx + 1
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i; index.push(a, a + W, a + W + 1, a, a + W + 1, a + 1) }
    // (and its side down into the ground, for a slope)
    const round = [], down = pos.length / 3
    for (let i = 0; i < nx; i++) round.push(i); for (let j = 0; j < nz; j++) round.push(j * W + nx); for (let i = nx; i > 0; i--) round.push(nz * W + i); for (let j = nz; j > 0; j--) round.push(j * W)
    for (const q of round) { pos.push(pos[q * 3], -SUNK, pos[q * 3 + 2]); col.push(col[q * 3] * .7, col[q * 3 + 1] * .7, col[q * 3 + 2] * .7) }
    round.forEach((q, i) => { const e = (i + 1) % round.length; index.push(q, round[e], down + e, q, down + e, down + i) })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index)
    g.computeVertexNormals()
    keep(g.toNonIndexed(), made, false)
  }

  // all of it as one object: its meshes, what is in the way and the models in it
  function done() {
    for (const g of grounds) spread(g)
    const mats = { rough: BUILT, gloss: () => MAT.vcShiny, glass: () => MAT.glass, clear: CLEAR, lamp: () => MAT.lamp, red: () => MAT.red }, o = new THREE.Group(), own = []
    for (const [key, parts] of lists) own.push(mesh(merge(parts), mats[key](), { shadow: key === 'rough' || key === 'gloss' }))
    o.add(...own)
    for (const e of extra) o.add(e)
    o.userData.solids = solids
    // (its shapes off the graphics card: a ghost's, placetool.js. Not the models', which others are drawn with)
    o.userData.letGo = () => { for (const m of own) m.geometry.dispose() }
    return o
  }
  return { R, add, put, patch, b, bb, tube, rod, pipe, beam, bolts, solid, face, hall, roof, litter, bale, round, pallet, barrel, tyre, cone, bollard, gas, railing, conveyor, stone, heap, folk, worker, post, model, ground, pad, done }
}
// (what isn't metal, and glass one sees through: one material each for all the places, made with the first)
let built = null, clear = null
function CLEAR() {
  if (clear) return clear
  clear = standardMat({ color: 0xbfd8de, roughness: .06, metalness: .35, transparent: true, opacity: .26, depthWrite: false, emissive: 0xffd99a, emissiveIntensity: 0 })
  NIGHT_MATS.push([clear, 0, .7]) // (the light inside, at night)
  return clear
}
const BUILT = () => built ??= facade(standardMat({ vertexColors: true, roughness: .86, metalness: .02 }), undefined, { grains: true })
