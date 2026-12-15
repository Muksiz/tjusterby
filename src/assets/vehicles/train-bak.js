// train-bak: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './train-bak.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: -14.866, y: 2.017, z: -19.834 }), // obj_0
  part(shape(S.body2), 0xfafafa, { x: -18.533, y: 1.759, z: -19.834 }), // obj_13
  part(shape(S.body3), 0x2b2e31, { x: -22.542, y: .754, z: -19.834 }), // obj_1
  part(shape(S.body4), 0x2b2e31, { x: -23.631, y: 2.673, z: -19.834 }), // obj_4
  part(shape(S.body5), 0xa7adb1, { x: -24.054, y: .647, z: -19.834 }), // obj_2
  part(shape(S.body6), 0x46b749, { x: -24.069, y: 2.25, z: -19.834 }), // obj_12
  part(shape(S.body7), 0xfafafa, { x: -24.085, y: 2.35, z: -19.834 }), // obj_3
  part(shape(S.body8), 0xa7adb1, { x: -30.569, y: 2.709, z: -19.834 }), // obj_9
  part(shape(S.body9), 0xbfc7cc, { x: -31.455, y: 2.205, z: -19.834 }), // obj_8
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display)
export const sign = merge([
  part(shape(S.sign1), 0xfbfbfb, { x: -30.108, y: 3.136, z: -19.831 }), // obj_6
])

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -31.454, y: 2.232, z: -19.005 }), // obj_7_1
  part(shape(S.tail2), 0xff0000, { x: -31.455, y: 2.232, z: -20.664 }), // obj_7_2
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: train-joints.js says where it turns)
