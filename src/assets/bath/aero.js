// Aerobadet (issue #427): the bright future as it looked in 2007. White and aqua gloss, a panorama of green hills under a
// summer sky, soap bubbles that hang in the air, tropical fish in columns of water, ribbons of colour through the room.
import * as THREE from 'three/webgpu'
import { positionViewDirection, normalView, normalWorld, positionWorld, cameraPosition, vec3, vec4, sin, uv, texture } from 'three/tsl'
import { ROOMS } from '../../world/bath/bathplan.js'
import { rng } from '../../world/geo.js'
import { bevel, cloth, drum, orb, pipe, soft, turned } from '../home/pieces.js'
import { Mesher, probeCoords } from './kit.js'
import { Cards, bush, fern, grass, paintGreens, stamp, tree } from './greens.js'

const P = 'plain', gel = { rough: .05 }, WHITE = 0xffffff, AQUA = 0x22b4e6, LIME = 0x7ed321, SUNNY = 0xffa71a, HALF = Math.PI / 2
const TANKS = [[55.2, -67], [85.2, -91.2]], R = 1.25, TOP = ROOMS.aero.h

export const AERO = {
  // the island: a meadow on a green rise, a broad old tree with sun in its crown, a white windmill
  hill(m, it, low) {
    const r = rng(7), g = turned([[3.15, -.06], [2.9, .1], [2.2, .52], [1.3, .84], [.5, .97], [0, 1]], 56), Q = g.attributes.position, C = new Cards(), parts = [], few = low ? .45 : 1
    const top = (x, z) => { const d = Math.hypot(x / 1.16, z / .76); return Math.max(0, 1 - (d / 3.1) ** 2) }
    for (let i = 0; i < Q.count; i++) { Q.setX(i, Q.getX(i) * 1.16); Q.setZ(i, Q.getZ(i) * .76) } g.computeVertexNormals(); m.add(g, 0x4c6a2a, {}, 'soil', { rough: .9, relief: 1.2 })
    for (let i = 0; i < 1150 * few; i++) { const a = r.range(0, 6.283), d = 3.05 * Math.sqrt(r()), x = Math.cos(a) * d * 1.16, z = Math.sin(a) * d * .76, q = r(); grass(C, x, top(x, z), z, r.range(.16, .36) * (q < .06 ? 1.3 : 1), r, { n: 2, wide: 1.5, kind: q < .13 ? 'heather' : 'grass', tint: [0xdfeeb0, 0xc3d890, 0xeaf5c4][i % 3] }) }
    tree(parts, C, -1.3, .62, .1, 4.5, r, { n: Math.round(330 * few), crown: .36, bark: 0x84664a, tint: 0xf4ffcf, big: .84 })
    bush(C, .2, .85, .9, .42, r, { bloom: 'white', n: 34 }); bush(C, 2.3, .4, .7, .4, r, { bloom: 'bloom', n: 30 }); fern(C, -.4, .85, -.7, .6, r)
    for (const p of parts) m.take(p)
    m.cards(C)
    m.add(turned([[0, 0], [.085, 0], [.045, 3.9], [.05, 4], [0, 4.02]], 24), WHITE, { x: 1.5, y: .6, z: -.1 }, P, gel); m.add(new THREE.CapsuleGeometry(.08, .2, 8, 18).rotateX(HALF), WHITE, { x: 1.5, y: 4.62, z: 0 }, P, gel)
  },
  aquarium(m) {
    const H = TOP
    m.add(turned([[0, 0], [R + .28, 0], [R + .3, .06], [R + .22, .4], [R + .04, .56], [R, .56]], 64), WHITE, {}, P, gel); m.add(turned([[R, H - .5], [R + .06, H - .5], [R + .3, H - .2], [R + .34, H], [0, H]], 64), WHITE, {}, P, gel); m.lit(turned([[R + .235, .36], [R + .25, .4], [R + .22, .43]], 64), 0x7df3ff, {}, 3)
    m.add(drum(R - .05, R - .05, .1, 40), 0xf0dcae, { y: .52 }, 'soil', { relief: .6 })
    const r = rng(3); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r.range(.2, .95), c = [0xff7f6e, 0xffb347, 0xe86fb4, 0x59d6b0][i % 4], x = Math.cos(a) * d, z = Math.sin(a) * d; if (i % 2) for (let k = 0; k < 5; k++) m.add(pipe([[x, .6, z], [x + r.range(-.1, .1), .9, z + r.range(-.1, .1)], [x + r.range(-.3, .3), r.range(1.1, 1.7), z + r.range(-.3, .3)]], .03, 8, 7), c, {}, 'plaster', { rough: .3 }); else for (let k = 0; k < 4; k++) m.add(pipe([0, .25, .5, .75, 1].map(t => [x + Math.sin(t * 7 + k) * .09 + k * .05, .6 + t * r.range(1.6, 3.4), z + Math.cos(t * 6 + k) * .09]), .016, 16, 5), 0x4fc85a, {}, 'leaf') }
    m.lit(turned([[R - .1, .62], [R - .1, 3], [R - .1, 6], [R - .1, H - .4]], 40).scale(-1, 1, 1), 0x2fbfe6, {}, .82); m.lit(drum(R - .15, R - .15, .02, 40), 0xe6fdff, { y: H - .42 }, 3)
    const n = 48; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, A = [Math.cos(a) * R, Math.sin(a) * R], C = [Math.cos(b) * R, Math.sin(b) * R]; m.pane([C[0], .56, C[1]], [A[0], .56, A[1]], [A[0], H - .5, A[1]], [C[0], H - .5, C[1]]) }
  },
  gelseat(m, it) { m.add(orb(.56, 4), [AQUA, LIME, SUNNY][it.c], { y: .24, sy: .52 }, P, { rough: .03 }); m.add(turned([[.44, 0], [.5, .02], [.5, .07], [.46, .09]], 48), 0xe8f0f2, {}, 'brushed', { rough: .12, metal: .9 }); m.add(orb(.4, 4), WHITE, { y: .385, z: -.06, sy: .34, sz: .72 }, P, { rough: .02 }) },
  aerolounger(m) { // one white line, and an aqua cushion along it
    const f = v => { const z = -1 + v * 1.95; return [.34 + .05 * Math.cos(z * 2.6) + .62 * Math.max(0, z - .12) ** 1.25 - .12 * Math.max(0, -.6 - z), z] }
    for (const [w, y, c, h] of [[.7, 0, WHITE, .05], [.58, .035, AQUA, .06]]) m.add(cloth(10, 40, (u, v) => { const [q, z] = f(w < .6 ? .04 + v * .92 : v); return [(u - .5) * w, q + y + .02 * Math.abs(u * 2 - 1) ** 3, z] }, h), c, {}, P, gel)
    m.add(turned([[.32, 0], [.33, .02], [.12, .1], [.1, .36]], 44), WHITE, { z: -.1 }, P, gel)
  },
}

