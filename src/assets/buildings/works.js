// The buildings of the player's own works and what else has only one of its kind on the map: Kullo åkeri's garage, Box Schakt's
// site office with its fence and stores, Radio Gupi's studio and Googol's dam across Borgå å. Each stands on y = 0 with its
// front to +z, a mesh and its glass (sights.js kit), and its sign.
import * as THREE from 'three/webgpu'
import { box, cone, cyl, gable, part, signMesh } from '../../world/kit.js'
import { rod } from '../nature/hull.js'
import { kit } from './sights.js'

const WHITE = 0xf1eee4, CONCRETE = 0xa9a69c, DARK = 0x2f3336, STEEL = 0x8d979b, IRON = 0x4f5a60, YELLOW = 0xe3a72c, RED = 0xc8402e
const shade = (c, k) => ((c >> 16 & 255) * k << 16) | ((c >> 8 & 255) * k << 8) | (c & 255) * k
// the ribs of a wall of profiled sheet: along a wall w wide whose face is `out` from the middle, facing ry, but where skip(u) says
function ribs({ add }, w, out, y, h, color, ry = 0, step = .8, skip = () => false) {
  const c = Math.cos(ry), s = Math.sin(ry)
  for (let u = -w / 2 + step / 2; u < w / 2; u += step) if (!skip(u)) add(box(.14, h, .05), color, { x: u * c + (out + .01) * s, y, z: -u * s + (out + .01) * c, ry })
}
// a shape seen from inside: its faces the other way round
function inside(geo) {
  const g = geo.toNonIndexed(), P = g.attributes.position.array
  for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const t = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = t }
  g.computeVertexNormals()
  return g
}
// a lamp on a bent arm out from a wall facing +z
const wallLamp = ({ put, glass }, x, y, z) => { put(rod([x, y, z], [x, y + .35, z + .5], .04, DARK), part(cone(.3, .22, 10), DARK, { x, y: y + .24, z: z + .55 })); glass.push(part(cyl(.2, .2, .05, 10), 0xffffff, { x, y: y + .2, z: z + .55 })) }
const bollard = ({ add }, x, z) => { add(cyl(.13, .13, 1, 10), 0xe9b92f, { x, z }); add(cyl(.135, .135, .22, 10), DARK, { x, y: .5, z }) }
// the slopes of a roof as gable() makes it (w along the ridge, d across, h high, over its eaves): its ribs, and rooflights in it
function roofing({ add, glass }, w, d, h, over, y, color, lights = []) {
  const D = d / 2 + over, a = Math.atan2(h, D), L = Math.hypot(h, D)
  for (const s of [-1, 1]) {
    for (let x = -w / 2 - over + .3; x < w / 2 + over; x += 1.1) add(box(.1, .07, L - .1), color, { x, y: y + h / 2, z: s * D / 2, rx: s * a })
    for (const x of lights) { add(box(1.7, .1, L * .5), WHITE, { x, y: y + h / 2 + .02, z: s * D / 2, rx: s * a }); glass.push(part(box(1.45, .12, L * .46), 0xffffff, { x, y: y + h / 2 + .03, z: s * D / 2, rx: s * a })) }
  }
  add(box(w + over * 2, .16, .5), color, { y: y + h - .04 })
}

