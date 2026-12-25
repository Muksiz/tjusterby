// The player's second car, a Toyota GR Supra (A90) in baby blue with a double-bubble roof and ducktail, in the flat panels
// of the traffic's cars (facets.js) with a little more on it. +X forward, +Z right, built at its real size (4.38 m long,
// 1.85 m wide, 1.29 m tall). Built once on first use: the paint and trim are one mesh each and all four wheels share one geometry.
import { assembleCar, block, caliper, carMaterials, disc, plate, spokedWheel } from './playercar.js'
import { glasshouse, hull, panels, slab, wrap } from './facets.js'

const babyBlue = 0x72c5f4, black = 0x0b0e12, gloss = 0x151a21, carbon = 0x22262e
const metal = 0xc8d2dc, glass = 0x1b2229, tyre = 0x141518, caliperRed = 0xd4222a
const radius = .338, frontAxle = 1.28, rearAxle = -1.19, END = 2.19

// A low nose, a pinched waist, wide rear haunches and a tail that turns up into the ducktail.
const HULL = hull({
  paint: babyBlue, under: black, arches: [{ x: frontAxle, y: radius, r: .372 }, { x: rearAxle, y: radius, r: .372 }],
  sections: [
    { x: -END, bottom: .2, low: .8, waist: [.7, .85], shoulder: [.88, .8], top: [1, .66], crown: .02, ends: { flat: .5, mid: .7, back: .2, lean: -.02 } },
    { x: -1.92, bottom: .17, low: .9, waist: [.74, .93], shoulder: [.88, .87], top: [.95, .7], crown: .02 },
    { x: -1.63, bottom: .15, low: .92, waist: [.76, .95], shoulder: [.89, .885], top: [.94, .72], crown: .02 },
    { x: -.75, bottom: .135, low: .92, waist: [.76, .94], shoulder: [.85, .87], top: [.89, .72], crown: .02 },
    { x: -.5, bottom: .135, low: .885, waist: [.72, .87], shoulder: [.815, .835], top: [.865, .72], crown: .02 },
    { x: .72, bottom: .135, low: .89, waist: [.72, .885], shoulder: [.81, .84], top: [.86, .72], crown: .02 },
    { x: .84, bottom: .135, low: .91, waist: [.74, .915], shoulder: [.82, .86], top: [.865, .72], crown: .03 },
    { x: 1.72, bottom: .145, low: .9, waist: [.71, .905], shoulder: [.76, .85], top: [.8, .68], crown: .02 },
    { x: END, bottom: .17, low: .8, waist: [.52, .81], shoulder: [.62, .76], top: [.67, .6], crown: .02, ends: { flat: .36, mid: .46, back: .34, lean: .1 } },
  ],
})

// The fastback glasshouse, narrower towards the tail, so the haunches stand out.
const CABIN = glasshouse({
  paint: babyBlue, bubble: .025,
  stations: [
    { x: -1.95, y: .95, z: .6, foot: [.84, .62], over: glass },
    { x: -.9, y: 1.215, z: .6, foot: [.82, .79], over: babyBlue },
    { x: -.35, y: 1.265, z: .615, foot: [.8, .825], over: babyBlue },
    { x: .12, y: 1.235, z: .63, foot: [.8, .825], over: glass },
    { x: .88, y: .85, z: .8, foot: [.8, .81], over: glass },
  ],
})

const EXHAUST = .56, EXHAUST_Y = .25

