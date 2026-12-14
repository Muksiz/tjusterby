// traktor: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './traktor.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xbfc7cc, { x: 2.853, y: 1.552, z: -.004 }), // obj_4
  part(shape(S.body2), 0x2b2e31, { x: 2.53, y: 1.63, z: -.003 }), // obj_7
  part(shape(S.body3), 0xa7adb1, { x: 2.35, y: .696, z: 0 }), // obj_0
  part(shape(S.body4), 0x2b2e31, { x: 2.35, y: .696, z: 0 }), // obj_2
  part(shape(S.body5), 0xdde2e4, { x: 2.35, y: .746, z: 0 }), // obj_3
  part(shape(S.body6), 0xbfc7cc, { x: 2.016, y: 1.427, z: .457 }), // obj_13
  part(shape(S.body7), 0x2b2e31, { x: 1.921, y: 1.427, z: .457 }), // obj_12
  part(shape(S.body8), 0xffdd1a, { x: 1.579, y: .937, z: -.603 }), // obj_10
  part(shape(S.body9), 0x2b2e31, { x: 1.579, y: 1.046, z: -.588 }), // obj_11
  part(shape(S.body10), 0xe91d2d, { x: 1.486, y: 1.999, z: -.004 }), // obj_6
  part(shape(S.body11), 0xa7adb1, { x: 1.294, y: 1.697, z: .438 }), // obj_15
  part(shape(S.body12), 0x2a2a2a, { x: 1.122, y: 2.162, z: .546 }), // obj_18
  part(shape(S.body13), 0x828282, { x: 1.119, y: 1.169, z: -.003 }), // obj_14
  part(shape(S.body14), 0xfafafa, { x: .77, y: 1.066, z: .567 }), // obj_8_3
  part(shape(S.body15), 0xfafafa, { x: .77, y: .972, z: .575 }), // obj_8_2
  part(shape(S.body16), 0xdde2e4, { x: .666, y: 2.472, z: 0 }), // obj_22
  part(shape(S.body17), 0x009fd7, { x: .637, y: .987, z: .573 }), // obj_9
  part(shape(S.body18), 0xfafafa, { x: .503, y: 1.066, z: .567 }), // obj_8_4
  part(shape(S.body19), 0xfafafa, { x: .503, y: .972, z: .575 }), // obj_8_1
  part(shape(S.body20), 0xdde2e4, { x: .451, y: 1.135, z: 0 }), // obj_17
  part(shape(S.body21), 0x2b2e31, { x: -.056, y: 2.699, z: 0 }), // obj_29
  part(shape(S.body22), 0x2b2e31, { x: -.631, y: 2.768, z: 0 }), // obj_19
  part(shape(S.body23), 0x2b2e31, { x: -.64, y: 3.982, z: 0 }), // obj_25
  part(shape(S.body24), 0xe92d1d, { x: -.707, y: 2.713, z: 0 }), // obj_21
  part(shape(S.body25), 0xa7adb1, { x: -.964, y: 1.277, z: 0 }), // obj_16
  part(shape(S.body26), 0x2b2e31, { x: -1.158, y: 1.277, z: 0 }), // obj_1
  part(shape(S.body27), 0xfefefe, { x: -1.695, y: 3.978, z: 0 }), // obj_26
  part(shape(S.body28), 0x2b2e31, { x: -2.157, y: 2.356, z: -1.492 }), // obj_23
  part(shape(S.body29), 0x2b2e31, { x: -2.157, y: 2.356, z: 1.434 }), // obj_24
  part(shape(S.body30), 0x61676a, { x: -2.216, y: 1.174, z: 0 }), // obj_20
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.928, y: 1.552, z: -.456 }), // obj_5_1
  part(shape(S.head2), 0xffffff, { x: 2.928, y: 1.552, z: .448 }), // obj_5_2
  part(shape(S.head3), 0xfafafa, { x: .416, y: 3.978, z: -.552 }), // obj_27_2
  part(shape(S.head4), 0xfafafa, { x: .416, y: 3.978, z: .552 }), // obj_27_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.177, y: 2.357, z: -1.401 }), // obj_28_2
  part(shape(S.tail2), 0xff0000, { x: -2.177, y: 2.357, z: 1.343 }), // obj_28_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink1), 0xff8000, { x: -.037, y: 2.7, z: -1.549 }), // obj_30_2
  part(shape(S.blink2), 0xff8000, { x: -.037, y: 2.7, z: 1.549 }), // obj_31_1
  part(shape(S.blink3), 0xff8000, { x: -2.177, y: 2.356, z: -1.583 }), // obj_30_1
  part(shape(S.blink4), 0xff8000, { x: -2.177, y: 2.356, z: 1.525 }), // obj_31_2
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [2.35, -1.158]
