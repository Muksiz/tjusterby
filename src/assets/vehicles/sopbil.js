// sopbil: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './sopbil.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 4.635, y: 1.717, z: .003 }), // obj_0
  part(shape(S.body2), 0x2b2e31, { x: 4.06, y: 1.675, z: 0 }), // obj_1
  part(shape(S.body3), 0xbfc7cc, { x: 3.684, y: .501, z: 0 }), // obj_2
  part(shape(S.body4), 0x2b2e31, { x: 3.684, y: .501, z: 0 }), // obj_3
  part(shape(S.body5), 0xdde2e4, { x: 3.543, y: 2.137, z: 0 }), // obj_10
  part(shape(S.body6), 0x2b2e31, { x: 1.967, y: 1.379, z: -1.364 }), // obj_35
  part(shape(S.body7), 0x2b2e31, { x: 1.967, y: 1.379, z: 1.364 }), // obj_37
  part(shape(S.body8), 0xdde2e4, { x: 1.284, y: .684, z: 0 }), // obj_8
  part(shape(S.body9), 0xa7adb1, { x: 1.248, y: .819, z: 0 }), // obj_6
  part(shape(S.body10), 0xa7adb1, { x: 1.248, y: .654, z: 0 }), // obj_14
  part(shape(S.body11), 0x61676a, { x: 1.223, y: .651, z: 0 }), // obj_7
  part(shape(S.body12), 0x61676a, { x: 1.12, y: 1.651, z: .003 }), // obj_43
  part(shape(S.body13), 0xbfc7cc, { x: -.452, y: .446, z: 0 }), // obj_11
  part(shape(S.body14), 0x2b2e31, { x: -.461, y: 2.398, z: 0 }), // obj_30
  part(shape(S.body15), 0xbfc7cc, { x: -1.103, y: .501, z: 0 }), // obj_4
  part(shape(S.body16), 0x2b2e31, { x: -1.103, y: .501, z: 0 }), // obj_5
  part(shape(S.body17), 0xa7adb1, { x: -1.103, y: .819, z: 0 }), // obj_13
  part(shape(S.body18), 0x4c4c4c, { x: -1.103, y: .683, z: 0 }), // obj_15
  part(shape(S.body19), 0xdde2e4, { x: -1.134, y: 2.208, z: 0 }), // obj_44
  part(shape(S.body20), 0xbfc7cc, { x: -1.754, y: .446, z: 0 }), // obj_12
  part(shape(S.body21), 0xa7adb1, { x: -3.382, y: 2.135, z: 0 }), // obj_22
  part(shape(S.body22), 0x2b2e31, { x: -3.689, y: 3.326, z: -1.173 }), // obj_31
  part(shape(S.body23), 0x2b2e31, { x: -3.689, y: 3.326, z: 1.173 }), // obj_33
  part(shape(S.body24), 0x61676a, { x: -3.7, y: 2.814, z: -.92 }), // obj_21
  part(shape(S.body25), 0x61676a, { x: -3.7, y: 2.814, z: .92 }), // obj_19
  part(shape(S.body26), 0xdde2e4, { x: -3.879, y: 2.366, z: -.92 }), // obj_20
  part(shape(S.body27), 0xdde2e4, { x: -3.879, y: 2.366, z: .92 }), // obj_18
  part(shape(S.body28), 0xa7adb1, { x: -4.1, y: 2.182, z: 0 }), // obj_28
  part(shape(S.body29), 0x2b2e31, { x: -4.394, y: .877, z: -1.364 }), // obj_39
  part(shape(S.body30), 0x2b2e31, { x: -4.394, y: .877, z: 1.364 }), // obj_41
  part(shape(S.body31), 0xa7adb1, { x: -4.474, y: 1.658, z: 0 }), // obj_27
  part(shape(S.body32), 0xbfc7cc, { x: -4.499, y: 1.093, z: 0 }), // obj_16
  part(shape(S.body33), 0xfefefe, { x: -4.499, y: .893, z: 0 }), // obj_17
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 4.633, y: .788, z: -1.016 }), // obj_9_2
  part(shape(S.head2), 0xffffff, { x: 4.633, y: .788, z: 1.016 }), // obj_9_1
  part(shape(S.head3), 0xfafafa, { x: 2.181, y: 3.416, z: -1.176 }), // obj_29_2
  part(shape(S.head4), 0xfafafa, { x: 2.181, y: 3.416, z: 1.191 }), // obj_29_1
  part(shape(S.head5), 0xfafafa, { x: 1.945, y: 1.378, z: -1.375 }), // obj_36
  part(shape(S.head6), 0xfafafa, { x: 1.945, y: 1.378, z: 1.375 }), // obj_38
  part(shape(S.head7), 0xfafafa, { x: -3.712, y: 3.321, z: -1.179 }), // obj_32
  part(shape(S.head8), 0xfafafa, { x: -3.712, y: 3.321, z: 1.179 }), // obj_34
  part(shape(S.head9), 0xfafafa, { x: -4.415, y: .876, z: -1.375 }), // obj_40
  part(shape(S.head10), 0xfafafa, { x: -4.415, y: .876, z: 1.375 }), // obj_42
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -3.554, y: 3.299, z: -.609 }), // obj_26_2
  part(shape(S.tail2), 0xff0000, { x: -3.554, y: 3.299, z: .609 }), // obj_26_1
  part(shape(S.tail3), 0xff0000, { x: -4.499, y: 1.043, z: -1.145 }), // obj_26_5
  part(shape(S.tail4), 0xff0000, { x: -4.499, y: 1.294, z: -1.145 }), // obj_26_6
  part(shape(S.tail5), 0xff0000, { x: -4.499, y: 1.294, z: 1.145 }), // obj_26_3
  part(shape(S.tail6), 0xff0000, { x: -4.499, y: 1.043, z: 1.145 }), // obj_26_4
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 4.75, y: 2.834, z: -1.055 }), // obj_23_5
  part(shape(S.blink2), 0xff8000, { x: 4.75, y: 2.834, z: 1.055 }), // obj_23_6
  part(shape(S.blink3), 0xff8000, { x: 4.636, y: 1.557, z: -.638 }), // obj_23_7
  part(shape(S.blink4), 0xff8000, { x: 4.636, y: 1.557, z: .639 }), // obj_23_8
  part(shape(S.blink5), 0xff8000, { x: 4.635, y: .788, z: -1.225 }), // obj_24_2
  part(shape(S.blink6), 0xff8000, { x: 4.635, y: .788, z: 1.225 }), // obj_25_3
  part(shape(S.blink7), 0xff8000, { x: 4.361, y: .829, z: -1.277 }), // obj_24_1
  part(shape(S.blink8), 0xff8000, { x: 4.361, y: .829, z: 1.277 }), // obj_25_1
  part(shape(S.blink9), 0xff8000, { x: 2.071, y: .819, z: -1.238 }), // obj_23_3
  part(shape(S.blink10), 0xff8000, { x: 2.071, y: .819, z: 1.238 }), // obj_23_12
  part(shape(S.blink11), 0xff8000, { x: .424, y: .819, z: -1.238 }), // obj_23_2
  part(shape(S.blink12), 0xff8000, { x: .424, y: .819, z: 1.238 }), // obj_23_10
  part(shape(S.blink13), 0xff8000, { x: -1.103, y: .819, z: -1.238 }), // obj_23_1
  part(shape(S.blink14), 0xff8000, { x: -1.103, y: .819, z: 1.238 }), // obj_23_11
  part(shape(S.blink15), 0xff8000, { x: -3.622, y: .87, z: -1.277 }), // obj_23_4
  part(shape(S.blink16), 0xff8000, { x: -3.622, y: .87, z: 1.277 }), // obj_23_9
  part(shape(S.blink17), 0xff8000, { x: -4.499, y: 1.194, z: -1.145 }), // obj_24_3
  part(shape(S.blink18), 0xff8000, { x: -4.499, y: 1.194, z: 1.145 }), // obj_25_2
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [3.684, -1.754]
