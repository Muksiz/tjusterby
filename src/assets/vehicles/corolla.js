// corolla: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './corolla.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.002, y: .804, z: 0 }), // obj_11, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 2.068, y: .31, z: -.449 }), // obj_0
  part(shape(S.body2), 0x61676a, { x: 2.068, y: .31, z: .449 }), // obj_2
  part(shape(S.body3), 0x2b2e31, { x: .105, y: .531, z: 0 }), // obj_12
  part(shape(S.body4), 0x2b2e31, { x: .095, y: .321, z: 0 }), // obj_4
  part(shape(S.body5), 0x61676a, { x: -.006, y: .458, z: 0 }), // obj_15
  part(shape(S.body6), 0xfefefe, { x: -.012, y: .725, z: 0 }), // obj_14
  part(shape(S.body7), 0x2b2e31, { x: -.198, y: 1.146, z: 0 }), // obj_13
  part(shape(S.body8), 0xa7adb1, { x: -1.864, y: .292, z: -.483 }), // obj_10
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.012, y: .657, z: -.605 }), // obj_5_1
  part(shape(S.head2), 0xffffff, { x: 2.012, y: .657, z: .605 }), // obj_5_2
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 1.99, y: .656, z: -.816 }), // obj_6_2
  part(shape(S.drl2), 0xfafafa, { x: 1.99, y: .656, z: .816 }), // obj_6_1
])

// the fog lights (lit dimly at night)
export const fog = merge([
  part(shape(S.fog1), 0xffdd00, { x: 2.077, y: .31, z: -.449 }), // obj_3
  part(shape(S.fog2), 0xffdd00, { x: 2.077, y: .31, z: .448 }), // obj_1
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.037, y: .723, z: -.596 }), // obj_7_2
  part(shape(S.tail2), 0xff0000, { x: -2.037, y: .723, z: .596 }), // obj_7_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.077, y: .444, z: -.696 }), // obj_8_2
  part(shape(S.blink2), 0xff8000, { x: 2.077, y: .444, z: .696 }), // obj_9_2
  part(shape(S.blink3), 0xff8000, { x: -2.036, y: .722, z: -.806 }), // obj_8_1
  part(shape(S.blink4), 0xff8000, { x: -2.036, y: .722, z: .806 }), // obj_9_1
])
