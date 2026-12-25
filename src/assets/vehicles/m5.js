// The player's saloon, a BMW M5 (G90) in green with a black roof, in the flat panels of the traffic's cars (facets.js) with
// a little more on it. +X forward, +Z right, built at its real size (5.10 m long). Built once, on first use: the paint and
// the trim are one mesh each, and all four wheels share one geometry.
import { assembleCar, block, caliper, carMaterials, disc, plate, spokedWheel } from './playercar.js'
import { glasshouse, hull, panels, slab, wrap } from './facets.js'

const green = 0x087663, black = 0x0b0e12, gloss = 0x151a21, carbon = 0x22262e
const metal = 0xc3ccd6, glass = 0x1b2229, tyre = 0x141518, gold = 0xc89a3a, white = 0xf6f8fc, blue = 0x1672c9
const radius = .36, frontAxle = 1.6, rearAxle = -1.406, END = 2.548

// A long, upright saloon: a high square nose, a straight waist and a tall boot.
const HULL = hull({
  paint: green, under: black, arches: [{ x: frontAxle, y: radius, r: .397 }, { x: rearAxle, y: radius, r: .397 }],
  sections: [
    { x: -END, bottom: .22, low: .87, waist: [.84, .91], shoulder: [1.02, .87], top: [1.09, .76], crown: .02, ends: { flat: .55, mid: .8, back: .17, lean: .05 } },
    { x: -2.2, bottom: .18, low: .95, waist: [.84, .965], shoulder: [1.02, .92], top: [1.09, .78], crown: .02 },
    { x: -1.9, bottom: .16, low: .965, waist: [.83, .98], shoulder: [1.01, .93], top: [1.08, .78], crown: .02 },
    { x: -.91, bottom: .16, low: .965, waist: [.8, .975], shoulder: [.96, .925], top: [1.02, .78], crown: .02 },
    { x: -.81, bottom: .16, low: .945, waist: [.79, .95], shoulder: [.95, .915], top: [1, .78], crown: .02 },
    { x: .96, bottom: .16, low: .945, waist: [.79, .95], shoulder: [.92, .915], top: [.97, .78], crown: .02 },
    { x: 1.1, bottom: .16, low: .965, waist: [.79, .975], shoulder: [.91, .92], top: [.965, .76], crown: .035 },
    { x: 2.1, bottom: .165, low: .965, waist: [.79, .97], shoulder: [.88, .91], top: [.93, .74], crown: .035 },
    { x: END, bottom: .18, low: .87, waist: [.68, .89], shoulder: [.8, .86], top: [.86, .74], crown: .02, ends: { flat: .5, mid: .58, back: .24, lean: .06 } },
  ],
})

const CABIN = glasshouse({
  paint: green,
  stations: [
    { x: -1.92, y: 1.085, z: .74, foot: [.95, .78], over: glass },
    { x: -1.02, y: 1.41, z: .7, foot: [.92, .9], over: black },
    { x: -.45, y: 1.455, z: .71, foot: [.92, .91], over: black },
    { x: .2, y: 1.425, z: .72, foot: [.9, .91], over: glass },
    { x: 1.1, y: .95, z: .88, foot: [.88, .9], over: glass },
  ],
})

// where the four exhaust tips are (z, each side), and their height
const TIPS = [.47, .64], TIP_Y = .29

