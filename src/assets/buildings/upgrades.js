// What stands on the map for each of the Tycoon menu's upgrades that isn't a building itself (src/tycoon/game.js PROJECTS: a
// hay press, a coffee cart, a sauna): one small place each, by its project's id, put down by the player
// (src/world/placedthings.js). Each stands on y = 0 on a slab of its own, its front to +z, within its size in
// src/tycoon/placed.js KINDS: a mesh, its glass and a sign at most.
import * as THREE from 'three/webgpu'
import { ball, box, cone, cyl, gable, part, signMesh } from '../../world/kit.js'
import { rod } from '../nature/hull.js'
import { kit } from './sights.js'

const WHITE = 0xf1eee4, CONCRETE = 0xa9a69c, GRAVEL = 0x9b9384, ASPHALT = 0x55595b, DARK = 0x2f3336, STEEL = 0x8d979b, RED = 0xb23a2c, WOOD = 0x8a5f3a, TAR = 0x5b4030, GREEN = 0x3f7d4a, BLUE = 0x2f6fb3, YELLOW = 0xe3b43a, HAY = 0xd8b65a, TIN = 0x5d6468, GOLD = 0xe2b43c
const SUNK = .9
// the slab a place stands on, a little over the ground and deep enough for a slope
const slab = (K, w, d, color = GRAVEL) => K.b(color, 0, -SUNK, 0, w, SUNK + .12, d)
const sign = (g, text, w, h, [x, y, z], o = {}) => {
  const s = signMesh(text, w, h, { w: Math.round(w / h * 96), h: 96, bg: '#fbfaf4', fg: '#26302b', font: '800 56px Rubik, sans-serif', ...o })
  s.position.set(x, y, z); if (o.ry) s.rotation.y = o.ry
  g.add(s)
  return g
}
// a shed: walls w × d, h high, its roof's ridge along x
function shed({ b, add }, x, z, w, d, h, color, roof = TIN, rise = 1.5) {
  b(CONCRETE, x, -SUNK, z, w + .2, SUNK + .3, d + .2); b(color, x, .3, z, w, h - .3, d)
  add(gable(w, d, rise, .35), roof, { x, y: h, z })
  for (const u of [-1, 1]) for (const v of [-1, 1]) b(WHITE, x + u * w / 2, .3, z + v * d / 2, .22, h - .3, .22)
}
const wheel = ({ add }, x, y, z, r = .45) => { add(cyl(r, r, .3, 14), DARK, { x, y, z: z - .15, rx: Math.PI / 2 }); add(cyl(r * .5, r * .5, .34, 10), STEEL, { x, y, z: z - .17, rx: Math.PI / 2 }) }
const bale = ({ add }, x, y, z, ry = 0) => add(cyl(.75, .75, 1.3, 16), HAY, { x, y: y + .75, z, rz: Math.PI / 2, ry })
const man = ({ add }, x, z, coat, y = .12) => { add(box(.36, .8, .26), 0x2b333c, { x, y, z }); add(box(.46, .7, .3), coat, { x, y: y + .8, z }); add(ball(.17, 1), 0xe2b48c, { x, y: y + 1.68, z }) }
const umbrella = ({ add }, x, z, color) => { add(cyl(.05, .05, 2.5, 6), WHITE, { x, z }); add(cone(1.5, .6, 10), color, { x, y: 2.2, z }); add(cyl(.6, .6, .08, 12), WHITE, { x, y: .95, z }) }

