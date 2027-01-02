// The things round the houses (world/yards.js THINGS): a piece of hedge or fence, SEG long along x, its foot a little
// under the ground for slopes; an apple tree; a garden shed with its door to +z. YARD_GEOS are for near by; YARD_FAR_GEOS, the
// same shapes and colours in as few triangles as look alike from afar, are merged into the map (world/yardfar.js). Their boards
// are single quads, so they need a double-sided material.
import * as THREE from 'three/webgpu'
import { part, merge, box, ball } from '../../world/kit.js'
import { SEG } from '../../world/yards.js'

const DEEP = .35
const post = (x, h, w, color) => part(box(w, h + DEEP, w), color, { x, y: -DEEP })

export const YARD_GEOS = {
  hedge: () => merge([
    part(box(SEG + .04, .82 + DEEP, .62), 0x41682f, { y: -DEEP }),
    part(box(SEG + .04, .14, .46), 0x527c3a, { y: .82 }),
  ]),
  picket: () => merge([
    ...[.24, .6].map(y => part(box(SEG, .07, .05), 0xe9e6dc, { y })),
    ...Array.from({ length: 8 }, (_, i) => part(box(.13, .82 + DEEP, .04), 0xf4f1e8, { x: (i + .5) * SEG / 8 - SEG / 2, y: -DEEP, z: .05 })),
  ]),
  plank: () => merge([
    ...[.08, .34, .6, .86].map(y => part(box(SEG, .2, .05), 0x4a4540, { y })),
    post(-SEG / 2, 1.1, .1, 0x35322f),
  ]),
  // (a Finnish round-pole fence: slanting split rails between paired stakes)
  rail: () => merge([
    ...[-.5, .5].flatMap(x => [-.09, .09].map(z => part(box(.06, 1.1 + DEEP, .06), 0x7f7565, { x, y: -DEEP, z }))),
    ...[0, 1, 2].map(i => part(box(SEG * 1.12, .08, .07), i % 2 ? 0x9a8f7c : 0x8a806e, { y: .2 + i * .27, rz: .14 })),
  ]),
  apple: () => merge([
    part(box(.22, 1.2 + DEEP, .22), 0x5b4636, { y: -DEEP }),
    part(ball(1, 1), 0x6d9545, { y: 1.95, sx: 1.15, sy: .85, sz: 1.1 }),
    part(ball(.62, 0), 0x7ba64e, { x: .55, y: 2.35, z: .2 }),
    ...[[.9, 1.8, .55], [-.7, 1.75, .75], [.1, 1.5, 1], [-.95, 2.1, -.3], [.5, 1.7, -.95]].map(([x, y, z]) => part(ball(.11, 0), 0xc23a2a, { x, y, z })),
  ]),
  shed: () => merge([
    part(box(2.4, 1.75 + DEEP, 1.8), 0x8c2a20, { y: -DEEP }),
    ...[-1, 1].map(s => part(box(2.7, .08, 1.15), 0x33363a, { y: 1.95, z: s * .5, rx: s * .42 })),
    part(box(.8, 1.4, .05), 0xe9e4d6, { y: .05, z: .91 }),
    ...[-1, 1].map(s => part(box(.1, 1.7, .05), 0xf1ede2, { x: s * 1.17, z: .9 })),
  ]),
}

// (a board standing on y = 0, seen from both sides; a box's four walls, or its top)
const board = (w, h) => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)
const faces = (w, h, d, ...which) => {
  const g = box(w, h, d), all = Array.from(g.index.array)
  g.setIndex(which.flatMap(f => all.slice(f * 6, f * 6 + 6)))
  return g
}
const walls = (w, h, d) => faces(w, h, d, 0, 1, 4, 5), lid = (w, h, d) => faces(w, h, d, 2)
const cross = (w, h, color, at) => [0, Math.PI / 2].map(ry => part(board(w, h), color, { ...at, ry }))

export const YARD_FAR_GEOS = {
  hedge: () => merge([
    part(walls(SEG + .04, .9 + DEEP, .6), 0x41682f, { y: -DEEP }),
    part(lid(SEG + .04, .9 + DEEP, .6), 0x4d7636, { y: -DEEP }),
  ]),
  picket: () => merge([
    ...[.24, .6].map(y => part(board(SEG, .07), 0xe9e6dc, { y })),
    ...Array.from({ length: 8 }, (_, i) => part(board(.13, .82 + DEEP), 0xf4f1e8, { x: (i + .5) * SEG / 8 - SEG / 2, y: -DEEP, z: .05 })),
  ]),
  plank: () => merge([
    ...[.08, .34, .6, .86].map(y => part(board(SEG, .2), 0x4a4540, { y })),
    ...cross(.1, 1.1 + DEEP, 0x35322f, { x: -SEG / 2, y: -DEEP }),
  ]),
  // (each rail upright and flat, so that it is as thick from above as from the side)
  rail: () => merge([
    ...[-.5, .5].map(x => part(board(.08, 1.1 + DEEP), 0x7f7565, { x, y: -DEEP })),
    ...[0, 1, 2].flatMap(i => [0, Math.PI / 2].map(rx => part(new THREE.PlaneGeometry(SEG * 1.12, .08).rotateX(rx), i % 2 ? 0x9a8f7c : 0x8a806e, { y: .24 + i * .27, rz: .14 }))),
  ]),
  apple: () => merge([
    ...cross(.22, 1.2 + DEEP, 0x5b4636, { y: -DEEP }),
    part(ball(1, 1), 0x6d9545, { y: 1.95, sx: 1.15, sy: .85, sz: 1.1 }),
    part(ball(.62, 0), 0x7ba64e, { x: .55, y: 2.35, z: .2 }),
  ]),
  shed: () => merge([
    part(walls(2.4, 1.75 + DEEP, 1.8), 0x8c2a20, { y: -DEEP }),
    ...[-1, 1].map(s => part(new THREE.PlaneGeometry(2.7, 1.15).rotateX(-Math.PI / 2), 0x33363a, { y: 2.03, z: s * .5, rx: s * .42 })),
    part(board(.8, 1.4), 0xe9e4d6, { y: .05, z: .92 }),
  ]),
}
