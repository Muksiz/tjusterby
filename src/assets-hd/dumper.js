// The plough, salter, load and sliding ram remain separate moving parts in dumpTruck.js.
import { artwork, crest, truckKit, cab, frame, axle, reservoirs, tail, PAINT, DARK, IRON, STEEL, ALLOY } from './truck.js'

import * as ifk from '../assets/vehicles/dumper-ifk.js'
import * as jokerit from '../assets/vehicles/dumper-jokerit.js'
import { rest as ifkBed } from '../assets/vehicles/dumper-ifk-bed.js'
import { rest as jokeritBed } from '../assets/vehicles/dumper-jokerit-bed.js'

const HINGE = [-3.789, 1.136, 0]
export function dumperChassis(M, red = false) {
  const kit = truckKit(M), { box, pipe } = kit
  crest(kit, red ? jokerit.rest : ifk.rest, 2.32, 1.45, red ? .49 : .6, red ? 2.37 : 2.41, 1.41, 1.92)
  frame(kit, -4.067, 4.13, 1.024)
  cab(kit, 3.409, true)
  axle(kit, -.731, .501, .501, 1.303)
  axle(kit, -2.034, .501, .501, 1.303)
  axle(kit, -3.338, .501, .644, 1.282)
  reservoirs(kit, .97, 1.814, 1.216)
  tail(kit, -4.095, .687)
  const [hx, hy] = HINGE
  pipe(STEEL, .098, [hx, hy, -.621], [hx, hy, .621])
  // Cylinder trunnion at FRAME_PIVOT. Leave the central channel open for the original moving barrel.
  pipe(IRON, .102, [1.73, .693, -.61], [1.73, .693, .61])
  for (const s of [-1, 1]) {
    box(IRON, .32, .316, .123, hx, .905, s * .517)
    pipe(ALLOY, .076, [hx, hy, s * .613], [hx, hy, s * .655])
    box(DARK, .435, .463, .112, 1.73, .533, s * .34)
    pipe(STEEL, .155, [1.73, .693, s * .226], [1.73, .693, s * .408])
    pipe(IRON, .036, [1.73, .66, s * .397], [1.216, .498, s * .407])
    // Marker between the tandem axle and the raised tag axle.
    box(IRON, .276, .143, .095, -2.686, .804, s * 1.165)
    box(IRON, .115, .085, .68, -2.686, .834, s * .843)
    box(STEEL, .19, .32, .141, 4.17, .664, s * .484)
  }
  return kit.finish()
}

export function dumperBed(M, red = false) {
  const kit = truckKit(M), { box, pipe, shell, finish } = kit
  // The club plates sit over the stiffeners on the steel bed.
  artwork(kit, red ? jokeritBed : ifkBed, (c, outward) => outward > 1.21 && c !== 0xa7adb1,
    (x, y, z) => [x, y, Math.sign(z) * 1.305])
  // Lay out in chassis coordinates, then move the origin onto the pin exactly as dumpTruck.js does.
  const [hx, hy] = HINGE
  const slope = .026, angle = Math.atan(slope)
  const floor = x => 1.238 + slope * (x + 4.5)
  box(IRON, 6.36, .116, 1.988, -1.32, floor(-1.32) - .116, 0, { rz: angle })
  box(0x877b69, 6.244, .026, 1.934, -1.314, floor(-1.314), 0, { rz: angle })
  for (const s of [-1, 1]) {
    // Folded lower corners, flared side panels and rolled top rails.
    shell(STEEL, [
      [1.239, -4.43, 1.876, .074, .027, s * .958], [1.395, -4.45, 1.923, .097, .059, s * 1.02],
      [1.66, -4.45, 1.964, .075, .059], [2.364, -4.45, 1.966, .075, .059],
    ], s * 1.126)
    box(IRON, 6.308, .093, .118, -1.298, 1.235, s * .929, { rz: angle })
    box(PAINT, 6.128, .123, .251, -1.402, 2.333, s * 1.166)
    box(ALLOY, 6.137, .034, .254, -1.402, 2.451, s * 1.166)
    box(IRON, 6.249, .077, .078, -1.296, 1.549, s * 1.168)
    for (let i = 0; i < 7; i++) {
      const x = -4.255 + .941 * i
      shell(STEEL, [
        [1.38, x - .118, x + .094, .066, .025], [1.649, x - .077, x + .115, .101, .034],
        [2.327, x + .091, x + .213, .089, .028], [2.386, x + .069, x + .239, .084, .023],
      ], s * 1.184)
      box(0xe4b765, .618, .041, .018, x + .57, 2.376, s * 1.293)
    }
    // Longitudinal bearers, hinge cheeks, and the rod clevis at BED_PIVOT.
    box(IRON, 5.603, .166, .133, -1.088, floor(-1.088) - .264, s * .488, { rz: angle })
    box(DARK, .361, .218, .117, hx + .03, 1.043, s * .355)
    pipe(IRON, .139, [hx, hy, s * .298], [hx, hy, s * .423])
    box(IRON, .29, .272, .123, -.617, 1.08, s * .236)
    pipe(STEEL, .149, [-.617, 1.09, s * .171], [-.617, 1.09, s * .306])
    // Triangular stiffeners rising into the spill guard.
    box(PAINT, .131, .846, .204, 1.704, 2.148, s * 1.157, { rz: -.474 })
  }
  pipe(ALLOY, .089, [-.617, 1.09, -.337], [-.617, 1.09, .337])
  for (const x of [-3.57, -2.683, -1.796, -.909, -.022, .865, 1.635]) {
    box(STEEL, .123, .109, 1.849, x, floor(x) - .211, 0, { rz: angle })
  }
  // Headboard and overhanging folded cap.
  shell(PAINT, [[1.291, 1.798, 1.961, 1.127, .043], [2.825, 1.8, 1.987, 1.214, .059]])
  box(PAINT, .414, .135, 2.601, 1.913, 2.803, 0)
  box(STEEL, .431, .032, 2.606, 1.908, 2.937, 0)
  for (const z of [-.701, 0, .701]) box(IRON, .055, 1.393, .097, 1.825, 1.422, z)
  // Top-hung tailgate with recessed panels and latch dogs.
  shell(PAINT, [[1.191, -4.507, -4.45, 1.025, .02], [1.629, -4.507, -4.45, 1.19, .02],
    [2.438, -4.507, -4.45, 1.203, .02]])
  for (const y of [1.391, 1.876, 2.354]) box(PAINT, .083, .108, 2.291, -4.506, y, 0)
  for (const z of [-.972, -.347, .347, .972]) box(PAINT, .063, 1.072, .105, -4.495, 1.348, z)
  for (const s of [-1, 1]) {
    pipe(STEEL, .07, [-4.479, 2.404, s * .777], [-4.479, 2.404, s * 1.234])
    box(IRON, .074, .298, .157, -4.509, 1.302, s * .873)
    box(0xae3830, .022, .108, .387, -4.549, 1.878, s * .68)
  }
  const parts = finish()
  for (const g of Object.values(parts)) g.translate(-hx, -hy, 0)
  return parts
}
