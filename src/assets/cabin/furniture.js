// The cabin's furniture and what is hung and laid: tables, chairs, beds, shelves full of books, rugs, curtains, pictures and
// lamps. Each is built where it stands (kit.js Builder); the small things on them are items.js.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'
import { lamp, opening } from '../../world/cabin/cabinplan.js'
import { bevel, cloth, drum, orb, pillow, pipe, ring, rod, slab, soft, turned } from '../home/pieces.js'
import { BRASS, IRON, WHITE } from './architecture.js'
import { H, printed, put } from './items.js'

export const planar = (g, w, d) => { const P = g.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = Math.min(1, Math.max(0, P.getX(i) / w + .5)); uv[i * 2 + 1] = Math.min(1, Math.max(0, .5 - P.getZ(i) / d)) } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g }

// ---------- laid and hung ----------
// a woven rug w wide (x) and d long (z), fringed at its ends
export function rug(B, art, x, z, w, d, ry = 0, y = 0) {
  B.at(x, y, z, ry, () => {
    const nx = 6, nz = Math.max(8, Math.round(d * 7))
    B.add(printed(cloth(nx, nz, (u, v) => [(u - .5) * w * (1 + Math.sin(v * 17) * .006), .009 + Math.sin(v * d * 6 + u * 3) * .0016, (v - .5) * d], .008), nx, nz), 0xffffff, {}, 'rag', { art })
    const n = Math.round(w / .028); for (const s of [-1, 1]) for (let i = 0; i < n; i++) B.add(slab(.005, .004, .055), 0xe6dcc4, { x: (i + .5) / n * w - w / 2, y: .002, z: s * (d / 2 + .024), ry: Math.sin(i * 7.3) * .25 }, 'weave')
    B.blob(0, .002, 0, w * .56, d * .53, .22)
  })
}
export function roundRug(B, x, z, r, y = 0) { B.at(x, y, z, 0, () => { B.add(planar(drum(r, r, .012, 40), r * 2, r * 2), 0xffffff, {}, 'rag', { art: 'rugRound' }); B.blob(0, 0, 0, r * 1.05, r * 1.05, .22) }) }
export function sheepskin(B, x, y, z, w = .62, d = .95, ry = 0) { B.at(x, y, z, ry, () => { const n = 22, pos = []; for (let ring = 0; ring < 5; ring++) for (let i = 0; i < n; i++) { const P = (k, a) => { const q = a / n * 6.283, f = 1 + Math.sin(q * 4 + 1) * .1 + Math.sin(q * 7) * .06; return [Math.cos(q) * w / 2 * f * k, .012 + .034 * Math.sqrt(Math.max(0, 1 - k * k)), Math.sin(q) * d / 2 * f * k] }, a = P(ring / 5, i), b = P(ring / 5, i + 1), c = P((ring + 1) / 5, i + 1), e = P((ring + 1) / 5, i); pos.push(...a, ...b, ...c, ...a, ...c, ...e) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); B.add(g, 0xece2cc, {}, 'fur'); B.blob(0, 0, 0, w * .56, d * .56, .3) }) }
// a picture on the wall at (x, y, z), its back to the wall, facing ry
export function framed(B, art, x, y, z, ry, w, h, { color = 0x6a4a30, wide = .03, mat = 0, surf = 'wood', glass = false, tilt = 0 } = {}) {
  B.at(x, y, z, ry, () => {
    const W = w + mat * 2, V = h + mat * 2
    for (const s of [-1, 1]) { B.add(bevel(wide, V + wide * 2, .022, .005), color, { x: s * (W + wide) / 2, y: -V / 2 - wide }, surf, { grain: 'y' }); B.add(bevel(W, wide, .022, .005), color, { y: s > 0 ? V / 2 : -V / 2 - wide }, surf, { grain: 'x' }) }
    if (mat) B.card(W, V, 'blank', { z: .002 }, 'paper', { color: 0xf1ead9 })
    B.card(w, h, art, { z: .004 }, 'paper', { rough: glass ? .2 : .62, relief: .8 })
  }, { rz: tilt })
}
export const pinned = (B, art, x, y, z, ry, w, h, tilt = 0) => B.at(x, y, z, ry, () => { B.card(w, h, art, { z: .003 }, 'paper'); B.add(orb(.006, 1), [0xb0342b, 0x2f5a8a, 0xd9a23c][Math.abs(Math.round(x * 91)) % 3], { y: h / 2 - .012, z: .008 }) }, { rz: tilt })
// Curtains for a window of the plan. from, to: heights (below 0: as low as the sill); tied: drawn aside; cafe: over the lower half only
export function curtains(B, id, art, { drop = null, tied = true, cafe = false, valance = true, rail = 0x6a4a30 } = {}) {
  const o = opening(id), m = (o.a + o.b) / 2, w = o.b - o.a + .3, ry = o.at === 'z' ? (o.c > 0 ? Math.PI : 0) : (o.c > 0 ? -H : H), off = o.c > 0 ? -.2 : .2
  const top = cafe ? o.y0 + (o.y1 - o.y0) * .52 : o.y1 + .13, low = drop ?? o.y0 - .1
  B.at(o.at === 'z' ? m : o.c + off, 0, o.at === 'z' ? o.c + off : m, ry, () => {
    B.add(rod([-w / 2 - .06, top, 0], [w / 2 + .06, top, 0], cafe ? .006 : .012, 8), cafe ? BRASS : rail, {}, cafe ? 'brushed' : 'wood'); for (const s of [-1, 1]) { B.add(orb(cafe ? .01 : .022, 1), cafe ? BRASS : rail, { x: s * (w / 2 + .07), y: top }, 'wood'); B.add(rod([s * (w / 2 - .02), top, 0], [s * (w / 2 - .02), top, -.09], .007, 6), IRON, {}, 'brushed') }
    const span = cafe ? w / 2 - .02 : w * .27, l = top - low, T = .5
    for (const s of [-1, 1]) {
      const nx = cafe ? 34 : 26, nz = cafe ? 5 : 13, f = (u, v) => { const waist = tied ? 1 - Math.exp(-(((v - .62) / .2) ** 2)) * .42 : 1, fold = Math.sin(u * Math.PI * (cafe ? 14 : 9)) * .02 * (.55 + v * .5); return [s * (w / 2 - u * span * waist * (cafe ? 1 : .94 + v * .1)), top - .01 - v * l, fold + .004] }
      B.leaf(tiledCloth(cloth(nx, nz, f), nx, nz, cafe ? 2.4 : 1.7, l / T), 0xffffff, {}, { surf: 'weave', art })
      if (!cafe) for (let i = 0; i < 6; i++) B.add(ring(.017, .0025, 10, 4).rotateZ(H), rail, { x: s * (w / 2 - i / 5 * span * .94), y: top })
      if (tied && !cafe) B.add(ring(span * .27, .012, 14, 5), 0xe6dcc4, { x: s * (w / 2 - span * .27), y: low + l * .38, sz: .26, rz: s * .12 }, 'weave')
    }
    if (valance && !cafe) { const nx = 60, nz = 3; B.leaf(tiledCloth(cloth(nx, nz, (u, v) => [(u - .5) * w, top + .012 - v * (.2 + Math.abs(Math.sin(u * 15.7)) * .02), .028 + Math.sin(u * 94) * .011 * (.4 + v)]), nx, nz, 5, .4), 0xffffff, {}, { surf: 'weave', art }) }
  })
}
// uv for a cloth over which a print repeats ku × kv times: squares that cross the print's edge take the nearer side of it
export function tiledCloth(g, nx, nz, ku, kv) {
  const n = g.attributes.position.count, uv = new Float32Array(n * 2); let o = 0
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u0 = i / nx * ku, v0 = j / nz * kv, U = Math.floor(u0 + ku / nx * .5), V = Math.floor(v0 + kv / nz * .5); for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { if (o >= n * 2) break; uv[o++] = Math.min(1, Math.max(0, (i + a) / nx * ku - U)); uv[o++] = 1 - Math.min(1, Math.max(0, (j + b) / nz * kv - V)) } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g
}
export function cushion(B, c, x, y, z, ry = 0, s = .42, { rx = 0, rz = 0 } = {}) { B.at(x, y, z, ry, () => B.add(planar(pillow(s, s, s * .36, 9), s, s), 0xffffff, { y: -s * .18 }, 'weave', { art: 'cushion' + c }), { rx, rz }) }

