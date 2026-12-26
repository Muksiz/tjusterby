// Vortex locks to 105 BPM. Enter on the quieter phrase, reach full level on the first ladder.
export const offset = 18.064,
  beat = i => (i * 4) / 7
export const cuts = {
  works: 0,
  list: beat(18),
  light: beat(24),
  ladder: beat(30),
  down: beat(36),
  lift: beat(40),
  rungs: beat(46),
  second: beat(51),
  last: beat(57),
  party: beat(64),
  north: beat(79),
  south: beat(84),
  book: beat(93),
  end: beat(102),
}
export const duration = 62
export const text = [
  [0, 5, 'NÄSTE INFORMERAR', 'Nr 3: Säkerhet på höjd'],
  [5, 9, '1968'],
  [10, 17, 'Nu kan vi destillera mer råolja.'],
  [24, 30, 'Finns det ingen ruta, finns det inget problem.'],
  [67, 72, 'Är det här tillåtet?'],
  [72, 78, 'Det finns ingen ruta för det.'],
  [79, 84, 'Behövs de inte?'],
  [85, 92, 'Inte lika mycket.'],
  [102, 108.5, 'Näste. Håll i räcket.', 'Arkivet 1975 — 3 av 8'],
]
export const checklist = ['NATTVAKT', 'Grind: låst', 'Dörr: låst', 'Kaffe']
export const entry = ['§3. Nytt torn i drift.', 'Nästa blir högre.']
