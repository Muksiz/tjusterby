// The papers of the refinery's side missions as pictures: the archive from 1975, the diploma, the posters and the boards.
// Drawn on a canvas, in what a typewriter and a felt pen would have made of them (sideworld.js, main.js).
import { NASTE_CSS } from '../world/refineryplan.js'
const INK = '#2a2620', { PI } = Math

// a drawing for each paper, in a box of 300 by 190 round the middle
const ART = {
  barrels(g) { for (let y = 0; y < 3; y++) for (let x = 0; x < 6 - y; x++) barrel(g, -118 + x * 46 + y * 23, 44 - y * 54, 20, 50) },
  ship(g) { sea(g, 60); g.fillStyle = INK; g.beginPath(); g.moveTo(-130, 20); g.lineTo(134, 14); g.lineTo(112, 58); g.lineTo(-112, 58); g.fill(); g.fillRect(64, -40, 44, 58); g.fillRect(76, -66, 14, 26); for (let k = 0; k < 9; k++) barrel(g, -104 + k * 18, 2, 7, 22); g.fillStyle = '#f1ead6'; g.font = '700 17px Georgia'; g.fillText('ENSKERI', -40, 44) },
  phone(g) { g.lineWidth = 9; g.strokeStyle = g.fillStyle = INK; g.beginPath(); g.moveTo(-70, 60); g.lineTo(-48, -4); g.lineTo(48, -4); g.lineTo(70, 60); g.closePath(); g.fill(); g.fillStyle = '#f1ead6'; g.beginPath(); g.arc(0, 28, 24, 0, 7); g.fill(); g.fillStyle = INK; for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(Math.cos(k * .56) * 16, 28 + Math.sin(k * .56) * 16, 3, 0, 7); g.fill() } g.beginPath(); g.arc(0, 6, 78, PI * 1.12, PI * 1.88); g.lineWidth = 20; g.stroke() },
  drop(g) { for (let k = 0; k < 8; k++) drop(g, -108 + (k % 4) * 72, -34 + (k >> 2) * 78, 24) },
  soup(g) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 10, 100, 20, 0, 0, 7); g.moveTo(-100, 10); g.quadraticCurveTo(-80, 74, 0, 74); g.quadraticCurveTo(80, 74, 100, 10); g.stroke(); for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 36, -18); g.bezierCurveTo(k * 36 + 18, -40, k * 36 - 18, -52, k * 36, -78); g.stroke() } },
  flask(g) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-16, -80); g.lineTo(-16, -24); g.lineTo(-62, 66); g.lineTo(62, 66); g.lineTo(16, -24); g.lineTo(16, -80); g.stroke(); g.fillStyle = '#5a7a4a'; g.beginPath(); g.moveTo(-42, 26); g.lineTo(-62, 66); g.lineTo(62, 66); g.lineTo(42, 26); g.fill(); g.fillStyle = INK; g.font = '700 28px Georgia'; g.fillText('As', -16, 56) },
  seal(g) { g.fillStyle = '#9c3527'; g.beginPath(); for (let k = 0; k < 40; k++) { const r = 78 + (k % 2) * 7; g.lineTo(Math.cos(k / 20 * PI) * r, Math.sin(k / 20 * PI) * r) } g.fill(); g.strokeStyle = '#f1ead6'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 64, 0, 7); g.stroke(); drop(g, 0, 0, 36, '#f1ead6') },
  // an old photograph: eight of them on the quay, before the ship
  eight(g) {
    const s = g.createLinearGradient(0, -95, 0, 95); s.addColorStop(0, '#cbb78e'); s.addColorStop(1, '#7d6846'); g.fillStyle = s; g.fillRect(-150, -95, 300, 190)
    g.fillStyle = '#5d4c33'; g.fillRect(-150, -42, 300, 62); g.fillStyle = '#8f7a54'; g.fillRect(96, -72, 30, 34); g.fillStyle = '#4a3c28'; g.fillRect(-150, 20, 300, 75); g.fillStyle = '#b8a47a'; g.font = '700 20px Georgia'; g.fillText('ENSKERI', -44, 2)
    for (let k = 0; k < 8; k++) { const x = -122 + k * 35, h = k === 3 ? 112 : 98 + (k * 5) % 9, y = 82; g.fillStyle = '#14100a'; g.beginPath(); g.moveTo(x - 17, y); g.quadraticCurveTo(x - 14, y - h * .6, x - 9, y - h * .74); g.quadraticCurveTo(x - 11, y - h, x, y - h); g.quadraticCurveTo(x + 11, y - h, x + 9, y - h * .74); g.quadraticCurveTo(x + 14, y - h * .6, x + 17, y); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y - h * .85, 5.5, 8, 0, 0, 7); g.fill() }
    g.strokeStyle = 'rgba(240,225,190,.28)'; g.lineWidth = 1; for (let k = 0; k < 7; k++) { const x = -140 + k * 43 % 280; g.beginPath(); g.moveTo(x, -95); g.lineTo(x + (k * 7 % 13) - 6, 95); g.stroke() }
  },
  bensa(g) {
    g.fillStyle = '#c97a34'; g.beginPath(); g.ellipse(0, 40, 78, 54, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -22, 50, 0, 7); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 46, -36); g.lineTo(e * 42, -92); g.lineTo(e * 12, -66); g.fill() }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -4, 22, 16, 0, 0, 7); g.fill(); for (const e of [-1, 1]) { g.fillStyle = '#c8e86a'; g.beginPath(); g.ellipse(e * 20, -28, 11, 9, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(e * 20, -28, 3, 8, 0, 0, 7); g.fill() }
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); for (const e of [-1, 1]) for (let k = -1; k < 2; k++) { g.moveTo(e * 14, -4 + k * 4); g.lineTo(e * 70, -8 + k * 13) } g.moveTo(0, -8); g.lineTo(0, 2); g.stroke(); g.strokeStyle = '#7a4018'; g.lineWidth = 7; g.beginPath(); for (let k = -2; k < 3; k++) { g.moveTo(k * 24, 8 + Math.abs(k) * 6); g.lineTo(k * 27, 40) } g.stroke()
  },
  helmet(g) { g.fillStyle = '#e2b526'; g.beginPath(); g.arc(0, 20, 72, PI, 0); g.fill(); g.fillRect(-92, 18, 184, 15); g.fillStyle = '#b98f12'; g.fillRect(-9, -56, 18, 74); g.strokeStyle = '#1f7a46'; g.lineWidth = 11; g.beginPath(); g.moveTo(-30, 58); g.lineTo(-6, 82); g.lineTo(44, 34); g.stroke() },
}
function barrel(g, x, y, r, h) { g.fillStyle = INK; g.fillRect(x - r, y - h / 2, r * 2, h); g.fillStyle = '#d8b32a'; g.fillRect(x - r, y - h * .1, r * 2, h * .22) }
function drop(g, x, y, r, c = '#a87f2a') { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 1.4); g.bezierCurveTo(x + r * .3, y - r * .6, x + r, y - r * .1, x + r * .95, y + r * .5); g.arc(x, y + r * .5, r * .95, 0, PI); g.bezierCurveTo(x - r, y - r * .1, x - r * .3, y - r * .6, x, y - r * 1.4); g.fill() }
function sea(g, y) { g.strokeStyle = INK; g.lineWidth = 3; for (let q = 0; q < 2; q++) { g.beginPath(); for (let x = -140; x <= 140; x += 7) g.lineTo(x, y + q * 14 + Math.sin(x * .13 + q) * 4); g.stroke() } }

