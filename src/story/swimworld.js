// Sista simmaren as it is seen: what the mission puts into the simhall (world/bath/bathworld.js mission:) and how its games are
// drawn there. The rules are swim.js and swimgames.js. Loaded with the simhall, on the way there.
//
// Every kind of thing is one instanced mesh, so a room full of them costs a few draw calls, and only the room the player
// is in has any.
import * as THREE from 'three/webgpu'
import { attribute, float, normalView, normalWorld, positionLocal, texture, uniform, uv, vec3, vec4 } from 'three/tsl'
import { box, cone, cyl, merge, part } from '../world/kit.js'
import { BATHER, MAZE, ROOM_IDS, floorAt, slideAt, stepBather } from '../world/bath/bathplan.js'
import { SLIDE_LAUNCH_TIME, slideLaunch } from '../world/bath/bathanim.js'
import { NIGHT_T } from '../world/daytime.js'
import { daylight } from '../world/sky.js'
import { CLOCK, SHUTTERS, TIME, createSwim, playerOf, shutAt } from './swim.js'
import { WRONG } from './swimgames.js'

const { PI, sin, cos, abs, min, max, hypot, atan2 } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const MOST = 48, WHITE = 0xffffff, SKIN = 0xe9b890

// ---------- the things ----------
// each looks along +z, standing on y 0 (or round it, if it floats); white parts take the thing's colour
const tube = (r, w, seg = 28) => new THREE.TorusGeometry(r, w, 8, seg)
const sphere = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b)
export const KINDS = {
  orb: () => [part(sphere(1), WHITE)],
  star: () => [part(new THREE.OctahedronGeometry(.16), WHITE), part(new THREE.OctahedronGeometry(.1), WHITE, { sy: 3 }), part(new THREE.OctahedronGeometry(.1), WHITE, { sx: 3 }), part(new THREE.OctahedronGeometry(.1), WHITE, { sz: 3 })],
  line: () => [part(new THREE.CylinderGeometry(.018, .018, 1, 5).rotateX(PI / 2).translate(0, 0, .5), WHITE)],
  drain: () => [part(tube(.95, .05).rotateX(PI / 2), WHITE), part(new THREE.CircleGeometry(.9, 28).rotateX(-PI / 2), WHITE), ...[0, 1, 2, 3].map(i => part(box(1.7, .02, .07), 0xb8a878, { y: .01, ry: i * PI / 4 }))],
  // the light that stands over a drain, up through the water
  beam: () => [part(new THREE.CylinderGeometry(1.15, .85, 6, 24, 1, true).translate(0, 3, 0), WHITE)],
  hoop: () => [part(tube(1, .06), WHITE)],
  tube: () => [part(cyl(.11, .11, 3.2, 10), WHITE), part(cyl(.2, .2, .12, 10), 0x8890a0)],
  strip: () => [part(box(.18, .015, 4.3), WHITE)],
  plate: () => [part(cyl(.17, .1, .03, 20), WHITE)],
  bubble: () => [part(sphere(.42, 18, 12), WHITE)],
  petal: () => [part(new THREE.CircleGeometry(.075, 5), WHITE), part(new THREE.CircleGeometry(.075, 5).rotateY(PI), WHITE)],
  foot: () => [part(sphere(.075, 10, 6), WHITE, { sy: .12, sz: 1.5 }), part(sphere(.06, 10, 6), WHITE, { z: -.13, sy: .14, sz: 1.2 }), ...[0, 1, 2, 3, 4].map(i => part(sphere(.02 - i * .002, 8, 5), WHITE, { x: .055 - i * .028, z: .135 - i * .012, sy: .4 }))],
  goggles: () => [...[-1, 1].flatMap(e => [part(tube(.05, .014, 16), WHITE, { x: e * .065 }), part(new THREE.CircleGeometry(.05, 16), 0x9fd8ea, { x: e * .065 })]), part(tube(.13, .009, 20).rotateX(PI / 2), 0x20242a, { z: -.12 })],
  ring: () => [part(tube(.09, .018, 24), WHITE), part(new THREE.OctahedronGeometry(.045), 0xe8f8ff, { y: .13 })],
  duck: () => [
    part(sphere(.13, 16, 12), WHITE, { y: .1, sz: 1.3, sy: .85 }), part(cone(.07, .12, 10), WHITE, { y: .11, z: -.17, rx: -1.1 }), part(sphere(.085, 14, 10), WHITE, { y: .255, z: .08 }),
    part(sphere(.045, 10, 8), 0xf28a1c, { y: .235, z: .165, sy: .45 }), ...[-1, 1].flatMap(e => [part(sphere(.014, 8, 6), 0x15181a, { x: e * .042, y: .285, z: .145 }), part(sphere(.075, 10, 8), WHITE, { x: e * .105, y: .12, z: -.02, sx: .35, sy: .7, sz: 1.2 })]),
  ],
  frog: () => [
    part(sphere(.12, 14, 10), WHITE, { y: .09, sy: .7, sz: 1.15 }), part(sphere(.085, 12, 9), WHITE, { y: .14, z: .1, sy: .7 }), part(sphere(.08, 10, 8), 0xe8efc0, { y: .085, z: .09, sy: .7 }),
    ...[-1, 1].flatMap(e => [part(sphere(.032, 10, 8), WHITE, { x: e * .05, y: .205, z: .12 }), part(sphere(.018, 8, 6), 0x15181a, { x: e * .056, y: .212, z: .142 }), part(sphere(.055, 10, 8), WHITE, { x: e * .115, y: .06, z: -.05, sz: 1.6 }), part(box(.05, .015, .1), WHITE, { x: e * .1, z: .12, ry: e * .4 })]),
  ],
  lantern: () => [part(box(.34, .03, .34), 0x7a5a3a), part(cyl(.13, .1, .26, 6), WHITE, { y: .03 }), part(cyl(.14, .14, .02, 6), 0x7a5a3a, { y: .29 })],
  // a small wooden door in its frame, with a lamp over it
  door: () => [part(box(.72, 1.5, .1), WHITE), part(box(.9, .1, .16), 0xf4efe2, { y: 1.5 }), ...[-1, 1].map(e => part(box(.09, 1.5, .16), 0xf4efe2, { x: e * .4 })), part(sphere(.04, 10, 8), 0xe4b45c, { x: .24, y: .72, z: .07 }), part(sphere(.07, 10, 8), 0xfff2b8, { y: 1.72, z: .06 }), part(box(.36, .36, .02), 0xfff2c0, { y: .95, z: .05 })],
  hatch: () => [part(box(1.1, .06, 1.1), 0x6a4a2c, { z: -.55 }), part(tube(.09, .02, 14), 0xe4b45c, { y: .1, z: -.9 })],
  glow: () => [part(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-PI / 2), WHITE)],
  whale: () => {
    const body = sphere(1, 26, 16), P = body.attributes.position
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = z < 0 ? (1 + z) ** .7 * .92 + .08 : 1 - z ** 4 * .25; P.setXYZ(i, P.getX(i) * .62 * k, P.getY(i) * .5 * k + (z < 0 ? -z * z * .12 : 0), z * 2.3) }
    body.computeVertexNormals()
    return [part(body, WHITE), part(sphere(.5, 18, 10), 0xe6eef2, { y: -.2, z: .7, sy: .62, sz: 2.4 }), ...[-1, 1].flatMap(e => [part(sphere(.5, 12, 8), WHITE, { x: e * .85, y: -.22, z: .55, sy: .1, sz: .42, ry: e * .5, rz: e * -.35 }), part(sphere(.42, 12, 8), WHITE, { x: e * .32, y: -.1, z: -2.42, sy: .1, sz: .5, ry: e * -.5 }), part(sphere(.045, 10, 8), 0x101418, { x: e * .54, y: -.06, z: 1.42 })])]
  },
  // face down, calm, in trunks and a cap; its arms are their own
  swimmer: () => [
    part(sphere(.2, 14, 10), SKIN, { z: .28, sx: 1.05, sy: .62, sz: 1.6 }), part(sphere(.17, 12, 9), 0x1c3f7a, { z: -.12, sy: .62, sz: 1.15 }), part(sphere(.115, 14, 10), SKIN, { z: .72, y: -.02, sz: 1.15 }), part(sphere(.122, 14, 8), WHITE, { z: .725, y: .015, sz: 1.12, sy: .9 }),
    ...[-1, 1].flatMap(e => [part(new THREE.CapsuleGeometry(.068, .75, 4, 9).rotateX(PI / 2), SKIN, { x: e * .1, y: -.03, z: -.66 }), part(sphere(.05, 8, 6), SKIN, { x: e * .1, y: -.05, z: -1.16, sz: 1.9, sy: .5 })]),
  ],
  arm: () => [part(new THREE.CapsuleGeometry(.045, .56, 4, 8).rotateX(PI / 2), SKIN, { z: .3 }), part(sphere(.05, 8, 6), SKIN, { z: .66, sy: .4, sz: 1.5 })],
}

