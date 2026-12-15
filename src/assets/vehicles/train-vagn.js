// train-vagn: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './train-vagn.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: -.493, y: 2.017, z: -22.518 }), // obj_0
  part(shape(S.body2), 0xfafafa, { x: -4.65, y: 1.759, z: -22.518 }), // obj_10
  part(shape(S.body3), 0x2b2e31, { x: -8.159, y: .754, z: -22.518 }), // obj_1
  part(shape(S.body4), 0xa7adb1, { x: -8.177, y: .76, z: -22.518 }), // obj_2
  part(shape(S.body5), 0xfafafa, { x: -8.177, y: 2.35, z: -22.518 }), // obj_3
  part(shape(S.body6), 0x2b2e31, { x: -8.177, y: 2.472, z: -22.518 }), // obj_6
  part(shape(S.body7), 0x46b749, { x: -8.177, y: 2.251, z: -22.518 }), // obj_9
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

// (drawn in the machine's frame, as it was drawn: train-joints.js says where it turns)
