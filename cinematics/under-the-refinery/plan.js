// The ritual, the driver's career and the journalist's file. Shared by main.js and the render tools.
export const duration = 128
export const cuts = {
  hood: 0, chambers: 5, chosen: 12, driver: 18, phone: 22, contract: 26,
  alone: 30, credit: 33, five: 36, zoning: 39, rival: 42, fleet: 45,
  paper: 49, award: 54, applause: 58, register: 63, network: 67,
  abyss: 73, upsidedown: 79, eye: 85,
  surveillance: 90, file: 98, sign: 102, home: 108, future: 112, reset: 117,
  promise: 119, company: 122,
}
export const lines = [
  [5.4, 9.5, 'NÄSTE INFORMERAR', 'Nr 8: Så blir man magnat'],
  [12, 17, '1974', 'date'],
  [36, 39, '1976', 'date'],
  [45, 49, '1984', 'date'],
  [118.2, 122, 'Vi öppnar dörrarna.', 'Du sköter affärerna.'],
  [122, 128, 'NÄSTE', 'Vi tror på företagsamhet.'],
  [125, 128, 'Sedan 1966.', 'speech'],
]
export const fade = t => t >= cuts.promise ? 0 : 1
