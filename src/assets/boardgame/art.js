// What is printed on the board of Den försvunna kärnan and on its tiles: the gravel pits cut through, a layer of ground for each
// floor, with the cables, the pipes and the rooms of world/boardgame/board.js on it. Painted once on a canvas.
import { BOARD, FLOORS, LIFTS, LINES, NODES } from '../../world/boardgame/board.js'
import { rng } from '../../world/geo.js'

const TAU = Math.PI * 2
export const CREAM = '#f0e4c6', INK = '#1a1c22', AMBER = '#ffb454', CYAN = '#7fd8f0'
// the layers from the top down, each darker than the one over it
const SKY = ['#14313f', '#2f5f68', '#d99a5b'], EARTH = ['#a8763f', '#835036', '#4d5450', '#343f4b', '#23283a']
const LIFT_INK = ['#e8615a', '#f2b441', '#7bbf6a', '#b48ade', '#5fb3e6']
const GROUND = 3.95
// how the edge between two layers runs
const edge = (x, n) => Math.sin(x * .55 + n * 2.1) * .16 + Math.sin(x * 1.27 + n) * .09

export async function paintBoard(canvas, wide) {
  const k = wide / BOARD.w, { w, h } = BOARD, g = canvas.getContext('2d'), r = rng(1987)
  canvas.width = wide; canvas.height = Math.round(h * k)
  await Promise.all([document.fonts.load('40px "Alfa Slab One"'), document.fonts.load('600 40px Rubik')]).catch(() => {})
  g.scale(k, k); g.lineCap = g.lineJoin = 'round'
  // the sky, and the pines along the edge of the pits
  const sky = g.createLinearGradient(0, 0, 0, GROUND + .3); SKY.forEach((c, i) => sky.addColorStop([0, .62, 1][i], c)); g.fillStyle = sky; g.fillRect(0, 0, w, h)
  for (const [c, n, y, s] of [['#3d5c58', 70, GROUND - .1, .8], ['#1c3530', 54, GROUND + .15, 1.1]]) {
    g.fillStyle = c
    for (let i = 0; i < n; i++) { const x = (i + r()) / n * w, t = s * r.range(.7, 1.5); g.beginPath(); g.moveTo(x, y - t); g.lineTo(x + t * .24, y + .1); g.lineTo(x - t * .24, y + .1); g.fill() }
  }
  // the ground, layer under layer
  EARTH.forEach((c, n) => {
    const top = n ? FLOORS[n + 1].y : GROUND
    g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + .01; x += .25) g.lineTo(x, top + edge(x, n)); g.lineTo(w, h); g.fill()
    // (a lighter seam along its top, then what lies in it: gravel above, cracks in the rock below)
    g.strokeStyle = 'rgb(255 240 210 / .22)'; g.lineWidth = .07; g.beginPath(); for (let x = 0; x <= w + .01; x += .25) g.lineTo(x, top + .05 + edge(x, n)); g.stroke()
    for (let i = 0; i < 520 - n * 60; i++) { const s = r.range(.02, n < 2 ? .09 : .05); g.fillStyle = r() < .5 ? 'rgb(255 235 200 / .13)' : 'rgb(0 0 0 / .16)'; g.beginPath(); g.ellipse(r() * w, top + .3 + r() * 3.9, s * 1.5, s, r() * 3, 0, TAU); g.fill() }
    if (n > 1) for (let i = 0; i < 16; i++) { let x = r() * w, y = top + .4 + r() * 3; g.strokeStyle = 'rgb(0 0 0 / .2)'; g.lineWidth = .035; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x += r.range(-.5, .7), y += r.range(.05, .4)); g.stroke() }
  })
  // the shaft down through all of it
  const shaft = g.createLinearGradient(17.5, 0, 19.7, 0); shaft.addColorStop(0, 'rgb(6 9 14 / .62)'); shaft.addColorStop(.5, 'rgb(6 9 14 / .3)'); shaft.addColorStop(1, 'rgb(6 9 14 / .62)')
  g.fillStyle = shaft; g.fillRect(17.3, GROUND + .4, 2.6, h - GROUND - 1.2)
  // the floors' numbers, down the left edge
  g.textAlign = 'center'; g.textBaseline = 'middle'
  FLOORS.forEach(({ y, name }) => { if (!name) return; g.font = '1.1px "Alfa Slab One"'; g.fillStyle = 'rgb(255 240 210 / .2)'; g.fillText(name, 1.15, y + .95) })
  // ---------- the ways ----------
  const trace = ({ a, b, bend: [cx, cy] }) => { g.beginPath(); g.moveTo(NODES[a].x, NODES[a].y); g.quadraticCurveTo(cx, cy, NODES[b].x, NODES[b].y) }
  for (const l of LINES) for (const [c, t] of l.pipe ? [['rgb(0 0 0 / .4)', .5], ['#2c6f8a', .4], ['#4fa6c4', .24], ['#a6e2f2', .07]] : [['rgb(0 0 0 / .35)', .2], [INK, .13]]) { g.strokeStyle = c; g.lineWidth = t; trace(l); g.stroke() }
  for (const l of LINES) for (const [x, y] of l.points.slice(1, -1)) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, .25, 0, TAU); g.fill(); g.fillStyle = l.pipe ? CYAN : CREAM; g.beginPath(); g.arc(x, y, .185, 0, TAU); g.fill() }
  // ---------- the rooms ----------
  for (const n of Object.values(NODES)) {
    if (!n.room) { if (/^s\d$/.test(n.id)) { g.fillStyle = INK; g.beginPath(); g.arc(n.x, n.y, .34, 0, TAU); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(n.x, n.y, .26, 0, TAU); g.fill() } continue }
    g.fillStyle = 'rgb(0 0 0 / .35)'; g.beginPath(); g.arc(n.x, n.y + .06, 1.03, 0, TAU); g.fill()
    g.fillStyle = n.exit ? '#2f9e63' : CREAM; g.beginPath(); g.arc(n.x, n.y, .96, 0, TAU); g.fill()
    g.fillStyle = n.exit ? '#1d6b43' : '#2a2d36'; g.beginPath(); g.arc(n.x, n.y, .8, 0, TAU); g.fill()
    if (n.exit) { g.strokeStyle = '#eafff0'; g.lineWidth = .17; g.beginPath(); g.moveTo(n.x, n.y + .42); g.lineTo(n.x, n.y - .42); g.moveTo(n.x - .34, n.y - .08); g.lineTo(n.x, n.y - .44); g.lineTo(n.x + .34, n.y - .08); g.stroke() }
    else { g.strokeStyle = 'rgb(240 228 198 / .3)'; g.lineWidth = .05; g.beginPath(); g.arc(n.x, n.y, .5, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; g.beginPath(); g.moveTo(n.x + Math.cos(a) * .5, n.y + Math.sin(a) * .5); g.lineTo(n.x + Math.cos(a) * .72, n.y + Math.sin(a) * .72); g.stroke() } }
    // (the office further down hangs upside down, and so does its name)
    g.save(); g.translate(n.x, n.y + 1.33); if (n.id === 'kontor2') g.rotate(Math.PI)
    g.font = '600 .47px Rubik'; g.strokeStyle = 'rgb(12 14 20 / .82)'; g.lineWidth = .2; g.strokeText(n.name, 0, 0); g.fillStyle = CREAM; g.fillText(n.name, 0, 0); g.restore()
  }
  // the lifts: the same letter at both ends
  LIFTS.forEach((ends, i) => { for (const id of ends) { const { x, y } = NODES[id], X = x + .98, Y = y - .72; g.fillStyle = INK; g.beginPath(); g.roundRect(X - .36, Y - .36, .72, .72, .16); g.fill(); g.fillStyle = LIFT_INK[i]; g.beginPath(); g.roundRect(X - .28, Y - .28, .56, .56, .1); g.fill(); g.fillStyle = INK; g.font = '.42px "Alfa Slab One"'; g.fillText('ABCDE'[i], X, Y + .03) } })
  // the name of the game
  g.font = '1.5px "Alfa Slab One"'; g.fillStyle = 'rgb(0 0 0 / .4)'; g.fillText('Den försvunna kärnan', 19.3, 1.83); g.fillStyle = CREAM; g.fillText('Den försvunna kärnan', 19.3, 1.72)
  // the printed frame
  g.strokeStyle = CREAM; g.lineWidth = .5; g.strokeRect(.25, .25, w - .5, h - .5); g.strokeStyle = INK; g.lineWidth = .05; g.strokeRect(.56, .56, w - 1.12, h - 1.12)
}

