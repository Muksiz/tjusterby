// tanker-cab-trailer: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './tanker-cab-trailer.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x46b749, { x: 1.778, y: 2.495, z: .917 }), // obj_18
  part(shape(S.body2), 0x46b749, { x: 1.511, y: 2.495, z: -.916 }), // obj_17
  part(shape(S.body3), 0x009fd7, { x: -1.689, y: 2.553, z: 0 }), // obj_19
  part(shape(S.body4), 0xa7adb1, { x: -1.695, y: 1.001, z: 0 }), // obj_4
  part(shape(S.body5), 0xdde2e4, { x: -1.703, y: 2.533, z: 0 }), // obj_16
  part(shape(S.body6), 0x61676a, { x: -1.971, y: 1.464, z: 0 }), // obj_13
  part(shape(S.body7), 0xa7adb1, { x: -2.223, y: .835, z: -.705 }), // obj_5
  part(shape(S.body8), 0x2b2e31, { x: -4.714, y: .499, z: 0 }), // obj_1
  part(shape(S.body9), 0x4c4c4c, { x: -5.328, y: .709, z: 0 }), // obj_3
  part(shape(S.body10), 0x2b2e31, { x: -5.942, y: .499, z: 0 }), // obj_0
  part(shape(S.body11), 0xfefefe, { x: -6.755, y: .657, z: 0 }), // obj_8
  part(shape(S.body12), 0xbfc7cc, { x: -6.755, y: .657, z: 0 }), // obj_10
  part(shape(S.body13), 0xe91d2d, { x: -6.875, y: 1.953, z: -.65 }), // obj_14
  part(shape(S.body14), 0xfafafa, { x: -6.875, y: 1.953, z: -.073 }), // obj_15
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
  part(shape(S.tail1), 0xff0000, { x: -6.755, y: .657, z: -1.138 }), // obj_6_3
  part(shape(S.tail2), 0xff0000, { x: -6.755, y: .657, z: -.889 }), // obj_6_4
  part(shape(S.tail3), 0xff0000, { x: -6.755, y: .657, z: .889 }), // obj_6_2
  part(shape(S.tail4), 0xff0000, { x: -6.755, y: .657, z: 1.138 }), // obj_6_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.025, y: 1.464, z: -.935 }), // obj_11_3
  part(shape(S.blink2), 0xff8000, { x: 2.025, y: 1.464, z: .935 }), // obj_12_3
  part(shape(S.blink3), 0xff8000, { x: .027, y: 1.464, z: -.935 }), // obj_11_2
  part(shape(S.blink4), 0xff8000, { x: .027, y: 1.464, z: .935 }), // obj_12_2
  part(shape(S.blink5), 0xff8000, { x: -1.971, y: 1.464, z: -.935 }), // obj_11_4
  part(shape(S.blink6), 0xff8000, { x: -1.971, y: 1.464, z: .935 }), // obj_12_4
  part(shape(S.blink7), 0xff8000, { x: -3.969, y: 1.464, z: -.935 }), // obj_11_5
  part(shape(S.blink8), 0xff8000, { x: -3.969, y: 1.464, z: .935 }), // obj_12_5
  part(shape(S.blink9), 0xff8000, { x: -5.966, y: 1.464, z: -.935 }), // obj_11_1
  part(shape(S.blink10), 0xff8000, { x: -5.966, y: 1.464, z: .935 }), // obj_12_1
  part(shape(S.blink11), 0xff8000, { x: -6.755, y: .657, z: -1.038 }), // obj_9
  part(shape(S.blink12), 0xff8000, { x: -6.755, y: .657, z: 1.038 }), // obj_7
])

// (drawn in the truck's frame: tanker-cab.js's HINGE is where it turns)
