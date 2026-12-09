// The passenger train: a locomotive end and a middle car.
import { part, merge, box } from '../../world/kit.js'
import { lamps, vehicle } from './parts.js'
import { addBeams } from './lights.js'

function trainCarGeo(front) {
  const parts = [
    part(box(12.6, 3.3, 3.1), 0xf4f4f2, { y: .75 }),
    part(box(12.62, 1.1, 3.12), 0x24313a, { y: 2.2 }),
    part(box(12.62, .5, 3.12), 0xd63f2e, { y: 1.25 }),
    part(box(12.2, .5, 2.8), 0x9ba2a6, { y: 4.05 }),
    part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
  ]
  if (front) {
    parts.push(part(box(1.8, 2.6, 3.0), 0xf4f4f2, { x: 7, y: .75, sy: 1 }))
    parts.push(part(box(1.2, 1.2, 2.6), 0x24313a, { x: 7.1, y: 2.5, rz: -.5 }))
    parts.push(part(box(1.82, .5, 3.02), 0xd63f2e, { x: 7, y: 1.25 }))
    parts.push(part(box(.2, 1.4, .2), 0x444444, { x: 1, y: 4.3, rz: .6 }), part(box(.2, 1.4, .2), 0x444444, { x: 1.6, y: 4.3, rz: -.6 }), part(box(.3, .1, 2), 0x444444, { x: 1.3, y: 4.9 }))
  }
  return merge(parts)
}
const locoGeo = trainCarGeo(true), midGeo = trainCarGeo(false)
// lead: the train's first car, whose lamps light the line ahead (the last one's face backwards)
export const tagCar = (front, lead) => {
  const g = vehicle(front ? locoGeo : midGeo, front ? lamps(7.95, -6.35, 1, 1.1) : null)
  if (lead) addBeams(g, 7.95, 1, 1.1)
  return g
}

export { locoGeo, midGeo }