function sides(parts, lamps, lights, revLights, s) {
  const on = (list, from, c, lift, ...outline) => list.push(...panels(wrap(c, from === 'window' ? CABIN : HULL, from === 'window' ? 'side' : from, lift, outline), s))
  parts.push(...panels(HULL, s), ...panels(CABIN, s))
  // one long side window, its rear corner pane behind a pillar
  on(parts, 'window', glass, .006, [-.62, .9], [.68, .885], [.12, 1.17], [-.35, 1.205], [-.62, 1.185])
  on(parts, 'window', glass, .006, [-1.22, .945], [-.7, .905], [-.7, 1.175], [-.88, 1.155])
  // the door's shut lines and handle, the scoop behind it and the vent in the front wing
  for (const x of [-.5, .72]) on(parts, 'side', gloss, .004, [x - .005, .2], [x + .005, .2], [x + .005, .84], [x - .005, .84])
  on(parts, 'side', black, .006, [-.74, .36], [-.6, .36], [-.6, .7], [-.74, .74])
  on(parts, 'side', black, .006, [.8, .56], [.84, .56], [.86, .74], [.82, .74])
  parts.push(
    block(black, -.36, .765, s * .866, .17, .035, .02),
    // skirts, and square mirrors on short feet
    block(carbon, .05, .15, s * .865, 1.56, .06, .09),
    block(gloss, .6, .9, s * .84, .07, .05, .12),
    block(gloss, .57, .965, s * .93, .13, .1, .17),
    // the splitter, as the nose above it
    ...panels(slab(carbon, .125, .175, [[2.2, 0], [2.2, .38], [1.9, .83], [1.74, .86], [1.74, 0]]), s),
  )

  // Nose: slanted dark lamps with a bright strip, the wide mouth and the two outer intakes.
  on(parts, 'front', gloss, .006, [.4, .5], [.52, .6], [.83, .67], [.87, .55], [.7, .5])
  on(lamps, 'front', 0xffffff, .012, [.52, .53], [.56, .565], [.82, .625], [.83, .585], [.7, .54])
  on(parts, 'front', black, .006, [0, .19], [.33, .19], [.31, .42], [0, .42])
  on(parts, 'front', black, .006, [.42, .19], [.78, .22], [.76, .43], [.44, .4])
  on(parts, 'front', carbon, .012, [.43, .285], [.77, .31], [.77, .335], [.43, .31])

  // Tail: dark wraparound lamps with one red strip, and the black diffuser with a round pipe on each side.
  on(parts, 'rear', gloss, .006, [.3, .82], [.36, .74], [.9, .72], [.92, .82], [.8, .85], [.36, .85])
  on(lights, 'rear', 0xffffff, .012, [.37, .785], [.86, .77], [.88, .815], [.38, .82])
  on(parts, 'rear', black, .006, [0, .2], [.76, .2], [.72, .34], [.6, .4], [.26, .4], [.2, .36], [0, .36])
  on(parts, 'rear', black, .006, [.76, .44], [.84, .44], [.85, .66], [.78, .66])
  parts.push(
    disc(metal, -2.155, EXHAUST_Y, s * EXHAUST, .072, .06, Math.PI / 2),
    disc(black, -2.182, EXHAUST_Y, s * EXHAUST, .052, .012, Math.PI / 2),
  )
}

// (what plate() needs: reading TJ-090, Tjusterby A90)
const PLATE = { h: .118, w: .48, band: .048, at: .215, row: .029, line: .014, first: -.158, step: .062, col: .017 }
let _mats = null

export function supraCar() {
  const parts = [
    // underbody, and the walls inside the wheel arches
    block(black, 0, .38, 0, 3.9, .44, 1.14),
    ...[frontAxle, rearAxle].map(x => block(black, x, .52, 0, .8, .42, 1.02)),
    // plain oval badges, the small red GR one and the rain light in the diffuser
    disc(metal, END - .035, .565, 0, .05, .012, Math.PI / 2).scale(1, 1, 1.35),
    disc(metal, -END - .012, .93, 0, .045, .012, Math.PI / 2).scale(1, 1, 1.35),
    block(caliperRed, -END - .004, .6, .42, .008, .035, .08),
    block(0x9a1023, -END - .008, .31, 0, .008, .06, .1),
  ]
  plate(parts, -END - .004, .6, -1, '090', PLATE)
  plate(parts, END + .012, .36, 1, '090', PLATE)
  return assembleCar({
    parts, paint: babyBlue, cut: .25, M: _mats ??= carMaterials(), caliper: caliper(caliperRed, .17),
    wheel: spokedWheel(radius, .25, { tyre, dish: gloss, metal, hub: [disc(gloss, 0, 0, .125, .05, .04)] }),
    sides(parts, lamps, lights, revLights, s) {
      sides(parts, lamps, lights, revLights, s)
      if (s > 0) revLights.push(block(0xffffff, -END - .01, .245, 0, .008, .035, .1))
    },
    radius, axles: [[frontAxle, .785], [rearAxle, .81]], tips: { at: [EXHAUST], x: -2.195, y: EXHAUST_Y },
    beams: [2.02, .56, .68, false, 2.18, true], halfLen: END, roofY: 1.08,
  })
}
