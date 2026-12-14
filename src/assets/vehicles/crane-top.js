// crane-top: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './crane-top.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 10.865, y: 32.776, z: .731 }), // obj_3
  part(shape(S.body2), 0x2b2e31, { x: .553, y: 35.916, z: .731 }), // obj_5
  part(shape(S.body3), 0xffa500, { x: 0, y: 36.622, z: -.596 }), // obj_6
  part(shape(S.body4), 0xdde2e4, { x: -5.154, y: 34.024, z: -1.005 }), // obj_7_8
  part(shape(S.body5), 0x2b2e31, { x: -5.766, y: 33.999, z: -1.557 }), // obj_7
  part(shape(S.body6), 0x61676a, { x: -7.018, y: 40.338, z: .731 }), // obj_1
  part(shape(S.body7), 0xbfc7cc, { x: -15.631, y: 34.345, z: .731 }), // obj_4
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
  part(shape(S.tail1), 0xff0000, { x: -7.018, y: 40.636, z: .731 }), // obj_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: crane-joints.js says where it turns)
