// The Moccamaster on the kitchen's worktop (interior.js): a polished tower with the boiler in it and the water in a clear
// tank on top, the outlet arm over to the filter holder, and the glass jug on its hotplate.
import { drum, lettering, orb, pipe, ring, rod, slab, soft, turned } from './pieces.js'

const POLISHED = 0xdfe3e5, BLACK = 0x1b1c1e, STEEL = 0xc9ced1, COPPER = 0xc67a4e, COFFEE = 0x2b150b

// o: the room's lists (interior.js lists); (x, y, z): the middle of its foot on the worktop, its front towards +x. 32 cm
// long and 40 high
export function moccamaster(o, x, y, z) {
  const { add } = o, shiny = { rough: .16 }, matt = { rough: .42 }, tz = z + .1, jz = z - .07
  // the base on its rubber feet, the hotplate, the two switches
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(drum(.011, .012, .008, 12), BLACK, { x: x + a * .06, y, z: z + b * .135 })
  add(soft(.168, .032, .32, .008), POLISHED, { x, y: y + .008, z }, 'brushed', shiny)
  add(slab(.166, .004, .318), BLACK, { x, y: y + .006, z }, 'plain', matt)
  add(drum(.066, .068, .006, 36), BLACK, { x, y: y + .04, z: jz }, 'plain', { rough: .3 }); add(ring(.067, .0018, 40, 6), STEEL, { x, y: y + .041, z: jz }, 'brushed')
  for (const [k, c] of [[-.021, 0x7e2a1c], [.021, 0x2c2e31]]) { add(soft(.006, .024, .034, .002), BLACK, { x: x + .085, y: y + .012, z: tz + k }, 'plain', matt); add(soft(.007, .016, .024, .002), c, { x: x + .088, y: y + .016, z: tz + k, rz: .12 }, 'plain', { rough: .25 }) }
  // the tower, its seams, its name on the front
  add(soft(.108, .188, .104, .006), POLISHED, { x, y: y + .04, z: tz }, 'brushed', { ...shiny, grain: 'y' })
  for (const h of [.044, .222]) add(slab(.1095, .0016, .1055), 0x6c7174, { x, y: y + h, z: tz }, 'plain', matt)
  add(slab(.0012, .019, .088), BLACK, { x: x + .0545, y: y + .176, z: tz }, 'plain', { rough: .3 })
  for (const g of lettering('MOCCAMASTER', (n, u, v) => [x + .0556, y + .1815 + v * .008, tz + .0365 - n * .0073 - (u - .5) * .0048], .0006)) add(g, 0xf0f2f3)
  // the tank: clear walls on a black foot, the water in it, the riser up through it, its marks and its lid
  const ty = y + .228
  add(soft(.112, .012, .108, .004), BLACK, { x, y: ty, z: tz }, 'plain', matt)
  o.pane(soft(.106, .118, .1, .01), 0xe5f0f2, { x, y: ty + .012, z: tz }); o.pane(slab(.098, .078, .092), 0xb5d6de, { x, y: ty + .014, z: tz })
  add(rod([x - .02, ty + .01, tz], [x - .02, ty + .15, tz], .006, 12), COPPER, {}, 'brushed', shiny)
  for (let i = 0; i < 5; i++) add(slab(.0008, .0012, i % 2 ? .012 : .02), 0x3b4246, { x: x + .0535, y: ty + .03 + i * .019, z: tz - .032 })
  add(soft(.116, .014, .11, .005), BLACK, { x, y: ty + .13, z: tz }, 'plain', matt); add(soft(.05, .008, .03, .003), BLACK, { x: x + .02, y: ty + .143, z: tz }, 'plain', matt)
  // the outlet arm, over to the filter holder's lid
  add(pipe([[x - .02, ty + .14, tz], [x - .02, ty + .168, tz], [x - .018, ty + .176, tz - .012], [x - .004, ty + .176, jz + .02], [x, ty + .172, jz + .004], [x, ty + .15, jz]], .0062, 40, 12), STEEL, {}, 'brushed', shiny)
  // the filter holder: a ribbed black funnel on its bracket, the drip stop under it, a lid with a slot for the arm
  const fy = y + .222
  add(turned([[0, 0], [.03, 0], [.034, .012], [.034, .012], [.061, .1], [.066, .104], [.066, .114], [.06, .114], [.056, .1], [0, .1]], 36), BLACK, { x, y: fy, z: jz }, 'plain', matt)
  for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, c = Math.cos(a), s = Math.sin(a); add(rod([x + c * .0355, fy + .014, jz + s * .0355], [x + c * .0615, fy + .098, jz + s * .0615], .0011, 5), 0x2a2c2f, {}, 'plain', matt) }
  add(drum(.0655, .066, .009, 36), BLACK, { x, y: fy + .115, z: jz }, 'plain', matt); add(drum(.014, .018, .01, 20), BLACK, { x, y: fy + .124, z: jz }, 'plain', matt); add(drum(.012, .015, .016, 18), 0x2f3235, { x, y: fy - .015, z: jz }, 'plain', matt)
  add(soft(.05, .014, .05, .004), BLACK, { x, y: fy + .05, z: z + .028 }, 'plain', matt); add(soft(.012, .012, .03, .004), BLACK, { x: x + .074, y: fy + .1, z: jz }, 'plain', matt)
  // the jug: glass with some coffee left in it, a steel band with the handle on, a lid with a lip to pour over
  const jy = y + .047, side = [[0, 0], [.05, 0], [.06, .008], [.0635, .035], [.061, .07], [.05, .105], [.047, .122]]
  o.pane(turned([...side, ...side.slice(1).reverse().map(([r, h]) => [r - .0025, h + .001])], 40), 0xe8f2f2, { x, y: jy, z: jz })
  add(turned([[0, .003], [.049, .003], [.0575, .01], [.061, .036], [.0605, .045], [0, .045]], 36), COFFEE, { x, y: jy, z: jz }, 'plain', { rough: .07 })
  add(turned([[.0508, .104], [.0495, .122], [.0475, .122], [.0488, .104]], 40), STEEL, { x, y: jy, z: jz }, 'brushed', shiny)
  add(turned([[0, .121], [.05, .121], [.052, .125], [.05, .134], [.018, .138], [.014, .146], [0, .147]], 36), BLACK, { x, y: jy, z: jz }, 'plain', matt)
  // (out towards the room and a little to the side, for a right hand)
  const c = Math.cos(.5), s = Math.sin(.5), at = (q, h) => [x + c * q, jy + h, jz - s * q]
  add(pipe([at(.05, .116), at(.078, .118), at(.098, .1), at(.099, .062), at(.09, .03), at(.082, .024)], .0068, 34, 10), BLACK, {}, 'plain', matt); add(orb(.0072, 2), BLACK, { x: at(.082, .024)[0], y: at(.082, .024)[1], z: at(.082, .024)[2] }, 'plain', matt)
  for (let i = 0; i < 4; i++) { const h = .03 + i * .016, q = .0637 - Math.max(0, h - .035) * .06; add(slab(.0006, .001, .008), 0xf4f6f6, { x: x + q * Math.cos(.25), y: jy + h, z: jz + q * Math.sin(.25), ry: -.25 }) }
  // the lead, round behind it to the wall
  add(pipe([[x - .08, y + .018, tz], [x - .12, y + .006, tz + .02], [x - .15, y + .02, tz + .03], [x - .2, y + .09, tz + .03]], .0035, 24, 7), BLACK, {}, 'plain', matt)
}
