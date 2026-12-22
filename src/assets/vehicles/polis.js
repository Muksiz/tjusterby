// polis: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './polis.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xa7adb1, { x: 2.319, y: .932, z: 0 }), // obj_11
  part(shape(S.body2), 0x2b2e31, { x: 2.286, y: .8, z: 0 }), // obj_10
  part(shape(S.body3), 0xe91d2d, { x: 1.774, y: 1.339, z: -.726 }), // obj_31
  part(shape(S.body4), 0x61676a, { x: 1.71, y: 1.282, z: -.726 }), // obj_32
  part(shape(S.body5), 0xa7adb1, { x: 1.558, y: .346, z: -.808 }), // obj_2
  part(shape(S.body6), 0x2b2e31, { x: 1.558, y: .346, z: -.808 }), // obj_3
  part(shape(S.body7), 0xa7adb1, { x: 1.558, y: .346, z: .808 }), // obj_6
  part(shape(S.body8), 0x2b2e31, { x: 1.558, y: .346, z: .808 }), // obj_7
  part(shape(S.body9), 0x61676a, { x: 1.386, y: 1.436, z: 0 }), // obj_16
  part(shape(S.body10), 0x2b2e31, { x: 1.343, y: 1.612, z: 0 }), // obj_13
  part(shape(S.body11), 0x2a6bff, { x: .663, y: 2.1, z: -.647 }), // obj_28
  part(shape(S.body12), 0xa7adb1, { x: .663, y: 2.038, z: 0 }), // obj_30
  part(shape(S.body13), 0x2a6bff, { x: .663, y: 2.1, z: .647 }), // obj_27
  part(shape(S.body14), 0x3b55a3, { x: .096, y: 1.14, z: 0 }), // obj_14
  part(shape(S.body15), 0x3b55a3, { x: .07, y: .695, z: -.924 }), // obj_18
  part(shape(S.body16), 0x3b55a3, { x: .07, y: .695, z: .924 }), // obj_17
  part(shape(S.body17), 0xf0f0ee, { x: .013, y: 1.14, z: 0 }), // obj_24
  part(shape(S.body18), 0x61676a, { x: -.005, y: .632, z: 0 }), // obj_12
  part(shape(S.body19), 0x2b2e31, { x: -.348, y: 1.624, z: 0 }), // obj_15
  part(shape(S.body20), 0xa7adb1, { x: -1.398, y: .346, z: -.808 }), // obj_0
  part(shape(S.body21), 0x2b2e31, { x: -1.398, y: .346, z: -.808 }), // obj_1
  part(shape(S.body22), 0xa7adb1, { x: -1.398, y: .346, z: .808 }), // obj_4
  part(shape(S.body23), 0x2b2e31, { x: -1.398, y: .346, z: .808 }), // obj_5
  part(shape(S.body24), 0x61676a, { x: -2.172, y: 1.196, z: 0 }), // obj_25
  part(shape(S.body25), 0x2b2e31, { x: -2.243, y: 1.628, z: 0 }), // obj_23
  part(shape(S.body26), 0xfefefe, { x: -2.256, y: 1.184, z: 0 }), // obj_20
  part(shape(S.body27), 0xa7adb1, { x: -2.288, y: 1.09, z: .173 }), // obj_26
  part(shape(S.body28), 0x61676a, { x: -2.304, y: 1.154, z: -.367 }), // obj_22
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.284, y: .931, z: -.684 }), // obj_8_2
  part(shape(S.head2), 0xffffff, { x: 2.284, y: .931, z: .684 }), // obj_8_1
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: .663, y: 2.1, z: -.393 }), // obj_29_2
  part(shape(S.drl2), 0xfafafa, { x: .663, y: 2.1, z: .393 }), // obj_29_1
])

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.256, y: 1.054, z: -.834 }), // obj_19_2
  part(shape(S.tail2), 0xff0000, { x: -2.256, y: 1.262, z: -.834 }), // obj_19_3
  part(shape(S.tail3), 0xff0000, { x: -2.256, y: 1.262, z: .834 }), // obj_19_1
  part(shape(S.tail4), 0xff0000, { x: -2.256, y: 1.054, z: .834 }), // obj_19_4
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.284, y: .931, z: -.887 }), // obj_9_1
  part(shape(S.blink2), 0xff8000, { x: 2.284, y: .931, z: .887 }), // obj_9_2
  part(shape(S.blink3), 0xff8000, { x: -2.256, y: 1.119, z: -.834 }), // obj_21_2
  part(shape(S.blink4), 0xff8000, { x: -2.256, y: 1.119, z: .834 }), // obj_21_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.558, -1.398]
