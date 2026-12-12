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
  part(shape(S.body1), 0xf9f9f9, { x: 5.35, y: .523, z: 0 }), // obj_24
  part(shape(S.body2), 0xdde2e4, { x: 5.345, y: .868, z: 0 }), // obj_13
  part(shape(S.body3), 0x2b2e31, { x: 5.32, y: .688, z: 0 }), // obj_25
  part(shape(S.body4), 0x61676a, { x: 5.249, y: 2.487, z: 0 }), // obj_4
  part(shape(S.body5), 0x2b2e31, { x: 5.172, y: 2.187, z: 0 }), // obj_17
  part(shape(S.body6), 0x2b2e31, { x: 3.742, y: .501, z: 0 }), // obj_0
  part(shape(S.body7), 0xbfc7cc, { x: 3.742, y: .501, z: 0 }), // obj_2
  part(shape(S.body8), 0x2b2e31, { x: -.049, y: 2.29, z: 0 }), // obj_22
  part(shape(S.body9), 0xe35b22, { x: -.078, y: 1.463, z: 0 }), // obj_10
  part(shape(S.body10), 0xa7adb1, { x: -.078, y: .931, z: 0 }), // obj_26
  part(shape(S.body11), 0xdde2e4, { x: -.086, y: 2.145, z: 0 }), // obj_21
  part(shape(S.body12), 0x2b2e31, { x: -1.592, y: 3.224, z: .015 }), // obj_5
  part(shape(S.body13), 0xdde2e4, { x: -1.592, y: 3.224, z: .015 }), // obj_23
  part(shape(S.body14), 0x2b2e31, { x: -2.225, y: .501, z: 0 }), // obj_1
  part(shape(S.body15), 0xbfc7cc, { x: -2.225, y: .501, z: 0 }), // obj_3
  part(shape(S.body16), 0x2b2e31, { x: -4.477, y: 1.011, z: .001 }), // obj_9
  part(shape(S.body17), 0xfefefe, { x: -5.442, y: 1.086, z: 0 }), // obj_7
  part(shape(S.body18), 0x2b2e31, { x: -5.452, y: 2.603, z: 0 }), // obj_18
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 5.321, y: .93, z: -.891 }), // obj_14_2
  part(shape(S.head2), 0xffffff, { x: 5.321, y: .93, z: .891 }), // obj_14_1
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 5.168, y: 2.958, z: -.959 }), // obj_11_2
  part(shape(S.drl2), 0xfafafa, { x: 5.168, y: 2.958, z: .959 }), // obj_11_1
])

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: 5.255, y: 2.632, z: .461 }), // obj_19
  part(shape(S.sign2), 0xfbfbfb, { x: -5.507, y: 2.668, z: .533 }), // obj_20
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -5.423, y: 3.01, z: -.887 }), // obj_12_2
  part(shape(S.tail2), 0xff0000, { x: -5.423, y: 3.01, z: .897 }), // obj_12_1
  part(shape(S.tail3), 0xff0000, { x: -5.442, y: .928, z: -.994 }), // obj_6_2
  part(shape(S.tail4), 0xff0000, { x: -5.442, y: 1.298, z: -.994 }), // obj_6_3
  part(shape(S.tail5), 0xff0000, { x: -5.442, y: .928, z: .994 }), // obj_6_1
  part(shape(S.tail6), 0xff0000, { x: -5.442, y: 1.298, z: .994 }), // obj_6_4
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 5.323, y: .813, z: -.859 }), // obj_16_3
  part(shape(S.blink2), 0xff8000, { x: 5.323, y: .813, z: .86 }), // obj_15_3
  part(shape(S.blink3), 0xff8000, { x: 4.248, y: 1.011, z: -1.268 }), // obj_16_1
  part(shape(S.blink4), 0xff8000, { x: 4.248, y: 1.011, z: 1.268 }), // obj_15_2
  part(shape(S.blink11), 0xff8000, { x: -5.442, y: 1.192, z: -.993 }), // obj_16_2
  part(shape(S.blink12), 0xff8000, { x: -5.442, y: 1.192, z: .994 }), // obj_15_1
])

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink5), 0xff8000, { x: 2.149, y: .515, z: -1.268 }), // obj_8_3
  part(shape(S.blink6), 0xff8000, { x: 2.149, y: .515, z: 1.268 }), // obj_8_6
  part(shape(S.blink7), 0xff8000, { x: -.493, y: .515, z: -1.268 }), // obj_8_2
  part(shape(S.blink8), 0xff8000, { x: -.493, y: .515, z: 1.268 }), // obj_8_4
  part(shape(S.blink9), 0xff8000, { x: -3.135, y: .515, z: -1.268 }), // obj_8_1
  part(shape(S.blink10), 0xff8000, { x: -3.135, y: .515, z: 1.268 }), // obj_8_5
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [3.742, -2.225]
