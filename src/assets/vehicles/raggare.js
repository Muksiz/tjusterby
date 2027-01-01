// The raggare's old cars, all drawn in Tinkercad and imported (scripts/model-import.js), drawn as models of their own (raggCar).
import * as THREE from 'three/webgpu'
import { MAT, mesh } from '../../world/kit.js'
import { glazed } from '../../world/carcoat.js'
import { WINDOWS } from './car.js'
import { addBeams, BLINK_OFF } from './lights.js'
import { cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, cruiserAmber } from './cruiser.js'
import * as volvo from './volvo.js'
import * as golf from './golf.js'
import * as lada from './lada.js'
import * as corolla from './corolla.js'

// The raggare's old cars (their meetups at Kungsporten: the background traffic's ragg cars): an eighties German
// hatchback (golf.js), a Japanese saloon (corolla.js, with fog lights), a seventies Soviet saloon (lada.js), an eighties Swedish estate (volvo.js) and a fifties
// American (the cruise's, yank.js). Each model is its paint (white, tinted per car: paint) and the rest; front, rear:
// where its lamps go; drl: daytime running lights (dimmer, lit by day too); fog: fog lights (dim, at night only);
// blink: its indicators (unlit)
const imported = (M, colors) => ({ paint: M.paint, rest: glazed(M.rest, WINDOWS), lamps: { front: M.front, rear: M.rear }, drl: M.drl, fog: M.fog, blink: M.blink, colors })
const RAGG = {
  golf: imported(golf, [0xb3261e, 0xf2f0e8, 0x3c5a8c, 0x1d1f21, 0x8a8f93, 0x2e5d3a]),
  corolla: imported(corolla, [0x9b2f24, 0xe9e6dc, 0x5a7d9a, 0x6e5a3a, 0xa9adb0, 0x2d4a3a, 0xc9a227]),
  lada: imported(lada, [0xe8e2c8, 0x8a2a20, 0x2f5a7a, 0x4a6a3a, 0xd9a83a, 0x6b6f70]),
  volvo: imported(volvo, [0xe4e1d8, 0x24324f, 0x7a1c22, 0x3f4f43, 0x8d9296, 0x1d1f21, 0x9a6b3a]),
  yank: { paint: cruiserBody, roof: cruiserRoof, rest: glazed(cruiserRest, WINDOWS), pairs: CRUISER_PAINT, lamps: cruiserLamps, blink: cruiserAmber },
}
// one of the raggare's cars, kind k, in its own paint (r: a seeded random)
function raggCar(k, r) {
  const M = RAGG[k], g = new THREE.Group(), tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  const [c1, c2] = M.pairs ? r.pick(M.pairs) : [r.pick(M.colors), null]
  g.add(mesh(M.paint, tint(c1)), mesh(M.rest, MAT.vcCar), new THREE.Mesh(M.lamps.front, MAT.lamp), new THREE.Mesh(M.lamps.rear, MAT.red))
  if (M.roof) g.add(mesh(M.roof, tint(c2)))
  if (M.drl) g.add(new THREE.Mesh(M.drl, MAT.drl))
  if (M.fog) g.add(new THREE.Mesh(M.fog, MAT.fog))
  if (M.blink) g.add(new THREE.Mesh(M.blink, BLINK_OFF))
  const bb = (M.lamps.front.computeBoundingBox(), M.lamps.front.boundingBox) // (its lamps: where the strips start)
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2, true)
  g.rotation.order = 'YZX'
  return g
}

export { raggCar }
