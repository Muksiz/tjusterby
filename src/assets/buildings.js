// Building models, each at the origin: the data centres (Googol's and Microslop's), the airport's runway texture, the
// office towers, Biltema, Snigel's logo, Benkku's statue, Radio Gupi's mast, Strömsberg, the rink, the football
// pitch, the swimming hall and a bus stop. Where and when they appear is world/sites.js.
import * as THREE from 'three'
import { rng, lerp } from '../world/geo.js'
import { part, merge, box, cyl, cone, gable, MAT, mesh, signMesh, NIGHT_MATS } from '../world/kit.js'
import { skin } from './people.js'

// ---------- data centre ----------
const ledMat2 = new THREE.MeshStandardMaterial({ color: 0x0f2030, emissive: 0x59b8ff, emissiveIntensity: 1.5 })
// GOOGOL on the side of every data centre: letters that stand a little out from the wall, each in its own colour
// (blue, red, yellow, blue, green, red). Drawn from arcs and bars, 2 units high (y −1…1), extruded `depth` along +z.
const dcLogoGeo = (() => {
  const ring = (a0, a1, R = 1, r = .58) => {
    const s = new THREE.Shape()
    s.absarc(0, 0, R, a0, a1, false)
    s.absarc(0, 0, r, a1, a0, true)
    return s
  }
  const rect = (x0, y0, x1, y1) => new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)])
  // each letter: its shapes (x from 0) and width
  const O = { shapes: [ring(0, Math.PI * 2)], w: 2 }
  const G = { shapes: [ring(.75, Math.PI * 2), rect(.1, -.2, 1, .2)], w: 2 }
  const L = { shapes: [rect(-1, -1, -.58, 1), rect(-1, -1, .3, -.6)], w: 1.3, x: 1 }
  const letters = [[G, 0x4285f4], [O, 0xea4335], [O, 0xfbbc05], [G, 0x4285f4], [O, 0x34a853], [L, 0xea4335]]
  const gap = .3, depth = .35, width = letters.reduce((w, [l]) => w + l.w, 0) + gap * (letters.length - 1)
  const parts = []
  let x = -width / 2
  for (const [l, color] of letters) {
    const geo = new THREE.ExtrudeGeometry(l.shapes, { depth, bevelEnabled: false, curveSegments: 10 })
    parts.push(part(geo, color, { x: x + (l.x ?? l.w / 2) }))
    x += l.w + gap
  }
  return merge(parts)
})()
// Microslop's logo: four raised squares (red, green, blue, yellow) and the name painted on the wall beside them
const msSquares = merge([[0xf25022, -1, 1], [0x7fba00, 1, 1], [0x00a4ef, -1, -1], [0xffb900, 1, -1]].map(([c, sx, sy]) =>
  part(new THREE.BoxGeometry(.95, .95, .35), c, { x: sx * .525, y: sy * .525, z: .175 })))
