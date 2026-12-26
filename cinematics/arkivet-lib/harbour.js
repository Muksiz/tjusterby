// The tanker on the surveyors' proposed route and in the operating refinery's flow diagram.
import { at, blue, box, brown, gold, orange, oval, paper, red, shape } from './print.js'

export function tanker(c, x, y, k) {
  at(c, x, y, k, 0, () => {
    shape(c, blue, 'M-197 -61H209L168 0H-169Z')
    shape(c, red, 'M-176 -14H178L168 0H-169Z')
    box(c, orange, -160, -139, 24, 63)
    box(c, brown, -160, -142, 24, 14)
    box(c, '#fff9e6', -165, -107, 91, 46)
    box(c, blue, -170, -116, 101, 12)
    box(c, brown, -109, -156, 5, 45)
    box(c, brown, -122, -139, 31, 4)
    for (let i = 0; i < 5; i++) box(c, blue, -155 + 16 * i, -100, 10, 9)
    for (let i = 0; i < 6; i++) box(c, orange, -57 + i * 37, -75, 29, 14)
    box(c, brown, -58, -81, 220, 7)
    box(c, gold, 146, -109, 6, 36)
    for (let i = 0; i < 4; i++) oval(c, paper, 105 + 15 * i, -41, 4)
  })
}
