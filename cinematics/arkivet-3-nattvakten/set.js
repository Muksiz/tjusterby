// Night shift set. Build rigid pieces in local metres and batch the identical shapes on each moving assembly.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'
export const steel = 0x75889a,
  yellow = 0xf5ac27,
  dark = 0x263244,
  white = 0xe6e1d0,
  red = 0xba4329,
  blue = 0x1f4f9c
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 24),
  ball = new T.SphereGeometry(0.5, 16, 12)
const metal = new T.MeshStandardMaterial({ roughness: 0.72, metalness: 0.085 })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function piece(g, geom, color, x, y, z, w, h, d) {
  const m = new T.Object3D()
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  const batch = (g.userData.batch ??= new Map())
  if (!batch.has(geom)) batch.set(geom, [])
  batch.get(geom).push([m, color])
  return m
}
export function batch(scene) {
  scene.traverse(g => {
    if (!g.userData.batch) return
    for (const [geom, parts] of g.userData.batch) {
      const mesh = new T.InstancedMesh(geom, metal, parts.length)
      parts.forEach(([m, color], i) => {
        m.updateMatrix()
        mesh.setMatrixAt(i, m.matrix)
        mesh.setColorAt(i, new T.Color(color))
      })
      g.add(mesh)
    }
    delete g.userData.batch
  })
}
export const box = (g, color, x, y, z, w, h, d) => piece(g, cube, color, x, y, z, w, h, d)
export const cyl = (g, color, x, y, z, r, h) => piece(g, tube, color, x, y, z, r * 2, h, r * 2)
export const round = (g, color, x, y, z, w, h = w, d = w) => piece(g, ball, color, x, y, z, w, h, d)
export function bar(g, color, a, b, r) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b),
    mid = p.clone().lerp(q, 0.5)
  const m = cyl(g, color, ...mid, r, p.distanceTo(q))
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
}
const ring = new T.TorusGeometry(1, 0.012, 6, 56)
function hoop(g, y, r) {
  piece(g, ring, yellow, 0, y, 0, r, r, r).rotation.x = Math.PI / 2
}
export function lanterns(g, points, size = 1) {
  const geo = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { size: { value: size } },
    vertexShader: `uniform float size;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*1500./(-p.z),4.,200.);
      }`,
    fragmentShader: `void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(vec3(1.,.66,.25)*(.35*pow(max(0.,1.-r),3.)+1.6*exp(-190.*r*r)),1.);
    }`,
  })
  const lights = new T.Points(geo, material)
  g.add(lights)
  return lights
}
function rail(g, y, r) {
  hoop(g, y + 0.55, r)
  hoop(g, y + 1.05, r)
  for (let i = 0; i < 18; i++) cyl(g, yellow, r * Math.cos(i * 0.349), y + 0.52, r * Math.sin(i * 0.349), 0.036, 1.04)
}
// Ring galleries, silver cladding, bolted feet and yellow ladder guards after oilunits.js.
export function section(parent, y, top = false) {
  const g = group(parent, 0, y, 0),
    ladder = group(g)
  cyl(g, steel, 0, 4, 0, 2.52, 8)
  for (let i = 0; i < 8; i++) cyl(g, dark, 0, i + 0.1, 0, 2.54, 0.042)
  for (const x of [-1, 1]) {
    cyl(g, x === 1 ? red : steel, 1.96 * x, 4, 1.97, 0.153, 8)
    cyl(ladder, yellow, x * 0.43, 4, 2.96, 0.053, 8)
    for (let i = 0; i < 4; i++) box(ladder, dark, x * 0.43, i * 2 + 0.22, 2.69, 0.087, 0.11, 0.62)
  }
  for (let i = 0; i < 25; i++) bar(ladder, white, [-0.43, i * 0.32 + 0.18, 2.96], [0.43, i * 0.32 + 0.18, 2.96], 0.039)
  for (const h of [0.08, 7.88]) {
    cyl(g, dark, 0, h, 0, 2.7, 0.14)
    for (let i = 0; i < 40; i++) cyl(g, white, 2.62 * Math.cos(i * 0.157), h + 0.07, 2.62 * Math.sin(i * 0.157), 0.052, 0.12)
  }
  const r = top ? 4.7 : 3.64
  cyl(g, dark, 0, 7.9, 0, r, 0.18)
  rail(g, 8, r)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    bar(g, steel, [2.45 * Math.cos(a), 6.35, 2.45 * Math.sin(a)], [(r - 0.2) * Math.cos(a), 7.83, (r - 0.2) * Math.sin(a)], 0.086)
  }
  return { g, ladder }
}
function crane(g, x, z, h) {
  const tower = group(g, x, 0, z)
  for (const a of [-1.4, 1.4]) for (const b of [-1.4, 1.4]) box(tower, yellow, a, h / 2, b, 0.36, h, 0.36)
  for (let j = 0; j < h - 3; j += 4) {
    for (const side of [-1.4, 1.4]) bar(tower, yellow, [-1.4, j, side], [1.4, j + 4, side], 0.16)
    box(tower, yellow, 0, j, 0, 3.2, 0.23, 3.2)
  }
  for (const y of [h, h + 2]) box(tower, yellow, 7, y, 0, 46, 0.24, 1.8)
  for (let i = -16; i < 29; i += 2) bar(tower, yellow, [i, h, 0.9], [i + 2, h + 2, 0.9], 0.12)
  for (const i of [-15, 27]) bar(tower, dark, [0, h + 8, 0], [i, h, 0], 0.09)
  box(tower, steel, -14, h - 1, 0, 4, 2.6, 3)
  box(tower, blue, 3, h - 1, 0, 3, 2, 2)
  lanterns(tower, [
    [3, h, 1.4],
    [29, h + 2, 0],
  ])
  return tower
}
export function refinery(scene) {
  const rnd = random(1968),
    units = [],
    points = [],
    rows = []
  box(scene, 0x3e5041, 0, -0.52, 0, 670, 1, 640)
  // Spruce belt, concrete pads and transverse pipe racks break up the skyline.
  const spruce = new T.ConeGeometry(1, 1, 7)
  const trees = random(73)
  for (let i = 0; i < 1800; i++) {
    const a = trees() * Math.PI * 2,
      r = 153 + trees() * 53,
      h = 6 + trees() * 14
    piece(scene, spruce, i % 2 ? 0x193f2e : 0x27463b, r * Math.sin(a), h * 0.5, r * Math.cos(a) - 29, h * 0.31, h, h * 0.31)
  }
  for (const z of [-127, -75, -44, -14, 18, 64, 118]) {
    box(scene, dark, 0, 0.03, z, 276, 0.15, 9)
    for (let i = 0; i < 5; i++) box(scene, i === 3 ? 0x496b63 : steel, 0, 7, z + 1.6 + i * 0.55, 277, 0.45, 0.45)
    for (let x = -131; x < 132; x += 12) {
      box(scene, steel, x, 3.4, z + 2, 0.28, 6.8, 0.28)
      box(scene, steel, x, 3.4, z + 4, 0.28, 6.8, 0.28)
      box(scene, dark, x, 6.66, z + 3, 0.44, 0.28, 4)
    }
  }
  for (let i = 0; i < 8; i++) crane(scene, -88 + i * 24, -23 - rnd() * 76, 48 + rnd() * 40).rotation.y = rnd() * 3
  crane(scene, -21, 0, 86)
  for (let i = 0; i < 66; i++) {
    const x = ((i % 11) - 5) * 22,
      z = -24 - 23 * Math.floor(i / 11)
    const g = group(scene, x, 0, z),
      h = 20 + 42 * rnd()
    units.push(g)
    box(g, 0x6a7074, 0, 0.04, 0, 18, 0.18, 17)
    if (i % 5 === 1) {
      for (let j = 0; j < 4; j++) {
        const y = 6.4 + j * 6.2
        box(g, steel, 0, y, 0, 15, 0.36, 13)
        for (const x of [-7, 0, 7]) for (const z of [-6, 6]) box(g, steel, x, y / 2, z, 0.33, y, 0.33)
        for (const z of [-6, 6]) {
          box(g, yellow, 0, y + 1, z, 15, 0.09, 0.09)
          for (let x = -7; x < 8; x += 3) box(g, yellow, x, y + 0.55, z, 0.09, 1, 0.09)
        }
        for (const x of [-5, 0, 5]) cyl(g, white, x, y - 3, 0, 1.38, 4)
        points.push([x, y + 1, z + 6])
      }
    } else if (i % 4 === 0) {
      cyl(g, white, 0, 8, 0, 9, 16)
      cyl(g, blue, 0, 13, 0, 9.02, 2)
      rail(g, 16, 8.85)
    } else {
      cyl(g, steel, 0, h / 2, 0, 2.3, h)
      round(g, steel, 0, h, 0, 4.6, 2, 4.6)
      if (i % 3 === 0) cyl(g, white, -6, h * 0.39, -5, 1.07, h * 0.78)
      if (i % 3 === 0) for (let j = 0; j < 3; j++) cyl(g, red, -6, h * 0.78 - j * 4 - 1, -5, 1.1, 2)
      for (let j = 5; j < h; j += 8) {
        cyl(g, dark, 0, j, 0, 3.55, 0.29)
        hoop(g, j + 1, 3.45)
        for (let k = 0; k < 4; k++) points.push([x + 3.46 * Math.cos(k * 1.57), j + 1.3, z + 3.46 * Math.sin(k * 1.57)])
      }
      for (let k = 0; k < 5; k++) cyl(g, k % 2 ? steel : yellow, 2.7 + k * 0.75, h * 0.38, 1, 0.26, h * 0.76)
      box(g, dark, 5, 5, -4, 9, 10, 9)
      box(g, red, 5, 10, -4, 10, 0.5, 10)
    }
    for (let j = 0; j < 14; j++) points.push([x + 9, 4 + (j % 3), z + j * 1.6])
  }
  for (let j = -7; j <= 6; j++) {
    box(scene, dark, 24 * j, 0, 0, 11, 0.12, 330)
    for (let k = 0; k < 4; k++) box(scene, k % 2 ? steel : yellow, 24 * j - 6, 4 + k * 0.62, 0, 0.47, 0.47, 324)
    for (let i = -16; i < 16; i++) box(scene, steel, 24 * j - 6, 3, i * 10, 0.46, 6, 0.46)
  }
  const north = lanterns(scene, points, 1.23)
  // Older line south of the tower. Switch each circuit independently of the door light.
  for (let j = 0; j < 6; j++) {
    const z = 42 + j * 12,
      row = []
    for (let i = 0; i < 12; i++) {
      const x = -68 + i * 12
      if (j === 3 || (j === 4 && i < 6)) {
        cyl(scene, white, x, 5, z, 4.6, 10)
        cyl(scene, blue, x, 7, z, 4.62, 1.2)
      } else if ((i + j) % 3 === 1) {
        for (const dx of [-4, 0, 4]) {
          cyl(scene, steel, x + dx, 4, z, 1.45, 8)
          cyl(scene, white, x + dx, 7, z, 1.46, 1)
        }
      } else {
        box(scene, steel, x, 2.5, z, 9, 5, 7)
        box(scene, blue, x, 5, z, 10, 0.45, 8)
      }
      for (const d of [-3, 0, 3]) row.push([x + d, j === 3 ? 10.3 : 5.5, z - 3])
    }
    rows.push(lanterns(scene, row, 2.05))
  }
  box(scene, 0x964335, 0, 3, 32, 15, 6, 10)
  box(scene, blue, 0, 6, 32, 16, 0.6, 11)
  box(scene, blue, 2, 2, 26.9, 2, 4, 0.2)
  lanterns(scene, [[2, 4.7, 26.5]], 4)
  const door = new T.PointLight(0xff9f37, 84, 12)
  door.position.set(2, 4.6, 25)
  scene.add(door)
  return { units, north, rows }
}