// drawn on first use, when Rubik has long since loaded
let msNameTex = null
const msName = () => msNameTex ??= (() => {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = '#5e6266'; g.font = '600 92px Rubik, sans-serif'; g.textBaseline = 'middle'
  g.fillText('Microslop', 8, 68)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
})()
// brand: 'googol' or 'microslop' (the sign on the front; the building is the same)
function dataCentre(brand = 'googol') {
  const g = new THREE.Group()
  const wall = 0xd9dee2, dark = 0x8a949b, roof = 0xb8c0c5
  const body = [
    part(box(32, 7.5, 16), wall, { z: 5, y: -1 }), part(box(32.1, 1.6, 16.1), dark, { z: 5, y: -1 }),
    part(box(32.4, .5, 16.4), roof, { z: 5, y: 6.5 }),
    part(box(24, 6, 12), 0xcfd6db, { z: -11, x: 3, y: -1 }), part(box(24.4, .5, 12.4), roof, { z: -11, x: 3, y: 5 }),
    part(box(6, 3, 5), 0xe7eaec, { x: 13, y: 7, z: 9 }),
    ...[-9, -3, 3, 9].flatMap(x => [-1, 1].map(s => part(box(4.6, 1.6, 3.2), 0xaeb6bb, { x, y: 7, z: 5 + s * 4 }))),
    ...[-6, 0, 6, 12].map(x => part(box(4, 1.4, 3), 0xaeb6bb, { x: x - 1, y: 5.5, z: -11 })),
    // generators and a substation
    ...[0, 1, 2].map(k => part(box(5, 2.6, 2.6), 0x51606b, { x: -21, y: -.4, z: -8 + k * 4 })),
    ...[0, 1, 2].map(k => part(cyl(.25, .25, 2.5, 6), 0x333333, { x: -22.4, y: 2, z: -8 + k * 4 })),
    part(box(9, .4, 7), 0x9a9a95, { x: 19, y: -.2, z: -8 }),
    part(box(2.4, 3, 2.4), 0x6f7a80, { x: 17, y: 0, z: -9 }), part(box(2.4, 3, 2.4), 0x6f7a80, { x: 21, y: 0, z: -9 }),
    part(box(.25, 7, .25), 0x8d9396, { x: 16, y: 0, z: -5 }), part(box(.25, 7, .25), 0x8d9396, { x: 22, y: 0, z: -5 }), part(box(6.3, .25, .25), 0x8d9396, { x: 19, y: 6.8, z: -5 }),
  ]
  g.add(mesh(merge(body), MAT.vc))
  const fanGeo = merge([part(box(3.2, .12, .5), 0x2a2e31), part(box(.5, .12, 3.2), 0x2a2e31)])
  const fans = []
  for (const x of [-9, -3, 3, 9]) for (const s of [-1, 1]) {
    const f = new THREE.Mesh(fanGeo, MAT.vc)
    f.position.set(x, 8.75, 5 + s * 4)
    g.add(f); fans.push(f)
  }
  const led2 = new THREE.Mesh(new THREE.BoxGeometry(20, .3, .12), ledMat2); led2.position.set(3, 1.6, -4.94)
  g.add(led2)
  if (brand === 'microslop') {
    const sq = mesh(msSquares, MAT.vcShiny)
    sq.scale.setScalar(1.1)
    sq.position.set(-12, 4.4, 13.02)
    const name = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), new THREE.MeshStandardMaterial({ map: msName(), transparent: true, roughness: .6 }))
    name.position.set(-5.4, 4.35, 13.04)
    g.add(sq, name)
  } else {
    const logo = mesh(dcLogoGeo, MAT.vcShiny)
    logo.scale.setScalar(1.1)
    logo.position.set(-6, 4.4, 13.02)
    g.add(logo)
  }
  g.userData.fans = fans
  return g
}

