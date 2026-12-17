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
  part(shape(S.body1), 0xdde2e4, { x: 2.079, y: .597, z: 0 }), // obj_7
  part(shape(S.body2), 0x2b2e31, { x: 2.038, y: .48, z: -.001 }), // obj_4
  part(shape(S.body3), 0x2b2e31, { x: 1.347, y: .3, z: 0 }), // obj_0
  part(shape(S.body4), 0xa7adb1, { x: 1.347, y: .3, z: 0 }), // obj_1
  part(shape(S.body5), 0x61676a, { x: 0, y: .467, z: 0 }), // obj_5
  part(shape(S.body6), 0x2b2e31, { x: -.043, y: 1.043, z: 0 }), // obj_14
  part(shape(S.body7), 0x2b2e31, { x: -1.291, y: 1.057, z: 0 }), // obj_15
  part(shape(S.body8), 0x2b2e31, { x: -1.316, y: .3, z: 0 }), // obj_2
  part(shape(S.body9), 0xa7adb1, { x: -1.316, y: .3, z: 0 }), // obj_3
  part(shape(S.body10), 0xa7adb1, { x: -2.006, y: .227, z: -.441 }), // obj_9
  part(shape(S.body11), 0xfefefe, { x: -2.021, y: .609, z: 0 }), // obj_10
  part(shape(S.body12), 0xdde2e4, { x: -2.03, y: .805, z: 0 }), // obj_8
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.029, y: .607, z: -.54 }), // obj_6_1
  part(shape(S.head2), 0xffffff, { x: 2.029, y: .607, z: .54 }), // obj_6_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.021, y: .658, z: -.718 }), // obj_11_3
  part(shape(S.tail2), 0xff0000, { x: -2.021, y: .582, z: -.711 }), // obj_11_4
  part(shape(S.tail3), 0xff0000, { x: -2.021, y: .582, z: .711 }), // obj_11_2
  part(shape(S.tail4), 0xff0000, { x: -2.021, y: .658, z: .718 }), // obj_11_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.029, y: .607, z: -.803 }), // obj_12_1
  part(shape(S.blink2), 0xff8000, { x: 2.029, y: .607, z: .803 }), // obj_13_1
  part(shape(S.blink3), 0xff8000, { x: -2.064, y: .721, z: -.726 }), // obj_12_2
  part(shape(S.blink4), 0xff8000, { x: -2.064, y: .721, z: .726 }), // obj_13_2
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.347, -1.316]