// ---------- lamps ----------
export function shade(B, x, y, z, r0, r1, h, { color = 0xf0ddb4, surf = 'weave', art = null } = {}) {
  B.shade(new THREE.CylinderGeometry(r0, r1, h, 26, 1, true), art ? 0xffffff : color, { x, y, z }, surf, art ? { art } : {})
  for (const [r, v] of [[r0, h / 2], [r1, -h / 2]]) B.add(ring(r, .003, 26, 4), 0x8a6a40, { x, y: y + v, z }, 'weave')
  B.glow(orb(Math.min(.035, r0 * .5), 2), 0xffcf88, { x, y, z }, .95)
}
export function tableLamp(B, id, base, { color = 0x7a4a2c, r = null, h = .2, art = null, cloth: k = 0xf0ddb4 } = {}) {
  const [x, y, z, , R] = lamp(id), w = r ?? R + .04
  B.add(turned([[0, 0], [.075, 0], [.075, .012], [.03, .03], [.05, .08], [.055, .12], [.03, y - base - h / 2 - .02], [.012, y - base - h / 2], [0, y - base]], 20), color, { x, y: base, z }, 'plain', { rough: .25 })
  shade(B, x, y, z, w * .62, w, h, { art, color: k }); B.blob(x, base, z, .11)
}
export function pendant(B, id, top, { color = 0x3f6a6a, r = .2, kind = 'enamel' } = {}) {
  const [x, y, z] = lamp(id)
  B.add(rod([x, y + .1, z], [x, top, z], .0035, 5), 0x2a2420); B.add(turned([[0, 0], [.05, 0], [.04, .03], [0, .035]], 14), kind === 'enamel' ? color : BRASS, { x, y: top, z, rx: Math.PI }, 'plain', { rough: .3 })
  if (kind === 'enamel') { B.add(turned([[r, 0], [r * .86, .07], [r * .4, .13], [.03, .16], [.025, .2], [0, .2]], 28), color, { x, y: y - .02, z }, 'plain', { rough: .22 }); B.shade(turned([[0, .125], [.07, .125], [r * .4, .12], [r * .84, .065], [r * .985, 0]], 28), 0xfff2d8, { x, y: y - .02, z }, 'plain'); B.glow(orb(.04, 2), 0xffd59a, { x, y: y + .015, z }, .97) } else { shade(B, x, y, z, r * .55, r, .2, { color }) }
}
// a string of small lights through points
export function festoon(B, pts, n = 18, warm = 0xffb862) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); B.add(new THREE.TubeGeometry(curve, pts.length * 8, .0022, 4), 0x2a3326)
  for (let i = 0; i < n; i++) { const p = curve.getPoint((i + .5) / n); B.glow(orb(.0085, 1), warm, { x: p.x, y: p.y - .014, z: p.z, sy: 1.5 }, .99); B.add(drum(.0045, .0045, .012, 6), 0x2a3326, { x: p.x, y: p.y - .006, z: p.z }) }
}

