// betta: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './betta.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 0, y: .771, z: 0 }), // obj_17, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 1.914, y: .625, z: 0 }), // obj_6
  part(shape(S.body2), 0xbfc7cc, { x: 1.889, y: .678, z: 0 }), // obj_0
  part(shape(S.body3), 0x2b2e31, { x: 1.887, y: .529, z: 0 }), // obj_2
  part(shape(S.body4), 0xa7adb1, { x: 1.258, y: .284, z: 0 }), // obj_13
  part(shape(S.body5), 0x2b2e31, { x: 1.258, y: .284, z: 0 }), // obj_14
  part(shape(S.body6), 0x464646, { x: .002, y: .322, z: 0 }), // obj_1
  part(shape(S.body7), 0x2b2e31, { x: -.285, y: 1.075, z: 0 }), // obj_12
  part(shape(S.body8), 0xa7adb1, { x: -1.26, y: .284, z: 0 }), // obj_15
  part(shape(S.body9), 0x2b2e31, { x: -1.26, y: .284, z: 0 }), // obj_16
  part(shape(S.body10), 0xfefefe, { x: -1.88, y: .654, z: 0 }), // obj_8
  part(shape(S.body11), 0xbfc7cc, { x: -1.934, y: .836, z: -.029 }), // obj_7
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 1.883, y: .659, z: -.538 }), // obj_3_2
  part(shape(S.head2), 0xffffff, { x: 1.883, y: .659, z: .538 }), // obj_3_1
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -1.877, y: .848, z: -.689 }), // obj_9_1
  part(shape(S.tail2), 0xff0000, { x: -1.877, y: .848, z: .689 }), // obj_9_4
  part(shape(S.tail3), 0xff0000, { x: -1.878, y: .807, z: -.688 }), // obj_10_2
  part(shape(S.tail4), 0xff0000, { x: -1.878, y: .807, z: .688 }), // obj_10_4
  part(shape(S.tail5), 0xff0000, { x: -1.879, y: .79, z: -.687 }), // obj_10_3
  part(shape(S.tail6), 0xff0000, { x: -1.879, y: .79, z: .687 }), // obj_10_6
  part(shape(S.tail7), 0xff0000, { x: -1.88, y: .772, z: -.687 }), // obj_10_1
  part(shape(S.tail8), 0xff0000, { x: -1.88, y: .72, z: -.683 }), // obj_9_2
  part(shape(S.tail9), 0xff0000, { x: -1.88, y: .72, z: .683 }), // obj_9_3
  part(shape(S.tail10), 0xff0000, { x: -1.88, y: .772, z: .687 }), // obj_10_5
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 1.893, y: .683, z: -.382 }), // obj_5
  part(shape(S.blink2), 0xff8000, { x: 1.893, y: .683, z: .382 }), // obj_4
  part(shape(S.blink3), 0xff8000, { x: -1.878, y: .816, z: -.688 }), // obj_11_3
  part(shape(S.blink4), 0xff8000, { x: -1.878, y: .816, z: .688 }), // obj_11_5
  part(shape(S.blink5), 0xff8000, { x: -1.879, y: .799, z: -.688 }), // obj_11_4
  part(shape(S.blink6), 0xff8000, { x: -1.879, y: .799, z: .688 }), // obj_11_8
  part(shape(S.blink7), 0xff8000, { x: -1.88, y: .781, z: -.687 }), // obj_11_2
  part(shape(S.blink8), 0xff8000, { x: -1.88, y: .764, z: -.686 }), // obj_11_1
  part(shape(S.blink9), 0xff8000, { x: -1.88, y: .764, z: .686 }), // obj_11_6
  part(shape(S.blink10), 0xff8000, { x: -1.88, y: .781, z: .687 }), // obj_11_7
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.258, -1.26]
