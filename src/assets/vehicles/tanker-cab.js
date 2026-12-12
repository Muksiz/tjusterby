// tanker-cab: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './tanker-cab.shapes.js'

// the paint (white, tinted per car)
export const paint = merge([
  part(shape(S.paint1), 0xffffff, { x: 4.679, y: 2.15, z: 0 }), // obj_1, 0xff00ff in Tinkercad
])

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xe35b22, { x: 6.732, y: 1.341, z: .693 }), // obj_8
  part(shape(S.body2), 0xdde2e4, { x: 6.67, y: 1.676, z: .003 }), // obj_24
  part(shape(S.body3), 0xa7adb1, { x: 6.669, y: .442, z: 0 }), // obj_7
  part(shape(S.body4), 0x61676a, { x: 6.589, y: 2.152, z: .003 }), // obj_12
  part(shape(S.body5), 0xa7adb1, { x: 6.143, y: 3.611, z: 0 }), // obj_6
  part(shape(S.body6), 0x2b2e31, { x: 6.098, y: 1.634, z: 0 }), // obj_22
  part(shape(S.body7), 0xe1ad34, { x: 4.888, y: 2.254, z: 0 }), // obj_0
  part(shape(S.body8), 0x2b2e31, { x: 4.668, y: .457, z: -1.217 }), // obj_15
  part(shape(S.body9), 0xa7adb1, { x: 4.661, y: .452, z: -1.236 }), // obj_14
  part(shape(S.body10), 0x2b2e31, { x: 3.936, y: .497, z: 0 }), // obj_9
  part(shape(S.body11), 0xbfc7cc, { x: 3.936, y: .497, z: 0 }), // obj_10
  part(shape(S.body12), 0xdde2e4, { x: 3.614, y: .645, z: 0 }), // obj_2
  part(shape(S.body13), 0x61676a, { x: 2.943, y: .746, z: 0 }), // obj_3
  part(shape(S.body14), 0xbfc7cc, { x: 2.147, y: .497, z: -.017 }), // obj_25
  part(shape(S.body15), 0x4c4c4c, { x: 2.147, y: .705, z: 0 }), // obj_19
  part(shape(S.body16), 0xbfc7cc, { x: 1.352, y: .654, z: -.934 }), // obj_4
  part(shape(S.body17), 0xfefefe, { x: 1.352, y: .654, z: 0 }), // obj_20
  part(shape(S.body18), 0xbfc7cc, { x: 1.352, y: .654, z: .934 }), // obj_5
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 6.838, y: .694, z: -.499 }), // obj_13_10
  part(shape(S.head2), 0xffffff, { x: 6.838, y: .694, z: -.167 }), // obj_13_2
  part(shape(S.head3), 0xffffff, { x: 6.838, y: .694, z: .173 }), // obj_13_7
  part(shape(S.head4), 0xffffff, { x: 6.838, y: .694, z: .505 }), // obj_13_1
  part(shape(S.head5), 0xffffff, { x: 6.813, y: 3.018, z: -.804 }), // obj_13_4
  part(shape(S.head6), 0xffffff, { x: 6.813, y: 3.018, z: .804 }), // obj_13_6
  part(shape(S.head7), 0xffffff, { x: 6.667, y: .754, z: -1.009 }), // obj_23_1
  part(shape(S.head8), 0xffffff, { x: 6.667, y: .754, z: 1.009 }), // obj_23_2
  part(shape(S.head9), 0xffffff, { x: 6.509, y: 3.652, z: -.959 }), // obj_13_5
  part(shape(S.head10), 0xffffff, { x: 6.509, y: 3.652, z: -.627 }), // obj_13_9
  part(shape(S.head11), 0xffffff, { x: 6.509, y: 3.652, z: .632 }), // obj_13_3
  part(shape(S.head12), 0xffffff, { x: 6.509, y: 3.652, z: .965 }), // obj_13_8
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: 1.352, y: .654, z: -1.133 }), // obj_21_1
  part(shape(S.tail2), 0xff0000, { x: 1.352, y: .654, z: -.884 }), // obj_21_2
  part(shape(S.tail3), 0xff0000, { x: 1.352, y: .654, z: .884 }), // obj_21_4
  part(shape(S.tail4), 0xff0000, { x: 1.352, y: .654, z: 1.133 }), // obj_21_3
])

// the indicators: orange groups with a lamp at an end (each side's turn signals, the side repeaters with them)
export const indicators = merge([
  part(shape(S.blink1), 0xff8000, { x: 6.783, y: 2.785, z: -1.047 }), // obj_11_2
  part(shape(S.blink2), 0xff8000, { x: 6.783, y: 2.785, z: 1.047 }), // obj_11_6
  part(shape(S.blink3), 0xff8000, { x: 6.67, y: 1.518, z: -.633 }), // obj_11_1
  part(shape(S.blink4), 0xff8000, { x: 6.67, y: 1.518, z: .634 }), // obj_11_7
  part(shape(S.blink5), 0xff8000, { x: 6.669, y: .754, z: -1.215 }), // obj_17_2
  part(shape(S.blink6), 0xff8000, { x: 6.669, y: .754, z: 1.215 }), // obj_18_2
  part(shape(S.blink7), 0xff8000, { x: 4.237, y: .804, z: -1.272 }), // obj_11_8
  part(shape(S.blink8), 0xff8000, { x: 4.237, y: .804, z: 1.272 }), // obj_11_4
  part(shape(S.blink9), 0xff8000, { x: 2.97, y: .804, z: -1.272 }), // obj_11_5
  part(shape(S.blink10), 0xff8000, { x: 2.97, y: .804, z: 1.272 }), // obj_11_3
  part(shape(S.blink11), 0xff8000, { x: 1.352, y: .654, z: -1.033 }), // obj_17_1
  part(shape(S.blink12), 0xff8000, { x: 1.352, y: .654, z: 1.033 }), // obj_18_1
])

// the side markers: orange groups with no lamp at an end: none
export const markers = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)
export const HINGE = [2.793, 1.081, 0]
export const TRAILER_AXLE = -5.335
// the truck's own axles (x): front, rear
export const AXLES = [5.725, 2.147]
