// Regnskogssjön (issue #427): a lake in a rain forest that happens to have a roof. A cliff with its falls, banks of green
// along walls painted as misty jungle, an islet, lilies, petals that fall and drift on the water, butterflies.
// Everything that moves here is moved by its shader: no work a frame for the processor.
import * as THREE from 'three/webgpu'
import { attribute, cos, float, fract, mix, positionGeometry, sin, smoothstep, texture, uv, varying, vec3, vec4 } from 'three/tsl'
import { ITEMS, POOLS, PORTALS, ROOMS } from '../../world/bath/bathplan.js'
import { inside, nearestOn } from '../../world/bath/bathshapes.js'
import { rng } from '../../world/geo.js'
import { cloth, pipe } from '../home/pieces.js'
import { probeCoords } from './kit.js'
import { Cards, banana, broad, bush, fern, grass, hang, lily, lotus, palm, stamp, tree, paintGreens } from './greens.js'

const HALF = Math.PI / 2, SOIL = 0x46351f, ROCKS = [0x7d7a6c, 0x6d6c62, 0x8a8472, 0x5f6157]
const LAKE = POOLS.find(p => p.id === 'sjo'), HOLE = LAKE.holes[0], BOX = ROOMS.djungel.box

// a stone: a ball pushed in and out by a few waves, its strata level
export function rock(m, x, y, z, s, r, { flat = .8, wide = 1.2, color = null, fine = 26 } = {}) {
  const g = new THREE.SphereGeometry(s, fine, Math.round(fine * .7)), P = g.attributes.position, a = r.range(0, 9), b = r.range(0, 9)
  for (let i = 0; i < P.count; i++) {
    const X = P.getX(i) / s, Y = P.getY(i) / s, Z = P.getZ(i) / s
    const n = 1 + .17 * Math.sin(X * 2.6 + a) * Math.cos(Z * 2.9 + b) + .1 * Math.sin(Y * 5.1 + X * 3 + b) + .05 * Math.sin(X * 9 + a * 2) * Math.sin(Z * 8 + Y * 7) + .025 * Math.sin(Y * 23 + X * 4 + a)
    // (broken faces: it is cut square, a little)
    const k = n * (1 - .16 * Math.max(0, Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z)) - .72) / .28)
    P.setXYZ(i, X * s * k * wide, Y * s * k * flat, Z * s * k)
  }
  g.computeVertexNormals()
  // (the seam's two edges look the same way)
  const N = g.attributes.normal, w = fine + 1; for (let j = 0; j < P.count / w; j++) { const p = j * w, q = p + fine; N.setXYZ(q, N.getX(p), N.getY(p), N.getZ(p)) }
  m.add(g, color ?? ROCKS[Math.floor(r() * 4)], { x, y, z, ry: r.range(0, 6.28), rx: r.range(-.15, .15) }, 'stone', { rough: .72, relief: 1.5 })
}
const moss = (C, x, y, z, s, r) => C.add('moss', x, y, z, Math.cos(r.range(0, 6)), r.range(-.08, .08), Math.sin(r.range(0, 6)), s, s, { mid: true, sway: 0, nor: [0, 1, 0], shade: r.range(.34, .62), glow: .2 })
const put = (m, parts, C) => { for (const p of parts) m.take(p); m.cards(C) }