function sides(parts, lamps, lights, revLights, s) {
  const on = (list, from, c, lift, ...outline) => list.push(...panels(wrap(c, from === 'window' ? CABIN : HULL, from === 'window' ? 'side' : from, lift, outline), s))
  parts.push(...panels(HULL, s), ...panels(CABIN, s))
  // three side windows, the rear one kinked at its foot, over a bright strip
  on(parts, 'window', metal, .004, [-1.32, .995], [.94, .975], [.92, .99], [-1.32, 1.01])
  on(parts, 'window', glass, .006, [-.1, 1.02], [.86, 1.005], [.18, 1.365], [-.1, 1.378])
  on(parts, 'window', glass, .006, [-.9, 1.025], [-.17, 1.02], [-.17, 1.382], [-.45, 1.395], [-.9, 1.36])
  on(parts, 'window', glass, .006, [-1.3, 1.1], [-1.2, 1.03], [-.97, 1.025], [-.97, 1.353], [-1.05, 1.34])
  // the doors' shut lines and handles
  for (const x of [-.81, -.15, .96]) on(parts, 'side', gloss, .004, [x - .005, .22], [x + .005, .22], [x + .005, .95], [x - .005, .95])
  for (const x of [-.02, -.68]) parts.push(block(black, x, .87, s * .93, .18, .035, .025))
  parts.push(
    // skirts, and square mirrors on short feet
    block(carbon, .08, .175, s * .925, 1.9, .06, .1),
    block(gloss, .82, 1.0, s * .92, .08, .05, .12),
    block(gloss, .79, 1.075, s * 1.0, .14, .11, .17),
    // the splitter, as the nose above it, and the lip on the boot
    ...panels(slab(carbon, .135, .185, [[2.565, 0], [2.565, .52], [2.32, .89], [2.12, .93], [2.12, 0]]), s),
    ...panels(slab(carbon, 1.09, 1.135, [[-2.2, 0], [-2.24, .7], [-2.44, .74], [-2.53, .5], [-2.53, 0]].reverse()), s),
  )

  // Nose: the two tall kidneys, dark lamps each with two upright lights, the wide mouth and the outer breathers.
  on(parts, 'front', metal, .006, [.025, .56], [.09, .5], [.3, .5], [.45, .68], [.41, .8], [.09, .82], [.025, .76])
  on(parts, 'front', black, .012, [.05, .57], [.1, .525], [.29, .525], [.42, .685], [.39, .775], [.1, .795], [.05, .75])
  on(parts, 'front', gloss, .006, [.48, .68], [.52, .79], [.86, .79], [.9, .7], [.8, .64], [.54, .63])
  for (const z of [.58, .73]) on(lamps, 'front', 0xffffff, .012, [z, .66], [z + .06, .66], [z + .075, .77], [z + .015, .77])
  on(parts, 'front', black, .006, [0, .2], [.62, .2], [.56, .46], [0, .46])
  on(parts, 'front', black, .006, [.7, .22], [.84, .24], [.86, .52], [.78, .5])
  for (const y of [.265, .37]) on(parts, 'front', carbon, .012, [0, y], [.58, y], [.575, y + .03], [0, y + .03])

  // Tail: slim dark lamps round the corners with one red strip, and the black diffuser with two pipes on each side.
  on(parts, 'rear', gloss, .006, [.28, .94], [.36, .86], [.96, .86], [.96, .985], [.34, .985])
  on(lights, 'rear', 0xffffff, .012, [.35, .93], [.94, .93], [.94, .96], [.36, .96])
  on(revLights, 'rear', 0xffffff, .012, [.38, .885], [.54, .885], [.54, .908], [.37, .908])
  on(parts, 'rear', black, .006, [0, .22], [.84, .22], [.78, .38], [.64, .47], [.28, .47], [.2, .4], [0, .4])
  on(lights, 'rear', 0xffffff, .012, [.8, .46], [.84, .46], [.86, .6], [.82, .6])
  for (const z of TIPS) parts.push(
    disc(metal, z > .55 ? -2.505 : -2.53, TIP_Y, s * z, .062, .06, Math.PI / 2),
    disc(black, z > .55 ? -2.532 : -2.557, TIP_Y, s * z, .044, .012, Math.PI / 2),
  )
}

// a plain roundel: a dark ring round four quarters (dir 1 faces forward, -1 back)
function badge(x, y, r, dir) {
  const parts = [disc(black, x, y, 0, r, .012, Math.PI / 2)], q = r * .36
  for (const [v, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(block(v * z * dir > 0 ? blue : white, x + dir * .006, y + v * q / 2, z * q / 2, .006, q, q))
  return parts
}

// the three M stripes
const stripes = (x, y, z, dir) => [0x4aa8e0, 0x1d3f8f, 0xc9252d].map((c, i) => block(c, x, y, z + dir * i * .03, .008, .045, .026))

// (what plate() needs: reading TJ-255)
const PLATE = { h: .122, w: .5, band: .05, at: .225, row: .03, line: .015, first: -.165, step: .065, col: .018 }
let _mats = null

export function playerCar() {
  const parts = [
    // underbody, and the walls inside the wheel arches
    block(black, 0, .45, 0, 4.6, .5, 1.2),
    ...[frontAxle, rearAxle].map(x => block(black, x, .55, 0, .86, .46, 1.02)),
    ...badge(END - .052, .845, .045, 1), ...badge(-END + .025, 1, .05, -1),
    ...stripes(END - .008, .6, -.2, -1), ...stripes(-END + .005, .8, .4, 1),
    // the roof's aerial fin
    block(gloss, -.95, 1.485, 0, .16, .06, .03),
  ]
  plate(parts, -END - .004, .66, -1, '255', PLATE)
  plate(parts, END + .014, .34, 1, '255', PLATE)
  return assembleCar({
    parts, paint: green, cut: .25, M: _mats ??= carMaterials(), caliper: caliper(gold, .18),
    wheel: spokedWheel(radius, .268, { tyre, dish: gloss, metal, hub: [disc(gloss, 0, 0, .125, .055, .04)] }),
    sides,
    radius, axles: [[frontAxle, .835], [rearAxle, .835]], tips: { at: TIPS, x: -2.545, y: TIP_Y },
    beams: [2.348, .66, .775, false, 2.54, true], halfLen: 2.55, roofY: 1.24,
  })
}
