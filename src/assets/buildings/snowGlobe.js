// Snäckviken's Christmas snow globe: the varnished foot with its brass, plaque, garland and winding key, and the Finnish
// winter forest inside (a moose behind two hunters, a lean-to with a fire, a Christmas tree, a frozen pond). The measures
// and the layout are world/globeplan.js; the glass, the falling snow and what moves are world/snowglobe.js.
// The model stands on the sea at y = 0, its front towards +z.
import * as THREE from 'three/webgpu'
import { part, merge, mesh, cyl } from '../../world/kit.js'
import { rng } from '../../world/geo.js'
import { mooseSign } from './mooseSign.js'
import { HUMAN_SCALE } from '../people/person.js'
import { GLOBE, POND, MOOSE, HUNTERS, XMAS, LAAVU, FIRE, TRACKS, groundIn, edgeR, plantGlobe, along, glassR } from '../../world/globeplan.js'
import { spruce, pine, birch } from '../nature/snowTree.js'
import { moose, limb } from '../nature/moose.js'
import { hunter } from '../people/hunter.js'

const BRASS = 0xd8a63f, BRASS2 = 0xb07f27, GREEN = [0x1d5a34, 0x256b3d, 0x174a2b]
const RED = 0xc4202b, SNOW = 0xf1f6fb, LOG = [0x8a6444, 0x7a5638, 0x946d4b]
const { FLOOR } = GLOBE
// the laavu and the fire are modelled bigger than the map's scale (person.js HUMAN_SCALE units to a metre)
const LAAVU_S = .5, FIRE_S = .3
const round = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i)).flat()
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d)

// ---------- the foot ----------
// modelled for a glass of radius 26 and scaled to the one on the plan (FOOT_S)
const FOOT_S = GLOBE.R / 26, BASE = GLOBE.BASE / FOOT_S, DEEP = GLOBE.DEEP / FOOT_S, NECK = 9, NECK_R = 21.9
// its outline from the sea bed up to the glass: [radius, height]
const FOOT = [[BASE, -DEEP], [BASE, .9], [BASE - .5, 1.5], [BASE - 1.5, 1.8], [BASE - 1.7, 2.3], [BASE - 2.6, 2.8], [26.6, 3.3], [26.3, 6.7], [26.8, 7.2], [26.7, 7.8], [25.6, 8.4], [24, 8.8], [21, 8.9]]
const PLAQUE = { r: 26.95, y: 5, w: 17, h: 3.1 }

function plaqueTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 188
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 1024, 188)
  for (const [o, k] of [[0, '#b98a34'], [.3, '#f0cf7c'], [.5, '#d6a748'], [.75, '#f4d88c'], [1, '#b08030']]) g.addColorStop(o, k)
  c.fillStyle = g; c.fillRect(0, 0, 1024, 188)
  c.strokeStyle = '#5a3a10'; c.lineWidth = 4; c.strokeRect(12, 12, 1000, 164)
  c.fillStyle = '#3d260a'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '400 84px "Alfa Slab One", Rubik, serif'; c.fillText('SNÄCKVIKEN', 512, 74)
  c.font = '600 38px Rubik, sans-serif'; c.fillText('VINTER SEDAN 1987', 512, 142)
  for (const x of [44, 980]) for (const y of [40, 148]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill() }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// a piece of the foot's side, w long and h high, bent round it at radius r
const bent = (r, w, h) => new THREE.CylinderGeometry(r, r, h, 28, 1, true, -w / r / 2, w / r)

// a six-armed brass snowflake, flat against the foot, facing +z
function snowflake(s) {
  const p = [part(new THREE.CylinderGeometry(.28 * s, .28 * s, .16, 6).rotateX(Math.PI / 2), BRASS)]
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2
    p.push(part(new THREE.BoxGeometry(.13 * s, 1.5 * s, .12).translate(0, .75 * s, 0), BRASS, { rz: a }))
    for (const [y, l] of [[.7, .5], [1.1, .34]]) for (const k of [-1, 1]) p.push(part(new THREE.BoxGeometry(.1 * s, l * s, .11).translate(0, l * s / 2, 0).rotateZ(k * .95).translate(0, y * s, 0).rotateZ(a), BRASS))
  }
  return p
}