// ---------- what is written ----------
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const FONT = 'Rubik, "Segoe UI", Arial, sans-serif'
function face(g, w, time) {
  const [h, m] = time.split('.').map(Number), c = w / 2, hand = (a, l, b, col) => { g.strokeStyle = col; g.lineWidth = b; g.beginPath(); g.moveTo(c - sin(a) * l * .18, c + cos(a) * l * .18); g.lineTo(c + sin(a) * l, c - cos(a) * l); g.stroke() }
  g.fillStyle = '#17363f'; g.fillRect(0, 0, w, w); g.fillStyle = '#fbfaf2'; g.beginPath(); g.arc(c, c, c * .93, 0, 7); g.fill(); g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17363f'
  for (let i = 0; i < 60; i++) { const a = i / 30 * PI, r = i % 5 ? .85 : .8; g.lineWidth = i % 5 ? w * .006 : w * .018; g.strokeStyle = '#17363f'; g.beginPath(); g.moveTo(c + sin(a) * c * r, c - cos(a) * c * r); g.lineTo(c + sin(a) * c * .89, c - cos(a) * c * .89); g.stroke() }
  g.font = `700 ${w * .095}px ${FONT}`; for (let i = 1; i <= 12; i++) { const a = i / 6 * PI; g.fillText(i, c + sin(a) * c * .66, c - cos(a) * c * .66 + w * .006) }
  g.font = `600 ${w * .04}px ${FONT}`; g.fillText('BORGÅ SIMHALL', c, c * 1.3)
  hand((h % 12 + m / 60) / 6 * PI, c * .46, w * .038, '#17363f'); hand(m / 30 * PI, c * .74, w * .026, '#17363f'); g.fillStyle = '#d9392f'; g.beginPath(); g.arc(c, c, w * .03, 0, 7); g.fill()
}
// the maze's plan, with its flag in the wrong place. dot alone: the one in the room that is on no map
function plan(g, w, h, alone) {
  g.fillStyle = '#f7f2e5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0f8a93'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17363f'; g.font = `700 44px ${FONT}`; g.fillText(alone ? 'RUM 34' : 'KAKELLABYRINTEN', w / 2, 54, w - 60)
  const k = (w - 90) / 34.8, X = x => 45 + (x + 122) * k, Z = z => 96 + (z + 62) * k, C = 5.8
  if (!alone) {
    g.lineWidth = 7; g.strokeStyle = '#17363f'; g.strokeRect(X(-122), Z(-62), 34.8 * k, 34.8 * k)
    const wall = (x, z, up, door) => { const L = (a, b) => { g.beginPath(); if (up) { g.moveTo(X(x), Z(z + a)); g.lineTo(X(x), Z(z + b)) } else { g.moveTo(X(x + a), Z(z)); g.lineTo(X(x + b), Z(z)) } g.stroke() }; if (door) { L(-C / 2, -1.2); L(1.2, C / 2) } else L(-C / 2, C / 2) }
    MAZE.a.forEach((r, j) => [...r].forEach((v, i) => wall(-122 + C * (i + 1), -62 + C * (j + .5), true, v === '1'))); MAZE.b.forEach((r, j) => [...r].forEach((v, i) => wall(-122 + C * (i + .5), -62 + C * (j + 1), false, v === '1')))
  }
  const x = alone ? w / 2 : X(WRONG.x), z = alone ? h / 2 : Z(WRONG.z)
  g.fillStyle = '#d9392f'; g.beginPath(); g.arc(x, z, 15, 0, 7); g.fill(); g.font = `700 30px ${FONT}`; g.lineWidth = 9; g.strokeStyle = '#f7f2e5'; g.strokeText('DU ÄR HÄR', x, z + 38); g.fillText('DU ÄR HÄR', x, z + 38)
}

