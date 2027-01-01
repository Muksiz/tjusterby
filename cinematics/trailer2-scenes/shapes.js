// Round and bent shapes for the close-ups of the S1000RR and its rider (finebike.js, rider.js), all as parts with their colour
// in the vertices (src/world/kit.js).
import * as THREE from 'three/webgpu'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { part } from '../../src/world/kit.js'
import { tau, sin, cos } from '../trailer/art/workshop.js'

export const V = (x, y, z) => new THREE.Vector3(x, y, z)

// Smooth where faces meet at less than `angle`. (The add-on joins corners within a centimetre: it gets them in millimetres.)
export function smooth(g, angle = .72) {
  g.scale(1000, 1000, 1000)
  const n = toCreasedNormals(g, angle)
  g.scale(.001, .001, .001)
  g.setAttribute('normal', n.attributes.normal)
  return g
}

// A tube through [x, y, z, half its width (sideways), half its depth], rounded at the ends. crease(u, a): how much thicker it is
// u along it (0 to 1) and a round it (0: sideways, PI / 2: its front), as a part of its radius.
export function limb(color, points, { crease = () => 0, around = 48, along = 14, ends = [1, 1] } = {}) {
  const line = new THREE.CatmullRomCurve3(points.map(p => V(...p)), false, 'centripetal')
  const n = (points.length - 1) * along, at = k => points[Math.max(0, Math.min(points.length - 1, k))]
  const size = (u, i) => {
    const x = u * (points.length - 1), k = Math.min(points.length - 2, Math.floor(x)), f = x - k
    const [a, b, c, d] = [k - 1, k, k + 1, k + 2].map(j => at(j)[i])
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
  }
  const rings = []
  const ring = (u, grow, push) => {
    const c = line.getPoint(u), t = line.getTangent(u)
    const side = V(0, 0, 1).addScaledVector(t, -t.z).normalize(), front = side.clone().cross(t)
    const w = size(u, 3), d = size(u, 4)
    c.addScaledVector(t, push * Math.min(w, d))
    rings.push(Array.from({ length: around }, (_, i) => {
      const a = i / around * tau, k = grow * (1 + crease(u, a))
      return c.clone().addScaledVector(side, cos(a) * w * k).addScaledVector(front, sin(a) * d * k)
    }))
  }
  const dome = [.05, .35, .62, .82, .95]
  if (ends[0]) for (const r of dome) ring(0, r, -Math.sqrt(1 - r * r) * ends[0])
  for (let i = 0; i <= n; i++) ring(i / n, 1, 0)
  if (ends[1]) for (const r of dome.toReversed()) ring(1, r, Math.sqrt(1 - r * r) * ends[1])
  const pos = []
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < around; j++) {
    const k = (j + 1) % around, [a, b, c, d] = [rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j]]
    for (const p of [a, c, b, a, d, c]) pos.push(p.x, p.y, p.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return part(g, color)
}
export const bevelled = (c, w, h, d, r, o) => part(new RoundedBoxGeometry(w, h, d, 4, r), c, o)
