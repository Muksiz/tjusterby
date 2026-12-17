// corolla: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './corolla.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: -.002, y: .804, z: 0 }), // obj_19, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x2b2e31, { x: 1.293, y: .321, z: -.687 }), // obj_12
  part(shape(S.body2), 0xa7adb1, { x: 1.293, y: .321, z: -.687 }), // obj_14
  part(shape(S.body3), 0x2b2e31, { x: 1.293, y: .321, z: .687 }), // obj_11
  part(shape(S.body4), 0xa7adb1, { x: 1.293, y: .321, z: .687 }), // obj_13
  part(shape(S.body5), 0x61676a, { x: .782, y: .961, z: 0 }), // obj_20
  part(shape(S.body6), 0x2b2e31, { x: .105, y: .531, z: 0 }), // obj_5
  part(shape(S.body7), 0x61676a, { x: -.006, y: .389, z: 0 }), // obj_8
  part(shape(S.body8), 0xfefefe, { x: -.012, y: .725, z: 0 }), // obj_7
  part(shape(S.body9), 0x2b2e31, { x: -.198, y: 1.146, z: 0 }), // obj_6
  part(shape(S.body10), 0x2b2e31, { x: -1.104, y: .321, z: -.687 }), // obj_16
  part(shape(S.body11), 0xa7adb1, { x: -1.104, y: .321, z: -.687 }), // obj_18
  part(shape(S.body12), 0x2b2e31, { x: -1.104, y: .321, z: .687 }), // obj_15
  part(shape(S.body13), 0xa7adb1, { x: -1.104, y: .321, z: .687 }), // obj_17
  part(shape(S.body14), 0xa7adb1, { x: -1.864, y: .292, z: -.483 }), // obj_10
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 2.012, y: .657, z: -.605 }), // obj_0_2
  part(shape(S.head2), 0xffffff, { x: 2.012, y: .657, z: .605 }), // obj_0_1
])

// the daytime running lights (dimmer than the headlights)
export const drl = merge([
  part(shape(S.drl1), 0xfafafa, { x: 1.99, y: .656, z: -.816 }), // obj_1_2
  part(shape(S.drl2), 0xfafafa, { x: 1.99, y: .656, z: .816 }), // obj_1_1
])

// the fog lights (lit dimly at night)
export const fog = merge([
  part(shape(S.fog1), 0xffdd00, { x: 2.077, y: .31, z: -.449 }), // obj_9_2
  part(shape(S.fog2), 0xffdd00, { x: 2.077, y: .31, z: .448 }), // obj_9_1
])

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: -2.037, y: .723, z: -.596 }), // obj_2_2
  part(shape(S.tail2), 0xff0000, { x: -2.037, y: .723, z: .596 }), // obj_2_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 2.077, y: .444, z: -.696 }), // obj_3_2
  part(shape(S.blink2), 0xff8000, { x: 2.077, y: .444, z: .696 }), // obj_4_1
  part(shape(S.blink3), 0xff8000, { x: -2.036, y: .722, z: -.806 }), // obj_3_1
  part(shape(S.blink4), 0xff8000, { x: -2.036, y: .722, z: .806 }), // obj_4_2
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)
export const AXLES = [1.293, -1.104]