export function buildAero(m) {
  // ribbons of colour that swing through the air over the pool and up the walls ('leaf': seen from both sides, as they twist)
  const lines = [[AQUA, 6.4, 0, .55], [0x7fe0ff, 6.75, .5, .28], [LIME, 5.9, 1.1, .42], [0xc8f36a, 5.6, 1.5, .18], [WHITE, 7.1, .9, .35]]
  for (const [c, y, p, w] of lines) m.add(cloth(4, 90, (u, v) => { const t = v * 2 - 1, x = 70 + t * 17.6, q = Math.sin(t * 3.1 + p) * 1.2 + t * t * 1.4, z = -79 + Math.sin(t * 2.4 + p * .7) * 6.5, k = t * 2.6 + p; return [x + (u - .5) * w * Math.sin(k) * .4, y + q * .9 + (u - .5) * w * Math.cos(k), z + (u - .5) * w * Math.sin(k)] }, .03), c, {}, P, gel, 'leaf')
  // the low white wave along the panorama, and round lights set in it
  const line = PANO.map(([x, z]) => [x, z]); for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az); m.add(soft(.34, .62 + .22 * Math.sin(i * .31), l + .05, .08), WHITE, { x: (ax + bx) / 2, z: (az + bz) / 2, ry: a }, P, gel) }
}

