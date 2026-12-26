// What grows at the refinery: the woods on its hills and the forest that takes the old corner back. Leaves and needles are
// cards cut out of one painted picture; every kind is instanced in squares of the ground, the far ones not drawn (or, the
// trees, as rougher ones).
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, cameraPosition, float, mix, normalize, positionGeometry, sin, smoothstep, step, texture, uv, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { many } from './geometry.js'
import { turned } from './air.js'

const CELLS = ['spruce', 'pine', 'birch', 'ivy', 'fern', 'grass', 'fireweed', 'bark', 'linden', 'moss', 'berry', 'rock', 'reed', 'wood', 'flake'], AT = Object.fromEntries(CELLS.map((k, i) => [k, i]))
function paintLeaves(n = 256, autumn = false) {
  const cv = document.createElement('canvas'); cv.width = n * 4; cv.height = n * 4
  const g = cv.getContext('2d'), r = rng(9)
  const cell = (k, fn) => { const i = AT[k]; g.save(); g.beginPath(); g.rect((i % 4) * n + 2, (i >> 2) * n + 2, n - 4, n - 4); g.clip(); g.translate((i % 4) * n, (i >> 2) * n); g.scale(n / 100, n / 100); fn(); g.restore() }
  const tone = (h, s, l) => `hsl(${h + r.range(-8, 8)} ${s}% ${l + r.range(-6, 6)}%)`
  const stroke = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke() }
  const leaf = (x, y, l, w, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .4, 0, l); g.quadraticCurveTo(-w, l * .4, 0, 0); g.fill(); g.restore() }
  // (a branch: its root at the left, its tip at the right)
  cell('spruce', () => { stroke('#4a3626', 2.2, 0, 50, 96, 54); for (let k = 0; k < 13; k++) { const x = 5 + k * 7, l = (1 - x / 118) * 42; for (const s of [-1, 1]) { const ex = x + l * .62, ey = 50 + s * l; stroke('#46402c', 1, x, 50, ex, ey); for (let q = 0; q < 30; q++) { const t = q / 30, px = x + (ex - x) * t, py = 50 + (ey - 50) * t; for (const e of [-1, 1]) stroke(tone(118, 30, 30), 1, px, py, px + 4 + r() * 2, py + e * (4.5 + r() * 2)) } } } for (let q = 0; q < 70; q++) { const x = q / 70 * 98; for (const e of [-1, 1]) stroke(tone(115, 30, 34), 1, x, 50, x + 5, 50 + e * 6) } })
  cell('pine', () => { stroke('#7a4d2e', 2.4, 0, 52, 60, 50); for (const [x, y] of [[34, 34], [38, 66], [62, 50], [70, 30], [72, 70], [86, 50]]) { stroke('#6d472c', 1.4, 24, 51, x, y); for (let q = 0; q < 95; q++) { const a = r() * 6.28, l = 9 + r() * 9; stroke(tone(128, 24, 36), .9, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l) } } })
  cell('birch', () => { for (let k = 0; k < 7; k++) { const x = 8 + k * 14; stroke('#4d3c30', .9, 50, 0, x + r.range(-5, 5), 40, x, 96) } for (let q = 0; q < 210; q++) { const x = r.range(4, 96), y = r.range(4, 96), d = Math.hypot(x - 50, y - 50); if (d < 46) leaf(x, y, r.range(6, 9.5), 3.4, r.range(-1, 1), autumn ? tone(q % 7 ? 46 : q % 2 ? 30 : 66, 68, 50) : tone(82, 44, 40)) } })
  cell('ivy', () => { for (let k = 0; k < 5; k++) stroke('#3c3322', 1.1, 10 + k * 20, 0, 30 + r() * 40, 50, 10 + k * 20, 100); for (let q = 0; q < 85; q++) { const x = r.range(8, 92), y = r.range(8, 92), a = r() * 6.28, l = r.range(8, 13), c = tone(108, 38, 28); if (Math.hypot(x - 50, y - 50) > 47) continue; for (const e of [-.9, 0, .9]) leaf(x, y, l * (e ? .8 : 1), l * .42, a + e, c); stroke('hsl(95 30% 48%)', .5, x, y, x - Math.sin(a) * l * .8, y + Math.cos(a) * l * .8) } })
  cell('fern', () => { g.lineJoin = 'round'; stroke('#5b6b2c', 1.6, 50, 100, 50, 2); for (let k = 0; k < 22; k++) { const y = 92 - k * 4.1, l = Math.sin(Math.min(1, k / 7) * 1.57) * (1 - k / 23) * 46; for (const s of [-1, 1]) for (let q = 0; q < 12; q++) { const t = q / 12, x = 50 + s * l * t, yy = y - l * t * .32; leaf(x, yy, (1 - t) * 5 + 1.5, 1.5, s * -1.2 + (q % 2 ? 2.2 : 0), autumn ? tone(36, 58, 40) : tone(96, 45, 38)) } } })
  cell('grass', () => { for (let q = 0; q < 46; q++) { const x = r.range(18, 82), t = x + r.range(-26, 26), h = r.range(4, 60), w = r.range(1.5, 3); g.fillStyle = tone(q % 5 ? 84 : 48, 38, 40); g.beginPath(); g.moveTo(x - w, 100); g.quadraticCurveTo(x, (100 + h) / 2, t, h); g.quadraticCurveTo(x + w * .6, (100 + h) / 2 + 4, x + w, 100); g.fill() } })
  cell('fireweed', () => { for (const [x, h] of [[30, 10], [52, 2], [72, 16]]) { stroke('#6b4a35', 1.4, 50, 100, x, 60, x, h); for (let q = 0; q < 16; q++) { const y = 92 - q * 2.8, s = q % 2 ? 1 : -1, px = 50 + (x - 50) * Math.min(1, (100 - y) / 50); leaf(px, y, 14, 2, s * -1.3, tone(100, 36, 36)) } for (let q = 0; q < 34; q++) { const y = h + q * 1.15; g.fillStyle = tone(318, 62, 56); g.beginPath(); g.arc(x + r.range(-1, 1) * (2 + q * .17), y, 1.3 + q * .035, 0, 7); g.fill() } } })
  cell('bark', () => { g.fillStyle = '#cfcac0'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 60; q++) { g.fillStyle = `rgba(40,34,30,${r.range(.3, .9)})`; g.fillRect(r() * 100 - 8, r() * 100, r.range(5, 28), r.range(.6, 2.6)) } })
  cell('linden', () => { for (let k = 0; k < 6; k++) stroke('#4a3a28', 1, 50, 96, 50, 60, 10 + k * 16, 14); for (let q = 0; q < 170; q++) { const x = r.range(5, 95), y = r.range(5, 95); if (Math.hypot(x - 50, y - 50) < 46) { const a = r() * 6.28, l = r.range(8, 12), c = tone(96, 46, 34); leaf(x, y, l, l * .62, a, c); stroke('hsl(92 36% 52%)', .4, x, y, x - Math.sin(a) * l * .8, y + Math.cos(a) * l * .8) } } })
  cell('moss', () => { g.fillStyle = '#3f5a1e'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 1500; q++) { g.fillStyle = tone(82, 48, 16 + r() * 28); g.fillRect(r() * 100, r() * 100, r.range(.8, 2.4), r.range(.8, 2.4)) } })
  cell('berry', () => { for (let k = 0; k < 15; k++) { const x = r.range(26, 74), t = x + r.range(-24, 24), h = r.range(6, 40); stroke('#4c5a2a', .9, x, 100, x, 60, t, h); for (let q = 0; q < 11; q++) { const f = q / 11, px = x + (t - x) * f * f, y = 100 + (h - 100) * f; leaf(px, y, r.range(6, 9), 2.6, r() * 6.28, tone(q % (autumn ? 3 : 6) ? (autumn ? 88 : 104) : autumn ? 8 : 20, 42, 34)); if (r() < .16) { g.fillStyle = '#39487e'; g.beginPath(); g.arc(px + 3, y + 3, 2, 0, 7); g.fill() } } } })
  cell('rock', () => { g.fillStyle = '#77756e'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 900; q++) { g.fillStyle = `hsl(40 6% ${r.range(26, 58)}%)`; g.fillRect(r() * 100, r() * 100, r.range(.6, 3), r.range(.6, 2)) } for (let q = 0; q < 1500; q++) { const y = 100 * r() ** 2; g.fillStyle = tone(84, 45, 18 + r() * 24); g.fillRect(r() * 100, y * .62, r.range(1, 3.4), r.range(1, 2.6)) } })
  cell('reed', () => { for (let q = 0; q < 26; q++) { const x = r.range(12, 88), t = x + r.range(-14, 14), h = r.range(4, 44); stroke(tone(q % 4 ? 78 : 46, 34, 40), 1.6, x, 100, x, 50, t, h); if (q % 5 === 0) stroke('#4a2f1c', 4, t, h, t, h + 12) } })
  // (a Scots pine's bark high up: thin, orange, flaking)
  cell('flake', () => { g.fillStyle = '#b8703f'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 420; q++) { g.fillStyle = `hsl(${r.range(16, 28)} ${r.range(38, 58)}% ${r.range(34, 56)}%)`; g.beginPath(); g.ellipse(r() * 100, r() * 100, r.range(1.5, 6), r.range(1, 3.4), r.range(-.5, .5), 0, 7); g.fill() } })
  cell('wood', () => { g.fillStyle = '#5d4a37'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 220; q++) { g.fillStyle = `hsl(28 22% ${r.range(12, 40)}%)`; g.fillRect(r() * 100, r() * 100, r.range(.5, 1.6), r.range(6, 34)) } for (let q = 0; q < 500; q++) { g.fillStyle = tone(82, 44, 18 + r() * 20); g.fillRect(r() * 100, r() * 100, r.range(1, 3), r.range(1, 3)) } })
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true
  return t
}

