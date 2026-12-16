// airliner-gear: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './airliner-gear.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 8.153, y: .951, z: 0 }), // obj_4
  part(shape(S.body2), 0x2b2e31, { x: 8.107, y: .347, z: 0 }), // obj_3
  part(shape(S.body3), 0xa7adb1, { x: 4.738, y: .985, z: 0 }), // obj_1
  part(shape(S.body4), 0x2b2e31, { x: 1.632, y: .349, z: -1.527 }), // obj_0
  part(shape(S.body5), 0x2b2e31, { x: 1.456, y: .347, z: 1.527 }), // obj_2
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
  part(shape(S.land1), 0xffffff, { x: 8.189, y: .951, z: 0 }), // obj_5
])

// an aircraft's anti-collision beacons (red, top and bottom): none
export const beacons = null

// an aircraft's left (port) navigation light: none
export const navRed = null

// an aircraft's right (starboard) navigation light: none
export const navGreen = null

// an aircraft's white lights: the strobes on its wingtips, the navigation light on its tail: none
export const navWhite = null

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// (drawn in the machine's frame, as it was drawn: airliner-joints.js says where it turns)
