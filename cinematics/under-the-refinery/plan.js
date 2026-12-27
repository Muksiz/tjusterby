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
  [114.2, 118, 'Vi öppnar dörrarna.', 'Du sköter affärerna.'],
  [118, 124, 'NÄSTE', 'Vi tror på entreprenörskap.'],
  [121, 124, 'Sedan 1966.', 'speech'],
]
export const fade = t => t >= cuts.promise ? 0 : 1