// shapes: cards ({ cell, corners }) and trunks into one geometry with uvs into the picture; sway: how much each corner gives
class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.s = []; this.i = [] }
  uv(cell, x, y) { const k = AT[cell]; return [(k % 4 + .02 + x * .96) / 4, 1 - ((k >> 2) + .02 + (1 - y) * .96) / 4] }
  quad(cell, pts, nrm, sway) { const o = this.p.length / 3; pts.forEach((p, k) => { this.p.push(...p); this.n.push(...(Array.isArray(nrm[0]) ? nrm[k] : nrm)); this.u.push(...this.uv(cell, k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0)); this.s.push(sway[k]) }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3) }
trunk(r0, r1, y1, cell, seg = 6, tint = 1, parts = 1) { for (let q = 0; q < parts; q++) this.tube([0, y1 * q / parts, 0], [0, y1 * (q + 1) / parts, 0], r0 + (r1 - r0) * q / parts, r0 + (r1 - r0) * (q + 1) / parts, cell, seg, -tint) }
  // a round bar from a to b; sway: 0 or, for a tree's trunk, how light its bark is (under 0)
  tube(a, b, r0, r1, cell, seg = 6, sway = 0) {
    const o = this.p.length / 3, d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), [x, y, z] = d.map(v => v / l), u = Math.abs(y) > .9 ? [1, 0, 0] : [z / Math.hypot(x, z), 0, -x / Math.hypot(x, z)], w = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]]
    for (let k = 0; k <= seg; k++) { const t = k / seg * 6.283, n = u.map((v, q) => v * Math.cos(t) - w[q] * Math.sin(t)); for (const [e, r, v] of [[a, r0, 0], [b, r1, 1]]) { this.p.push(...e.map((c, q) => c + n[q] * r)); this.n.push(...n); this.u.push(...this.uv(cell, k / seg * .98 + .01, v * .98 + .01)); this.s.push(sway) } }
    for (let k = 0; k < seg; k++) this.i.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2, o + k * 2 + 3, o + k * 2 + 2)
  }
  // a lump: r wide, h high, bumpy, sitting a little in the ground
  lump(r, h, cell, rnd, bump = .2, seg = 9, rows = 4) {
    const o = this.p.length / 3, rough = Array.from({ length: (rows + 1) * seg }, () => 1 + (rnd() - .5) * 2 * bump)
    for (let j = 0; j <= rows; j++) for (let k = 0; k <= seg; k++) { const e = j / rows * 1.571, a = k / seg * 6.283, m = j === rows ? 1 : rough[j * seg + k % seg], c = Math.cos(e) * r * m, y = Math.sin(e) * h * m - .08; this.p.push(Math.cos(a) * c, y, Math.sin(a) * c); const nl = Math.hypot(Math.cos(e), Math.sin(e) * r / h + .001); this.n.push(Math.cos(a) * Math.cos(e) / nl, Math.sin(e) * r / h / nl, Math.sin(a) * Math.cos(e) / nl); this.u.push(...this.uv(cell, (k % 6) / 6 * .9 + .05, j / rows * .9 + .05)); this.s.push(0) }
    for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const p = o + j * (seg + 1) + k, q = p + seg + 1; this.i.push(p, q, q + 1, p, q + 1, p + 1) }
  }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(this.s), 1)); g.setIndex(this.i); return g }
}
function conifer(kind, rough) {
  const s = new Shape(), r = rng(kind === 'pine' ? 5 : 3), pine = kind === 'pine', H = pine ? 15 : 14.5
  // (sway under 0: a trunk, how light its bark)
  s.trunk(.2, .04, H * .97, 'wood', rough ? 4 : 6, pine ? .85 : .62, rough ? 1 : 5)
  const tiers = pine ? (rough ? 4 : 7) : rough ? 11 : 15
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1), y = pine ? H * (.55 + t * .4) : H * (.2 + t * .74), L = pine ? 2.6 * (1 - t * .5) : 3.1 * (1 - t) ** .85 + .35, n = pine ? 5 : rough ? 5 : 6, drop = pine ? -.15 : .34 + (1 - t) * .16
    for (let q = 0; q < n; q++) { const a = q / n * 6.283 + k * 1.1 + r() * .5, c = Math.cos(a), d = Math.sin(a), w = L * (rough ? .85 : .5), l = L * r.range(.85, 1.1), y1 = y - l * drop, nn = [c * .45, .85, d * .45]; s.quad(pine ? 'pine' : 'spruce', [[-d * -w * .5 + c * .05, y, c * -w * .5 + d * .05], [c * l - d * -w * .5, y1, d * l + c * -w * .5], [c * l - d * w * .5, y1, d * l + c * w * .5], [-d * w * .5 + c * .05, y, c * w * .5 + d * .05]], nn, [0, 1, 1, 0]) }
  }
  return s.done()
}
// a Scots pine as it grows by the sea: a bare, crooked stem, grey below and orange above, dead twigs on it, and a few heavy
// boughs that carry the needles in clouds
function scots(rough) {
  const s = new Shape(), r = rng(23), H = 13, T = t => [Math.sin(t * 2.3) * .55, H * t, Math.sin(t * 1.6 + .8) * .4 - .29], cuts = rough ? [0, .4, .95] : [0, .14, .28, .42, .56, .7, .84, .97]
  for (let i = 1; i < cuts.length; i++) s.tube(T(cuts[i - 1]), T(cuts[i]), .21 * (1 - cuts[i - 1] * .8), .21 * (1 - cuts[i] * .8), cuts[i] > .41 ? 'flake' : 'wood', rough ? 4 : 8, cuts[i] > .41 ? -.8 : -.75)
  if (!rough) for (let k = 0; k < 7; k++) { const p = T(.26 + k * .045), a = k * 2.4; s.tube(p, [p[0] + Math.cos(a) * .9, p[1] - .12, p[2] + Math.sin(a) * .9], .022, .008, 'wood', 3, -.6) }
  const boughs = rough ? 9 : 13
  for (let k = 0; k < boughs; k++) {
    const t = .5 + (k / (boughs - 1)) ** .85 * .48, a = k * 2.4 + r() * .7, p = T(t), l = (k === boughs - 1 ? .2 : 2.7 * Math.sqrt(1.1 - t) + .35) * r.range(.75, 1.2), e = [p[0] + Math.cos(a) * l, p[1] + l * r.range(.12, .45), p[2] + Math.sin(a) * l]
    if (!rough) s.tube(p, e, .055 * (1.3 - t * .7), .02, 'flake', 4, -.75)
    const cards = rough ? 3 : 9, w0 = (rough ? 2.7 : 1.45) * (1.15 - t * .25)
    for (let q = 0; q < cards; q++) {
      const u = rough ? .8 : r.range(.55, 1.12), o = rough ? .35 : .75, x = p[0] + (e[0] - p[0]) * u + r.range(-o, o), y = p[1] + (e[1] - p[1]) * u + r.range(-.2, .4), z = p[2] + (e[2] - p[2]) * u + r.range(-o, o), w = w0 * r.range(.8, 1.2), b = r() * 6.283, c = Math.cos(b) * w / 2, d = Math.sin(b) * w / 2
      // (some lie, some stand, so a cloud is thick from the side and from below)
      const lie = q % 3 ? r.range(.3, .55) : .95, up = w * .5 * Math.sqrt(1 - lie * lie), ox = -Math.sin(b) * w / 2 * lie, oz = Math.cos(b) * w / 2 * lie
      s.quad('pine', [[x - c - ox, y - up, z - d - oz], [x + c - ox, y - up, z + d - oz], [x + c + ox, y + up, z + d + oz], [x - c + ox, y + up, z - d + oz]], [Math.cos(a) * .4, .85, Math.sin(a) * .4], [.5, .7, .8, .6])
    }
  }
  return s.done()
}
function birch(rough) {
  const s = new Shape(), r = rng(7), H = 12
  s.trunk(.15, .03, H * .95, 'bark', rough ? 4 : 7, 1, rough ? 1 : 6)
  for (let k = 0, n = rough ? 16 : 46; k < n; k++) {
    const t = (k + .5) / n, y = H * (.3 + t * .7), R = Math.sin(Math.min(1, t * 1.25 + .12) * 2.6) * 2.3 + .2, a = k * 2.4, d = R * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, w = (rough ? 2.7 : 1.7) * r.range(.75, 1.15), b = r() * 6.283, c = Math.cos(b) * w / 2, e = Math.sin(b) * w / 2, out = [x * .3 + r.range(-.2, .2), .7, z * .3 + r.range(-.2, .2)]
    s.quad('birch', [[x - c, y - w * .62, z - e], [x + c, y - w * .62, z + e], [x + c, y + w * .45, z + e], [x - c, y + w * .45, z - e]], out, [1, 1, .5, .5])
  }
  return s.done()
}
// a town's linden: a clean stem and a round, thick crown
function linden(rough) {
  const s = new Shape(), r = rng(17), H = 9.4
  s.trunk(.19, .1, 4.2, 'wood', rough ? 4 : 8, .5, rough ? 1 : 3)
  if (!rough) for (let k = 0; k < 5; k++) { const a = k * 1.26; s.tube([0, 2.5 + k * .2, 0], [Math.cos(a) * 1.5, 5 + k * .3, Math.sin(a) * 1.5], .08, .03, 'wood', 4, -.4) }
  for (let k = 0, n = rough ? 20 : 74; k < n; k++) {
    const t = (k + .5) / n, e = Math.acos(1 - 2 * t), a = k * 2.4, q = .55 + .45 * r(), R = 2.75 * q, x = Math.sin(e) * Math.cos(a) * R, z = Math.sin(e) * Math.sin(a) * R, y = H * .63 + Math.cos(e) * 3.1 * q, w = (rough ? 2.9 : 1.75) * r.range(.8, 1.15), b = r() * 6.283, c = Math.cos(b) * w / 2, d = Math.sin(b) * w / 2, lean = r.range(-.35, .35) * w
    s.quad('linden', [[x - c, y - w / 2, z - d], [x + c, y - w / 2, z + d], [x + c + d * lean, y + w / 2, z + d - c * lean], [x - c + d * lean, y + w / 2, z - d - c * lean]], [x * .33, .45 + Math.cos(e) * .5, z * .33], [.5, .5, .7, .7])
  }
  return s.done()
}
const lumps = (list, seed) => { const s = new Shape(), r = rng(seed); for (const a of list) s.lump(a[0], a[1], a[2], r, a[3], a[4], a[5]); return s.done() }
// a trunk the wind has felled, its root plate up in the air, moss along its back; and what is left standing of another
function log() { const s = new Shape(); s.tube([0, .22, 0], [3.2, .26, 0], .27, .22, 'wood', 8); s.tube([3.2, .26, 0], [7.4, .2, .1], .22, .08, 'wood', 7); s.tube([-.06, .3, 0], [.16, .3, 0], 1.05, .7, 'moss', 9); for (let k = 0; k < 8; k++) { const a = k * .8 + .2; s.tube([0, .3, 0], [-.35 - k % 3 * .2, .3 + Math.sin(a) * 1.5, Math.cos(a) * 1.5], .09, .02, 'wood', 4) } for (const [x, l, a] of [[4.4, .9, 1], [5.2, .7, 2.2], [3.6, .8, .4], [6, .5, 1.7]]) s.tube([x, .25, 0], [x + .4, .25 + Math.sin(a) * l, Math.cos(a) * l], .035, .01, 'wood', 3); return s.done() }
function stump() { const s = new Shape(); s.tube([0, -.1, 0], [0, .5, 0], .4, .27, 'wood', 9); s.tube([0, .49, 0], [0, .52, 0], .27, .01, 'moss', 9); for (let k = 0; k < 5; k++) { const a = k * 1.25; s.tube([Math.cos(a) * .2, .2, Math.sin(a) * .2], [Math.cos(a) * .8, -.05, Math.sin(a) * .8], .1, .04, 'wood', 4) } return s.done() }
function snag() { const s = new Shape(); s.trunk(.2, .07, 8.5, 'wood', 7, .55, 3); for (let k = 0; k < 13; k++) { const a = k * 2.4, y = 2.2 + k * .47, l = 1.1 - k * .05; s.tube([0, y, 0], [Math.cos(a) * l, y - .25, Math.sin(a) * l], .035, .012, 'wood', 3, -.5) } return s.done() }
const cross = (cell, w, h, n = 3, lean = 0) => { const s = new Shape(); for (let k = 0; k < n; k++) { const a = k / n * 3.1416 * (lean ? 2 : 1), c = Math.cos(a) * w / 2, d = Math.sin(a) * w / 2, lx = -Math.sin(a) * lean, lz = Math.cos(a) * lean; s.quad(cell, [[-c, 0, -d], [c, 0, d], [c + lx, h, d + lz], [-c + lx, h, -d + lz]], [0, 1, 0], [0, 0, 1, 1]) } return s.done() }
function bush() { const s = new Shape(), r = rng(12); for (let k = 0; k < 13; k++) { const a = k * 2.4, d = .75 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, y = r.range(.3, 1.15), w = 1.05, c = Math.cos(a * 1.7) * w / 2, e = Math.sin(a * 1.7) * w / 2; s.quad('birch', [[x - c, y - .5, z - e], [x + c, y - .5, z + e], [x + c, y + .5, z + e], [x - c, y + .5, z - e]], [x, .8, z], [.3, .3, .6, .6]) } return s.done() }
function wall(hang) { const s = new Shape(); if (hang) s.quad('ivy', [[-.45, -1.5, .04], [.45, -1.5, .04], [.45, .05, .02], [-.45, .05, .02]], [0, .4, .9], [1, 1, 0, 0]); else { s.quad('ivy', [[-.6, -.6, .03], [.6, -.6, .09], [.6, .6, .03], [-.6, .6, .09]], [0, .35, .93], [.15, .15, .15, .15]); s.quad('ivy', [[-.4, -.42, .16], [.42, -.4, .1], [.4, .42, .16], [-.42, .4, .2]], [.2, .5, .8], [.3, .3, .3, .3]) } return s.done() }

