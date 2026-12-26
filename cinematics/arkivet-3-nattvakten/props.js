// The topping-out party and the watchman's desk. Text is printed on the surfaces in the set.
import * as T from 'three'
import { face } from '../arkivet-lib/crew.js'
import { bar, box, cyl, round, group, steel, yellow, dark, white, red, blue, lanterns } from './set.js'
import { checklist, entry } from './plan.js'

function page(g, x, y, z, w, d, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map, roughness: 0.92 }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
function mug(g, x, z) {
  const m = group(g, x, 0.803, z)
  cyl(m, white, 0, 0.063, 0, 0.058, 0.126)
  cyl(m, 0x331906, 0, 0.127, 0, 0.051, 0.003)
  cyl(m, blue, 0, 0.109, 0, 0.059, 0.009)
  const handle = new T.Mesh(new T.TorusGeometry(0.034, 0.009, 8, 18), new T.MeshStandardMaterial({ color: white }))
  handle.position.set(0.056, 0.067, 0)
  m.add(handle)
  return m
}
function worker(g, x, z, turn, i, hat) {
  const p = group(g, x, 0, z),
    skin = 0xf0c6a4,
    coat = blue,
    stripe = 0xf2c61f
  p.rotation.y = turn
  cyl(p, dark, 0, 0.26, 0, 0.26, 0.52)
  // The seated pose lowers the jacket and head by 24 cm from the standing worker.
  cyl(p, coat, 0, 0.87, 0, 0.213, 0.62)
  cyl(p, coat, 0, 1.21, 0, 0.136, 0.08)
  cyl(p, stripe, 0, 0.915, 0, 0.219, 0.07)
  cyl(p, stripe, 0, 0.69, 0, 0.221, 0.06)
  box(p, white, 0.079, 1.061, 0.193, 0.089, 0.059, 0.011)
  box(p, blue, 0.079, 1.084, 0.2, 0.089, 0.012, 0.008)
  for (const s of [-1, 1]) {
    const a = s * 0.11
    bar(p, 0x1b2f57, [a, 0.57, 0.02], [a, 0.55, 0.41], 0.108)
    bar(p, 0x1b2f57, [a, 0.55, 0.41], [a, 0.148, 0.49], 0.094)
    box(p, 0x26221f, a, 0.087, 0.539, 0.17, 0.15, 0.28)
    cyl(p, stripe, a, 0.309, 0.46, 0.104, 0.065)
    round(p, coat, s * 0.235, 1.08, 0, 0.169)
    if (i === 2 && s === 1) continue
    bar(p, coat, [s * 0.235, 1.08, 0], [s * 0.308, 0.83, 0.15], 0.077)
    bar(p, coat, [s * 0.308, 0.83, 0.15], [a, 0.87, 0.456], 0.066)
    round(p, skin, a, 0.866, 0.5, 0.136, 0.11, 0.15)
    bar(p, stripe, [s * 0.25, 0.843, 0.243], [s * 0.219, 0.849, 0.29], 0.071)
  }
  cyl(p, skin, 0, 1.24, 0, 0.094, 0.18)
  const head = group(p, 0, 1.21, 0)
  head.add(face(i, hat))
  return head
}
export function party(scene) {
  const g = group(scene, 0, 64, 0)
  cyl(g, steel, 0, 0.389, 0, 0.08, 0.78)
  box(g, white, 0, 0.758, 0, 1.66, 0.08, 1.16)
  page(g, 0, 0.801, 0, 1.66, 1.16, c => {
    c.fillStyle = '#ffedd4'
    c.fillRect(0, 0, 1024, 1024)
    c.fillStyle = '#b22226a5'
    for (let i = 0; i < 24; i++) {
      c.fillRect(i * 46, 0, 23, 1024)
      c.fillRect(0, i * 64, 1024, 32)
    }
  })
  for (let i = 0; i < 18; i++) box(g, i % 2 ? white : red, (i - 8.5) * 0.092, 0.717, 0.581, 0.092, 0.17, 0.01)
  const crew = [worker(g, -1.03, -0.12, 1.09, 0, yellow), worker(g, 0, -0.96, 0, 1, white), worker(g, 0.915, -0.12, -1.03, 2, yellow)]
  const hand = group(g)
  round(hand, 0xf0c6a4, 0.108, 0, 0, 0.117, 0.086, 0.091)
  // Nightfall's two links with an elbow and a band on the cuff. Slide the cup, keeping the wrist within reach.
  const shoulder = new T.Vector3(1.035, 1.08, 0.081)
  const up = new T.Vector3(0, 1, 0),
    wrist = new T.Vector3(),
    elbow = new T.Vector3(),
    axis = new T.Vector3()
  function link(r, color) {
    const m = new T.Mesh(new T.CylinderGeometry(r * 0.93, r, 1, 10), new T.MeshStandardMaterial({ color, roughness: 0.8 }))
    g.add(m)
    return (a, b) => {
      m.position.copy(a).lerp(b, 0.5)
      m.scale.y = a.distanceTo(b)
      m.quaternion.setFromUnitVectors(up, axis.subVectors(b, a).normalize())
    }
  }
  const upper = link(0.081, blue),
    lower = link(0.07, blue),
    band = link(0.073, 0xf2c61f)
  const cuff = new T.Vector3(),
    tip = new T.Vector3()
  const joint = group(g)
  round(joint, blue, 0, 0, 0, 0.154)
  function offer(p) {
    gift.position.set(0.428 - 0.18 * p, 0.803, 0.217 + 0.196 * p)
    hand.position.copy(gift.position)
    hand.position.y = 0.88
    wrist.copy(hand.position)
    wrist.x += 0.145
    elbow.set(0.98 - 0.198 * p, 0.88 + 0.042 * p, 0.371 + 0.049 * p)
    joint.position.copy(elbow)
    upper(shoulder, elbow)
    lower(elbow, wrist)
    band(cuff.copy(elbow).lerp(wrist, 0.49), tip.copy(elbow).lerp(wrist, 0.65))
  }
  for (const [x, z] of [
    [-0.61, 0.107],
    [0.58, 0.04],
    [0, -0.407],
  ])
    mug(g, x, z)
  cyl(g, steel, -0.3, 1, -0.28, 0.092, 0.398)
  cyl(g, dark, -0.3, 1.22, -0.28, 0.094, 0.06)
  const gift = mug(g, 0.25, 0.13)
  for (const x of [-2, 2]) cyl(g, steel, x, 1.49, -1.8, 0.044, 3)
  bar(g, dark, [-2, 2.95, -1.8], [2, 2.95, -1.8], 0.023)
  lanterns(
    g,
    Array.from({ length: 9 }, (_, i) => [-2 + i * 0.5, 2.91, -1.77]),
    0.49,
  )
  const light = new T.PointLight(0xffe6bb, 5, 6)
  light.position.set(0.4, 2.2, 1.2)
  g.add(light)
  return { g, offer, crew }
}

