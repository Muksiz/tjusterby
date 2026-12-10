// The raggare's old cars: an eighties wedge-nose and the others, drawn instanced (raggCar).
import * as THREE from 'three'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { GLASS, CHROME, wheels, lamps } from './parts.js'
import { addBeams } from './lights.js'
import { cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps } from './cruiser.js'
import { fileGeos, assemble } from './fromFile.js'

// The raggare's old cars (their meetups at Kungsporten: the background traffic's ragg cars): an eighties wedge-nosed
// hatchback, a boxy seventies saloon, a low coupe with a spoiler, and a fifties American (the cruise's). Each model is
// its paint (white, tinted per car: paint) and the rest; front, rear: where its lamps go
const RAGG = {
  hatch: {
    paint: merge([part(box(4.4, .62, 1.76), 0xffffff, { y: .3 }), part(box(1.25, .3, 1.74), 0xffffff, { x: 1.55, y: .84, rz: -.13 }), part(box(2.1, .09, 1.56), 0xffffff, { x: -.5, y: 1.52 })]),
    rest: merge([
      part(box(2.4, .62, 1.58), GLASS, { x: -.4, y: .9 }), part(box(.95, .08, 1.5), GLASS, { x: -1.72, y: 1.22, rz: .62 }),
      part(box(.24, .26, 1.82), 0x26282a, { x: 2.22, y: .28 }), part(box(.24, .26, 1.82), 0x26282a, { x: -2.22, y: .28 }),
      ...[1, -1].map(sd => part(box(4.3, .1, .04), 0x26282a, { y: .62, z: sd * .89 })), part(box(.06, .2, 1.1), 0x1d1f21, { x: 2.21, y: .64 }),
      ...wheels([1.35, -1.35], .82, .37, .28),
    ]),
    colors: [0xb3261e, 0xf2f0e8, 0x3c5a8c, 0x1d1f21, 0x8a8f93, 0x2e5d3a], lamps: lamps(2.21, -2.21, .62, .64), len: 4.4,
  },
  saloon: {
    paint: merge([part(box(4.8, .64, 1.74), 0xffffff, { y: .3 }), part(box(2.32, .09, 1.64), 0xffffff, { x: -.25, y: 1.55 })]),
    rest: merge([
      part(box(2.28, .62, 1.62), GLASS, { x: -.25, y: .94 }),
      part(box(.28, .32, 1.8), 0x26282a, { x: 2.45, y: .26 }), part(box(.28, .32, 1.8), 0x26282a, { x: -2.45, y: .26 }),
      part(box(.06, .3, .9), CHROME, { x: 2.41, y: .6 }), ...[1, -1].map(sd => part(box(4.6, .06, .04), CHROME, { y: .72, z: sd * .88 })),
      ...wheels([1.5, -1.45], .82, .37, .28),
    ]),
    colors: [0xd8c9a3, 0x24324f, 0x6b1f24, 0xe9e7df, 0x3f5b3c, 0x9a6b3a], lamps: lamps(2.41, -2.41, .6, .62), len: 4.8,
  },
  coupe: {
    paint: merge([part(box(4.4, .56, 1.7), 0xffffff, { y: .3 }), part(box(1.9, .08, 1.52), 0xffffff, { x: -.5, y: 1.36 }), part(box(.3, .07, 1.6), 0xffffff, { x: -2.05, y: 1.05 })]),
    rest: merge([
      part(box(1.9, .5, 1.5), GLASS, { x: -.5, y: .86 }), ...[1, -1].map(sd => part(box(.1, .22, .1), 0x1d1f21, { x: -2.05, y: .85, z: sd * .6 })),
      part(box(.22, .22, 1.76), 0x1d1f21, { x: 2.21, y: .26 }), part(box(.22, .22, 1.76), 0x1d1f21, { x: -2.21, y: .26 }),
      ...[1, -1].map(sd => part(box(4.3, .14, .04), 0x1d1f21, { y: .56, z: sd * .86 })),
      ...wheels([1.35, -1.35], .8, .37, .3),
    ]),
    colors: [0xf2c230, 0xe0702a, 0x1d1f21, 0xc8312a, 0xf2f0e8], lamps: lamps(2.21, -2.21, .6, .6), len: 4.4,
  },
}
RAGG.yank = { paint: cruiserBody, roof: cruiserRoof, rest: cruiserRest, pairs: CRUISER_PAINT, lamps: cruiserLamps, len: 5.4 }
// one of the raggare's cars, kind k, in its own paint (r: a seeded random)
function raggCar(k, r) {
  const M = RAGG[k], [c1, c2] = M.pairs ? r.pick(M.pairs) : [r.pick(M.colors), null]
  // (the yank from its file, if there is one: raggare_yank)
  const G = k === 'yank' && fileGeos('raggare_yank')
  if (G) return assemble(G, [c1, c2], true)
  const g = new THREE.Group(), tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  g.add(mesh(M.paint, tint(c1)), mesh(M.rest, MAT.vcShiny), new THREE.Mesh(M.lamps.front, MAT.lamp), new THREE.Mesh(M.lamps.rear, MAT.red))
  if (M.roof) g.add(mesh(M.roof, tint(c2)))
  const bb = (M.lamps.front.computeBoundingBox(), M.lamps.front.boundingBox) // (its lamps: where the strips start)
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2, true)
  g.rotation.order = 'YZX'
  return g
}

export { raggCar }
