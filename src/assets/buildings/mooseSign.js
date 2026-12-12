// Finland's road sign A20.1, "Hirvi" (moose), in its own measures: a warning triangle with a yellow edge, a red border and
// a yellow field, on a steel post. The moose is the sign's real one, traced from the public domain drawing of the sign
// (commons.wikimedia.org, "Finland road sign A20.1"). All of it is geometry, so it stays sharp however near one looks.
import * as THREE from 'three/webgpu'
import { part, cyl } from '../../world/kit.js'

const YELLOW = 0xffcd00, RED = 0xd8102c, BLACK = 0x111111, STEEL = 0x8d9499, BACK = 0xa7adb1, SNOW = 0xf1f6fb
// the plate's corners and the moose's outline, x to the right and y down, in mm as drawn (the plate is 850 wide)
const TRIANGLE = [[425.4, -413.4], [814.8, 261], [36, 261]], FIELD = [[425.4, -333.4], [745.5, 221], [105.3, 221]]
const MOOSE = [
  690, 182, 690, 179, 680, 165, 676, 164, 671, 160, 664, 159, 659, 152, 646, 119, 633, 72, 616, 62, 606, 50, 603,
  40, 602, 21, 605, 23, 609, 22, 609, 13, 601, -7, 596, -14, 589, -20, 576, -26, 563, -29, 489, -36, 479, -40,
  459, -52, 442, -58, 427, -57, 401, -48, 376, -47, 380, -56, 368, -55, 354, -49, 348, -50, 348, -54, 355, -58,
  391, -68, 408, -77, 422, -91, 434, -113, 435, -119, 418, -109, 417, -111, 421, -118, 418, -119, 399, -104, 396,
  -106, 397, -115, 394, -116, 381, -98, 373, -90, 371, -91, 371, -98, 376, -115, 374, -117, 351, -80, 343, -72,
  332, -70, 325, -73, 316, -81, 310, -83, 309, -81, 311, -75, 311, -73, 295, -79, 294, -77, 298, -70, 298, -68,
  285, -71, 284, -69, 287, -66, 300, -56, 309, -53, 327, -52, 329, -48, 282, -20, 276, -12, 274, -5, 275, 10,
  295, 11, 306, 4, 311, 3, 323, 6, 331, 22, 341, 33, 345, 32, 346, 13, 379, 27, 386, 35, 388, 54, 399, 67, 392,
  90, 374, 126, 365, 149, 354, 171, 333, 192, 334, 196, 353, 195, 360, 193, 363, 189, 364, 191, 367, 190, 368,
  173, 376, 154, 386, 138, 416, 98, 426, 74, 425, 95, 419, 120, 420, 128, 424, 135, 462, 167, 474, 174, 498, 182,
  509, 180, 495, 162, 488, 161, 488, 158, 475, 159, 457, 148, 441, 131, 440, 120, 458, 79, 460, 68, 463, 65, 499,
  64, 533, 56, 535, 57, 551, 83, 566, 102, 567, 107, 558, 129, 539, 163, 531, 174, 514, 191, 515, 194, 531, 196,
  539, 194, 543, 189, 546, 190, 546, 175, 550, 166, 567, 136, 594, 100, 594, 95, 587, 83, 616, 93, 627, 100, 650,
  163, 657, 173, 673, 181, 685, 183,
]
// one unit a metre: the plate .85 wide, its middle at the origin
const X = x => (x - 425.4) / 1000, Y = y => -(y + 76) / 1000
// a triangle with its corners rounded at radius r (mm) outside it
function plate(pts, r) {
  const s = new THREE.Shape(), [top, right, left] = pts.map(([x, y]) => [X(x), Y(y)]), R = r / 1000, d = Math.PI / 6
  s.absarc(...top, R, 5 * d, d, true)
  s.absarc(...right, R, d, -3 * d, true)
  s.absarc(...left, R, -3 * d, -7 * d, true)
  s.closePath()
  return s
}
const flat = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(X(x), Y(y))))
export const mooseOutline = () => Array.from({ length: MOOSE.length / 2 }, (_, i) => [MOOSE[i * 2], MOOSE[i * 2 + 1]])

// the sign's parts (kit.js part), in metres: its post's foot at the origin, the plate facing +z, SIGN_TOP up at its tip
const MID = 1.95
export const SIGN_TOP = MID + .373
export function mooseSign() {
  const face = (shape, color, z) => part(new THREE.ShapeGeometry(shape, 8), color, { y: MID, z })
  const edge = new THREE.ExtrudeGeometry(plate(TRIANGLE, 35), { depth: .012, bevelEnabled: false, curveSegments: 8 })
  return [
    // the aluminium plate, then what is on it, each layer a hair over the last
    part(edge, BACK, { y: MID, z: .04 }),
    face(plate(TRIANGLE, 35), YELLOW, .054), face(plate(TRIANGLE, 25), RED, .058), face(flat(FIELD), YELLOW, .062), face(flat(mooseOutline()), BLACK, .066),
    // the post with its cap, and behind the plate the rails and the clamps that hold it
    part(cyl(.03, .03, MID + .22, 10), STEEL, { y: -.1 }), part(cyl(.034, .034, .025, 10), 0x5b6165, { y: MID + .11 }),
    ...[-.2, .02].flatMap(y => [
      part(new THREE.BoxGeometry(.5 - y * .9 - .1, .035, .016), STEEL, { y: MID + y, z: .032 }),
      part(cyl(.038, .038, .04, 10), 0x6d7478, { y: MID + y - .02 }),
      ...[-1, 1].map(s => part(new THREE.CylinderGeometry(.009, .009, .03, 6).rotateX(Math.PI / 2), 0x4b5053, { x: s * .05, y: MID + y, z: .022 })),
    ]),
    // snow: along the two upper edges, and where the post goes into the ground
    ...[-1, 1].map(s => part(new THREE.IcosahedronGeometry(1, 1), SNOW, { x: s * .13, y: MID + .19, z: .045, sx: .17, sy: .018, sz: .032, rz: -s * Math.PI / 3 })),
    part(new THREE.IcosahedronGeometry(.05, 1), SNOW, { y: SIGN_TOP, z: .045, sy: .5 }),
    part(new THREE.IcosahedronGeometry(.17, 1), SNOW, { y: .01, sy: .4 }),
  ]
}
