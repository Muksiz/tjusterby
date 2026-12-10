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
  part(shape(S.body1), 0x2b2e31, { x: .768, y: .499, z: 0 }), // obj_0
  part(shape(S.body2), 0xe35b22, { x: 0, y: 1.459, z: 0 }), // obj_1
  part(shape(S.body3), 0xdde2e4, { x: 0, y: 2.103, z: 0 }), // obj_3
  part(shape(S.body4), 0x2b2e31, { x: 0, y: 1.725, z: 0 }), // obj_4
  part(shape(S.body5), 0xa7adb1, { x: 0, y: .956, z: 0 }), // obj_7
  part(shape(S.body6), 0xfefefe, { x: -5.088, y: 1.103, z: 0 }), // obj_11
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 5.138, y: .83, z: -.766 }), // obj_2_2
  part(shape(S.head2), 0xffffff, { x: 5.138, y: .83, z: .766 }), // obj_2_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: 5.195, y: 2.64, z: .704 }), // obj_12
  part(shape(S.sign2), 0xfbfbfb, { x: -5.195, y: 2.603, z: -.541 }), // obj_13
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -5.088, y: 1.302, z: -.938 }), // obj_9_1
  part(shape(S.tail2), 0xff0000, { x: -5.088, y: .953, z: -.938 }), // obj_9_3
  part(shape(S.tail3), 0xff0000, { x: -5.088, y: 1.302, z: .938 }), // obj_9_2
  part(shape(S.tail4), 0xff0000, { x: -5.088, y: .953, z: .938 }), // obj_9_4
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 5.14, y: .564, z: -.866 }), // obj_10_1
  part(shape(S.blink2), 0xff8000, { x: 5.14, y: .564, z: .866 }), // obj_8_1
  part(shape(S.blink3), 0xff8000, { x: 4.357, y: .564, z: -1.198 }), // obj_5_3
  part(shape(S.blink4), 0xff8000, { x: 4.357, y: .564, z: 1.198 }), // obj_6_3
  part(shape(S.blink5), 0xff8000, { x: 1.862, y: .564, z: -1.198 }), // obj_5_4
  part(shape(S.blink6), 0xff8000, { x: 1.862, y: .564, z: 1.198 }), // obj_6_4
  part(shape(S.blink7), 0xff8000, { x: -.633, y: .564, z: -1.198 }), // obj_5_2
  part(shape(S.blink8), 0xff8000, { x: -.633, y: .564, z: 1.198 }), // obj_6_2
  part(shape(S.blink9), 0xff8000, { x: -3.128, y: .564, z: -1.198 }), // obj_5_1
  part(shape(S.blink10), 0xff8000, { x: -3.128, y: .564, z: 1.198 }), // obj_6_1
  part(shape(S.blink11), 0xff8000, { x: -5.088, y: 1.203, z: -.938 }), // obj_10_2
  part(shape(S.blink12), 0xff8000, { x: -5.088, y: 1.203, z: .938 }), // obj_8_2
])
