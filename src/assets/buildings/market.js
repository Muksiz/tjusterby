// Borgå torg on a market day. The pink trailer and striped awning are based on
// Visit Porvoo's photograph of Ani's Café. One merged mesh, including the crowd.
import { part, box, cyl, cone, ball, merge, mesh } from '../../world/kit.js'

export function marketSquare(w, d) {
  const parts = []
  const put = (shape, color, x, y, z, pose) => parts.push(part(shape, color, { x, y, z, ...pose }))
  const block = (x, y, z, width, height, depth, color) => put(box(width, height, depth), color, x, y, z)
  const cream = 0xfff2d9, red = 0xd63e36, pine = 0x287669, dark = 0x30383c, wood = 0xa96434
  block(0, -1, 0, w, .98, d, 0x92867e)
  // Brick paving with pale granite bands
  for (let i = 0; i < 8; i++) {
    const z = -d / 2 + i * d / 8
    block(0, -.02, z + d / 16, w - .24, .02, d / 8, i % 2 ? 0xc49983 : 0xcda58e)
    block(0, 0, z + .06, w - .24, .008, .12, 0xe4d6c1)
  }

  function person(x, z, coat, hair, y = 0) {
    for (const dx of [-.08, .08]) block(x + dx, y, z, .1, .38, .13, dark)
    put(cyl(.17, .14, .43, 7), coat, x, y + .34, z)
    put(ball(.15, 0), 0xefb58e, x, y + .9, z)
    put(ball(.16, 0), hair, x, y + .97, z, { sy: .66 })
  }

  // The coffee window faces south across the terrace.
  const pink = 0xf6a8b9
  for (const z of [-7.4, -5.85]) put(cyl(.27, .27, .15), dark, -.65, .27, z, { rx: Math.PI / 2 })
  block(-.65, .24, -6.6, 3.8, .68, 1.4, pink)
  block(-.65, .92, -6.66, 3.8, .88, 1.28, pink)
  block(-.65, .92, -6, 3.58, .88, .06, dark)
  // Freestanding chalkboard menu beside the serving hatch
  block(-1.6, 0, -5.36, .51, .79, .08, dark)
  for (let i = 0; i < 4; i++) block(-1.6, .35 + i * .1, -5.31, i % 2 ? .34 : .24, .025, .02, cream)
  for (const x of [-2.46, -.65, 1.16]) block(x, .92, -5.94, .18, .88, .18, pink)
  block(-.65, 1.8, -6.6, 3.92, .13, 1.55, cream)
  block(-.65, .87, -5.8, 3.9, .07, .42, cream)
  for (let i = 0; i < 17; i++) {
    const x = -2.57 + i * .24, color = i % 2 ? cream : red
    put(box(.24, .05, 1.17), color, x, 1.77, -5.29, { rx: .14 })
    block(x, 1.56, -4.72, .24, .14, .05, color)
  }
  for (const x of [-2, 1.95]) {
    const z = -3.48
    put(cyl(.45, .45, .08), cream, x, .5, z)
    put(cyl(.04, .04, 1.52), dark, x, 0, z)
    put(cone(.97, .35, 8), x < 0 ? pine : red, x, 1.5, z)
    for (const dx of [-.65, .65]) put(cyl(.2, .15, .31, 6), wood, x + dx, 0, z)
  }
  person(.3, -5.25, pine, wood)
  person(.72, -4.55, 0xf8ba39, dark)

  // Two rows of stalls, counters facing the central aisle.
  function stall(side, z, canvas, fruit) {
    const x = side * 1.85
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) block(x + dx, 0, z + dz, .055, 1.55, .055, cream)
    block(x, 1.43, z, 2.4, .16, 2.4, canvas)
    put(cone(1.7, .69, 4), canvas, x, 1.59, z, { ry: Math.PI / 4 })
    person(x, z, pine, cream)
    const front = x - side * .84
    block(front, 0, z, .58, .54, 2, wood)
    for (let i = -1; i <= 1; i++) {
      const row = z + i * .66
      block(front, .54, row, .62, .13, .59, 0xe9b061)
      for (const dx of [-.13, .13]) for (const dz of [-.13, .13]) {
        put(ball(.145, 0), fruit[i + 1], front + dx, .71, row + dz)
      }
    }
  }
  const berries = [red, 0x48467e, 0xf65942], greens = [0x81b742, 0xff9225, 0x459647]
  stall(-1, -.55, red, berries)
  stall(1, -.55, cream, greens)
  stall(-1, 2.3, cream, greens)
  stall(1, 2.3, 0xffb52b, berries)
  person(-.42, -.85, 0x4871ac, dark)
  person(.42, 2.5, red, wood)
  person(-.74, -2.37, 0x865583, cream)
  person(.72, 4.14, 0x4583a4, dark)
  person(-.15, 4.65, pine, 0xeaba56)

  // Benches and clipped trees at the Stadshusgatan entrance.
  for (const side of [-1, 1]) {
    const x = side * 2.25
    block(x, 0, 6.82, 1, .44, 1, 0x716966)
    put(cyl(.09, .12, 1.5, 6), wood, x, .43, 6.82)
    put(ball(.96), 0x70a143, x, 2, 6.82, { sy: 1.2 })
    for (const dx of [-.6, .6]) block(x + dx, 0, 5.18, .11, .33, .38, dark)
    block(x, .33, 5.18, 1.66, .09, .44, wood)
    block(x, .44, 5.38, 1.66, .32, .08, wood)
  }
  return mesh(merge(parts))
}
