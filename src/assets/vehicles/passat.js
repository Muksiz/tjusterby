// The player's first car, a Volkswagen Passat Variant (B8) in silver, in the flat panels of the player's other cars (facets.js).
// +X forward, +Z right, built at its real size (4.77 m long, 1.83 m wide, 1.5 m over the roof rails). Built once on first use: the
// paint and trim are one mesh each and all four wheels share one geometry. It has no badges.
import { assembleCar, block, caliper, carMaterials, disc, plate, spokedWheel } from './playercar.js'
import { glasshouse, hull, panels, slab, wrap } from './facets.js'

export const PASSAT_SILVER = 0x8d98a3
const paint = PASSAT_SILVER, black = 0x0b0e12, gloss = 0x151a21, rubber = 0x22262b, chrome = 0xdde4ea
const metal = 0xc4ccd2, glass = 0x1b2229, tyre = 0x141518, bowl = 0x4a545e, shade = 0x66707a
const radius = .335, frontAxle = 1.49, rearAxle = -1.3, END = 2.385

// A long level body with a sharp line along its side, a short upright nose and a square tail.
const HULL = hull({
  paint, under: black, arches: [{ x: frontAxle, y: radius, r: .374 }, { x: rearAxle, y: radius, r: .374 }],
  sections: [
    { x: -END, bottom: .25, low: .77, waist: [.6, .84], shoulder: [.87, .81], top: [.99, .7], crown: .02, ends: { flat: .52, mid: .64, back: .2, lean: .06 } },
    { x: -2.1, bottom: .2, low: .86, waist: [.64, .885], shoulder: [.87, .86], top: [.98, .765], crown: .02 },
    { x: -1.72, bottom: .17, low: .885, waist: [.66, .91], shoulder: [.87, .88], top: [.97, .785], crown: .02 },
    { x: -.9, bottom: .16, low: .88, waist: [.66, .91], shoulder: [.855, .88], top: [.955, .795], crown: .02 },
    { x: -.1, bottom: .16, low: .875, waist: [.65, .905], shoulder: [.845, .875], top: [.945, .795], crown: .02 },
    { x: 1.05, bottom: .16, low: .88, waist: [.64, .905], shoulder: [.83, .87], top: [.93, .79], crown: .025 },
    { x: 1.92, bottom: .18, low: .87, waist: [.61, .895], shoulder: [.77, .85], top: [.85, .74], crown: .035 },
    { x: 2.18, bottom: .2, low: .82, waist: [.57, .865], shoulder: [.72, .82], top: [.8, .71], crown: .03 },
    { x: END, bottom: .22, low: .74, waist: [.52, .8], shoulder: [.65, .76], top: [.745, .68], crown: .02, ends: { flat: .5, mid: .5, back: .22, lean: .06 } },
  ],
})

// The glasshouse: a long roof falling a little to the rear, and a steep rear window
const CABIN = glasshouse({
  paint, rise: .035,
  stations: [
    { x: -2.25, y: .99, z: .66, foot: [.965, .705], over: glass },
    { x: -1.9, y: 1.385, z: .58, foot: [.965, .775], over: paint },
    { x: -.95, y: 1.43, z: .6, foot: [.95, .79], over: paint },
    { x: -.05, y: 1.435, z: .605, foot: [.945, .795], over: paint },
    { x: .32, y: 1.405, z: .605, foot: [.935, .795], over: glass },
    { x: 1.16, y: .945, z: .75, foot: [.915, .765], over: glass },
  ],
})

const PIPE = .55, PIPE_Y = .255

