// High-detail vegetation (src/assets-hd/README.md): the old trees' three kinds (spruce 0, pine 1, birch 2; tree.js) built
// again in the SAME frame, so an old tree's placement (x, z, kind, scale s, turn a, the same vertical variation) puts a
// new one on top of it: the crown fills the same envelope (the old crowns' radius and height), the trunk stands the
// same height. What is new: a real trunk with bark, limbs and branches, foliage drawn as hundreds of needle sprays and leaf
// clusters on alpha-tested cards (one instanced mesh per kind and part; the wind of tree.js moves them), and the ground
// cover that shows only close by: grass tufts, shrubs and wild flowers.
//
// Trees are built unit-size (the old crowns' own frame, scale 1) and scaled per instance like the old ones are.
import * as THREE from 'three/webgpu'
import { Builder } from './hdkit.js'
import { rng } from '../world/geo.js'
import { LEAVES, BARK } from '../assets/nature/tree.js'

export const KIND = { spruce: 0, pine: 1, birch: 2 }
// each old crown's reach: its radius and its top, at scale 1 (tree.js crownGeos' bounds)
export const REACH = [{ r: 2.7, top: 8.5 }, { r: 2.2, top: 8.5 }, { r: 2.1, top: 8.1 }]

// the vertical variation the old forest gives each tree (treechunks.js: syBase = s * (.85 + hash * .34)); in the game that is
// a byte of the tree's hash, here a hash of its place so old and new agree
export const tall = t => t.s * (.85 + (Math.abs(Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453) % 1) * .34)

// A card seen from behind would get its normal flipped by a double-sided material, and our normals point out of the crown
// (not out of the card), so the far side of every crown would turn black. So the cards are single-sided and doubled
// here: a copy with the winding reversed and the same normals, drawn by a front-face material.
export function bothSides(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, out = new THREE.BufferGeometry()
  for (const [name, a] of Object.entries(g.attributes)) {
    const n = a.itemSize, src = a.array, dst = new Float32Array(src.length * 2)
    dst.set(src)
    // (each triangle's second and third vertices swap places)
    for (let t = 0; t < a.count; t += 3) for (const [i, j] of [[0, 0], [1, 2], [2, 1]]) for (let c = 0; c < n; c++) dst[src.length + (t + i) * n + c] = src[(t + j) * n + c]
    out.setAttribute(name, new THREE.BufferAttribute(dst, n))
  }
  return out
}

// ---------- building blocks ----------
// a tapered limb from a to b (radius r0 to r1), `seg` sides, bark texture u along it
function limb(b, mat, color, a, c, r0, r1, seg = 6) {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = d.length()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true).translate(0, len / 2, 0)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, r0 * 5), uv.getY(i) * len * .8)
  b.geometry(mat, g, color, new THREE.Matrix4().compose(new THREE.Vector3(...a), q, new THREE.Vector3(1, 1, 1)))
}
// a leaf card: a quad from `at` with its centre line along `dir` (length len, width wid), bent down by `droop` at the
// tip, painted with atlas tile `tile` of 3 (the card is seen from both sides: the material is double-sided)
function card(b, mat, color, at, dir, len, wid, tile, droop = 0, roll = 0) {
  const d = new THREE.Vector3(...dir).normalize(), side = new THREE.Vector3(0, 1, 0).cross(d)
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
  side.normalize().applyAxisAngle(d, roll)
  const up = new THREE.Vector3().crossVectors(d, side)
  const P = (t, s, dr = 0) => [at[0] + d.x * len * t + side.x * wid * s + up.x * dr, at[1] + d.y * len * t + side.y * wid * s + up.y * dr - droop * t * t * len, at[2] + d.z * len * t + side.z * wid * s + up.z * dr]
  const u0 = tile / 3, u1 = (tile + 1) / 3
  // (two segments along the card, so it bends)
  const rows = [0, .5, 1]
  for (let i = 0; i < 2; i++) {
    const t0 = rows[i], t1 = rows[i + 1]
    b.quad(mat, P(t0, -.5), P(t0, .5), P(t1, .5), P(t1, -.5), color, { uv: [[u0, t0], [u1, t0], [u1, t1], [u0, t1]] })
  }
}

const shadeOf = (c, k) => { const r = Math.min(255, (c >> 16 & 255) * k), g = Math.min(255, (c >> 8 & 255) * k), b = Math.min(255, (c & 255) * k); return r << 16 | g << 8 | b }

