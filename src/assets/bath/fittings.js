// The simhall's lamps (issue #427): the things world/bathlight.js LAMPS shine from. Their light in the rooms is baked;
// here they are made, and glow. One kind of lamp to a place: bowls in the great hall, globes in the aula, tubes, jellyfish.
import * as THREE from 'three/webgpu'
import { LAMPS } from '../../world/bathlight.js'
import { POOLS, ROOMS } from '../../world/bathplan.js'
import { nearestOn } from '../../world/bathshapes.js'
import { bevel, drum, orb, pipe, ring, rod, slab, turned } from '../home/pieces.js'

const HALF = Math.PI / 2, BRASS = 0xc9a15c, CHROME = 0xd6dbde, WHITE = 0xf5f3ec
const _c = new THREE.Color()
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
  // a jellyfish of milky glass: a bell with ribs, a frill, and long arms that hang
  jelly(m, l, top) {
    const { x, y, z, s } = l, C = tone(l.c)
    m.add(rod([x, y + .82 * s, z], [x, top, z], .008, 5), 0xd8ecf6)
    const bell = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * HALF * 1.12; bell.push([Math.sin(t) * s, Math.cos(t) * .82 * s]) }
    const g = turned(bell.reverse(), 48), P = g.attributes.position
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), h = P.getY(i) / s, k = 1 + .045 * Math.cos(a * 12) * (1 - h) + (h < .02 ? .05 * Math.cos(a * 12) : 0); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k) }
    g.computeVertexNormals(); m.lit(g, C, { x, y, z }, 1.35)
    m.lit(orb(.34 * s, 3), tone([1, 1, 1]), { x, y: y + .3 * s, z, sy: .8 }, 1.8)
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = .93 * s, L = (1.1 + .5 * Math.sin(i * 2.3)) * s, pts = [0, .25, .5, .75, 1].map(t => [x + Math.cos(a + Math.sin(t * 5 + i) * .1) * r * (1 - t * .22), y - .06 * s - t * L, z + Math.sin(a + Math.sin(t * 5 + i) * .1) * r * (1 - t * .22)]); m.lit(pipe(pts, .011 * s, 10, 4), C, {}, .9) }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, w = .1 * s, L = 1.5 * s, n = 12; const A = t => [x + Math.cos(a) * (.18 + .1 * Math.sin(t * 9 + i)) * s, y - .05 - t * L, z + Math.sin(a) * (.18 + .1 * Math.sin(t * 9 + i)) * s], pos = []; for (let k = 0; k < n; k++) { const p = A(k / n), q = A((k + 1) / n), f = t => w * (1 - t) * (1 + .4 * Math.sin(t * 30)), u = f(k / n), v = f((k + 1) / n), dx = -Math.sin(a), dz = Math.cos(a), V = (p, o) => [p[0] + dx * o, p[1], p[2] + dz * o]; for (const S of [[V(p, -u), V(p, u), V(q, v)], [V(p, -u), V(q, v), V(q, -v)], [V(p, u), V(p, -u), V(q, v)], [V(q, v), V(p, -u), V(q, -v)]]) pos.push(...S.flat()) } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.computeVertexNormals(); m.lit(h, tone(l.c, 1.1), {}, 1.1) }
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
