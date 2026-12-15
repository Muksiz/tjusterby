// The articulated tanker. As in tanker.js, only the tractor is in the original combined frame.
import { truckKit, cab, frame, axle, reservoirs, tail, PAINT, DARK, IRON, STEEL, ALLOY } from './truck.js'

const PIN = 2.793
export function tankerCab(M) {
  const kit = truckKit(M), { box, pipe } = kit
  frame(kit, 1.4, 6.43)
  cab(kit, 5.725, false)
  axle(kit, 2.147, .497, .497, 1.292)
  reservoirs(kit, 3.654, 1.58, 1.25)
  tail(kit, 1.384, .654)
  // Greased fifth wheel and the two tapered guides to its throat.
  box(IRON, 1.13, .078, 1.19, PIN, .947, 0)
  pipe(DARK, .468, [PIN, 1.018, 0], [PIN, 1.081, 0])
  for (const s of [-1, 1]) {
    box(DARK, .448, .065, .306, PIN - .394, 1.012, s * .265, { ry: s * .35 })
    box(STEEL, .642, .038, .24, 3.766, .963, s * .218)
  }
  return kit.finish()
}

function vessel({ turn, box, pipe, quad }) {
  // Dished ends and a painted belt following the barrel, raised clear of the enamel.
  const enamel = 0xe9e8dd, section = (x, y, z) => [x, 2.213 + y * 1.045, z * 1.239]
  turn([
    [-9.42, 0, enamel], [-9.402, .36, enamel], [-9.346, .67, enamel], [-9.253, .87, enamel],
    [-9.12, .973, enamel], [-8.985, 1, enamel], [.502, 1, enamel], [.683, .966, enamel],
    [.835, .853, enamel], [.932, .657, enamel], [.992, .353, enamel], [1.01, 0],
  ], section, 32)
  for (const x of [-8.88, -7.08, -5.28, -3.48, -1.68, .12]) {
    turn([[x - .059, .997, STEEL], [x - .041, 1.021, ALLOY], [x + .041, 1.021, STEEL], [x + .059, .997]], section, 32)
    box(PAINT, .177, .26, 1.348, x, 1.128, 0)
  }
  for (const s of [-1, 1]) {
    for (const [low, high, c] of [[-.31, -.244, 0x759999], [-.21, 0, PAINT], [0, .195, PAINT]]) {
      const p = (x, a) => section(x, Math.sin(a) * 1.008, s * Math.cos(a) * 1.008)
      const [a, f] = s > 0 ? [-8.97, .442] : [.442, -8.97]
      const points = [p(a, low), p(f, low), p(f, high), p(a, high)]
      quad(c, ...points)
    }
  }
  // Catwalk with toe boards, posts and handrail. Low enough for the old loading gauge.
  box(STEEL, 9.18, .066, .517, -4.618, 3.142, .546)
  for (const z of [.34, .779]) box(ALLOY, 9.18, .083, .033, -4.618, 3.19, z)
  pipe(ALLOY, .027, [-9.2, 3.435, .768], [-.051, 3.435, .768])
  for (let i = 0; i < 9; i++) {
    const x = -9.183 + i * 1.138
    pipe(STEEL, .022, [x, 3.155, .768], [x, 3.437, .768])
    box(IRON, .08, .206, .42, x, 2.966, .557)
  }
  for (const x of [-7.97, -5.97, -3.97, -1.97]) {
    const cap = (y, u, v) => [x + u, y, -v]
    turn([[3.201, .307, IRON], [3.328, .307, STEEL], [3.343, .349, PAINT],
      [3.389, .349, STEEL], [3.389, .295, DARK], [3.373, .286, STEEL], [3.373, 0]], cap)
    box(IRON, .399, .053, .074, x, 3.371, 0)
    box(ALLOY, .074, .076, .224, x - .31, 3.332, 0)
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
