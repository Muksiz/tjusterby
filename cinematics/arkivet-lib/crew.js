// Nightfall's worker heads. Adapted from src/assets/people/{features,worker,person}.js with local geometry helpers.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const skin = [0xf0c6a4, 0xe0b08a, 0xf3d2b8]
const HATS = [0xf4f4f0, 0xf2c61f, 0xf4f4f0, 0x2f6fd1]
const cyl = (r, b, h, n) => new THREE.CylinderGeometry(r, b, h, n).translate(0, h / 2, 0)
function part(g, color, { x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0 }) {
  const count = g.attributes.position.count,
    rgb = new Float32Array(count * 3),
    tint = new THREE.Color(color)
  for (let i = 0; i < count; i++) tint.toArray(rgb, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
  return g.scale(sx, sy, sz).rotateY(ry).translate(x, y, z)
}
const ink = 0x231e1d
const ball = () => new THREE.SphereGeometry(1, 6, 4)
// whether the i:th of a kind of people wears glasses: about one in four, on no beat with skin, hair or shirts
export const wearsGlasses = i => [1, 4, 8].includes(i % 11)

export function features(skin, y, radius, yaw = 0, surprised = false, glasses = false) {
  const parts = [
    part(ball(), skin, { y: -0.12, z: 0.97, sx: 0.15, sy: 0.13, sz: 0.19 }),
    part(ball(), 0x75392e, { y: -0.45, z: 0.9, sx: 0.23, sy: surprised ? 0.21 : 0.045, sz: 0.055 }),
  ]
  // (the bridge over the nose)
  if (glasses) parts.push(part(new THREE.BoxGeometry(0.24, 0.047, 0.05), ink, { y: 0.12, z: 1.08 }))
  for (const s of [-1, 1]) {
    const x = s * 0.37
    parts.push(
      part(ball(), skin, { x: s * 0.95, sx: 0.13, sy: 0.24, sz: 0.16 }),
      part(ball(), 0xf6f3eb, { x, y: 0.1, z: 0.93, sx: 0.15, sy: 0.15, sz: 0.09 }),
      part(ball(), 0x243546, { x, y: 0.1, z: 1, sx: 0.078, sy: 0.078, sz: 0.05 }),
    )
    if (glasses)
      parts.push(
        part(new THREE.TorusGeometry(0.24, 0.032, 3, 10), ink, { x, y: 0.1, z: 1.08 }),
        part(new THREE.BoxGeometry(0.044, 0.044, 1.12), ink, { x: s * 0.79, y: 0.1, z: 0.55, ry: -s * 0.32 }),
      )
  }
  return parts.map(g => g.scale(radius, radius, radius).rotateY(yaw).translate(0, y, 0))
}

export function workerHead(i, look) {
  const p = [],
    hat = look.hat ?? HATS[i % HATS.length],
    face = skin[i % skin.length]
  p.push(...features(face, 1.56, 0.14, 0, false, look.glasses ?? wearsGlasses(i)))
  // the head and the hard hat (a dome with a brim)
  p.push(part(new THREE.SphereGeometry(0.14, 9, 7), face, { y: 1.56 }))
  // hair down the back of the head and over the ears; bareheaded, over the crown too. The beard goes round the chin
  if (look.hair != null) {
    p.push(part(new THREE.SphereGeometry(0.15, 10, 6, Math.PI, Math.PI, 0, 1.9), look.hair, { y: 1.565 }))
    if (hat === false) p.push(part(new THREE.SphereGeometry(0.152, 10, 6, 0, Math.PI * 2, 0, 1.15), look.hair, { y: 1.575 }))
  }
  if (look.beard != null) p.push(part(new THREE.SphereGeometry(0.1, 8, 6), look.beard, { y: 1.47, z: 0.055, sy: 0.72, sz: 0.85 }))
  if (hat !== false)
    p.push(
      part(new THREE.SphereGeometry(0.165, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, { y: 1.6 }),
      part(cyl(0.2, 0.2, 0.025, 10), hat, { y: 1.6 }),
    )
  return p
}

export function face(i, hat) {
  const geometry = mergeGeometries(workerHead(i, { hat, glasses: i === 1, hair: [0x694938, 0x806344, 0x8d8a86][i] }))
  return new THREE.Mesh(geometry.translate(0, -1.4, 0), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }))
}