// Kullo åkeri's garage: 26 by 15, three doors for the tankers in its front, the office in its east end towards the lot
export function garage() {
  const K = kit(), { add, put, b, win, done, glass } = K, W = 26, D = 15, H = 8, BLUE = 0x2f6fb3, F = D / 2, doors = [-8, 0, 8]
  b(CONCRETE, 0, -1.5, 0, W + .3, 2.4, D + .3); b(BLUE, 0, .9, 0, W, H - .9, D)
  const inDoor = u => doors.some(x => Math.abs(u - x) < 3.3)
  ribs(K, W, F, .9, H - .9, shade(BLUE, .86), 0, .8, inDoor); ribs(K, W, F, .9, H - .9, shade(BLUE, .86), Math.PI); ribs(K, D, W / 2, .9, H - .9, shade(BLUE, .86), -Math.PI / 2); ribs(K, D, W / 2, .9, H - .9, shade(BLUE, .86), Math.PI / 2, .8, u => u > -6.2 && u < 5)
  b(WHITE, 0, H - .5, 0, W + .16, .5, D + .16)
  add(gable(W, D, 2.4, .4), 0x5d6468, { y: H }); roofing(K, W, D, 2.4, .4, H, 0x4d5458, [-9.5, -5.5, 5.5, 9.5])
  for (const x of [-7.5, 0, 7.5]) { add(cyl(.45, .45, .7, 12), STEEL, { x, y: H + 2.3 }); add(cone(.65, .35, 12), STEEL, { x, y: H + 3.05 }) }
  for (const z of [-1, 1]) { b(STEEL, 0, H - .12, z * (F + .5), W + .8, .16, .2); for (const x of [-W / 2 + .3, W / 2 - .3]) put(rod([x, H - .1, z * (F + .48)], [x, H - .5, z * (F + .14)], .07, STEEL), rod([x, H - .5, z * (F + .14)], [x, 0, z * (F + .14)], .07, STEEL)) }
  // the doors: sections of plate, a row of panes, a number over each, a lamp between, bollards at their feet
  doors.forEach((x, i) => {
    b(WHITE, x, 0, F + .02, 6.5, 5.95, .16); b(0xb4bcc0, x, .05, F + .06, 5.9, 5.55, .16)
    for (let y = .95; y < 5.4; y += .92) b(0x8f999e, x, y, F + .12, 5.9, .06, .08)
    for (let k = 0; k < 5; k++) { b(DARK, x - 2.3 + k * 1.15, 2.95, F + .13, .98, .66, .06); glass.push(part(box(.86, .54, .08), 0xffffff, { x: x - 2.3 + k * 1.15, y: 3.01, z: F + .14 })) }
    b(WHITE, x, 6.15, F + .06, .9, .9, .1); for (let k = 0; k <= i; k++) b(BLUE, x + (k - i / 2) * .2, 6.33, F + .12, .1, .54, .04)
    for (const s of [-1, 1]) bollard(K, x + s * 3.55, F + .75)
  })
  for (const x of [-4, 4]) wallLamp(K, x, 5.6, F)
  // the office in the end: windows on two floors, the way in under its little roof, and steps
  const E = W / 2, at = (color, z, y, out, w, h, d) => b(color, E + out + d / 2, y, z, d, h, w)
  at(WHITE, .6, .9, 0, 11, 6.2, .08)
  for (const y of [1.6, 4.6]) for (const u of [-5, -3.4, -1.8, 1.4, 3, 4.4]) if (y > 2 || u !== -1.8) win(u, y, E + .06, 1.2, 1.5, Math.PI / 2, { frame: DARK, bars: 0, cross: false })
  at(DARK, 1.8, .55, .1, 1.3, 2.4, .1); glass.push(part(box(.1, 1.3, .8), 0xffffff, { x: E + .2, y: 1.4, z: 1.8 })); at(BLUE, 1.8, 3.1, .05, 2.6, .16, 1.5); at(CONCRETE, 1.8, -.2, 0, 2, .7, 1.3); at(CONCRETE, 1.8, -.2, 1.3, 2, .4, .5)
  for (const u of [-6, -2, 2, 6]) win(u, 5.4, F, 1.7, .9, Math.PI, { frame: DARK, bars: 0, cross: false })
  // tyres in a stack and a rack of barrels on the far side of the doors
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(.42, .2, 8, 16), DARK, { x: -W / 2 - .9, y: .3 + i * .38, z: 5.6, rx: Math.PI / 2 })
  for (let i = 0; i < 4; i++) add(cyl(.32, .32, .95, 12), i % 2 ? RED : 0x2c5a86, { x: -W / 2 - .8, y: .1, z: 3.8 - i * .8 })
  const g = done(), s = signMesh('KULLO ÅKERI', 12, 1.7, { w: 1024, h: 145, bg: '#fff', fg: '#2f6fb3', font: '800 108px Rubik, sans-serif' })
  s.position.set(0, 9.05, F + .52); g.add(s)
  return g
}
// its diesel pump: the tank on its cradle, the pump and its hose on an island
export function dieselPump() {
  const K = kit(), { add, put, b, done } = K
  b(CONCRETE, 0, 0, 0, 1.9, .3, 5); add(cyl(.78, .78, 3, 18), WHITE, { y: 1.35, z: 1.6, rx: -Math.PI / 2 }); add(cyl(.8, .8, .3, 18), 0x2f6fb3, { y: 1.35, z: .3, rx: -Math.PI / 2 })
  for (const z of [-.7, .9]) b(IRON, 0, .3, z, 1.2, .5, .25)
  b(YELLOW, 0, .3, -1.6, .8, 1.7, .6); b(DARK, -.42, 1.3, -1.6, .05, .4, .42); b(WHITE, 0, 2, -1.6, .9, .16, .7); put(rod([-.42, 1.2, -1.85], [-.62, .5, -1.95], .04, DARK), rod([-.62, .5, -1.95], [-.42, 1.05, -2.02], .04, DARK))
  for (const z of [-2.2, 2.2]) for (const x of [-.7, .7]) bollard(K, x, z)
  return done()
}

