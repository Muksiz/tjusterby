// The papers of the refinery's side missions as pictures: the notes, the posters and the boards;
// and the main mission's: the control room's logbook, the cult's mark, what is on the television and the photograph in the old office.
// Drawn on a canvas, in what a typewriter and a felt pen would have made of them (sideworld.js, main.js).
const INK = '#2a2620', { PI } = Math

// a drawing for each paper, in a box of 300 by 190 round the middle
const ART = {
  bensa(g) {
    g.fillStyle = '#c97a34'; g.beginPath(); g.ellipse(0, 40, 78, 54, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -22, 50, 0, 7); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 46, -36); g.lineTo(e * 42, -92); g.lineTo(e * 12, -66); g.fill() }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -4, 22, 16, 0, 0, 7); g.fill(); for (const e of [-1, 1]) { g.fillStyle = '#c8e86a'; g.beginPath(); g.ellipse(e * 20, -28, 11, 9, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(e * 20, -28, 3, 8, 0, 0, 7); g.fill() }
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); for (const e of [-1, 1]) for (let k = -1; k < 2; k++) { g.moveTo(e * 14, -4 + k * 4); g.lineTo(e * 70, -8 + k * 13) } g.moveTo(0, -8); g.lineTo(0, 2); g.stroke(); g.strokeStyle = '#7a4018'; g.lineWidth = 7; g.beginPath(); for (let k = -2; k < 3; k++) { g.moveTo(k * 24, 8 + Math.abs(k) * 6); g.lineTo(k * 27, 40) } g.stroke()
  },
}

// lines that fit in w, from what is said
function wrap(g, text, w) { const o = []; let l = ''; for (const s of text.split(' ')) { const t = l ? `${l} ${s}` : s; if (g.measureText(t).width > w && l) { o.push(l); l = s } else l = t } o.push(l); return o }

