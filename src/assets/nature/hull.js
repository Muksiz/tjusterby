// What the boats' hulls are built with. All face +x. hull() is the yacht's (sailboat.js): it follows one outline up from the
// keel, so that the painted bands wrap round the bow and transom without overlapping. shell(), deck() and block() shape
// finer ones from their own lines: the motor boat's (motorboat.js) and Lovisa's cargo ship's (assets/lovisa/ship.js).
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

// The faces of a grid of points (rows of as many each), smooth within it, its edges sharp; flip turns them the other way.
// (Where two of its points are one, as at a stem, only the half of the face that is there.)
export function sheet(rows, color, flip = false) {
  const n = rows[0].length, all = rows.flat(), geo = new THREE.BufferGeometry(), index = []
  const same = (i, j) => all[i].every((v, k) => Math.abs(v - all[j][k]) < 1e-6), tri = (i, j, k) => { if (!same(i, j) && !same(j, k) && !same(i, k)) index.push(...(flip ? [i, k, j] : [i, j, k])) }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(all.flat(), 3))
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) {
    const a = j * n + i, b = a + 1, c = b + n, d = a + n
    tri(a, b, c); tri(a, c, d)
  }
  geo.setIndex(index)
  geo.computeVertexNormals()
  return part(geo, color)
}
const port = row => row.map(([x, y, z]) => [x, y, -z])

// A hull from its starboard lines, lowest first, each as many points [x, y, z] from the stern to the stem: a band of
// colors[i] between line i and the next, on both sides and across the transom.
export function shell(lines, colors) {
  return colors.flatMap((color, i) => {
    const a = lines[i], b = lines[i + 1]
    return [sheet([a, b], color), sheet([port(a), port(b)], color, true), sheet([[port(a)[0], a[0]], [port(b)[0], b[0]]], color)]
  })
}

// What closes a line across the hull, facing up: a deck (or facing down, a bottom: under). from, to: the points it covers.
export function deck(line, color, { from = 0, to = line.length - 1, under = false } = {}) {
  const l = line.slice(from, to + 1)
  return sheet([l, port(l)], color, under)
}

// A solid from its side view, points [x, y] against the clock seen from starboard, half(x, y) wide to either side: a
// cabin whose walls lean in, a cowling, a wedge.
export function block(profile, half, color) {
  const w = typeof half === 'number' ? () => half : half, side = profile.map(([x, y]) => [x, y, w(x, y)]), faces = []
  for (let i = 1; i + 1 < side.length; i++) {
    faces.push(...side[0], ...side[i], ...side[i + 1])
    faces.push(...port([side[0], side[i + 1], side[i]]).flat())
  }
  side.forEach((a, i) => {
    const b = side[(i + 1) % side.length], [A, B] = port([a, b])
    faces.push(...a, ...A, ...B, ...a, ...B, ...b)
  })
  return panels(faces, color)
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
