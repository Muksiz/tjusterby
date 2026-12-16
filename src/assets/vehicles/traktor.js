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
  part(shape(S.body1), 0xbfc7cc, { x: 2.386, y: 1.298, z: -.003 }), // obj_4
  part(shape(S.body2), 0x2b2e31, { x: 2.116, y: 1.363, z: -.003 }), // obj_7
  part(shape(S.body3), 0xa7adb1, { x: 1.965, y: .582, z: 0 }), // obj_0
  part(shape(S.body4), 0x2b2e31, { x: 1.965, y: .582, z: 0 }), // obj_2
  part(shape(S.body5), 0xdde2e4, { x: 1.965, y: .623, z: 0 }), // obj_3
  part(shape(S.body6), 0xbfc7cc, { x: 1.686, y: 1.193, z: .382 }), // obj_13
  part(shape(S.body7), 0x2b2e31, { x: 1.606, y: 1.193, z: .382 }), // obj_12
  part(shape(S.body8), 0xffdd1a, { x: 1.321, y: .784, z: -.504 }), // obj_10
  part(shape(S.body9), 0x2b2e31, { x: 1.321, y: .875, z: -.491 }), // obj_11
  part(shape(S.body10), 0xe91d2d, { x: 1.243, y: 1.671, z: -.003 }), // obj_6
  part(shape(S.body11), 0xa7adb1, { x: 1.082, y: 1.419, z: .366 }), // obj_15
  part(shape(S.body12), 0x2a2a2a, { x: .938, y: 1.808, z: .457 }), // obj_18
  part(shape(S.body13), 0x828282, { x: .936, y: .978, z: -.003 }), // obj_14
  part(shape(S.body14), 0xfafafa, { x: .644, y: .892, z: .474 }), // obj_8_1
  part(shape(S.body15), 0xfafafa, { x: .644, y: .813, z: .481 }), // obj_8_3
  part(shape(S.body16), 0xdde2e4, { x: .557, y: 2.067, z: 0 }), // obj_22
  part(shape(S.body17), 0x009fd7, { x: .533, y: .825, z: .48 }), // obj_9
  part(shape(S.body18), 0xfafafa, { x: .421, y: .892, z: .474 }), // obj_8_4
  part(shape(S.body19), 0xfafafa, { x: .421, y: .813, z: .481 }), // obj_8_2
  part(shape(S.body20), 0xdde2e4, { x: .377, y: .949, z: 0 }), // obj_17
  part(shape(S.body21), 0x2b2e31, { x: -.047, y: 2.257, z: 0 }), // obj_29
  part(shape(S.body22), 0x2b2e31, { x: -.528, y: 2.315, z: 0 }), // obj_19
  part(shape(S.body23), 0x2b2e31, { x: -.535, y: 3.33, z: 0 }), // obj_25
  part(shape(S.body24), 0xe92d1d, { x: -.591, y: 2.269, z: 0 }), // obj_21
  part(shape(S.body25), 0xa7adb1, { x: -.806, y: 1.068, z: 0 }), // obj_16
  part(shape(S.body26), 0x2b2e31, { x: -.968, y: 1.068, z: 0 }), // obj_1
  part(shape(S.body27), 0x2b2e31, { x: -1.804, y: 1.97, z: -1.248 }), // obj_23
  part(shape(S.body28), 0x2b2e31, { x: -1.804, y: 1.97, z: 1.199 }), // obj_24
  part(shape(S.body29), 0x61676a, { x: -1.853, y: .982, z: 0 }), // obj_20
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.448, y: 1.298, z: -.382 }), // obj_5_1
  part(shape(S.head2), 0xffffff, { x: 2.448, y: 1.298, z: .375 }), // obj_5_2
  part(shape(S.head3), 0xfafafa, { x: .347, y: 3.327, z: -.462 }), // obj_27_2
  part(shape(S.head4), 0xfafafa, { x: .347, y: 3.327, z: .462 }), // obj_27_1
  part(shape(S.head5), 0xfefefe, { x: -1.417, y: 3.327, z: 0 }), // obj_26
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.82, y: 1.971, z: -1.172 }), // obj_28_1
  part(shape(S.tail2), 0xff0000, { x: -1.82, y: 1.971, z: 1.123 }), // obj_28_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink1), 0xff8000, { x: -.031, y: 2.258, z: -1.296 }), // obj_30_2
  part(shape(S.blink2), 0xff8000, { x: -.031, y: 2.258, z: 1.296 }), // obj_31_1
  part(shape(S.blink3), 0xff8000, { x: -1.82, y: 1.971, z: -1.324 }), // obj_30_1
  part(shape(S.blink4), 0xff8000, { x: -1.82, y: 1.971, z: 1.275 }), // obj_31_2
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.965, -.968]
