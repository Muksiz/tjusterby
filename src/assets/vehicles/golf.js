// golf: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './golf.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: .006, y: .77, z: 0 }), // obj_10, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 1.912, y: .554, z: 0 }), // obj_1
  part(shape(S.body2), 0x2b2e31, { x: .407, y: 1.081, z: 0 }), // obj_6
  part(shape(S.body3), 0x2b2e31, { x: .074, y: .417, z: 0 }), // obj_11
  part(shape(S.body4), 0x2b2e31, { x: 0, y: .318, z: 0 }), // obj_5
  part(shape(S.body5), 0x61676a, { x: -.009, y: .714, z: 0 }), // obj_3
  part(shape(S.body6), 0x2b2e31, { x: -.53, y: 1.072, z: -.761 }), // obj_8
  part(shape(S.body7), 0x2b2e31, { x: -.53, y: 1.072, z: .761 }), // obj_9
  part(shape(S.body8), 0x2b2e31, { x: -1.725, y: 1.058, z: 0 }), // obj_7
  part(shape(S.body9), 0xa7adb1, { x: -1.732, y: .217, z: -.47 }), // obj_2
  part(shape(S.body10), 0xfefefe, { x: -1.857, y: .789, z: -.714 }), // obj_13
  part(shape(S.body11), 0xfefefe, { x: -1.857, y: .789, z: .714 }), // obj_12
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.912, y: .553, z: -.661 }), // obj_0_4
  part(shape(S.head2), 0xffffff, { x: 1.912, y: .575, z: -.444 }), // obj_0_3
  part(shape(S.head3), 0xffffff, { x: 1.912, y: .575, z: .444 }), // obj_0_2
  part(shape(S.head4), 0xffffff, { x: 1.912, y: .553, z: .661 }), // obj_0_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.857, y: .674, z: -.748 }), // obj_4_2
  part(shape(S.tail2), 0xff0000, { x: -1.857, y: .674, z: .748 }), // obj_4_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 1.977, y: .394, z: -.758 }), // obj_14_1
  part(shape(S.blink2), 0xff8000, { x: 1.977, y: .394, z: .758 }), // obj_15_1
  part(shape(S.blink3), 0xff8000, { x: -1.857, y: .789, z: -.819 }), // obj_14_2
  part(shape(S.blink4), 0xff8000, { x: -1.857, y: .789, z: .819 }), // obj_15_2
])
