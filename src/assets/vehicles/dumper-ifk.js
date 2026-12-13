// dumper-ifk: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './dumper-ifk.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 3.267, y: 2.194, z: 0 }), // obj_4, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 4.361, y: 1.774, z: .003 }), // obj_36
  part(shape(S.body2), 0xa7adb1, { x: 4.042, y: 1.926, z: 0 }), // obj_19
  part(shape(S.body3), 0x2b2e31, { x: 3.785, y: 1.731, z: 0 }), // obj_35
  part(shape(S.body4), 0x2b2e31, { x: 3.409, y: .501, z: 0 }), // obj_32
  part(shape(S.body5), 0xbfc7cc, { x: 3.409, y: .501, z: 0 }), // obj_33
  part(shape(S.body6), 0x61676a, { x: 3.318, y: 1.986, z: .003 }), // obj_17
  part(shape(S.body7), 0x61676a, { x: 2.967, y: 3.458, z: 0 }), // obj_2
  part(shape(S.body8), 0xe1ad34, { x: 2.951, y: 2.043, z: 0 }), // obj_3
  part(shape(S.body9), 0xdde2e4, { x: 1.007, y: .74, z: 0 }), // obj_6
  part(shape(S.body10), 0xa7adb1, { x: .97, y: .875, z: 0 }), // obj_14
  part(shape(S.body11), 0x61676a, { x: .946, y: .707, z: 0 }), // obj_7
  part(shape(S.body12), 0xa7adb1, { x: -.373, y: .71, z: 0 }), // obj_5
  part(shape(S.body13), 0x61676a, { x: -.972, y: .822, z: 0 }), // obj_8
  part(shape(S.body14), 0x2b2e31, { x: -1.383, y: .501, z: 0 }), // obj_22
  part(shape(S.body15), 0xbfc7cc, { x: -1.383, y: .501, z: 0 }), // obj_23
  part(shape(S.body16), 0x4c4c4c, { x: -2.034, y: .739, z: 0 }), // obj_13
  part(shape(S.body17), 0xbfc7cc, { x: -2.034, y: .573, z: 0 }), // obj_21
  part(shape(S.body18), 0xbfc7cc, { x: -3.338, y: .644, z: 0 }), // obj_11
  part(shape(S.body19), 0x2b2e31, { x: -3.338, y: .644, z: 0 }), // obj_12
  part(shape(S.body20), 0xbfc7cc, { x: -4.126, y: .687, z: -.942 }), // obj_24
  part(shape(S.body21), 0xfefefe, { x: -4.126, y: .687, z: 0 }), // obj_28
  part(shape(S.body22), 0xbfc7cc, { x: -4.126, y: .687, z: .942 }), // obj_25
  part(shape(S.hinge1), 0x8c9196, { x: -3.789, y: 1.136, z: 0 }), // obj_34
  part(shape(S.pivot1), 0x8c9196, { x: 1.73, y: .693, z: 0 }), // obj_18
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 4.505, y: 3.126, z: -.811 }), // obj_20_1
  part(shape(S.head2), 0xffffff, { x: 4.505, y: 3.126, z: .811 }), // obj_20_2
  part(shape(S.head3), 0xffffff, { x: 4.358, y: .843, z: -1.017 }), // obj_20_7
  part(shape(S.head4), 0xffffff, { x: 4.358, y: .843, z: 1.017 }), // obj_20_8
  part(shape(S.head5), 0xffffff, { x: 4.198, y: 3.438, z: -.666 }), // obj_20_3
  part(shape(S.head6), 0xffffff, { x: 4.198, y: 3.438, z: -.331 }), // obj_20_4
  part(shape(S.head7), 0xffffff, { x: 4.198, y: 3.438, z: .337 }), // obj_20_5
  part(shape(S.head8), 0xffffff, { x: 4.198, y: 3.438, z: .673 }), // obj_20_6
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -4.126, y: .687, z: -1.142 }), // obj_29_1
  part(shape(S.tail2), 0xff0000, { x: -4.126, y: .687, z: -.892 }), // obj_29_2
  part(shape(S.tail3), 0xff0000, { x: -4.126, y: .687, z: .892 }), // obj_29_3
  part(shape(S.tail4), 0xff0000, { x: -4.126, y: .687, z: 1.142 }), // obj_29_4
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 4.476, y: 2.892, z: -1.056 }), // obj_16_3
  part(shape(S.blink2), 0xff8000, { x: 4.476, y: 2.892, z: 1.056 }), // obj_15_3
  part(shape(S.blink3), 0xff8000, { x: 4.361, y: .843, z: -1.226 }), // obj_31
  part(shape(S.blink4), 0xff8000, { x: 4.361, y: 1.614, z: -.638 }), // obj_15_2
  part(shape(S.blink5), 0xff8000, { x: 4.361, y: 1.614, z: .64 }), // obj_16_1
  part(shape(S.blink6), 0xff8000, { x: 4.361, y: .843, z: 1.226 }), // obj_30
  part(shape(S.blink7), 0xff8000, { x: 4.086, y: .885, z: -1.278 }), // obj_9_4
  part(shape(S.blink8), 0xff8000, { x: 4.086, y: .885, z: 1.278 }), // obj_10_1
  part(shape(S.blink9), 0xff8000, { x: 2.967, y: 3.597, z: -1.026 }), // obj_15_1
  part(shape(S.blink10), 0xff8000, { x: 2.967, y: 3.597, z: 1.026 }), // obj_16_2
  part(shape(S.blink11), 0xff8000, { x: 1.795, y: .875, z: -1.239 }), // obj_9_1
  part(shape(S.blink12), 0xff8000, { x: 1.795, y: .875, z: 1.239 }), // obj_10_4
  part(shape(S.blink13), 0xff8000, { x: .145, y: .875, z: -1.239 }), // obj_9_3
  part(shape(S.blink14), 0xff8000, { x: .145, y: .875, z: 1.239 }), // obj_10_3
  part(shape(S.blink15), 0xff8000, { x: -2.686, y: .875, z: -1.239 }), // obj_9_2
  part(shape(S.blink16), 0xff8000, { x: -2.686, y: .875, z: 1.239 }), // obj_10_2
  part(shape(S.blink17), 0xff8000, { x: -4.126, y: .687, z: -1.042 }), // obj_27
  part(shape(S.blink18), 0xff8000, { x: -4.126, y: .687, z: 1.042 }), // obj_26
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// where the bed is hinged (the green cylinders' centre), and the tipping cylinder's pivots (the blue markers): on the frame,
// and under the bed with the bed down
export const HINGE = [-3.789, 1.136, 0]
export const FRAME_PIVOT = [1.73, .693, 0]
export const BED_PIVOT = [-.617, 1.09, -.003]
// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted), the axis its rear wheels turn
// about
export const AXLES = [3.409, -2.034]
