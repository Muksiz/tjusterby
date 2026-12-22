// The simhall's greenery (issue #427): one sheet of plants painted once, leaf by leaf with midribs, veins and worn tips
// (atlas), and the plants built of cards cut out of it (Cards): grass, ferns, broad leaves, palms, bushes in bloom, what
// hangs, whole trees far off. A card is a few triangles that bend and sway; the sheet gives it its thousand edges.
// The painted panoramas (aero.js, jungle.js) are stamped with the same sheet.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'
import { piece, pipe, turned } from '../home/pieces.js'

export const CELLS = ['grass', 'fern', 'twig', 'gloss', 'banana', 'monstera', 'palm', 'taro', 'bloom', 'white', 'liana', 'reed', 'moss', 'lily', 'lotus', 'petal', 'birch', 'spruce', 'wing', 'heather']
const COLS = 5, ROWS = 4, PI = Math.PI, HALF = PI / 2
const at = Object.fromEntries(CELLS.map((k, i) => [k, i]))

// ---------- the sheet ----------
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`
// one leaf from (x, y) at angle a (0: up), l long, w wide: two halves in two lights, a midrib, side veins, a worn edge
function leaf(g, r, x, y, a, l, w, [h, s, v], { veins = 7, point = .55, gleam = .5, rag = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(a)
  const half = e => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(e * w * .62, -l * .12, e * w * .6, -l * point, 0, -l); g.closePath() }
  for (const e of [-1, 1]) {
    const q = g.createLinearGradient(0, 0, e * w * .5, -l * .3), lift = e > 0 ? 5 : -4
    q.addColorStop(0, hsl(h - 4, s, v + lift - 3)); q.addColorStop(.6, hsl(h, s, v + lift)); q.addColorStop(1, hsl(h + 6, s + 6, v + lift + 7)); g.fillStyle = q; half(e); g.fill()
  }
  if (w > 5) {
    // (light over it, from the tip down)
    const q = g.createLinearGradient(0, -l, 0, 0); q.addColorStop(0, hsl(h - 14, s, v + 16, .34 * gleam)); q.addColorStop(.45, hsl(h, s, v, 0)); q.addColorStop(1, hsl(h + 12, s, v - 16, .4)); g.fillStyle = q; for (const e of [-1, 1]) { half(e); g.fill() }
    g.lineCap = 'round'
    for (let i = 1; i <= veins; i++) for (const e of [-1, 1]) { const t = i / (veins + 1), b = w * .43 * Math.sin(PI * Math.min(1, t * 1.02 + .06)) ** .8; g.strokeStyle = hsl(h - 10, s - 8, v + 13, .5); g.lineWidth = Math.max(.6, w * .012); g.beginPath(); g.moveTo(0, -l * t * .92); g.quadraticCurveTo(e * b * .5, -l * (t * .92 + .05), e * b, -l * Math.min(.97, t * .92 + .13)); g.stroke(); g.strokeStyle = hsl(h + 8, s, v - 12, .3); g.beginPath(); g.moveTo(0, -l * t * .92 + 2); g.quadraticCurveTo(e * b * .5, -l * (t * .92 + .05) + 2, e * b, -l * Math.min(.97, t * .92 + .13) + 2); g.stroke() }
    g.strokeStyle = hsl(h + 8, s, v - 14, .55); g.lineWidth = Math.max(.6, w * .012); for (const e of [-1, 1]) { half(e); g.stroke() }
    for (let i = 0; i < w / 9; i++) { const t = r.range(.1, .85); g.fillStyle = hsl(r() < .3 ? 45 : h, s, v + r.range(-12, 10), .22); g.beginPath(); g.ellipse(r.range(-.3, .3) * w * Math.sin(t * PI), -l * t, r.range(1, w * .04), r.range(1, w * .05), r() * 3, 0, 7); g.fill() }
  }
  if (rag) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < rag; i++) { const t = r.range(.2, .88), e = r() < .5 ? -1 : 1, b = w * .6; g.beginPath(); g.moveTo(e * b * .16, -l * t); g.lineTo(e * b, -l * (t + .1)); g.lineTo(e * b, -l * (t + .1 + r.range(.012, .035))); g.closePath(); g.fill() } g.globalCompositeOperation = 'source-over' }
  g.strokeStyle = hsl(h - 14, s - 12, v + 18, .9); g.lineWidth = Math.max(.8, w * .028); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .96); g.stroke()
  g.restore()
}
const stalk = (g, pts, w, c) => { g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i + 1 < pts.length; i++) { g.lineWidth = w * (1 - i / pts.length * .75); g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke() } }
function flower(g, r, x, y, s, [h, sat, v], n = 5, heart = [48, 95, 60]) {
  const a0 = r() * 7
  for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2; g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, 0, 0, -s); q.addColorStop(0, hsl(h + 8, sat, v - 22)); q.addColorStop(.35, hsl(h, sat, v)); q.addColorStop(1, hsl(h - 6, sat, Math.min(97, v + 9))); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-s * .62, -s * .3, -s * .5, -s * 1.02, 0, -s * .94); g.bezierCurveTo(s * .5, -s * 1.02, s * .62, -s * .3, 0, 0); g.fill(); g.strokeStyle = hsl(h, sat, v - 16, .3); g.lineWidth = Math.max(.5, s * .02); for (const e of [-.2, 0, .2]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(e * s, -s * .75); g.stroke() } g.restore() }
  const q = g.createRadialGradient(x, y, 0, x, y, s * .26); q.addColorStop(0, hsl(...heart)); q.addColorStop(1, hsl(heart[0], heart[1], heart[2], 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, s * .26, 0, 7); g.fill()
}
const G = { deep: [128, 38, 24], mid: [112, 42, 31], fresh: [92, 48, 40], lime: [78, 52, 48], olive: [80, 34, 30] }, vary = (r, [h, s, v], k = 1) => [h + r.range(-9, 9) * k, s + r.range(-6, 6) * k, v + r.range(-6, 6) * k]

const PAINT = {
  grass(g, r) { for (let i = 0; i < 120; i++) { const k = i / 120, x = 256 + r.range(-1, 1) * 120, a = (x - 256) / 260 + r.range(-.32, .32), l = r.range(200, 490) * (1 - Math.abs(a) * .4), w = r.range(9, 19), b = r.range(-.5, .5) * l * .3, c = vary(r, [G.deep, G.mid, G.fresh, G.lime][Math.min(3, Math.floor(k * 4))]), X = x + Math.sin(a) * l + b, Y = 512 - Math.cos(a) * l, q = g.createLinearGradient(0, 512, 0, Y); q.addColorStop(0, hsl(c[0] + 8, c[1], c[2] - 13)); q.addColorStop(.6, hsl(...c)); q.addColorStop(1, hsl(c[0] - 14, c[1], c[2] + 12)); g.fillStyle = q; g.beginPath(); g.moveTo(x - w / 2, 512); g.quadraticCurveTo(x + Math.sin(a) * l * .4 - w / 2, 512 - l * .6, X, Y); g.quadraticCurveTo(x + Math.sin(a) * l * .4 + w / 2, 512 - l * .56, x + w / 2, 512); g.fill(); g.strokeStyle = hsl(c[0] - 8, c[1], c[2] + 14, .4); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + Math.sin(a) * l * .4, 512 - l * .58, X, Y); g.stroke() } },
  fern(g, r) { const N = 30; for (let i = 1; i < N; i++) for (const e of [-1, 1]) { const t = i / N, y = 508 - t * 490, l = 200 * Math.sin(PI * (.1 + t * .88)) ** .85, a = e * (1.28 - t * .5); const c = vary(r, t > .6 ? G.fresh : G.mid, .6); for (let j = 1; j < 13; j++) { const u = j / 13, px = 256 + Math.sin(a) * l * u, py = y - Math.cos(a) * l * u; for (const f of [-1, 1]) leaf(g, r, px, py, a + f * .95, l * .115 * (1.15 - u) + 5, 8.5 * (1.1 - u * .6), [c[0], c[1], c[2] + (f > 0 ? 4 : -4)], { veins: 0 }) } stalk(g, [[256, y], [256 + Math.sin(a) * l, y - Math.cos(a) * l]], 2.4, hsl(88, 38, 42)) } stalk(g, [[256, 512], [256, 260], [256, 14]], 7, hsl(74, 34, 40)) },
  twig(g, r) { const twig = (x, y, a, l, d) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; stalk(g, [[x, y], [X, Y]], 7 - d * 2, hsl(40, 28, 27)); if (d < 2) for (let i = 0; i < 5; i++) { const t = .22 + i * .19; twig(x + Math.sin(a) * l * t, y - Math.cos(a) * l * t, a + (i % 2 ? 1 : -1) * r.range(.55, .95), l * r.range(.42, .56), d + 1) } for (let i = 0; i < 7; i++) { const t = .2 + i / 7 * .85; leaf(g, r, x + Math.sin(a) * l * t, y - Math.cos(a) * l * t, a + (i % 2 ? 1 : -1) * r.range(.4, 1.2), r.range(42, 66), r.range(28, 40), vary(r, [G.mid, G.fresh, G.deep, G.fresh][i % 4]), { veins: 5 }) } }; twig(256, 510, 0, 330, 0) },
  gloss(g, r) { stalk(g, [[256, 512], [250, 330], [260, 160], [256, 90]], 9, hsl(60, 28, 32)); for (let i = 0; i < 17; i++) { const t = i / 17, y = 470 - t * 370, e = i % 2 ? 1 : -1; leaf(g, r, 256 + e * 4, y, e * (1.25 - t * .75) + r.range(-.12, .12), r.range(150, 190) * (1 - t * .25), r.range(62, 80), vary(r, i > 11 ? G.fresh : i % 3 ? G.mid : G.deep), { veins: 9, gleam: 1.3 }) } leaf(g, r, 256, 100, .05, 92, 40, G.lime, { veins: 6 }) },
  banana(g, r) { leaf(g, r, 256, 510, 0, 500, 330, [98, 46, 34], { veins: 34, point: .7, gleam: 1, rag: 15 }); stalk(g, [[256, 512], [256, 40]], 15, hsl(74, 48, 58)) },
  monstera(g, r) {
    g.save(); g.beginPath(); g.moveTo(256, 440); g.bezierCurveTo(130, 520, 10, 400, 30, 250); g.bezierCurveTo(50, 120, 170, 60, 256, 8); g.bezierCurveTo(342, 60, 462, 120, 482, 250); g.bezierCurveTo(502, 400, 382, 520, 256, 440); g.clip()
    const q = g.createLinearGradient(0, 0, 512, 380); q.addColorStop(0, hsl(118, 44, 30)); q.addColorStop(.5, hsl(126, 46, 22)); q.addColorStop(.501, hsl(116, 46, 29)); q.addColorStop(1, hsl(104, 48, 37)); g.fillStyle = q; g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const y = 420 - i * 44, X = 256 + e * 240, Y = y - 30 - i * 8; g.strokeStyle = hsl(92, 38, 52, .8); g.lineWidth = 4 - i * .25; g.beginPath(); g.moveTo(256, y); g.quadraticCurveTo(256 + e * 120, y - 30, X, Y); g.stroke(); g.strokeStyle = hsl(130, 40, 14, .35); g.lineWidth = 7; g.beginPath(); g.moveTo(256, y + 7); g.quadraticCurveTo(256 + e * 120, y - 23, X, Y + 7); g.stroke() }
    g.restore(); g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const y = 404 - i * 52; g.beginPath(); g.moveTo(256 + e * (74 + i * 3), y - 36); g.quadraticCurveTo(256 + e * 190, y - 70, 256 + e * 300, y - 56 - i * 9); g.lineTo(256 + e * 300, y - 30 - i * 9); g.quadraticCurveTo(256 + e * 180, y - 40, 256 + e * (74 + i * 3), y - 36); g.fill(); g.beginPath(); g.ellipse(256 + e * 44, y - 22, 17, 7, -e * .3, 0, 7); g.fill() }
    g.globalCompositeOperation = 'source-over'; stalk(g, [[256, 512], [256, 440], [256, 20]], 10, hsl(82, 42, 50))
  },
  palm(g, r) { const N = 46; for (let i = 2; i < N; i++) for (const e of [-1, 1]) { const t = i / N; leaf(g, r, 256, 505 - t * 480, e * (1.32 - t * 1.02) + r.range(-.05, .05), 245 * Math.sin(PI * (.16 + t * .8)) ** .7 * r.range(.9, 1.06), 17, vary(r, t > .5 ? G.fresh : i % 3 ? G.mid : G.olive, .8), { veins: 2 }) } stalk(g, [[256, 512], [256, 200], [256, 22]], 10, hsl(66, 40, 46)) },
  taro(g, r) { g.save(); leafHeart(g); g.clip(); const q = g.createLinearGradient(60, 40, 450, 480); q.addColorStop(0, hsl(108, 44, 40)); q.addColorStop(.5, hsl(120, 42, 29)); q.addColorStop(1, hsl(132, 40, 21)); g.fillStyle = q; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const y = 400 - i * 46; g.strokeStyle = hsl(90, 42, 58, .85); g.lineWidth = 4.5 - i * .4; g.beginPath(); g.moveTo(256, y); g.quadraticCurveTo(256 + e * 110, y - 14, 256 + e * 230, y + 26 - i * 14); g.stroke(); for (let k = 1; k < 6; k++) { g.lineWidth = 1.1; g.strokeStyle = hsl(92, 38, 52, .5); const x = 256 + e * k * 38; g.beginPath(); g.moveTo(x, y - 10 + k * 3); g.lineTo(x + e * 18, y - 46); g.stroke() } } for (let i = 0; i < 40; i++) { g.fillStyle = hsl(r.range(70, 130), 40, r.range(24, 52), .16); g.beginPath(); g.ellipse(r.range(40, 470), r.range(40, 470), r.range(4, 26), r.range(4, 18), r() * 3, 0, 7); g.fill() } g.restore(); stalk(g, [[256, 512], [256, 400], [256, 24]], 11, hsl(84, 46, 60)) },
  bloom(g, r) { stalk(g, [[256, 512], [256, 300]], 8, hsl(95, 32, 30)); for (let i = 0; i < 30; i++) { const a = i * 2.4, d = 30 + r() * 175; leaf(g, r, 256 + Math.cos(a) * d * .5, 270 + Math.sin(a) * d * .5, a + HALF, r.range(90, 130), r.range(42, 58), vary(r, i % 3 ? G.mid : G.deep), { veins: 6 }) } for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 24 + i * 15; flower(g, r, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r.range(50, 70), [[338, 78, 62], [350, 82, 58], [326, 70, 70]][i % 3]) } },
  white(g, r) { stalk(g, [[256, 512], [256, 300]], 8, hsl(95, 32, 30)); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 30 + r() * 180; leaf(g, r, 256 + Math.cos(a) * d * .5, 270 + Math.sin(a) * d * .5, a + HALF, r.range(100, 140), r.range(36, 48), vary(r, i % 3 ? G.mid : G.deep), { veins: 7 }) } for (let i = 0; i < 12; i++) { const a = i * 2.4 + 1, d = 20 + i * 15; flower(g, r, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r.range(44, 60), [48, 60, 93], 5, [44, 100, 58]) } },
  liana(g, r) { for (const [x0, sway] of [[214, 34], [296, -42]]) { const pts = []; for (let y = 512; y >= 0; y -= 21) pts.push([x0 + Math.sin(y / 512 * PI * 2) * sway, y]); for (let i = 0; i + 1 < pts.length; i++) stalk(g, [pts[i], pts[i + 1]], 5, hsl(48, 26, 27)); pts.forEach(([a, b], i) => { for (const e of [-1, 1]) if (r() < .62) leaf(g, r, a, b, PI + e * r.range(.35, 1.35), r.range(58, 112), r.range(34, 56), vary(r, [G.deep, G.mid, G.mid, G.fresh][i % 4], 1.3), { veins: 5 }) }) } },
  reed(g, r) { for (let i = 0; i < 26; i++) { const x = 256 + r.range(-90, 90), a = (x - 256) / 240 + r.range(-.12, .12); leaf(g, r, x, 512, a, r.range(300, 490), r.range(22, 34), vary(r, [G.mid, G.fresh, G.deep][i % 3]), { veins: 0, point: .8 }) } },
  moss(g, r) { for (let i = 0; i < 520; i++) { const a = r() * 7, d = 228 * Math.sqrt(r()), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = r.range(12, 26) * (1.1 - d / 600), c = vary(r, [G.deep, G.mid, G.fresh, G.lime][Math.floor(r() * 4)]); for (let k = 0; k < 3; k++) { const b = a + k * 2.09; g.fillStyle = hsl(c[0], c[1], c[2] + k * 3); g.beginPath(); g.ellipse(x + Math.cos(b) * s * .5, y + Math.sin(b) * s * .5, s * .52, s * .44, b, 0, 7); g.fill() } } },
  lily(g, r) { g.save(); g.beginPath(); g.moveTo(256, 262); g.arc(256, 256, 236, .42 - HALF, PI * 2 - .02 - HALF); g.closePath(); g.clip(); const q = g.createRadialGradient(256, 256, 10, 256, 256, 236); q.addColorStop(0, hsl(88, 44, 46)); q.addColorStop(.7, hsl(108, 42, 34)); q.addColorStop(.93, hsl(96, 40, 38)); q.addColorStop(1, hsl(20, 42, 38)); g.fillStyle = q; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; g.strokeStyle = hsl(84, 42, 58, .6); g.lineWidth = 3; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 130, 256 + Math.sin(a) * 130); for (const e of [-.11, .11]) { g.moveTo(256 + Math.cos(a) * 130, 256 + Math.sin(a) * 130); g.lineTo(256 + Math.cos(a + e) * 230, 256 + Math.sin(a + e) * 230) } g.stroke() } for (let i = 0; i < 26; i++) { g.fillStyle = hsl(r.range(60, 120), 40, r.range(26, 56), .16); g.beginPath(); g.ellipse(r.range(40, 470), r.range(40, 470), r.range(6, 34), r.range(5, 24), r() * 3, 0, 7); g.fill() } for (const [x, y] of [[180, 200], [310, 330], [340, 170]]) { const d = g.createRadialGradient(x - 3, y - 4, 1, x, y, 11); d.addColorStop(0, 'rgba(255,255,255,.95)'); d.addColorStop(.35, 'rgba(235,255,240,.35)'); d.addColorStop(1, 'rgba(10,50,20,.4)'); g.fillStyle = d; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill() } g.restore() },
  lotus(g) { const petal = (a, l, w, v) => { g.save(); g.translate(256, 470); g.rotate(a); const q = g.createLinearGradient(0, 0, 0, -l); q.addColorStop(0, hsl(50, 70, 92)); q.addColorStop(.45, hsl(338, 70, v + 12)); q.addColorStop(1, hsl(334, 76, v - 4)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * .35, -w * .7, -l * .8, 0, -l); g.bezierCurveTo(w * .7, -l * .8, w, -l * .35, 0, 0); g.fill(); g.strokeStyle = hsl(334, 60, v - 16, .35); g.lineWidth = 2; for (const e of [-.4, -.15, .15, .4]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(e * w, -l * .5, e * w * .3, -l * .92); g.stroke() } g.restore() }; for (const a of [-1.35, 1.35, -1.05, 1.05]) petal(a, 235, 46, 70); for (const a of [-.75, .75, -.45, .45, 0]) petal(a, 330, 58, 74); for (const a of [-.9, .9, -.55, .55]) petal(a, 250, 54, 80); for (const a of [-.26, .26]) petal(a, 230, 56, 84); g.fillStyle = hsl(48, 90, 58); for (let i = 0; i < 40; i++) { const a = -1 + i / 20; g.beginPath(); g.arc(256 + Math.sin(a) * 40, 470 - Math.cos(a) * 58, 5, 0, 7); g.fill() } },
  petal(g) { const q = g.createLinearGradient(0, 480, 0, 40); q.addColorStop(0, hsl(48, 80, 86)); q.addColorStop(.3, hsl(342, 80, 84)); q.addColorStop(1, hsl(334, 74, 68)); g.fillStyle = q; g.beginPath(); g.moveTo(256, 490); g.bezierCurveTo(40, 360, 40, 60, 226, 40); g.quadraticCurveTo(256, 66, 286, 40); g.bezierCurveTo(472, 60, 472, 360, 256, 490); g.fill(); g.strokeStyle = hsl(334, 64, 60, .4); g.lineWidth = 3; for (const e of [-.7, -.35, 0, .35, .7]) { g.beginPath(); g.moveTo(256, 480); g.quadraticCurveTo(256 + e * 190, 280, 256 + e * 150, 80); g.stroke() } },
  // whole trees, for far off
  birch(g, r) { stalk(g, [[256, 512], [252, 300], [258, 120]], 13, hsl(40, 12, 82)); for (let i = 0; i < 9; i++) { g.fillStyle = hsl(30, 10, 22); g.fillRect(249, 490 - i * 26, r.range(4, 9), 4) } for (let i = 0; i < 1500; i++) { const t = r(), y = 420 - t * 400, w = 150 * Math.sin(PI * (.12 + t * .84)), x = 256 + r.range(-1, 1) * w * r.range(.4, 1), e = (x - 256) / 200; leaf(g, r, x, y + r.range(0, 24) * Math.abs(e), r.range(2, 4.2), r.range(13, 22), r.range(9, 14), vary(r, [G.mid, G.fresh, G.olive, G.lime][Math.floor(r() * 3 + t * .9)], 1.2).map((v, k) => k === 2 ? v + (t - .5) * 12 - e * 8 : v), { veins: 0 }) } },
  spruce(g, r) { stalk(g, [[256, 512], [256, 20]], 14, hsl(24, 26, 26)); for (let k = 0; k < 34; k++) { const t = k / 34, y = 470 - t * 450, w = 168 * (1 - t) ** .85 + 8; for (let i = 0; i < 62; i++) { const e = r.range(-1, 1), x = 256 + e * w; leaf(g, r, x, y + Math.abs(e) * w * .26 + r.range(-4, 5), PI + e * -.7 + r.range(-.3, .3), r.range(15, 26), 6, [138 + r.range(-14, 14), 30, 15 + r.range(0, 13) + (1 - Math.abs(e)) * -4 - e * 3], { veins: 0 }) } } },
  wing(g, r) { for (const e of [-1, 1]) { for (const [a, l, w] of [[.85, 250, 150], [2.1, 190, 150]]) { g.save(); g.translate(256 + e * 8, 270); g.rotate(e * a); const q = g.createLinearGradient(0, 0, 0, -l); q.addColorStop(0, hsl(206, 90, 38)); q.addColorStop(.6, hsl(196, 95, 56)); q.addColorStop(.82, hsl(210, 80, 22)); q.addColorStop(1, hsl(220, 40, 8)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * .7, -l * .3, -w * .6, -l, 0, -l); g.bezierCurveTo(w * .6, -l, w * .7, -l * .3, 0, 0); g.fill(); g.strokeStyle = hsl(215, 60, 12, .6); g.lineWidth = 2.5; for (const k of [-.4, -.14, .14, .4]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * w, -l * .5, k * w, -l * .86); g.stroke() } g.fillStyle = 'rgba(255,255,255,.85)'; for (const k of [-.3, 0, .3]) { g.beginPath(); g.arc(k * w, -l * .91, 4, 0, 7); g.fill() } g.restore() } } void r; g.fillStyle = hsl(215, 30, 12); g.beginPath(); g.ellipse(256, 275, 9, 74, 0, 0, 7); g.fill() },
  heather(g, r) { PAINT.grass(g, r); for (let i = 0; i < 24; i++) { const x = r.range(70, 440), y = r.range(60, 330); stalk(g, [[x, y], [x + (256 - x) * .3, 512]], 3, hsl(95, 36, 34)); flower(g, r, x, y, r.range(20, 34), [[48, 20, 97], [330, 76, 72], [46, 95, 60], [268, 60, 74]][i % 4], 9, [46, 100, 52]) } },
}
function leafHeart(g) { g.beginPath(); g.moveTo(256, 400); g.bezierCurveTo(230, 500, 60, 520, 26, 400); g.bezierCurveTo(0, 270, 150, 120, 256, 10); g.bezierCurveTo(362, 120, 512, 270, 486, 400); g.bezierCurveTo(452, 520, 282, 500, 256, 400); g.closePath() }

// the sheet: a canvas, cells cell pixels wide
let sheet = null
export function paintGreens(cell = 512) {
  if (sheet?.cell === cell) return sheet
  const cv = document.createElement('canvas'); cv.width = COLS * cell; cv.height = ROWS * cell
  const g = cv.getContext('2d', { willReadFrequently: true }), k = cell / 512
  CELLS.forEach((name, i) => { g.save(); g.setTransform(k, 0, 0, k, (i % COLS) * cell, Math.floor(i / COLS) * cell); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.translate(8, 8); g.scale(496 / 512, 496 / 512); PAINT[name](g, rng(i * 97 + 5)); g.restore() })
  return sheet = { canvas: cv, cell }
}
export const dropGreens = () => { sheet = null }
// as a texture: what lies outside the leaves gets their cell's own colour, so no dark rim shows as they shrink
export function greensTexture(cell, anisotropy = 4) {
  const { canvas } = paintGreens(cell), W = canvas.width, H = canvas.height, src = canvas.getContext('2d').getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4)
  for (let c = 0; c < CELLS.length; c++) {
    const x0 = (c % COLS) * cell, y0 = Math.floor(c / COLS) * cell, sum = [0, 0, 0, 0]
    for (let y = 0; y < cell; y += 2) for (let x = 0; x < cell; x += 2) { const p = ((y0 + y) * W + x0 + x) * 4; if (src[p + 3] > 200) { sum[0] += src[p]; sum[1] += src[p + 1]; sum[2] += src[p + 2]; sum[3]++ } }
    const m = sum.map(v => v / (sum[3] || 1))
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) { const p = ((y0 + y) * W + x0 + x) * 4, q = ((H - 1 - y0 - y) * W + x0 + x) * 4, a = src[p + 3] / 255; for (let k = 0; k < 3; k++) out[q + k] = src[p + k] * a + m[k] * (1 - a); out[q + 3] = src[p + 3] }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat)
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy, needsUpdate: true })
  return t
}
// a plant stamped on a canvas: base at (x, y), h high, w wide of it (1: as painted), turned a
export function stamp(g, name, x, y, h, a = 0, flip = 1, w = 1) { const { canvas, cell } = paintGreens(sheet?.cell ?? 512), i = at[name]; g.save(); g.translate(x, y); g.rotate(a); g.scale(flip * w, 1); g.drawImage(canvas, (i % COLS) * cell, Math.floor(i / COLS) * cell, cell, cell, -h / 2, -h, h, h); g.restore() }

// ---------- the cards ----------
const _c = new THREE.Color()
export class Cards {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uvs = []; this.fin = [] }
  // a card of plant `name` from (x, y, z), growing the way (dx, dy, dz), len long and wide wide. seg: how many bends;
  // droop: how far its tip falls (of its length); fold: how deep its midrib lies; roll: turned about its own way; sway: how
  // much it moves in the air; nor: the way it is lit from, else its own; flat: lies about its middle, not from its foot
  add(name, x, y, z, dx, dy, dz, len, wide, { seg = 1, droop = 0, fold = 0, roll = 0, sway = .2, still = 0, nor = null, tint = 0xffffff, shade = 1, mid = false, glow = .5 } = {}) {
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
    let ax = -dz, ay = 0, az = dx; const q = Math.hypot(ax, az); if (q < .01) { ax = 1; az = 0 } else { ax /= q; az /= q }
    let nx = ay * dz - az * dy, ny = az * dx - ax * dz, nz = ax * dy - ay * dx
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), t = [ax * c + nx * s, ay * c + ny * s, az * c + nz * s]; nx = nx * c - ax * s; ny = ny * c - ay * s; nz = nz * c - az * s;[ax, ay, az] = t }
    if (ny < 0 && !roll) { nx = -nx; ny = -ny; nz = -nz }
    const i = at[name], u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS, across = fold ? [0, .5, 1] : [0, 1], c = _c.set(tint).multiplyScalar(shade), rows = []
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, s = (t - (mid ? .5 : 0)) * len, d = droop * len * t * t
      rows.push(across.map(u => { const w = (u - .5) * wide, f = fold * (u === .5 ? 0 : 1) * wide * .5; return [x + dx * s * (1 - droop * t * .25) + ax * w + nx * f, y + dy * s - d + ay * w + ny * f, z + dz * s * (1 - droop * t * .25) + az * w + nz * f, u0 + (u * .98 + .01) / COLS, v1 - (1 - t * .98 - .01) / ROWS, still + sway * t] }))
    }
    const N = nor ?? [nx, ny, nz], put = p => { this.pos.push(p[0], p[1], p[2]); this.uvs.push(p[3], p[4]); this.nor.push(N[0], N[1], N[2]); this.col.push(c.r, c.g, c.b); this.fin.push(0, .5, Math.min(1, p[5]), glow) }
    for (let k = 0; k < seg; k++) for (let j = 0; j + 1 < across.length; j++) { const a = rows[k][j], b = rows[k][j + 1], e = rows[k + 1][j + 1], f = rows[k + 1][j]; for (const p of [a, b, e, a, e, f]) put(p) }
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uvs, 2], ['finish', this.fin, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g }
}
// (no two plants the same green)
const GREENS = [0xffffff, 0xe2eab8, 0xbcd6b0, 0xf6e9b4, 0xa9c8a6, 0xd3e8c0], pick = r => GREENS[Math.floor(r() * GREENS.length)]
const TRUNK = 0x8a7256, ball = r => { const u = r.range(-1, 1), a = r.range(0, 6.283), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q, u, Math.sin(a) * q] }

export function grass(C, x, y, z, s, r, { kind = 'grass', tint = 0xffffff, n = 3, wide = 1.15 } = {}) { const a = r.range(0, 3.14); for (let i = 0; i < n; i++) { const b = a + i * PI / n, e = r.range(-.22, .22); C.add(kind, x + r.range(-.1, .1) * s, y - .02, z + r.range(-.1, .1) * s, Math.cos(b + HALF) * e, 1, Math.sin(b + HALF) * e, s * r.range(.8, 1.15), s * wide, { sway: .28, roll: 0, nor: [Math.cos(b) * .2, .95, Math.sin(b) * .2], tint, shade: r.range(.5, .92) }) } }
export function fern(C, x, y, z, s, r, n = 13) { const tint = pick(r); for (let i = 0; i < n; i++) { const a = i * 2.4 + r.range(-.2, .2), k = i / n, up = .45 + k * .75, l = s * r.range(.8, 1.15) * (1 - k * .2); C.add('fern', x, y, z, Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up), l, l * .52, { seg: 5, droop: .72 - k * .3, fold: .12, sway: .24, tint, shade: r.range(.75, 1) * (.8 + k * .25) }) } }
export function bush(C, x, y, z, s, r, { kind = 'twig', bloom = null, n = 46, flat = .8, tint = pick(r), blooms = .3 } = {}) {
  for (let i = 0; i < n; i++) { const [a, u, b] = ball(r), up = Math.abs(u), d = s * r.range(.18, .62), l = s * r.range(.55, .95), f = bloom && up > .1 && r() < blooms; C.add(f ? bloom : kind, x + a * d, y + up * d * flat, z + b * d, a + r.range(-.4, .4), up * .9 + .25, b + r.range(-.4, .4), l, l * .95, { seg: 2, droop: .18, roll: r.range(-.7, .7), sway: .16, nor: [a * .7, .35 + up * .6, b * .7], tint: f ? 0xffffff : tint, shade: r.range(.62, 1) * (.72 + .3 * up) }) }
}
export function banana(parts, C, x, y, z, s, r, n = 10) {
  const tint = pick(r)
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r.range(-.2, .2), k = i / n, up = .5 + k * .8, h = (.5 + k * .75) * s, bx = x + Math.cos(a) * .07 * s, bz = z + Math.sin(a) * .07 * s, tx = x + Math.cos(a) * .2 * s, tz = z + Math.sin(a) * .2 * s; parts.push(piece(pipe([[bx, y, bz], [bx, y + h * .6, bz], [tx, y + h, tz]], .034 * s, 8, 8), i % 2 ? 0x7fa056 : 0x94a85e, {}, 'leaf')); const l = 1.75 * s * r.range(.85, 1.1); C.add('banana', tx, y + h, tz, Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up), l, l * .5, { seg: 8, droop: .82 - k * .4, fold: .2, sway: .16, tint, roll: r.range(-.3, .3), shade: r.range(.78, 1) }) }
}
export function broad(parts, C, x, y, z, s, r, { kind = 'monstera', n = 12 } = {}) {
  const tint = pick(r)
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r.range(-.3, .3), k = i / n, h = (.42 + k * .9) * s * r.range(.85, 1.1), out = (.62 - k * .4) * s, tx = x + Math.cos(a) * out, tz = z + Math.sin(a) * out, l = s * r.range(.5, .72); parts.push(piece(pipe([[x, y, z], [x + Math.cos(a) * out * .4, y + h * .75, z + Math.sin(a) * out * .4], [tx, y + h, tz]], .011 * s + .003, 10, 6), 0x5f8a42, {}, 'leaf')); C.add(kind, tx - Math.cos(a) * l * .12, y + h + .02, tz - Math.sin(a) * l * .12, Math.cos(a), .12 - r.range(0, .5), Math.sin(a), l, l * .96, { seg: 4, droop: .26, fold: .14, sway: .2, tint, still: .1, roll: r.range(-.3, .3), shade: r.range(.78, 1) }) }
}
export function palm(parts, C, x, y, z, h, r, { n = 15, len = 2.1 } = {}) {
  const tint = pick(r), bend = r.range(.12, .34) * h * .3, turn = r.range(0, 6.28), P = t => [x + Math.cos(turn) * bend * t * t, y + h * t, z + Math.sin(turn) * bend * t * t], [cx, cy, cz] = P(1)
  parts.push(piece(pipe([0, .2, .4, .6, .8, 1].map(P), .07 + h * .008, 24, 14), TRUNK, {}, 'bark', { relief: 1.6 }))
  for (let i = 0; i < h * 8; i++) { const p = P(i / h / 8), w = .078 + h * .008; parts.push(piece(turned([[w - .006, 0], [w + .014, .035], [w - .006, .08]], 14), i % 3 ? 0x94795a : 0x6f583e, { x: p[0], y: p[1], z: p[2], rz: r.range(-.08, .08) }, 'bark')) }
  for (let i = 0; i < 7; i++) { const a = i * 2.4; C.add('palm', cx, cy - .06, cz, Math.cos(a) * .5, -.9, Math.sin(a) * .5, len * .34, len * .2, { tint: 0xc8a878, shade: .7, sway: .05 }) }
  for (let i = 0; i < n; i++) { const k = i / n, a = i * 2.4 + r.range(-.2, .2), up = -.05 + k * 1.2, l = len * r.range(.86, 1.12) * (1 - k * .18); C.add('palm', cx, cy + .03, cz, Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up), l, l * .56, { seg: 7, droop: .74 - k * .42, fold: -.2, sway: .26, tint, shade: r.range(.76, 1) * (.8 + k * .22) }) }
}
export function hang(C, x, y, z, len, r, { bloom = null, wide = .42, tint = 0xffffff } = {}) { const a = r.range(0, 3.14); for (let t = 0; t < len; t += .46) for (const b of [a + t * 1.3, a + t * 1.3 + HALF]) { const f = bloom && r() < .45, l = Math.min(.62, len - t + .1); C.add('liana', x, y - t, z, Math.cos(b) * .02, -1, Math.sin(b) * .02, l, wide, { roll: b, sway: .06, still: .05 + t * .08, nor: [Math.cos(b) * .8, .5, Math.sin(b) * .8], shade: r.range(.55, .95), tint }); if (f) C.add(bloom, x + r.range(-.08, .08), y - t - r.range(.1, .4), z + r.range(-.08, .08), Math.cos(a + r.range(-1, 1)), .35, Math.sin(a + r.range(-1, 1)), .36, .36, { mid: true, roll: r.range(-1, 1), still: .1, nor: [Math.cos(b) * .6, .7, Math.sin(b) * .6] }) } }
export const lily = (C, x, y, z, s, r) => C.add('lily', x, y, z, Math.cos(r.range(0, 6.28)), 0, Math.sin(r.range(0, 6.28)), s, s, { mid: true, sway: 0, nor: [0, 1, 0], shade: r.range(.8, 1), glow: .2 })
export function lotus(C, x, y, z, s, r) { const a = r.range(0, 3.14); for (let i = 0; i < 3; i++) { const b = a + i * PI / 3; C.add('lotus', x, y - .02 * s, z, Math.cos(b + HALF) * .04, 1, Math.sin(b + HALF) * .04, s, s, { sway: 0, nor: [Math.cos(b) * .3, .9, Math.sin(b) * .3], roll: 0 }) } }
// a leafy tree: a trunk that forks, twigs in a crown round the ends of its branches
export function tree(parts, C, x, y, z, h, r, { kind = 'twig', bark = 0x7a5f45, n = 150, crown = .34, bloom = null, tint = pick(r), big = 1 } = {}) {
  const top = [x + r.range(-.05, .05) * h, y + h * .72, z + r.range(-.05, .05) * h]; parts.push(piece(pipe([[x, y - .1, z], [x + r.range(-.04, .04) * h, y + h * .36, z + r.range(-.04, .04) * h], top], h * .021, 14, 10), bark, {}, 'bark', { relief: 1.5 }))
  const R = h * crown, m = [x, y + h * .72, z]
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + r.range(-.3, .3), f = .4 + (i % 3) * .13; parts.push(piece(pipe([[x, y + h * f, z], [x + Math.cos(a) * R * .45, y + h * (f + .12), z + Math.sin(a) * R * .45], [x + Math.cos(a) * R * .75, y + h * (f + .22), z + Math.sin(a) * R * .75]], h * .009, 8, 6), bark, {}, 'bark')) }
  for (let i = 0; i < n; i++) { const [a, u, b] = ball(r), d = r.range(.38, .86), l = R * r.range(.36, .56) * big, f = bloom && r() < .3; C.add(f ? bloom : kind, m[0] + a * R * d, m[1] + u * R * d * .86, m[2] + b * R * d, a + r.range(-.6, .6), u * .6 + r.range(-.2, .5), b + r.range(-.6, .6), l, l, { seg: 1, roll: r.range(-1, 1), sway: .2, still: .12, nor: [a * .75, u * .55 + .5, b * .75], tint: f ? 0xffffff : tint, shade: (.5 + .5 * d) * (.74 + .26 * u) * r.range(.82, 1.05) }) }
}