// ---------- airport ----------
function runwayTexture() {
  const W = 2048, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(4)
  g.fillStyle = '#45494d'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r.range(.02, .07)})`; g.fillRect(r() * W, r() * H, 3, 3) }
  g.fillStyle = 'rgba(0,0,0,.25)'
  for (let i = 0; i < 40; i++) g.fillRect(r.range(60, 400), H / 2 - 30 + r.range(-10, 10), r.range(30, 120), 6)
  g.fillStyle = '#f4f4ee'
  g.fillRect(0, 10, W, 5); g.fillRect(0, H - 15, W, 5)
  for (let x = 240; x < W - 240; x += 90) g.fillRect(x, H / 2 - 3, 50, 6)
  for (const x0 of [24, W - 84]) for (let k = 0; k < 8; k++) g.fillRect(x0, 30 + k * 26, 60, 12)
  g.font = '700 80px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.save(); g.translate(150, H / 2); g.rotate(Math.PI / 2); g.fillText('08', 0, 0); g.restore()
  g.save(); g.translate(W - 150, H / 2); g.rotate(-Math.PI / 2); g.fillText('26', 0, 0); g.restore()
  for (const x0 of [300, W - 360]) { g.fillRect(x0, 70, 60, 22); g.fillRect(x0, H - 92, 60, 22) }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// ---------- Kreppelby's skyscrapers (the side quest) ----------
// glass that lights up at night (registered with the day cycle through NIGHT_MATS)
const towerGlass = new THREE.MeshStandardMaterial({ color: 0x7fa6c2, metalness: .45, roughness: .18, emissive: 0xffd58a, emissiveIntensity: 0 })
NIGHT_MATS.push([towerGlass, 0, .55])
// a block of glass with white floor bands every 3.2 units, standing on y = 0 at (x, z)
function slab(w, d, h, { x = 0, y = 0, z = 0, band = 0xf2f2ee } = {}) {
  const parts = [part(box(w + .3, .6, d + .3), band, { x, y, z })]
  for (let f = 3.2; f < h - .5; f += 3.2) parts.push(part(box(w + .2, .35, d + .2), band, { x, y: y + f, z }))
  parts.push(part(box(w + .5, .8, d + .5), band, { x, y: y + h, z }))
  return parts
}
const glass = (w, d, h, x = 0, z = 0, y = 0) => { const m = new THREE.Mesh(box(w, h, d), towerGlass); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m }
function towerModel(k) {
  const g = new THREE.Group(), lamp = (h, x = 0) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), MAT.red); l.position.set(x, h, 0); g.add(l) }
  if (k === 0) {
    // Kreppelby Tower: a plain glass box, 22 floors
    g.add(glass(9, 9, 70), mesh(merge([...slab(9, 9, 70), part(box(4, 3, 4), 0x9aa3a8, { y: 70.8 })])))
    lamp(74.5)
  } else if (k === 1) {
    // Jackarby Trade Center: two towers
    for (const x of [-6.5, 6.5]) g.add(glass(8, 8, 84, x), mesh(merge(slab(8, 8, 84, { x }))))
    g.add(mesh(merge([part(box(.3, 9, .3), 0x777777, { x: -6.5, y: 84.8 })])))
    lamp(94.2, -6.5) // on top of the antenna, which stands on the west tower
  } else if (k === 2) {
    // Kreppelby Heights: stepped, with a golden crown
    g.add(glass(12, 10, 52), glass(9, 8, 26, 0, 0, 52), mesh(merge([...slab(12, 10, 52, { band: 0xe9dcc4 }), ...slab(9, 8, 26, { y: 52, band: 0xe9dcc4 }), part(cone(4.6, 9, 4), 0xe4b45c, { y: 78.8, ry: Math.PI / 4 })])))
    lamp(88.5)
  } else {
    // Burj Kreppelby: tapering tiers and a spire, the tallest thing on the board
    const tiers = [[13, 40], [10, 34], [7.5, 28], [5, 20], [3, 14]]
    let y = 0
    const parts = []
    for (const [w, h] of tiers) { g.add(glass(w, w, h, 0, 0, y)); parts.push(...slab(w, w, h, { y })); y += h }
    parts.push(part(cyl(.25, 1, 26, 8), 0xdfe4e6, { y }))
    g.add(mesh(merge(parts)))
    lamp(y + 26.5)
  }
  return g
}

// the Snigel petrol station by the E18 (always there): a forecourt with a canopy over two pump islands, a shop at the
// back and a tall price sign towards the motorway; beside it the apron where the tankers deliver (SNIGEL_TANK): the
// underground tanks' lids at its edge and their vent pipes. Its logo is a yellow snail shell with a red rim (snigelLogo)
function snigelLogo(w = 256, h = 256, word = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, h)
  const s = Math.min(w, word ? h * .62 : h) / 256, cx = w / 2 + 6 * s, cy = (word ? h * .36 : h / 2) + 4 * s
  // the snail: a long red foot with two stalks, under a spiral shell
  g.fillStyle = '#e1251b'
  g.beginPath(); g.ellipse(cx - 10 * s, cy + 62 * s, 96 * s, 16 * s, 0, 0, Math.PI * 2); g.fill()
  g.lineWidth = 7 * s; g.strokeStyle = '#e1251b'; g.lineCap = 'round'
  for (const dx of [-8, 8]) { g.beginPath(); g.moveTo(cx - 88 * s, cy + 52 * s); g.lineTo(cx - 108 * s + dx * s, cy - 6 * s); g.stroke(); g.beginPath(); g.arc(cx - 108 * s + dx * s, cy - 8 * s, 6 * s, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#ffe680'; g.beginPath(); g.arc(cx + 10 * s, cy, 64 * s, 0, Math.PI * 2); g.fill()
  g.lineWidth = 9 * s; g.stroke()
  g.beginPath()
  for (let t = 0; t < Math.PI * 5.2; t += .05) { const r = 58 * s * (1 - t / (Math.PI * 5.6)); g.lineTo(cx + 10 * s + Math.cos(t) * r, cy + Math.sin(t) * r) }
  g.stroke()
  if (word) {
    g.fillStyle = '#e1251b'; g.font = `900 ${Math.round(h * .2)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('SNIGEL', w / 2, h * .84)
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// the Benkku statue (p_benkku): a gold man on a stone plinth, arms out. fall(): pulled over onto its back (local -z)
function benkku() {
  const g = new THREE.Group()
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b43c, metalness: .85, roughness: .3 })
  g.add(mesh(merge([part(box(6, 1.6, 6), 0x8d8b84, { y: 0 }), part(box(4.6, .4, 4.6), 0xa9a69c, { y: 1.6 })])))
  const man = new THREE.Group()
  const p = (geo, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, gold); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; man.add(m) }
  p(box(.9, 3.4, .9), -.7, 1.7, 0); p(box(.9, 3.4, .9), .7, 1.7, 0) // legs
  p(box(2.6, 3.6, 1.4), 0, 5.2, 0) // body
  p(box(.8, 3, .8), -1.9, 6, 0, -.9); p(box(.8, 3, .8), 1.9, 6, 0, .9) // arms, raised
  p(new THREE.SphereGeometry(1, 14, 10), 0, 8, 0) // head
  man.position.y = 1.8
  // it falls about its base: a pivot at the back edge of the plinth
  const pivot = new THREE.Group(); pivot.position.set(0, 1.8, -1.2); man.position.set(0, 0, 1.2); pivot.add(man); g.add(pivot)
  let k = 0, target = 0
  return {
    group: g,
    // sync calls this on every change: only a change of state moves it (so a fall under way isn't cut short)
    set(down, animate) {
      if ((down ? 1 : 0) === target) return
      target = down ? 1 : 0; if (!animate) k = target; pivot.rotation.x = -(k * k) * Math.PI / 2
    },
    update(dt) { if (k === target) return; k = Math.min(target, k + dt / 1.4); pivot.rotation.x = -(k * k) * Math.PI / 2 },
  }
}

