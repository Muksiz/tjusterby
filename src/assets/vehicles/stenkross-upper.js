// stenkross-upper: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './stenkross-upper.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -2.535, y: 2.683, z: -2.72 }), // obj_14, 0xffa500 in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xa7adb1, { x: 2.294, y: 3.171, z: -1.902 }), // obj_13
  part(shape(S.body2), 0x2b2e31, { x: 2.289, y: 3.168, z: -1.902 }), // obj_12
  part(shape(S.body3), 0xdde2e4, { x: 1.668, y: 2.266, z: -2.455 }), // obj_10
  part(shape(S.body4), 0xdde2e4, { x: 1.668, y: 2.266, z: -1.349 }), // obj_11
  part(shape(S.body5), 0x61676a, { x: .981, y: 1.912, z: -2.459 }), // obj_9
  part(shape(S.body6), 0x61676a, { x: .981, y: 1.912, z: -1.344 }), // obj_8
  part(shape(S.body7), 0x2b2e31, { x: -1.415, y: 2.693, z: -1.968 }), // obj_7
  part(shape(S.body8), 0xf9f9f9, { x: -3.403, y: 1.954, z: -2.784 }), // obj_2
  part(shape(S.body9), 0x2b2e31, { x: -3.502, y: 1.799, z: -2.784 }), // obj_4
  part(shape(S.body10), 0xffdd1a, { x: -3.522, y: 1.801, z: -2.784 }), // obj_3
  part(shape(S.body11), 0x2b2e31, { x: -4.301, y: 2.142, z: -4.678 }), // obj_6
  part(shape(S.body12), 0x2b2e31, { x: -5.183, y: 3.401, z: -4.063 }), // obj_5
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -5.252, y: 1.564, z: -4.568 }), // obj_1_2
  part(shape(S.tail2), 0xff0000, { x: -5.252, y: 1.564, z: -1 }), // obj_1_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: stenkross-joints.js says where it turns)
