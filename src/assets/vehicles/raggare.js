// The raggare's old cars: an eighties wedge-nose, the Volvo and the others, drawn instanced (raggCar).
import * as THREE from 'three'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { GLASS, CHROME, wheels, lamps } from './parts.js'
import { addBeams, BLINK_OFF } from './lights.js'
import { cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, cruiserAmber } from './cruiser.js'
import * as volvo from './volvo.js'

// The raggare's old cars (their meetups at Kungsporten: the background traffic's ragg cars): an eighties wedge-nosed
// hatchback, a low coupe with a spoiler, an eighties Swedish estate (volvo.js) and a fifties American (the cruise's),
// the last two drawn in Tinkercad. Each model is its paint (white, tinted per car: paint) and the rest; front, rear:
// where its lamps go; drl: daytime running lights (dimmer, lit by day too); blink: its indicators (unlit)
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
RAGG.volvo = { paint: volvo.paint, rest: volvo.rest, lamps: { front: volvo.front, rear: volvo.rear }, drl: volvo.drl, blink: volvo.blink,
  colors: [0xe4e1d8, 0x24324f, 0x7a1c22, 0x3f4f43, 0x8d9296, 0x1d1f21, 0x9a6b3a], len: 4.8 }
RAGG.yank = { paint: cruiserBody, roof: cruiserRoof, rest: cruiserRest, pairs: CRUISER_PAINT, lamps: cruiserLamps, blink: cruiserAmber, len: 5.4 }
// one of the raggare's cars, kind k, in its own paint (r: a seeded random)
function raggCar(k, r) {
  const M = RAGG[k], g = new THREE.Group(), tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  const [c1, c2] = M.pairs ? r.pick(M.pairs) : [r.pick(M.colors), null]
  g.add(mesh(M.paint, tint(c1)), mesh(M.rest, MAT.vcShiny), new THREE.Mesh(M.lamps.front, MAT.lamp), new THREE.Mesh(M.lamps.rear, MAT.red))
  if (M.roof) g.add(mesh(M.roof, tint(c2)))
  if (M.drl) g.add(new THREE.Mesh(M.drl, MAT.drl))
  if (M.blink) g.add(new THREE.Mesh(M.blink, BLINK_OFF))
  const bb = (M.lamps.front.computeBoundingBox(), M.lamps.front.boundingBox) // (its lamps: where the strips start)
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2, true)
  g.rotation.order = 'YZX'
  return g
}

export { raggCar }