// Box Schakt's office: barracks on two floors by the gate, stairs up along its front, 7 by 3.2; its front to the yard, -z
export function siteOffice() {
  const K = kit(), { put, b, win, done, glass } = K, W = 7, D = 3.2, H = 2.7, F = -D / 2, COAT = 0xf2b630
  for (const x of [-3, 0, 3]) for (const z of [-1.3, 1.3]) b(CONCRETE, x, -.6, z, .6, .8, .5)
  for (const y of [.2, .2 + H + .12]) {
    b(COAT, 0, y, 0, W, H, D); b(DARK, 0, y - .04, 0, W + .06, .16, D + .06); b(WHITE, 0, y + H - .1, 0, W + .06, .16, D + .06)
    for (const x of [-1, 1]) for (const z of [-1, 1]) b(shade(COAT, .8), x * W / 2, y, z * D / 2, .2, H, .2)
    ribs(K, W, D / 2, y + .15, H - .3, shade(COAT, .9), 0, .5); for (const s of [-1, 1]) ribs(K, D, W / 2, y + .15, H - .3, shade(COAT, .9), s * Math.PI / 2, .5)
    for (const x of [-2.2, .2]) win(-x, y + .95, -F, 1.35, 1.05, Math.PI, { frame: WHITE, cross: false })
    win(0, y + .95, W / 2, 1.1, 1.05, Math.PI / 2, { frame: WHITE, cross: false }); win(1.6, y + .95, D / 2, 1.3, 1.05, 0, { frame: WHITE, cross: false })
    b(DARK, 2.4, y + .08, F - .04, .95, 2.1, .1); glass.push(part(box(.5, .6, .1), 0xffffff, { x: 2.4, y: y + 1.3, z: F - .06 }))
  }
  const R = .2 + H * 2 + .12; b(0x5d6468, 0, R, 0, W + .4, .16, D + .4)
  b(STEEL, -2, R + .16, .4, 1, .6, .8); put(rod([3, R, -1], [3, R + 2, -1], .03, STEEL))
  // the landing and the stairs
  const Y = .2 + H + .08, z = F - .6
  b(STEEL, 1.6, Y, z, 3.4, .08, 1.1); for (const x of [0, 3.2]) put(rod([x, 0, z - .45], [x, Y, z - .45], .05, IRON))
  for (let i = 0; i < 9; i++) b(STEEL, -.25 - i * .3, Y - (i + 1) * Y / 10, z, .3, .05, 1)
  for (const q of [z - .5, z + .5]) put(rod([0, Y, q], [-2.9, .1, q], .05, IRON))
  const rail = [[3.3, z + .5], [3.3, z - .5], [0, z - .5]]
  for (const h of [.55, 1.05]) { put(rod([rail[0][0], Y + h, rail[0][1]], [rail[1][0], Y + h, rail[1][1]], .03, YELLOW), rod([rail[1][0], Y + h, rail[1][1]], [0, Y + h, z - .5], .03, YELLOW), rod([0, Y + h, z - .5], [-2.9, h + .1, z - .5], .03, YELLOW)) }
  for (const x of [3.3, 2.2, 1.1, 0]) put(rod([x, Y, z - .5], [x, Y + 1.05, z - .5], .03, YELLOW)); for (const k of [.5, 1]) put(rod([-2.9 * k, Y + (.1 - Y) * k, z - .5], [-2.9 * k, Y + (.1 - Y) * k + 1.05, z - .5], .03, YELLOW))
  return done()
}
// a length of its fence, l long along x: posts, mesh between two rails and an orange board along its foot
export function fenceParts(l) {
  const n = Math.max(1, Math.round(l / 2.4)), P = [part(box(l, .42, .1), 0xe0663f, { y: .08 }), part(box(l, .06, .06), 0xb9c0c2, { y: 1.62 }), part(box(l, .05, .05), 0xb9c0c2, { y: .56 })]
  for (let i = 0; i <= n; i++) P.push(part(box(.1, 1.75, .1), IRON, { x: -l / 2 + l * i / n }))
  for (let i = 1; i < 5; i++) P.push(part(box(l, .022, .022), 0xc9cfd0, { y: .56 + i * .212 }))
  for (let x = -l / 2 + .4; x < l / 2; x += .4) P.push(part(box(.022, 1.06, .022), 0xc9cfd0, { x, y: .56 }))
  return P
}
// what a contractor keeps in its yard: a tool container with a fuel tank at its end, along x
export function toolStore() {
  const K = kit(), { add, put, b, done } = K, SEA = 0x2f6b78
  b(SEA, 0, .15, 0, 5, 2.4, 2.2); for (const s of [-1, 1]) ribs(K, 5, 1.1, .25, 2.2, shade(SEA, .85), s > 0 ? 0 : Math.PI, .35); b(DARK, 0, 0, 0, 4.6, .15, 2)
  b(shade(SEA, .7), -2.52, .25, 0, .06, 2.2, .06); for (const z of [-.5, .5]) put(rod([-2.56, .3, z], [-2.56, 2.4, z], .03, STEEL))
  add(cyl(.6, .6, 2.1, 16), YELLOW, { x: 3.6, y: 1.1, z: 1.05, rx: -Math.PI / 2 }); for (const z of [-.6, .6]) b(IRON, 3.6, 0, z, 1, .6, .2)
  return done()
}
// and what goes into the ground: plastic pipes in a rack and two stacks of concrete rings, along x
export function pipeStack() {
  const { add, b, done } = kit()
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) add(cyl(.17, .17, 3.4, 10), i % 2 ? 0xd9682f : 0xc55a27, { x: 1.7, y: .28 + r * .3, z: -.36 + (i + r / 2) * .35, rz: Math.PI / 2 })
  for (const x of [-1, 1]) { b(IRON, x, 0, 0, .14, .1, 1.3); for (const z of [-.6, .6]) b(IRON, x, 0, z, .1, 1, .1) }
  for (let i = 0; i < 4; i++) {
    const at = { x: -2.5 - (i % 2) * 1.25, y: Math.floor(i / 2) * .66 }, tube = r => new THREE.CylinderGeometry(r, r, .65, 18, 1, true).translate(0, .325, 0)
    add(tube(.55), CONCRETE, at); add(inside(tube(.44)), 0x7f7c74, at); add(new THREE.RingGeometry(.44, .55, 18).rotateX(-Math.PI / 2), 0xb7b4aa, { ...at, y: at.y + .651 })
  }
  return done()
}

