// airliner-main: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './airliner-main.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 4.549, y: 1.618, z: -.973 }), // obj_8
  part(shape(S.body2), 0x61676a, { x: 4.549, y: 1.618, z: .972 }), // obj_10
  part(shape(S.body3), 0x2b2e31, { x: 3.955, y: .912, z: 0 }), // obj_1
  part(shape(S.body4), 0x2b2e31, { x: 3.621, y: 3.162, z: -.001 }), // obj_0
  part(shape(S.body5), 0x2b2e31, { x: 2.579, y: .912, z: 0 }), // obj_14
  part(shape(S.body6), 0xa7adb1, { x: 1.891, y: 1.195, z: 0 }), // obj_13
  part(shape(S.body7), 0xfafafa, { x: .022, y: 3.764, z: 0 }), // obj_12
  part(shape(S.body8), 0x3b55a3, { x: -1.037, y: 4.432, z: 0 }), // obj_11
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

// an aircraft's landing lights
export const landing = merge([
  part(shape(S.land1), 0xffffff, { x: 4.582, y: 1.606, z: -.974 }), // obj_7
  part(shape(S.land2), 0xffffff, { x: 4.582, y: 1.606, z: .973 }), // obj_9
])

// an aircraft's anti-collision beacons (red, top and bottom)
export const beacons = merge([
  part(shape(S.beacon1), 0xff0000, { x: 3.422, y: 3.963, z: 0 }), // obj_3_2
  part(shape(S.beacon2), 0xff0000, { x: .631, y: 1.374, z: 0 }), // obj_3_1
])

// an aircraft's left (port) navigation light
export const navRed = merge([
  part(shape(S.navRed1), 0xff0008, { x: .682, y: 2.457, z: 10.927 }), // obj_6
])

// an aircraft's right (starboard) navigation light
export const navGreen = merge([
  part(shape(S.navGreen1), 0x00ff08, { x: .682, y: 2.457, z: -10.927 }), // obj_5
])

// an aircraft's white lights: the strobes on its wingtips, the navigation light on its tail
export const navWhite = merge([
  part(shape(S.navWhite1), 0xfffff8, { x: .465, y: 2.457, z: -10.927 }), // obj_4_2
  part(shape(S.navWhite2), 0xfffff8, { x: .465, y: 2.457, z: 10.927 }), // obj_4_3
  part(shape(S.navWhite3), 0xfffff8, { x: -11.457, y: 3.759, z: 0 }), // obj_4_1
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: airliner-joints.js says where it turns)