// returns { group, bulbs (geometry: the garland's lights, in the globe's units) }
function foot(mats) {
  const g = new THREE.Group(), r = rng(12)
  g.add(mesh(new THREE.LatheGeometry(FOOT.map(([x, y]) => new THREE.Vector2(x, y)), 72).toNonIndexed(), mats.wood))
  const torus = (R, t, y, c = BRASS, seg = 72) => part(new THREE.TorusGeometry(R, t, 8, seg).rotateX(Math.PI / 2), c, { y })
  const brass = [torus(BASE - .35, .3, 1.35), torus(26.75, .2, 3.35), torus(26.85, .2, 6.75), torus(NECK_R + .15, .55, NECK - .05), torus(NECK_R + 1.1, .2, NECK - .1, BRASS2)]
  // carved snowflakes round the foot, but for the plaque's and the key's places
  for (let i = 1; i < 10; i++) {
    const a = i / 10 * Math.PI * 2
    if (Math.abs(a - Math.PI / 2) < .25) continue
    brass.push(...snowflake(.95).map(m => m.translate(0, 5.05, 26.6).rotateY(a)))
  }
  brass.push(part(bent(PLAQUE.r - .12, PLAQUE.w + .9, PLAQUE.h + .7), BRASS2, { y: PLAQUE.y }))
  g.add(mesh(merge(brass), mats.brass))
  const plaque = mesh(bent(PLAQUE.r, PLAQUE.w, PLAQUE.h), mats.plaque, { shadow: false })
  plaque.position.y = PLAQUE.y
  g.add(plaque)

  // the garland round the neck: sprigs of fir, red berries, bows, and small lights
  const twigs = [], bulbs = [], R = 25.3, N = 150
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, y = 8.75 + Math.sin(i * 2.4) * .28, rr = R + Math.cos(i * 1.7) * .4
    for (let k = 0; k < 2; k++) twigs.push(part(new THREE.ConeGeometry(.42, 1.7, 5), GREEN[(i + k) % 3], { x: Math.sin(a) * rr, z: Math.cos(a) * rr, y: y + k * .2, rx: r.range(-.7, .7), ry: a, rz: Math.PI / 2 + (k ? -1 : 1) * r.range(.15, .6) }))
    if (i % 5 === 2) twigs.push(...[0, 1, 2].map(k => part(ball(.2, 1), RED, { x: Math.sin(a + k * .011) * (rr + .5), z: Math.cos(a + k * .011) * (rr + .5), y: y + .35 - (k % 2) * .3 })))
    if (i % 5 === 0) bulbs.push(part(ball(.24, 1), i % 10 ? 0xffd98a : 0xffb347, { x: Math.sin(a) * (rr + .6), z: Math.cos(a) * (rr + .6), y: y + .4 }))
  }
  // a red bow over the plaque and one on each side and behind
  for (let i = 0; i < 4; i++) {
    const bow = [
      ...[-1, 1].flatMap(s => [
        part(new THREE.ConeGeometry(.85, 2, 6), RED, { x: s * 1.05, rz: s * (Math.PI / 2 - .2), sz: .45 }),
        part(new THREE.BoxGeometry(.6, 2.3, .14), 0xa5161f, { x: s * .65, y: -1.15, rz: s * .42 }),
      ]), part(ball(.45, 1), 0xd93540, { z: .12 })]
    twigs.push(...bow.map(m => m.translate(0, 8.9, 26.6).rotateY(i * Math.PI / 2 + (i % 2 ? .35 : 0))))
  }
  g.add(mesh(merge(twigs), mats.garland))

  // the key that winds it up, on the right
  const key = new THREE.Group()
  key.add(mesh(merge([
    part(new THREE.CylinderGeometry(1.2, 1.35, .5, 16).rotateZ(Math.PI / 2), BRASS2, { x: .2 }),
    part(new THREE.CylinderGeometry(.34, .34, 2.6, 10).rotateZ(Math.PI / 2), BRASS, { x: 1.5 }),
    ...[-1, 1].map(s => part(new THREE.TorusGeometry(.82, .27, 8, 18).rotateY(Math.PI / 2), BRASS, { x: 3.1, z: s * 1, sy: .92 })),
    part(ball(.5, 1), BRASS, { x: 2.9 }),
  ]), mats.brass))
  key.position.set(26.4, 5, 0); key.rotation.x = .5
  g.add(key)
  g.scale.setScalar(FOOT_S)
  return { group: g, bulbs: merge(bulbs).scale(FOOT_S, FOOT_S, FOOT_S) }
}

