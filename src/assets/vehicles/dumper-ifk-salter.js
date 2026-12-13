// dumper-ifk-salter: imported from Tinkercad (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './dumper-ifk-salter.shapes.js'

// the paint (white, tinted per car): none
export const paint = null

// the second paint (white, tinted per car): none
export const paint2 = null

// the body, in its own colours
export const rest = merge([
  part(shape(S.body1), 0x61676a, { x: -4.441, y: 2.659, z: -1.185 }), // obj_3
  part(shape(S.body2), 0x61676a, { x: -4.441, y: 2.659, z: 1.185 }), // obj_5
  part(shape(S.body3), 0x61676a, { x: -4.706, y: 1.352, z: 0 }), // obj_0
  part(shape(S.body4), 0xa7adb1, { x: -4.93, y: .614, z: 0 }), // obj_1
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
  part(shape(S.blink1), 0xff8000, { x: -4.508, y: 2.733, z: -1.186 }), // obj_4
  part(shape(S.blink2), 0xff8000, { x: -4.508, y: 2.733, z: 1.186 }), // obj_6
])

// the indicators: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null

// winter gear hung on the truck (in its frame): where it mounts (the spring green cylinders' centre)
export const MOUNT = [-4.201, .732, 0]