// where the panorama stands: along the south wall's east end, round the corner, and up the east wall
const PANO = (() => { const o = []; for (let x = 70.4; x < 82; x += 1) o.push([x, -63.6]); for (let i = 0; i <= 14; i++) { const a = HALF - i / 14 * HALF; o.push([82 + Math.cos(a) * 5.6, -69.2 + Math.sin(a) * 5.6]) } for (let z = -70; z > -89.4; z -= 1) o.push([87.6, z]); return o })()
// green hills under a summer sky: clouds with a sunlit side and a shaded, hills that pale with the distance, woods and
// meadows on them stamped leaf by leaf, a white town with its windmills, a lake between; over it all the year 2007
function panorama(low) {
  const W = low ? 2048 : 4096, H = W / 4, k = H / 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(2007); g.scale(k, k); paintGreens(low ? 256 : 512)
  const w = 2048, glow = (x, y, R, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, R); for (const [t, c] of stops) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2) }
  let q = g.createLinearGradient(0, 0, 0, 380); for (const [t, c] of [[0, '#1672c4'], [.4, '#4ca4e2'], [.78, '#a5d8f5'], [1, '#dff2fa']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, w, 512)
  glow(1500, 80, 420, [[0, 'rgba(255,255,248,1)'], [.06, 'rgba(255,255,240,.9)'], [.2, 'rgba(255,252,230,.32)'], [1, 'rgba(255,255,255,0)']])
  // clouds: puffs heaped on a level foot, their undersides blue with shade, their tops lit from the sun's side
  const cloud = (x, y, s) => { const puffs = []; for (let i = 0; i < 90; i++) { const a = r.range(-1, 1), up = r() ** 1.5 * (1 - a * a) * (1 + .4 * Math.sin(a * 7 + x)); puffs.push([x + a * 150 * s, y - up * 74 * s, r.range(9, 30) * s * (1.15 - Math.abs(a) * .7), up]) } for (const [dx, dy, c, k] of [[0, 5, '128,158,192', .34], [0, 0, '214,228,241', .5], [2.5, -4, '255,255,252', .62]]) for (const [a, b, R, up] of puffs) glow(a + dx * s, b + dy * s, R * (dy < 0 ? .82 : 1), [[0, `rgba(${c},${k * (dy < 0 ? .4 + up : 1)})`], [.55, `rgba(${c},${k * .6 * (dy < 0 ? .4 + up : 1)})`], [1, `rgba(${c},0)`]]) }
  for (let i = 0; i < 12; i++) cloud(i * 178 + r.range(-50, 50), r.range(240, 318), r.range(.28, .5)); for (let i = 0; i < 6; i++) cloud(i * 350 + r.range(20, 220), r.range(100, 200), r.range(.7, 1.15))
  g.strokeStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 60; i++) { g.lineWidth = r.range(.6, 2.6); const x = r.range(0, w), y = r.range(18, 80); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 50, y - 10, x + 100, y + 5, x + r.range(130, 220), y - 14); g.stroke() }
  const ridge = (y, a, p) => x => y - Math.sin(x / 260 + p) * a - Math.sin(x / 97 + p * 2) * a * .28 - Math.sin(x / 31 + p) * a * .05, body = (f, c0, c1, y) => { g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= w; x += 4) g.lineTo(x, f(x)); g.lineTo(w, 512); q = g.createLinearGradient(0, y - 40, 0, y + 90); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill() }
  const haze = a => { q = g.createLinearGradient(0, 300, 0, 470); q.addColorStop(0, `rgba(205,232,246,${a})`); q.addColorStop(1, `rgba(205,232,246,${a * .3})`); g.fillStyle = q; g.fillRect(0, 300, w, 212) }
  // mountains, blue with air; the town at their foot; a lake that holds the sky
  body(ridge(338, 20, 2), '#9fc3dc', '#b9d6e4', 338); body(ridge(352, 15, 5), '#8db9c9', '#a9cfd0', 352)
  for (let i = 0; i < 46; i++) { const x = 420 + i * 12 + r.range(-4, 4), h = r.range(16, 84) * Math.exp(-(((i - 23) / 12) ** 2)) + 5, a = r.range(4, 8); q = g.createLinearGradient(x - a, 0, x + a, 0); q.addColorStop(0, '#c7dbe6'); q.addColorStop(.6, '#ffffff'); q.addColorStop(1, '#eaf5f8'); g.fillStyle = q; g.beginPath(); g.ellipse(x, 366 - h, a, a * 1.7, 0, Math.PI, 0); g.lineTo(x + a, 372); g.lineTo(x - a, 372); g.fill(); g.fillStyle = 'rgba(90,150,185,.4)'; for (let y = 368 - h; y < 366; y += 4) g.fillRect(x - a * .7, y, a * 1.4, 1.1) }
  haze(.5); const far = ridge(372, 17, .4), mid = ridge(402, 24, 2.2), near = ridge(452, 22, 4.4), wood = (f, n, h0, h1, lo, hi, kinds) => { const t = Array.from({ length: n }, () => [r.range(0, w), r.range(lo, hi)]).sort((a, b) => a[1] - b[1]); for (const [x, d] of t) if (Math.sin(x / 71 + n) + Math.sin(x / 23) * .5 > -.35 + d / 60) stamp(g, kinds[Math.floor(r() * kinds.length)], x, f(x) + d + 2, r.range(h0, h1), 0, r() < .5 ? 1 : -1) }
  body(far, '#9ccb84', '#7db765', 372); wood(far, 700, 9, 19, -1, 16, ['birch', 'birch', 'spruce']); haze(.45)
  g.fillStyle = q = g.createLinearGradient(0, 384, 0, 412); q.addColorStop(0, '#d9f0fa'); q.addColorStop(1, '#5aa9dc'); g.beginPath(); g.ellipse(1180, 398, 230, 11, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 50; i++) g.fillRect(960 + r() * 430, 390 + r() * 16, r.range(5, 26), .9)
  body(mid, '#86c04f', '#5ea336', 402); for (let i = 0; i < 44; i++) { const x = r.range(0, w), d = r.range(4, 40); g.strokeStyle = i % 2 ? 'rgba(190,226,110,.22)' : 'rgba(44,112,34,.2)'; g.lineWidth = r.range(2, 7); g.beginPath(); for (let k = 0; k < 14; k++) g.lineTo(x + k * 16, mid(x + k * 16) + d + Math.sin(k * .4) * 3); g.stroke() }
  wood(mid, 420, 20, 40, -1, 34, ['birch', 'birch', 'birch', 'spruce'])
  g.lineCap = 'round'; for (const [x, s] of [[980, 1], [1090, .8], [1200, .62], [250, .8], [1720, .9]]) { const y = mid(x) + 4; q = g.createLinearGradient(x - 3 * s, 0, x + 3 * s, 0); q.addColorStop(0, '#b9c9d2'); q.addColorStop(.6, '#ffffff'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3 * s, y); g.lineTo(x - 1.4 * s, y - 130 * s); g.lineTo(x + 1.4 * s, y - 130 * s); g.lineTo(x + 3 * s, y); g.fill(); for (let k = 0; k < 3; k++) { const a = k * 2.094 + x, X = x + Math.cos(a) * 56 * s, Y = y - 130 * s + Math.sin(a) * 56 * s, nx = -Math.sin(a) * 4 * s, ny = Math.cos(a) * 4 * s; g.fillStyle = k ? '#f4f9fb' : '#dfe9ee'; g.beginPath(); g.moveTo(x, y - 130 * s); g.quadraticCurveTo(x + Math.cos(a) * 14 * s + nx, y - 130 * s + Math.sin(a) * 14 * s + ny, X, Y); g.closePath(); g.fill() } g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 130 * s, 3.4 * s, 0, 7); g.fill() }
  haze(.14); body(near, '#7fbb3c', '#3f8a22', 452)
  // the meadow nearest: tufts and flowers, row on row, bigger the nearer
  for (let i = 0; i < (low ? 1500 : 3600); i++) { const t = i / (low ? 1500 : 3600), x = r.range(0, w), y = near(x) + 3 + t * 86; stamp(g, r() < .11 ? 'heather' : 'grass', x, y + 3, (9 + t * 40) * r.range(.7, 1.2), r.range(-.15, .15), r() < .5 ? 1 : -1, 1.4) }
  for (const [x, h] of [[330, 190], [1420, 160], [1890, 215], [760, 120]]) { g.fillStyle = 'rgba(20,60,14,.3)'; g.beginPath(); g.ellipse(x - 14, near(x) + 24, h * .34, 7, 0, 0, 7); g.fill(); stamp(g, 'birch', x, near(x) + 26, h, 0, 1, 1.25) }
  // light through it: swooshes, discs of bokeh
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${[120, 200, 160][i % 3]},255,${[220, 160, 255][i % 3]},.05)`; g.lineWidth = 12 + i * 5; g.beginPath(); g.moveTo(-50, 330 + i * 9); g.bezierCurveTo(600, 40 + i * 24, 1200, 520 - i * 20, w + 50, 130 + i * 15); g.stroke() }
  for (let i = 0; i < 30; i++) { const x = r.range(0, w), y = r.range(120, 500), R = r.range(8, 40); g.fillStyle = `rgba(255,255,255,${r.range(.03, .1)})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.2; g.stroke() }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