// ---------- the room on no map ----------
export const VOID = { y: -60, r: 3.4 }
function room34() {
  const T = 0xf2ead8, G = 0x2f8f94, R = VOID.r, out = [part(box(R * 2, .1, R * 2), 0xcfe6e2, { y: -.1 }), part(box(R * 2, .1, R * 2), 0xfffaf0, { y: 3 })]
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, x = sin(a) * R, z = cos(a) * R; out.push(part(box(R * 2, 3, .1), T, { x, z, ry: a }), part(box(R * 2, .12, .14), G, { x: x * .985, z: z * .985, ry: a })) }
  // (tiles' joints, a bench with a towel, one shoe locker and the door)
  for (let i = -5; i <= 5; i++) out.push(part(box(.012, .004, R * 2), 0x9fc4c0, { x: i * .6 }), part(box(R * 2, .004, .012), 0x9fc4c0, { z: i * .6 }))
  out.push(part(box(1.8, .06, .42), 0xc49763, { x: -1.4, y: .42, z: -2.9 }), ...[-.7, .7].map(e => part(box(.06, .42, .36), 0x8a949a, { x: -1.4 + e, z: -2.9 })), part(box(.5, .07, .34), 0x2f62b8, { x: -1.7, y: .48, z: -2.9 }), part(box(.95, 2.1, .08), 0x0f8a93, { z: R - .08 }), part(sphere(.05, 10, 8), 0xe4b45c, { x: .34, y: 1.02, z: R - .15 }))
  return merge(out)
}