// ---------- inside ----------
const onFloor = (parts, x, z, a = 0, dy = 0, s = 1) => parts.map(m => m.scale(s, s, s).rotateY(a).translate(x, FLOOR + groundIn(x, z) + dy, z))

// the snowy ground, bluer in the hollows, with the ice on the pond, and packed against the glass down to the neck
function ground() {
  const rings = 44, seg = 120, down = 8, pos = [], col = [], idx = [], c = new THREE.Color(), a = new THREE.Color(SNOW), b = new THREE.Color(0xc3d5e8), ice = new THREE.Color(0x8fbcd4), ice2 = new THREE.Color(0xb7d8e6)
  for (let i = 0; i <= rings + down; i++) for (let j = 0; j < seg; j++) {
    const t = j / seg * Math.PI * 2, R = edgeR(t) - .06, under = Math.max(0, i - rings) / down, d = Math.min(1, i / rings) * R
    let x = Math.cos(t) * d, z = Math.sin(t) * d, y = FLOOR + groundIn(x, z)
    if (under) { y += (FLOOR - .1 - y) * under; const r = glassR(y) - .06; x = Math.cos(t) * r; z = Math.sin(t) * r }
    pos.push(x, y, z)
    const p = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz)
    if (p < 1.02) c.copy(ice).lerp(ice2, .5 + .5 * Math.sin(x * 2.7 + z * 1.7) * Math.cos(z * 3.5))
    else c.copy(a).lerp(b, Math.max(0, .12 + .1 * Math.sin(x * 1.7) * Math.cos(z * 1.9) + under * .5))
    col.push(c.r, c.g, c.b)
    if (i) { const k = (i - 1) * seg + j, l = (i - 1) * seg + (j + 1) % seg; idx.push(k, l, k + seg, l, l + seg, k + seg) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// hoofprints where the moose has walked, pairs of cloven marks pressed into the snow; the hunters' boots from the laavu
function tracks() {
  const p = [], print = (x, z, a, w, l) => p.push(part(new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2), 0x7f9cbd, { x, z, y: FLOOR + groundIn(x, z) + .03, ry: -a, sx: l, sz: w }))
  along(TRACKS, .42).forEach((q, i) => {
    const s = i % 2 ? .17 : -.17, nx = -Math.sin(q.a), nz = Math.cos(q.a)
    for (const k of [-.045, .045]) print(q.x + nx * (s + k), q.z + nz * (s + k), q.a, .04, .11)
  })
  for (const [i, h] of HUNTERS.entries()) along([[LAAVU.x - 1.4 - i, LAAVU.z + 1.8], [FIRE.x - 1.5 + i * 2.6, FIRE.z + .4], [h.x, h.z - .1]], .36).forEach((q, j) => {
    const s = j % 2 ? .1 : -.1
    print(q.x - Math.sin(q.a) * s, q.z + Math.cos(q.a) * s, q.a, .06, .13)
  })
  return p
}

// a laavu, the lean-to of a Finnish forest: a sloping roof of logs on forked poles, open to the front (+z), a bench of
// split logs on spruce twigs inside, firewood stacked beside it and thick snow on the roof
function laavu() {
  const p = [], W = 7.4, D = 5, H = 4.4, sl = Math.atan2(H - .5, D), len = Math.hypot(H - .5, D) + 1.6
  for (const s of [-1, 1]) {
    p.push(limb([s * W / 2, 0, D / 2], [s * W / 2, H + .25, D / 2], .2, .16, LOG[0]), limb([s * W / 2, 0, -D / 2], [s * W / 2, .9, -D / 2], .2, .18, LOG[1]))
    // the closed sides, log on log, each as long as the roof over it lets it be
    for (let i = 0; i < 7; i++) { const y = .28 + i * .5, l = D * (1 - Math.max(0, y - .5) / (H - .4)); if (l > .6) p.push(limb([s * (W / 2 - .1), y, -D / 2 + (D - l) + .1], [s * (W / 2 - .1), y, D / 2 - .15], .22, .22, LOG[i % 3], 6)) }
  }
  p.push(limb([-W / 2 - .6, H + .1, D / 2], [W / 2 + .6, H + .1, D / 2], .17, .17, LOG[2]))
  const roof = m => m.rotateX(-sl).translate(0, H / 2 + .55, .1)
  for (let i = 0; i < 17; i++) p.push(roof(part(new THREE.CylinderGeometry(.24, .24, len, 6).rotateX(Math.PI / 2), LOG[i % 3], { x: -W / 2 - .15 + i * (W + .3) / 16 })))
  p.push(roof(part(new THREE.BoxGeometry(W + .9, .6, len - .3, 8, 1, 5), SNOW, { y: .48 })), roof(part(new THREE.CylinderGeometry(.34, .34, W + .9, 8).rotateZ(Math.PI / 2), SNOW, { y: .42, z: len / 2 - .15 })))
  // icicles along its front edge
  for (let i = 0; i < 11; i++) { const l = .4 + (i * 37 % 10) / 13; p.push(part(new THREE.ConeGeometry(.07, l, 5).rotateX(Math.PI), 0xcfe6f4, { x: -W / 2 + .2 + i * W / 10.6, y: H + .58 - l / 2, z: D / 2 + .95 })) }
  p.push(part(new THREE.BoxGeometry(W - .8, .16, 1.9), 0xb58a5c, { y: .75, z: -.6 }), ...[-1, 1].map(s => limb([s * 2.6, 0, -.6], [s * 2.6, .7, -.6], .24, .24, LOG[1])))
  p.push(part(new THREE.BoxGeometry(2, .12, 1.7), 0x9a2f2a, { x: -1.7, y: .88, z: -.6 }), part(new THREE.CylinderGeometry(.26, .26, 1.6, 8).rotateX(Math.PI / 2), 0x46584a, { x: 1.9, y: 1.08, z: -.6 }))
  // the firewood: round logs end on, under their own snow
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4 - y; x++) p.push(part(new THREE.CylinderGeometry(.27, .27, 1.7, 8).rotateX(Math.PI / 2), y + x & 1 ? 0xc79a6a : 0xb98a5a, { x: W / 2 + 1.1 + (x + y / 2) * .55, y: .28 + y * .47, z: .9 }))
  p.push(part(ball(.8, 1), SNOW, { x: W / 2 + 1.9, y: 1.55, z: .9, sy: .32, sz: 1.05 }))
  return p
}