// Radio Gupi on Teleberget (p_gupi): a lattice mast, three legs painted red and white in bands, tapering to the top,
// with dishes on its sides, an aviation light at the top and half way up (lit at night, MAT.red), on a concrete footing.
// The station's hut stands down on the flat at the hill's foot (gupiHut, SITES.gupiHut), a cable up to the mast on poles
const GUPI_H = 30
function gupiMast() {
  const g = new THREE.Group(), mast = new THREE.Group(), parts = [], hut = [], RED = 0xd23b2c, WHITE = 0xf1efe8, STEEL = 0x8c9196
  // a bar of thickness t from p to q
  const bar = (p, q, t, color) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length()
    const geo = box(len, t, t)
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()))
    geo.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
    parts.push(part(geo, color))
  }
  const leg = (i, y) => { const r = lerp(2.6, .7, y / GUPI_H), a = i * Math.PI * 2 / 3 + .4; return [Math.cos(a) * r, y + .4, Math.sin(a) * r] }
  const N = 8, step = GUPI_H / N
  for (let k = 0; k < N; k++) {
    const y0 = k * step, y1 = y0 + step, c = k % 2 ? WHITE : RED
    for (let i = 0; i < 3; i++) {
      bar(leg(i, y0), leg(i, y1), .34, c)
      bar(leg(i, y1), leg((i + 1) % 3, y1), .14, STEEL)
      bar(leg(i, y0), leg((i + 1) % 3, y1), .1, STEEL)
    }
  }
  // the whip on top, the dishes, the concrete footing
  bar([0, GUPI_H + .4, 0], [0, GUPI_H + 6, 0], .22, RED)
  for (const [y, a] of [[17, .4], [22, 2.5], [12, 4.4]]) {
    const r = lerp(2.6, .7, y / GUPI_H) + .4, dish = new THREE.CylinderGeometry(1.1, .8, .35, 16).rotateZ(Math.PI / 2)
    dish.rotateY(-a); dish.translate(Math.cos(a) * r, y, Math.sin(a) * r); parts.push(part(dish, 0xe9e7e0))
  }
  hut.push(part(box(7, .6, 7), 0xa9a69c, { y: 0 }))
  mast.add(mesh(merge(parts))); g.add(mesh(merge(hut)), mast)
  // the aviation lights
  for (const y of [GUPI_H + 6.2, GUPI_H / 2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .7), MAT.red); l.position.set(0, y, 0); mast.add(l) }
  // mast: hidden while it is on its way (bought after Hammars sank: game.js GUPI_LATE)
  return { group: g, mast }
}
// Strömsbergs kraftverk by Borgå å in Saxby: a red-brick power station, always there; the fish ladder (p_strom)
// is a row of pools stepping down the bank to the river (local -x), each a little lower than the last
function strom() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(12, 7, 8), 0x9b4a35, { x: 2 }), part(gable(12, 8, 2.6, .5), 0x3f4446, { x: 2, y: 7 }),
    ...[-1.5, 2, 5.5].map(x => part(box(1.4, 2.2, .2), 0x3b4a55, { x, y: 1.4, z: 4.05 })),
    part(box(1.2, 9, 1.2), 0x7a3b2b, { x: 6.5, z: -2.5 }),
  ])))
  const sign = signMesh('STRÖMSBERG', 7, 1.2, { w: 512, h: 80, bg: '#fbf8ef', fg: '#7a2f2a', font: '800 54px Rubik, sans-serif' })
  sign.position.set(2, 5.2, 4.15)
  g.add(sign)
  const water = new THREE.MeshStandardMaterial({ color: 0x5aa9d6, roughness: .2 })
  water.userData.noSnow = true
  const ladder = new THREE.Group()
  for (let i = 0; i < 6; i++) {
    const y = 1.6 - i * .28
    ladder.add(mesh(merge([part(box(2.4, .5, 3.2), 0x9a9a92, { x: -5 - i * 2.2, y: y - .5, z: 2 })])))
    const w = new THREE.Mesh(box(2, .12, 2.6), water); w.position.set(-5 - i * 2.2, y, 2); ladder.add(w)
  }
  ladder.visible = false
  g.add(ladder)
  return { group: g, set(on) { ladder.visible = !!on } }
}

