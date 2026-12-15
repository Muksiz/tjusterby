// The articulated tanker. As in tanker.js, only the tractor is in the original combined frame.
import { artwork, crest, truckKit, cab, frame, axle, reservoirs, tail, PAINT, DARK, IRON, STEEL, ALLOY } from './truck.js'
import * as tractor from '../assets/vehicles/tanker-cab.js'
import * as tank from '../assets/vehicles/tanker-cab-trailer.js'

const PIN = tractor.HINGE[0]

export function tankerCab(M) {
  const kit = truckKit(M), { box, pipe } = kit
  frame(kit, 1.4, 6.43)
  cab(kit, 5.725, false)
  crest(kit, tractor.rest, 4.445, 1.405, .8, 4.34, 1.34, 1.83)
  axle(kit, 2.147, .497, .497, 1.292)
  reservoirs(kit, 3.654, 1.58, 1.25)
  tail(kit, 1.384, .654)
  // Greased fifth wheel and the two tapered guides to its throat.
  box(IRON, 1.13, .078, 1.19, PIN, .947, 0)
  pipe(DARK, .468, [PIN, 1.018, 0], [PIN, 1.081, 0])
  for (const s of [-1, 1]) {
    // Painted fairing below the fuel tanks, with the original side markers exposed.
    box(PAINT, 1.89, .54, .073, 3.73, .31, s * 1.198)
    box(ALLOY, 1.85, .035, .077, 3.73, .83, s * 1.198)
    box(DARK, .448, .065, .306, PIN - .394, 1.012, s * .265, { ry: s * .35 })
    box(STEEL, .642, .038, .24, 3.766, .963, s * .218)
  }
  return kit.finish()
}

function vessel(kit) {
  const { box, pipe } = kit
  // Lettering and drops are cut into the enamel. Keep the whole shell together.
  artwork(kit, tank.rest, c => c === 0xfafafa || c === 0x46b749 || c === 0x009fd7, (x, y, z) => [x - PIN, y, z])
  for (const x of [-8.88, -7.08, -5.28, -3.48, -1.68, .12]) box(PAINT, .177, .26, 1.348, x, 1.128, 0)
  // Access ladder at the front of the tank, just behind the sleeper.
  for (const z of [-.68, -.23]) box(STEEL, .05, 2.08, .045, 1.04, 1.1, z)
  for (let i = 0; i < 8; i++) box(ALLOY, .045, .045, .45, 1.04, 1.23 + i * .26, -.455)
  // Catwalk with toe boards, posts and handrail. Low enough for the old loading gauge.
  box(STEEL, 9.18, .066, .517, -4.618, 3.142, .546)
  for (const z of [.34, .779]) box(ALLOY, 9.18, .083, .033, -4.618, 3.19, z)
  pipe(ALLOY, .027, [-9.2, 3.435, .768], [-.051, 3.435, .768])
  for (let i = 0; i < 9; i++) {
    const x = -9.183 + i * 1.138
    pipe(STEEL, .022, [x, 3.155, .768], [x, 3.437, .768])
    box(IRON, .08, .206, .42, x, 2.966, .557)
  }
}

function serviceEnd({ box, pipe, shell }) {
  // Ladder beside the valve chest. The high corner lamps sit on short outriggers.
  for (const z of [.224, .682]) {
    pipe(STEEL, .031, [-9.622, .799, z], [-9.622, 3.288, z])
    for (const y of [1.036, 2.895, 3.265]) pipe(ALLOY, .029, [-9.626, y, z], [-9.053, y, z])
  }
  for (let i = 0; i < 9; i++) pipe(ALLOY, .026, [-9.618, .928 + .269 * i, .222], [-9.618, .928 + .269 * i, .685])
  box(IRON, .46, .107, 2.121, -9.231, 3.093, 0)
  for (const s of [-1, 1]) box(DARK, .112, .155, .249, -9.457, 3.044, s * .884)
  shell(STEEL, [[.845, -9.566, -9.13, .599, .043], [1.749, -9.566, -9.13, .599, .043]], -.522)
  box(DARK, .029, .713, 1.031, -9.578, .949, -.522)
  for (const z of [-.838, -.502, -.166]) {
    pipe(ALLOY, .049, [-9.651, 1.162, z], [-9.651, 1.543, z])
    pipe(STEEL, .056, [-9.651, 1.543, z], [-9.531, 1.543, z])
    pipe(STEEL, .084, [-9.705, 1.162, z], [-9.558, 1.162, z])
    pipe(IRON, .066, [-9.716, 1.162, z], [-9.695, 1.162, z])
    box(0xc14732, .053, .05, .204, -9.709, 1.371, z, { rx: .28 })
    box(STEEL, .061, .082, .079, -9.681, 1.354, z)
  }
  box(IRON, .052, .33, .515, -9.434, 1.962, -.492)
  box(0xe48335, .026, .285, .472, -9.47, 1.986, -.492)
  box(DARK, .015, .016, .47, -9.487, 2.121, -.492)
}

export function tankerTrailer(M) {
  const kit = truckKit(M), { box, pipe } = kit
  frame(kit, -9.481, -1.996, 1.182)
  for (const x of [-5.946, -4.724]) axle(kit, x - PIN, .497, .497, 1.292)
  tail(kit, -9.516, .654)
  box(IRON, 2.881, .137, 1.239, -.887, 1.088, 0)
  pipe(STEEL, .093, [0, .965, 0], [0, 1.15, 0])
  for (const x of [-8.88, -7.08, -5.28, -3.48, -1.68]) box(IRON, .116, .124, 2.273, x, 1.168, 0)
  for (const s of [-1, 1]) {
    box(STEEL, 7.79, .165, .144, -5.206, 1.147, s * 1.172)
    box(IRON, .22, .155, .354, -.957, 1.345, s * 1.307)
    box(IRON, .139, .321, .66, -.962, 1.179, s * .893)
    // Retracted landing legs, cross braces and side underrun rails.
    box(IRON, .235, .713, .215, -2.332, .54, s * .872)
    pipe(STEEL, .075, [-2.332, .337, s * .872], [-2.332, .576, s * .872])
    box(DARK, .355, .064, .334, -2.332, .302, s * .872)
    pipe(IRON, .04, [-2.332, .592, s * .865], [-3.23, 1.157, s * .533])
    for (const y of [.394, .727]) box(ALLOY, 4.397, .133, .107, -4.587, y, s * 1.129)
    for (const x of [-6.617, -4.58, -2.557]) box(IRON, .098, .762, .104, x, .407, s * 1.041)
    pipe(STEEL, .138, [-6.793, 1.011, s * .927], [-2.565, 1.011, s * .927])
  }
  vessel(kit)
  serviceEnd(kit)
  return kit.finish()
}
