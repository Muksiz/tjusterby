// gs: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './gs.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xffffff, { x: .993, y: 1.318, z: -.111 }), // obj_13_2
  part(shape(S.body2), 0xffffff, { x: .993, y: 1.274, z: .096 }), // obj_13_1
  part(shape(S.body3), 0x2b2e31, { x: .958, y: .422, z: -.156 }), // obj_0
  part(shape(S.body4), 0xdde2e4, { x: .958, y: .422, z: -.156 }), // obj_1
  part(shape(S.body5), 0xa7adb1, { x: .958, y: .408, z: -.078 }), // obj_18
  part(shape(S.body6), 0x61676a, { x: .829, y: .965, z: .041 }), // obj_10
  part(shape(S.body7), 0x2b2e31, { x: .826, y: 1.606, z: .053 }), // obj_9
  part(shape(S.body8), 0xa7adb1, { x: .732, y: 1.281, z: -.007 }), // obj_8
  part(shape(S.body9), 0x2b2e31, { x: .718, y: 1.614, z: .043 }), // obj_11
  part(shape(S.body10), 0xbfc7cc, { x: .668, y: 1.72, z: .071 }), // obj_12
  part(shape(S.body11), 0xbfc7cc, { x: .375, y: 1.377, z: .011 }), // obj_17
  part(shape(S.body12), 0x61676a, { x: .036, y: .63, z: -.115 }), // obj_7
  part(shape(S.body13), 0xe91d2d, { x: -.001, y: 1.134, z: 0 }), // obj_16
  part(shape(S.body14), 0xa7adb1, { x: -.23, y: .733, z: -.098 }), // obj_24
  part(shape(S.body15), 0xa7adb1, { x: -.347, y: .465, z: -.051 }), // obj_6
  part(shape(S.body16), 0x2b2e31, { x: -.358, y: .995, z: -.055 }), // obj_4
  part(shape(S.body17), 0xbfc7cc, { x: -.363, y: .579, z: -.451 }), // obj_21
  part(shape(S.body18), 0xbfc7cc, { x: -.363, y: .471, z: .16 }), // obj_20
  part(shape(S.body19), 0x61676a, { x: -.428, y: .557, z: -.132 }), // obj_23
  part(shape(S.body20), 0x61676a, { x: -.635, y: .553, z: -.14 }), // obj_22
  part(shape(S.body21), 0x2b2e31, { x: -.893, y: 1.052, z: -.045 }), // obj_5
  part(shape(S.body22), 0x2b2e31, { x: -.958, y: .422, z: -.156 }), // obj_2
  part(shape(S.body23), 0xdde2e4, { x: -.958, y: .422, z: -.156 }), // obj_3
  part(shape(S.body24), 0xa7adb1, { x: -.958, y: .408, z: -.078 }), // obj_19
  part(shape(S.body25), 0x61676a, { x: -.964, y: .828, z: -.085 }), // obj_15
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.295, y: .967, z: -.06 }), // obj_14
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them): none
export const indicators = null

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [.958, -.958]
