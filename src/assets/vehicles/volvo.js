// volvo: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './volvo.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: .032, y: .785, z: 0 }), // obj_10, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 2.314, y: .582, z: 0 }), // obj_2
  part(shape(S.body2), 0xbfc7cc, { x: 2.309, y: .582, z: 0 }), // obj_3
  part(shape(S.body3), 0x2b2e31, { x: 2.268, y: .242, z: 0 }), // obj_1
  part(shape(S.body4), 0xffffff, { x: 1.452, y: .323, z: -.745 }), // obj_0_2
  part(shape(S.body5), 0xffffff, { x: 1.452, y: .323, z: .745 }), // obj_0_4
  part(shape(S.body6), 0x2b2e31, { x: -.718, y: 1.085, z: .002 }), // obj_11
  part(shape(S.body7), 0xffffff, { x: -1.22, y: .323, z: -.745 }), // obj_0_3
  part(shape(S.body8), 0xffffff, { x: -1.22, y: .323, z: .745 }), // obj_0_1
  part(shape(S.body9), 0xa7adb1, { x: -2.176, y: .205, z: .641 }), // obj_9
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.314, y: .605, z: -.722 }), // obj_4_1
  part(shape(S.head2), 0xffffff, { x: 2.314, y: .605, z: -.491 }), // obj_4_2
  part(shape(S.head3), 0xffffff, { x: 2.314, y: .605, z: .491 }), // obj_4_3
  part(shape(S.head4), 0xffffff, { x: 2.314, y: .605, z: .722 }), // obj_4_4
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 2.277, y: .48, z: -.662 }), // obj_5_1
  part(shape(S.drl2), 0xfafafa, { x: 2.277, y: .48, z: .662 }), // obj_5_2
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.248, y: .523, z: -.872 }), // obj_6_2
  part(shape(S.tail2), 0xff0000, { x: -2.248, y: .523, z: .873 }), // obj_6_3
  part(shape(S.tail3), 0xff0000, { x: -2.25, y: .756, z: -.873 }), // obj_6_1
  part(shape(S.tail4), 0xff0000, { x: -2.25, y: .756, z: .873 }), // obj_6_4
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.277, y: .605, z: -.88 }), // obj_7_1
  part(shape(S.blink2), 0xff8000, { x: 2.277, y: .605, z: .88 }), // obj_8_1
  part(shape(S.blink3), 0xff8000, { x: -2.25, y: .645, z: -.873 }), // obj_7_2
  part(shape(S.blink4), 0xff8000, { x: -2.25, y: .645, z: .873 }), // obj_8_2
])