function rink() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
  const c = cv.getContext('2d')
  c.fillStyle = '#eef6fa'; c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#d63f2e'; c.fillRect(253, 0, 6, 256)
  c.fillStyle = '#2f6fb3'; c.fillRect(170, 0, 8, 256); c.fillRect(334, 0, 8, 256)
  c.strokeStyle = '#2f6fb3'; c.lineWidth = 3; c.beginPath(); c.arc(256, 128, 36, 0, 7); c.stroke()
  c.strokeStyle = '#d63f2e'; for (const [x, y] of [[90, 70], [90, 186], [422, 70], [422, 186]]) { c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke() }
  c.fillStyle = 'rgba(0,0,0,.6)'; c.font = '700 28px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText('TJUSTERBY HÖ', 256, 138)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const g = new THREE.Group()
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(28, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .15, metalness: .1 }))
  ice.position.y = .3; ice.receiveShadow = true
  g.add(ice)
  const boards = []
  for (const s of [-1, 1]) { boards.push(part(box(28.4, 1.1, .3), 0xf4f4f2, { z: s * 7.1 }), part(box(.3, 1.1, 14.4), 0xf4f4f2, { x: s * 14.1 }), part(box(28.4, .2, .32), 0x2f6fb3, { z: s * 7.1, y: 1.1 }), part(box(.32, .2, 14.4), 0x2f6fb3, { x: s * 14.1, y: 1.1 })) }
  for (const [x, z] of [[-15, -8], [15, -8], [-15, 8], [15, 8]]) boards.push(part(box(.35, 11, .35), 0x777777, { x, z }), part(box(2, .8, .6), 0x444444, { x, z, y: 11 }))
  boards.push(part(box(16, 1.2, 3), 0x7a5a3a, { z: 10 }), part(box(16, 1.2, 1.5), 0x7a5a3a, { z: 11, y: 1.2 }))
  g.add(mesh(merge(boards)))
  const lampGeo = box(1.6, .4, .5)
  for (const [x, z] of [[-15, -8], [15, -8], [-15, 8], [15, 8]]) { const l = new THREE.Mesh(lampGeo, MAT.lamp); l.position.set(x, 11.6, z); g.add(l) }
  // a few players
  const players = []
  for (let k = 0; k < 6; k++) {
    const p = mesh(merge([part(cyl(.45, .5, 1.4, 6), k < 3 ? 0xd63f2e : 0x2f6fb3, { y: .2 }), part(new THREE.SphereGeometry(.38, 8, 6), 0xf4f4f2, { y: 1.9 }), part(box(.12, .1, 1.6), 0x333333, { x: .4, y: .2, z: .5, ry: .4 })]))
    p.position.y = .3
    g.add(p); players.push({ p, ph: k * 1.1, r: 3 + k % 3 * 2.2 })
  }
  g.userData.players = players
  return g
}

