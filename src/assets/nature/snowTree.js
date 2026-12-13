// Trees for the snow globe: closer to the eye than the map's (tree.js), their boughs heavy with snow. Each gives its
// coloured parts (kit.js part), its foot at the origin, h tall.
import * as THREE from 'three/webgpu'
import { part, cyl } from '../../world/kit.js'
import { limb } from './moose.js'

const SNOW = 0xf1f6fb, SNOW2 = 0xdfe9f3, NEEDLE = [0x1f4a33, 0x245539, 0x1a4230]

// a skirt of boughs: an open cone whose hem is cut into drooping points
function skirt(r, h, pts, r0) {
  const g = new THREE.ConeGeometry(r, h, pts * 2, 1, true).toNonIndexed(), P = g.attributes.position
  for (let i = 0; i < P.count; i++) {
    if (P.getY(i) > 0) continue
    const x = P.getX(i), z = P.getZ(i), k = Math.round((Math.atan2(x, z) / (Math.PI * 2) + 1) * pts * 2) % (pts * 2)
    // (the same for every vertex on this point, so the hem stays closed)
    const w = k % 2 ? .74 : 1 + (Math.sin(k * 12.9 + r0 * 7) * .5) * .16
    P.setXYZ(i, x * w, P.getY(i) + h * (k % 2 ? .18 : .065 * Math.sin(k * 2.7 + r0)), z * w)
  }
  g.computeVertexNormals()
  return g.translate(0, h / 2, 0)
}

// snow: 0..1 how much of each skirt it covers
export function spruce(h, r, rnd, { snow = .8 } = {}) {
  const n = Math.max(4, Math.min(7, Math.round(h / 1.6))), p = [part(cyl(h * .012, h * .026, h * .9, 6), 0x4c382a)]
  for (let i = 0; i < n; i++) {
    const t = i / n, y = h * (.07 + t * .8), w = r * (1 - t * .86) * rnd.range(.93, 1.07), th = h * (.3 - t * .12), pts = t > .7 ? 6 : 8, ry = rnd() * 6, seed = rnd() * 9
    p.push(part(skirt(w, th, pts, seed), NEEDLE[Math.floor(rnd() * 3)], { y, ry }))
    if (snow) p.push(part(skirt(w * (.5 + snow * .38), th * .9, pts, seed), i % 2 ? SNOW : SNOW2, { y: y + th * (.36 - snow * .1), ry }))
  }
  if (snow) p.push(part(new THREE.ConeGeometry(r * .1, h * .09, 6), SNOW, { y: h * .97 }))
  return p
}

// a Scots pine: a tall bare trunk, red towards its top, and a crown of flat clouds with snow on them
export function pine(h, r, rnd) {
  const lean = rnd.range(-.04, .04) * h, p = [
    limb([0, 0, 0], [lean * .4, h * .45, 0], h * .024, h * .019, 0x6b4a37), limb([lean * .4, h * .45, 0], [lean, h * .92, 0], h * .019, h * .01, 0xb5673a)]
  for (let i = 0; i < 6; i++) {
    const t = i / 5, a = i * 2.4 + rnd(), d = r * (1 - t) * .85, y = h * (.62 + t * .32), x = lean + Math.cos(a) * d, z = Math.sin(a) * d, s = r * rnd.range(.55, .72) * (1.15 - t * .4)
    if (d > .2) {
      p.push(limb([lean * .8, y - h * .06, 0], [x, y, z], h * .008, h * .005, 0xa55f38, 5))
      // Small tufts peeking out beneath the snow at the ends of the branches.
      p.push(part(new THREE.IcosahedronGeometry(s * .45, 0), NEEDLE[2],
        { x: x + Math.cos(a) * s * .72, y: y - s * .1, z: z + Math.sin(a) * s * .72, sy: .56 }))
    }
    p.push(part(new THREE.IcosahedronGeometry(s, 1), NEEDLE[i % 3], { x, y, z, sy: .46 }), part(new THREE.IcosahedronGeometry(s * .92, 1), SNOW, { x, y: y + s * .17, z, sy: .4 }))
  }
  return p
}

// a birch, bare for the winter: white bark with black marks, thin branches with rime on them
export function birch(h, r, rnd) {
  const p = [limb([0, 0, 0], [0, h * .95, 0], h * .02, h * .006, 0xeeece6)]
  for (let i = 0; i < 7; i++) p.push(part(new THREE.BoxGeometry(h * .022, h * .006, h * .014), 0x25221f, { x: Math.cos(i * 2.1) * h * .011, y: h * (.06 + i * .075), z: Math.sin(i * 2.1) * h * .011, ry: -i * 2.1 }))
  for (let i = 0; i < 13; i++) {
    const t = i / 12, a = i * 2.4 + rnd() * .5, y = h * (.34 + t * .52), l = r * (1.15 - t * .65), tip = [Math.cos(a) * l, y + l * .95, Math.sin(a) * l]
    p.push(limb([0, y, 0], tip, h * .007, h * .003, 0xc9c2b8, 4))
    const drop = [tip[0] * 1.16, tip[1] - l * .42, tip[2] * 1.16]
    p.push(limb(tip, drop, h * .003, h * .001, SNOW2, 3))
    for (const s of [-1, 1]) { const m = tip.map((v, k) => [0, y, 0][k] + (v - [0, y, 0][k]) * .55); p.push(limb(m, [m[0] + Math.cos(a + s) * l * .42, m[1] + l * .4, m[2] + Math.sin(a + s) * l * .42], h * .0045, h * .002, SNOW2, 4)) }
  }
  return p
}
