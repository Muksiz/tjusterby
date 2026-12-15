// train-bak: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './train-bak.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xfafafa, { x: -17.415, y: 1.759, z: -11.134 }), // obj_3
  part(shape(S.body2), 0x2b2e31, { x: -21.552, y: .754, z: -11.134 }), // obj_0
  part(shape(S.body3), 0x2b2e31, { x: -22.641, y: 2.673, z: -11.134 }), // obj_5
  part(shape(S.body4), 0xa7adb1, { x: -23.064, y: .647, z: -11.134 }), // obj_1
  part(shape(S.body5), 0x46b749, { x: -23.079, y: 2.25, z: -11.134 }), // obj_4
  part(shape(S.body6), 0xfafafa, { x: -23.095, y: 2.35, z: -11.134 }), // obj_2
  part(shape(S.body7), 0xa7adb1, { x: -29.579, y: 2.709, z: -11.134 }), // obj_10
  part(shape(S.body8), 0xfafafa, { x: -30.465, y: 2.205, z: -11.134 }), // obj_9
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: -29.118, y: 3.136, z: -11.131 }), // obj_7
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -30.464, y: 2.232, z: -10.304 }), // obj_8_1
  part(shape(S.tail2), 0xff0000, { x: -30.465, y: 2.232, z: -11.963 }), // obj_8_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: train-joints.js says where it turns)
