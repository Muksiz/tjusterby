// dumper-ifk-bed: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './dumper-ifk-bed.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xfff5da, { x: .389, y: 2, z: 0 }), // obj_1
  part(shape(S.body2), 0x0076a9, { x: .389, y: 2, z: 0 }), // obj_2
  part(shape(S.body3), 0xe91d2d, { x: .389, y: 1.932, z: 0 }), // obj_3
  part(shape(S.body4), 0xfafafa, { x: .389, y: 2.039, z: 0 }), // obj_4
  part(shape(S.body5), 0xffdd1a, { x: .389, y: 1.989, z: 0 }), // obj_5
  part(shape(S.body6), 0xa7adb1, { x: -1.213, y: 1.955, z: 0 }), // obj_0
  part(shape(S.pivot1), 0x8c9196, { x: -.617, y: 1.09, z: -.003 }), // obj_6
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights: none
export const rear = null

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the truck's frame, down: dumper-ifk.js's HINGE is where it tips)
