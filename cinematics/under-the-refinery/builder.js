// The simhall's builder, a plain narrow figure in a suit: on his plot and on the stage (building.js, career.js),
// before the leader and in his finished hall (location.js).
import * as T from 'three'
import { group, box, cyl, round, piece, white, red } from '../arkivet-lib/model.js'
import { face } from '../arkivet-lib/crew.js'

const coat = 0x6a4839, skin = 0xe0a375
// One piece from the hem to the collar, flattened front to back.
const torso = new T.LatheGeometry([[0, .8], [.158, .8], [.152, .98], [.158, 1.18], [.152, 1.29], [.122, 1.365], [.06, 1.41], [0, 1.41]]
  .map(p => new T.Vector2(...p)), 28)

// hat: the colour of his hard hat, if he wears one
export function builder(parent, x = 0, z = 0, yaw = 0, hat = false) {
  const g = group(parent, x, 0, z), head = group(g, 0, 1.4)
  g.rotation.y = yaw
  head.add(face(1, hat))
  cyl(g, skin, 0, 1.42, 0, .056, .15)
  piece(g, torso, coat, 0, 0, 0, 1, 1, .7)
  box(g, white, 0, 1.25, .108, .09, .19, .02)
  box(g, red, 0, 1.235, .122, .03, .2, .014)
  const arms = [-1, 1].map(s => {
    const leg = group(g, s * .077, .83), arm = group(g, s * .176, 1.3)
    cyl(leg, coat, 0, -.36, 0, .07, .8)
    box(leg, 0x181b24, 0, -.77, .03, .135, .12, .27)
    round(arm, coat, 0, 0, 0, .112)
    cyl(arm, coat, 0, -.27, 0, .05, .54)
    round(arm, skin, 0, -.58, .01, .1, .13, .11)
    arm.rotation.z = s * .07
    return arm
  })
  return { g, head, arms }
}
