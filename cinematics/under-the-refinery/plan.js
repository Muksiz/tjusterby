// The ritual, the simhall builder's career and the journalist's file. Shared by main.js and the render tools.
export const duration = 117.4
export const cuts = {
  hood: 0, plants: 6, builder: 13, phone: 17, contract: 21,
  site: 25, credit: 28, hall: 31, rival: 34, rooms: 37,
  paper: 44, award: 49, applause: 53, network: 58,
  abyss: 64, upsidedown: 70, eye: 76,
  surveillance: 81, file: 89, sign: 93, home: 99, future: 103, reset: 106.4,
  promise: 108.4, company: 111.4,
}
// The dark in the hood has filled the picture, and the music begins.
export const black = 4.3
export const lines = [
  [107.6, 111.4, 'Vi skapar möjligheter.', true, 51],
  [111.4, 117.4, 'Näste', true, 51],
]
export const fade = t => t >= cuts.promise ? 0 : 1

// Wraith audition 1. It begins in the dark. Leave the eye silent and resume at 88.2 s in the recording.
export const mix = {
  start: black, resume: 88.2,
  music: [
    [black, .27], [10, .27], [12.96, .21], [13.7, .095], [17, .11], [20, .13],
    [25, .17], [42, .165], [50, .14], [58, .21], [64, .17], [74, .18], [82, .26],
    [88, .18], [93, .12], [96.5, .11], [99, .24], [106.4, .29], [111.4, .23], [113.4, .22],
  ],
  fades: [[0, 1], [cuts.eye - .7, 1], [cuts.eye, 0], [cuts.surveillance, 0],
    [cuts.surveillance + .75, 1], [duration - 3.5, 1], [duration - .1, 0]],
  effects: [
    [0, 1.35], [13, 1.35], [14, 1.85], [17, 1.85], [19, 1.3], [33, 1.3], [34, 1.6],
    [57, 1.6], [58, 1.25], [76, 1.25], [81, 1.65], [93, 1.7], [94, 2.1], [97, 2.1],
    [98, 1.55], [109.4, 1.55], [111.4, 1.25],
  ],
}
