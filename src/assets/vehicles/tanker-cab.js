// tanker-cab: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './tanker-cab.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 4.713, y: 2.034, z: 0 }), // obj_19, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xe35b22, { x: 6.781, y: 1.351, z: .698 }), // obj_21
  part(shape(S.body2), 0xdde2e4, { x: 6.718, y: 1.689, z: .003 }), // obj_1
  part(shape(S.body3), 0x61676a, { x: 6.637, y: 2.168, z: .003 }), // obj_15
  part(shape(S.body4), 0x2b2e31, { x: 6.143, y: 1.646, z: 0 }), // obj_3
  part(shape(S.body5), 0xe1ad34, { x: 4.971, y: 2.27, z: 0 }), // obj_20
  part(shape(S.body6), 0x2b2e31, { x: 4.701, y: .46, z: -1.226 }), // obj_11
  part(shape(S.body7), 0xa7adb1, { x: 4.695, y: .456, z: -1.244 }), // obj_12
  part(shape(S.body8), 0xa7adb1, { x: 4.122, y: 2.01, z: 0 }), // obj_13
  part(shape(S.body9), 0xbfc7cc, { x: 3.965, y: .501, z: 0 }), // obj_17
  part(shape(S.body10), 0x2b2e31, { x: 3.965, y: .501, z: 0 }), // obj_18
  part(shape(S.body11), 0xa7adb1, { x: 2.964, y: .763, z: 0 }), // obj_4
  part(shape(S.body12), 0xbfc7cc, { x: 2.162, y: .501, z: -.017 }), // obj_0
  part(shape(S.body13), 0x4c4c4c, { x: 2.162, y: .71, z: 0 }), // obj_7
  part(shape(S.body14), 0xfefefe, { x: 1.362, y: .659, z: 0 }), // obj_6
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 6.887, y: .699, z: -.503 }), // obj_14_4
  part(shape(S.head2), 0xffffff, { x: 6.887, y: .699, z: -.168 }), // obj_14_6
  part(shape(S.head3), 0xffffff, { x: 6.887, y: .699, z: .174 }), // obj_14_5
  part(shape(S.head4), 0xffffff, { x: 6.887, y: .699, z: .509 }), // obj_14_7
  part(shape(S.head5), 0xffffff, { x: 6.862, y: 3.039, z: -.81 }), // obj_14_10
  part(shape(S.head6), 0xffffff, { x: 6.862, y: 3.039, z: .81 }), // obj_14_9
  part(shape(S.head7), 0xffffff, { x: 6.716, y: .759, z: -1.016 }), // obj_2_1
  part(shape(S.head8), 0xffffff, { x: 6.716, y: .759, z: 1.016 }), // obj_2_2
  part(shape(S.head9), 0xffffff, { x: 6.556, y: 3.678, z: -.966 }), // obj_14_8
  part(shape(S.head10), 0xffffff, { x: 6.556, y: 3.678, z: -.631 }), // obj_14_1
  part(shape(S.head11), 0xffffff, { x: 6.556, y: 3.678, z: .637 }), // obj_14_3
  part(shape(S.head12), 0xffffff, { x: 6.556, y: 3.678, z: .972 }), // obj_14_2
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: 1.362, y: .659, z: -1.141 }), // obj_5_3
  part(shape(S.tail2), 0xff0000, { x: 1.362, y: .659, z: -.891 }), // obj_5_4
  part(shape(S.tail3), 0xff0000, { x: 1.362, y: .659, z: .891 }), // obj_5_2
  part(shape(S.tail4), 0xff0000, { x: 1.362, y: .659, z: 1.141 }), // obj_5_1
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 6.832, y: 2.805, z: -1.055 }), // obj_16_7
  part(shape(S.blink2), 0xff8000, { x: 6.832, y: 2.805, z: 1.055 }), // obj_16_8
  part(shape(S.blink3), 0xff8000, { x: 6.718, y: .759, z: -1.224 }), // obj_9_1
  part(shape(S.blink4), 0xff8000, { x: 6.718, y: 1.529, z: -.638 }), // obj_16_5
  part(shape(S.blink5), 0xff8000, { x: 6.718, y: 1.529, z: .639 }), // obj_16_6
  part(shape(S.blink6), 0xff8000, { x: 6.718, y: .759, z: 1.224 }), // obj_8_2
  part(shape(S.blink7), 0xff8000, { x: 4.268, y: .81, z: -1.282 }), // obj_16_3
  part(shape(S.blink8), 0xff8000, { x: 4.268, y: .81, z: 1.282 }), // obj_16_2
  part(shape(S.blink9), 0xff8000, { x: 2.992, y: .81, z: -1.282 }), // obj_16_4
  part(shape(S.blink10), 0xff8000, { x: 2.992, y: .81, z: 1.282 }), // obj_16_1
  part(shape(S.blink11), 0xff8000, { x: 1.362, y: .659, z: -1.041 }), // obj_9_2
  part(shape(S.blink12), 0xff8000, { x: 1.362, y: .659, z: 1.041 }), // obj_8_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)
export const HINGE = [2.813, 1.089, 0]
export const TRAILER_AXLE = -5.374
// the truck's own axles (x): front, rear
export const AXLES = [5.768, 2.162]