// Tolkis bollplan: grass with painted lines, two goals, and a summer game of eight players and a ball (see update).
const PITCH = [34, 22]
function pitch() {
  const [W, D] = PITCH, cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * D / W)
  const c = cv.getContext('2d'), H = cv.height, sx = 512 / W, sz = H / D
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5e9a46' : '#66a34d'; c.fillRect(i * 512 / 12, 0, 512 / 12 + 1, H) }
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3
  const x0 = sx, y0 = sz, x1 = 512 - x0, y1 = H - y0
  c.strokeRect(x0, y0, x1 - x0, y1 - y0)
  c.beginPath(); c.moveTo(256, y0); c.lineTo(256, y1); c.stroke()
  c.beginPath(); c.arc(256, H / 2, 2.6 * sx, 0, 7); c.stroke()
  for (const [a, d] of [[x0, 1], [x1, -1]]) {
    c.strokeRect(Math.min(a, a + d * 4.3 * sx), H / 2 - 5.4 * sz, 4.3 * sx, 10.8 * sz)
    c.strokeRect(Math.min(a, a + d * 1.5 * sx), H / 2 - 2.6 * sz, 1.5 * sx, 5.2 * sz)
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const g = new THREE.Group()
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .95 }))
  grass.position.y = .12; grass.receiveShadow = true
  g.add(grass)
  // the goals: white posts and crossbar, a see-through net sloping back from the bar to the ground
  const parts = [], net = []
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - .1)
    parts.push(part(box(.18, 1.9, .18), 0xf4f4f2, { x, z: -2.1 }), part(box(.18, 1.9, .18), 0xf4f4f2, { x, z: 2.1 }),
      part(box(.18, .18, 4.4), 0xf4f4f2, { x, y: 1.75 }))
    const back = new THREE.PlaneGeometry(4.2, 2.1).rotateY(Math.PI / 2).rotateZ(s * .45)
    net.push(back.translate(x + s * .5, .95, 0))
    for (const z of [-2.1, 2.1]) net.push(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 1.9, z),
      new THREE.Vector3(x + s * .05, 1.9, z), new THREE.Vector3(x, 0, z), new THREE.Vector3(x + s * .05, 1.9, z), new THREE.Vector3(x + s * 1.3, 0, z)]))
  }
  g.add(mesh(merge(parts)))
  const netMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })
  for (const geo of net) { if (!geo.attributes.normal) geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, netMat)) }
  const ball = mesh(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: .6 }))
  ball.position.y = .4
  const team = new THREE.Group(), players = [], k0 = W / 22
  for (let k = 0; k < 8; k++) {
    // shirts orange and blue, the keepers in green and yellow; black shorts, white socks, arms in the shirt's colour.
    // box() stands on its base: each part's y is where it starts
    const keeper = k % 4 === 0, shirt = keeper ? (k < 4 ? 0x3d9a4a : 0xe6c13a) : k < 4 ? 0xd6862e : 0x3c5a99, sk = skin[k % 3]
    const p = mesh(merge([
      ...[-.12, .12].map(z => part(box(.16, .58, .16), 0xf4f4f2, { z })),
      part(box(.32, .3, .42), 0x222222, { y: .56 }),
      part(box(.3, .62, .46), shirt, { y: .84 }),
      ...[-.3, .3].map(z => part(box(.13, .56, .13), shirt, { y: .9, z })),
      part(new THREE.SphereGeometry(.2, 10, 8), sk, { y: 1.66 }),
      part(new THREE.SphereGeometry(.21, 10, 6, 0, 6.3, 0, 1.3), k % 3 ? 0x4a3322 : 0xd9c48a, { y: 1.69 }),
    ]))
    p.position.y = .12
    // the first of each side keeps goal; the others hold a home spot and run at the ball when it is near
    const side = k < 4 ? -1 : 1
    const home = keeper ? [side * (W / 2 - 2), 0] : [side * [0, 6, 3, 3][k % 4] * .9 * k0, [0, 0, -4.5, 4.5][k % 4]]
    team.add(p); players.push({ p, side, keeper, home, x: home[0], z: home[1], ph: k * 1.7 })
  }
  team.add(ball)
  g.add(team)
  g.userData.game = { team, ball, players }
  return g
}