function sides(parts, lamps, lights, revLights, s) {
  const on = (list, from, c, lift, ...outline) => list.push(...panels(wrap(c, from === 'window' ? CABIN : HULL, from === 'window' ? 'side' : from, lift, outline), s))
  parts.push(...panels(HULL, s), ...panels(CABIN, s))
  // three side windows in one black band, a bright strip all the way round it
  on(parts, 'window', chrome, .003, [-2.13, .985], [1.0, .955], [.37, 1.378], [-.05, 1.408], [-.95, 1.403], [-1.85, 1.358])
  on(parts, 'window', gloss, .006, [-2.09, 1.0], [.955, .972], [.355, 1.364], [-.05, 1.393], [-.95, 1.388], [-1.835, 1.343])
  on(parts, 'window', glass, .01, [-.24, 1.01], [.84, .995], [.33, 1.345], [-.05, 1.374], [-.22, 1.374])
  on(parts, 'window', glass, .01, [-1.1, 1.015], [-.31, 1.01], [-.29, 1.374], [-.95, 1.37], [-1.04, 1.365])
  on(parts, 'window', glass, .01, [-1.97, 1.02], [-1.18, 1.015], [-1.12, 1.36], [-1.8, 1.328])
  // the doors' shut lines, the crease through the handles and the one over the sill
  for (const [x, a, b] of [[.98, .22, .84], [-.27, .22, .85], [-.98, .66, .85]]) on(parts, 'side', gloss, .004, [x - .005, a], [x + .005, a], [x + .005, b], [x - .005, b])
  on(parts, 'side', shade, .005, [-2.2, .792], [1.95, .742], [1.95, .752], [-2.2, .806])
  on(parts, 'side', shade, .006, [-.9, .4], [.98, .36], [.98, .378], [-.9, .425])
  for (const x of [-.12, -.84]) parts.push(block(paint, x, .8, s * .9, .2, .034, .03), block(gloss, x, .775, s * .887, .18, .02, .014))
  parts.push(
    // mirrors on the doors, the rails along the roof, the sills
    block(gloss, .82, .965, s * .835, .07, .04, .11), block(paint, .78, 1.02, s * .94, .12, .12, .19), block(gloss, .718, 1.02, s * .94, .012, .1, .16),
    block(metal, -.78, 1.492, s * .525, 2.1, .026, .03), ...[-1.78, .22].map(x => block(metal, x, 1.465, s * .525, .13, .05, .034)),
    block(rubber, .1, .185, s * .875, 2.0, .05, .05),
    ...panels(slab(rubber, .18, .225, [[2.38, 0], [2.38, .46], [2.14, .78], [1.9, .83], [1.9, 0]]), s),
  )
  // Nose: a low grille of four bright bars that run on into the slanted lamps, and under it the wide intake with a bright strip
  on(parts, 'front', black, .006, [0, .59], [.4, .59], [.43, .735], [0, .735])
  for (const y of [.597, .632, .667, .702]) on(parts, 'front', chrome, .012, [0, y], [.405 + (y - .59) * .2, y], [.408 + (y - .59) * .2, y + .012], [0, y + .012])
  on(parts, 'front', gloss, .007, [.425, .59], [.45, .728], [.76, .742], [.785, .69], [.74, .61], [.62, .585])
  on(parts, 'front', bowl, .011, [.44, .604], [.46, .716], [.745, .728], [.765, .688], [.725, .622], [.615, .6])
  for (const [a, b] of [[.48, .56], [.6, .69]]) on(lamps, 'front', 0xffffff, .016, [a, .628], [a + .008, .7], [b, .705], [b - .012, .628])
  on(lamps, 'front', 0xffffff, .016, [.447, .604], [.615, .601], [.725, .623], [.721, .63], [.615, .611], [.448, .614])
  on(parts, 'front', black, .006, [0, .25], [.56, .25], [.53, .41], [0, .41])
  on(parts, 'front', black, .006, [.6, .28], [.75, .32], [.735, .43], [.585, .41])
  for (const y of [.3, .355]) on(parts, 'front', rubber, .012, [0, y], [.545, y], [.54, y + .014], [0, y + .014])
  on(parts, 'front', chrome, .012, [.57, .268], [.765, .305], [.765, .319], [.57, .282])
  // Tail: wide flat lamps in two halves, one on the corner and one on the tailgate, the plate's recess and a bright strip low down
  on(parts, 'rear', gloss, .005, [.33, .735], [.33, .885], [.72, .905], [.8, .83], [.815, .735])
  on(lights, 'rear', 0xffffff, .012, [.345, .815], [.345, .873], [.51, .88], [.51, .815])
  on(lights, 'rear', 0xffffff, .012, [.53, .75], [.53, .882], [.71, .89], [.783, .822], [.797, .75])
  on(parts, 'rear', gloss, .0165, [.56, .8], [.56, .822], [.77, .822], [.778, .8])
  on(revLights, 'rear', 0xffffff, .012, [.345, .75], [.345, .8], [.51, .8], [.51, .75])
  on(parts, 'rear', gloss, .005, [0, .565], [.53, .565], [.53, .573], [0, .573]); on(parts, 'rear', gloss, .0135, [.516, .573], [.524, .573], [.524, .94], [.516, .94])
  on(parts, 'rear', shade, .005, [0, .6], [.3, .6], [.32, .74], [0, .74]); on(parts, 'rear', paint, .02, [0, .745], [.32, .745], [.32, .775], [0, .775])
  on(parts, 'rear', rubber, .006, [0, .26], [.74, .28], [.72, .38], [0, .36])
  on(parts, 'rear', chrome, .012, [0, .362], [.72, .382], [.72, .394], [0, .374])
  on(parts, 'rear', 0x8a1018, .012, [.62, .43], [.77, .44], [.775, .47], [.62, .46])
  parts.push(block(chrome, -END + .035, PIPE_Y + .05, s * PIPE, .05, .065, .17), block(black, -END + .006, PIPE_Y + .05, s * PIPE, .012, .045, .145))
}

// (what plate() needs: reading TJ-205)
const PLATE = { h: .112, w: .47, band: .046, at: .21, row: .028, line: .014, first: -.155, step: .061, col: .0165 }
let _mats = null

export function passatCar() {
  const parts = [
    // underbody, and the walls inside the wheel arches
    block(black, 0, .4, 0, 4.2, .44, 1.14),
    ...[frontAxle, rearAxle].map(x => block(black, x, .52, 0, .82, .42, 1.04)),
    // the lip over the rear window with its brake light, the rear wiper, the aerial's fin
    block(paint, -1.96, 1.405, 0, .2, .03, 1.02), block(0x8a1018, -2.062, 1.4, 0, .01, .016, .34), block(black, -2.13, 1.1, .12, .012, .018, .52, -.72), block(black, -2.24, .985, 0, .03, .03, .04, -.72),
    block(gloss, -1.55, 1.49, 0, .15, .06, .03),
  ]
  plate(parts, -END - .008, .67, -1, '205', PLATE)
  plate(parts, END + .014, .47, 1, '205', PLATE)
  return assembleCar({
    parts, paint, cut: .25, M: _mats ??= carMaterials(), caliper: caliper(0x5b646b, .16),
    wheel: spokedWheel(radius, .235, { tyre, dish: 0x2a3036, metal, hub: [disc(metal, 0, 0, .12, .055, .04)] }),
    sides, radius, axles: [[frontAxle, .79], [rearAxle, .785]], tips: { at: [PIPE], x: -END - .03, y: PIPE_Y + .05 },
    beams: [2.2, .665, .6, false, 2.385, true], halfLen: END, roofY: 1.22,
  })
}