const MAKE = {
  // the hydraulic hay press: a frame, its ram, a bale under it and the finished ones
  p_press() {
    const K = kit(), { b, add, done } = K
    slab(K, 9, 7)
    for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) b(RED, x - 1.2, .12, z, .35, 4.2, .35)
    b(RED, -1.2, 4.3, 0, 3.6, .5, 2.6); b(TIN, -1.2, .12, 0, 3.4, .5, 2.4); b(HAY, -1.2, .62, 0, 2.3, 1, 1.7); b(DARK, -1.2, 1.62, 0, 2.6, .28, 2)
    add(cyl(.28, .28, 2.5, 12), STEEL, { x: -1.2, y: 1.9 }); add(cyl(.55, .55, .9, 14), DARK, { x: -1.2, y: 4.5 })
    b(GREEN, -3.6, .12, -1.5, 1, 1.4, 1.6); for (const z of [-2.2, -.6, 1]) b(HAY, 2.4, .12, z, 2.1, 1, 1.4)
    b(HAY, 2.4, 1.12, -1.4, 2.1, 1, 1.4); b(HAY, 2.4, 1.12, .2, 2.1, 1, 1.4)
    return done()
  },
  // the turbo workshop: a shed with two open doors, flames over them and tyres outside
  p_turbo() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 14, 10, CONCRETE); shed(K, 0, -1.2, 12.5, 7, 4.6, 0x9a3b30, TIN, 1.8)
    for (const x of [-3, 3]) { b(DARK, x, .3, 2.32, 4, 3.5, .1); b(WHITE, x, 3.8, 2.36, 4.4, .25, .12) }
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(.5, .24, 8, 16), DARK, { x: 6, y: .35 + i * .44, z: 3.8, rx: Math.PI / 2 })
    add(cyl(.16, .16, 3, 10), STEEL, { x: -5.4, y: 5.2, z: -2 }); add(cyl(.45, .45, 1.1, 14), STEEL, { x: -.1, y: .2, z: 4, rz: .1 })
    for (const u of [-3.4, 0, 3.4]) win(u, 1.6, 4.72, 1.5, 1.1, Math.PI)
    return sign(done(), 'TURBO', 5, 1.1, [0, 4.72, 2.72], { bg: '#26302b', fg: '#f0a13a' })
  },
  // the envelope factory
  p_kuvert() {
    const K = kit(), { b, win, done } = K
    slab(K, 14, 10, CONCRETE); b(0xc9a878, 0, .12, -.8, 12.4, 5, 7.4); b(TIN, 0, 5.1, -.8, 12.8, .3, 7.8)
    for (const u of [-4.6, -2.3, 0, 2.3, 4.6]) { win(u, 3.1, 2.9, 1.5, 1.2); if (u < 4) win(u, 1, 2.9, 1.5, 1.2) }
    b(DARK, 4.6, .12, 2.92, 1.5, 2.4, .1)
    // (an envelope on the roof, its flap a line each way)
    b(0xe9c87e, 0, 5.4, 1.6, 4.6, 2.9, .3); b(WHITE, 0, 6.5, 1.78, 2.5, .16, .05, { rz: 0 })
    K.put(rod([-2.25, 8.2, 1.78], [0, 6.7, 1.78], .07, 0x9c7530), rod([2.25, 8.2, 1.78], [0, 6.7, 1.78], .07, 0x9c7530))
    b(0xd8b070, -5, .12, 3.8, 1.2, .9, 1); b(0xd8b070, -3.6, .12, 3.9, 1.2, .9, 1); b(0xd8b070, -4.3, 1.02, 3.8, 1.2, .9, 1)
    return done()
  },
  // the cheap diesel: two tanks in a tray and a pump
  p_diesel() {
    const K = kit(), { b, add, done } = K
    slab(K, 12, 8, ASPHALT); b(CONCRETE, -1.4, .12, -1.2, 8.4, .5, 4.8)
    for (const z of [-2.3, -.1]) { add(cyl(.95, .95, 6.6, 20), WHITE, { x: 1.9, y: 1.75, z, rz: Math.PI / 2 }); add(cyl(.97, .97, .6, 20), BLUE, { x: -2, y: 1.75, z, rz: Math.PI / 2 }); for (const x of [-3.6, .8]) b(TIN, x, .6, z, .3, .5, 1.5) }
    for (const x of [3.6, 5]) { b(BLUE, x, .12, 1.6, .8, 1.9, .6); b(WHITE, x, 1.3, 1.92, .55, .4, .05) }
    for (const x of [2.4, 5.6]) b(TIN, x, .12, 1.6, .2, 4, .2)
    b(BLUE, 4, 4.1, 1.6, 4.6, .5, 3.8)
    return sign(done(), 'DIESEL', 3, .8, [-2, 1.1, 1.3], { fg: '#2f6fb3' })
  },
  // the lorry workshop: a hall with two high doors, one open on a tractor unit in for service, and tyres outside
  p_verkstad() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 14, 11, ASPHALT); shed(K, 0, -1.8, 12.6, 6.6, 5.4, 0x8fa3ad, TIN, 1.5)
    // (the shut door, its lines and its windows; the open one is a dark hole with a yellow frame)
    b(WHITE, -3.1, .3, 1.52, 4.2, 4.2, .1); for (const y of [1.3, 2.3, 3.3]) b(STEEL, -3.1, y, 1.58, 4.2, .08, .06)
    b(DARK, 3.1, .3, 1.52, 4.2, 4.2, .1); for (const x of [.9, 5.3]) b(YELLOW, x, .3, 1.6, .2, 4.3, .2); b(YELLOW, 3.1, 4.5, 1.6, 4.6, .2, .2)
    // (the tractor unit, its nose out)
    b(DARK, 3.1, .55, 1.9, 1.1, .35, 4.2); b(RED, 3.1, .9, 3, 2.3, 2.4, 1.9); b(DARK, 3.1, 2.05, 3.96, 2, .9, .06); b(WHITE, 3.1, .6, 4, 2.3, .4, .12)
    for (const u of [-1, 1]) for (const z of [1.4, 3]) add(cyl(.5, .5, .35, 14), DARK, { x: 3.1 + u * 1.05 - .175, y: .62, z, rz: -Math.PI / 2 })
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(.5, .24, 8, 16), DARK, { x: -5.9, y: .35 + i * .44, z: 3.4, rx: Math.PI / 2 })
    for (let i = 0; i < 2; i++) add(cyl(.42, .42, 1.1, 14), BLUE, { x: -4.5 + i, y: .12, z: 2.6 })
    man(K, -.4, 3.2, BLUE); for (const u of [-3.4, 0, 3.4]) win(u, 2, 5.12, 1.6, 1.1, Math.PI)
    return sign(done(), 'VERKSTAD', 5, .8, [-3.1, 5, 1.94], { bg: '#26302b', fg: '#f4f2ea' })
  },
  // the silage for Sweden: a silo and white bales on a lorry-deep row
  p_ensilage() {
    const K = kit(), { add, b, done } = K
    slab(K, 16, 10)
    for (const x of [-5.4, -1.4]) { add(cyl(1.75, 1.75, 8.4, 24), x < -3 ? 0x2d5f8a : 0xb9c2c4, { x, z: -1.6 }); add(new THREE.SphereGeometry(1.75, 20, 8, 0, 6.3, 0, 1.57), WHITE, { x, y: 8.4, z: -1.6 }); for (const y of [2.1, 4.2, 6.3]) add(cyl(1.8, 1.8, .12, 24), DARK, { x, y, z: -1.6 }) }
    for (let i = 0; i < 4; i++) add(cyl(.8, .8, 1.35, 16), WHITE, { x: 2 + i * 1.6, y: .9, z: -2.4, rx: Math.PI / 2 }, )
    for (let i = 0; i < 3; i++) add(cyl(.8, .8, 1.35, 16), WHITE, { x: 2.8 + i * 1.6, y: 2.3, z: -2.4, rx: Math.PI / 2 })
    // (the flag on its pole)
    add(cyl(.07, .1, 7, 8), WHITE, { x: 6.6, z: 3.6 }); b(0x2a64a8, 5.5, 5.5, 3.6, 2.1, 1.3, .06); b(YELLOW, 5.85, 5.5, 3.6, .28, 1.3, .08); b(YELLOW, 5.5, 6.02, 3.6, 2.1, .26, .08)
    b(GREEN, -3, .12, 2.8, 4.4, .5, 2); for (const x of [-4.4, -3, -1.6]) bale(K, x, .6, 2.8, Math.PI / 2)
    return done()
  },
  // the rock crusher: hopper, jaws, a belt up and its heap
  p_kross() {
    const K = kit(), { add, b, put, done } = K
    slab(K, 14, 9)
    for (const x of [-4.4, -1.6]) for (const z of [-1, 1]) b(DARK, x, .12, z, .35, 2.4, .35)
    b(YELLOW, -3, 2.3, 0, 3.6, 1.9, 2.6); add(cyl(2.6, 1.2, 1.5, 4), 0xc98f1e, { x: -3, y: 4.2, ry: Math.PI / 4 }); b(DARK, -3, 5.55, 0, 2.6, .15, 2.6)
    add(box(8, .3, 1), DARK, { x: 1.9, y: 2.7, rz: .42 }); for (const x of [.4, 3.6]) put(rod([x, .1, .5], [x, 2.1 + x * .45, .4], .1, YELLOW), rod([x, .1, -.5], [x, 2.1 + x * .45, -.4], .1, YELLOW))
    add(cone(2.1, 2.3, 9), 0x8f8a82, { x: 4.9 }); add(ball(.8, 1), 0x77736b, { x: -5.6, y: .5, z: 2.6 }); add(ball(.6, 1), 0x8f8a82, { x: -4.3, y: .4, z: 3.1 }); b(TIN, -6, .12, -2.6, 1.2, 1.5, 1.6)
    return done()
  },
  // the snow plough contract: two ploughs, a salt shed and marker poles
  p_plog() {
    const K = kit(), { add, b, done } = K
    slab(K, 11, 8, ASPHALT); shed(K, -2.6, -1.4, 5, 4, 3, 0x6d7f8a); b(DARK, -2.6, .3, .62, 3.2, 2.4, .1); add(cone(1.5, 1.4, 9), 0xf4f6f7, { x: 2.6, z: -2.2 })
    for (const x of [1, 4]) { add(new THREE.CylinderGeometry(.85, .85, 2.7, 14, 1, true, .6, 1.9), YELLOW, { x, y: .85, z: 1.3, rz: Math.PI / 2 }); b(DARK, x, .12, 1.6, 2.8, .18, .12); b(DARK, x, .5, .6, .6, .5, 1.1); b(YELLOW, x, .15, 1.72, 2.7, 1.3, .1, { rx: -.3 }) }
    for (let i = 0; i < 5; i++) { add(cyl(.05, .05, 2.2, 6), RED, { x: -4.8 + i * .4, z: 2.9 }); add(cyl(.055, .055, .4, 6), WHITE, { x: -4.8 + i * .4, y: 1.5, z: 2.9 }) }
    return done()
  },
  // the free coffee: a cart under an awning
  p_kaffe() {
    const K = kit(), { b, add, done } = K
    slab(K, 6, 5); b(TAR, -.8, .5, -.4, 2.8, 1.2, 1.5); b(WHITE, -.8, 1.7, -.4, 3, .12, 1.7); for (const x of [-1.8, .2]) wheel(K, x, .5, .42)
    for (const x of [-2.1, .5]) add(cyl(.05, .05, 2.8, 6), WHITE, { x, z: -.4 })
    for (let i = 0; i < 6; i++) b(i % 2 ? WHITE : RED, -2.05 + i * .5, 2.75, -.2, .5, .16, 2.3)
    add(cyl(.3, .3, .7, 12), STEEL, { x: -1.5, y: 1.82, z: -.5 }); for (const x of [-.7, -.4, -.1]) add(cyl(.1, .08, .2, 8), WHITE, { x, y: 1.82, z: -.2 })
    add(cyl(.55, .4, 1, 16), WHITE, { x: -.8, y: 3.1, z: -.4 }); add(cyl(.48, .48, .06, 16), 0x3a2416, { x: -.8, y: 4.08, z: -.4 }); add(new THREE.TorusGeometry(.26, .07, 6, 12), WHITE, { x: -.15, y: 3.6, z: -.4 })
    man(K, -.9, -1.5, GREEN); umbrella(K, 1.9, .9, GREEN)
    return done()
  },
  // the night bus: a shelter with a lit clock-blue board and a moon on it
  p_nattbuss() {
    const K = kit(), { b, add, done, glass } = K
    slab(K, 9, 5, ASPHALT); b(DARK, 0, .12, -1.4, 6, .1, 1.8); b(0x25355c, 0, 2.9, -1.1, 6.4, .25, 2.6); for (const x of [-3, 3]) b(DARK, x, .12, -2, .15, 2.8, .15)
    glass.push(part(box(5.9, 2.2, .08), 0xffffff, { y: .6, z: -2 })); b(WOOD, -.6, .7, -1.5, 3, .12, .6); b(DARK, -.6, .12, -1.5, .2, .6, .5)
    add(cyl(.08, .08, 4.4, 8), STEEL, { x: 3.8, z: .2 }); add(cyl(.75, .75, .14, 20), 0x25355c, { x: 3.8, y: 4.3, z: .13, rx: Math.PI / 2 }); add(ball(.34, 2), 0xf6e6a8, { x: 3.8, y: 4.3, z: .3, sz: .3 })
    man(K, 1.9, -.8, 0x6a4a86)
    return sign(done(), 'NATTBUSS', 3.6, .6, [0, 3.45, .24], { bg: '#25355c', fg: '#f6e6a8' })
  },
  // Ville's taxi stand: a hut, and his taxi's place in front of it
  p_ville() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 10, 7, ASPHALT); shed(K, -2.6, -1.4, 3.6, 3, 2.7, 0xd9b85a, DARK, .9); win(-2.6, 1.2, .12, 1.5, 1); b(DARK, -4, .3, .16, .8, 2, .08)
    for (const x of [-.2, 4.6]) b(WHITE, x, .13, .8, .14, .02, 4); b(WHITE, 2.2, .13, -1.2, 4.9, .02, .14)
    add(cyl(.08, .08, 3.4, 8), DARK, { x: 4.6, z: -2.6 })
    // (the case he takes with him)
    b(TAR, -1, .12, 1.6, 1, .7, .3); b(GOLD, -1, .5, 1.77, .16, .12, .04); add(new THREE.TorusGeometry(.16, .035, 6, 10, Math.PI), DARK, { x: -1, y: .82, z: 1.6 })
    return sign(done(), 'TAXI', 1.9, .8, [4.6, 3.6, -2.55], { bg: '#e9b92f', double: true })
  },
  // the council's rail passes: a ticket booth in first class red
  p_arskort() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 6, 5, CONCRETE); b(0x7a2434, 0, .12, -.6, 3.6, 2.9, 2.6); b(GOLD, 0, 3, -.6, 4, .2, 3); add(cone(2.5, 1.1, 4), 0x5a1a28, { y: 3.2, z: -.6, ry: Math.PI / 4 }); add(ball(.25, 1), GOLD, { y: 4.4, z: -.6 })
    win(0, 1.2, .7, 1.8, 1.2, 0, { frame: GOLD }); b(GOLD, 0, 1, .95, 2.2, .1, .5)
    b(0xa82a3c, 0, .12, 1.6, 1.3, .03, 1.9); for (const x of [-1, 1]) for (const z of [1, 2.3]) { add(cyl(.05, .05, .95, 8), GOLD, { x, z }); add(ball(.1, 1), GOLD, { x, y: 1.1, z }) }
    return done()
  },
  // the hay kiosk
  p_kiosk() {
    const K = kit(), { b, done } = K
    slab(K, 7, 6); shed(K, 0, -1, 4.6, 2.9, 2.9, GREEN, 0x7c4a34, 1.2); b(DARK, 0, 1.3, .48, 3.2, 1.2, .08); b(WHITE, 0, 1.15, .75, 3.6, .1, .7)
    for (let i = 0; i < 7; i++) b(i % 2 ? WHITE : YELLOW, -1.8 + i * .6, 2.55, 1, .6, .1, 1.2, { rx: .2 })
    b(HAY, -2.5, .12, 1.7, 1.3, .7, .9); b(HAY, 2.5, .12, 1.7, 1.3, .7, .9); b(HAY, 2.5, .82, 1.7, 1.1, .6, .8); man(K, -.7, 1.9, BLUE)
    return sign(done(), 'HÖ', 1.8, .9, [0, 3.45, .95], { fg: '#3f7d4a' })
  },
  // the hay AI: a rack in a glass shrine, a bale on top with an antenna
  p_klickai() {
    const K = kit(), { b, add, done, glass } = K
    slab(K, 8, 7, CONCRETE); b(WHITE, 0, .12, 0, 5.2, .5, 4.4); b(DARK, 0, .62, 0, 2.6, 3.2, 1.6)
    for (let i = 0; i < 6; i++) { b(TIN, 0, .85 + i * .48, .82, 2.3, .34, .06); for (let k = 0; k < 4; k++) b([0x4285f4, 0xea4335, 0xfbbc05, 0x34a853][(i + k) % 4], -.9 + k * .22, .98 + i * .48, .86, .12, .1, .05) }
    for (const x of [-1, 1]) for (const z of [-1, 1]) b(STEEL, x * 2.4, .62, z * 2, .14, 3.9, .14); b(STEEL, 0, 4.5, 0, 5.1, .18, 4.3)
    for (const z of [-2, 2]) glass.push(part(box(4.7, 3.8, .06), 0xffffff, { y: .65, z }))
    bale(K, 0, 4.65, 0); add(cyl(.04, .04, 1.4, 6), DARK, { y: 6.1 }); add(ball(.16, 1), 0xea4335, { y: 7.5 })
    return done()
  },
  // the golf trip: a green of one's own, a bunker, the flag and a palm
  p_marbella() {
    const K = kit(), { b, add, put, done } = K
    b(0x6fa04c, 0, -SUNK, 0, 22, SUNK + .08, 16); add(cyl(5.6, 5.8, .1, 30), 0x8cc763, { x: -2.6, y: .08, z: .6, sz: .8 }); add(cyl(2.7, 2.7, .06, 20), 0xe8d7a0, { x: 6, y: .08, z: -3.4, sz: .7 }); add(cyl(3, 3, .05, 22), 0x58a8c9, { x: 6.2, y: .08, z: 4, sz: .8 })
    add(cyl(.28, .28, .02, 12), DARK, { x: -3, y: .19, z: .6 }); add(cyl(.05, .05, 3.4, 6), WHITE, { x: -3, z: .6 }); b(RED, -2.4, 2.7, .6, 1.2, .7, .04)
    for (const [x, z, h] of [[-8.6, -5.4, 5.2], [9.2, .8, 4.4]]) { put(rod([x, 0, z], [x + .5, h, z + .2], .18, WOOD)); for (let k = 0; k < 7; k++) { const t = k / 7 * Math.PI * 2; put(rod([x + .5, h, z + .2], [x + .5 + Math.cos(t) * 1.9, h - .5, z + .2 + Math.sin(t) * 1.9], .14, GREEN)) } }
    b(WHITE, 1.4, .3, 6, 2.2, .5, 1.1); b(WHITE, 1, 1.9, 6, 1.5, .1, 1.2); for (const x of [.4, 1.7]) b(DARK, x, .8, 6, .07, 1.1, 1); for (const x of [.7, 2.1]) wheel(K, x, .32, 6.55, .28)
    man(K, -5.6, 2, 0xe58fa0, .18); man(K, 1, 1.4, 0x9ec7e0, .18); put(rod([-5.3, 1.1, 2.2], [-4.6, .2, 2.5], .03, STEEL))
    return done()
  },
  // the board seats: Googol Finland's glass boardroom on legs
  p_styrelse() {
    const K = kit(), { b, done, glass } = K
    slab(K, 12, 9, CONCRETE); for (const x of [-4, 4]) for (const z of [-2, 2]) b(DARK, x, .12, z, .4, 2.4, .4); b(WHITE, 0, 2.5, 0, 10.4, .35, 6.6); b(WHITE, 0, 5.8, 0, 10.8, .35, 7)
    for (const z of [-3, 3]) glass.push(part(box(9.8, 2.95, .1), 0xffffff, { y: 2.85, z })); for (const x of [-4.9, 4.9]) glass.push(part(box(.1, 2.95, 6), 0xffffff, { x, y: 2.85 }))
    b(TAR, 0, 3.5, 0, 6.6, .16, 1.8); b(DARK, 0, 2.85, 0, 1, .7, .7); for (let i = 0; i < 5; i++) for (const z of [-1.5, 1.5]) b([0x4285f4, 0xea4335, 0xfbbc05, 0x34a853, DARK][i], -2.6 + i * 1.3, 2.85, z, .7, 1.4, .5)
    for (let i = 0; i < 7; i++) b(TIN, -5.4 + i * .2 - 0, .12, 3 - i * .55, 1.2, .2 + i * .34, .6)
    return sign(done(), 'GOOGOL FINLAND', 7, .9, [0, 6.65, 3.3], { fg: '#4285f4' })
  },
  // the lobbyist's office
  p_lobby() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 10, 8, CONCRETE); b(0xe7e2d2, 0, .12, -.7, 8, 4.6, 5); b(DARK, 0, 4.7, -.7, 8.5, .3, 5.5); add(gable(8, 2.4, 1.3, .2), 0xe7e2d2, { y: 5, z: .7 })
    for (const x of [-3.2, -1.2, 1.2, 3.2]) add(cyl(.24, .28, 4.4, 14), WHITE, { x, y: .3, z: 2.5 }); b(WHITE, 0, 4.5, 2.3, 7.4, .4, 1.1); b(CONCRETE, 0, .1, 2.8, 7.6, .2, 1.3)
    b(TAR, 0, .3, 1.82, 1.5, 2.8, .1); for (const u of [-2.4, 2.4]) win(u, 1.4, 1.82, 1.2, 1.9)
    return sign(done(), 'GOOGOL', 3, .6, [0, 4.72, 2.9], { fg: '#4285f4' })
  },
  // the sauna: logs, a smoking chimney, a tub outside
  p_bastu() {
    const K = kit(), { b, add, win, done } = K
    slab(K, 10, 8); for (let i = 0; i < 8; i++) { b(i % 2 ? WOOD : 0x9a6c44, -1.2, .12 + i * .34, -1, 5.4, .34, 4) }
    add(gable(5.4, 4, 1.7, .5), 0x4c5b3e, { x: -1.2, y: 2.85, z: -1 }); b(0x8b4a3a, -2.8, 3.2, -1.9, .6, 2, .6); b(TAR, -.2, .2, 1.03, 1, 2, .08); win(-2.4, 1.2, 1.02, .9, .8)
    b(WOOD, -1.2, .12, 1.9, 5.4, .2, 1.8); add(cyl(1.15, 1.05, 1, 18), WOOD, { x: 3.2, z: 1.2 }); add(cyl(1.02, 1.02, .05, 18), 0x6cb4d4, { x: 3.2, y: .96, z: 1.2 })
    for (const [x, z] of [[2.8, .9], [3.6, 1.5]]) { add(ball(.17, 1), 0xe2a083, { x, y: 1.35, z }); add(box(.42, .3, .26), 0xe2a083, { x, y: .92, z }) }
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5 - i; k++) add(cyl(.14, .14, 1.1, 7), TAR, { x: 2.5 + k * .29 + i * .145, y: .26 + i * .26, z: -3.2, rx: Math.PI / 2 })
    return done()
  },
  // the election campaign: a billboard
  p_val() {
    const K = kit(), { b, done } = K
    slab(K, 10, 4); for (const x of [-3.4, 3.4]) b(WOOD, x, -.5, -.3, .35, 6.6, .35); b(WHITE, 0, 1.8, 0, 9, 4.2, .3); b(TIN, 0, 1.6, .1, 9.3, .2, .6)
    return sign(done(), 'RÖSTA\nRÄTT', 8.5, 3.8, [0, 3.9, .17], { w: 512, h: 229, font: '900 92px Rubik, sans-serif', bg: '#4285f4', fg: '#ffffff' })
  },
}
export const UPGRADES = Object.keys(MAKE)
export const upgrade = id => MAKE[id]()
