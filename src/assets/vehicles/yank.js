// yank: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './yank.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.034, y: .703, z: 0 }), // obj_12, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 2.511, y: .547, z: .002 }), // obj_2
  part(shape(S.body2), 0xdde2e4, { x: 2.492, y: .271, z: 0 }), // obj_1
  part(shape(S.body3), 0x2b2e31, { x: 1.011, y: 1.062, z: 0 }), // obj_3
  part(shape(S.body4), 0x2b2e31, { x: .34, y: .372, z: 0 }), // obj_8
  part(shape(S.body5), 0x2b2e31, { x: .102, y: 1.052, z: -.798 }), // obj_10
  part(shape(S.body6), 0x2b2e31, { x: .102, y: 1.052, z: .798 }), // obj_11
  part(shape(S.body7), 0x2b2e31, { x: -.896, y: 1.042, z: 0 }), // obj_4
  part(shape(S.body8), 0xdde2e4, { x: -2.413, y: .191, z: 0 }), // obj_5
  part(shape(S.body9), 0xa7adb1, { x: -2.474, y: .122, z: 0 }), // obj_7
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.539, y: .547, z: -.79 }), // obj_0_1
  part(shape(S.head2), 0xffffff, { x: 2.539, y: .547, z: -.558 }), // obj_0_4
  part(shape(S.head3), 0xffffff, { x: 2.539, y: .547, z: .558 }), // obj_0_3
  part(shape(S.head4), 0xffffff, { x: 2.539, y: .547, z: .79 }), // obj_0_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.575, y: .459, z: -.588 }), // obj_6_2
  part(shape(S.tail2), 0xff0000, { x: -2.575, y: .459, z: -.364 }), // obj_6_3
  part(shape(S.tail3), 0xff0000, { x: -2.575, y: .459, z: .364 }), // obj_6_4
  part(shape(S.tail4), 0xff0000, { x: -2.575, y: .459, z: .588 }), // obj_6_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.652, y: .356, z: -.832 }), // obj_9_1
  part(shape(S.blink2), 0xff8000, { x: 2.652, y: .356, z: .832 }), // obj_9_2
])
