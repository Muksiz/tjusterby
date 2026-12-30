// The player's estate, a first generation Audi A4 Avant quattro (B5, 1996) in dark green, in the flat panels of the player's
// Supra (facets.js). +X forward, +Z right, built at its real size (4.48 m long, 1.73 m wide, 1.44 m over the roof rails). Built once
// on first use: the paint and trim are one mesh each and all four wheels share one geometry. It has no badges.
import { assembleCar, block, caliper, carMaterials, disc, plate, spokedWheel } from './playercar.js'
import { glasshouse, hull, panels, slab, wrap } from './facets.js'

export const AVANT_GREEN = 0x1f5c46
const paint = AVANT_GREEN, black = 0x0b0e12, gloss = 0x151a21, rubber = 0x22262b
const metal = 0xc4ccd2, glass = 0x1c252b, tyre = 0x141518, amber = 0xe8902c
const radius = .318, frontAxle = 1.29, rearAxle = -1.32, END = 2.24

// Round shoulders over a plain, upright side, a short nose far ahead of the wheels and an upright tail.
const HULL = hull({
  paint, under: black, arches: [{ x: frontAxle, y: radius, r: .356 }, { x: rearAxle, y: radius, r: .356 }],
  sections: [
    { x: -END, bottom: .24, low: .74, waist: [.56, .8], shoulder: [.82, .765], top: [.95, .68], crown: .02, ends: { flat: .5, mid: .6, back: .16, lean: .05 } },
    { x: -1.98, bottom: .2, low: .82, waist: [.6, .85], shoulder: [.84, .82], top: [.945, .74], crown: .02 },
    { x: -1.7, bottom: .17, low: .84, waist: [.62, .865], shoulder: [.84, .835], top: [.94, .755], crown: .02 },
    { x: -.92, bottom: .16, low: .84, waist: [.62, .865], shoulder: [.83, .835], top: [.93, .765], crown: .02 },
    { x: -.2, bottom: .16, low: .84, waist: [.62, .865], shoulder: [.825, .835], top: [.925, .765], crown: .02 },
    { x: .88, bottom: .16, low: .84, waist: [.62, .865], shoulder: [.815, .83], top: [.915, .76], crown: .02 },
    { x: 1.68, bottom: .18, low: .83, waist: [.6, .85], shoulder: [.745, .8], top: [.82, .7], crown: .03 },
    { x: 2, bottom: .2, low: .78, waist: [.56, .82], shoulder: [.69, .765], top: [.765, .665], crown: .03 },
    { x: END, bottom: .22, low: .7, waist: [.5, .765], shoulder: [.62, .715], top: [.7, .62], crown: .02, ends: { flat: .46, mid: .46, back: .18, lean: .06 } },
  ],
})

// The glasshouse: a long level roof that ends in a sloping rear window
const CABIN = glasshouse({
  paint, rise: .035,
  stations: [
    { x: -2.13, y: .955, z: .635, foot: [.925, .68], over: glass },
    { x: -1.76, y: 1.36, z: .555, foot: [.925, .75], over: paint },
    { x: -.95, y: 1.39, z: .57, foot: [.915, .765], over: paint },
    { x: -.05, y: 1.395, z: .575, foot: [.91, .765], over: paint },
    { x: .36, y: 1.365, z: .575, foot: [.905, .765], over: glass },
    { x: 1.08, y: .925, z: .72, foot: [.9, .74], over: glass },
  ],
})

const EXHAUST = .5, EXHAUST_Y = .235

