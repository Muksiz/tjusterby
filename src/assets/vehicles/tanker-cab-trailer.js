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
  part(shape(S.body1), 0x46b749, { x: -.769, y: 2.351, z: 0 }), // obj_14
  part(shape(S.body2), 0xa7adb1, { x: -1.489, y: 1.793, z: 0 }), // obj_19
  part(shape(S.body3), 0xfafafa, { x: -1.609, y: 2.319, z: 0 }), // obj_16
  part(shape(S.body4), 0x61676a, { x: -2.205, y: 1.343, z: 0 }), // obj_18
  part(shape(S.body5), 0x009fd7, { x: -2.764, y: 2.677, z: 0 }), // obj_13
  part(shape(S.body6), 0x4c4c4c, { x: -4.724, y: .705, z: 0 }), // obj_2
  part(shape(S.body7), 0xbfc7cc, { x: -5.335, y: .497, z: .001 }), // obj_0
  part(shape(S.body8), 0x2b2e31, { x: -5.335, y: .497, z: .002 }), // obj_1
  part(shape(S.body9), 0x4c4c4c, { x: -5.946, y: .705, z: 0 }), // obj_3
  part(shape(S.body10), 0xfefefe, { x: -6.756, y: .654, z: 0 }), // obj_5
  part(shape(S.body11), 0xe91d2d, { x: -6.828, y: 1.767, z: -.93 }), // obj_10
  part(shape(S.body12), 0xe35b22, { x: -6.858, y: 1.464, z: .391 }), // obj_12
  part(shape(S.body13), 0xfafafa, { x: -6.875, y: 1.535, z: -.378 }), // obj_11
])

// the headlights: none
export const front = null

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 2.007, y: 1.422, z: -1.381 }), // obj_17_2
  part(shape(S.drl2), 0xfafafa, { x: 2.007, y: 1.422, z: 1.381 }), // obj_17_1
])

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -6.756, y: .654, z: -1.133 }), // obj_7_1
  part(shape(S.tail2), 0xff0000, { x: -6.756, y: .654, z: -.884 }), // obj_7_2
  part(shape(S.tail3), 0xff0000, { x: -6.756, y: .654, z: .884 }), // obj_7_4
  part(shape(S.tail4), 0xff0000, { x: -6.756, y: .654, z: 1.133 }), // obj_7_3
  part(shape(S.tail5), 0xff0000, { x: -6.784, y: 3.123, z: -.884 }), // obj_15_2
  part(shape(S.tail6), 0xff0000, { x: -6.784, y: 3.123, z: .885 }), // obj_15_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: -.007, y: 1.23, z: -1.271 }), // obj_9_3
  part(shape(S.blink2), 0xff8000, { x: -.007, y: 1.23, z: 1.271 }), // obj_9_4
  part(shape(S.blink3), 0xff8000, { x: -1.995, y: 1.23, z: -1.271 }), // obj_9_5
  part(shape(S.blink4), 0xff8000, { x: -1.995, y: 1.23, z: 1.271 }), // obj_9_6
  part(shape(S.blink5), 0xff8000, { x: -3.983, y: 1.23, z: -1.271 }), // obj_9_1
  part(shape(S.blink6), 0xff8000, { x: -3.983, y: 1.23, z: 1.271 }), // obj_9_7
  part(shape(S.blink7), 0xff8000, { x: -5.971, y: 1.23, z: -1.271 }), // obj_9_2
  part(shape(S.blink8), 0xff8000, { x: -5.971, y: 1.23, z: 1.271 }), // obj_9_8
  part(shape(S.blink9), 0xff8000, { x: -6.756, y: .654, z: -1.033 }), // obj_4
  part(shape(S.blink10), 0xff8000, { x: -6.756, y: .654, z: 1.033 }), // obj_6
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the truck's frame: tanker-cab.js's HINGE is where it turns)