// ---------- the tiles ----------
// the faces in the picture, four to a row
export const FACES = ['bak', 'tom', 'karna', 'minne1', 'minne2', 'minne3', 'kort', 'virus'], COLS = 4
export function paintTiles(canvas, size) {
  const g = canvas.getContext('2d'); canvas.width = size * COLS; canvas.height = size * FACES.length / COLS
  const circle = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill() }
  const gem = (r, a, b, c) => { const P = [[0, 1], [.87, .28], [.55, -.72], [-.55, -.72], [-.87, .28]].map(([x, y]) => [x * r, y * r]), fill = (q, s) => { g.fillStyle = s; g.beginPath(); q.forEach(p => g.lineTo(...p)); g.fill() }
    fill(P, a); fill([P[1], P[2], [0, -.05 * r]], b); fill([P[2], P[3], [0, -.05 * r]], c); fill([P[3], P[4], [0, -.05 * r]], b); g.strokeStyle = INK; g.lineWidth = .035; g.beginPath(); P.forEach(p => g.lineTo(...p)); g.closePath(); g.stroke() }
  const DRAW = {
    bak() { circle(1, '#274a5c'); circle(.84, '#16303e'); g.strokeStyle = '#7fd8f0'; g.lineWidth = .05; for (const r of [.64, .44, .24]) { g.beginPath(); g.arc(0, 0, r, .5, TAU - .2); g.stroke() } circle(.1, '#e8fbff') },
    tom() { circle(1, '#6c6a63'); circle(.84, '#8d8a80'); g.strokeStyle = '#5b584f'; g.lineWidth = .09; g.beginPath(); g.arc(0, 0, .34, 0, TAU); g.moveTo(-.26, .26); g.lineTo(.26, -.26); g.stroke() },
    karna() { circle(1, '#ffb454'); circle(.84, '#2a1a08'); g.fillStyle = 'rgb(255 180 84 / .5)'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.beginPath(); g.moveTo(-.07, -.5); g.lineTo(0, -.8); g.lineTo(.07, -.5); g.fill(); g.restore() } gem(.5, '#ffcf80', '#fff3d6', '#ffb454') },
    minne1() { circle(1, CREAM); circle(.84, '#21493c'); gem(.44, '#4fbf8b', '#9ff0c8', '#77d9ab') },
    minne2() { circle(1, CREAM); circle(.84, '#1f3a63'); gem(.52, '#4b8fe0', '#b4d8ff', '#7fb5f2') },
    minne3() { circle(1, CREAM); circle(.84, '#571f4b'); gem(.6, '#d65bb5', '#ffc2ee', '#ee8fd6') },
    kort() { circle(1, CREAM); circle(.84, '#39424e'); g.rotate(-.18); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-.52, -.36, 1.04, .72, .08); g.fill(); g.fillStyle = '#2f9e63'; g.fillRect(-.52, -.25, 1.04, .15); g.fillStyle = '#c8cdd4'; g.fillRect(-.42, .0, .26, .26); g.fillStyle = '#8a929c'; g.fillRect(-.06, .02, .46, .07); g.fillRect(-.06, .16, .32, .07) },
    virus() { circle(1, '#1a1c22'); circle(.84, '#c33b3b'); g.strokeStyle = INK; g.lineWidth = .09; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; g.beginPath(); g.moveTo(Math.cos(a) * .3, Math.sin(a) * .3); g.lineTo(Math.cos(a) * .6, Math.sin(a) * .6); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(Math.cos(a) * .62, Math.sin(a) * .62, .08, 0, TAU); g.fill() } circle(.4, INK); g.fillStyle = '#ff8a7a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * .14, -.04, .08, 0, TAU); g.fill() } },
  }
  FACES.forEach((id, i) => { g.save(); g.beginPath(); g.rect(i % COLS * size, Math.floor(i / COLS) * size, size, size); g.clip(); g.translate((i % COLS + .5) * size, (Math.floor(i / COLS) + .5) * size); g.scale(size / 2, size / 2); circle(1.5, id === 'bak' ? '#274a5c' : CREAM); DRAW[id](); g.restore() })
}
