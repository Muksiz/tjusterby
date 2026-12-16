// train-dv12: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './train-dv12.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 17.438, y: 1.079, z: -8.145 }), // obj_0
  part(shape(S.body2), 0x2b2e31, { x: 17.15, y: 1.079, z: -8.201 }), // obj_1
  part(shape(S.body3), 0xffdd1a, { x: 16.568, y: .72, z: -8.201 }), // obj_5
  part(shape(S.body4), 0x2b2e31, { x: 16.568, y: .72, z: -8.201 }), // obj_6
  part(shape(S.body5), 0xa7adb1, { x: 16.343, y: 2.175, z: -8.201 }), // obj_10
  part(shape(S.body6), 0x2b2e31, { x: 13.974, y: 4.094, z: -8.201 }), // obj_13
  part(shape(S.body7), 0xb8ced1, { x: 13.749, y: 4.054, z: -8.201 }), // obj_12
  part(shape(S.body8), 0xa7adb1, { x: 13.42, y: 1.978, z: -8.201 }), // obj_14
  part(shape(S.body9), 0x2b2e31, { x: 13.42, y: 2.823, z: -8.201 }), // obj_15
  part(shape(S.body10), 0x2b2e31, { x: 11.925, y: 3.837, z: -8.201 }), // obj_23
  part(shape(S.body11), 0x61676a, { x: 11.925, y: 3.455, z: -8.201 }), // obj_24
  part(shape(S.body12), 0x61676a, { x: 11.389, y: 1.098, z: -8.201 }), // obj_11
  part(shape(S.body13), 0xfafafa, { x: 11.389, y: 2.413, z: -8.201 }), // obj_16
  part(shape(S.body14), 0x46b749, { x: 11.389, y: 2.036, z: -8.201 }), // obj_17
  part(shape(S.body15), 0x2b2e31, { x: 11.389, y: 2.187, z: -8.201 }), // obj_18
  part(shape(S.body16), 0xa7adb1, { x: 11.389, y: 3.395, z: -8.201 }), // obj_22
  part(shape(S.body17), 0xa7adb1, { x: 6.451, y: 2.175, z: -8.201 }), // obj_19
  part(shape(S.body18), 0xfafafa, { x: 6.435, y: 2.175, z: -8.201 }), // obj_20
  part(shape(S.body19), 0xffdd1a, { x: 6.21, y: .72, z: -8.201 }), // obj_7
  part(shape(S.body20), 0x2b2e31, { x: 6.21, y: .72, z: -8.201 }), // obj_8
  part(shape(S.body21), 0x2b2e31, { x: 5.627, y: 1.079, z: -8.201 }), // obj_4
  part(shape(S.body22), 0x61676a, { x: 5.34, y: 1.079, z: -8.257 }), // obj_3
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 16.359, y: 1.488, z: -8.822 }), // obj_9_3
  part(shape(S.head2), 0xffffff, { x: 16.359, y: 2.862, z: -8.399 }), // obj_9_2
  part(shape(S.head3), 0xffffff, { x: 16.359, y: 2.862, z: -8.002 }), // obj_9_1
  part(shape(S.head4), 0xffffff, { x: 16.359, y: 1.488, z: -7.579 }), // obj_9_4
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights: none
export const rear = null

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: train-joints.js says where it turns)
