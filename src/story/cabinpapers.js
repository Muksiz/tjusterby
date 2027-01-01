// What there is to read in the cabin on Emsalö (emsalo.js), as pictures: the guest book, the jars on their bench, the sign by
// the hives, the chart (blank, and warmed), and the pages of the diary. Drawn on main.js's #paperc as the refinery's papers are
// (papers.js); what they say is cabinclues.js's and emsalo.js's, the small pictures assets/cabin/cluepictures.js's.
import { drawCrop, drawFlame, drawHiveSign } from '../assets/cabin/cluepictures.js'
import { BLACK_AFTER, JARS, LAMPS, LIT } from '../world/cabin/cabinclues.js'
import { CABIN_BOAT } from '../world/cabin/cabinanim.js'
import { JETTY, ROOMS, YARD, shoreAt } from '../world/cabin/cabinplan.js'
import { PAGES } from './emsalo.js'
import { wrap } from './papers.js'

const PEN = '#1f2c55', SEPIA = '#6b4322', HAND = px => `600 ${px}px Caveat, "Segoe Print", cursive`, TAU = Math.PI * 2
function sheet(c, w, h, light = '#f3ebd3', dark = '#d9c9a2') {
  const g = (c.width = w, c.height = h, c.getContext('2d')), b = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * .8)
  b.addColorStop(0, light); b.addColorStop(1, dark); g.fillStyle = b; g.fillRect(0, 0, w, h); g.textBaseline = 'alphabetic'; g.textAlign = 'left'
  return g
}
function lines(g, w, h, from, step) { g.strokeStyle = 'rgba(40,80,140,.22)'; g.lineWidth = 1.5; g.beginPath(); for (let y = from; y < h - 20; y += step) { g.moveTo(30, y); g.lineTo(w - 30, y) } g.stroke() }

// an octave of a piano drawn with a pen, one of its white keys filled in
function octave(g, x, y, w, h, key) {
  const k = w / 8
  g.lineWidth = 2; g.strokeStyle = g.fillStyle = PEN
  for (let i = 0; i < 8; i++) { if (i === key) g.fillRect(x + i * k, y, k, h); g.strokeRect(x + i * k, y, k, h) }
  for (const i of BLACK_AFTER) { g.fillStyle = '#f3ebd3'; g.fillRect(x + (i + .68) * k, y, k * .64, h * .56); g.fillStyle = PEN; g.globalAlpha = .55; g.fillRect(x + (i + .68) * k, y, k * .64, h * .56); g.globalAlpha = 1; g.strokeRect(x + (i + .68) * k, y, k * .64, h * .56) }
}
function guestBook(c, { guests }) {
  const g = sheet(c, 760, 760), step = 76, top = 150
  g.fillStyle = PEN; g.font = HAND(54); g.textAlign = 'center'; g.fillText('Gästbok', 380, 78); g.textAlign = 'left'
  lines(g, 760, 760, top, step)
  guests.forEach(([name, when, key], i) => {
    const y = top + i * step - 14
    g.fillStyle = i === 7 ? '#7c1d1a' : ['#26305c', '#1d1b1a', '#23473a', '#4a2233'][i % 4]
    g.font = HAND(40); g.fillText(name, 48, y, 290); g.font = HAND(30); g.fillText(when, 352, y, 180)
    if (key !== null) octave(g, 556, y - 36, 156, 46, key)
  })
}
function jars(c) {
  const g = sheet(c, 900, 560, '#8d9a7c', '#4d5a46')
  g.fillStyle = '#7a5836'; g.fillRect(0, 440, 900, 120); g.fillStyle = '#62452a'; g.fillRect(0, 440, 900, 12)
  JARS.forEach(([crop, seeds], i) => {
    const x = 26 + i * 172, y = 150, w = 156, h = 292
    g.fillStyle = 'rgba(226,240,240,.72)'; g.strokeStyle = '#3c4a4a'; g.lineWidth = 3
    g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill(); g.stroke()
    g.fillStyle = '#8f9698'; g.beginPath(); g.roundRect(x + 10, y - 32, w - 20, 36, 7); g.fill(); g.stroke()
    g.fillStyle = '#f2ead6'; g.fillRect(x + 18, y + 24, w - 36, 120); g.lineWidth = 1.5; g.strokeRect(x + 18, y + 24, w - 36, 120)
    drawCrop(g, crop, x + w / 2, y + 84, 104)
    // (the seeds lie in rows of three, each by itself, so they can be counted)
    for (let s = 0; s < seeds; s++) { const r = s / 3 | 0, n = Math.min(3, seeds - r * 3); g.save(); g.translate(x + w / 2 + (s % 3 - (n - 1) / 2) * 42, y + h - 28 - r * 42); g.rotate(s * 1.9); g.fillStyle = '#4b2c18'; g.beginPath(); g.ellipse(0, 0, 15, 10, 0, 0, TAU); g.fill(); g.restore() }
  })
}
function hiveSign(c) { const g = (c.width = 1000, c.height = 476, c.getContext('2d')); drawHiveSign(g, 1000, 476) }

