import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { PI, sin, cos } = Math
const ivory = 0xffecd0,
  red = 0xba3025,
  dark = 0x20202a,
  wood = 0x995329,
  skin = 0xe89058
const sphere = new T.SphereGeometry(1, 48, 32),
  cylinder = new T.CylinderGeometry(1, 1, 1, 48)
function add(parent, obj, x, y, z) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function group(p, ...xyz) {
  return add(p, new T.Group(), ...xyz)
}
function mesh(p, g, c, ...xyz) {
  return add(p, new T.Mesh(g, c.isMaterial ? c : new T.MeshStandardMaterial({ color: c, roughness: 0.48 })), ...xyz)
}
function ball(p, c, x, y, z, a, b = a, d = a) {
  const m = mesh(p, sphere, c, x, y, z)
  m.scale.set(a, b, d)
  return m
}
function drum(p, c, x, y, z, r, h) {
  const m = mesh(p, cylinder, c, x, y, z)
  m.scale.set(r, h, r)
  return m
}
const boxes = new Map()
function box(p, c, x, y, z, a, b, d, r = 0.025) {
  const key = [a, b, d, r].join()
  if (!boxes.has(key)) boxes.set(key, r ? new RoundedBoxGeometry(a, b, d, 3, r) : new T.BoxGeometry(a, b, d))
  return mesh(p, boxes.get(key), c, x, y, z)
}
function glow(color, power = 2) {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })
}
function paint(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function grain(base, step) {
  let seed = 17
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const map = paint((g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 2048, 1024)
    for (let i = 0; i < 32000; i++) {
      g.fillStyle = i % 2 ? '#ffffff19' : '#230e1620'
      g.fillRect(rand() * 2048, rand() * 1024, rand() * 140, rand() * 3)
    }
    g.fillStyle = '#26151a88'
    for (let y = 0; y < 1024; y += step) g.fillRect(0, y, 2048, 5)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.025 })
}
const boards = grain('#a93726', 64),
  oak = grain('#985426', 256)
function house(p, x, z, lit) {
  const h = group(p, x, 0, z)
  box(h, boards, 0, 2, 0, 6, 4, 5)
  for (const s of [-1, 1]) {
    box(h, dark, s * 1.6, 4.87, 0, 3.98, 0.24, 5.7).rotation.z = -s * 0.55
    box(h, ivory, s * 2.9, 2, 2.51, 0.18, 4, 0.13)
    box(h, ivory, s * 1.7, 2.1, 2.52, 1.25, 1.7, 0.1)
    box(h, lit && s === 1 ? glow(0xffad48, 1.65) : 0x253947, s * 1.7, 2.1, 2.6, 1, 1.44, 0.08)
    box(h, ivory, s * 1.7, 2.1, 2.66, 0.08, 1.46, 0.06)
    box(h, ivory, s * 1.7, 2.1, 2.66, 1, 0.08, 0.06)
  }
  const attic = group(h, 0, 4, 0)
  attic.scale.y = 0.61
  box(attic, boards, 0, 0, 0, 4.2, 4.2, 4.96).rotation.z = PI / 4
  box(h, wood, 0, 1.3, 2.55, 1.35, 2.6, 0.15)
  box(h, red, 2, 5, -1, 0.7, 2, 0.8)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 20; j++)
      box(h, dark, s * 1.6, 4.997, -2.68 + j * 0.28, 4, 0.055, 0.054, 0.014).rotation.z = -s * 0.55
    box(h, ivory, s * 1.62, 4.92, 2.851, 4, 0.14, 0.132).rotation.z = -s * 0.55
    box(h, ivory, s * 1.7, 1.24, 2.67, 1.44, 0.09, 0.26)
  }
  for (let i = 0; i < 4; i++) box(h, oak, 0, 0.07 + i * 0.12, 3.57 - i * 0.27, 1.84, 0.14, 0.32)
  ball(h, ivory, 0.52, 1.35, 2.67, 0.054)
}
function car(p, x, z, color, open) {
  const c = group(p, x, 0, z)
  box(c, color, 0, 0.83, 0, 5.4, 1.08, 2.5, 0.29)
  box(c, dark, 0, 1.33, 0, 3, 0.2, 2.26, 0.1)
  if (!open) box(c, 0x405265, -0.2, 1.65, 0, 3.1, 1, 2.2, 0.35)
  for (const s of [-1, 1]) {
    box(c, glow(ivory), 2.68, 0.92, s * 0.76, 0.08, 0.33, 0.61)
    box(c, red, -2.68, 0.94, s * 0.76, 0.08, 0.3, 0.63)
    for (const a of [-1, 1]) {
      drum(c, dark, s * 1.68, 0.53, a * 1.2, 0.53, 0.32).rotation.x = PI / 2
      drum(c, ivory, s * 1.68, 0.53, a * 1.37, 0.32, 0.04).rotation.x = PI / 2
    }
  }
  box(c, ivory, 0, 0.78, 1.254, 5, 0.06, 0.025)
  return c
}

function view(cam, x, y, z, a = 0, b = 1, c = 0) {
  cam.position.set(x, y, z)
  cam.lookAt(a, b, c)
  cam.userData.focus = cam.position.distanceTo(new T.Vector3(a, b, c))
}
function tube(p, c, r, ...points) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))), 32, r, 10),
    c,
    0,
    0,
    0,
  )
}
function lathe(p, c, x, y, z, profile) {
  return mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      64,
    ),
    c,
    x,
    y,
    z,
  )
}
function ease(u, a = 0, b = 1) {
  return T.MathUtils.smoothstep(u, a, b)
}
export {
  add,
  group,
  mesh,
  ball,
  drum,
  box,
  glow,
  grain,
  house,
  car,
  view,
  tube,
  lathe,
  ease,
  ivory,
  red,
  dark,
  wood,
  skin,
  oak,
  boards,
}

// Particles are a function of age so seeks and review frames match the render.
export function spray(p, color, n, size, move) {
  const xyz = new T.BufferAttribute(new Float32Array(3 * n), 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', xyz)
  const points = new T.Points(
    geo,
    new T.PointsMaterial({ color, size, transparent: true, opacity: 0.84, depthWrite: false }),
  )
  points.frustumCulled = false
  p.add(points)
  return (t) => {
    for (let i = 0; i < n; i++) xyz.setXYZ(i, ...move(i, t))
    xyz.needsUpdate = true
  }
}

export function sparks(p, count = 240) {
  return spray(p, new T.Color(7, 2.4, 0.42), count, 0.012, (i, t) => {
    const a = (t * 2 + i * 0.618) % 1,
      r = a * (0.22 + 0.15 * sin(i * 37))
    return [r * cos(i * 24), r * sin(i * 24) - a * a * 0.29, r * sin(i * 87)]
  })
}