// Spruce: a straight trunk, a whorl of drooping boughs every step up (each a spray of needles on a card, with a second
// card under it), the boughs shorter and steeper towards the leader, a dense inner cone so no light shows through
function spruce(b, r) {
  const { r: R, top } = REACH[0]
  limb(b, 'bark', 0xcdbba6, [0, -.3, 0], [0, top - .6, 0], .36, .05, 7)
  const tiers = 22
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y = 1.55 + k * (top - 2.3), rad = R * Math.pow(1 - k, .9) * .9 + .12, n = Math.round(11 - k * 5)
    const turn = r() * 6.28, dark = 1 - .32 * (1 - k)
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * 6.283 + r.range(-.2, .2), dir = [Math.cos(a), -.1 - k * .05, Math.sin(a)], len = rad * r.range(.9, 1.02), wid = 1.15 + (1 - k) * .45
      card(b, 'leaf', shadeOf(0xffffff, dark * r.range(.88, 1.06)), [0, y + r.range(-.12, .12), 0], dir, len, wid, 0, .2 + (1 - k) * .1, r.range(-.25, .25))
      if (i % 2 === 0) card(b, 'leaf', shadeOf(0xffffff, dark * .8), [0, y - .25, 0], dir, len * .75, wid * .9, 0, .3, r.range(-.5, .5))
    }
  }
  // the leader
  card(b, 'leaf', 0xffffff, [0, top - 1.1, 0], [.04, 1, .02], 1.35, .8, 0, 0, 0)
  card(b, 'leaf', 0xffffff, [0, top - 1.1, 0], [.04, 1, .02], 1.35, .8, 0, 0, Math.PI / 2)
}
// Pine: a tall, bare trunk (scaly red-brown bark high up), three or four limbs near the top, each ending in tufts of
// long needles; the crown is a flat, irregular fan
function pine(b, r) {
  limb(b, 'bark', 0xe0b08c, [0, -.3, 0], [.15, 5.6, 0], .3, .1, 7)
  limb(b, 'bark', 0xe0a070, [.15, 5.6, 0], [.3, 8.1, .1], .1, .03, 6)
  for (let l = 0; l < 6; l++) {
    const a = l / 6 * 6.28 + r(), y = 5.2 + r.range(0, 1.6), reach = 1.15 + r.range(0, .5)
    const end = [Math.cos(a) * reach, y + .55, Math.sin(a) * reach]
    limb(b, 'bark', 0xd89a68, [.15 + Math.cos(a) * .05, y - .2, Math.sin(a) * .05], end, .09, .03, 5)
    // a cluster of needle tufts at each limb's end and along it
    for (let t = 0; t < 10; t++) {
      const p = .35 + t * .065, at = [end[0] * p, y - .2 + (end[1] - y + .2) * p, end[2] * p], aa = a + r.range(-1.1, 1.1)
      for (let q = 0; q < 3; q++) card(b, 'leaf', shadeOf(0xffffff, r.range(.82, 1.05)), at, [Math.cos(aa), r.range(.1, .5), Math.sin(aa)], 1, 1, 1, .3, q * 1.05 + r())
    }
  }
  card(b, 'leaf', 0xffffff, [.3, 8.0, .1], [0, 1, 0], .9, .9, 1, 0, 0); card(b, 'leaf', 0xffffff, [.3, 8.0, .1], [0, 1, 0], .9, .9, 1, 0, Math.PI / 2)
}
// Birch: a pale trunk with dark marks that forks above head height into a few leaning stems, thin limbs and drooping
// twigs, and clusters of small leaves on them
function birch(b, r) {
  limb(b, 'bark', 0xffffff, [0, -.3, 0], [.1, 3.6, 0], .24, .15, 8)
  const stems = [[.1, 3.6, 0], [-.25, 3.9, .18], [.2, 4.1, -.2]]
  for (let s = 0; s < 3; s++) {
    const a = s * 2.1 + .6, top = [Math.cos(a) * .9, 6.8 + r.range(-.4, 1), Math.sin(a) * .9]
    limb(b, 'bark', 0xf6f3ea, stems[s], top, .13, .03, 6)
    // side limbs on each stem
    for (let q = 0; q < 9; q++) {
      const p = .15 + q * .09, from = stems[s].map((v, i) => v + (top[i] - v) * p), aa = a + r.range(-2, 2), reach = .9 + r.range(0, .6)
      const to = [from[0] + Math.cos(aa) * reach, from[1] + r.range(.2, .9), from[2] + Math.sin(aa) * reach]
      limb(b, 'bark', 0xeae7dc, from, to, .05, .015, 5)
      for (let t = 0; t < 4; t++) {
        const e = [from[0] + (to[0] - from[0]) * (.4 + t * .2), from[1] + (to[1] - from[1]) * (.5 + t * .25), from[2] + (to[2] - from[2]) * (.5 + t * .25)]
        const sz = r.range(1, 1.4)
        card(b, 'leaf', shadeOf(0xffffff, r.range(.85, 1.08)), e, [Math.cos(aa + t), r.range(-.1, .5), Math.sin(aa + t)], sz, sz, 2, .5, r() * 6)
        card(b, 'leaf', shadeOf(0xffffff, r.range(.8, 1)), e, [Math.cos(aa - t), r.range(-.4, .2), Math.sin(aa - t)], sz * .9, sz * .9, 2, .6, r() * 6)
      }
    }
    card(b, 'leaf', 0xffffff, top, [0, 1, 0], 1.4, 1.4, 2, 0, 0); card(b, 'leaf', 0xffffff, top, [0, 1, 0], 1.4, 1.4, 2, 0, Math.PI / 2)
  }
}

