// Both cruising boats face +x. Follow the same outline up from the keel so the painted
// bands wrap around the bow and transom without overlapping the hull.
import * as THREE from 'three/webgpu'
import { part, box, cyl } from '../../world/kit.js'

export function panels(vertices, color) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  return part(geo, color)
}

export function rod(a, b, radius, color) {
  const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start)
  const geo = cyl(radius, radius, delta.length(), 5)
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()))
  return part(geo, color, start)
}

export function hull(stern, bow, paint, trim) {
  const side = [[stern, .92], [-2, 1.14], [0, 1.2], [1.5, 1.1], [bow - 1.2, .76], [bow - .5, .39]]
  const outline = [...side, [bow, 0], ...side.slice().reverse().map(([x, z]) => [x, -z])]
  const ring = (y, width, length) => outline.map(([x, z]) => [x * length, y, z * width])
  const parts = []
  let lower = ring(-.58, .34, .82)
  function cap(points, color) {
    const faces = []
    for (let i = 1; i < points.length - 1; i++) faces.push(...points[0], ...points[i], ...points[i + 1])
    parts.push(panels(faces, color))
  }
  cap([...lower].reverse(), 0x25394a)
  function band(y, width, length, color) {
    const upper = ring(y, width, length), faces = []
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length
      faces.push(...lower[i], ...lower[j], ...upper[j], ...lower[i], ...upper[j], ...upper[i])
    }
    parts.push(panels(faces, color))
    lower = upper
  }
  band(.09, .89, .95, 0x25394a)
  band(.2, .93, .97, trim)
  band(.64, 1, 1, paint)
  band(.72, 1.01, 1.005, 0x263745)
  band(.8, 1, 1, 0xfff8eb)
  cap(lower, 0xeee7d7)

  // Stainless bow pulpit and a teak cockpit with padded benches aft.
  const steel = 0xc1ced0
  parts.push(part(box(1.45, .05, 1.55), 0xb97948, { x: stern + .85, y: .8 }))
  for (const sign of [-1, 1]) {
    const rail = [...side.slice(3), [bow, 0]].map(([x, z]) => [x * .96, 1.23, sign * z * .92])
    for (let i = 0; i < rail.length - 1; i++) {
      const [x, y, z] = rail[i]
      parts.push(rod([x, .8, z], [x, y, z], .028, steel), rod(rail[i], rail[i + 1], .032, steel))
    }
    parts.push(part(box(1.26, .24, .33), trim, { x: stern + .85, y: .84, z: sign * .61 }),
      part(box(1.28, .09, .35), 0xfff4db, { x: stern + .85, y: 1.08, z: sign * .61 }))
  }
  return parts
}
