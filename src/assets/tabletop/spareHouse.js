// A spare house beside the board.
import { part, merge, box, gable } from '../../world/kit.js'

// ---------- spare houses: small wooden pieces, Falu red with white corners ----------
function houseGeo() {
  return merge([
    part(box(4.4, 2.8, 3), 0x9b2a22),
    ...[[-2.15, -1.45], [2.15, -1.45], [-2.15, 1.45], [2.15, 1.45]].map(([x, z]) => part(box(.3, 2.8, .3), 0xf1ece0, { x, z })),
    part(gable(4.4, 3, 1.8, .25), 0x2f2a28, { y: 2.8 }),
    part(box(.7, 1.3, .1), 0xf1ece0, { y: 0, z: 1.52 }),
  ])
}

export { houseGeo }
