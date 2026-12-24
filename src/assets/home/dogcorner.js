// The dog's corner indoors: a plump round bed of teddy fleece, and its bowl on a mat, whose water ripples as the dog drinks
// (HOME_LAYOUT dogBed and bowl; the dog's visits are homeplan.js stepDog's). Built into the rooms by interior.js.
import { renderGroup, uniform } from 'three/tsl'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { cloth, ring, soft, turned } from './pieces.js'
import { bowlWater } from './water.js'

const TAU = Math.PI * 2, F = HOME_LAYOUT.house.floorY
const FLEECE = 0xeadfcc, MIDDLE = 0xf3eadb, SEAM = 0xcdbb9f, GLAZE = 0x2a6470, CREAM = 0xefe7d8

// Everything of it that is solid. add: interior.js's
export function dogCorner(add) {
  const { dogBed: { x, z, r }, bowl } = HOME_LAYOUT
  // the bed: a fat stuffed ring, drawn in a little at each seam, round a cushion that swells up in the middle
  const PUFFS = 11, thick = .118, mid = r - thick
  const puff = a => .86 + .14 * Math.pow(Math.abs(Math.sin(a * PUFFS / 2)), .55)
  const tube = (a, b, out = 1) => {
    const k = puff(a) * out, flat = Math.sin(b) < 0 ? .62 : .92
    return [x + Math.cos(a) * (mid + Math.cos(b) * thick * k), F + .078 + Math.sin(b) * thick * k * flat, z + Math.sin(a) * (mid + Math.cos(b) * thick * k)]
  }
  add(cloth(132, 18, (u, v) => tube(u * TAU, v * TAU)), FLEECE, {}, 'wool', { relief: .7, scale: .42 })
  const wide = mid - thick * .45
  add(cloth(56, 12, (u, v) => {
    const a = u * TAU, q = 1 - v, dip = .006 * Math.sin(a * 3 + 1) * Math.sin(q * 5)
    return [x + Math.cos(a) * wide * q, F + .052 + .05 * Math.pow(1 - q ** 3, .7) + dip, z + Math.sin(a) * wide * q]
  }), MIDDLE, {}, 'wool', { relief: .6, scale: .42 })
  add(turned([[0, 0], [r - .05, 0], [r - .035, .012], [r - .05, .03]], 44), SEAM, { x, y: F, z }, 'weave')

  // the bowl, of glazed stoneware on a woven mat
  add(soft(.6, .012, .5, .006), 0xb39468, { x: bowl.x, y: F, z: bowl.z }, 'wicker')
  add(turned([[0, 0], [.19, 0], [.2, .008], [.168, .088], [.158, .092], [.148, .084], [.135, .03], [0, .026]], 40), GLAZE, { x: bowl.x, y: F + .012, z: bowl.z }, 'plain', { rough: .22 })
  add(ring(.163, .006, 40, 8), CREAM, { x: bowl.x, y: F + .101, z: bowl.z }, 'plain', { rough: .25 })
}

// The water in the bowl: { mesh, update(clock, lap) }, lap: how far down to it the dog has its nose, 0..1
export function dogWater(S) {
  const { bowl: { x, z } } = HOME_LAYOUT, time = uniform(0).setGroup(renderGroup), flow = uniform(0).setGroup(renderGroup)
  const mesh = bowlWater(S, { x, z, wide: .1455, level: F + .084, depth: .044, glaze: 0x4f97a3 }, time, flow)
  return { mesh, update(clock, lap = 0) { time.value = clock; flow.value = lap } }
}