export function desk(scene) {
  const g = group(scene, 0, 150, 0)
  for (let i = -6; i <= 6; i++) box(g, i % 3 ? 0x754533 : 0x673725, 0, -0.058, i * 0.195, 4, 0.113, 0.193)
  box(g, dark, 0.435, 0.017, 0, 0.765, 0.032, 0.827)
  box(g, steel, 0.435, 0.046, -0.37, 0.338, 0.034, 0.098)
  page(g, 0.435, 0.034, 0, 0.705, 0.766, c => {
    c.fillStyle = '#f8eed3'
    c.fillRect(0, 0, 1024, 1024)
    c.fillStyle = '#253556'
    c.font = '600 105px Rubik'
    c.fillText(checklist[0], 176, 232)
    c.fillRect(82, 267, 863, 6)
    c.font = '600 100px Rubik'
    for (let i = 0; i < 2; i++) c.fillText(checklist[1 + i], 255, 442 + i * 212)
  })
  const ticks = []
  for (let i = 0; i < 3; i++) {
    const z = -0.093 + i * 0.159
    const row = group(g, 0.185, 0.042, z)
    for (const s of [-1, 1]) {
      box(row, blue, 0.041 * s, 0, 0, 0.006, 0.003, 0.085)
      box(row, blue, 0, 0, 0.041 * s, 0.085, 0.003, 0.006)
    }
    const tick = group(row)
    bar(tick, blue, [-0.038, 0.004, 0], [-0.009, 0.004, 0.032], 0.006)
    bar(tick, blue, [-0.009, 0.004, 0.032], [0.052, 0.004, -0.048], 0.006)
    ticks.push({ row, tick })
    if (i === 2)
      page(row, 0.213, 0.001, 0, 0.29, 0.118, c => {
        c.fillStyle = '#f8eed3'
        c.fillRect(0, 0, 1024, 1024)
        c.scale(1, 2.4)
        c.fillStyle = '#163980'
        c.font = '300px Handfont, cursive'
        c.fillText(checklist[3], 12, 300, 990)
      })
  }
  const ledger = group(g, -0.512, 0, 0.017)
  box(ledger, 0xa52b22, 0, 0.034, 0, 0.95, 0.065, 0.785)
  box(ledger, white, 0, 0.072, 0, 0.901, 0.047, 0.72)
  page(ledger, 0, 0.098, 0, 0.9, 0.72, c => {
    c.fillStyle = '#fff0cc'
    c.fillRect(0, 0, 1024, 1024)
    c.fillStyle = '#83a5bc'
    for (let y = 149; y < 1024; y += 140) c.fillRect(0, y, 1024, 3)
    c.fillStyle = '#bc5451'
    c.fillRect(77, 0, 4, 1024)
    c.fillStyle = '#103a88'
    c.font = 'bold 112px Handfont, cursive'
    entry.forEach((s, i) => c.fillText(s, 105, 284 + 140 * i, 873))
  })
  bar(ledger, blue, [-0.35, 0.116, 0.22], [0.226, 0.116, 0.11], 0.014)
  const light = new T.PointLight(0xffdcaa, 3, 3)
  light.position.set(-0.42, 1, -0.26)
  g.add(light)
  return { g, ticks, ledger }
}
