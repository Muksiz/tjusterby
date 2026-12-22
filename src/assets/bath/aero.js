// Aerobadet (issue #427): the bright future as it looked in 2007. White and aqua gloss, a panorama of green hills under a
// summer sky, soap bubbles that hang in the air, tropical fish in columns of water, ribbons of colour through the room.
import * as THREE from 'three/webgpu'
import { positionViewDirection, normalView, normalWorld, positionWorld, cameraPosition, vec3, vec4, sin, uv, texture } from 'three/tsl'
import { ROOMS } from '../../world/bathplan.js'
import { rng } from '../../world/geo.js'
import { Foliage, bevel, cloth, drum, orb, pipe, soft, turned } from '../home/pieces.js'
import { Mesher, probeCoords } from './kit.js'

const P = 'plain', gel = { rough: .05 }, WHITE = 0xffffff, AQUA = 0x22b4e6, LIME = 0x7ed321, SUNNY = 0xffa71a, HALF = Math.PI / 2
const TANKS = [[55.2, -67], [85.2, -91.2]], R = 1.25, TOP = ROOMS.aero.h

export const AERO = {
  hill(m) { // the island: a round green hill, a tree like an icon of one, a white windmill, daisies
    const r = rng(7), g = turned([[3.15, -.06], [2.9, .1], [2.2, .52], [1.3, .84], [.5, .97], [0, 1]], 56), Q = g.attributes.position, top = (x, z) => { const d = Math.hypot(x, z); return Math.max(0, 1 - (d / 3.1) ** 2) }
    for (let i = 0; i < Q.count; i++) { Q.setX(i, Q.getX(i) * 1.16); Q.setZ(i, Q.getZ(i) * .76) } g.computeVertexNormals(); m.add(g, 0x5fc22a, {}, 'soil', { rough: .8, relief: .5 })
    const L = new Foliage()
    for (let i = 0; i < 9000; i++) { const a = r.range(0, 6.283), d = 3.02 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, b = r.range(0, 6.28), h = r.range(.1, .2); L.add(x * 1.16, top(x, z) - .02, z * .76, Math.cos(b) * .3, 1, Math.sin(b) * .3, h, .022, [0x6fce2f, 0x58b626, 0x93e04a][i % 3], r.range(.8, 1.2), 0, 1, 0) }
    for (let i = 0; i < 60; i++) { const a = r.range(0, 6.283), d = 2.8 * Math.sqrt(r()), x = Math.cos(a) * d * 1.16, z = Math.sin(a) * d * .76, y = top(Math.cos(a) * d, Math.sin(a) * d) + .2; for (let k = 0; k < 9; k++) { const b = k / 9 * 6.283; L.add(x, y, z, Math.cos(b), .22, Math.sin(b), .062, .024, WHITE, 1, 0, 1, 0) } m.add(orb(.016, 1), 0xffc91f, { x, y: y + .008, z }) }
    // (the tree: a glossy trunk under a ball of leaves)
    const t = [-1.3, .72, .1]; m.add(pipe([t, [t[0] + .06, t[1] + .9, t[2]], [t[0], t[1] + 1.7, t[2] + .05]], .09, 12, 12), 0x9a6a3c, {}, 'bark')
    for (let i = 0; i < 5200; i++) { const u = r.range(-1, 1), a = r.range(0, 6.283), q = Math.sqrt(1 - u * u), nx = Math.cos(a) * q, nz = Math.sin(a) * q, d = r.range(.82, 1.02) * 1.05; L.add(t[0] + nx * d, t[1] + 2.45 + u * d * .92, t[2] + nz * d, nx * .7 + r.range(-.5, .5), u * .7 + r.range(-.3, .5), nz * .7 + r.range(-.5, .5), .15, .085, [0x5fc22a, 0x86d93c, 0x4aa822][i % 3], .72 + .4 * (u * .5 + .5), nx, u, nz) }
    m.leaf(L.geometry())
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
  gelseat(m, it) { m.add(orb(.56, 5), [AQUA, LIME, SUNNY][it.c], { y: .24, sy: .52 }, P, { rough: .03 }); m.add(turned([[.44, 0], [.5, .02], [.5, .07], [.46, .09]], 48), 0xe8f0f2, {}, 'brushed', { rough: .12, metal: .9 }); m.add(orb(.4, 4), WHITE, { y: .385, z: -.06, sy: .34, sz: .72 }, P, { rough: .02 }) },
  aerolounger(m) { // one white line, and an aqua cushion along it
    const f = v => { const z = -1 + v * 1.95; return [.34 + .05 * Math.cos(z * 2.6) + .62 * Math.max(0, z - .12) ** 1.25 - .12 * Math.max(0, -.6 - z), z] }
    for (const [w, y, c, h] of [[.7, 0, WHITE, .05], [.58, .035, AQUA, .06]]) m.add(cloth(10, 40, (u, v) => { const [q, z] = f(w < .6 ? .04 + v * .92 : v); return [(u - .5) * w, q + y + .02 * Math.abs(u * 2 - 1) ** 3, z] }, h), c, {}, P, gel)
    m.add(turned([[.32, 0], [.33, .02], [.12, .1], [.1, .36]], 44), WHITE, { z: -.1 }, P, gel)
  },
}

export function buildAero(m) {
  // ribbons of colour that swing through the air over the pool and up the walls
  const lines = [[AQUA, 6.4, 0, .55], [0x7fe0ff, 6.75, .5, .28], [LIME, 5.9, 1.1, .42], [0xc8f36a, 5.6, 1.5, .18], [WHITE, 7.1, .9, .35]]
  for (const [c, y, p, w] of lines) m.add(cloth(4, 90, (u, v) => { const t = v * 2 - 1, x = 70 + t * 17.6, q = Math.sin(t * 3.1 + p) * 1.2 + t * t * 1.4, z = -79 + Math.sin(t * 2.4 + p * .7) * 6.5, k = t * 2.6 + p; return [x + (u - .5) * w * Math.sin(k) * .4, y + q * .9 + (u - .5) * w * Math.cos(k), z + (u - .5) * w * Math.sin(k)] }, .03), c, {}, P, gel)
  // the low white wave along the panorama, and round lights set in it
  const line = PANO.map(([x, z]) => [x, z]); for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az); m.add(soft(.34, .62 + .22 * Math.sin(i * .31), l + .05, .08), WHITE, { x: (ax + bx) / 2, z: (az + bz) / 2, ry: a }, P, gel) }
}

