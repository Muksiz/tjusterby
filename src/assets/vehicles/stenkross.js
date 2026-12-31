// stenkross: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './stenkross.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 2.185, y: .877, z: -.028 }), // obj_2, 0xffa500 in Tinkercad
  part(shape(S.paint2), 0xffffff, { x: .038, y: 2.15, z: .225 }), // obj_12, 0xffa500 in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 5.219, y: 2.176, z: -.043 }), // obj_3
  part(shape(S.body2), 0x2b2e31, { x: 2.114, y: .588, z: -.029 }), // obj_0
  part(shape(S.body3), 0x61676a, { x: 2.111, y: .585, z: -.029 }), // obj_1
  part(shape(S.body4), 0x2b2e31, { x: .512, y: 2.65, z: 1.761 }), // obj_4
  part(shape(S.body5), 0x2b2e31, { x: .443, y: 2.527, z: -1.261 }), // obj_11
  part(shape(S.body6), 0x61676a, { x: -3.546, y: 2.863, z: -.822 }), // obj_8
  part(shape(S.body7), 0x61676a, { x: -3.546, y: 2.863, z: .765 }), // obj_6
  part(shape(S.body8), 0xa7adb1, { x: -3.752, y: 2.655, z: -.028 }), // obj_10
  part(shape(S.body9), 0xdde2e4, { x: -3.974, y: 2.425, z: -.818 }), // obj_9
  part(shape(S.body10), 0xdde2e4, { x: -3.974, y: 2.425, z: .769 }), // obj_7
  part(shape(S.body11), 0x2b2e31, { x: -4.41, y: 1.982, z: -.028 }), // obj_5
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

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [2.114, 2.114]
