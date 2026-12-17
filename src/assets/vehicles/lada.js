// lada: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './lada.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: .03, y: .844, z: 0 }), // obj_2, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 1.989, y: .687, z: 0 }), // obj_8
  part(shape(S.body2), 0x2b2e31, { x: 1.496, y: .316, z: -.678 }), // obj_10
  part(shape(S.body3), 0xa7adb1, { x: 1.496, y: .316, z: -.678 }), // obj_12
  part(shape(S.body4), 0x2b2e31, { x: 1.496, y: .316, z: .678 }), // obj_11
  part(shape(S.body5), 0xa7adb1, { x: 1.496, y: .316, z: .678 }), // obj_13
  part(shape(S.body6), 0x61676a, { x: .814, y: .986, z: 0 }), // obj_9
  part(shape(S.body7), 0x2b2e31, { x: .055, y: .548, z: 0 }), // obj_6
  part(shape(S.body8), 0x2b2e31, { x: -.121, y: 1.15, z: 0 }), // obj_1
  part(shape(S.body9), 0x2b2e31, { x: -.869, y: .316, z: -.678 }), // obj_14
  part(shape(S.body10), 0xa7adb1, { x: -.869, y: .316, z: -.678 }), // obj_16
  part(shape(S.body11), 0x2b2e31, { x: -.869, y: .316, z: .678 }), // obj_15
  part(shape(S.body12), 0xa7adb1, { x: -.869, y: .316, z: .678 }), // obj_17
  part(shape(S.body13), 0xa7adb1, { x: -1.793, y: .317, z: .387 }), // obj_0
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.027, y: .692, z: -.682 }), // obj_5_1
  part(shape(S.head2), 0xffffff, { x: 2.027, y: .692, z: .682 }), // obj_5_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.949, y: .659, z: -.448 }), // obj_7_2
  part(shape(S.tail2), 0xff0000, { x: -1.949, y: .659, z: .448 }), // obj_7_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.018, y: .491, z: -.718 }), // obj_3_1
  part(shape(S.blink2), 0xff8000, { x: 2.018, y: .491, z: .718 }), // obj_4_1
  part(shape(S.blink3), 0xff8000, { x: -1.949, y: .659, z: -.68 }), // obj_3_2
  part(shape(S.blink4), 0xff8000, { x: -1.949, y: .659, z: .68 }), // obj_4_2
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.496, -.869]
