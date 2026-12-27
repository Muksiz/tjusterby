// Enskeri's starboard fittings and the loading berth, for the two tankers in main.js.
import * as T from 'three'
import { group, box, bar, cyl, round, piece, white, steel, dark, red } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { panel, sign } from '../arkivet-lib/fabrication.js'

const iron = 0x384b55, brass = 0xe7a342, rubber = 0x171d24
const ring = new T.TorusGeometry(1, 0.21, 8, 32)
function lifeRing(g, x, y, z, r) {
  piece(g, ring, 0xff5418, x, y, z, r, r, r)
  for (const s of [-1, 1]) {
    box(g, white, x + s * r, y, z, r * 0.47, r * 0.44, r * 0.47)
    box(g, white, x, y + s * r, z, r * 0.44, r * 0.47, r * 0.47)
  }
}

// Staggered welded plates, scuppers and streaks running down from the rubbing strake.
export function hull(ship) {
  const rnd = random(690)
  for (let row = 0; row < 4; row++) {
    const y = 0.68 + row * 2.45
    box(ship, iron, 34, y, 15.52, 68, 0.035, 0.04)
    for (let x = 1 + (row % 2) * 3; x < 67; x += 6) {
      box(ship, iron, x, y + 1.22, 15.52, 0.034, 2.44, 0.04)
      for (let i = 0; i < 10; i++) {
        const h = 0.04 + rnd() ** 3 * 0.55
        box(ship, 0x493733, x + rnd() * 1.2 - 0.6, y - h / 2, 15.53, 0.03 + rnd() * 0.05, h, 0.018)
      }
    }
  }
  box(ship, iron, 34, 9.99, 15.58, 68, 0.15, 0.18)
  for (let x = 2; x < 68; x += 4) {
    box(ship, rubber, x, 11.18, 15.54, 0.82, 0.23, 0.08)
    for (const s of [-1, 1]) box(ship, steel, x + s * 0.45, 11.18, 15.56, 0.08, 0.32, 0.09)
  }
  for (const x of [11, 38, 49, 65]) {
    for (const s of [-1, 1]) bar(ship, iron, [x + s * 0.34, 2, 15.72], [x + s * 0.34, 12.4, 15.72], 0.048)
    for (let y = 2; y < 11.6; y += 0.36) box(ship, steel, x, y, 15.72, 0.7, 0.056, 0.075)
  }
  // The load line and draught scale, above the red boot stripe.
  piece(ship, ring, white, 24, 2.25, 15.57, 0.34, 0.34, 0.08)
  box(ship, white, 24, 2.25, 15.6, 1.35, 0.08, 0.05)
  for (let i = 0; i < 13; i++) box(ship, white, 25.3, 0.9 + i * 0.24, 15.55, i % 2 ? 0.18 : 0.38, 0.065, 0.05)
}

export function deck(ship) {
  for (let x = 14.5; x < 36; x += 3) {
    // Leave a gap for each drum and a chain across the standing room between.
    for (const s of [-1, 1]) {
      cyl(ship, white, x + s * 0.77, 12.03, 15.26, 0.038, 1.06)
      cyl(ship, red, x + s * 0.77, 12.51, 15.26, 0.041, 0.1)
      for (const y of [12, 12.51]) bar(ship, steel, [x + s * 0.77, y, 15.26], [x, y - 0.13, 15.26], 0.018)
    }
    if (x % 6 < 3) lifeRing(ship, x, 12.08, 15.34, 0.35)
    for (let j = 0; j < 6; j++) box(ship, brass, x + j * 0.5, 11.516, 15.08, 0.29, 0.015, 0.18).rotation.y = -0.5
  }
  for (const x of [18, 24, 30]) {
    cyl(ship, red, x, 12.66, 6, 0.13, 2.32)
    bar(ship, red, [x, 13.8, 6], [x, 13.8, 6.46], 0.14)
    piece(ship, ring, red, x, 13.8, 6.52, 0.39, 0.39, 0.18)
    for (let j = 0; j < 3; j++) box(ship, iron, x, 13.8, 6.52, 0.76, 0.045, 0.055).rotation.z = j * Math.PI / 3
  }
}

export function berth(pier, corner) {
  for (let x = 45; x <= 68; x += 3) {
    for (const z of [-1, 0, 1]) {
      bar(pier, iron, [x - 0.08, 4.4, z], [x + 0.08, 4.4, z], 0.47)
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6
        box(pier, steel, x, 4.4 + Math.sin(a) * 0.43, z + Math.cos(a) * 0.43, 0.23, 0.047, 0.047)
      }
    }
    box(pier, dark, x, 2.755, 2.5, 0.022, 0.01, 3)
    for (let j = 0; j < 6; j++) box(pier, brass, x + 0.5 * j, 2.758, 3.78, 0.25, 0.012, 0.37).rotation.y = -0.5
    piece(pier, ring, rubber, x, 2.02, 4.16, 0.52, 0.52, 0.7)
    for (const s of [-1, 1]) bar(pier, iron, [x + 0.35 * s, 2.4, 4.18], [x + 0.54 * s, 2.74, 4], 0.032)
  }
  for (const x of [51, 63]) {
    lifeRing(pier, x, 4.39, 1.52, 0.39)
    for (let i = 0; i < 5; i++) box(pier, i % 2 ? dark : brass, x, 2.89 + i * 0.24, 1.62, 0.4, 0.24, 0.025)
  }
  for (const x of [55.5, 64.5]) sign(pier, '←  NÄSTE', x, 4.4, 1.43, 1.65, 0.36, 0, '#d7b658', '#171f22')
  // Crated supplies and a tin of paste beside the labelling station.
  for (let i = 0; i < 3; i++) {
    const x = -1.53 - (i % 2) * 0.82
    const y = Math.floor(i / 2) * 0.61
    for (let j = 0; j < 5; j++) box(corner, j % 2 ? 0x93623e : 0xaf8252, x, y + 0.06 + j * 0.12, -0.55, 0.79, 0.114, 0.64)
    for (const s of [-1, 1]) box(corner, dark, x + s * 0.26, y + 0.3, -0.55, 0.049, 0.61, 0.66)
    sign(corner, '↑ ↑', x, y + 0.3, -0.218, 0.33, 0.24, 0, '#dfcca1', '#25190f')
  }
  for (let j = 0; j < 3; j++) box(corner, 0xab7849, 0, 0.077 + j * 0.13, 0.41, 0.82, 0.112, 0.032)
  cyl(corner, steel, -0.56, 0.14, 0.51, 0.125, 0.28)
  cyl(corner, white, -0.56, 0.281, 0.51, 0.117, 0.005)
  bar(corner, 0x734423, [-0.56, 0.26, 0.51], [-0.68, 0.54, 0.51], 0.022)
}

