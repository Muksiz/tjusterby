// Floating obstacle kit for the time trials (story/parkour.js). One set of instances follows the active course.
import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { part } from '../../world/kit.js'
import { courses } from '../../world/bath/courses.js'

// One inside-out sphere, including the horizon below the windows. The blue arcs give way to a star field.
function orbit(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048; canvas.height = 1024
  const g = canvas.getContext('2d')
  g.fillStyle = '#020519'; g.fillRect(0, 0, 2048, 1024)
  let seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 6900; i++) {
    const x = rnd() * 2048, y = rnd() * 1024, r = .38 + rnd() ** 8 * .92
    g.fillStyle = i % 3 ? '#c7e6ff' : '#ffe4ba'
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  for (const x of [256, 1280]) {
    const y = 754, r = 312
    const glow = g.createRadialGradient(x, y, r - 1, x, y, r + 47)
    glow.addColorStop(0, '#67bcff'); glow.addColorStop(.14, '#2673c999'); glow.addColorStop(1, '#11338800')
    g.fillStyle = glow; g.fillRect(x - 360, y - 360, 720, 720)
    const sea = g.createRadialGradient(x, y, 0, x, y, r)
    sea.addColorStop(0, '#060c24'); sea.addColorStop(.7, '#132e70'); sea.addColorStop(.94, '#147dcc'); sea.addColorStop(.99, '#75eaff'); sea.addColorStop(1, '#ffffff')
    g.fillStyle = sea; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    g.save(); g.clip()
    for (let i = 0; i < 900; i++) {
      const a = rnd() * 6.28, d = rnd() * r
      g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + rnd() * 35, .6 + rnd() * 4, a + 1.5, 0, Math.PI * 2)
      g.fillStyle = '#bbecff28'; g.fill()
    }
    g.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(new T.SphereGeometry(1100, 48, 32), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, toneMapped: false }))
  scene.add(sky)
  return sky
}

const colors = { '.': 0x13c5bf, '|': 0x9070fa, '!': 0xff5264, '~': 0x479cff, '^': 0xff9517, '+': 0x73df52, start: 0x14dfbf, finish: 0xffcd28 }
const dark = 0x112749, white = 0xfffdfa
const count = Math.max(...courses.map(c => c.pads.length))
export function pontoons(scene, race) {
  const shape = part(new RoundedBoxGeometry(1, 1, 1, 2, .105), white)
  const layout = new T.Object3D(), tint = new T.Color()
  function batch(geometry, capacity) {
    const mesh = new T.InstancedMesh(geometry, geometry === shape ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .58, emissive: 0x101725 }) : new T.MeshBasicMaterial(), capacity)
    // main.js precompiles the scene before the first update, including the colour attribute.
    mesh.setColorAt(0, tint)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    scene.add(mesh)
    mesh.count = 0
    return mesh
  }
  const floats = batch(shape, count * 3), paint = batch(new T.BoxGeometry(), count * 6 + 32)
  const marker = batch(new T.TorusGeometry(1, .075, 6, 32), 1)
  const parts = [floats, paint, marker]
  function put(mesh, color, x, y, z, w, h, d, yaw) {
    layout.position.set(x, y, z); layout.scale.set(w, h, d); layout.rotation.y = yaw
    layout.updateMatrix()
    mesh.setMatrixAt(mesh.count, layout.matrix)
    mesh.setColorAt(mesh.count++, tint.setHex(color))
  }
  let sky, previous, last = -1
  function draw() {
    for (const mesh of parts) mesh.count = 0
    const { pads, at } = race
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i], { cx: x, cz: z, yaw, w, d, kind } = p
      const y = p.top, c = Math.cos(yaw), s = Math.sin(yaw), k = Math.min(w, d)
      const color = i < at ? 0x507392 : colors[kind]
      put(floats, dark, x, y - .23, z, w, .29, d, yaw)
      put(floats, color, x, y - .109, z, w, .155, d, yaw)
      put(floats, i === at + 1 ? 0xfff8d4 : white, x, y - .043, z, w * .89, .086, d * .89, yaw)
      if (kind === 'finish') {
        for (let a = -1; a <= 1; a += 2) {
          put(paint, dark, x + a * w * .45 * c, y + .98, z - a * w * .45 * s, .05, 2, .05, yaw)
        }
        for (let j = 0; j < 10; j++) for (let row = 0; row < 2; row++) {
          const u = (j - 4.5) * w * .09
          put(paint, (j + row) % 2 ? dark : white, x + c * u, y + 1.91 - row * w * .09, z - s * u, w * .091, w * .09, .04, yaw)
        }
      } else {
        const double = kind === '^'
        for (let j = 0; j <= +double; j++) for (let a = -1; a <= 1; a += 2) {
          const u = a * k * .13, v = double ? (j - .5) * k * .28 : 0
          put(paint, i === at + 1 ? 0xff6317 : dark, x + c * u + s * v, y + .006, z - s * u + c * v, k * .39, .012, k * .105, yaw - a * .64)
        }
        if (kind === '+') for (let a = -1; a <= 1; a += 2) {
          put(paint, color, x + a * w * .45 * c, y + .38, z - a * w * .45 * s, .085, .76, .085, yaw)
        }
      }
      if (i === at + 1) {
        const r = Math.min(.38, w * .21)
        put(marker, 0xffb514, x, y + r + .09, z, r, r, r, pads[at].yaw)
      }
    }
    for (const mesh of parts) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  return {
    update() {
      if (race.space && !sky) sky = orbit(scene)
      if (sky) sky.visible = race.space
      if (race.pads !== previous || race.at !== last || race.moving) {
        draw(); previous = race.pads; last = race.at
      }
      return race.space
    },
    dispose() { sky?.material.map.dispose() },
  }
}