// where the panorama stands: along the south wall's east end, round the corner, and up the east wall
const PANO = (() => { const o = []; for (let x = 70.4; x < 82; x += 1) o.push([x, -63.6]); for (let i = 0; i <= 14; i++) { const a = HALF - i / 14 * HALF; o.push([82 + Math.cos(a) * 5.6, -69.2 + Math.sin(a) * 5.6]) } for (let z = -70; z > -89.4; z -= 1) o.push([87.6, z]); return o })()
function panorama() {
  const W = 2048, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(2007), glow = (x, y, R, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, R); for (const [t, c] of stops) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2) }
  let q = g.createLinearGradient(0, 0, 0, H); for (const [t, c] of [[0, '#0b7fd6'], [.4, '#3fb2f2'], [.72, '#b8ecff'], [1, '#e9fbff']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, W, H)
  glow(1500, 90, 420, [[0, 'rgba(255,255,255,1)'], [.08, 'rgba(255,255,245,.95)'], [.25, 'rgba(255,255,240,.35)'], [1, 'rgba(255,255,255,0)']])
  for (let i = 0; i < 13; i++) { const x = r.range(0, W), y = r.range(60, 260), s = r.range(.5, 1.3) * (y / 200); for (let k = 0; k < 46; k++) { const a = r.range(-1, 1), R = r.range(16, 46) * s * (1.15 - Math.abs(a)); glow(x + a * 130 * s, y - r() * 34 * s * (1 - a * a), R, [[0, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]) } }
  // a white town far off, hills before it, each greener
  g.fillStyle = 'rgba(235,250,255,.85)'; for (let i = 0; i < 34; i++) { const x = 380 + i * 17 + r.range(-4, 4), h = r.range(20, 92) * Math.exp(-(((i - 17) / 11) ** 2)); g.beginPath(); g.ellipse(x, 372 - h, 7, 14, 0, Math.PI, 0); g.rect(x - 7, 372 - h, 14, h + 30); g.fill() }
  for (const [y, a, p, c0, c1] of [[372, 26, .4, '#a9e59a', '#6fcf4e'], [402, 34, 2.2, '#86dd4c', '#46b01f'], [446, 30, 4.4, '#a6ee4f', '#3da314']]) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y - Math.sin(x / 260 + p) * a - Math.sin(x / 97 + p * 2) * a * .25); g.lineTo(W, H); q = g.createLinearGradient(0, y - 50, 0, H); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill() }
  g.strokeStyle = g.fillStyle = '#ffffff'; for (const [x, y, s] of [[980, 372, 1], [1075, 384, .8], [1160, 368, .62], [230, 380, .8]]) { g.lineWidth = 4 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 130 * s); g.stroke(); for (let k = 0; k < 3; k++) { const a = k * 2.094 + x; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x, y - 130 * s); g.lineTo(x + Math.cos(a) * 58 * s, y - 130 * s + Math.sin(a) * 58 * s); g.stroke() } }
  // light through it: swooshes, discs of bokeh, drops
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${[120, 200, 160][i % 3]},255,${[220, 160, 255][i % 3]},.09)`; g.lineWidth = 12 + i * 5; g.beginPath(); g.moveTo(-50, 330 + i * 9); g.bezierCurveTo(600, 40 + i * 24, 1200, 520 - i * 20, W + 50, 130 + i * 15); g.stroke() }
  for (let i = 0; i < 46; i++) { const x = r.range(0, W), y = r.range(120, 500), R = r.range(8, 44); g.fillStyle = `rgba(255,255,255,${r.range(.05, .16)})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke() }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

// what moves here, and what is drawn with something of its own
export function aeroExtras(S) {
  const r = rng(40), objects = [], own = [], keep = o => { own.push(o); return o }
  { const map = keep(panorama()), pos = [], uvs = [], idx = []; let l = 0; const len = PANO.reduce((s, p, i) => i ? s + Math.hypot(p[0] - PANO[i - 1][0], p[1] - PANO[i - 1][1]) : 0, 0)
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
