// yank: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './yank.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.034, y: .703, z: 0 }), // obj_11, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 2.511, y: .547, z: .002 }), // obj_8
  part(shape(S.body2), 0xdde2e4, { x: 2.492, y: .271, z: 0 }), // obj_9
  part(shape(S.body3), 0xa7adb1, { x: 1.851, y: .372, z: -.734 }), // obj_13
  part(shape(S.body4), 0x2b2e31, { x: 1.851, y: .372, z: -.734 }), // obj_15
  part(shape(S.body5), 0xa7adb1, { x: 1.851, y: .372, z: .734 }), // obj_12
  part(shape(S.body6), 0x2b2e31, { x: 1.851, y: .372, z: .734 }), // obj_14
  part(shape(S.body7), 0x2b2e31, { x: 1.011, y: 1.062, z: 0 }), // obj_7
  part(shape(S.body8), 0x2b2e31, { x: .102, y: 1.052, z: -.798 }), // obj_1
  part(shape(S.body9), 0x2b2e31, { x: .102, y: 1.052, z: .798 }), // obj_0
  part(shape(S.body10), 0x2b2e31, { x: -.896, y: 1.042, z: 0 }), // obj_6
  part(shape(S.body11), 0xa7adb1, { x: -1.17, y: .372, z: -.734 }), // obj_17
  part(shape(S.body12), 0x2b2e31, { x: -1.17, y: .372, z: -.734 }), // obj_19
  part(shape(S.body13), 0xa7adb1, { x: -1.17, y: .372, z: .734 }), // obj_16
  part(shape(S.body14), 0x2b2e31, { x: -1.17, y: .372, z: .734 }), // obj_18
  part(shape(S.body15), 0xdde2e4, { x: -2.413, y: .191, z: 0 }), // obj_5
  part(shape(S.body16), 0xa7adb1, { x: -2.474, y: .122, z: 0 }), // obj_3
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.539, y: .547, z: -.79 }), // obj_10_2
  part(shape(S.head2), 0xffffff, { x: 2.539, y: .547, z: -.558 }), // obj_10_3
  part(shape(S.head3), 0xffffff, { x: 2.539, y: .547, z: .558 }), // obj_10_4
  part(shape(S.head4), 0xffffff, { x: 2.539, y: .547, z: .79 }), // obj_10_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.575, y: .459, z: -.588 }), // obj_4_4
  part(shape(S.tail2), 0xff0000, { x: -2.575, y: .459, z: -.364 }), // obj_4_3
  part(shape(S.tail3), 0xff0000, { x: -2.575, y: .459, z: .364 }), // obj_4_2
  part(shape(S.tail4), 0xff0000, { x: -2.575, y: .459, z: .588 }), // obj_4_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.652, y: .356, z: -.832 }), // obj_2_1
  part(shape(S.blink2), 0xff8000, { x: 2.652, y: .356, z: .832 }), // obj_2_2
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.851, -1.17]
