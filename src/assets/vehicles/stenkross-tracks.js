// stenkross-tracks: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './stenkross-tracks.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 2.555, y: .729, z: 2.847 }), // obj_2, 0xffa500 in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 2.634, y: .724, z: 2.847 }), // obj_1
  part(shape(S.body2), 0x2b2e31, { x: 2.63, y: .624, z: 2.847 }), // obj_0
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

// (drawn in the machine's frame, as it was drawn: stenkross-joints.js says where it turns)
