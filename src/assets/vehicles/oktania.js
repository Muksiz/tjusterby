// oktania: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './oktania.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 0, y: .744, z: 0 }), // obj_16, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 2.079, y: .597, z: 0 }), // obj_9
  part(shape(S.body2), 0x2b2e31, { x: 2.038, y: .48, z: -.001 }), // obj_4
  part(shape(S.body3), 0x2b2e31, { x: 1.347, y: .3, z: 0 }), // obj_0
  part(shape(S.body4), 0xa7adb1, { x: 1.347, y: .3, z: 0 }), // obj_1
  part(shape(S.body5), 0x61676a, { x: 0, y: .467, z: 0 }), // obj_5
  part(shape(S.body6), 0x2b2e31, { x: -.313, y: 1.03, z: 0 }), // obj_6
  part(shape(S.body7), 0x2b2e31, { x: -1.316, y: .3, z: 0 }), // obj_2
  part(shape(S.body8), 0xa7adb1, { x: -1.316, y: .3, z: 0 }), // obj_3
  part(shape(S.body9), 0xa7adb1, { x: -2.006, y: .227, z: -.441 }), // obj_14
  part(shape(S.body10), 0xfefefe, { x: -2.021, y: .597, z: 0 }), // obj_15
  part(shape(S.body11), 0xdde2e4, { x: -2.03, y: .805, z: 0 }), // obj_10
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.029, y: .607, z: -.54 }), // obj_8_1
  part(shape(S.head2), 0xffffff, { x: 2.029, y: .607, z: .54 }), // obj_8_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.021, y: .658, z: -.718 }), // obj_7_2
  part(shape(S.tail2), 0xff0000, { x: -2.021, y: .658, z: .718 }), // obj_7_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.029, y: .607, z: -.803 }), // obj_11
  part(shape(S.blink2), 0xff8000, { x: 2.029, y: .607, z: .803 }), // obj_13_2
  part(shape(S.blink3), 0xff8000, { x: -2.021, y: .727, z: -.726 }), // obj_12
  part(shape(S.blink4), 0xff8000, { x: -2.021, y: .727, z: .726 }), // obj_13_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.347, -1.316]
