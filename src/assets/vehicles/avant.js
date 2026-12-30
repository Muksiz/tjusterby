// The player's estate, a first generation Audi A4 Avant quattro (B5, 1996) in dark green, in the flat panels of the player's
// Supra (facets.js). +X forward, +Z right, built at its real size (4.48 m long, 1.73 m wide, 1.44 m over the roof rails). Built once
// on first use: the paint and trim are one mesh each and all four wheels share one geometry. It has no badges.
import { assembleCar, block, caliper, carMaterials, disc, plate, spokedWheel } from './playercar.js'
import { glasshouse, hull, panels, slab, wrap } from './facets.js'

export const AVANT_GREEN = 0x1f5c46
const paint = AVANT_GREEN, black = 0x0b0e12, gloss = 0x151a21, rubber = 0x22262b
const metal = 0xc4ccd2, glass = 0x1c252b, tyre = 0x141518, mesh = 0x454d55, bowl = 0xb9c3ca, shade = 0x17493a
// a circle's outline, eight-sided
const round = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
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
  on(parts, 'side', shade, .012, [-.93, .495], [.9, .495], [.9, .548], [-.93, .548])
  for (const x of [-.14, -.9]) parts.push(block(paint, x, .765, s * .862, .19, .032, .03), block(gloss, x, .742, s * .852, .17, .02, .014))
  parts.push(
    // mirrors on their feet, the rails along the roof on three feet each, the bumpers' lips
    block(gloss, .78, .955, s * .8, .07, .04, .1), block(paint, .74, 1.0, s * .895, .1, .115, .18), block(gloss, .688, 1.0, s * .895, .012, .095, .15),
    block(gloss, -.72, 1.452, s * .5, 1.9, .028, .032), ...[-1.62, -.72, .18].map(x => block(gloss, x, 1.425, s * .5, .11, .045, .04)),
    ...panels(slab(rubber, .17, .215, [[2.235, 0], [2.235, .42], [2.0, .74], [1.72, .8], [1.72, 0]]), s),
  )
  // Nose: a wide grille of fine mesh in a bright frame, and clear one-piece lamps out to the corners: a round lens and a
  // reflector beside it before a bright bowl, the indicator's glass at the corner. The low intake, and a slit on each side of it.
  on(parts, 'front', metal, .006, [0, .52], [.29, .52], [.335, .548], [.358, .655], [.34, .674], [0, .674])
  on(parts, 'front', black, .011, [0, .534], [.282, .534], [.319, .556], [.34, .65], [.33, .66], [0, .66])
  for (let i = 0; i < 9; i++) for (const d of [-1, 1]) { const x = .018 + i * .035, u = d * .017; on(parts, 'front', mesh, .014, [x - u - .003, .54], [x - u + .003, .54], [x + u + .003, .656], [x + u - .003, .656]) }
  for (const y of [.569, .598, .627]) on(parts, 'front', mesh, .0145, [0, y - .0025], [.3 + (y - .53) * .2, y - .0025], [.3 + (y - .53) * .2, y + .0025], [0, y + .0025])
  on(parts, 'front', gloss, .005, [.375, .55], [.392, .672], [.7, .67], [.75, .645], [.768, .563], [.72, .543])
  on(parts, 'front', bowl, .01, [.387, .56], [.402, .662], [.695, .66], [.74, .638], [.755, .57], [.715, .554])
  on(parts, 'front', 0xe3d3b2, .013, [.672, .565], [.672, .652], [.695, .652], [.732, .634], [.745, .574], [.713, .562])
  on(lamps, 'front', 0xffffff, .014, [.402, .57], [.413, .652], [.488, .652], [.488, .568])
  on(parts, 'front', gloss, .013, ...round(.575, .608, .05)); on(lamps, 'front', 0xffffff, .017, ...round(.575, .608, .038))
  on(parts, 'front', black, .006, [0, .245], [.37, .245], [.35, .372], [0, .372])
  on(parts, 'front', black, .006, [.45, .262], [.7, .29], [.695, .372], [.465, .372])
  for (const [a, b] of [[0, .345], [.47, .69]]) for (const y of [.292, .33]) on(parts, 'front', mesh, .01, [a, y - .003], [b, y - .003], [b, y + .003], [a, y + .003])

  // Tail: tall lamps from the bumper up to the window, red with a clear band across them, the tailgate's shut lines, a lip over
  // the plate's recess, and the bumper's three slits.
  on(parts, 'rear', gloss, .005, [.522, .598], [.505, .884], [.7, .892], [.768, .815], [.79, .598])
  on(lights, 'rear', 0xffffff, .011, [.519, .765], [.516, .872], [.695, .88], [.757, .809], [.764, .765])
  on(lights, 'rear', 0xffffff, .011, [.533, .609], [.527, .706], [.77, .706], [.778, .609])
  on(revLights, 'rear', 0xffffff, .012, [.526, .714], [.521, .757], [.7, .757], [.7, .714]); on(parts, 'rear', 0xdfe5e8, .012, [.704, .714], [.704, .757], [.765, .757], [.77, .714])
  for (const y of [.715, .757]) on(parts, 'rear', gloss, .0125, [.523, y - .003], [.767, y - .003], [.767, y + .003], [.523, y + .003])
  on(parts, 'rear', gloss, .005, [0, .588], [.515, .588], [.515, .596], [0, .596]); on(parts, 'rear', gloss, .005, [.492, .596], [.5, .596], [.494, .9], [.486, .9])
  on(parts, 'rear', shade, .005, [0, .64], [.3, .64], [.325, .79], [0, .79]); on(parts, 'rear', paint, .022, [0, .795], [.33, .795], [.33, .832], [0, .832])
  for (const [a, b] of [[0, .27], [.31, .62]]) on(parts, 'rear', black, .006, [a, .355], [b, .355], [b, .41], [a, .41])
  on(parts, 'rear', black, .006, [0, .25], [.62, .26], [.6, .3], [0, .3])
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
