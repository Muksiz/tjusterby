// What the insides of the player's two cars are built with (cockpit.js: the BMW's, supracabin.js: the Supra's): the colours,
// blocks, rounded pads, stitching and mirrors, and their shading, baked into the vertices so that nothing is lit at run
// time. In the car's model space: +X forward, +Z the passenger's side.
import * as THREE from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { merge, part } from '../../world/kit.js'

export const leather = 0x191c23, black = 0x080a10, pad = 0x272d36, alloy = 0x8994a1, edge = 0x46525f
export const red = 0xe82e3d, blue = 0x3889ec, ice = 0x6bbdff
export const box = (color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), color, { x, y, z, rz, rx, ry })
export const ring = (color, y, z, radius, width, x = 0) =>
  part(new THREE.TorusGeometry(radius, width, 8, 48).rotateY(-Math.PI / 2), color, { x, y, z })
export const button = (color, x, y, z, radius) =>
  part(new THREE.CylinderGeometry(radius, radius, .008, 16).rotateZ(Math.PI / 2), color, { x, y, z })

// Bake soft cabin shading once. Avoid extra lights, shadows and shader
// variants for the instrument panel and controls.
export function shadeTrim(parts) {
  const geo = merge(parts), { normal, color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const k = .74 + .51 * normal.getY(i) - .16 * normal.getX(i)
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}

// Tinted mirror glass. Bake a soft sky/ground gradient into the vertices
// rather than drawing the whole world again for each mirror.
export function mirror(x, y, z, width, height, angle) {
  const geo = part(new THREE.PlaneGeometry(width, height, 12, 12).rotateY(-Math.PI / 2),
    edge, { x, y, z, ry: angle })
  const { position, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const v = (position.getY(i) - y) / height, u = (position.getZ(i) - z) / width
    const light = (.1 + .085 * Math.tanh(10 * v) + .11 * Math.exp(-((v - .13) ** 2) * 28) +
      .048 * Math.exp(-((u + .22) ** 2) * 48)) * (1 - 1.6 * u * u)
    position.setY(i, y + v * height * (1 - .5 * u * u))
    color.setXYZ(i, light * .69, light * .89, light * 1.1)
  }
  return geo
}

// ---------- the Supra's finer pieces ----------
// A block with rounded edges (r), and more steps round them for what is seen up close. Every one of the same steps has the
// same corners and normals, so those are worked out once: there are a couple of hundred, all made as one gets into the car
const rounded = {}
export function pillow(color, x, y, z, w, h, d, r, rz = 0, rx = 0, ry = 0, steps = 1) {
  // (built 4 wide with radius 1, a corner is a ±1 and its normal)
  const { position, normal } = (rounded[steps] ??= new RoundedBoxGeometry(4, 4, 4, steps, 1)).attributes, n = normal.array, at = new Float32Array(n.length)
  r = Math.min(r, w / 2, h / 2, d / 2)
  const half = [w / 2 - r, h / 2 - r, d / 2 - r]
  for (let i = 0; i < at.length; i++) at[i] = (position.array[i] - n[i]) * half[i % 3] + n[i] * r
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(n.slice(), 3))
  return part(geo, color, { x, y, z, rz, rx, ry })
}

// a flat outline [[x, y]...] made w thick across the car at z, leaning in by lean for every metre up from y0
export function sheet(color, outline, z, w, lean = 0, y0 = 0) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: false })
  const { position } = geo.attributes
  for (let i = 0; i < position.count; i++) position.setZ(i, position.getZ(i) + z - w / 2 - lean * (position.getY(i) - y0))
  return part(geo, color)
}

const X = new THREE.Vector3(1, 0, 0)
// a seam sewn from a to b: n stitches, w thick
export function seam(color, a, b, n, w = .003) {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), length = way.length()
  const turn = new THREE.Quaternion().setFromUnitVectors(X, way.clone().normalize())
  const stitch = part(new THREE.BoxGeometry(length / n * .62, w, w).applyQuaternion(turn), color)
  return Array.from({ length: n }, (_, i) => stitch.clone().translate(...from.clone().addScaledVector(way, (i + .5) / n).toArray()))
}

// parts built round their own origin, put in their place (YZX: ry turns what rz has tilted)
export function placed(parts, { x = 0, y = 0, z = 0, ry = 0, rz = 0 }) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YZX')).setPosition(x, y, z)
  for (const g of parts) g.applyMatrix4(m)
  return parts
}

// Mirror glass with a picture painted into its vertices (look(u, v) → [r, g, b] linear, u and v -1..1, u towards +z), so the
// world isn't drawn again for it. It faces -x round the origin; its corners are rounded and taper makes the +z end taller.
export function mirrorGlass(width, height, nu, nv, look, taper = 0) {
  const geo = part(new THREE.PlaneGeometry(2, 2, nu, nv).rotateY(-Math.PI / 2), 0xffffff), { position, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const v = position.getY(i), u = position.getZ(i)
    position.setXYZ(i, 0, v * height / 2 * (1 + taper * u) * (1 - .34 * u ** 10), u * width / 2)
    color.setXYZ(i, ...look(u, v))
  }
  return geo
}

// Soft light in the cabin, baked once: from above and through the side windows, less of it down by the floor
export function shadeCabin(parts) {
  const geo = merge(parts), { position, normal, color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const low = Math.min(1, Math.max(.42, .42 + (position.getY(i) - .36) * 1.25))
    const k = (.8 + .42 * normal.getY(i) - .13 * normal.getX(i) + .12 * Math.abs(normal.getZ(i))) * low
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}

// What can never turn its front to the eye is left out: nothing in here is seen from anywhere but the driver's seat, whose
// eye moves by no more than slack (the back of a seat, the inside of a pad and the like: about half the triangles)
export function seenFrom([x, y, z], geo, slack = .05) {
  const p = geo.attributes.position.array, keep = []
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz)
    if (l > 0 && (x - p[i]) * nx + (y - p[i + 1]) * ny + (z - p[i + 2]) * nz > -slack * l) keep.push(i / 3)
  }
  const out = new THREE.BufferGeometry()
  for (const [name, { array }] of Object.entries(geo.attributes)) {
    const a = new Float32Array(keep.length * 9)
    keep.forEach((v, k) => a.set(array.subarray(v * 3, v * 3 + 9), k * 9))
    out.setAttribute(name, new THREE.BufferAttribute(a, 3))
  }
  return out
}

// Far from the map's middle (the E18 to Lovisa is 10,000 units out) a graphics card's 32-bit numbers are too coarse for a
// dash an arm's length off, which then trembles and flickers. So the way from the model to the eye is worked out in
// JavaScript's 64 bits for whatever is drawn inside the car.
const NEAR_EYE = THREE.TSL.context({ modelViewMatrix: THREE.TSL.highpModelViewMatrix, modelNormalViewMatrix: THREE.TSL.highpModelNormalViewMatrix })
export function nearEye(material) {
  material.contextNode = NEAR_EYE
  return material
}