// ---------- books ----------
const flat = (g, u, v) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = v } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g }
// Books in a row, `len` from the origin along +x, their backs towards +z; high: the tallest. A few lean, a gap here and there
export function books(B, x, y, z, len, ry = 0, seed = 1, { high = .25, deep = .17, small = false, full = .92 } = {}) {
  const r = rng(seed * 577 + 3), N = small ? 64 : 40, name = small ? 'smaryggar' : 'ryggar'
  B.at(x, y, z, ry, () => {
    let at = 0
    while (at < len - .014) {
      const t = Math.min(len - at, r.range(.014, small ? .028 : .044)), h = high * r.range(.68, .98), d = deep * r.range(.75, 1), k = Math.floor(r() * N), u = (k + .5) / N, lean = r() < .07 ? .13 : 0
      if (r() > full) { at += r.range(.03, .12); continue }
      if (t < .013) break
      B.at(at + t / 2, 0, 0, 0, () => {
        const g = new THREE.PlaneGeometry(t - .0015, h), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, (k + .04 + q.getX(i) * .92) / N)
        B.add(g, 0xffffff, { y: h / 2, z: .0006 }, 'weave', { art: name, rough: .55, relief: .5 }); B.add(flat(new THREE.BoxGeometry(t - .0015, h, d), u, .035), 0xffffff, { y: h / 2, z: -d / 2 }, 'weave', { art: name, rough: .6, relief: .5 }); B.add(slab(t - .005, .001, d - .008), 0xeadfc4, { y: h, z: -d / 2 - .002 }, 'paper'); B.things++
      }, { rz: lean })
      at += t + (lean ? h * .13 : 0)
    }
  })
}

