// yank: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './yank.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.023, y: .706, z: 0 }), // obj_10, 0x61676a in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 2.532, y: .549, z: .002 }), // obj_2
  part(shape(S.body2), 0xdde2e4, { x: 2.513, y: .272, z: 0 }), // obj_1
  part(shape(S.body3), 0x2b2e31, { x: 1.034, y: 1.07, z: 0 }), // obj_3
  part(shape(S.body4), 0x1d1f21, { x: .352, y: .373, z: 0 }), // obj_9
  part(shape(S.body5), 0x2b2e31, { x: .114, y: 1.059, z: 0 }), // obj_5
  part(shape(S.body6), 0x2b2e31, { x: -.898, y: 1.049, z: 0 }), // obj_4
  part(shape(S.body7), 0xdde2e4, { x: -2.412, y: .192, z: 0 }), // obj_6
  part(shape(S.body8), 0xa7adb1, { x: -2.474, y: .122, z: 0 }), // obj_8
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.56, y: .549, z: -.793 }), // obj_0_4
  part(shape(S.head2), 0xffffff, { x: 2.56, y: .549, z: -.56 }), // obj_0_3
  part(shape(S.head3), 0xffffff, { x: 2.56, y: .549, z: .56 }), // obj_0_2
  part(shape(S.head4), 0xffffff, { x: 2.56, y: .549, z: .793 }), // obj_0_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.574, y: .461, z: -.591 }), // obj_7_2
  part(shape(S.tail2), 0xff0000, { x: -2.574, y: .461, z: -.365 }), // obj_7_3
  part(shape(S.tail3), 0xff0000, { x: -2.574, y: .461, z: .365 }), // obj_7_4
  part(shape(S.tail4), 0xff0000, { x: -2.574, y: .461, z: .591 }), // obj_7_1
])

// the indicators: none
export const blink = null
