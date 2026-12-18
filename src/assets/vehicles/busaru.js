// busaru: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './busaru.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 0, y: .736, z: 0 }), // obj_20, 0xff00ff in Tinkercad
  part(shape(S.paint2), 0xffffff, { x: -.575, y: 1.308, z: 0 }), // obj_19, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x3b55a3, { x: 2.11, y: .82, z: 0 }), // obj_4
  part(shape(S.body2), 0x61676a, { x: 2.097, y: .766, z: 0 }), // obj_5
  part(shape(S.body3), 0x2b2e31, { x: 2.089, y: .373, z: 0 }), // obj_1
  part(shape(S.body4), 0xfefefe, { x: 2.07, y: .429, z: .006 }), // obj_10
  part(shape(S.body5), 0x2b2e31, { x: 2.065, y: .764, z: 0 }), // obj_0
  part(shape(S.body6), 0x2b2e31, { x: 1.326, y: .343, z: 0 }), // obj_6
  part(shape(S.body7), 0xa7adb1, { x: 1.326, y: .343, z: 0 }), // obj_9
  part(shape(S.body8), 0x61676a, { x: .013, y: .383, z: 0 }), // obj_11
  part(shape(S.body9), 0x2b2e31, { x: -.595, y: 1.322, z: 0 }), // obj_16
  part(shape(S.body10), 0x61676a, { x: -.626, y: 1.294, z: 0 }), // obj_14
  part(shape(S.body11), 0x2b2e31, { x: -1.325, y: .343, z: 0 }), // obj_7
  part(shape(S.body12), 0xa7adb1, { x: -1.325, y: .343, z: 0 }), // obj_8
  part(shape(S.body13), 0x2b2e31, { x: -1.748, y: .348, z: .473 }), // obj_12
  part(shape(S.body14), 0xa7adb1, { x: -1.896, y: .342, z: .483 }), // obj_13
  part(shape(S.body15), 0x3b55a3, { x: -2.05, y: 1.011, z: 0 }), // obj_15
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.997, y: .871, z: -.704 }), // obj_2_2
  part(shape(S.head2), 0xffffff, { x: 1.997, y: .871, z: .703 }), // obj_2_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.015, y: 1.047, z: -.667 }), // obj_18_3
  part(shape(S.tail2), 0xff0000, { x: -2.015, y: 1.047, z: .667 }), // obj_18_1
  part(shape(S.tail3), 0xff0000, { x: -2.032, y: .944, z: -.703 }), // obj_18_4
  part(shape(S.tail4), 0xff0000, { x: -2.032, y: .944, z: .703 }), // obj_18_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 1.998, y: .787, z: -.73 }), // obj_3_2
  part(shape(S.blink2), 0xff8000, { x: 1.998, y: .787, z: .73 }), // obj_3_1
  part(shape(S.blink3), 0xff8000, { x: -2.021, y: 1.004, z: -.686 }), // obj_17_2
  part(shape(S.blink4), 0xff8000, { x: -2.021, y: 1.004, z: .686 }), // obj_17_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.326, -1.325]
