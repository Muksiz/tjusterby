// Metres, +Y up, +Z towards the audience. All surfaces are generated for the film.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rng, noise2 } from '../../intro/lib/rand.js'
export { T, rng }
export { ease as E } from '../film.js'
export const { sin, cos, PI } = Math,
  tau = 2 * PI
export const V = (...xyz) => new T.Vector3(...xyz)
export const black = 0x17181c,
  cream = 0xf5ebd6,
  red = 0x9b291d
export const mix = (a, b, k) => a + (b - a) * k
export const range = (n, make) => Array.from({ length: n }, (_, i) => make(i))
export function put(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function node(p, ...xyz) {
  return put(p, new T.Group(), ...xyz)
}
export function finish(color, roughness = 0.7, metalness = 0, more = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...more })
}
export const steel = finish(0xbbc5c6, 0.245, 0.88),
  brass = finish(0xe4b958, 0.23, 0.8),
  iron = finish(0x303638, 0.39, 0.62)
export const glass = finish(0x91bbd1, 0.09, 0.19, {
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
  side: T.DoubleSide,
})
export const lit = (color, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) })
export function light(p, c, power, ...pos) {
  return put(p, new T.PointLight(c, power), ...pos)
}
const palette = new Map()
function material(m) {
  if (m.isMaterial) return m
  if (!palette.has(m)) palette.set(m, finish(m))
  return palette.get(m)
}
export function form(p, g, m, ...pos) {
  const o = put(p, new T.Mesh(g, material(m)), ...pos)
  o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial
  o.receiveShadow = true
  return o
}
const sphere = new T.SphereGeometry(1, 48, 32),
  unit = new T.BoxGeometry(),
  barrel = new T.CylinderGeometry(1, 1, 1, 48)
export function oval(p, m, x, y, z, a, b = a, c = a) {
  const o = form(p, sphere, m, x, y, z)
  o.scale.set(a, b, c)
  return o
}
export function slab(p, m, x, y, z, w, h, d, r = 0) {
  if (r) return form(p, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z)
  const o = form(p, unit, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function drum(p, m, x, y, z, r, h, axis = 'y') {
  const o = form(p, barrel, m, x, y, z)
  o.scale.set(r, h, r)
  if (axis === 'x') o.rotation.z = PI / 2
  if (axis === 'z') o.rotation.x = PI / 2
  return o
}
export function hoop(p, m, x, y, z, r, b, axis = 'z') {
  const o = form(p, new T.TorusGeometry(r, b, 12, 64), m, x, y, z)
  if (axis === 'x') o.rotation.y = PI / 2
  if (axis === 'y') o.rotation.x = PI / 2
  return o
}
export function turn(p, m, x, y, z, profile) {
  const line = new T.SplineCurve(profile.map(([r, h]) => new T.Vector2(r, h)))
  return form(p, new T.LatheGeometry(line.getPoints(profile.length * 4), 64), m, x, y, z)
}
export function tube(p, m, r, ...path) {
  const line = new T.CatmullRomCurve3(path.map((q) => V(...q)))
  return form(p, new T.TubeGeometry(line, Math.max(14, path.length * 6), r, 10), m)
}
const up = V(0, 1, 0)
export function fit(o, a, b) {
  const v = b.clone().sub(a)
  o.position.copy(a).lerp(b, 0.5)
  o.scale.y = v.length()
  o.quaternion.setFromUnitVectors(up, v.normalize())
  return o
}
export function rod(p, m, r, a, b) {
  return fit(drum(p, m, 0, 0, 0, r, 1), V(...a), V(...b))
}

// Subdivided cross-sections, e.g. rolled fenders and human faces.
export function surface(n, h, sample) {
  const g = new T.PlaneGeometry(1, 1, n, h),
    pos = g.attributes.position
  for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) pos.setXYZ(j * (n + 1) + i, ...sample(i / n, j / h))
  g.computeVertexNormals()
  return g
}
export function instances(p, geom, m, count, place) {
  const mesh = put(p, new T.InstancedMesh(geom, material(m), count))
  const o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    o.rotation.set(0, 0, 0)
    o.scale.setScalar(1)
    const tint = place(o, i)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    if (tint?.isColor) mesh.setColorAt(i, tint)
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function bitmap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function patina(type) {
  const rand = rng(14)
  const map = bitmap(1024, 1024, (ctx, w, h) => {
    const image = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = x / w,
          t = y / h
        let v = 0.85 + (rand() - 0.5) * 0.24
        if (type === 'oak') {
          const y0 = y + 4 * sin(11 * s + 32 * t) + 2 * cos(23 * s + 11 * t)
          v += 0.088 * sin(1.44 * y0) + 0.07 * sin(0.18 * y0) + 0.035 * cos(0.43 * y0)
          if (y % 128 < 3) v *= 0.52
        } else if (type === 'linen') v += 0.089 * cos(x * PI * 0.5) * sin(y * PI * 0.5)
        else if (type === 'stucco' || type === 'paper') v = 0.93 + (v - 0.85) * 0.3 + 0.03 * noise2(13 * s, 13 * t, 14)
        else v += 0.145 * noise2(13 * s, 13 * t, 14) + 0.087 * noise2(42 * s, 42 * t, 2)
        const k = 4 * (x + y * w)
        image.data[k] = image.data[k + 1] = image.data[k + 2] = 255 * v
        image.data[k + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
const noise = {}
export function surfaceMat(c, type = 'oak', scale = 1, rough = 0.7, bump = 0.008) {
  const map = (noise[type] ??= patina(type)).clone()
  map.repeat.set(scale, scale)
  return finish(c, rough, 0, { map, bumpMap: map, bumpScale: bump })
}
export const oak = surfaceMat(0x8c542d),
  walnut = surfaceMat(0x593226, 'oak', 1, 0.21)
export const plaster = surfaceMat(0xdcd2ba, 'stucco', 2)
export function type(p, words, w, h, x, y, z, fg = '#202020', bg = '#eee7d7') {
  const map = bitmap(1024, 256, (g, W, H) => {
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 152px Rubik'
    g.fillText(words, W / 2, H / 2, W * 0.93)
  })
  return form(p, new T.PlaneGeometry(w, h), finish(0xffffff, 0.5, 0, { map }), x, y, z)
}
const soft = bitmap(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'white')
  r.addColorStop(0.45, '#ffffff70')
  r.addColorStop(1, '#ffffff00')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
})
export function mist(p, c, x, y, z, w, h, k) {
  const sprite = put(
    p,
    new T.Sprite(new T.SpriteMaterial({ map: soft, color: c, depthWrite: false, transparent: true, opacity: k })),
    x,
    y,
    z,
  )
  sprite.scale.set(w, h, 1)
  return sprite
}
export function motes(p, c, size, n, position) {
  const geo = new T.BufferGeometry(),
    pts = new T.BufferAttribute(new Float32Array(n * 3), 3)
  geo.setAttribute('position', pts)
  const cloud = put(
    p,
    new T.Points(geo, new T.PointsMaterial({ color: c, map: soft, size, transparent: true, depthWrite: false })),
  )
  cloud.frustumCulled = false
  return (t) => {
    for (let i = 0; i < n; i++) pts.setXYZ(i, ...position(i, t))
    pts.needsUpdate = true
  }
}
export function shot(cam, eye, target, fov = 36, roll = 0, focus = 0) {
  cam.fov = fov
  cam.updateProjectionMatrix()
  cam.position.set(...eye)
  cam.lookAt(...target)
  cam.rotateZ(roll)
  cam.userData.focus = focus || cam.position.distanceTo(V(...target))
}