// what moves here, and what is drawn with something of its own
export function aeroExtras(S) {
  const r = rng(40), objects = [], own = [], keep = o => { own.push(o); return o }
  { const map = keep(panorama(S.quality === 'low')), pos = [], uvs = [], idx = []; let l = 0; const len = PANO.reduce((s, p, i) => i ? s + Math.hypot(p[0] - PANO[i - 1][0], p[1] - PANO[i - 1][1]) : 0, 0)
    PANO.forEach((p, i) => { if (i) l += Math.hypot(p[0] - PANO[i - 1][0], p[1] - PANO[i - 1][1]); for (const [y, v] of [[.4, 0], [TOP - .4, 1]]) { pos.push(p[0], y, p[1]); uvs.push(1 - l / len, v) } if (i) { const a = i * 2; idx.push(a - 2, a, a - 1, a, a + 1, a - 1) } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals()
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = vec4(texture(map, uv()).rgb.mul(S.uniforms.lamps.mul(.55).add(.95)), 1); objects.push(new THREE.Mesh(g, m)) }
  const make = f => { const m = new Mesher('aero'); f(m); const g = m.finish().glow; return g }
  // the windmill's sails
  const sails = new THREE.Mesh(make(m => { for (let k = 0; k < 3; k++) { const a = k * 2.0944; m.lit(bevel(.11, 1.35, .025, .01).translate(0, .06, 0), 0xf6fdff, { rz: a }, .85) } }), S.kinds.glow); sails.position.set(72.9, 4.62, -80.76); objects.push(sails)
  // fish: two shoals a tank
  const fish = make(m => { m.lit(orb(.1, 3), 0xff8a1e, { sx: 1.5, sy: .85, sz: .4 }, 1); for (const [x, s] of [[.055, 1], [-.055, .86]]) m.lit(orb(.1, 2), WHITE, { x, sx: .2, sy: .86 * s, sz: .42 }, 1.1); m.lit(new THREE.ConeGeometry(.085, .11, 4).rotateZ(-HALF).scale(1, 1, .16), 0xffa53c, { x: -.185 }, 1); m.lit(new THREE.ConeGeometry(.05, .1, 4).scale(1, 1, .16), 0xffa53c, { y: .1 }, 1); for (const z of [-1, 1]) m.lit(orb(.012, 1), 0x101418, { x: .105, y: .02, z: z * .033 }, .4) })
  const N = 30, shoal = new THREE.InstancedMesh(fish, S.kinds.glow, N), ways = Array.from({ length: N }, (_, i) => ({ t: TANKS[i % 2], r: r.range(.45, .95), y: r.range(1.5, TOP - 1.4), v: r.range(.25, .6) * (i % 3 ? 1 : -1), a: r.range(0, 6.28), s: r.range(.75, 1.45) }))
  shoal.frustumCulled = false
  for (let i = 0; i < N; i++) shoal.setColorAt(i, new THREE.Color([0xffffff, 0xfff06a, 0x9ad4ff][i % 3])); objects.push(shoal)
  // soap bubbles: clear, with the room in them and a rainbow round the rim
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), cos = positionViewDirection.dot(normalView).max(0), rim = cos.oneMinus(), film = rim.mul(9).add(positionWorld.y.mul(2.2)).add(S.uniforms.time.mul(.4))
  const hue = vec3(sin(film), sin(film.add(2.1)), sin(film.add(4.2))).mul(.5).add(.5), way = positionWorld.sub(cameraPosition).normalize().reflect(normalWorld), shine = S.mirrored(way, .05)
  const spark = way.dot(vec3(.35, .85, -.38)).max(0).pow(260).mul(5)
  m.colorNode = vec4(shine.mul(.75).add(hue.mul(rim.pow(2).mul(.65))).add(vec3(.75, .97, 1).mul(rim.pow(3).mul(.7))).add(spark), 1); m.opacityNode = rim.pow(2.2).mul(.72).add(.07).add(spark).clamp(0, 1)
  const ball = keep(new THREE.SphereGeometry(1, 40, 24)), B = 44, bubbles = new THREE.InstancedMesh(ball, m, B), spots = Array.from({ length: B }, (_, i) => ({ x: r.range(54.5, 85.5), y: r.range(.9, 8.2), z: r.range(-92, -66), s: i < 7 ? r.range(.42, .85) : r.range(.06, .3), p: r.range(0, 6.28) }))
  ball.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(ball.attributes.position.count * 4).fill(65535), 4, true)); ball.setAttribute('finish', new THREE.BufferAttribute(new Uint8Array(ball.attributes.position.count * 4), 4, true)); probeCoords(ball, 'aero')
  bubbles.frustumCulled = false; bubbles.renderOrder = 6; objects.push(bubbles)
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const update = clock => {
    sails.rotation.z = -clock * .5; sails.updateMatrix(); sails.updateMatrixWorld(true)
    for (let i = 0; i < N; i++) { const w = ways[i], a = w.a + clock * w.v; p.set(w.t[0] + Math.cos(a) * w.r, w.y + Math.sin(a * 1.7 + i) * .16, w.t[1] + Math.sin(a) * w.r); q.setFromAxisAngle(up, -a + (w.v > 0 ? -HALF : HALF) + Math.sin(clock * 7 + i) * .12); shoal.setMatrixAt(i, M.compose(p, q, s.setScalar(w.s))) }
    q.identity(); for (let i = 0; i < B; i++) { const w = spots[i], y = w.y + Math.sin(clock * .33 + w.p) * .35; p.set(w.x + Math.sin(clock * .21 + w.p * 2) * .3, y, w.z + Math.cos(clock * .17 + w.p) * .3); const k = 1 + Math.sin(clock * 2.1 + w.p) * .018; bubbles.setMatrixAt(i, M.compose(p, q, s.set(w.s * k, w.s / k, w.s * k))) }
    shoal.instanceMatrix.needsUpdate = bubbles.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { objects, update, dispose() { for (const o of own) o.dispose() } }
}
