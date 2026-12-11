// ville206: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './ville206.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 1.875, y: .587, z: 0 }), // obj_8
  part(shape(S.body2), 0x2b2e31, { x: 1.849, y: .325, z: .005 }), // obj_1
  part(shape(S.body3), 0x2b2e31, { x: .162, y: .513, z: .089 }), // obj_7
  part(shape(S.body4), 0x2b2e31, { x: .048, y: .324, z: 0 }), // obj_0
  part(shape(S.body5), 0x61676a, { x: .045, y: .616, z: 0 }), // obj_3
  part(shape(S.body6), 0xdde2e4, { x: .042, y: .769, z: 0 }), // obj_6
  part(shape(S.body7), 0x2b2e31, { x: -.472, y: 1.072, z: 0 }), // obj_4
  part(shape(S.body8), 0xbfc7cc, { x: -1.572, y: .231, z: -.378 }), // obj_9
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.822, y: .631, z: -.641 }), // obj_2_1
  part(shape(S.head2), 0xffffff, { x: 1.822, y: .631, z: .641 }), // obj_2_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.694, y: .687, z: -.698 }), // obj_5_2
  part(shape(S.tail2), 0xff0000, { x: -1.694, y: .687, z: .698 }), // obj_5_1
])

// the indicators: none
export const blink = null