// Radio Gupi's studio: a low wooden house on its slab, a big window with the red lamp over it, dishes and an aerial on the roof
export function gupiStudio() {
  const K = kit(), { add, put, b, win, done, glass } = K, W = 7.6, D = 4, F = D / 2, WOOD = 0xe9e4d6
  b(CONCRETE, 0, -.8, 0, 9.4, 1, 6); b(DARK, 0, .2, 0, W + .06, .3, D + .06); b(WOOD, 0, .5, 0, W, 2.6, D)
  for (const [w, o, ry] of [[W, F, 0], [W, F, Math.PI], [D, W / 2, Math.PI / 2], [D, W / 2, -Math.PI / 2]]) ribs(K, w, o, .5, 2.6, shade(WOOD, .9), ry, .42, u => ry === 0 && (u > -2.5 && u < 3.3))
  b(RED, .5, .5, F + .01, 5.9, 2.6, .06)
  // the studio's window, the desk lamp's light in it, and the door
  b(DARK, 1.6, .95, F + .02, 3.1, 1.75, .12); glass.push(part(box(2.85, 1.5, .12), 0xffffff, { x: 1.6, y: 1.07, z: F + .05 })); b(DARK, 1.6, 1.05, F + .1, .08, 1.55, .06)
  b(0x2f6fb3, -1.55, .25, F + .04, 1.15, 2.25, .1); glass.push(part(box(.4, .9, .1), 0xffffff, { x: -1.55, y: 1.35, z: F + .07 })); b(STEEL, -1.15, 1.25, F + .12, .06, .3, .06)
  b(DARK, .0 - .55, 2.75, F + .1, .8, .26, .16); b(0xe5352a, -.55, 2.79, F + .16, .72, .18, .1)
  b(DARK, -1.55, 2.62, F + .55, 1.8, .1, 1.1); for (const x of [-2.35, -.75]) put(rod([x, 2.62, F + 1], [x, 1.9, F + .05], .03, DARK)); b(CONCRETE, -1.55, 0, F + .5, 1.6, .34, .9)
  win(0, 1.2, W / 2, 1.2, 1, Math.PI / 2, { frame: DARK, cross: false }); win(-1.4, 1.2, F, 1.4, 1, Math.PI, { frame: DARK, cross: false }); win(1.6, 1.2, F, 1.4, 1, Math.PI, { frame: DARK, cross: false })
  b(DARK, 0, 3.1, 0, W + .7, .16, D + .7); b(STEEL, 0, 3.26, 0, W + .76, .1, D + .76)
  // on the roof: where the cable comes in, two dishes, the cooler, a whip aerial with its stays
  b(IRON, 3, 3.3, -1.4, .6, .5, .6)
  for (const [x, z, r, a] of [[-2.7, -.8, .75, .7], [1.2, -1, .5, -.6]]) {
    const bowl = () => new THREE.SphereGeometry(r * 1.4, 18, 5, 0, Math.PI * 2, 0, .75).translate(0, -r * 1.4, 0).rotateX(-Math.PI / 2.6)
    put(rod([x, 3.3, z], [x, 4.1, z], .06, STEEL)); add(bowl(), 0xc9c6bb, { x, y: 4.2, z, ry: a }); add(inside(bowl()), WHITE, { x, y: 4.2, z, ry: a })
  }
  b(STEEL, -.6, 3.36, -1, 1.2, .7, .9); add(cyl(.32, .32, .06, 14), DARK, { x: -.6, y: 4.06, z: -1 })
  put(rod([2.9, 3.3, .6], [2.9, 6.6, .6], .045, STEEL)); for (const y of [5.4, 6]) b(STEEL, 2.9, y, .6, .9, .04, .04); for (const [x, z] of [[1.6, 1.7], [3.9, 1.7], [2.9, -1.2]]) put(rod([2.9, 5.2, .6], [x, 3.36, z], .012, DARK))
  // a bench by the wall and the post
  b(0x8a5f38, -3.1, .55, F + .5, 1.1, .08, .42); for (const x of [-3.5, -2.7]) b(DARK, x, .2, F + .5, .08, .36, .36)
  const g = done(), s = signMesh('RADIO GUPI', 5.2, 1, { w: 512, h: 98, bg: '#d23b2c', fg: '#fff', font: '800 60px Rubik, sans-serif', double: true })
  s.position.set(.6, 3.95, F + .3); g.add(s)
  return g
}