export const JUNGLE = {
  // where the water comes from: a wall of rock with a cleft in it, a ledge under each fall (spray.js)
  cliff(m, it, low) {
    const r = rng(77), C = new Cards(), parts = [], fine = low ? 16 : 28
    for (const [x, y, z, s, f, w] of [
      [0, 1.2, -1.1, 2.5, 1.15, 1.25], [0, 3.6, -1.35, 2.05, .9, 1.3], [-.2, 4.25, -.2, 1.35, .62, 1.6], // behind the great fall, and its ledge
      [-2.9, 1.3, -.4, 1.9, 1.3, .95], [-3, 3.9, -.9, 1.7, 1.15, 1], [-2.6, 5.7, -1.2, 1.25, .9, 1.2], [-4.9, 1, -.4, 1.7, 1.1, 1.1], [-5, 2.9, -1.2, 1.5, 1, 1.1],
      [2.9, 1.1, -.3, 1.8, 1, 1.1], [3.2, 3.3, -1.3, 1.8, 1.2, 1.1], [2.7, 5.5, -1.4, 1.35, .9, 1.2], [5, .9, -.5, 1.7, 1, 1.1], [5.2, 2.6, -1.4, 1.5, 1, 1.1], [.6, 6, -1.9, 1.4, .8, 1.6],
    ]) rock(m, x, y, z, s, r, { flat: f, wide: w, fine })
    for (let i = 0; i < 26; i++) { const a = i % 2 ? 1 : -1, x = a * r.range(1.9, 6.4), z = r.range(1.2, 2.3) - Math.abs(x) * .06; rock(m, x, r.range(-.1, .28), z, r.range(.28, .72), r, { fine: low ? 10 : 16 }) }
    for (let i = 0; i < 9; i++) rock(m, r.range(-3.4, 3.6), r.range(-.8, -.35), r.range(2.6, 3.7), r.range(.3, .6), r, { fine: low ? 10 : 16 })
    // green in every crack
    for (const [x, y, z, s] of [[-1.9, 4.9, .3, 1.1], [1.95, 4.6, .2, 1.2], [-3.4, 5.3, .2, 1], [3.6, 4.6, .1, 1.1], [-4.6, 2.5, .8, 1.1], [4.6, 2, .7, 1.2], [-1.95, 2.6, 1.15, .8], [2.2, 2.2, 1.2, .9], [-5.9, 1.6, .7, 1.1], [5.9, 1.5, .5, 1], [0, 6.6, -1, 1.1], [-3.5, .6, 1.7, .8], [4, .5, 1.6, .9]]) fern(C, x, y, z, s, r, low ? 8 : 13)
    for (const [x, y, z, s] of [[-2.2, 6.3, -.5, .75], [2.6, 6.2, -.6, .8], [4.9, 3.7, -.3, .7], [-4.9, 3.9, -.2, .7]]) bush(C, x, y, z, s, r, { bloom: x < 0 ? 'bloom' : 'white', n: low ? 24 : 46 })
    broad(parts, C, -5.6, 3.1, .1, 1.25, r, { kind: 'monstera' }); broad(parts, C, 5.7, 3.1, 0, 1.3, r, { kind: 'taro' }); banana(parts, C, 4.2, 5.6, -1.4, 1.1, r, 8); palm(parts, C, -4.4, 4.6, -1.6, 2.6, r, { n: low ? 9 : 14, len: 2 })
    for (let i = 0; i < 70; i++) { const x = r.range(-6, 6), y = r.range(.4, 5.4); if (Math.abs(x) > 1.8) C.add('moss', x, y, 1.5 - Math.abs(x) * .13 - y * .19, r.range(-.4, .4), .9, .35, r.range(.5, 1.1), r.range(.5, 1.1), { mid: true, sway: 0, nor: [0, .6, .8], shade: r.range(.55, .9), glow: .3 }) }
    for (const x of [-3.9, -2.2, -1.85, 1.75, 2.1, 3.3, 4.4, -5.2]) hang(C, x, r.range(4.6, 5.9), .75 + r.range(0, .3), r.range(1.4, 3.4), r, { bloom: r() < .4 ? 'white' : null })
    put(m, parts, C)
  },
  islet(m, it, low) {
    const r = rng(19), C = new Cards(), parts = [], c = HOLE.map(([x, z]) => [x - it.x, z - it.z])
    const y = d => .42 * (1 - d * d)
    m.add(cloth(28, 6, (u, v) => { const k = u * c.length, i = Math.floor(k) % c.length, j = (i + 1) % c.length, f = k - Math.floor(k), d = 1 - v; return [(c[i][0] + (c[j][0] - c[i][0]) * f) * d, y(d) - (d > .98 ? .12 : 0), (c[i][1] + (c[j][1] - c[i][1]) * f) * d] }, .02), SOIL, {}, 'soil', { relief: 1.4 })
    c.forEach(([x, z], i) => { if (i % 2 === 0) rock(m, x * .97, -.05, z * .97, r.range(.2, .4), r, { fine: 12 }) })
    palm(parts, C, -.2, .3, -.2, 5.2, r, { n: low ? 11 : 18, len: 2.9 }); palm(parts, C, .5, .25, .3, 3.4, r, { n: low ? 9 : 14, len: 2.2 })
    broad(parts, C, -.9, .2, .5, 1, r, { kind: 'taro' }); bush(C, .95, .2, -.4, .55, r, { bloom: 'bloom' }); bush(C, -.9, .15, -.8, .5, r, { bloom: 'white' })
    for (let i = 0; i < 4; i++) fern(C, Math.cos(i * 1.7) * 1, .2, Math.sin(i * 1.7) * 1, .8, r, 10)
    for (let i = 0; i < 40; i++) { const a = r.range(0, 6.28), d = Math.sqrt(r()) * .92, k = c[Math.floor(a / 6.284 * c.length)]; grass(C, k[0] * d, y(d) - .02, k[1] * d, r.range(.25, .5), r, { n: 2, kind: i % 5 ? 'grass' : 'heather' }) }
    put(m, parts, C)
  },
  // a thicket: something tall, something broad, something in bloom, ferns at its feet
  bank(m, it, low) {
    const r = rng(Math.round(Math.abs(it.x * 31 + it.z * 17))), R = it.r, C = new Cards(), parts = [], kind = Math.floor(r() * 5), few = low ? .55 : 1, spot = (a, b) => { const q = r.range(0, 6.283), d = R * r.range(a, b); return [Math.cos(q) * d, Math.sin(q) * d] }
    m.add(cloth(24, 6, (u, v) => { const a = u * 6.2832, d = R * (1 - v) * (1.02 + .09 * Math.sin(a * 3 + it.x)); return [Math.cos(a) * d, .5 * (1 - (d / R / 1.1) ** 2) - .04, Math.sin(a) * d] }, .02), SOIL, {}, 'soil', { relief: 1.4 })
    if (R > 1.4) {
      if (kind === 0 || R > 2.25) tree(parts, C, 0, .3, 0, r.range(6.4, 8), r, { kind: 'gloss', n: Math.round(150 * few), crown: .33, big: 1.25, bark: 0x6b5a48 })
      else if (kind < 3) palm(parts, C, 0, .3, 0, r.range(3.8, 6), r, { n: low ? 10 : 17, len: r.range(2.3, 2.9) })
      else banana(parts, C, 0, .3, 0, r.range(1.6, 2.1), r, low ? 7 : 11)
      const [x, z] = spot(.5, .6); banana(parts, C, x, .25, z, r.range(1.1, 1.5), r, low ? 6 : 9)
    }
    for (let i = 0; i < R * 1.5; i++) { const [x, z] = spot(.35, .8); broad(parts, C, x, .2, z, r.range(.9, 1.35), r, { kind: i % 2 ? 'monstera' : 'taro', n: low ? 7 : 11 }) }
    for (let i = 0; i < R * 2; i++) { const [x, z] = spot(.4, .85), f = [null, 'bloom', 'white', null, 'bloom'][Math.floor(r() * 5)]; bush(C, x, .2, z, r.range(.45, .8), r, { kind: i % 2 ? 'gloss' : 'twig', bloom: f, n: Math.round(34 * few) }) }
    for (let i = 0; i < R * 2.6; i++) { const [x, z] = spot(.7, 1.02); fern(C, x, .1, z, r.range(.7, 1.15), r, low ? 7 : 11) }
    for (let i = 0; i < R * 16 * few; i++) { const [x, z] = spot(.75, 1.15); grass(C, x, .02, z, r.range(.25, .6), r, { n: 2, kind: r() < .15 ? 'heather' : r() < .2 ? 'reed' : 'grass' }) }
    put(m, parts, C)
  },
  boulder(m, it, low) {
    const r = rng(Math.round(Math.abs(it.x * 13 + it.z))), C = new Cards(), s = it.r
    rock(m, 0, s * .3, 0, s, r, { flat: .75, fine: low ? 14 : 24 }); rock(m, s * .9, .05, s * .4, s * .45, r, { fine: 14 }); rock(m, -s * .7, .02, s * .6, s * .35, r, { fine: 12 })
    for (let i = 0; i < 5; i++) moss(C, r.range(-.4, .4) * s, s * .93, r.range(-.4, .4) * s, s * r.range(.6, .9), r)
    for (let i = 0; i < 3; i++) { const a = r.range(0, 6.28); fern(C, Math.cos(a) * s, .02, Math.sin(a) * s, .6 + s * .3, r, 8) }
    for (let i = 0; i < 12; i++) { const a = r.range(0, 6.28), d = s * r.range(.95, 1.4); grass(C, Math.cos(a) * d, 0, Math.sin(a) * d, r.range(.25, .5), r, { n: 2 }) }
    m.cards(C)
  },
}