// the fire, burned down: a ring of stones, the charred ends of the logs lying in the ash, and a pot of coffee hung over
// it from a leaning pole. Its glowing coals are embers()
function campfire() {
  const p = round(9, (a, i) => part(ball(.36, 0), [0x6e7276, 0x81858a, 0x5d6165][i % 3], { x: Math.cos(a) * 1.35, z: Math.sin(a) * 1.35, y: .12, ry: i, sy: .75 }))
  p.push(part(new THREE.CylinderGeometry(.8, 1.22, .16, 14), 0x57524f, { y: .06 }))
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + .3, at = (d, y) => [Math.cos(a) * d, y, Math.sin(a) * d]
    p.push(limb(at(1.12, .3), at(.72, .27), .14, .13, 0x4a3022, 6), limb(at(.74, .27), at(.36, .24), .135, .09, 0x1d1715, 6))
  }
  p.push(limb([2.5, 0, .5], [-.15, 3, 0], .09, .06, LOG[0], 6), limb([1.35, 0, 1], [1.3, 1.6, .25], .08, .08, LOG[1], 5))
  p.push(part(cyl(.015, .015, 1, 4), 0x222222, { y: 1.95 }), part(cyl(.3, .36, .6, 10), 0x23272a, { y: 1.5 }), part(cyl(.1, .28, .14, 10), 0x2e3337, { y: 2.1 }), limb([.28, 1.75, 0], [.62, 2.05, 0], .07, .045, 0x23272a, 6))
  // logs to sit on
  for (const [x, z, a] of [[-2.9, .6, 1.4], [.2, 3, .1]]) p.push(...[part(new THREE.CylinderGeometry(.36, .36, 2.5, 8).rotateZ(Math.PI / 2), LOG[1], { y: .34 }), part(new THREE.BoxGeometry(2.3, .16, .5), SNOW, { y: .7 })].map(m => m.rotateY(a).translate(x, 0, z)))
  return p
}

