// excavator-cab: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './excavator-cab.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: -1.674, y: 2.041, z: 1.137 }), // obj_3
  part(shape(S.body2), 0xfafafa, { x: -1.816, y: 1.386, z: 1.591 }), // obj_8_5
  part(shape(S.body3), 0xfafafa, { x: -1.827, y: 1.386, z: -1.591 }), // obj_8_12
  part(shape(S.body4), 0xfafafa, { x: -1.981, y: 1.386, z: 1.591 }), // obj_8_3
  part(shape(S.body5), 0xfafafa, { x: -2.027, y: 1.386, z: -1.591 }), // obj_8_6
  part(shape(S.body6), 0xfafafa, { x: -2.139, y: 1.386, z: 1.591 }), // obj_8_10
  part(shape(S.body7), 0xfafafa, { x: -2.185, y: 1.386, z: -1.591 }), // obj_8_9
  part(shape(S.body8), 0xfafafa, { x: -2.339, y: 1.386, z: 1.591 }), // obj_8_11
  part(shape(S.body9), 0xfafafa, { x: -2.35, y: 1.386, z: -1.591 }), // obj_8_4
  part(shape(S.body10), 0x2b2e31, { x: -2.767, y: 2.28, z: -.491 }), // obj_6
  part(shape(S.body11), 0xffa500, { x: -2.78, y: 2.256, z: 0 }), // obj_7
  part(shape(S.body12), 0x2b2e31, { x: -2.823, y: 2.847, z: -.077 }), // obj_11
  part(shape(S.body13), 0x2b2e31, { x: -3.481, y: 1.433, z: 0 }), // obj_10
  part(shape(S.body14), 0xffdd1a, { x: -3.497, y: 1.435, z: 0 }), // obj_9
  part(shape(S.body15), 0x61676a, { x: -4.111, y: 2.434, z: -.204 }), // obj_1
  part(shape(S.body16), 0xfafafa, { x: -5.021, y: 1.667, z: -.366 }), // obj_8_1
  part(shape(S.body17), 0xfafafa, { x: -5.021, y: 1.667, z: -.08 }), // obj_8_8
  part(shape(S.body18), 0xfafafa, { x: -5.021, y: 1.667, z: .146 }), // obj_8_2
  part(shape(S.body19), 0xfafafa, { x: -5.021, y: 1.667, z: .383 }), // obj_8_7
  part(shape(S.body20), 0x8c9196, { x: -.943, y: 1.896, z: .15 }), // pin
  part(shape(S.body21), 0x8c9196, { x: -.943, y: 1.896, z: 1.048 }), // pin
  part(shape(S.body22), 0x8c9196, { x: -1.599, y: 2.139, z: .599 }), // pin
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xfafafa, { x: -.748, y: 3.422, z: -1.532 }), // obj_12_2
  part(shape(S.head2), 0xfafafa, { x: -.748, y: 3.422, z: -.428 }), // obj_12_4
  part(shape(S.head3), 0xfafafa, { x: -4.89, y: 2.262, z: -1.375 }), // obj_12_1
  part(shape(S.head4), 0xfafafa, { x: -4.89, y: 2.262, z: 1.375 }), // obj_12_3
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -4.875, y: 1.246, z: -1.421 }), // obj_2_2
  part(shape(S.tail2), 0xff0000, { x: -4.875, y: 1.246, z: 1.421 }), // obj_2_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: excavator-joints.js says where it turns)
