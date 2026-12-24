// The nesting box on one of the apple trees at home (HOME_LAYOUT.birdhouse): Falu red boards with white corners, a felted
// lid, a tin ring round the hole against woodpeckers, moss on the roof. Put into the garden's meshes by backyard.js.
import * as THREE from 'three/webgpu'
import { bevel, drum, orb, pipe, ring, soft } from './pieces.js'

const HALF = Math.PI / 2
const RED = 0x8e3427, WHITE = 0xeee8da, FELT = 0x34373a, BACK = 0x8a735b, TIN = 0xb9c1c7, MOSS = 0x6f7f3a

// add(geometry, colour, place, surface, options); { x, y, z } the middle of its back, low down; face: which way it looks,
// radians from +z towards +x; trunk: how thick the tree is there
export function birdhouse(add, { x, y, z, face }, trunk) {
  const c = Math.cos(face), s = Math.sin(face), spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), face)
  // dx across, dy up, dz out from the trunk
  const put = (geo, color, dx, dy, dz, surf = 'rough', o, tilt = 0) => add(geo, color, { x: x + dx * c + dz * s, y: y + dy, z: z - dx * s + dz * c, q: tilt ? spin.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt)) : spin }, surf, o)
  const W = .15, D = .15, H = .235, back = .012, mid = back + D / 2 + .008, front = back + D + .008
  put(bevel(.075, .42, .02, .003), BACK, 0, -.085, .004)
  // (each side of three boards)
  for (let i = 0; i < 3; i++) {
    put(bevel(W / 3 - .002, H, .016, .002), RED, (i - 1) * W / 3, 0, front, 'rough', { grain: 'y' })
    for (const e of [-1, 1]) put(bevel(.016, H + .022 - i * .012, D / 3 - .002, .002), RED, e * (W / 2 - .008), 0, back + (i + .5) * D / 3, 'rough', { grain: 'y' })
  }
  put(bevel(W, .018, D + .01, .002), RED, 0, 0, mid)
  for (const e of [-1, 1]) put(bevel(.02, H, .02, .003), WHITE, e * (W / 2 - .003), 0, front + .001, 'rough', { grain: 'y' })
  // the hole, a tin ring with its screws round it
  put(drum(.0165, .0165, .003, 24).rotateX(HALF), 0x0d0a08, 0, .158, front + .0072, 'plain', { rough: 1 })
  put(new THREE.RingGeometry(.0163, .031, 28), TIN, 0, .158, front + .0108, 'brushed'); put(ring(.0165, .0016, 24, 6).rotateX(HALF), TIN, 0, .158, front + .0108, 'brushed')
  for (const a of [.8, 2.35, 3.95, 5.5]) put(orb(.0022, 1), 0x7c8488, Math.cos(a) * .0245, .158 + Math.sin(a) * .0245, front + .011, 'brushed')
  // the lid, falling forward, well out over the front
  const lean = .21
  put(bevel(W + .05, .016, D + .085, .003), BACK, 0, H + .008, mid + .018, 'rough', { grain: 'x' }, lean)
  put(soft(W + .058, .006, D + .092, .002), FELT, 0, H + .0235, mid + .0215, 'stone', { rough: .95 }, lean); put(bevel(W + .056, .024, .01, .002), WHITE, 0, H - .029, mid + .115, 'rough', {}, lean)
  for (const [dx, dz, r] of [[-.07, -.05, .02], [-.045, -.062, .016], [.06, -.045, .018], [-.078, -.02, .012]]) put(orb(r, 2).scale(1, .28, .8), MOSS, dx, H + .027 - dz * .21, mid + dz, 'wool')
  // the strap round the trunk that carries it
  for (const h of [-.045, .295]) put(pipe(Array.from({ length: 13 }, (_, i) => { const a = -.32 + i / 12 * (Math.PI + .64); return [Math.cos(a) * (trunk + .004), 0, -trunk - Math.sin(a) * (trunk + .004)] }), .004, 26, 6), 0x2c2f31, 0, h, 0, 'plain', { rough: .6 })
}