// ---------- furniture ----------
// four legs under w × d, h high
export const legs = (B, w, d, h, t, color, surf = 'wood', slim = .7) => { for (const x of [-1, 1]) for (const z of [-1, 1]) B.add(new THREE.CylinderGeometry(t / 1.414, t / 1.414 * slim, h, 4).rotateY(Math.PI / 4).translate(0, h / 2, 0), color, { x: x * (w / 2 - t * .7), z: z * (d / 2 - t * .7) }, surf) }
export function table(B, x, z, w, d, h, ry, color, { surf = 'wood', apron = .09, leg = .06, legColor = color, top = .035 } = {}) {
  B.at(x, 0, z, ry, () => { B.add(bevel(w, top, d, .008), color, { y: h - top }, surf); legs(B, w - .04, d - .04, h - top, leg, legColor, surf); if (apron) { for (const s of [-1, 1]) { B.add(bevel(w - .16, apron, .02, .003), legColor, { y: h - top - apron, z: s * (d / 2 - .06) }, surf); B.add(bevel(.02, apron, d - .16, .003), legColor, { y: h - top - apron, x: s * (w / 2 - .06) }, surf) } } B.blob(0, 0, 0, w * .62, d * .62, .4) })
}
// a wooden chair, its back to -z
export function chair(B, x, z, ry, color = 0xe6dfcd, { cushion: c = null, y = 0, tall = .88 } = {}) {
  B.at(x, y, z, ry, () => {
    B.add(bevel(.4, .03, .38, .01), color, { y: .43 }, 'wood'); for (const s of [-1, 1]) { B.add(rod([s * .15, .43, .14], [s * .18, 0, .18], .016, 9, .012), color, {}, 'wood'); B.add(rod([s * .15, .43, -.14], [s * .18, 0, -.2], .016, 9, .012), color, {}, 'wood'); B.add(rod([s * .17, .45, -.16], [s * .185, tall, -.24], .014, 9), color, {}, 'wood'); B.add(rod([s * .166, .2, .16], [s * .166, .2, -.17], .009, 7), color, {}, 'wood') }
    B.add(rod([-.166, .24, 0], [.166, .24, 0], .009, 7), color, {}, 'wood'); for (let i = -2; i < 3; i++) B.add(rod([i * .062, .455, -.165], [i * .066, tall - .03, -.232], .0075, 7), color, {}, 'wood')
    B.add(pipe([[-.2, tall - .03, -.225], [-.1, tall + .02, -.245], [0, tall + .035, -.25], [.1, tall + .02, -.245], [.2, tall - .03, -.225]], .02, 14, 8), color, {}, 'wood'); if (c !== null) B.add(planar(pillow(.37, .35, .05, 7), .37, .35), 0xffffff, { y: .455 }, 'weave', { art: 'cushion' + c }); B.blob(0, 0, 0, .25, .25, .45)
  })
}
export function stool(B, x, z, r, h, color, top = null) { B.at(x, 0, z, 0, () => { B.add(drum(r, r * .96, .035, 24), color, { y: h - .035 }, 'wood'); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .4; B.add(rod([Math.cos(a) * r * .55, h - .03, Math.sin(a) * r * .55], [Math.cos(a) * r * .95, 0, Math.sin(a) * r * .95], .016, 8, .012), color, {}, 'wood') } if (top) B.add(planar(turned([[0, .05], [r * .7, .045], [r * .98, .02], [r * .9, 0], [0, 0]], 24), r * 2, r * 2), 0xffffff, { y: h }, 'weave', { art: top }); B.blob(0, 0, 0, r * 1.2, r * 1.2, .45) }) }
export function armchair(B, x, z, ry, color, { surf = 'weave', cushion: c = 3, wing = true, throwArt = null, y = 0 } = {}) {
  B.at(x, y, z, ry, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(turned([[0, 0], [.014, 0], [.024, .1], [.02, .14], [0, .14]], 10), 0x4a3020, { x: a * .27, z: b * .26 }, 'wood')
    B.add(soft(.66, .2, .64, .06), color, { y: .13 }, surf); B.add(pillow(.52, .54, .19, 8), color, { y: .3, z: .04 }, surf)
    for (const s of [-1, 1]) { B.add(soft(.14, .36, .6, .06), color, { x: s * .31, y: .22, z: .01 }, surf); B.add(rod([s * .31, .57, -.26], [s * .31, .57, .3], .075, 14), color, {}, surf); B.add(drum(.05, .05, .01, 14).rotateX(H), 0x4a3020, { x: s * .31, y: .57, z: .3 }, 'wood') }
    B.at(0, .3, -.27, 0, () => { B.add(soft(.6, .72, .16, .075), color, {}, surf); if (wing) for (const s of [-1, 1]) B.add(soft(.09, .46, .26, .04), color, { x: s * .285, y: .26, z: .1, ry: s * -.18 }, surf); for (let i = 0; i < 5; i++) B.add(orb(.011, 1), color, { x: (i % 3 - 1) * .15 + (i > 2 ? .075 : 0), y: i > 2 ? .4 : .53, z: .084 }, surf) }, { rx: -.16 })
    if (c !== null) cushion(B, c, .03, .62, -.12, .1, .38, { rx: 1.25 })
    if (throwArt) { const nx = 8, nz = 14; B.add(printed(cloth(nx, nz, (u, v) => { const t = v * 1.25; return t < .45 ? [-.3 + u * .36, .55 + t * 1.02, -.37 - t * .13] : t < .6 ? [-.3 + u * .36, 1.02 - Math.abs(t - .52) * .3, -.42 + (t - .45) * 1.2] : [-.3 + u * .36, 1.0 - (t - .6) * .92, -.24 + (t - .6) * .12 + Math.sin(u * 9) * .006] }), nx, nz), 0xffffff, {}, 'pile', { art: throwArt }) }
    B.blob(0, 0, 0, .44, .44, .6)
  })
}
// shelves: uprights and boards, open to +z, from its left end; returns the heights of the boards' upper sides
export function shelves(B, x, z, ry, w, d, h, n, color, { y = 0, back = true, surf = 'wood', t = .024, crown = true, foot = .07, backColor = color } = {}) {
  const out = []
  B.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) B.add(bevel(t, h, d, .004), color, { x: s * (w / 2 - t / 2) }, surf, { grain: 'y' })
    for (let i = 0; i < n; i++) { const v = foot + i * (h - foot - t) / (n - 1); B.add(bevel(w - t * 2, t, d - .012, .003), color, { y: v }, surf, { grain: 'x' }); out.push(y + v + t) }
    if (back) B.add(slab(w - .01, h, .01), backColor, { z: -d / 2 + .005 }, 'bead'); if (crown) B.add(bevel(w + .05, .035, d + .035, .01), color, { y: h, z: .012 }, surf, { grain: 'x' }); if (foot > .03) B.add(bevel(w - t * 2, foot, .016, .003), color, { z: d / 2 - .03 }, surf, { grain: 'x' }); B.blob(0, 0, d * .1, w * .55, d * .75, .5)
  })
  return out
}
export const knob = (B, x, y, z, color = BRASS, r = .013) => { B.add(orb(r, 1), color, { x, y, z: z + .014 }, 'brushed'); B.add(rod([x, y, z - .004], [x, y, z + .012], .005, 6), color, {}, 'brushed') }
export const cupPull = (B, x, y, z, color = BRASS) => B.add(new THREE.SphereGeometry(.03, 12, 5, 0, Math.PI, 0, H), color, { x, y, z, sx: 1.35, sy: .75, sz: .8 }, 'brushed')
// a chest of drawers or cupboard: its fronts by rows from the top: [height share, how many beside each other, 'drawer' | 'door']
export function chest(B, x, z, ry, w, d, h, rows, color, { front = color, top = color, pull = knob, surf = 'wood', y = 0, over = .02 } = {}) {
  B.at(x, y, z, ry, () => {
    B.add(bevel(w, h - .1, d, .005), color, { y: .07 }, surf); B.add(bevel(w - .04, .07, d - .05, .004), color, { z: -.01 }, surf); B.add(bevel(w + over * 2, .03, d + over, .009), top, { y: h - .03, z: over / 2 }, 'wood', { grain: 'x', rough: .35 })
    const H0 = h - .115; let v = h - .042; const sum = rows.reduce((a, q) => a + q[0], 0)
    for (const [share, n, kind] of rows) {
      const rh = share / sum * H0; v -= rh
      for (let i = 0; i < n; i++) { const fw = (w - .03) / n, u = -w / 2 + .015 + fw * (i + .5), zf = d / 2 + .009; B.add(bevel(fw - .012, rh - .012, .018, .005), front, { x: u, y: v + .006, z: zf }, surf, { grain: kind === 'door' ? 'y' : 'x' }); if (kind === 'door') { B.add(bevel(fw - .11, rh - .11, .008, .004), front, { x: u, y: v + .055, z: zf + .008 }, surf === 'wood' ? 'bead' : surf); pull(B, u + (i % 2 ? -1 : 1) * (fw / 2 - .035), v + rh * .72, zf + .01) } else if (fw > .55) for (const s of [-1, 1]) pull(B, u + s * fw * .28, v + rh / 2, zf + .01); else pull(B, u, v + rh / 2, zf + .01) }
    }
    B.blob(0, 0, 0, w * .57, d * .68, .55)
  })
}
// a bed, its head at -z, made up; h: the mattress' top
export function bed(B, x, z, ry, w, l, { color = WHITE, quilt = 'quiltA', h = .56, y = 0, head = 1.1, foot = .72, pillows = 2, throwArt = null } = {}) {
  B.at(x, y, z, ry, () => {
    for (const [zz, top] of [[-l / 2 + .02, head], [l / 2 - .02, foot]]) { for (const s of [-1, 1]) { B.add(turned([[0, 0], [.03, 0], [.034, .1], [.028, top * .5], [.036, top - .08], [.028, top], [.04, top + .03], [0, top + .06]], 14), color, { x: s * (w / 2 - .03), z: zz }, 'wood', { rough: .4 }) } B.add(bevel(w - .06, top - .42, .025, .006), color, { y: .32, z: zz }, 'bead'); B.add(bevel(w - .04, .05, .045, .012), color, { y: top - .1, z: zz }, 'wood') }
    for (const s of [-1, 1]) B.add(bevel(.026, .17, l - .06, .005), color, { x: s * (w / 2 - .03), y: .22 }, 'wood', { grain: 'z' })
    B.add(soft(w - .09, .24, l - .1, .06), 0xf1ece0, { y: h - .26 }, 'weave')
    const nx = 18, nz = 20; B.add(printed(cloth(nx, nz, (u, v) => { const a = (u - .5) * (w + .52), e = w / 2 + .01, over = Math.abs(a) - e, zz = -l / 2 + .52 + v * (l - .54), puff = Math.sin(u * 19) * Math.sin(v * 21) * .007; return over > 0 ? [Math.sign(a) * (e + Math.min(.025, over * .4) + Math.sin(v * 24) * .008 * over * 5), h + .035 - over * .98, zz] : [a, h + .05 + puff - Math.pow(Math.abs(a) / e, 8) * .016, zz] }), nx, nz), 0xffffff, {}, 'pile', { art: quilt, relief: .5 })
    B.add(soft(w - .02, .045, .26, .02), 0xf4efe2, { y: h + .035, z: -l / 2 + .55 }, 'weave')
    for (let i = 0; i < pillows; i++) { const u = (i - (pillows - 1) / 2) * (w * .47); B.add(pillow(Math.min(.62, w / pillows - .06), .42, .19, 9), 0xf6f2e8, { x: u, y: h - .02, z: -l / 2 + .3, rx: .22 }, 'weave') }
    if (throwArt) { const n1 = 14, n2 = 5; B.add(printed(cloth(n1, n2, (u, v) => { const a = (u - .5) * (w + .7), e = w / 2 + .035, over = Math.abs(a) - e; return over > 0 ? [Math.sign(a) * (e + .02), h + .05 - over, l / 2 - .62 + v * .46 + over * .1] : [a, h + .066 + Math.sin(u * 23 + v * 3) * .005, l / 2 - .62 + v * .46 + Math.sin(u * 5) * .02] }, .012), n1, n2), 0xffffff, {}, 'pile', { art: throwArt }) }
    if (!y) B.blob(0, 0, 0, w * .62, l * .56, .6)
  })
}
// a row of hooks on a board; hung: what is on each
export function hooks(B, x, y, z, ry, w, n, color = 0xe6dfcd, hung = []) { B.at(x, y, z, ry, () => { B.add(bevel(w, .1, .02, .005), color, { z: .01 }, 'wood', { grain: 'x' }); for (let i = 0; i < n; i++) { const u = (i + .5) / n * w - w / 2; B.add(pipe([[u, .03, .02], [u, .02, .05], [u, .04, .075], [u, .06, .07]], .006, 10, 6), IRON, {}, 'brushed'); if (hung[i]) put(B, hung[i], u, .04, .01) } }) }
// a small shelf on brackets; its top at y
export function ledge(B, x, y, z, ry, w, d, color = 0x9a6f45) { B.at(x, y, z, ry, () => { B.add(bevel(w, .025, d, .005), color, { y: -.025, z: d / 2 }, 'wood', { grain: 'x' }); for (const s of [-1, 1]) B.add(pipe([[s * (w / 2 - .08), -.16, .008], [s * (w / 2 - .08), -.06, .02], [s * (w / 2 - .08), -.03, d * .8]], .008, 10, 6), IRON, {}, 'brushed') }) }