// the three trees as geometries { bark, leaf } at scale 1 (built once; cached): the Builder's geometries by key
let treeCache = null
export function treeModels() {
  if (treeCache) return treeCache
  const out = []
  for (const [i, make] of [spruce, pine, birch].entries()) {
    const b = new Builder()
    make(b, rng(101 + i * 17))
    const geos = b.geometries()
    // the foliage is lit as a soft volume, not as flat cards: normals point out from the crown's middle and a little up
    const leaf = geos.get('leaf'), P = leaf.attributes.position, N = leaf.attributes.normal, cy = REACH[i].top * (i === 0 ? .42 : .8)
    const v = new THREE.Vector3()
    for (let q = 0; q < P.count; q++) { v.set(P.getX(q), P.getY(q) - cy, P.getZ(q)).normalize(); v.y = v.y * .6 + .45; v.normalize(); N.setXYZ(q, v.x, v.y, v.z) }
    out.push({ bark: geos.get('bark'), leaf: bothSides(leaf), tris: b.triangles + leaf.attributes.position.count / 3 })
  }
  return treeCache = out
}

// ---------- foliage atlas: three tiles (spruce sprig, pine tuft, birch leaves) ----------
export function foliageTexture() {
  const S = 256, cv = document.createElement('canvas')
  cv.width = S * 3; cv.height = S
  const g = cv.getContext('2d'), r = rng(77)
  g.lineCap = 'round'
  // 0: a spruce bough: a twig with needle pairs along it, longest in the middle, a few small side shoots
  const sprig = (x0, y0, ang, len, w, depth) => {
    const dx = Math.cos(ang), dy = Math.sin(ang)
    g.strokeStyle = '#8a8f7a'; g.lineWidth = w * .5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx * len, y0 + dy * len); g.stroke()
    const n = Math.round(len / 5)
    for (let i = 1; i < n; i++) {
      const t = i / n, px = x0 + dx * len * t, py = y0 + dy * len * t, nl = w * (1.1 - Math.abs(t - .45)) * r.range(.8, 1.1)
      for (const sg of [-1, 1]) {
        const a = ang + sg * r.range(.7, 1.15)
        const lum = 150 + r() * 90
        g.strokeStyle = `rgb(${lum * .86},${lum},${lum * .8})`; g.lineWidth = 2.2
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * nl, py + Math.sin(a) * nl); g.stroke()
      }
    }
    if (depth > 0) for (const t of [.3, .55, .75]) for (const sg of [-1, 1]) sprig(x0 + dx * len * t, y0 + dy * len * t, ang + sg * .75, len * (.5 - t * .25), w * .55, depth - 1)
  }
  sprig(S / 2, S - 6, -Math.PI / 2, S - 20, 62, 1)
  // 1: a pine tuft: bundles of long needles fanning out of the bottom middle
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + r.range(-1.05, 1.05), l = r.range(S * .55, S * .93), x0 = S + S / 2 + r.range(-6, 6), lum = 120 + r() * 120
    g.strokeStyle = `rgb(${lum * .8},${lum},${lum * .72})`; g.lineWidth = 1.6
    g.beginPath(); g.moveTo(x0, S - 4); g.quadraticCurveTo(x0 + Math.cos(a) * l * .5 + r.range(-8, 8), S - 4 + Math.sin(a) * l * .5, x0 + Math.cos(a) * l, S - 4 + Math.sin(a) * l); g.stroke()
  }
  // 2: a birch spray: a thin twig and many small toothed leaves, light and dark
  g.strokeStyle = '#8a8570'; g.lineWidth = 3; g.beginPath(); g.moveTo(S * 2.5, S - 4); g.quadraticCurveTo(S * 2.5 + 20, S * .5, S * 2.5 - 8, 10); g.stroke()
  for (let i = 0; i < 70; i++) {
    const t = r(), x = S * 2.5 + Math.sin(t * 3) * 14 + r.range(-S * .38, S * .38) * (1 - Math.abs(t - .5) * .5), y = 10 + (S - 20) * (1 - t) + r.range(-18, 18), a = r() * 6.28, lum = 150 + r() * 100
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${lum * .9},${lum},${lum * .75})`
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(10, -9, 22, -6, 28, 0); g.bezierCurveTo(22, 7, 10, 10, 0, 0); g.fill()
    g.strokeStyle = `rgba(0,0,0,.25)`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 0); g.stroke(); g.restore()
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// the pale-to-dark leaf tints each kind is painted with (the old palette, tree.js LEAVES, per instance by its hash)
export const leafTint = (kind, hash) => LEAVES[kind][hash % LEAVES[kind].length]
export const barkTint = kind => BARK[kind]
