// tanker-cab: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './tanker-cab.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0xdde2e4, { x: 6.736, y: 1.685, z: .003 }), // obj_0
  part(shape(S.body2), 0x61676a, { x: 6.621, y: 2.074, z: .003 }), // obj_27
  part(shape(S.body3), 0x2b2e31, { x: 6.162, y: 1.642, z: 0 }), // obj_4
  part(shape(S.body4), 0x2b2e31, { x: 5.787, y: .499, z: 0 }), // obj_13
  part(shape(S.body5), 0x3b55a3, { x: 4.735, y: 2.03, z: 0 }), // obj_24
  part(shape(S.body6), 0x2b2e31, { x: 4.724, y: .459, z: -1.223 }), // obj_25
  part(shape(S.body7), 0xa7adb1, { x: 4.717, y: .455, z: -1.242 }), // obj_26
  part(shape(S.body8), 0xa7adb1, { x: 2.991, y: .762, z: 0 }), // obj_15
  part(shape(S.body9), 0xbfc7cc, { x: 2.92, y: .622, z: 0 }), // obj_20
  part(shape(S.body10), 0x2b2e31, { x: 2.191, y: .499, z: 0 }), // obj_14
  part(shape(S.body11), 0x4c4c4c, { x: 2.191, y: .709, z: 0 }), // obj_19
  part(shape(S.body12), 0xfefefe, { x: 1.392, y: .657, z: 0 }), // obj_18
])

// the headlights
export const front = merge([
  part(shape(S.head1), 0xffffff, { x: 6.838, y: 3.032, z: -.808 }), // obj_2
  part(shape(S.head2), 0xffffff, { x: 6.838, y: 3.032, z: .808 }), // obj_3
  part(shape(S.head3), 0xffffff, { x: 6.824, y: .496, z: -.502 }), // obj_10
  part(shape(S.head4), 0xffffff, { x: 6.824, y: .496, z: -.167 }), // obj_9
  part(shape(S.head5), 0xffffff, { x: 6.824, y: .496, z: .173 }), // obj_11
  part(shape(S.head6), 0xffffff, { x: 6.824, y: .496, z: .508 }), // obj_12
  part(shape(S.head7), 0xffffff, { x: 6.733, y: .758, z: -1.014 }), // obj_1_2
  part(shape(S.head8), 0xffffff, { x: 6.733, y: .758, z: 1.014 }), // obj_1_1
  part(shape(S.head9), 0xffffff, { x: 6.587, y: 3.653, z: -.964 }), // obj_7
  part(shape(S.head10), 0xffffff, { x: 6.587, y: 3.653, z: -.63 }), // obj_5
  part(shape(S.head11), 0xffffff, { x: 6.587, y: 3.653, z: .636 }), // obj_6
  part(shape(S.head12), 0xffffff, { x: 6.587, y: 3.653, z: .97 }), // obj_8
])

// the daytime running lights (dimmer than the headlights): none
export const drl = null

// the fog lights (lit dimly at night): none
export const fog = null

// the sign boards (a bus's route number display): none
export const sign = null

// the tail lights
export const rear = merge([
  part(shape(S.tail1), 0xff0000, { x: 1.392, y: .657, z: -1.138 }), // obj_17_3
  part(shape(S.tail2), 0xff0000, { x: 1.392, y: .657, z: -.889 }), // obj_17_4
  part(shape(S.tail3), 0xff0000, { x: 1.392, y: .657, z: .889 }), // obj_17_2
  part(shape(S.tail4), 0xff0000, { x: 1.392, y: .657, z: 1.138 }), // obj_17_1
])

// the indicators
export const blink = merge([
  part(shape(S.blink1), 0xff8000, { x: 6.736, y: 1.525, z: -.636 }), // obj_16_5
  part(shape(S.blink2), 0xff8000, { x: 6.736, y: 3.045, z: -.498 }), // obj_16_7
  part(shape(S.blink3), 0xff8000, { x: 6.736, y: 3.045, z: .5 }), // obj_16_6
  part(shape(S.blink4), 0xff8000, { x: 6.736, y: 1.525, z: .638 }), // obj_16_8
  part(shape(S.blink5), 0xff8000, { x: 6.735, y: .758, z: -1.221 }), // obj_22_1
  part(shape(S.blink6), 0xff8000, { x: 6.735, y: .758, z: 1.221 }), // obj_21_1
  part(shape(S.blink7), 0xff8000, { x: 4.292, y: .808, z: -1.279 }), // obj_16_3
  part(shape(S.blink8), 0xff8000, { x: 4.292, y: .808, z: 1.279 }), // obj_16_2
  part(shape(S.blink9), 0xff8000, { x: 3.018, y: .808, z: -1.279 }), // obj_16_4
  part(shape(S.blink10), 0xff8000, { x: 3.018, y: .808, z: 1.279 }), // obj_16_1
  part(shape(S.blink11), 0xff8000, { x: 1.392, y: .657, z: -1.038 }), // obj_22_2
  part(shape(S.blink12), 0xff8000, { x: 1.392, y: .657, z: 1.038 }), // obj_21_2
])

// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)
export const HINGE = [2.84, 1.086, 0]
export const TRAILER_AXLE = -5.328
// the truck's own axles (x): front, rear
export const AXLES = [5.787, 2.191]