// A small flock glides past the bow. Wing beats alternate with long glides.
export function crossing(g) {
  const birds = Array.from({ length: 7 }, (_, i) => {
    const bird = group(g, 106 + i * 1.1, 8 + Math.sin(i * 5) * 1.3, 10 - i * 2)
    round(bird, white, 0, 0, 0, 0.54, 0.16, 0.17)
    round(bird, white, 0.21, 0.08, 0, 0.18)
    round(bird, brass, 0.33, 0.07, 0, 0.16, 0.05, 0.06)
    const wings = [-1, 1].map(s => {
      const wing = group(bird)
      bar(wing, white, [0, 0, 0], [0, 0.18, s * 0.44], 0.065)
      bar(wing, white, [0, 0.18, s * 0.44], [-0.12, 0.06, s * 0.78], 0.056)
      bar(wing, dark, [-0.12, 0.06, s * 0.78], [-0.24, -0.02, s * 0.92], 0.04)
      return wing
    })
    return { bird, wings }
  })
  const rnd = random(745)
  const wake = group(g)
  for (let j = 0; j < 420; j++) {
    const u = rnd(), x = 104 - u * 22
    const z = 2.8 + 14 * Math.sqrt(u) + (rnd() - 0.3) * (1.3 + 3 * u)
    round(wake, j % 3 ? 0xb5d2d3 : white, x, 0.012, z, 0.27 + rnd() * 1.33, 0.04 + rnd() ** 3 * 0.28, 0.21 + rnd() * 0.42)
  }
  return t => {
    wake.position.y = 0.04 * Math.sin(t * 6)
    wake.position.x = 0.2 * Math.sin(t * 3)
    birds.forEach(({ bird, wings }, i) => {
      bird.position.x = 103 + i * 1.9 + t * 3.2
      bird.position.y = 8.6 + Math.sin(i * 5) * 1.6 + Math.sin(t * 2 + i) * 0.3
      wings[0].rotation.x = 0.12 + Math.max(0, Math.sin(t * 2 + i)) * Math.sin(t * 14 + i) * 0.6
      wings[1].rotation.x = -wings[0].rotation.x
    })
  }
}

// Inked compass rose and graduated edges on the return voyage's paper chart.
export function navigation(g, toy) {
  panel(g, 0, 0, 0.003, 4, 2.4, c => {
    c.strokeStyle = c.fillStyle = '#283940'
    c.lineWidth = 2
    c.strokeRect(10, 10, 1004, 620)
    for (let x = 16; x < 1010; x += 8)
      for (const y of [10, 630]) c.fillRect(x, y, 1.5, (y === 10 ? 1 : -1) * (x % 32 ? 7 : 14))
    for (let y = 16; y < 630; y += 8)
      for (const x of [10, 1014]) c.fillRect(x, y, (x === 10 ? 1 : -1) * (y % 32 ? 7 : 14), 1.5)
    c.translate(185, 345)
    for (const r of [45, 50]) {
      c.beginPath()
      c.arc(0, 0, r, 0, 2 * Math.PI)
      c.stroke()
    }
    for (let j = 0; j < 8; j++) {
      const l = j % 2 ? 39 : 61
      c.beginPath()
      c.moveTo(0, -l)
      c.lineTo(9, -9)
      c.lineTo(0, 0)
      c.fill()
      c.lineTo(-9, -9)
      c.closePath()
      c.stroke()
      c.rotate(Math.PI / 4)
    }
  })
  for (let j = 0; j < 3; j++) box(toy, dark, -0.15 + j * 0.027, 0.13, 0.062, 0.018, 0.018, 0.067)
  cyl(toy, rubber, -0.15, 0.203, 0.03, 0.017, 0.01)
  cyl(toy, dark, 0.14, 0.14, 0.03, 0.005, 0.16)
  bar(toy, dark, [0.14, 0.21, 0.03], [-0.08, 0.16, 0.03], 0.003)
  box(toy, white, 0.1, 0.208, 0.03, 0.08, 0.048, 0.007)
  box(toy, dark, 0.112, 0.208, 0.03, 0.012, 0.048, 0.009)
  box(toy, dark, 0.1, 0.208, 0.03, 0.08, 0.012, 0.009)
}