function sides(parts, lamps, lights, revLights, s) {
  const on = (list, from, c, lift, ...outline) => list.push(...panels(wrap(c, from === 'window' ? CABIN : HULL, from === 'window' ? 'side' : from, lift, outline), s))
  parts.push(...panels(HULL, s), ...panels(CABIN, s))
  // three side windows in one black band, the pillars between them black too
  on(parts, 'window', gloss, .004, [-1.98, .965], [.92, .945], [.36, 1.325], [-.05, 1.355], [-.95, 1.35], [-1.72, 1.315])
  on(parts, 'window', glass, .009, [-.27, .98], [.8, .965], [.33, 1.3], [-.05, 1.33], [-.25, 1.33])
  on(parts, 'window', glass, .009, [-1.12, .985], [-.34, .98], [-.32, 1.33], [-.95, 1.325], [-1.06, 1.32])
  on(parts, 'window', glass, .009, [-1.88, .99], [-1.2, .985], [-1.14, 1.32], [-1.69, 1.295])
  // the doors' shut lines, the rub strip along them and the sill
  for (const [x, a, b] of [[.93, .2, .82], [-.3, .2, .83], [-1.02, .62, .83]]) on(parts, 'side', gloss, .004, [x - .005, a], [x + .005, a], [x + .005, b], [x - .005, b])
  on(parts, 'side', rubber, .012, [-.93, .485], [.9, .485], [.9, .555], [-.93, .555])
  on(parts, 'side', rubber, .012, [1.7, .47], [1.98, .46], [1.98, .52], [1.7, .53])
  on(parts, 'side', rubber, .012, [-2.0, .47], [-1.74, .47], [-1.74, .53], [-2.0, .53])
  for (const x of [-.14, -.9]) parts.push(block(paint, x, .765, s * .862, .19, .032, .03), block(gloss, x, .742, s * .852, .17, .02, .014))
  parts.push(
    // mirrors on their feet, the rails along the roof on three feet each, the bumpers' lips
    block(gloss, .78, .955, s * .8, .07, .04, .1), block(paint, .74, 1.0, s * .895, .1, .115, .18), block(gloss, .688, 1.0, s * .895, .012, .095, .15),
    block(gloss, -.72, 1.452, s * .5, 1.9, .028, .032), ...[-1.62, -.72, .18].map(x => block(gloss, x, 1.425, s * .5, .11, .045, .04)),
    ...panels(slab(rubber, .17, .215, [[2.235, 0], [2.235, .42], [2.0, .74], [1.72, .8], [1.72, 0]]), s),
  )
  // Nose: a wide lamp with its amber corner, the grille between them in a thin bright frame, the low intake and a round fog lamp.
  on(parts, 'front', gloss, .006, [.29, .555], [.37, .665], [.735, .665], [.765, .56], [.7, .545])
  on(lamps, 'front', 0xffffff, .012, [.32, .57], [.385, .65], [.62, .65], [.62, .562])
  on(parts, 'front', amber, .012, [.64, .562], [.64, .65], [.73, .65], [.752, .57], [.71, .56])
  on(parts, 'front', metal, .006, [0, .54], [.225, .54], [.275, .675], [0, .675])
  on(parts, 'front', black, .011, [0, .552], [.215, .552], [.257, .664], [0, .664])
  for (const y of [.58, .608, .636]) on(parts, 'front', 0x2b3138, .015, [0, y - .004], [.222 + (y - .56) * .35, y - .004], [.222 + (y - .56) * .35, y + .004], [0, y + .004])
  on(parts, 'front', rubber, .01, [0, .455], [.6, .455], [.74, .46], [.74, .5], [.6, .5], [0, .5])
  on(parts, 'front', black, .006, [0, .25], [.4, .25], [.37, .4], [0, .4])
  on(parts, 'front', black, .006, [.47, .27], [.68, .29], [.68, .41], [.49, .4])
  on(parts, 'front', 0xe9eef2, .011, [.535, .305], [.605, .312], [.64, .345], [.605, .385], [.54, .38], [.51, .34])

  // Tail: tall lamps in the corners, red over white and amber, the tailgate's lines and the plate's recess.
  on(parts, 'rear', gloss, .005, [.5, .585], [.5, .885], [.72, .9], [.785, .82], [.8, .585])
  on(lights, 'rear', 0xffffff, .011, [.514, .72], [.514, .873], [.714, .887], [.772, .815], [.785, .72])
  on(parts, 'rear', amber, .011, [.65, .598], [.65, .71], [.785, .71], [.787, .598])
  on(parts, 'rear', 0xdfe5e8, .011, [.514, .598], [.514, .71], [.638, .71], [.638, .598])
  on(revLights, 'rear', 0xffffff, .015, [.53, .615], [.53, .693], [.622, .693], [.622, .615])
  on(parts, 'rear', gloss, .005, [0, .6], [.4, .6], [.4, .608], [0, .608])
  on(parts, 'rear', gloss, .006, [0, .645], [.3, .645], [.32, .79], [0, .79])
  on(parts, 'rear', rubber, .01, [0, .485], [.6, .485], [.76, .49], [.76, .54], [.6, .54], [0, .54])
  on(parts, 'rear', black, .006, [0, .25], [.62, .26], [.58, .33], [0, .33])
}

// (what plate() needs: reading TJ-295, Tjusterby 1995)
const PLATE = { h: .112, w: .47, band: .046, at: .21, row: .028, line: .014, first: -.155, step: .061, col: .0165 }
let _mats = null

export function avantCar() {
  const parts = [
    // underbody, and the walls inside the wheel arches
    block(black, 0, .38, 0, 3.9, .42, 1.1),
    ...[frontAxle, rearAxle].map(x => block(black, x, .5, 0, .78, .4, 1.0)),
    // the third brake light's housing and the rear wiper
    block(gloss, -1.8, 1.405, 0, .1, .03, .3), block(black, -2.02, 1.1, .1, .012, .018, .5, -.83), block(black, -2.115, .985, 0, .03, .03, .04, -.83),
    // the aerial on the roof, two pipes side by side under the left of the bumper
    block(black, -1.55, 1.53, 0, .012, .19, .012, .6),
    ...[-.045, .045].flatMap(d => [disc(metal, -END + .015, EXHAUST_Y, -EXHAUST + d, .034, .1, Math.PI / 2), disc(black, -END - .037, EXHAUST_Y, -EXHAUST + d, .026, .01, Math.PI / 2)]),
  ]
  plate(parts, -END - .012, .72, -1, '295', PLATE)
  plate(parts, END + .012, .42, 1, '295', PLATE)
  return assembleCar({
    parts, paint, cut: .25, M: _mats ??= carMaterials(), caliper: caliper(0x5b646b, .15),
    wheel: spokedWheel(radius, .212, { tyre, dish: 0x2a3036, metal, hub: [disc(metal, 0, 0, .12, .055, .04)] }),
    sides, radius, axles: [[frontAxle, .745], [rearAxle, .745]], tips: { at: [EXHAUST], sides: [-1], x: -END - .05, y: EXHAUST_Y },
    beams: [2.12, .6, .54, false, 2.24, true], halfLen: END, roofY: 1.2,
  })
}