// the mark the cult gathers under, round the middle of g's box of 512: a ring that the great drop stands in, and round it what it says
export function drawMark(g, colour) {
  g.strokeStyle = g.fillStyle = colour
  for (const [r, w] of [[236, 8], [176, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  g.font = '600 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const say = 'NÄSTE · OLEUM NOSTRUM · MCMXLVIII · FAMILIA · '; for (let i = 0; i < say.length; i++) { g.save(); g.rotate(i / say.length * PI * 2); g.fillText(say[i], 0, -206); g.restore() }
}
// a page of the control room's logbook: rows [day, ship, load, who ordered it], the last of them tonight's, and signed with the mark alone
export const LOG_HEAD = ['Datum', 'Fartyg', 'Last', 'Beställare']
export function drawLog(c, rows) {
  const W = c.width = 860, H = c.height = 760, g = c.getContext('2d'), at = [52, 172, 420, 600], top = 178, line = 52
  g.fillStyle = '#efe8d2'; g.fillRect(0, 0, W, H); const b = g.createLinearGradient(0, 0, 70, 0); b.addColorStop(0, 'rgba(60,40,20,.5)'); b.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = b; g.fillRect(0, 0, 70, H)
  g.strokeStyle = 'rgba(40,80,140,.28)'; g.lineWidth = 1.5; g.beginPath(); for (let y = top; y < H - 30; y += line) { g.moveTo(34, y); g.lineTo(W - 30, y) } g.stroke()
  g.strokeStyle = 'rgba(170,50,40,.5)'; g.beginPath(); for (const x of at.slice(1)) { g.moveTo(x - 16, 112); g.lineTo(x - 16, H - 30) } g.stroke()
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.font = '700 36px "Courier New", monospace'; g.fillText('LOGGBOK · KAJEN', 52, 74)
  g.font = '700 24px "Courier New", monospace'; LOG_HEAD.forEach((t, i) => g.fillText(t, at[i], 150))
  rows.forEach((r, k) => {
    const y = top + (k + 1) * line - 14, last = k === rows.length - 1; g.fillStyle = last ? '#16203c' : '#3a4a72'; g.font = `600 34px Caveat, "Segoe Print", cursive`
    r.slice(0, last ? 3 : 4).forEach((t, i) => g.fillText(t, at[i], y, i < 3 ? at[i + 1] - at[i] - 26 : W - at[3] - 40))
    if (last) { g.save(); g.translate(at[3] + 96, y + 62); g.rotate(-.12); g.scale(.36, .36); g.globalAlpha = .88; drawMark(g, '#7c1d1a'); g.beginPath(); g.moveTo(0, -118); g.bezierCurveTo(20, -60, 78, -10, 78, 46); g.arc(0, 46, 78, 0, PI); g.bezierCurveTo(-78, -10, -20, -60, 0, -118); g.fill(); g.restore() }
  })
}

// a sheet of old paper: { head, body: [...], art }, or, of kind 'loggbok', the logbook with its rows
export function drawPaper(c, { head, body = [], art, kind, rows }) {
  if (kind === 'loggbok') return drawLog(c, rows)
  const W = c.width = 720, H = c.height = 760, g = c.getContext('2d')
  const b = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 560); b.addColorStop(0, '#f3ebd3'); b.addColorStop(1, '#d6c69d'); g.fillStyle = b; g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(120,90,40,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2 + 2); g.stroke(); g.lineWidth = 13; g.strokeStyle = 'rgba(110,70,30,.13)'; g.beginPath(); g.arc(W - 120, H - 110, 62, .3, 5.9); g.stroke(); g.fillStyle = '#3d3528'; for (const y of [H * .3, H * .7]) { g.beginPath(); g.arc(22, y, 9, 0, 7); g.fill() }
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 38px "Courier New", monospace'
  let y = 84; for (const l of wrap(g, head, W - 130)) { g.fillText(l, W / 2, y); y += 46 }
  if (art) { g.save(); g.translate(W / 2, y + 150); g.scale(1.45, 1.45); g.textAlign = 'left'; ART[art](g); g.restore(); y += 322 }
  g.fillStyle = INK; g.textAlign = 'left'; g.font = '600 24px "Courier New", monospace'
  for (const t of body) { for (const l of wrap(g, t, W - 130)) { g.fillText(l, 66, y); y += 32 } y += 9 }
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
// the photograph in the old office: the old part in 1965, when it was new, with those who had built it before it (keysworld.js)
export function drawPhoto(c) {
  const W = c.width = 720, H = c.height = 512, g = c.getContext('2d'), grey = v => `rgb(${v},${v * .93 | 0},${v * .8 | 0})`
  const sky = g.createLinearGradient(0, 0, 0, 330); sky.addColorStop(0, grey(176)); sky.addColorStop(1, grey(224)); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = grey(128); g.fillRect(0, 330, W, H)
  // the forest's edge, the columns, the tanks, the pump house, all of them without a spot of rust
  g.fillStyle = grey(92); for (let k = 0; k < 40; k++) { const x = k * 19, h = 34 + k * 37 % 30; g.beginPath(); g.moveTo(x - 13, 334); g.lineTo(x, 334 - h); g.lineTo(x + 13, 334); g.fill() }
  for (const [x, w, h] of [[118, 26, 212], [166, 34, 262], [222, 22, 176], [286, 30, 236], [340, 18, 150]]) { const b = g.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, grey(150)); b.addColorStop(.35, grey(236)); b.addColorStop(1, grey(104)); g.fillStyle = b; g.beginPath(); g.roundRect(x, 338 - h, w, h, [w / 2, w / 2, 0, 0]); g.fill(); g.fillStyle = grey(70); for (let y = 338 - h + 34; y < 320; y += 44) g.fillRect(x - 8, y, w + 16, 4) }
  for (const [x, w, h] of [[430, 118, 74], [556, 128, 86]]) { const b = g.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, grey(160)); b.addColorStop(.3, grey(242)); b.addColorStop(1, grey(120)); g.fillStyle = b; g.fillRect(x, 340 - h, w, h); g.fillStyle = grey(86); g.fillRect(x, 340 - h, w, 4) }
  g.strokeStyle = grey(74); g.lineWidth = 5; g.beginPath(); for (const y of [296, 308]) { g.moveTo(90, y); g.lineTo(430, y) } g.stroke()
  // two rows of people in helmets, one of whom looks the other way
  for (let r = 0; r < 2; r++) for (let k = 0; k < 13 - r; k++) { const x = 108 + r * 21 + k * 42, y = 372 + r * 34, s = 9 + r; g.fillStyle = grey(52 + (k * 31 + r * 17) % 46); g.beginPath(); g.roundRect(x - s * 1.5, y + s, s * 3, 74, 7); g.fill(); g.fillStyle = grey(k === 9 && r ? 70 : 206); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = grey(240); g.beginPath(); g.arc(x, y - 3, s * 1.15, PI, 0); g.fill() }
  const v = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 460); v.addColorStop(0, 'rgba(60,40,10,0)'); v.addColorStop(1, 'rgba(50,32,8,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H)
  g.fillStyle = grey(236); g.fillRect(0, H - 44, W, 44); g.fillStyle = INK; g.textAlign = 'center'; g.font = '600 25px "Courier New", monospace'; g.fillText('Nya delen, 1965', W / 2, H - 14)
}

// During play the scoreboard doubles as a pin diagram. Its bottom dot is the head cone.
export function drawBowling(c, game, rounds) {
  const g = c.getContext('2d')
  g.fillStyle = '#101e25'; g.fillRect(0, 0, 640, 400)
  g.textAlign = 'center'
  g.font = 'bold 46px Rubik, sans-serif'; g.fillStyle = '#f6c167'
  g.fillText('POÄNG', 163, 75)
  g.font = 'bold 126px Rubik, sans-serif'; g.fillStyle = '#fff8db'
  g.fillText(game.points, 163, 207)
  for (const p of game.pins) {
    g.fillStyle = p.down ? '#34434a' : '#ffae55'
    g.beginPath(); g.arc(465 + p.v0 * 76, 222 - (p.u0 - game.pins[0].u0) * 77, 23, 0, PI * 2); g.fill()
  }
  g.font = 'bold 50px Rubik, sans-serif'
  for (let i = 0; i < rounds; i++) {
    const x = 20 + i * 120, current = i === game.round - 1
    g.fillStyle = current ? '#7aefcf' : '#273944'; g.fillRect(x, 282, 114, 94)
    g.fillStyle = current ? '#101e25' : '#fff8db'
    g.fillText(game.rows[i]?.join(' ') ?? '·', x + 57, 348, 104)
  }
}
