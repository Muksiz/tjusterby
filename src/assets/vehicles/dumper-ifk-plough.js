// dumper-ifk-plough: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './dumper-ifk-plough.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: 6.28, y: 1.621, z: .362 }), // obj_3
  part(shape(S.body2), 0x525252, { x: 5.967, y: .974, z: .412 }), // obj_2
  part(shape(S.body3), 0xbfc7cc, { x: 4.905, y: 1.008, z: 0 }), // obj_1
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

// the side markers: orange groups with no lamp at an end
export const markers = merge([
  part(shape(S.blink1), 0xff8000, { x: 6.672, y: 1.271, z: -1.314 }), // obj_4
  part(shape(S.blink2), 0xff8000, { x: 6.017, y: 2.074, z: 2.056 }), // obj_5
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// winter gear hung on the truck (in its frame): where it mounts (the spring green cylinders' centre)
export const MOUNT = [4.381, 1.022, 0]
