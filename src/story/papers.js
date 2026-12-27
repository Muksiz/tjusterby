// The papers of the refinery's side missions as pictures: the notes, the diploma, the posters and the boards.
// Drawn on a canvas, in what a typewriter and a felt pen would have made of them (sideworld.js, main.js).
import { NASTE_CSS } from '../world/refineryplan.js'
const INK = '#2a2620', { PI } = Math

// a drawing for each paper, in a box of 300 by 190 round the middle
const ART = {
  bensa(g) {
    g.fillStyle = '#c97a34'; g.beginPath(); g.ellipse(0, 40, 78, 54, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -22, 50, 0, 7); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 46, -36); g.lineTo(e * 42, -92); g.lineTo(e * 12, -66); g.fill() }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -4, 22, 16, 0, 0, 7); g.fill(); for (const e of [-1, 1]) { g.fillStyle = '#c8e86a'; g.beginPath(); g.ellipse(e * 20, -28, 11, 9, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(e * 20, -28, 3, 8, 0, 0, 7); g.fill() }
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); for (const e of [-1, 1]) for (let k = -1; k < 2; k++) { g.moveTo(e * 14, -4 + k * 4); g.lineTo(e * 70, -8 + k * 13) } g.moveTo(0, -8); g.lineTo(0, 2); g.stroke(); g.strokeStyle = '#7a4018'; g.lineWidth = 7; g.beginPath(); for (let k = -2; k < 3; k++) { g.moveTo(k * 24, 8 + Math.abs(k) * 6); g.lineTo(k * 27, 40) } g.stroke()
  },
  helmet(g) { g.fillStyle = '#e2b526'; g.beginPath(); g.arc(0, 20, 72, PI, 0); g.fill(); g.fillRect(-92, 18, 184, 15); g.fillStyle = '#b98f12'; g.fillRect(-9, -56, 18, 74); g.strokeStyle = '#1f7a46'; g.lineWidth = 11; g.beginPath(); g.moveTo(-30, 58); g.lineTo(-6, 82); g.lineTo(44, 34); g.stroke() },
}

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
  g.save(); g.translate(W / 2, 226); g.scale(1.25, 1.25); ART.bensa(g); g.restore(); g.fillStyle = INK; g.font = '700 54px Rubik, sans-serif'; g.fillText('BENSA', W / 2, 402); g.font = '500 23px Rubik, sans-serif'; g.fillText('Röd, rund, lyssnar inte. Gillar sill.', W / 2, 440, W - 30); g.fillText('Hör hemma vid huvudporten.', W / 2, 474, W - 30)
}
// a board with a list on it, in chalk: rows [name, value, mine]
export function drawBoard(c, title, rows, foot = '') {
  const W = c.width = 640, H = c.height = 400, g = c.getContext('2d'); g.fillStyle = '#1d2422'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.035)'; for (let k = 0; k < 24; k++) { g.save(); g.translate(k * 97 % W, k * 53 % H); g.rotate(k); g.fillRect(-90, -14, 180, 28); g.restore() }
  g.textAlign = 'center'; g.fillStyle = '#ffd98a'; g.font = '700 40px Rubik, sans-serif'; g.fillText(title, W / 2, 62, W - 40)
  rows.slice(0, 4).forEach(([a, b, mine], i) => { const y = 128 + i * 56; g.fillStyle = mine ? '#8fe0a8' : '#efeadb'; g.font = '600 38px Rubik, sans-serif'; g.textAlign = 'left'; g.fillText(`${i + 1}. ${a}`, 54, y); g.textAlign = 'right'; g.fillText(b, W - 54, y) })
  g.fillStyle = '#b9b4a4'; g.font = '500 25px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(foot, W / 2, H - 28, W - 40)
}
// what the television in the changing room shows: the safety film about to begin, or its last picture, left on (tipworld.js)
export function drawTelly(c, over = false) {
  const W = c.width = 640, H = c.height = 360, g = c.getContext('2d'); g.fillStyle = over ? '#bc372a' : '#f1e6c8'; g.fillRect(0, 0, W, H)
  g.textAlign = 'center'; g.fillStyle = over ? '#f1e6c8' : '#1f4f9c'; g.font = '800 84px Rubik, sans-serif'; g.fillText('SÄKERHET', W / 2, 150, W - 60)
  g.font = '700 34px Rubik, sans-serif'; g.fillStyle = over ? '#f1e6c8' : '#e0762c'; g.fillText(over ? 'Det är ditt eget fel.' : 'En film för alla som ska hem', W / 2, 220, W - 60)
  g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2)
}