// plants: [{ kind, x, y, z, s, a, sun }] (sun: how much of it reaches there, for an air that asks); autumn: the birches
// yellow, the bracken brown; shadows: the near trees cast them; square: how
// wide a square of the ground is that is one mesh a kind. air.turn: autumn as a uniform instead; air.laden: how much snow lies on them (1)
export function buildPlants(air, plants, { low = false, autumn = false, shadows = false, square = 48 } = {}) {
  const group = new THREE.Group(), pic = paintLeaves(low ? 128 : 256, autumn), { u, leafLight, hazeV, noise } = air
  const m = air.material(THREE.DoubleSide), at = attribute('iAt', 'vec4'), how = attribute('iHow', 'vec3'), sw = attribute('sway', 'float'), give = sw.max(0)
  const big = positionGeometry.mul(at.w), blow = sin(u.time.mul(1.3).add(at.x.mul(.21)).add(at.z.mul(.17)).add(big.y.mul(.25))).mul(.6).add(sin(u.time.mul(3.7).add(at.x).add(big.x.mul(1.4))).mul(.25)).mul(give).mul(.055).mul(at.w.min(1.4)), w1 = turned(big, how.x).add(at.xyz).add(vec3(blow, blow.mul(.2), blow.mul(-.7)))
  m.positionNode = w1
  // (lit at the corners, not in every pixel: in the deep forest a pixel is a dozen leaves behind one another)
  const n1 = turned(attribute('normal', 'vec3'), how.x), grit = texture(noise, w1.xz.mul(.05)).level(0).x.add(.5), trunk1 = smoothstep(-.001, -.01, sw)
  const E = varying(leafLight({ p: w1, n: normalize(n1), sun: how.z.mul(mix(float(.45), 1, smoothstep(1, 9, big.y))) })), air1 = varying(hazeV(w1)), trunk = varying(trunk1), l = varying(w1.distance(cameraPosition)), tone = varying(mix(how.y.mul(.4).add(.32).mul(grit), sw.negate(), trunk1))
  const snow = varying(u.winter.mul(smoothstep(.35, .8, n1.y.add(texture(noise, w1.xz.mul(.7)).level(0).x.sub(.5)))).mul(trunk1.oneMinus()).mul(.6 * (air.laden ?? 1)))
  m.colorNode = Fn(() => {
    const t = texture(pic, uv())
    // (leaves right before the eyes thin out, so one isn't blinded by the branch one walks through)
    If(t.a.lessThan(mix(float(.5), float(.28), smoothstep(8, 60, l)).add(smoothstep(2.1, .7, l).mul(trunk.oneMinus()).mul(.6))), () => { Discard() })
    let c = t.rgb
    // (an air that says how far autumn has got: the birches' and the lindens' leaves turn, and fall by winter)
    if (air.turn) {
      const q = uv(), box = (a, b) => step(a, q.x).mul(step(q.x, a + .25)).mul(step(b, q.y)).mul(step(q.y, b + .25)), broad = box(.5, .75).add(box(0, .25)).mul(trunk.oneMinus()), y = c.g.mul(1.5)
      If(broad.mul(u.winter).greaterThan(.5).and(texture(noise, q.mul(9)).x.greaterThan(.34)), () => { Discard() })
      c = mix(c, mix(vec3(y.mul(1.5), y.mul(.95), y.mul(.12)), vec3(y.mul(1.35), y.mul(.5), y.mul(.1)), varying(how.y).mul(.8)), broad.mul(air.turn).mul(.9))
    }
    return vec4(mix(air1.rgb, mix(c.mul(tone), vec3(.62, .67, .74), snow).mul(E), air1.w), 1)
  })()
  const SHAPES = { spruce: [conifer('spruce'), conifer('spruce', true)], pine: [conifer('pine'), conifer('pine', true)], birch: [birch(), birch(true)], scots: [scots(), scots(true)], bush: [bush()], fern: [cross('fern', .8, .95, 5, .55)], grass: [cross('grass', 1.25, .6, 3, .2)], fireweed: [cross('fireweed', .75, 1.5, 2)], ivy: [wall()], hang: [wall(true)],
    linden: [linden(), linden(true)], berry: [cross('berry', .85, .42, 4, .22)], reed: [cross('reed', 1.1, 1.7, 3, .12)], moss: [lumps([[.75, .16, 'moss', .22, 10, 3]], 4)], rock: [lumps([[1, .85, 'rock', .16, 10, 5]], 8)], log: [log()], stump: [stump()], snag: [snag()] }
  // how far each is seen, and where a tree gets rough
  const FAR = { spruce: 900, pine: 900, birch: 900, scots: 900, bush: 190, fern: 85, grass: 62, fireweed: 120, ivy: 230, hang: 170, linden: 900, berry: 60, reed: 130, moss: 75, rock: 260, log: 200, stump: 90, snag: 500 }, NEAR = low ? 26 : 60, k0 = low ? .6 : 1
  const cells = new Map(), r = rng(55)
  for (const q of plants) { const k = `${q.kind}|${Math.floor(q.x / square)}|${Math.floor(q.z / square)}`; let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(q) }
  const list = []
  for (const [key, c] of cells) {
    const kind = key.split('|')[0], A = new Float32Array(c.length * 4), B = new Float32Array(c.length * 3), box = new THREE.Box3(), v = new THREE.Vector3()
    c.forEach((q, i) => { A.set([q.x, q.y, q.z, q.s], i * 4); B.set([q.a ?? r() * 6.283, r(), q.sun ?? 1], i * 3); box.expandByPoint(v.set(q.x, q.y, q.z)) })
    const ball = box.getBoundingSphere(new THREE.Sphere()), tree = SHAPES[kind].length > 1; ball.radius += tree ? 18 : 3; if (tree) ball.center.y += 6
    const attrs = { iAt: new THREE.InstancedBufferAttribute(A, 4), iHow: new THREE.InstancedBufferAttribute(B, 3) }
    const mesh = SHAPES[kind].map(shape => { const g = many(shape, c.length, {}, ball); g.setAttribute('iAt', attrs.iAt); g.setAttribute('iHow', attrs.iHow); const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.castShadow = shadows && tree; group.add(q); return q })
    list.push({ mesh, ball, far: FAR[kind] * (tree ? 1 : k0), winter: kind === 'fireweed' || kind === 'fern' || kind === 'grass' || kind === 'berry' })
  }
  return {
    group,
    // the trees, for a picture of the shadows (day.js drawShadows): the rough ones, their leaves cut out
    casters() {
      const cut = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); cut.positionNode = w1
      cut.colorNode = Fn(() => { If(texture(pic, uv()).a.lessThan(.4), () => { Discard() }); return vec4(1) })()
      return list.filter(c => c.mesh.length > 1).map(c => ({ geometry: c.mesh[1].geometry, matrix: group.matrixWorld, material: cut }))
    },
    update(eye, winter, fullDetail = false) { for (const c of list) { const d = fullDetail ? 0 : c.ball.center.distanceTo(eye) - c.ball.radius, on = d < c.far && !(c.winter && winter > .5); if (c.mesh.length > 1) { c.mesh[0].visible = on && d < NEAR; c.mesh[1].visible = on && d >= NEAR } else c.mesh[0].visible = on } },
    dispose() { pic.dispose() },
  }
}