function swimHall() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(24, 6, 15), 0xe9e4da),
    part(new THREE.CylinderGeometry(9, 9, 24, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .45, .85), 0x6aa6c8, { y: 6 }),
  ])))
  const glass = new THREE.Mesh(new THREE.BoxGeometry(20, 3.6, .3).translate(0, 1.8, 0), MAT.glass)
  glass.position.set(0, 1, 7.6)
  g.add(glass)
  const sign = signMesh('SIMHALL 31°', 9, 1.6, { w: 512, h: 90, bg: '#2f8fae', fg: '#fff', font: '700 56px Rubik, sans-serif' })
  sign.position.set(0, 5.2, 7.62)
  g.add(sign)
  return g
}

function busStop() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(5, .3, 2), 0x5d6468, { y: 3 }), part(box(.2, 3, 2), 0x5d6468, { x: -2.4 }), part(box(4.8, 3, .1), 0x9fd3ea, { z: -1 }),
    part(box(3, .4, .8), 0x7a5a3a, { y: .9, z: -.4 }), part(cyl(.1, .1, 4, 6), 0x777777, { x: 3.4 }),
    part(box(8, .3, 3.6), 0xb9b6ad, { y: -.05, z: .5 }), // the platform
  ])))
  const s = signMesh('🚌 BUSS', 1.6, 1.1, { w: 128, h: 88, bg: '#1d5fa8', fg: '#fff', font: '700 26px Rubik, sans-serif', double: true })
  s.position.set(3.4, 3.6, 0)
  g.add(s)
  return g
}

export { ledMat2, dataCentre, runwayTexture, slab, glass, towerModel, snigelLogo, benkku, gupiMast, strom, rink, PITCH, pitch, swimHall, busStop }
