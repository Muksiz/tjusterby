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
  part(shape(S.body1), 0x2b2e31, { x: .812, y: .528, z: 0 }), // obj_13
  part(shape(S.body2), 0xa7adb1, { x: 0, y: 1.011, z: 0 }), // obj_6
  part(shape(S.body3), 0x2b2e31, { x: 0, y: 1.824, z: 0 }), // obj_9
  part(shape(S.body4), 0xdde2e4, { x: 0, y: 2.224, z: 0 }), // obj_10
  part(shape(S.body5), 0xe35b22, { x: 0, y: 1.543, z: 0 }), // obj_12
  part(shape(S.body6), 0xfefefe, { x: -5.382, y: 1.166, z: 0 }), // obj_2
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 5.434, y: .878, z: -.81 }), // obj_11_2
  part(shape(S.head2), 0xffffff, { x: 5.434, y: .878, z: .81 }), // obj_11_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: 5.495, y: 2.793, z: .745 }), // obj_1
  part(shape(S.sign2), 0xfbfbfb, { x: -5.495, y: 2.753, z: -.572 }), // obj_0
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -5.382, y: 1.008, z: -.992 }), // obj_4_3
  part(shape(S.tail2), 0xff0000, { x: -5.382, y: 1.377, z: -.992 }), // obj_4_4
  part(shape(S.tail3), 0xff0000, { x: -5.382, y: 1.377, z: .993 }), // obj_4_1
  part(shape(S.tail4), 0xff0000, { x: -5.382, y: 1.008, z: .993 }), // obj_4_2
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 5.437, y: .596, z: -.916 }), // obj_3_1
  part(shape(S.blink2), 0xff8000, { x: 5.437, y: .596, z: .916 }), // obj_5_1
  part(shape(S.blink3), 0xff8000, { x: 4.609, y: .596, z: -1.267 }), // obj_8_1
  part(shape(S.blink4), 0xff8000, { x: 4.609, y: .596, z: 1.267 }), // obj_7_1
  part(shape(S.blink5), 0xff8000, { x: 1.969, y: .596, z: -1.267 }), // obj_8_3
  part(shape(S.blink6), 0xff8000, { x: 1.969, y: .596, z: 1.267 }), // obj_7_3
  part(shape(S.blink7), 0xff8000, { x: -.67, y: .596, z: -1.267 }), // obj_8_4
  part(shape(S.blink8), 0xff8000, { x: -.67, y: .596, z: 1.267 }), // obj_7_4
  part(shape(S.blink9), 0xff8000, { x: -3.309, y: .596, z: -1.267 }), // obj_8_2
  part(shape(S.blink10), 0xff8000, { x: -3.309, y: .596, z: 1.267 }), // obj_7_2
  part(shape(S.blink11), 0xff8000, { x: -5.382, y: 1.272, z: -.992 }), // obj_3_2
  part(shape(S.blink12), 0xff8000, { x: -5.382, y: 1.272, z: .993 }), // obj_5_2
])
