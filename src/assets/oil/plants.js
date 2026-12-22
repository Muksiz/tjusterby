// What grows at the refinery: the woods on its hills and the forest that takes the old corner back. Leaves and needles are
// cards cut out of one painted picture; every kind is instanced in squares of the ground, the far ones not drawn (or, the
// trees, as rougher ones).
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, cameraPosition, float, mix, normalize, positionGeometry, sin, smoothstep, texture, uv, varying, vec3, vec4 } from 'three/tsl'
import { rng } from '../../world/geo.js'
import { many } from './geometry.js'
import { turned } from './air.js'

const CELLS = ['spruce', 'pine', 'birch', 'ivy', 'fern', 'grass', 'fireweed', 'bark'], AT = Object.fromEntries(CELLS.map((k, i) => [k, i]))
function paintLeaves(n = 256) {
  const cv = document.createElement('canvas'); cv.width = n * 4; cv.height = n * 2
  const g = cv.getContext('2d'), r = rng(9)
  const cell = (k, fn) => { const i = AT[k]; g.save(); g.beginPath(); g.rect((i % 4) * n + 2, (i >> 2) * n + 2, n - 4, n - 4); g.clip(); g.translate((i % 4) * n, (i >> 2) * n); g.scale(n / 100, n / 100); fn(); g.restore() }
  const tone = (h, s, l) => `hsl(${h + r.range(-8, 8)} ${s}% ${l + r.range(-6, 6)}%)`
  const stroke = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke() }
  const leaf = (x, y, l, w, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .4, 0, l); g.quadraticCurveTo(-w, l * .4, 0, 0); g.fill(); g.restore() }
  // (a branch: its root at the left, its tip at the right)
  cell('spruce', () => { stroke('#4a3626', 2.2, 0, 50, 96, 54); for (let k = 0; k < 13; k++) { const x = 5 + k * 7, l = (1 - x / 118) * 42; for (const s of [-1, 1]) { const ex = x + l * .62, ey = 50 + s * l; stroke('#46402c', 1, x, 50, ex, ey); for (let q = 0; q < 30; q++) { const t = q / 30, px = x + (ex - x) * t, py = 50 + (ey - 50) * t; for (const e of [-1, 1]) stroke(tone(118, 30, 30), 1, px, py, px + 4 + r() * 2, py + e * (4.5 + r() * 2)) } } } for (let q = 0; q < 70; q++) { const x = q / 70 * 98; for (const e of [-1, 1]) stroke(tone(115, 30, 34), 1, x, 50, x + 5, 50 + e * 6) } })
  cell('pine', () => { stroke('#7a4d2e', 2.4, 0, 52, 60, 50); for (const [x, y] of [[34, 34], [38, 66], [62, 50], [70, 30], [72, 70], [86, 50]]) { stroke('#6d472c', 1.4, 24, 51, x, y); for (let q = 0; q < 95; q++) { const a = r() * 6.28, l = 9 + r() * 9; stroke(tone(128, 24, 36), .9, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l) } } })
  cell('birch', () => { for (let k = 0; k < 7; k++) { const x = 8 + k * 14; stroke('#4d3c30', .9, 50, 0, x + r.range(-5, 5), 40, x, 96) } for (let q = 0; q < 210; q++) { const x = r.range(4, 96), y = r.range(4, 96), d = Math.hypot(x - 50, y - 50); if (d < 46) leaf(x, y, r.range(6, 9.5), 3.4, r.range(-1, 1), tone(82, 44, 40)) } })
  cell('ivy', () => { for (let k = 0; k < 5; k++) stroke('#3c3322', 1.1, 10 + k * 20, 0, 30 + r() * 40, 50, 10 + k * 20, 100); for (let q = 0; q < 85; q++) { const x = r.range(8, 92), y = r.range(8, 92), a = r() * 6.28, l = r.range(8, 13), c = tone(108, 38, 28); if (Math.hypot(x - 50, y - 50) > 47) continue; for (const e of [-.9, 0, .9]) leaf(x, y, l * (e ? .8 : 1), l * .42, a + e, c); stroke('hsl(95 30% 48%)', .5, x, y, x - Math.sin(a) * l * .8, y + Math.cos(a) * l * .8) } })
  cell('fern', () => { g.lineJoin = 'round'; stroke('#5b6b2c', 1.6, 50, 100, 50, 2); for (let k = 0; k < 22; k++) { const y = 92 - k * 4.1, l = Math.sin(Math.min(1, k / 7) * 1.57) * (1 - k / 23) * 46; for (const s of [-1, 1]) for (let q = 0; q < 12; q++) { const t = q / 12, x = 50 + s * l * t, yy = y - l * t * .32; leaf(x, yy, (1 - t) * 5 + 1.5, 1.5, s * -1.2 + (q % 2 ? 2.2 : 0), tone(96, 45, 38)) } } })
  cell('grass', () => { for (let q = 0; q < 46; q++) { const x = r.range(18, 82), t = x + r.range(-26, 26), h = r.range(4, 60), w = r.range(1.5, 3); g.fillStyle = tone(q % 5 ? 84 : 48, 38, 40); g.beginPath(); g.moveTo(x - w, 100); g.quadraticCurveTo(x, (100 + h) / 2, t, h); g.quadraticCurveTo(x + w * .6, (100 + h) / 2 + 4, x + w, 100); g.fill() } })
  cell('fireweed', () => { for (const [x, h] of [[30, 10], [52, 2], [72, 16]]) { stroke('#6b4a35', 1.4, 50, 100, x, 60, x, h); for (let q = 0; q < 16; q++) { const y = 92 - q * 2.8, s = q % 2 ? 1 : -1, px = 50 + (x - 50) * Math.min(1, (100 - y) / 50); leaf(px, y, 14, 2, s * -1.3, tone(100, 36, 36)) } for (let q = 0; q < 34; q++) { const y = h + q * 1.15; g.fillStyle = tone(318, 62, 56); g.beginPath(); g.arc(x + r.range(-1, 1) * (2 + q * .17), y, 1.3 + q * .035, 0, 7); g.fill() } } })
  cell('bark', () => { g.fillStyle = '#cfcac0'; g.fillRect(0, 0, 100, 100); for (let q = 0; q < 60; q++) { g.fillStyle = `rgba(40,34,30,${r.range(.3, .9)})`; g.fillRect(r() * 100 - 8, r() * 100, r.range(5, 28), r.range(.6, 2.6)) } })
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true
  return t
}