// what lies all over it: the shore's stones, grass, litter, lilies, what hangs from the roof
export function buildJungle(m, low) {
  const r = rng(505), C = new Cards(), [x0, x1, z0, z1] = BOX, few = low ? .5 : 1
  const doors = PORTALS.filter(p => p.a === 'djungel' || p.b === 'djungel').map(p => p.at === 'x' ? [x1, p.c] : [p.c, z1])
  const O = LAKE.outline; O.forEach(([x, z], i) => { const [a, b] = O[(i + 1) % O.length]; for (let k = 0; k < 2; k++) { const t = (k + r()) / 2, d = r.range(-.06, .3), px = x + (a - x) * t, pz = z + (b - z) * t, cx = px + 103.5, cz = pz + 79, l = Math.hypot(cx, cz); if (pz > -87.6) rock(m, px + cx / l * d, -.03, pz + cz / l * d, r.range(.09, .27), r, { flat: .6, fine: 9 }) } })
  const free = (x, z, e) => !inside(LAKE.outline, x, z) && nearestOn(LAKE.outline, x, z).d > e && doors.every(([a, b]) => Math.hypot(a - x, b - z) > 1.3)
  for (let i = 0; i < 7400 * few; i++) { const x = r.range(x0 + .3, x1 - .3), z = r.range(z0 + .3, z1 - .3); if (!free(x, z, .12)) continue; const q = r(), shore = nearestOn(LAKE.outline, x, z).d < .7; if (q < .62) grass(C, x, 0, z, r.range(.1, shore ? .5 : .26), r, { n: 2, wide: 1.6, tint: [0xffffff, 0xd8dcae, 0xb9c79a][i % 3], kind: shore && q < .1 ? 'reed' : 'grass' }); else if (q < .86) moss(C, x, .006 + r() * .02, z, r.range(.35, .9), r); else if (q < .92) fern(C, x, 0, z, r.range(.3, .6), r, 7); else C.add('petal', x, .025, z, Math.cos(i), 0, Math.sin(i), .07, .06, { mid: true, sway: 0, nor: [0, 1, 0] }) }
  // reeds and lilies, where the water is shallow and out of the swimmer's way
  for (const [x, z, n] of [[-111.2, -74, 9], [-96.2, -73.6, 7], [-110.8, -82.2, 8], [-95.4, -82.8, 6]]) { for (let i = 0; i < n * 1.6; i++) { const a = r.range(0, 6.28), d = r.range(0, 1.5), s = r.range(.3, .62); lily(C, x + Math.cos(a) * d, LAKE.level + .012 + i * .0007, z + Math.sin(a) * d, s, r) } for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; lotus(C, x + Math.cos(a) * .8, LAKE.level + .02, z + Math.sin(a) * .8, .34, r) } }
  for (let i = 0; i < 46 * few; i++) { const beam = i % 3, x = beam < 2 ? [-110.4, -98.8][beam] + r.range(-.2, .2) : r.range(x0 + 1, x1 - 1), z = beam < 2 ? r.range(z0 + 1, z1 - 1) : r() < .5 ? z0 + 1 : z1 - 1; hang(C, x, 8.55, z, r.range(1.2, 4.6), r, { bloom: r() < .35 ? (r() < .5 ? 'bloom' : 'white') : null, wide: r.range(.4, .7) }) }
  // lianas as thick as an arm, from the roof into the trees
  for (const [a, b, c, d, e] of [[-119, -90, -112, -84, 3.6], [-111, -65, -118, -71, 3.2], [-90, -66, -97, -73, 3.9], [-89, -84, -96, -90, 3.4], [-108, -92, -101, -92.4, 6.4]]) m.add(pipe([[a, 8.5, b], [(a * 2 + c) / 3, e + .7, (b * 2 + d) / 3], [(a + c * 2) / 3, e + .3, (b + d * 2) / 3], [c, 8.4, d]], .035, 40, 7), 0x5d4c34, {}, 'bark')
  m.cards(C)
}

