// tanker-cab: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './tanker-cab.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 4.713, y: 2.034, z: 0 }), // obj_15, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 6.718, y: 1.689, z: .003 }), // obj_1
  part(shape(S.body2), 0x61676a, { x: 6.637, y: 2.168, z: .003 }), // obj_18
  part(shape(S.body3), 0x2b2e31, { x: 6.143, y: 1.646, z: 0 }), // obj_3
  part(shape(S.body4), 0x2b2e31, { x: 5.767, y: .501, z: 0 }), // obj_4
  part(shape(S.body5), 0x2b2e31, { x: 4.701, y: .46, z: -1.226 }), // obj_13
  part(shape(S.body6), 0xa7adb1, { x: 4.695, y: .456, z: -1.244 }), // obj_14
  part(shape(S.body7), 0xa7adb1, { x: 4.122, y: 2.01, z: 0 }), // obj_16
  part(shape(S.body8), 0xa7adb1, { x: 2.964, y: .763, z: 0 }), // obj_6
  part(shape(S.body9), 0xbfc7cc, { x: 2.162, y: .501, z: -.017 }), // obj_0
  part(shape(S.body10), 0x2b2e31, { x: 2.162, y: .501, z: 0 }), // obj_5
  part(shape(S.body11), 0x4c4c4c, { x: 2.162, y: .71, z: 0 }), // obj_9
  part(shape(S.body12), 0xfefefe, { x: 1.362, y: .659, z: 0 }), // obj_8
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 6.887, y: .699, z: -.503 }), // obj_17_6
  part(shape(S.head2), 0xffffff, { x: 6.887, y: .699, z: -.168 }), // obj_17_7
  part(shape(S.head3), 0xffffff, { x: 6.887, y: .699, z: .174 }), // obj_17_1
  part(shape(S.head4), 0xffffff, { x: 6.887, y: .699, z: .509 }), // obj_17_2
  part(shape(S.head5), 0xffffff, { x: 6.862, y: 3.039, z: -.81 }), // obj_17_9
  part(shape(S.head6), 0xffffff, { x: 6.862, y: 3.039, z: .81 }), // obj_17_8
  part(shape(S.head7), 0xffffff, { x: 6.716, y: .759, z: -1.016 }), // obj_2_1
  part(shape(S.head8), 0xffffff, { x: 6.716, y: .759, z: 1.016 }), // obj_2_2
  part(shape(S.head9), 0xffffff, { x: 6.556, y: 3.678, z: -.966 }), // obj_17_4
  part(shape(S.head10), 0xffffff, { x: 6.556, y: 3.678, z: -.631 }), // obj_17_3
  part(shape(S.head11), 0xffffff, { x: 6.556, y: 3.678, z: .637 }), // obj_17_10
  part(shape(S.head12), 0xffffff, { x: 6.556, y: 3.678, z: .972 }), // obj_17_5
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: 1.362, y: .659, z: -1.141 }), // obj_7_4
  part(shape(S.tail2), 0xff0000, { x: 1.362, y: .659, z: -.891 }), // obj_7_1
  part(shape(S.tail3), 0xff0000, { x: 1.362, y: .659, z: .891 }), // obj_7_3
  part(shape(S.tail4), 0xff0000, { x: 1.362, y: .659, z: 1.141 }), // obj_7_2
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 6.832, y: 2.805, z: -1.055 }), // obj_19_5
  part(shape(S.blink2), 0xff8000, { x: 6.832, y: 2.805, z: 1.055 }), // obj_19_6
  part(shape(S.blink3), 0xff8000, { x: 6.718, y: .759, z: -1.224 }), // obj_11_1
  part(shape(S.blink4), 0xff8000, { x: 6.718, y: 1.529, z: -.638 }), // obj_19_7
  part(shape(S.blink5), 0xff8000, { x: 6.718, y: 1.529, z: .639 }), // obj_19_8
  part(shape(S.blink6), 0xff8000, { x: 6.718, y: .759, z: 1.224 }), // obj_10_1
  part(shape(S.blink7), 0xff8000, { x: 4.268, y: .81, z: -1.282 }), // obj_19_3
  part(shape(S.blink8), 0xff8000, { x: 4.268, y: .81, z: 1.282 }), // obj_19_2
  part(shape(S.blink9), 0xff8000, { x: 2.992, y: .81, z: -1.282 }), // obj_19_4
  part(shape(S.blink10), 0xff8000, { x: 2.992, y: .81, z: 1.282 }), // obj_19_1
  part(shape(S.blink11), 0xff8000, { x: 1.362, y: .659, z: -1.041 }), // obj_11_2
  part(shape(S.blink12), 0xff8000, { x: 1.362, y: .659, z: 1.041 }), // obj_10_2
])

// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)
export const HINGE = [2.813, 1.089, 0]
export const TRAILER_AXLE = -5.374
// the truck's own axles (x): front, rear
export const AXLES = [5.767, 2.162]
