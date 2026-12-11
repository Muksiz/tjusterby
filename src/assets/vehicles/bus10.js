// bus10: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './bus10.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 5.349, y: 2.48, z: 0 }), // obj_16
  part(shape(S.body2), 0xbfc7cc, { x: 3.618, y: .499, z: 0 }), // obj_19
  part(shape(S.body3), 0x2b2e31, { x: 3.618, y: .499, z: 0 }), // obj_21
  part(shape(S.body4), 0xe35b22, { x: -.169, y: 1.459, z: 0 }), // obj_7
  part(shape(S.body5), 0x2b2e31, { x: -.169, y: 1.741, z: 0 }), // obj_14
  part(shape(S.body6), 0xa7adb1, { x: -.169, y: .929, z: 0 }), // obj_15
  part(shape(S.body7), 0xdde2e4, { x: -.169, y: 2.14, z: 0 }), // obj_17
  part(shape(S.body8), 0x2b2e31, { x: -1.355, y: 3.215, z: -.023 }), // obj_11
  part(shape(S.body9), 0xbfc7cc, { x: -1.36, y: 3.215, z: -.02 }), // obj_10
  part(shape(S.body10), 0xbfc7cc, { x: -2.333, y: .499, z: 0 }), // obj_18
  part(shape(S.body11), 0x2b2e31, { x: -2.333, y: .499, z: 0 }), // obj_20
  part(shape(S.body12), 0xfefefe, { x: -5.542, y: 1.083, z: 0 }), // obj_2
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 5.257, y: .795, z: -.809 }), // obj_6_1
  part(shape(S.head2), 0xffffff, { x: 5.257, y: .795, z: .809 }), // obj_6_2
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 5.186, y: 3.032, z: -.957 }), // obj_9_2
  part(shape(S.drl2), 0xfafafa, { x: 5.186, y: 3.032, z: .957 }), // obj_9_1
])

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: 5.267, y: 2.685, z: .682 }), // obj_1
  part(shape(S.sign2), 0xfbfbfb, { x: -5.605, y: 2.642, z: .537 }), // obj_0
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -5.524, y: 3.002, z: -.957 }), // obj_8_1
  part(shape(S.tail2), 0xff0000, { x: -5.524, y: 3.002, z: .957 }), // obj_8_2
  part(shape(S.tail3), 0xff0000, { x: -5.542, y: .926, z: -.991 }), // obj_3_2
  part(shape(S.tail4), 0xff0000, { x: -5.542, y: 1.294, z: -.991 }), // obj_3_3
  part(shape(S.tail5), 0xff0000, { x: -5.542, y: .926, z: .991 }), // obj_3_1
  part(shape(S.tail6), 0xff0000, { x: -5.542, y: 1.294, z: .991 }), // obj_3_4
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 5.26, y: .514, z: -.915 }), // obj_13_2
  part(shape(S.blink2), 0xff8000, { x: 5.26, y: .514, z: .915 }), // obj_12_1
  part(shape(S.blink5), 0xff8000, { x: 4.38, y: .965, z: -1.265 }), // obj_13_1
  part(shape(S.blink6), 0xff8000, { x: 4.38, y: .965, z: 1.265 }), // obj_12_2
  part(shape(S.blink13), 0xff8000, { x: -5.542, y: 1.189, z: -.991 }), // obj_13_3
  part(shape(S.blink14), 0xff8000, { x: -5.542, y: 1.189, z: .991 }), // obj_12_3
])

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink3), 0xff8000, { x: 4.433, y: .514, z: -1.265 }), // obj_5_1
  part(shape(S.blink4), 0xff8000, { x: 4.433, y: .514, z: 1.265 }), // obj_4_1
  part(shape(S.blink7), 0xff8000, { x: 1.798, y: .514, z: -1.265 }), // obj_5_2
  part(shape(S.blink8), 0xff8000, { x: 1.798, y: .514, z: 1.265 }), // obj_4_2
  part(shape(S.blink9), 0xff8000, { x: -.837, y: .514, z: -1.265 }), // obj_5_3
  part(shape(S.blink10), 0xff8000, { x: -.837, y: .514, z: 1.265 }), // obj_4_3
  part(shape(S.blink11), 0xff8000, { x: -3.473, y: .514, z: -1.265 }), // obj_5_4
  part(shape(S.blink12), 0xff8000, { x: -3.473, y: .514, z: 1.265 }), // obj_4_4
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null