// Googol's dam: 26 across the river, from 3 under its ground to 4 over it: piers with three gates between them, the road on
// top with its railing, the hoists over the gates and the machine house at one end
export function dam() {
  const K = kit(), { add, put, b, win, done, glass } = K, C1 = 0xa7a7a0, C2 = 0x8f8f89, C3 = 0xb9b8b0
  const gates = [-6.4, 0, 6.4], G = 4.2
  // the wall either side of the gates, sloping out at its foot downstream (+z)
  const wall = (x0, x1) => { const s = new THREE.Shape([[-1.7, -3], [3.4, -3], [1.5, 2.2], [1.5, 3.7], [-1.7, 3.7]].map(p => new THREE.Vector2(...p))); add(new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }).rotateY(-Math.PI / 2).toNonIndexed(), C1, { x: x1, sz: 1 }) }
  wall(-13, gates[0] - G / 2); wall(gates[2] + G / 2, 13)
  for (const x of [-13, 13]) b(C2, x, -3, .4, 1.4, 7.2, 5)
  for (const x of [gates[0] - G / 2, gates[0] + G / 2 + .1, gates[2] - G / 2 - .1, gates[2] + G / 2]) { b(C2, x, -3, .5, 1, 7, 5.4); add(cyl(.5, .5, 7, 12), C2, { x, y: -3, z: 3.2 }); add(cyl(.5, .5, 7, 12), C2, { x, y: -3, z: -2.2 }) }
  for (const x of gates) {
    // (a gate with its ribs, the water shooting from under it over the apron, and its hoist)
    b(0x3f6f96, x, -.9, -.6, G - .9, 3.6, .25); for (const y of [-.4, .7, 1.8]) b(0x335b7c, x, y, -.42, G - .9, .2, .2); b(C2, x, -3, 1.4, G - .9, 1.2, 3.8)
    b(0xe8f3f6, x, -1.75, 1.2, G - 1, .5, 3.4, { rx: .12 }); b(0xffffff, x, -1.7, 3.3, G - .8, .5, .9)
    for (const s of [-1, 1]) b(IRON, x + s * 1.4, 4, -.6, .2, 2.6, .2); b(IRON, x, 6.5, -.6, 3.2, .25, .5); add(cyl(.3, .3, 1.1, 12), YELLOW, { x: x - .55, y: 6.9, z: -.6, rz: -Math.PI / 2 }); for (const s of [-.9, .9]) put(rod([x + s, 6.6, -.6], [x + s, 2.6, -.6], .035, DARK))
  }
  // the way over it, lamps and railings
  b(C3, 0, 3.7, .1, 27.4, .45, 3.7); for (const z of [-1.65, 1.85]) { for (const y of [.55, 1.05]) put(rod([-13.6, 4.15 + y, z], [13.6, 4.15 + y, z], .035, STEEL)); for (let x = -13.6; x <= 13.7; x += 1.36) put(rod([x, 4.15, z], [x, 5.2, z], .035, STEEL)) }
  for (const x of [-9.7, -3.2, 3.2, 9.7]) { put(rod([x, 4.15, 1.7], [x, 7.2, 1.7], .055, IRON), rod([x, 7.2, 1.7], [x, 7.35, .9], .045, IRON)); glass.push(part(box(.24, .06, .5), 0xffffff, { x, y: 7.27, z: .95 })) }
  // the machine house, its transformer beside it
  b(C3, -11, 4.1, .1, 3.4, 2.7, 3); b(DARK, -11, 6.8, .1, 3.8, .2, 3.4); win(-11, 5, 1.6, 1.8, 1.1, 0, { frame: DARK, cross: false }); b(0x3b4a55, -9.28, 4.15, -.4, .06, 2, 1)
  const g = done(), s = signMesh('GOOGOL', 4.6, .9, { w: 512, h: 100, bg: '#b9b8b0', fg: '#4a5055', font: '800 74px Rubik, sans-serif' })
  s.position.set(10.4, 2.75, 1.56); g.add(s)
  return g
}
