// train-lok: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './train-lok.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xe91d2d, { x: 30.464, y: 2.232, z: 3.444 }), // obj_9
  part(shape(S.body2), 0xa7adb1, { x: 29.579, y: 2.709, z: 3.444 }), // obj_11
  part(shape(S.body3), 0xfafafa, { x: 25.215, y: 1.759, z: 3.444 }), // obj_3
  part(shape(S.body4), 0xfafafa, { x: 23.095, y: 2.35, z: 3.444 }), // obj_2
  part(shape(S.body5), 0x46b749, { x: 23.079, y: 2.251, z: 3.444 }), // obj_4
  part(shape(S.body6), 0xa7adb1, { x: 23.064, y: .647, z: 3.444 }), // obj_1
  part(shape(S.body7), 0x2b2e31, { x: 22.641, y: 2.673, z: 3.444 }), // obj_7
  part(shape(S.body8), 0x2b2e31, { x: 21.561, y: .754, z: 3.443 }), // obj_0
  part(shape(S.body9), 0x2b2e31, { x: 14.313, y: 2.017, z: 3.444 }), // obj_5
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 30.465, y: 2.205, z: 2.843 }), // obj_10_1
  part(shape(S.head2), 0xffffff, { x: 30.465, y: 2.205, z: 4.045 }), // obj_10_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: 29.118, y: 3.136, z: 3.441 }), // obj_8
])

// the tail lights: none
export const rear = null

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: train-joints.js says where it turns)
