// lada: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './lada.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: .03, y: .844, z: 0 }), // obj_7, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 1.989, y: .687, z: 0 }), // obj_1
  part(shape(S.body2), 0x2b2e31, { x: .313, y: .316, z: 0 }), // obj_0
  part(shape(S.body3), 0x2b2e31, { x: .055, y: .548, z: 0 }), // obj_3
  part(shape(S.body4), 0x2b2e31, { x: -.121, y: 1.15, z: 0 }), // obj_8
  part(shape(S.body5), 0xa7adb1, { x: -1.793, y: .317, z: .387 }), // obj_9
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.027, y: .692, z: -.682 }), // obj_4_2
  part(shape(S.head2), 0xffffff, { x: 2.027, y: .692, z: .682 }), // obj_4_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.949, y: .659, z: -.448 }), // obj_2_2
  part(shape(S.tail2), 0xff0000, { x: -1.949, y: .659, z: .448 }), // obj_2_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.018, y: .491, z: -.718 }), // obj_6_2
  part(shape(S.blink2), 0xff8000, { x: 2.018, y: .491, z: .718 }), // obj_5_1
  part(shape(S.blink3), 0xff8000, { x: -1.949, y: .659, z: -.68 }), // obj_6_1
  part(shape(S.blink4), 0xff8000, { x: -1.949, y: .659, z: .68 }), // obj_5_2
])