// lines that fit in w, from what is said
function wrap(g, text, w) { const o = []; let l = ''; for (const s of text.split(' ')) { const t = l ? `${l} ${s}` : s; if (g.measureText(t).width > w && l) { o.push(l); l = s } else l = t } o.push(l); return o }

// a sheet of old paper: { head, body: [...], art }. kind: 'papper', 'diplom'
export function drawPaper(c, { head, body = [], art, kind = 'papper' }) {
  const W = c.width = 720, H = c.height = 760, g = c.getContext('2d'), fine = kind === 'diplom'
  const b = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 560); b.addColorStop(0, fine ? '#fbf6e4' : '#f3ebd3'); b.addColorStop(1, fine ? '#e9deb8' : '#d6c69d'); g.fillStyle = b; g.fillRect(0, 0, W, H)
  if (fine) { g.strokeStyle = NASTE_CSS; g.lineWidth = 12; g.strokeRect(24, 24, W - 48, H - 48); g.strokeStyle = '#c79b45'; g.lineWidth = 3; g.strokeRect(38, 38, W - 76, H - 76) } else {
    g.strokeStyle = 'rgba(120,90,40,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2 + 2); g.stroke(); g.lineWidth = 13; g.strokeStyle = 'rgba(110,70,30,.13)'; g.beginPath(); g.arc(W - 120, H - 110, 62, .3, 5.9); g.stroke(); g.fillStyle = '#3d3528'; for (const y of [H * .3, H * .7]) { g.beginPath(); g.arc(22, y, 9, 0, 7); g.fill() }
  }
  g.fillStyle = INK; g.textAlign = 'center'; g.font = fine ? '400 46px "Alfa Slab One", Georgia, serif' : '700 38px "Courier New", monospace'
  let y = fine ? 116 : 84; for (const l of wrap(g, head, W - 130)) { g.fillText(l, W / 2, y); y += 46 }
  if (art) { g.save(); g.translate(W / 2, y + 150); g.scale(1.45, 1.45); g.textAlign = 'left'; ART[art](g); g.restore(); y += 322 }
  g.fillStyle = INK; g.textAlign = fine ? 'center' : 'left'; g.font = fine ? '500 25px Rubik, sans-serif' : '600 24px "Courier New", monospace'
  for (const t of body) { for (const l of wrap(g, t, W - 130)) { g.fillText(l, fine ? W / 2 : 66, y); y += 32 } y += 9 }
}
// a poster for the lost cat
export function drawPoster(c) {
  const W = c.width = 384, H = c.height = 512, g = c.getContext('2d'); g.fillStyle = '#f4efdf'; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 50px Rubik, sans-serif'; g.fillText('BORTSPRUNGEN', W / 2, 66, W - 30)
  g.save(); g.translate(W / 2, 226); g.scale(1.25, 1.25); ART.bensa(g); g.restore(); g.fillStyle = INK; g.font = '700 54px Rubik, sans-serif'; g.fillText('BENSA', W / 2, 402); g.font = '500 23px Rubik, sans-serif'; g.fillText('Röd, rund, lyssnar inte. Gillar gädda.', W / 2, 440, W - 30); g.fillText('Sågs senast vid matsalen.', W / 2, 474, W - 30)
}
// a board with a list on it, in chalk: rows [name, value, mine]
export function drawBoard(c, title, rows, foot = '') {
  const W = c.width = 640, H = c.height = 400, g = c.getContext('2d'); g.fillStyle = '#1d2422'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.035)'; for (let k = 0; k < 24; k++) { g.save(); g.translate(k * 97 % W, k * 53 % H); g.rotate(k); g.fillRect(-90, -14, 180, 28); g.restore() }
  g.textAlign = 'center'; g.fillStyle = '#ffd98a'; g.font = '700 40px Rubik, sans-serif'; g.fillText(title, W / 2, 62, W - 40)
  rows.slice(0, 4).forEach(([a, b, mine], i) => { const y = 128 + i * 56; g.fillStyle = mine ? '#8fe0a8' : '#efeadb'; g.font = '600 38px Rubik, sans-serif'; g.textAlign = 'left'; g.fillText(`${i + 1}. ${a}`, 54, y); g.textAlign = 'right'; g.fillText(b, W - 54, y) })
  g.fillStyle = '#b9b4a4'; g.font = '500 25px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(foot, W / 2, H - 28, W - 40)
}