// shapes: cards ({ cell, corners }) and trunks into one geometry with uvs into the picture; sway: how much each corner gives
class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.s = []; this.i = [] }
  uv(cell, x, y) { const k = AT[cell]; return [(k % 4 + .02 + x * .96) / 4, 1 - ((k >> 2) + .02 + (1 - y) * .96) / 2] }
  quad(cell, pts, nrm, sway) { const o = this.p.length / 3; pts.forEach((p, k) => { this.p.push(...p); this.n.push(...(Array.isArray(nrm[0]) ? nrm[k] : nrm)); this.u.push(...this.uv(cell, k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0)); this.s.push(sway[k]) }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  trunk(r0, r1, y1, cell, seg = 6, tint = 1) { const o = this.p.length / 3; for (let k = 0; k <= seg; k++) { const a = k / seg * 6.283, c = Math.cos(a), s = Math.sin(a); for (const [y, r, v] of [[0, r0, 0], [y1, r1, 1]]) { this.p.push(c * r, y, s * r); this.n.push(c, 0, s); this.u.push(...this.uv(cell, k / seg * .98 + .01, v * .98 + .01)); this.s.push(-tint) } } for (let k = 0; k < seg; k++) this.i.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2, o + k * 2 + 3, o + k * 2 + 2) }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(this.s), 1)); g.setIndex(this.i); return g }
}
function conifer(kind, rough) {
  const s = new Shape(), r = rng(kind === 'pine' ? 5 : 3), pine = kind === 'pine', H = pine ? 15 : 14.5
  // (sway under 0: a trunk, how light its bark)
  s.trunk(.2, .04, H * .97, 'bark', rough ? 4 : 6, pine ? .4 : .22)
  const tiers = pine ? (rough ? 4 : 7) : rough ? 11 : 15
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1), y = pine ? H * (.55 + t * .4) : H * (.07 + t * .87), L = pine ? 2.6 * (1 - t * .5) : 3.1 * (1 - t) ** .85 + .35, n = pine ? 5 : rough ? 5 : 6, drop = pine ? -.15 : .34 + (1 - t) * .16
    for (let q = 0; q < n; q++) { const a = q / n * 6.283 + k * 1.1 + r() * .5, c = Math.cos(a), d = Math.sin(a), w = L * (rough ? .85 : .5), l = L * r.range(.85, 1.1), y1 = y - l * drop, nn = [c * .45, .85, d * .45]; s.quad(pine ? 'pine' : 'spruce', [[-d * -w * .5 + c * .05, y, c * -w * .5 + d * .05], [c * l - d * -w * .5, y1, d * l + c * -w * .5], [c * l - d * w * .5, y1, d * l + c * w * .5], [-d * w * .5 + c * .05, y, c * w * .5 + d * .05]], nn, [0, 1, 1, 0]) }
  }
  return s.done()
}
function birch(rough) {
  const s = new Shape(), r = rng(7), H = 12
  s.trunk(.15, .03, H * .95, 'bark', rough ? 4 : 7, 1)
  for (let k = 0, n = rough ? 16 : 46; k < n; k++) {
    const t = (k + .5) / n, y = H * (.3 + t * .7), R = Math.sin(Math.min(1, t * 1.25 + .12) * 2.6) * 2.3 + .2, a = k * 2.4, d = R * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, w = (rough ? 2.7 : 1.7) * r.range(.75, 1.15), b = r() * 6.283, c = Math.cos(b) * w / 2, e = Math.sin(b) * w / 2, out = [x * .3 + r.range(-.2, .2), .7, z * .3 + r.range(-.2, .2)]
    s.quad('birch', [[x - c, y - w * .62, z - e], [x + c, y - w * .62, z + e], [x + c, y + w * .45, z + e], [x - c, y + w * .45, z - e]], out, [1, 1, .5, .5])
  }
  return s.done()
}
const cross = (cell, w, h, n = 3, lean = 0) => { const s = new Shape(); for (let k = 0; k < n; k++) { const a = k / n * 3.1416 * (lean ? 2 : 1), c = Math.cos(a) * w / 2, d = Math.sin(a) * w / 2, lx = -Math.sin(a) * lean, lz = Math.cos(a) * lean; s.quad(cell, [[-c, 0, -d], [c, 0, d], [c + lx, h, d + lz], [-c + lx, h, -d + lz]], [0, 1, 0], [0, 0, 1, 1]) } return s.done() }
function bush() { const s = new Shape(), r = rng(12); for (let k = 0; k < 13; k++) { const a = k * 2.4, d = .75 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, y = r.range(.3, 1.15), w = 1.05, c = Math.cos(a * 1.7) * w / 2, e = Math.sin(a * 1.7) * w / 2; s.quad('birch', [[x - c, y - .5, z - e], [x + c, y - .5, z + e], [x + c, y + .5, z + e], [x - c, y + .5, z - e]], [x, .8, z], [.3, .3, .6, .6]) } return s.done() }
function wall(hang) { const s = new Shape(); if (hang) s.quad('ivy', [[-.45, -1.5, .04], [.45, -1.5, .04], [.45, .05, .02], [-.45, .05, .02]], [0, .4, .9], [1, 1, 0, 0]); else { s.quad('ivy', [[-.6, -.6, .03], [.6, -.6, .09], [.6, .6, .03], [-.6, .6, .09]], [0, .35, .93], [.15, .15, .15, .15]); s.quad('ivy', [[-.4, -.42, .16], [.42, -.4, .1], [.4, .42, .16], [-.42, .4, .2]], [.2, .5, .8], [.3, .3, .3, .3]) } return s.done() }

