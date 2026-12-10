// volvo: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './volvo.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: .032, y: .785, z: 0 }), // obj_9, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xbfc7cc, { x: 2.309, y: .582, z: 0 }), // obj_1
  part(shape(S.body2), 0x2b2e31, { x: .566, y: 1.111, z: 0 }), // obj_8
  part(shape(S.body3), 0x2b2e31, { x: .116, y: .323, z: 0 }), // obj_0
  part(shape(S.body4), 0x2b2e31, { x: .066, y: .446, z: 0 }), // obj_10
  part(shape(S.body5), 0x2b2e31, { x: -.712, y: 1.079, z: -.814 }), // obj_7
  part(shape(S.body6), 0x2b2e31, { x: -.712, y: 1.079, z: .814 }), // obj_6
  part(shape(S.body7), 0x2b2e31, { x: -2.171, y: 1.085, z: 0 }), // obj_5
  part(shape(S.body8), 0xa7adb1, { x: -2.176, y: .205, z: .649 }), // obj_4
  part(shape(S.body9), 0xfefefe, { x: -2.249, y: .684, z: -.873 }), // obj_14
  part(shape(S.body10), 0xfefefe, { x: -2.249, y: .684, z: .873 }), // obj_13
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.314, y: .605, z: -.722 }), // obj_2_3
  part(shape(S.head2), 0xffffff, { x: 2.314, y: .605, z: -.491 }), // obj_2_1
  part(shape(S.head3), 0xffffff, { x: 2.314, y: .605, z: .491 }), // obj_2_2
  part(shape(S.head4), 0xffffff, { x: 2.314, y: .605, z: .722 }), // obj_2_4
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 2.277, y: .48, z: -.662 }), // obj_3_1
  part(shape(S.drl2), 0xfafafa, { x: 2.277, y: .48, z: .662 }), // obj_3_2
])

// the fog lights (lit dimly at night): none
export const fog = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.248, y: .513, z: -.872 }), // obj_15_4
  part(shape(S.tail2), 0xff0000, { x: -2.248, y: .513, z: .873 }), // obj_15_3
  part(shape(S.tail3), 0xff0000, { x: -2.25, y: .767, z: -.873 }), // obj_15_2
  part(shape(S.tail4), 0xff0000, { x: -2.25, y: .767, z: .873 }), // obj_15_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.277, y: .605, z: -.88 }), // obj_12_1
  part(shape(S.blink2), 0xff8000, { x: 2.277, y: .605, z: .88 }), // obj_11_1
  part(shape(S.blink3), 0xff8000, { x: -2.25, y: .61, z: -.873 }), // obj_12_2
  part(shape(S.blink4), 0xff8000, { x: -2.25, y: .61, z: .873 }), // obj_11_2
])
