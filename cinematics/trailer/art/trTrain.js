// Tyysterin Rautatiet's TR Sm3, the game's own train (src/assets/vehicles/train.js), lamps lit. The front of the train
// points along +x; its rails' tops are at y = 0 and the nose is at x = 0. `wires: false` (a station under ground, with
// no contact wire) gives it plain cars where it would have ones with a pantograph, so none stands up into the tunnel.
import { tagCar, carOffsets, trainKinds } from '../../../src/assets/vehicles/train.js'
import { RAIL_TOP } from '../../../src/world/rail.js'
import { forFilm } from './gameModel.js'
import { node, lit } from './workshop.js'

const NOSE = 10.01
export function trTrain(p, { cars = 4, to = 'HELSINGFORS', wires = true } = {}) {
  const train = node(p)
  train.name = 'TR Sm3'
  const kinds = trainKinds(cars).map((k) => (wires || k !== 'vagnp' ? k : 'vagn')),
    from = carOffsets(kinds)
  const set = kinds.map((kind, i) => {
    const car = tagCar(kind)
    car.userData.route(to)
    // The export has collapsed faces without normals; one such fragment can poison the bloom.
    car.traverse((o) => {
      const n = o.geometry?.attributes.normal
      for (let k = 0; k < (n?.count ?? 0); k++) if (!n.getX(k) && !n.getY(k) && !n.getZ(k)) n.setY(k, 1)
    })
    forFilm(car, { shadows: true })
    for (const lamp of car.userData.lamps) lamp.material = kind === 'lok' ? lit(0xfff3d8, 2.6) : lit(0xff2a1a, 1.4)
    car.position.set(from[0] - from[i] - NOSE, -RAIL_TOP, 0)
    train.add(car)
    return car
  })
  return { train, cars: set }
}