export function buildPlants(air, plants, { low = false } = {}) {
  const group = new THREE.Group(), pic = paintLeaves(low ? 128 : 256), { u, shade, veil, noise } = air
  const m = air.material(THREE.DoubleSide), at = attribute('iAt', 'vec4'), how = attribute('iHow', 'vec2'), sw = attribute('sway', 'float'), give = sw.max(0)
  const big = positionGeometry.mul(at.w), blow = sin(u.time.mul(1.3).add(at.x.mul(.21)).add(at.z.mul(.17)).add(big.y.mul(.25))).mul(.6).add(sin(u.time.mul(3.7).add(at.x).add(big.x.mul(1.4))).mul(.25)).mul(give).mul(.055).mul(at.w.min(1.4)), w1 = turned(big, how.x).add(at.xyz).add(vec3(blow, blow.mul(.2), blow.mul(-.7)))
  m.positionNode = w1
  const p = varying(w1), n0 = varying(turned(attribute('normal', 'vec3'), how.x)), s1 = varying(sw), tone = varying(how.y)
  m.colorNode = Fn(() => {
    const t = texture(pic, uv()), l = p.distance(cameraPosition)
    If(t.a.lessThan(mix(float(.5), float(.28), smoothstep(8, 60, l))), () => { Discard() })
    const trunk = smoothstep(-.001, -.01, s1), c = t.rgb.mul(mix(tone.mul(.4).add(.32), s1.negate(), trunk)).mul(mix(texture(noise, p.xz.mul(.05)).x.add(.5), float(1), trunk)).toVar()
    c.assign(mix(c, vec3(.62, .67, .74), u.winter.mul(smoothstep(.35, .8, n0.y.add(texture(noise, p.xz.mul(.7)).x.sub(.5)))).mul(trunk.oneMinus()).mul(.6)))
    return vec4(veil(shade({ p, n: normalize(n0), albedo: c, wrap: .7, thin: .22, gloss: float(.25) }), p), 1)
  })()
  const SHAPES = { spruce: [conifer('spruce'), conifer('spruce', true)], pine: [conifer('pine'), conifer('pine', true)], birch: [birch(), birch(true)], bush: [bush()], fern: [cross('fern', .8, .95, 5, .55)], grass: [cross('grass', 1.25, .6, 3, .2)], fireweed: [cross('fireweed', .75, 1.5, 2)], ivy: [wall()], hang: [wall(true)] }
  // how far each is seen, and where a tree gets rough
  const FAR = { spruce: 900, pine: 900, birch: 900, bush: 190, fern: 85, grass: 62, fireweed: 120, ivy: 230, hang: 170 }, NEAR = low ? 26 : 60, SQ = 48, k0 = low ? .6 : 1
  const cells = new Map(), r = rng(55)
  for (const q of plants) { const k = `${q.kind}|${Math.floor(q.x / SQ)}|${Math.floor(q.z / SQ)}`; let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(q) }
  const list = []
  for (const [key, c] of cells) {
    const kind = key.split('|')[0], A = new Float32Array(c.length * 4), B = new Float32Array(c.length * 2), box = new THREE.Box3(), v = new THREE.Vector3()
    c.forEach((q, i) => { A.set([q.x, q.y, q.z, q.s], i * 4); B.set([q.a ?? r() * 6.283, r()], i * 2); box.expandByPoint(v.set(q.x, q.y, q.z)) })
    const ball = box.getBoundingSphere(new THREE.Sphere()), tree = SHAPES[kind].length > 1; ball.radius += tree ? 18 : 3; if (tree) ball.center.y += 6
    const attrs = { iAt: new THREE.InstancedBufferAttribute(A, 4), iHow: new THREE.InstancedBufferAttribute(B, 2) }
    const mesh = SHAPES[kind].map(shape => { const g = many(shape, c.length, {}, ball); g.setAttribute('iAt', attrs.iAt); g.setAttribute('iHow', attrs.iHow); const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; group.add(q); return q })
    list.push({ mesh, ball, far: FAR[kind] * (tree ? 1 : k0), winter: kind === 'fireweed' || kind === 'fern' || kind === 'grass' })
  }
  return {
    group,
    update(eye, winter) { for (const c of list) { const d = c.ball.center.distanceTo(eye) - c.ball.radius, on = d < c.far && !(c.winter && winter > .5); if (c.mesh.length > 1) { c.mesh[0].visible = on && d < NEAR; c.mesh[1].visible = on && d >= NEAR } else c.mesh[0].visible = on } },
    dispose() { pic.dispose() },
  }
}
