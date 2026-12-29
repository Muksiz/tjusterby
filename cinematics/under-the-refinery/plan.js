// The ritual, the simhall builder's career and the journalist's file. Shared by main.js and the render tools.
// Wraith's pulse lands at 0.18 s and every half second thereafter. The first big lift at 48.18 reveals the audience.
export const black = 4.3
export const cuts = {
  hood: 0, plants: 5.5, precedent: 10.5, builder: 14.5, phone: 18,
  rival: 21.5, contract: 25.5, credit: 28.5, site: 31.5, hall: 34.5, rooms: 37.5,
  paper: 43.5, award: 48.5, applause: 52.5, network: 56.5,
  abyss: 62.5, upsidedown: 66.5, eye: 70.5,
  surveillance: 75, car: 77, fence: 79, file: 82, sign: 86,
  home: 91, future: 93, refinery: 95, reset: 97, promise: 100, company: 103,
}
export const duration = 107
export const lines = [
  [cuts.promise, cuts.company, 'Vi skapar möjligheter.', true, 51],
  [cuts.company, duration, 'Näste', true, 51],
]
export const fade = t => t >= cuts.promise ? 0 : 1

// Physical contacts, in seconds from their cuts. Picture and Foley share these.
export const action = { ring: .5, hangUp: 2, shred: 2, feed: 1.65, stamp: 1, pen: .75, stroke: 2.25 }

// Leave the open eye silent. Pick up just before the quieter phrase at 88.18 s,
// bringing the swell at 104.18 to the house, then pull away for the same telephone.
export const mix = {
  start: black, resume: 88.16,
  music: [
    [black, .32], [5.5, .39], [9.5, .38], [11, .23], [13.5, .23], [15, .12],
    [18, .135], [20.5, .14], [21.5, .093], [23.5, .08], [25.5, .135],
    [28.5, .14], [31.5, .16], [37.5, .19], [42.5, .2], [44, .145],
    [48.5, .124], [51.5, .105], [52.5, .188], [56.5, .215], [62.5, .24], [70.5, .26],
    [75, .155], [79, .159], [82, .13], [86, .075], [89, .068], [91, .27],
    [93, .32], [95, .34], [96.5, .32], [97.45, .039], [99.4, .039],
    [100.5, .19], [103, .22], [104, .19],
  ],
  fades: [[0, 1], [cuts.eye - .13, 1], [cuts.eye, 0], [cuts.surveillance, 0],
    [cuts.surveillance + .32, 1], [duration - 3, 1], [duration - .12, 0]],
}