function folds(g, w, h) { g.strokeStyle = 'rgba(90,60,20,.2)'; g.lineWidth = 2; g.beginPath(); for (const k of [1, 2]) { g.moveTo(w * k / 3, 0); g.lineTo(w * k / 3 + 2, h) } g.moveTo(0, h / 2); g.lineTo(w, h / 2 + 2); g.stroke() }
function blank(c) { const g = sheet(c, 760, 700, '#efe6c8', '#d6c494'); folds(g, 760, 700); drawFlame(g, 690, 650, 60) }
// The chart once it is warm: the shore as it is, the sea at the top, so what is to the left on it is to the left for whoever
// looks out over the water
function chart(c) {
  const W = 760, H = 700, g = sheet(c, W, H, '#ecdcae', '#c7a768'), k = 21, X = x => W / 2 - 15 + (x - 1) * k, Y = z => (z + 48) * k
  folds(g, W, H)
  g.strokeStyle = g.fillStyle = SEPIA; g.lineWidth = 4; g.lineJoin = g.lineCap = 'round'
  g.beginPath(); for (let px = 0; px <= W; px += 8) { const x = (px - W / 2 + 15) / k + 1, y = Y(shoreAt(x)); if (px) g.lineTo(px, y); else g.moveTo(px, y) } g.stroke()
  g.lineWidth = 2; g.globalAlpha = .5
  for (let i = 0; i < 26; i++) { const x = 30 + i * 137 % (W - 60), y = 30 + i * 71 % 300; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 8, x + 18, y); g.quadraticCurveTo(x + 27, y - 8, x + 36, y); g.stroke() }
  g.globalAlpha = 1; g.lineWidth = 3
  const box = (x0, x1, z0, z1) => { g.fillStyle = '#e4d1a0'; g.fillRect(X(x0), Y(z0), (x1 - x0) * k, (z1 - z0) * k); g.strokeRect(X(x0), Y(z0), (x1 - x0) * k, (z1 - z0) * k) }
  const roof = (x0, x1, z0, z1) => { box(x0, x1, z0, z1); g.beginPath(); g.moveTo(X(x0), Y(z1)); g.lineTo(X(x1), Y(z0)); g.moveTo(X(x1), Y(z1)); g.lineTo(X(x0), Y(z0)); g.stroke() }
  box(JETTY.x0, JETTY.x1, JETTY.z0, JETTY.z1); box(JETTY.head.x0, JETTY.head.x1, JETTY.head.z0, JETTY.z0)
  for (let z = JETTY.z0 + 1.5; z < JETTY.z1; z += 1.5) { g.beginPath(); g.moveTo(X(JETTY.x0), Y(z)); g.lineTo(X(JETTY.x1), Y(z)); g.stroke() }
  const b = YARD.bathus; roof(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2); roof(...ROOMS.bastu.box)
  // the boat
  g.save(); g.translate(X(CABIN_BOAT.x), Y(CABIN_BOAT.z)); g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(22, -10, 14, 44); g.lineTo(-14, 44); g.quadraticCurveTo(-22, -10, 0, -50); g.stroke(); g.restore()
  LAMPS.forEach((p, i) => { if (LIT[i]) { drawFlame(g, X(p.x), Y(p.z) + 22, 52); g.strokeStyle = SEPIA } })
}
function page(c, { page: n }) {
  const [day, ...text] = PAGES[n], g = sheet(c, 680, 760, '#f6efdc', '#dfd0aa'), step = 50, top = 148
  lines(g, 680, 760, top, step)
  // (torn out: its left edge)
  g.fillStyle = '#2b2118'; g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= 760; y += 19) g.lineTo(7 + (y * 7 % 13), y); g.lineTo(0, 760); g.fill()
  g.fillStyle = PEN; g.font = HAND(40); g.textAlign = 'right'; g.fillText(day, 636, 84); g.textAlign = 'left'
  let y = top - 9; for (const t of text) { for (const l of wrap(g, t, 574)) { g.fillText(l, 54, y); y += step } y += step * .5 | 0; y = top - 9 + Math.ceil((y - top + 9) / step) * step }
}

const DRAW = { gastbok: guestBook, burkar: jars, skylt: hiveSign, blankt: blank, sjokort: chart, sida: page }
// whether it is written by hand, so the letters have to be there first
export const byHand = kind => kind === 'gastbok' || kind === 'sida'
export const isCabinPaper = kind => Object.hasOwn(DRAW, kind)
export const drawCabinPaper = (c, what) => DRAW[what.kind](c, what)
// what a screen reader says of it
export const sayPaper = what => what.kind === 'gastbok' ? `Gästbok. ${what.guests.map(([name, when, key]) => `${name}, ${when}${key === null ? '' : `, tangent ${key + 1}`}`).join('. ')}`
  : what.kind === 'sida' ? PAGES[what.page].join(' ')
    : what.kind === 'burkar' ? `Burkar: ${JARS.map(([crop, n]) => `${({ kal: 'kål', gronkal: 'grönkål', pumpa: 'pumpa', purjo: 'purjolök', bona: 'bönor' })[crop]}, ${n} frön`).join('. ')}`
      : what.kind === 'skylt' ? 'Skylt: en rökpust som tänds vid en brasa, och bin som somnar av röken' : what.kind === 'blankt' ? 'Ett blankt papper med en liten låga i hörnet' : 'Sjökort: ljus längst ut på bryggan, vid båthuset och vid bastun'
