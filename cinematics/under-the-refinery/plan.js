// The ritual, the driver's career and the journalist's file. Shared by main.js and the render tools.
export const duration = 124
export const cuts = {
  hood: 0, chambers: 5, chosen: 12, driver: 18, phone: 22, contract: 26,
  alone: 30, credit: 33, five: 36, zoning: 39, rival: 42, fleet: 45,
  paper: 49, award: 54, applause: 58, network: 63,
  abyss: 69, upsidedown: 75, eye: 81,
  surveillance: 86, file: 94, sign: 98, home: 104, future: 108, reset: 113,
  promise: 115, company: 118,
}
export const lines = [
  [114.2, 118, 'Vi öppnar dörrarna.', true, 51],
  [118, 124, 'NÄSTE', 'Vi tror på entreprenörskap.'],
]
export const fade = t => t >= cuts.promise ? 0 : 1

// Wraith audition 1. Leave the eye silent and resume at 88.2 s in the recording.
export const mix = {
  start: 1.4, resume: 88.2,
  music: [
    [1.4, 0], [2, .27], [15, .27], [17.96, .21], [18.7, .095], [22, .11], [25, .13],
    [30, .17], [47, .165], [55, .14], [63, .21], [69, .17], [79, .18], [87, .26],
    [93, .18], [98, .12], [101.5, .11], [104, .24], [113, .29], [118, .23], [120, .22],
  ],
  fades: [[0, 1], [cuts.eye - .7, 1], [cuts.eye, 0], [cuts.surveillance, 0],
    [cuts.surveillance + .75, 1], [duration - 3.5, 1], [duration - .1, 0]],
  effects: [
    [0, 1.35], [18, 1.35], [19, 1.85], [22, 1.85], [24, 1.3], [41, 1.3], [42, 1.6],
    [62, 1.6], [63, 1.25], [81, 1.25], [86, 1.65], [98, 1.7], [99, 2.1], [102, 2.1],
    [103, 1.55], [116, 1.55], [118, 1.25],
  ],
}
