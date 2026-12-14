// excavator-stick: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './excavator-stick.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xffa500, { x: 3.159, y: 1.601, z: .599 }), // obj_5
  part(shape(S.body2), 0x8c9196, { x: 4.949, y: 2.434, z: .598 }), // pin
  part(shape(S.body3), 0x8c9196, { x: 3.989, y: 1.302, z: .598 }), // pin
  part(shape(S.body4), 0x8c9196, { x: 1.848, y: .982, z: .599 }), // pin
  part(shape(S.body5), 0x8c9196, { x: 1.418, y: .817, z: .599 }), // pin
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

// (drawn in the machine's frame, as it was drawn: excavator-joints.js says where it turns)
