// The simhall's lamps (issue #427): the things world/bath/bathlight.js LAMPS shine from. Their light in the rooms is baked;
// here they are made, and glow. One kind of lamp to a place: bowls in the great hall, globes in the aula, tubes, jellyfish.
import * as THREE from 'three/webgpu'
import { LAMPS } from '../../world/bath/bathlight.js'
import { POOLS, ROOMS } from '../../world/bath/bathplan.js'
import { nearestOn } from '../../world/bath/bathshapes.js'
import { bevel, cloth, drum, orb, piece, pipe, ring, rod, slab, turned } from '../home/pieces.js'

const HALF = Math.PI / 2, BRASS = 0xc9a15c, CHROME = 0xd6dbde, WHITE = 0xf5f3ec
const _c = new THREE.Color(), clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v
const tone = (c, k = 1) => _c.setRGB(Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)).getHex()

const MAKE = {
  // a wide shallow bowl on a wire, lit from within
  pendant(m, l, top) {
    const { x, y, z } = l
    m.add(rod([x, y + .5, z], [x, top, z], .012, 6), 0x4a4f52); m.add(turned([[.02, .5], [.05, .46], [.06, .38], [.5, .16], [.95, 0], [.97, .015], [.52, .2], [.02, .42]], 40), WHITE, { x, y, z }, 'plain', { rough: .35 })
    m.lit(turned([[0, .1], [.4, .07], [.78, .02], [.86, .02]], 40).rotateX(Math.PI).translate(0, .1, 0), tone(l.c), { x, y, z }, 4)
  },
  // a round eye in a pool's side or floor
  pool(m, l) {
    m.pool = l.pool
    const n = l.wall
    m.at(n.x, l.y, n.z, n.a, () => { m.add(ring(.15, .018, 28, 8).rotateX(HALF), CHROME, {}, 'brushed', { rough: .25 }) })
    m.pool = null
    m.at(n.x, l.y, n.z, n.a, () => m.lit(new THREE.CircleGeometry(.14, 24), tone(l.c), { z: .012 }, 1.7))
  },
  pooltube(m, l) { const n = l.wall; m.at(n.x, l.y, n.z, n.a, () => { m.lit(bevel(l.w, .07, .04, .01), tone(l.c), { y: -.03, z: .02 }, 2) }) },
  down(m, l) { m.add(ring(.1, .012, 24, 8), CHROME, { x: l.x, y: l.y + .04, z: l.z }, 'brushed'); m.lit(new THREE.CircleGeometry(.095, 24).rotateX(HALF), tone(l.c), { x: l.x, y: l.y + .035, z: l.z }, 4) },
  globe(m, l, top) {
    const { x, y, z, r } = l
    m.add(rod([x, y + r, z], [x, top, z], .008, 6), BRASS, {}, 'brushed'); m.add(drum(.06, .075, .06, 20), BRASS, { x, y: y + r - .02, z }, 'brushed', { rough: .25, metal: .9 }); m.add(drum(.06, .06, .03, 20), BRASS, { x, y: top - .03, z }, 'brushed')
    m.lit(orb(r, 4), tone(l.c, 1.05), { x, y, z }, 2.6)
  },
  cone(m, l, top) {
    const { x, y, z } = l
    m.add(rod([x, y + .28, z], [x, top, z], .006, 6), 0x2e3436); m.add(turned([[.17, 0], [.165, .01], [.05, .2], [.03, .28], [.0, .285]], 28), 0x1f6d74, { x, y, z }, 'plain', { rough: .35 }); m.add(turned([[.16, .008], [.045, .19], [0, .2]], 28).scale(1, 1, 1), 0xf6efe0, { x, y, z }, 'plain', { rough: .5 })
    m.lit(orb(.05, 2), tone(l.c), { x, y: y + .06, z }, 5)
  },
  disc(m, l) { const { x, y, z, r } = l; m.add(turned([[r + .02, .06], [r + .03, .02], [r + .01, 0], [r - .01, .005]], 36), WHITE, { x, y: y + .02, z }, 'plain', { rough: .4 }); m.lit(turned([[0, 0], [r * .7, .004], [r, .02]], 36).rotateX(Math.PI).translate(0, .03, 0), tone(l.c), { x, y, z }, 2.7) },
  bar(m, l) { m.lit(bevel(l.w, .035, .03, .006), tone(l.c), { x: l.x, y: l.y, z: l.z }, 4); m.add(bevel(l.w + .04, .02, .06, .004), CHROME, { x: l.x, y: l.y + .035, z: l.z }, 'brushed') },
  sconce(m, l) { m.add(bevel(.2, .26, .02, .004), 0xb37d47, { x: l.x, y: l.y - .13, z: l.z }, 'wood'); m.lit(orb(.06, 2), tone(l.c), { x: l.x, y: l.y, z: l.z }, 1.5); for (let i = -2; i <= 2; i++) m.add(bevel(.014, .24, .014, .002), 0xd2a56f, { x: l.x + i * .036, y: l.y - .12, z: l.z + .075 }, 'wood'); },
  star(m, l) { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = .12 * Math.sqrt(i); m.lit(new THREE.CircleGeometry(.008 + .006 * (i % 3), 8).rotateX(HALF), tone(l.c), { x: l.x + Math.cos(a) * d * 2.6, y: l.y + .07, z: l.z + Math.sin(a) * d * 2.6 }, 4) } },
  // a wrought lantern on a chain (the winter garden)
  lantern(m, l, top) {
    const { x, y, z } = l, IRON = 0xf1eee2
    m.add(rod([x, y + .42, z], [x, Math.min(top, y + 4.6), z], .008, 6), IRON); m.add(turned([[0, .42], [.03, .4], [.05, .33], [.15, .26], [.16, .25]], 6), IRON, { x, y, z }, 'plain', { rough: .4 }); m.add(turned([[0, -.2], [.1, -.17], [.13, -.15], [.13, -.13], [0, -.13]], 6), IRON, { x, y, z }, 'plain', { rough: .4 })
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m.add(rod([x + Math.cos(a) * .125, y - .14, z + Math.sin(a) * .125], [x + Math.cos(a) * .155, y + .26, z + Math.sin(a) * .155], .008, 5), IRON) }
    m.lit(orb(.085, 2), tone(l.c), { x, y: y + .04, z, sy: 1.4 }, 3.4)
  },
  cove(m, l) { if (l.room === 'grotta') m.lit(orb(.06, 2), tone(l.c), { x: l.x, y: l.y, z: l.z }, 2) },
  tube(m, l, top) { const { x, y, z, w } = l; m.add(bevel(w + .1, .05, .16, .01), WHITE, { x, y: top - .05, z }, 'plain', { rough: .4 }); for (const s of [-1, 1]) { m.lit(rod([x - w / 2, top - .085, z + s * .045], [x + w / 2, top - .085, z + s * .045], .019, 10), tone(l.c), {}, 4.6); for (const e of [-1, 1]) m.add(bevel(.03, .06, .06, .006), WHITE, { x: x + e * (w / 2 + .012), y: top - .115, z: z + s * .045 }, 'plain') } void y },
  flame() {}, under() {}, ember() {}, spill() {},
  // a jellyfish of blown glass: a scalloped bell, clear at its crown and deep in colour between its ribs, four rings showing
  // through it, a frill, threads from its rim and ruffled arms from its middle. It gives light and takes none, so its shape
  // is painted into it (glaze: how bright each corner is)
  jelly(m, l, top) {
    const { x, y, z, s } = l, C = tone(l.c), DEEP = tone([l.c[0] * .3, l.c[1] * .26, l.c[2] * .52]), PALE = tone([.6 + l.c[0] * .4, .6 + l.c[1] * .4, .6 + l.c[2] * .4]), LOBES = 16, a0 = x + z
    const glaze = (geo, color, power, f, xf = { x, y, z }) => {
      const at = geo.index ? geo.toNonIndexed() : geo, P = at.attributes.position, raw = Array.from({ length: P.count }, (_, i) => f(P.getX(i) / s, P.getY(i) / s, P.getZ(i) / s)), g = piece(at, color, xf, 'plain', { rough: Math.min(1, power / 6) }), q = g.attributes.color, d = _c.set(DEEP).clone()
      for (let i = 0; i < q.count; i++) { const k = clamp01(raw[i]); q.setXYZ(i, d.r + (q.getX(i) - d.r) * k, d.g + (q.getY(i) - d.g) * k, d.b + (q.getZ(i) - d.b) * k) }
      m.take(g, 'glow')
    }
    const lobe = a => Math.abs(Math.cos(a * LOBES / 2)), bell = (r, h, bend, n) => {
      const prof = []; for (let i = 0; i <= n; i++) { const t = i / n * HALF * bend; prof.push([Math.max(1e-3, Math.sin(t) * r * s), Math.cos(t) * h * s]) }
      const g = turned(prof.reverse(), LOBES * 6), P = g.attributes.position
      for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), low = Math.max(0, 1 - P.getY(i) / s / h), k = 1 + (lobe(a) - .6) * .07 * low; P.setXYZ(i, P.getX(i) * k, P.getY(i) - lobe(a) * .075 * s * low ** 4, P.getZ(i) * k) }
      return g
    }
    m.add(rod([x, y + .84 * s, z], [x, top, z], .008, 5), 0xd8ecf6); m.add(turned([[0, 0], [.05 * s, 0], [.035 * s, .03 * s], [.012 * s, .05 * s], [0, .05 * s]], 18), 0xd6dbde, { x, y: y + .815 * s, z }, 'brushed', { rough: .2, metal: .9 })
    // (the bell from outside: ribs, a pale crown, a bright hem; and its lining, darker, from below)
    glaze(bell(1, .82, 1.14, 26), C, 1.5, (u, v, w) => { const a = Math.atan2(w, u), h = v / .82; return .2 + .5 * lobe(a) ** .6 * (1 - h * .5) + .5 * h ** 3 + (h < .02 ? .35 : 0) - .22 * Math.exp(-(((h - .2) / .07) ** 2)) + .1 * Math.sin(a * 5 + h * 9) * h })
    glaze(bell(.9, .66, 1.05, 14).scale(1, 1, -1), C, .8, (u, v, w) => .12 + .4 * (1 - v / .66) * lobe(Math.atan2(w, u)) + .2 * (1 - v / .66))
    glaze(orb(.3 * s, 3), PALE, 1.7, (u, v) => .55 + v * 1.5, { x, y: y + .26 * s, z, sy: .75 })
    for (let i = 0; i < 4; i++) { const a = i * HALF + a0; glaze(new THREE.TorusGeometry(.15 * s, .035 * s, 8, 24, 4.9).rotateZ(a).rotateX(HALF), PALE, 1.9, () => 1, { x: x + Math.cos(a) * .37 * s, y: y + .5 * s, z: z + Math.sin(a) * .37 * s }) }
    // threads from the rim: thin, each its own length, a bead of light here and there
    for (let i = 0; i < LOBES * 2; i++) {
      const a = (i + .5) / LOBES * Math.PI, r = .93 * s, L = (.8 + .75 * Math.abs(Math.sin(i * 2.3 + a0))) * s, at = t => [x + Math.cos(a + Math.sin(t * 4 + i) * .13) * r * (1 - t * .3), y - .07 * s - t * L, z + Math.sin(a + Math.sin(t * 4 + i) * .13) * r * (1 - t * .3)]
      glaze(pipe([0, .25, .5, .75, 1].map(at), .0085 * s, 14, 5), C, 1.1, (_, v) => .9 - (y / s - v) / 1.7, {})
      if (i % 3 === 0) for (const t of [.35, .7, 1]) { const p = at(t); m.lit(orb(.02 * s, 1), PALE, { x: p[0], y: p[1], z: p[2] }, 2) }
    }
    // the arms: ribbons whose edges ruffle, narrowing downwards
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + a0, L = (1.35 + .3 * Math.sin(i * 1.7)) * s, f = (u, v) => { const e = (u - .5) * 2, r = (.13 + .11 * Math.sin(v * 5 + i)) * s, b = a + Math.sin(v * 3.2 + i * 2) * .4, w = .17 * s * (1 - v) ** .7 * e, q = Math.sin(v * 34 + e * 1.5) * .055 * s * Math.abs(e) * (1 - v * .7); return [x + Math.cos(b) * (r + q) - Math.sin(b) * w, y + .12 * s - v * L, z + Math.sin(b) * (r + q) + Math.cos(b) * w] }
      for (const side of [0, 1]) glaze(cloth(8, 44, side ? (u, v) => f(1 - u, v) : f), PALE, 1.15, (_, v) => .82 - (y / s + .12 - v) * .42 + .14 * Math.sin(v * 34), {})
    }
  },

}
export function buildFittings(m, id) {
  const r = ROOMS[id]
  for (const l of LAMPS) if (l.room === id) {
    if (l.kind === 'pool' || l.kind === 'pooltube') { l.wall ??= against(l); if (!l.wall) continue }
    const top = id === 'hall' ? l.kind === 'pendant' ? 15 + 10 * (1 - Math.abs(l.z + 31) / 31) - .1 : r.h : r.y + (r.crown ?? r.h)
    MAKE[l.kind]?.(m, l, top)
  }
  if (id === 'rosa') { // a whole wall of light behind the wet doorway
    m.lit(slab(4.7, 3.1, .02), 0xff7fc0, { x: 20, y: .1, z: 27.37 }, 2.1)
    for (let i = -2; i <= 2; i++) m.add(bevel(.05, 3.3, .05, .01), 0xf6a8cc, { x: 20 + i * .98, y: 0, z: 27.34 }, 'plain')
  }
}
// the nearest side of the pool a lamp is in, and which way out from it
function against(l) {
  let best = null
  for (const p of POOLS) if (p.room === l.room && l.y < p.level && l.y > p.level - 2.2) for (const o of [p.outline, ...(p.sub ? [p.sub.outline] : []), ...(p.sub?.sub ? [p.sub.sub.outline] : [])]) {
    const n = nearestOn(o, l.x, l.z, {})
    if (n.d > 3.2 || best && n.d >= best.d) continue
    const deep = o === p.outline ? 0 : 1
    if (p.sub && !deep && l.y < p.y - p.depth) continue
    let i = 0, d = Infinity; o.forEach((q, k) => { const r = o[(k + 1) % o.length], e = Math.hypot((q[0] + r[0]) / 2 - n.x, (q[1] + r[1]) / 2 - n.z); if (e < d) { d = e; i = k } })
    const a = o[i], b = o[(i + 1) % o.length], nx = -(b[1] - a[1]), nz = b[0] - a[0], L = Math.hypot(nx, nz)
    best = { d: n.d, x: n.x + nx / L * .012, z: n.z + nz / L * .012, a: Math.atan2(nx, nz), p }
  }
  if (best) l.pool = best.p
  return best
}