// the coals, in their own mesh (they glow): a low heap, some orange, most of them nearly out, and the logs' burning ends
function embers() {
  const r = rng(31), p = []
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4, d = Math.sqrt(i / 54) * .86, hot = r() > d * .75
    p.push(part(ball(r.range(.09, .17), 0), hot ? r.pick([0xff5a12, 0xff7a1e, 0xe23c0c]) : r.pick([0x2a1a15, 0x43180e, 0x6b2410]), { x: Math.cos(a) * d, z: Math.sin(a) * d, y: .15 + (1 - d) * .17, ry: i, rx: i * 2, sy: .8 }))
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; p.push(part(ball(.1, 0), 0xff6a18, { x: Math.cos(a) * .34, z: Math.sin(a) * .34, y: .25 })) }
  return p
}

// the Christmas tree's balls, and its lights as their own geometry: round and round, down from the star
function trimmings() {
  const balls = [], lights = [], { h } = XMAS, rr = .26 * h
  const at = (t, a) => { const d = rr * (1 - t) * .93 + .15; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: h * (.13 + t * .8) } }
  for (let i = 0; i < 46; i++) { const q = at((i + .5) / 46 * .95, i * 2.4); balls.push(part(ball(.2, 1), [RED, 0xe0ac3c, 0xd8dde2][i % 3], q)) }
  for (let i = 0; i < 84; i++) { const t = i / 84 * .97, q = at(t, i * .52); lights.push(part(ball(.11, 1), [0xffe2a0, 0xff5a46, 0xffe2a0, 0x62d08a, 0xffe2a0, 0x6aa8ff][i % 6], { ...q, y: q.y + .2 })) }
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, d = i % 2 ? .62 : 1.5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d) }
  s.closePath()
  lights.push(part(new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .16, bevelSegments: 1 }).translate(0, 0, -.15), 0xffd35a, { y: h * 1.09, sx: .58, sy: .58, sz: .58 }))
  return { balls, lights }
}

// a granite boulder with snow on it
const boulder = (s, i) => [part(ball(s, 1), [0x7b7f84, 0x8c8a88, 0x6c7175][i % 3], { y: s * .35, sy: .75, ry: i }), part(ball(s * .88, 1), SNOW, { y: s * .7, sy: .48, ry: i })]

