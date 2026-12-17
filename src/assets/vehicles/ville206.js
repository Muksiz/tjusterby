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
  part(shape(S.body1), 0xdde2e4, { x: 1.875, y: .587, z: 0 }), // obj_1
  part(shape(S.body2), 0x2b2e31, { x: 1.849, y: .325, z: .005 }), // obj_7
  part(shape(S.body3), 0x2b2e31, { x: 1.269, y: .324, z: -.729 }), // obj_9
  part(shape(S.body4), 0xa7adb1, { x: 1.269, y: .324, z: -.729 }), // obj_11
  part(shape(S.body5), 0x2b2e31, { x: 1.269, y: .324, z: .729 }), // obj_10
  part(shape(S.body6), 0xa7adb1, { x: 1.269, y: .324, z: .729 }), // obj_12
  part(shape(S.body7), 0x2b2e31, { x: .162, y: .513, z: .089 }), // obj_2
  part(shape(S.body8), 0x61676a, { x: .045, y: .616, z: 0 }), // obj_5
  part(shape(S.body9), 0xdde2e4, { x: .042, y: .769, z: 0 }), // obj_8
  part(shape(S.body10), 0x2b2e31, { x: -.472, y: 1.072, z: 0 }), // obj_4
  part(shape(S.body11), 0x2b2e31, { x: -1.173, y: .324, z: -.729 }), // obj_13
  part(shape(S.body12), 0xa7adb1, { x: -1.173, y: .324, z: -.729 }), // obj_15
  part(shape(S.body13), 0x2b2e31, { x: -1.173, y: .324, z: .729 }), // obj_14
  part(shape(S.body14), 0xa7adb1, { x: -1.173, y: .324, z: .729 }), // obj_16
  part(shape(S.body15), 0xbfc7cc, { x: -1.572, y: .231, z: -.378 }), // obj_0
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.822, y: .631, z: -.641 }), // obj_6_2
  part(shape(S.head2), 0xffffff, { x: 1.822, y: .631, z: .641 }), // obj_6_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.694, y: .687, z: -.698 }), // obj_3_1
  part(shape(S.tail2), 0xff0000, { x: -1.694, y: .687, z: .698 }), // obj_3_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.269, -1.173]
