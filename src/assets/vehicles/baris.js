// baris: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './baris.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.008, y: .749, z: 0 }), // obj_13, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xbfc7cc, { x: 1.571, y: .62, z: 0 }), // obj_4
  part(shape(S.body2), 0x2b2e31, { x: 1.433, y: .394, z: -.002 }), // obj_7
  part(shape(S.body3), 0xa7adb1, { x: .904, y: .3, z: 0 }), // obj_0
  part(shape(S.body4), 0x2b2e31, { x: .904, y: .3, z: 0 }), // obj_1
  part(shape(S.body5), 0x2b2e31, { x: -.342, y: 1.069, z: 0 }), // obj_12
  part(shape(S.body6), 0xa7adb1, { x: -1.04, y: .3, z: 0 }), // obj_2
  part(shape(S.body7), 0x2b2e31, { x: -1.04, y: .3, z: 0 }), // obj_3
  part(shape(S.body8), 0x61676a, { x: -1.416, y: .26, z: 0 }), // obj_14
  part(shape(S.body9), 0x2b2e31, { x: -1.442, y: .801, z: 0 }), // obj_9
  part(shape(S.body10), 0xbfc7cc, { x: -1.489, y: .852, z: 0 }), // obj_8
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.491, y: .653, z: -.525 }), // obj_6_1
  part(shape(S.head2), 0xffffff, { x: 1.491, y: .653, z: .525 }), // obj_6_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.427, y: .829, z: -.559 }), // obj_10_1
  part(shape(S.tail2), 0xff0000, { x: -1.427, y: .829, z: .559 }), // obj_10_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 1.486, y: .728, z: -.543 }), // obj_5_1
  part(shape(S.blink2), 0xff8000, { x: 1.486, y: .728, z: .543 }), // obj_5_2
  part(shape(S.blink3), 0xff8000, { x: -1.431, y: .755, z: -.562 }), // obj_11_2
  part(shape(S.blink4), 0xff8000, { x: -1.431, y: .755, z: .562 }), // obj_11_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [.904, -1.04]