// the road sign that warns of moose (mooseSign.js): nobody has looked at it
export const SIGN = { x: 1.5, z: 7.3, a: -.12 }

// mats: { wood, brass, garland, plaque, inner, embers, lights } (world/snowglobe.js globeMats)
// Returns the group, with userData: moose and hunters, fire [x, y, z] and xmas [x, y, z] (where the light inside comes
// from). Nothing in it moves but the snow and the fire's glow and sparks (world/snowglobe.js).
export function snowGlobe(mats) {
  const g = new THREE.Group(), f = foot(mats), r = rng(7)
  g.name = 'snowGlobe'
  g.add(f.group)
  const floor = mesh(ground(), mats.inner, { shadow: false })
  g.add(floor)

  const still = [...tracks()]
  const grow = { spruce: t => spruce(t.h, t.r, r, { snow: r.range(.7, 1) }), pine: t => pine(t.h, t.r * 1.15, r), birch: t => birch(t.h, t.r, r) }
  for (const t of plantGlobe()) still.push(...onFloor(grow[t.kind](t), t.x, t.z, r() * 6, -.15))
  const { balls, lights } = trimmings()
  still.push(...onFloor([...spruce(XMAS.h, XMAS.h * .26, r, { snow: .35 }), ...balls], XMAS.x, XMAS.z))
  still.push(...onFloor(laavu(), LAAVU.x, LAAVU.z, LAAVU.a, -.12, LAAVU_S), ...onFloor(campfire(), FIRE.x, FIRE.z, 0, 0, FIRE_S))
  for (const [i, [x, z, s]] of [[-11.9, 1.8, 1], [-2.4, 8.2, .45], [10.6, 3.8, .9], [-11.4, .8, .55], [.8, .4, .8], [9.4, 7.9, .55], [7, 10.2, .4], [-2.8, 12.2, .45]].entries()) still.push(...onFloor(boulder(s, i), x, z))
  // reeds by the ice
  for (let i = 0; i < 16; i++) { const a = 2.6 + i * .11, x = POND.x + Math.cos(a) * POND.rx * 1.04, z = POND.z + Math.sin(a) * POND.rz * 1.04; still.push(...onFloor([limb([0, 0, 0], [.1, 1.2 + (i % 4) * .25, .06], .035, .03, 0xb79a5e, 4), part(cyl(.07, .07, .34, 5), 0x6a4526, { x: .1, y: 1.15 + (i % 4) * .25, z: .06 })], x, z, 0, 0, .8)) }
  g.add(mesh(merge(still), mats.inner))
  g.add(mesh(merge(onFloor(embers(), FIRE.x, FIRE.z, 0, 0, FIRE_S)), mats.embers, { shadow: false, receive: false }))
  const [lx, ly, lz] = [XMAS.x, FLOOR + groundIn(XMAS.x, XMAS.z), XMAS.z]
  g.add(mesh(merge([f.bulbs, ...lights.map(m => m.translate(lx, ly, lz))]), mats.lights, { shadow: false, receive: false }))

  const stand = (o, { x, z, a }, s = 1) => { o.position.set(x, FLOOR + groundIn(x, z) - .03, z); o.rotation.y = a; o.scale.setScalar(s); g.add(o); return o }
  const m = stand(moose(mats.inner), MOOSE, HUMAN_SCALE)
  const hs = HUNTERS.map((h, i) => stand(hunter(i, h.pose, mats.inner), h, HUMAN_SCALE))
  stand(mesh(merge(mooseSign()), mats.inner), SIGN, HUMAN_SCALE)
  Object.assign(g.userData, { moose: m, hunters: hs, fire: [FIRE.x, FLOOR + groundIn(FIRE.x, FIRE.z) + .3 * FIRE_S, FIRE.z], xmas: [lx, ly + XMAS.h * .5, lz] })
  return g
}
export { plaqueTexture }
