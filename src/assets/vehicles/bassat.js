// bassat: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './bassat.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.005, y: .739, z: 0 }), // obj_14, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xbfc7cc, { x: 2.361, y: .662, z: 0 }), // obj_1
  part(shape(S.body2), 0xdde2e4, { x: 2.346, y: .393, z: 0 }), // obj_0
  part(shape(S.body3), 0x2b2e31, { x: 2.145, y: .459, z: 0 }), // obj_4
  part(shape(S.body4), 0xa7adb1, { x: 1.525, y: .321, z: 0 }), // obj_7
  part(shape(S.body5), 0x2b2e31, { x: 1.525, y: .321, z: 0 }), // obj_8
  part(shape(S.body6), 0x2b2e31, { x: -.648, y: 1.042, z: 0 }), // obj_13
  part(shape(S.body7), 0x2b2e31, { x: -1.384, y: .321, z: 0 }), // obj_9
  part(shape(S.body8), 0xa7adb1, { x: -1.384, y: .321, z: 0 }), // obj_10
  part(shape(S.body9), 0x2b2e31, { x: -2.25, y: .757, z: 0 }), // obj_6
  part(shape(S.body10), 0xbfc7cc, { x: -2.339, y: .757, z: 0 }), // obj_5
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.229, y: .663, z: -.725 }), // obj_3_2
  part(shape(S.head2), 0xffffff, { x: 2.229, y: .663, z: .725 }), // obj_3_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.275, y: .757, z: 0 }), // obj_11
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.229, y: .633, z: -.725 }), // obj_2_1
  part(shape(S.blink2), 0xff8000, { x: 2.229, y: .633, z: .725 }), // obj_2_2
  part(shape(S.blink3), 0xff8000, { x: -2.293, y: .719, z: -.619 }), // obj_12_2
  part(shape(S.blink4), 0xff8000, { x: -2.293, y: .719, z: .646 }), // obj_12_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.525, -1.384]
