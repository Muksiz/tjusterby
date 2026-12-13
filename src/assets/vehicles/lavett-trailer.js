// lavett-trailer: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './lavett-trailer.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xbfc7cc, { x: -1.334, y: .907, z: 0 }), // obj_11
  part(shape(S.body2), 0x61676a, { x: -1.837, y: 1.26, z: 0 }), // obj_17
  part(shape(S.body3), 0xa7adb1, { x: -2.012, y: 1.542, z: 0 }), // obj_16
  part(shape(S.body4), 0xbfc7cc, { x: -3.095, y: .497, z: .001 }), // obj_8
  part(shape(S.body5), 0x2b2e31, { x: -3.095, y: .497, z: .001 }), // obj_9
  part(shape(S.body6), 0x2b2e31, { x: -4.313, y: .497, z: .001 }), // obj_4
  part(shape(S.body7), 0xbfc7cc, { x: -4.313, y: .497, z: .001 }), // obj_7
  part(shape(S.body8), 0x4c4c4c, { x: -4.315, y: .705, z: 0 }), // obj_10
  part(shape(S.body9), 0x2b2e31, { x: -5.535, y: .497, z: .001 }), // obj_5
  part(shape(S.body10), 0xbfc7cc, { x: -5.535, y: .497, z: .001 }), // obj_6
  part(shape(S.body11), 0xfefefe, { x: -6.344, y: .654, z: 0 }), // obj_1
  part(shape(S.pivot1), 0x8c9196, { x: -7.164, y: .971, z: 0 }), // obj_14
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 3.158, y: 1.461, z: -1.662 }), // obj_15_2
  part(shape(S.drl2), 0xfafafa, { x: 3.158, y: 1.461, z: 1.662 }), // obj_15_1
])

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -6.344, y: .654, z: -1.133 }), // obj_13_3
  part(shape(S.tail2), 0xff0000, { x: -6.344, y: .654, z: -.884 }), // obj_13_4
  part(shape(S.tail3), 0xff0000, { x: -6.344, y: .654, z: .884 }), // obj_13_2
  part(shape(S.tail4), 0xff0000, { x: -6.344, y: .654, z: 1.132 }), // obj_13_1
  part(shape(S.tail5), 0xff0000, { x: -6.831, y: .913, z: -1.663 }), // obj_13_5
  part(shape(S.tail6), 0xff0000, { x: -6.831, y: .913, z: 1.662 }), // obj_13_6
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink11), 0xff8000, { x: -6.345, y: .654, z: -1.034 }), // obj_0
  part(shape(S.blink12), 0xff8000, { x: -6.345, y: .654, z: 1.033 }), // obj_2
])

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.312, y: 1.615, z: -1.392 }), // obj_12_5
  part(shape(S.blink2), 0xff8000, { x: 2.312, y: 1.615, z: 1.392 }), // obj_12_10
  part(shape(S.blink3), 0xff8000, { x: -.079, y: 1.276, z: -1.392 }), // obj_12_3
  part(shape(S.blink4), 0xff8000, { x: -.079, y: 1.276, z: 1.392 }), // obj_12_9
  part(shape(S.blink5), 0xff8000, { x: -2.067, y: 1.276, z: -1.392 }), // obj_12_2
  part(shape(S.blink6), 0xff8000, { x: -2.067, y: 1.276, z: 1.392 }), // obj_12_6
  part(shape(S.blink7), 0xff8000, { x: -4.055, y: 1.276, z: -1.392 }), // obj_12_8
  part(shape(S.blink8), 0xff8000, { x: -4.055, y: 1.276, z: 1.392 }), // obj_12_4
  part(shape(S.blink9), 0xff8000, { x: -6.043, y: 1.276, z: -1.392 }), // obj_12_7
  part(shape(S.blink10), 0xff8000, { x: -6.043, y: 1.276, z: 1.392 }), // obj_12_1
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in its truck's frame:) where it is hinged (the green cylinders' centre) and where its wheels run (x)
export const HINGE = [3.204, 1.081, 0]
export const TRAILER_AXLE = -4.315