// kept: the mission's saved part. hooks: line([who, text]), note({ title, text }), ask(question, answers, then, never), task(t or null),
// overlay(colour, alpha), changed() (to be saved), clear(game, n)
export function createSwimWorld(kept, hooks) {
  let ctx = null, tod = null, day = null, moved = null, ride = null, inVoid = null, lift = 0, told = 0, shown = '', raised = 0, t = 0, shade = '', roll = 0, animRoll = 0, eye = 1
  const p = {}, list = [], meshes = {}, own = [], group = new THREE.Group(), out = {}
  const launch = { active: false, t: 0, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, lip: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 } }
  group.name = 'mission'
  const swim = createSwim(kept, {
    reduce: !!hooks.reduce,
    say: text => { hooks.sound('pling'); hooks.line(['', text]) }, tell: text => hooks.line(['', text]), sound: (...a) => hooks.sound(...a), card: text => hooks.note({ text }), ask: (...a) => hooks.ask(...a),
    warp(at) { moved = at }, lift(dy) { lift += dy },
    ride(points, then) {
      const at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]))
      ride = { points, at, s: 0, v: 3, i: 0, over: then, long: at.at(-1) > 90 }
      if (!hooks.reduce && ctx) {
        const { me } = ctx
        slideAt(0, launch.lip)
        launch.active = true; launch.t = 0
        launch.from.x = p.ex ?? me.x; launch.from.y = p.ey ?? me.y + BATHER.eye; launch.from.z = p.ez ?? me.z; launch.from.yaw = me.yaw; launch.from.pitch = me.pitch
        launch.now.x = launch.from.x; launch.now.y = launch.from.y; launch.now.z = launch.from.z; launch.now.yaw = me.yaw; launch.now.pitch = me.pitch; launch.now.roll = 0
      } else launch.active = false
    },
    void() { inVoid = { x: 0, z: 1.6 }; ctx.me.yaw = 0; ctx.me.pitch = 0 },
    onStep() { hooks.changed() },
    onClear(g, n) { hooks.clear(g, n); hooks.changed() },
  })
  const amb = uniform(.7), one = attribute('shine', 'float'), lit = normalWorld.y.mul(.22).add(normalWorld.x.abs().mul(.07)).add(.72)
  const keep = o => { own.push(o); return o }
  const material = (o = {}) => { const m = keep(new THREE.MeshBasicNodeMaterial({ vertexColors: true, ...o })); m.colorNode = vec4(vec3(lit.mul(amb).add(one.mul(1.5))), 1); return m }
  const solid = material(), clear = material({ transparent: true, depthWrite: false }), both = material({ side: THREE.DoubleSide })
  // (a bubble is seen at its rim)
  clear.opacityNode = float(1).sub(normalWorld.y.abs()).mul(.28).add(.2)
  const beam = material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  beam.opacityNode = float(1).sub(positionLocal.y.div(6)).clamp(0, 1).pow(2).mul(normalView.z.abs().pow(1.5)).mul(.16)
  const paper = map => { const m = keep(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })); m.colorNode = vec4(texture(keep(map), uv()).rgb.mul(amb.mul(.75).add(.25)), 1); return m }
  let clockMap = null, clockCv = null, gates = null
  function clock() { if (!clockCv) return; face(clockCv.getContext('2d'), clockCv.width, TIME); clockMap.needsUpdate = true }

  function instance(kind) {
    const geo = keep(kind === 'map' ? new THREE.PlaneGeometry(1.5, 1.5 * 760 / 700) : merge(KINDS[kind]())), mat = kind === 'map' ? paper(canvas(700, 760, (g, w, h) => plan(g, w, h, false))) : kind === 'bubble' ? clear : kind === 'beam' ? beam : kind === 'drain' || kind === 'petal' ? both : solid
    const m = new THREE.InstancedMesh(geo, mat, MOST)
    geo.setAttribute('shine', new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1)); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.setMatrixAt(0, _m.makeTranslation(0, -90, 0)); m.count = 1; m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = `mission-${kind}`
    if (kind === 'bubble' || kind === 'beam') m.renderOrder = 8
    group.add(m); meshes[kind] = m; m.n = 0
    return m
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color()
  function put(kind, x, y, z, s, c, on, ry = 0, rx = 0, rz = 0, long = s) {
    const m = meshes[kind] ?? instance(kind)
    if (m.n >= MOST) return
    m.setMatrixAt(m.n, _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), kind === 'line' ? _s.set(1, 1, long) : kind === 'foot' ? _s.set(s, abs(s), abs(s)) : _s.set(s, s, s))); m.setColorAt(m.n, _c.setHex(c)); m.geometry.attributes.shine.array[m.n++] = on
  }
  function draw() {
    for (const k in meshes) meshes[k].n = 0
    if (ride) { const n = ride.points.length; if (ride.long) for (let i = ride.i + 2, k = 0; i < n - 6 && k < 26; i++) { if (i % 3) continue; const a = ride.points[i], b = ride.points[i + 1]; k++; put('hoop', a[0], a[1], a[2], 1.5, _c.setHSL(i * .021 % 1, .85, .6).getHex(), .8, atan2(b[0] - a[0], b[2] - a[2]), -atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2]))) } } else if (!inVoid) for (const q of swim.things(list)) {
      const on = q.on ?? 0, s = q.s ?? 1
      if (q.k === 'line') { const a = q.to.x - q.x, b = q.to.y - q.y, c = q.to.z - q.z; put('line', q.x, q.y, q.z, 1, q.c, on, atan2(a, c), -atan2(b, hypot(a, c)), 0, hypot(a, b, c)); continue }
      if (q.k === 'hatch') { put('glow', q.x, q.y + .02, q.z, 1, q.c, on * 1.4); put('hatch', q.x, q.y + .04, q.z + .55, 1, q.c, .05, 0, -q.rx); continue }
      put(q.k, q.x, q.y, q.z, s, q.c, on, q.ry ?? 0, q.flat ? PI / 2 : q.rx ?? 0, q.rz ?? 0)
      if (q.k === 'drain') put('beam', q.x, q.y, q.z, 1, 0xfff0b8, .5)
      // (front crawl, an arm after the other)
      if (q.k === 'swimmer') for (const e of [-1, 1]) { const a = q.ry, u = .19 * e, w = .5, turn = (q.stroke ?? 0) * 2.6 + (e > 0 ? PI : 0); put('arm', q.x + cos(a) * u + sin(a) * w, q.y + .03, q.z - sin(a) * u + cos(a) * w, 1, SKIN, on, a, -turn) }
    }
    for (const k in meshes) { const m = meshes[k]; m.count = max(1, m.n); m.visible = m.n > 0; if (m.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.geometry.attributes.shine.needsUpdate = true } }
  }

  const back = { id: 'ut34', label: 'Gå tillbaka', use() { inVoid = null; hooks.sound('doorShut') } }
  return {
    swim, player: p,
    get alone() { return !!inVoid }, get driving() { return !!(ride || inVoid || swim.flying) },
    // c: { scene, me, env, drop(x, z, size, deep): a ring on the water }
    start(c) {
      ctx = c
      c.scene.add(group)
      for (const k of [...Object.keys(KINDS), 'map']) instance(k)
      // the clock
      clockCv = document.createElement('canvas'); clockCv.width = clockCv.height = 512; clockMap = new THREE.CanvasTexture(clockCv); clockMap.colorSpace = THREE.SRGBColorSpace; clockMap.anisotropy = 8; clock()
      const dial = new THREE.Mesh(keep(new THREE.CircleGeometry(CLOCK.r, 48).rotateY(-PI / 2).translate(CLOCK.x - .06, CLOCK.y, CLOCK.z)), paper(clockMap))
      const rim = new THREE.Mesh(keep(merge([part(tube(CLOCK.r, .09, 48).rotateY(PI / 2), 0x17363f, { x: CLOCK.x - .06, y: CLOCK.y, z: CLOCK.z })])), keep(new THREE.MeshBasicMaterial({ vertexColors: true })))
      // the doors that open at 06.11
      gates = new THREE.Group(); gates.name = 'gates'
      const slats = [], signs = []
      for (const q of SHUTTERS) {
        const X = q.at === 'x', dir = X ? (q.low === 'hall' ? -1 : 1) : q.low === 'hall' ? -1 : 1, n = Math.ceil(q.h / .16), at = X ? [q.low === 'hall' ? q.lo + .06 : q.hi - .06, q.c] : [q.c, q.low === 'hall' ? q.lo + .06 : q.hi - .06]
        for (let i = 0; i < n; i++) slats.push(part(X ? box(.05, .145, q.w) : box(q.w, .145, .05), i % 2 ? 0xdfe9e8 : 0xcfdcdb, { x: at[0], y: i * .16, z: at[1] }))
        signs.push(new THREE.PlaneGeometry(1.5, .5).rotateY(X ? dir * PI / 2 : dir > 0 ? 0 : PI).translate(at[0] + (X ? dir * .05 : 0), 1.6, at[1] + (X ? 0 : dir * .05)))
      }
      const board = new THREE.BufferGeometry(), pos = signs.flatMap(g => [...g.toNonIndexed().attributes.position.array]), tex = signs.flatMap(g => [...g.toNonIndexed().attributes.uv.array])
      board.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); board.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2))
      const slat = keep(new THREE.MeshBasicNodeMaterial({ vertexColors: true })); slat.colorNode = vec4(vec3(lit.mul(amb)), 1)
      gates.add(new THREE.Mesh(keep(merge(slats)), slat), new THREE.Mesh(keep(board), paper(canvas(384, 128, (g, w, h) => { g.fillStyle = '#17363f'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fbf7ec'; g.font = `700 50px ${FONT}`; g.fillText('ÖPPNAR 06.11', w / 2, h / 2 + 3) }))))
      raised = shutAt(kept.step) ? 0 : 1; gates.visible = !raised
      const lost = new THREE.Group(), mapp = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.5, 1.5 * 760 / 700).translate(0, 1.6, -VOID.r + .08)), paper(canvas(700, 760, (g, w, h) => plan(g, w, h, true))))
      lost.add(new THREE.Mesh(keep(room34()), slat), mapp); lost.position.y = VOID.y; lost.visible = false; lost.name = 'void'
      group.add(dial, rim, gates, lost); group.lost = lost
      const e = new THREE.Vector3(c.me.x, c.me.y + BATHER.eye, c.me.z)
      playerOf(p, c.me, {}, e, 'aula', null, 0)
    },
    spot() { return inVoid ? inVoid.z > VOID.r - 1.5 ? back : null : ride ? null : swim.spot(p) },
    // in the room on no map
    get lost() { return !!inVoid },
    takes: s => swim.takes(s), used: s => swim.used(s),
    blocked: (x, z, y) => swim.blocked(x, z, y),
    // where the player is when legs don't carry them: in the air, or in the room on no map (bathworld.js keep)
    keep: () => ({ fly: swim.keep(), room: inVoid && { ...inVoid } }),
    back(k) { swim.back(k.fly); inVoid = k.room; launch.active = false; animRoll = 0 },
    // the hour of the dream, eased to
    conditions(c, dt) {
      const to = swim.fx.night > .5 ? NIGHT_T : swim.hour
      if (tod === null) tod = to
      const d = ((to - tod + 1.5) % 1 + 1) % 1 - .5
      if (abs(d) > 1e-4 || !day) { tod = ((tod + d * (1 - Math.exp(-dt * 1.4))) % 1 + 1) % 1; day = daylight(tod) }
      out.c ??= {}
      Object.assign(out.c, c, { tod, night: day.night, twilight: day.twilight, sun: day.dir })
      if (swim.fx.winter !== null) { out.c.winterK = swim.fx.winter; out.c.autumn = 1 - swim.fx.winter }
      return out.c
    },
    // the eyes taken where legs don't: down a longer slide, through the air, round the room on no map. Whether it did
    drive(dt, input, eyes) {
      const { me } = ctx
      if (ride) {
        if (launch.active) {
          const prevYaw = launch.now.yaw, prevPitch = launch.now.pitch
          slideLaunch(launch.t += dt, launch.from, launch.lip, launch.now)
          me.yaw += launch.now.yaw - prevYaw; me.pitch = clamp(me.pitch + (launch.now.pitch - prevPitch), -1.5, 1.5)
          eyes.set(launch.now.x, launch.now.y, launch.now.z); roll = launch.now.roll; animRoll = 0
          if (launch.t >= SLIDE_LAUNCH_TIME) { launch.active = false; roll = 0 }
          return true
        }
        const { points: P, at } = ride
        ride.v = min(ride.long && ride.s > 18 ? 23 : 9, ride.v + dt * 7); ride.s += ride.v * dt
        while (ride.i < P.length - 2 && at[ride.i + 1] < ride.s) ride.i++
        const i = ride.i, a = P[i], b = P[i + 1], k = clamp((ride.s - at[i]) / (at[i + 1] - at[i] || 1), 0, 1), n = P[min(P.length - 1, i + 3)]
        eyes.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + .1, a[2] + (b[2] - a[2]) * k)
        const yaw = atan2(eyes.x - n[0], eyes.z - n[2]), d = atan2(sin(yaw - me.yaw), cos(yaw - me.yaw)); me.yaw += d * min(1, dt * 7); me.pitch += (clamp(atan2(n[1] - eyes.y, hypot(n[0] - eyes.x, n[2] - eyes.z)), -.8, .6) - me.pitch) * min(1, dt * 5); roll = clamp(d * .4, -.4, .4)
        if (ride.s >= at.at(-1)) { const { over } = ride; ride = null; roll = 0; over(); this.settle(eyes) }
        return true
      }
      if (inVoid) {
        const go = (input.run ? 4 : 2.6) * dt, s = sin(me.yaw), c = cos(me.yaw), l = hypot(input.f, input.s) || 1, R = VOID.r - .5
        inVoid.x = clamp(inVoid.x + (-s * input.f + c * input.s) / l * go, -R, R); inVoid.z = clamp(inVoid.z + (-c * input.f - s * input.s) / l * go, -R, R)
        eyes.set(inVoid.x, VOID.y + BATHER.eye, inVoid.z)
        animRoll = 0
        return true
      }
      const flew = swim.drive(dt, playerOf(p, me, input, p.ex === undefined ? eyes : _v.set(p.ex, p.ey, p.ez), 'hall', null, dt), eyes)
      if (flew && swim.stepPose.active) {
        me.pitch = clamp(me.pitch + swim.stepPose.dpitch, -1.5, 1.5)
        animRoll = swim.stepPose.roll
      } else animRoll = 0
      return flew
    },
    // where the player has been put
    settle(eyes) {
      const { me, env } = ctx
      if (lift) { me.y += lift; eyes.y += lift; lift = 0 }
      if (!moved) return false
      const q = moved; moved = null
      const floor = floorAt(q.x, q.z, q.y); Object.assign(me, { x: q.x, z: q.z, y: Number.isFinite(floor) ? floor : q.y, yaw: q.yaw ?? me.yaw, pitch: q.deep ? .55 : 0, dive: 0, vy: 0, swim: false, under: false, wade: 0, pool: null })
      if (q.wet) { stepBather(me, {}, 1, env); if (q.deep) { me.dive = .75; stepBather(me, {}, .05, env) } ctx.drop(me.x, me.z, 1.2, .4) }
      eyes.set(me.x, me.y + BATHER.eye + me.lift, me.z)
      return true
    },
    // one frame, the player moved. room: its id; sitting: the seat's
    tick(dt, input, eyes, room, sitting, settling = false) {
      const { me } = ctx, { fx } = swim
      t += dt
      if (!inVoid && !ride) { if (!swim.flying) { animRoll = 0; playerOf(p, me, input, eyes, room, sitting, dt, settling) } else Object.assign(p, { ex: eyes.x, ey: eyes.y, ez: eyes.z }); swim.tick(dt, p); this.settle(eyes) }
      me.pace = fx.pace; me.drift = fx.drift
      const k = 1 - Math.exp(-dt * 2.2)
      if (!ride) roll += ((hooks.reduce ? 0 : fx.roll % (PI * 2)) - roll) * k
      if (roll > PI * 1.5 - .01 && fx.roll % (PI * 2) === 0) roll -= PI * 2
      // (as the dream goes on one gets a little smaller, on foot)
      eye += ((swim.dream ? fx.eye * .88 : 1) - eye) * k
      if (!swim.flying && !ride && !inVoid && !sitting && me.wade < .05) eyes.y -= BATHER.eye * (1 - eye)
      eyes.y += fx.breath ?? 0
      group.lost.visible = !!inVoid
      if (gates.visible) { if (!shutAt(swim.step)) raised = min(1, raised + dt / 3); gates.position.y = raised * raised * 5.2; gates.visible = raised < 1 }
      draw()
      const o = fx.white > 0 ? ['255 255 255', fx.white] : fx.dark > 0 ? ['4 16 14', fx.dark] : fx.mist > 0 ? ['226 236 236', fx.mist * .97] : fx.after > 0 ? ['40 225 140', fx.after * .34] : fx.frost > 0 ? ['196 230 255', fx.frost * .3] : ['0 0 0', 0], key = `${o[0]} ${o[1].toFixed(2)}`
      if (key !== shade) { shade = key; hooks.overlay(o[0], +o[1].toFixed(2)) }
      if ((told -= dt) < 0) { told = .15; const q = ride || inVoid || swim.flying ? null : swim.task(p), s = q ? `${q.id}|${q.status}|${q.done}` : ''; if (s !== shown) { shown = s; hooks.task(q) } }
    },
    get roll() { return roll + animRoll },
    // the lamps take the dream's colours, each room its own, and slowly go round
    light(u, shine, room) {
      amb.value = clamp(.42 + shine * .55, .35, 1.5)
      if (swim.fx.night) u.lamps.value *= 1 - .8 * swim.fx.night
      if (!swim.dream) return
      const hue = kept.tint === null ? (max(0, ROOM_IDS.indexOf(room)) * .137 + t * .006) % 1 : [.58, .13, .92][kept.tint]
      _c.setHSL(hue, .8, .62); const k = .46, m = u.lampLight.value, s = u.skyLight.value; m.r *= 1 - k + _c.r * k * 1.5; m.g *= 1 - k + _c.g * k * 1.5; m.b *= 1 - k + _c.b * k * 1.5; s.r *= 1.1; s.g *= 1.02; s.b *= .94
    },
    dispose() { group.removeFromParent(); for (const m of Object.values(meshes)) m.dispose(); for (const o of own) o.dispose(); hooks.overlay('0 0 0', 0); hooks.task(null) },
  }
}