// ---------- the painted forest behind ----------
function forest(low) {
  const W = low ? 2048 : 4096, H = W / 4, k = H / 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(1492), mist = (y0, y1, a, c = '196,214,190') => { const q = g.createLinearGradient(0, y0 * k, 0, y1 * k); q.addColorStop(0, `rgba(${c},${a * .55})`); q.addColorStop(.6, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},${a * .8})`); g.fillStyle = q; g.fillRect(0, 0, W, H) }
  paintGreens(low ? 256 : 512)
  let q = g.createLinearGradient(0, 0, 0, H); for (const [t, c] of [[0, '#e6f0e2'], [.45, '#cfe0c8'], [.8, '#a9c4a0'], [1, '#6f8f66']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, W, H)
  const wide = f => { for (const o of [-W, 0, W]) f(o) }, sp = (n, x, y, h, a, f) => { x *= W; if (x < h * k) wide(o => stamp(g, n, x + o, y * k, h * k, a, f)); else if (x > W - h * k) wide(o => stamp(g, n, x + o, y * k, h * k, a, f)); else stamp(g, n, x, y * k, h * k, a, f) }
  const trunk = (x, w, c, top) => { const X = x * W; const s = g.createLinearGradient(X - w * k, 0, X + w * k, 0); s.addColorStop(0, `rgba(${c},.55)`); s.addColorStop(.35, `rgba(${c},1)`); s.addColorStop(1, `rgba(20,26,16,.95)`); g.fillStyle = s; g.beginPath(); g.moveTo(X - w * k, H); g.quadraticCurveTo(X - w * .45 * k, H * .6, X - w * .5 * k, top * k); g.lineTo(X + w * .5 * k, top * k); g.quadraticCurveTo(X + w * .5 * k, H * .6, X + w * 1.2 * k, H); g.fill() }
  // four depths of it, each behind its own mist
  for (let i = 0; i < 130; i++) { const x = r(); sp(r() < .5 ? 'birch' : 'twig', x, r.range(330, 470), r.range(190, 330), r.range(-.1, .1), 1) } mist(0, 512, .72)
  for (let i = 0; i < 26; i++) trunk(r(), r.range(5, 11), '92,96,78', -5)
  for (let i = 0; i < 190; i++) sp(['twig', 'palm', 'birch', 'banana'][Math.floor(r() * 4)], r(), r.range(300, 500), r.range(70, 130), r.range(-1.1, 1.1), r() < .5 ? 1 : -1); for (let i = 0; i < 330; i++) sp(i % 3 ? 'twig' : 'gloss', r(), r.range(10, 230), r.range(50, 100), r.range(-2.6, 2.6), 1); mist(0, 512, .5, '178,204,172')
  for (let i = 0; i < 15; i++) trunk(r(), r.range(11, 20), '104,92,68', -5)
  for (let i = 0; i < 760; i++) sp(['palm', 'banana', 'gloss', 'fern', 'twig', 'monstera'][Math.floor(r() * 6)], r(), r.range(330, 520), r.range(30, 72), r.range(-1.2, 1.2), r() < .5 ? 1 : -1); for (let i = 0; i < 60; i++) sp('liana', r(), r.range(150, 330), r.range(150, 280), 0, 1); mist(150, 640, .34, '134,170,132')
  for (let i = 0; i < 900; i++) sp(['fern', 'monstera', 'taro', 'banana', 'gloss', 'palm'][Math.floor(r() * 6)], r(), r.range(425, 535), r.range(24, 56), r.range(-1, 1), r() < .5 ? 1 : -1)
  // light falling through, aslant
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 20; i++) { const x = r() * W, w = r.range(20, 90) * k, s = g.createLinearGradient(0, 0, 0, H * .85); s.addColorStop(0, 'rgba(255,250,205,.2)'); s.addColorStop(1, 'rgba(255,250,205,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 1.8 - 130 * k, H * .85); g.lineTo(x - 130 * k, H * .85); g.fill() }
  const t = new THREE.CanvasTexture(cv); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 4, wrapS: THREE.RepeatWrapping })
  return t
}

// quads that fly or float, each its own centre (home) and luck (seed): the shader sets them out
function swarm(n, make) {
  const pos = [], uvs = [], home = [], seed = [], idx = []
  for (let i = 0; i < n; i++) { const { at, luck, w, h, cells } = make(i), b = pos.length / 3; for (const [u, v] of [[0, 0], [.5, 0], [1, 0], [0, 1], [.5, 1], [1, 1]]) { pos.push((u - .5) * w, 0, (.5 - v) * h); uvs.push(cells[0] + u * .2, cells[1] + v * .25); home.push(...at); seed.push(luck) } idx.push(b, b + 1, b + 4, b, b + 4, b + 3, b + 1, b + 2, b + 5, b + 1, b + 5, b + 4) }
  const c = pos.length / 3, g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)), nor = new Float32Array(c * 3).map((_, i) => i % 3 === 1 ? 1 : 0)
  set('position', new Float32Array(home), 3); set('normal', nor, 3); probeCoords(g, 'djungel'); set('position', new Float32Array(pos), 3)
  set('uv', new Float32Array(uvs), 2); set('home', new Float32Array(home), 3); set('seed', new Float32Array(seed), 1); set('color', new Uint16Array(c * 4).map((_, i) => i % 4 === 3 ? 2184 : 65535), 4, true); set('finish', new Uint8Array(c * 4), 4, true); g.setIndex(idx)
  return g
}
const cell = i => [(i % 5) / 5, 1 - (Math.floor(i / 5) + 1) / 4], PETAL = cell(15), WING = cell(18)

export function jungleExtras(S) {
  const objects = [], own = [], low = S.quality === 'low', { time } = S.uniforms, [x0, x1, z0, z1] = BOX, H = ROOMS.djungel.h
  { // the forest, on a wall a hand in front of the walls, its corners rounded, open at the doors
    const e = .22, R = 3, line = [], arc = (cx, cz, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * HALF; line.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]) } }
    const cut = (a, b, c, f) => { const s = [a + (b > a ? R : -R), b - (b > a ? R : -R)], g = c === null ? [] : [c - 1.5, c + 1.5].sort((p, q) => b > a ? p - q : q - p), t = [s[0], ...g, s[1]]; for (let i = 0; i + 1 < t.length; i++) for (let k = i ? 0 : 1; k <= 6; k++) { if (k || !i) line.push([...f(t[i] + (t[i + 1] - t[i]) * k / 6), i === 1 && k > 0]) } }
    const X0 = x0 + e, X1 = x1 - e, Z0 = z0 + e, Z1 = z1 - e
    arc(X1 - R, Z1 - R, 0); cut(X1, X0, -107.5, u => [u, Z1]); arc(X0 + R, Z1 - R, HALF); cut(Z1, Z0, null, u => [X0, u]); arc(X0 + R, Z0 + R, Math.PI); cut(X0, X1, null, u => [u, Z0]); arc(X1 - R, Z0 + R, HALF * 3); cut(Z0, Z1, -87.6, u => [X1, u]); line.push(line[0].slice(0, 2))
    // (up to the glass: along the long walls its eaves, in the gables its bow)
    const zm = (z0 + z1) / 2, roof = ([x, z]) => { const gable = Math.min(1, Math.max(0, (Math.abs(x - (x0 + x1) / 2) - 13) / 3)), t = Math.min(1, 1 - Math.abs(z - zm) / (zm - z0)); return H + .05 + (ROOMS.djungel.crown - H) * Math.sin(t * HALF * .92) / Math.sin(HALF * .92) * gable }
    const pos = [], uvs = [], idx = []; let l = 0; const len = line.reduce((s, p, i) => i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0, 0)
    line.forEach((p, i) => { if (!i) return; const q = line[i - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 1e-4) return; const y0 = p[2] ? 3.05 : 0, b = pos.length / 3; for (const [o, m] of [[q, l], [p, l + d]]) for (const y of [y0, roof(o)]) { pos.push(o[0], y, o[1]); uvs.push(2 - m / len * 2, y / 13) } l += d; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3) })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals()
    const map = forest(low), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); own.push(map)
    m.colorNode = vec4(texture(map, uv()).rgb.mul(S.uniforms.skyLight.mul(.2).add(vec3(.07, .1, .1).mul(S.uniforms.lamps))), 1)
    const o = new THREE.Mesh(g, m); o.name = 'forest'; objects.push(o)
  }
  const luck = varying(attribute('seed', 'float')), home = attribute('home', 'vec3'), seed = attribute('seed', 'float'), P = positionGeometry, look = tint => { const t = texture(S.greens(), uv()), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.maskNode = t.a.greaterThan(.4); m.colorNode = vec4(t.rgb.mul(tint).mul(S.irradiance).mul(.42), 1); return m }
  const turned = (p, a) => vec3(p.x.mul(cos(a)).add(p.z.mul(sin(a))), p.y, p.z.mul(cos(a)).sub(p.x.mul(sin(a))))
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.frustumCulled = false; objects.push(o) }
  const r = rng(88), wet = () => { for (;;) { const x = r.range(-113, -94), z = r.range(-88, -70.4); if (inside(LAKE.outline, x, z) && !inside(HOLE, x, z) && nearestOn(LAKE.outline, x, z).d > .5 && nearestOn(HOLE, x, z).d > .5) return [x, z] } }
  { // petals on the water: they gather in drifts, turn slowly, and rock with it
    const drifts = Array.from({ length: 11 }, wet), n = low ? 260 : 620
    const g = swarm(n, i => { let q = wet(); if (i % 5 < 3) for (let k = 0; k < 9; k++) { const d = drifts[i % 11], a = r.range(0, 6.28), e = r() * r() * 2.2, x = d[0] + Math.cos(a) * e * 1.7, z = d[1] + Math.sin(a) * e; if (inside(LAKE.outline, x, z) && !inside(HOLE, x, z)) { q = [x, z]; break } } const s = r.range(.055, .1); return { at: [q[0], LAKE.level + .012, q[1]], luck: r(), w: s, h: s * 1.2, cells: PETAL } })
    const t = time.mul(.1).add(seed.mul(40)), m = look(mix(vec3(1, .82, .9), vec3(1.05, 1, .92), fract(luck.mul(7))))
    m.positionNode = turned(P.add(vec3(0, P.x.abs().mul(.35), 0)), t.mul(.8)).add(home).add(vec3(sin(t).mul(.22), sin(time.mul(1.4).add(seed.mul(30))).mul(.004), cos(t.mul(.8)).mul(.18))); add(g, m, 'petals')
  }
  { // and those still in the air
    const g = swarm(low ? 40 : 110, () => { const q = r() < .6 ? wet() : [r.range(x0 + 1, x1 - 1), r.range(z0 + 1, z1 - 1)], s = r.range(.05, .085); return { at: [q[0], 0, q[1]], luck: r(), w: s, h: s * 1.2, cells: PETAL } })
    const f = fract(time.mul(.045).add(seed.mul(17))), a = time.mul(1.6).add(seed.mul(50)), q = vec3(P.x, P.z.mul(sin(a)), P.z.mul(cos(a))), m = look(vec3(1, .85, .92))
    m.positionNode = turned(q, a.mul(.6)).add(home).add(vec3(sin(a.mul(.7)).mul(.35), f.oneMinus().mul(8.2), cos(a.mul(.5)).mul(.35))); add(g, m, 'falling-petals')
  }
  { // butterflies: the wing's halves beat, the whole wanders
    const g = swarm(low ? 10 : 22, i => { const b = ITEMS.filter(o => o.kind === 'bank' || o.kind === 'islet')[i % 19], s = r.range(.11, .19); return { at: [b.x + (b.x < -104 ? 1.8 : -1.8), r.range(1, 2.6), b.z + r.range(-1, 1)], luck: r(), w: s, h: s, cells: WING } })
    const t = time.mul(.55).add(seed.mul(60)), beat = sin(time.mul(13).add(seed.mul(90))).mul(.65).add(.5), q = vec3(P.x.mul(cos(beat)), P.x.abs().mul(sin(beat)), P.z), hue = fract(luck.mul(5))
    const m = look(mix(vec3(1), vec3(3.2, 1.1, .35), smoothstep(.5, .55, hue)).mul(1.35)), way = vec3(sin(t).mul(1.2).add(sin(t.mul(2.7)).mul(.3)), sin(t.mul(1.9)).mul(.35).add(sin(t.mul(5)).mul(.07)), cos(t.mul(.8)).mul(1.1))
    m.positionNode = turned(q, float(0).add(t.mul(.9)).add(sin(t.mul(1.7)))).add(home).add(way); add(g, m, 'butterflies')
  }
  return { objects, update: null, dispose() { for (const o of own) o.dispose() } }
}
