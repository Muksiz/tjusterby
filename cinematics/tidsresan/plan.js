// The cut of Tidsresan. Times in seconds; the shots change on the song's beat.
const beat = 60 / 96.1
const at = beats => Math.round(beats * beat * 30) / 30
export const duration = at(96)
// The column still lands on the song's 85.55 s, as it did in the longer film of the old yard
export const offset = 20.2 + 28 * beat
export const impact = 65.35 - 28 * beat
// skog: the old yard is built. hamn: jetty and tanker. torn: the north line. cisterner: the tank farm. slitage: the old yard
// wears. lager: warehouse 5 and the skybridge. kontroll: the south line, the control building and the gate.
// forfall: the old yard is given up. idag: all of it
export const cuts = {
  skog: 0, hamn: at(13), torn: at(22), cisterner: at(33), slitage: at(42), lager: at(50), kontroll: at(57), forfall: at(66), idag: at(88),
}
// The only words: which year it is, over the first moments of a shot. The pump house stands silent since 1987 in the game
const year = (from, text, to = from + 2.4) => [from, to, text, 'date']
export const lines = [
  year(.5, '1963', 3.2),
  year(cuts.hamn + .2, '1965'),
  year(cuts.torn + .2, '1966'),
  year(cuts.cisterner + .2, '1969'),
  year(cuts.slitage + .2, '1972'),
  year(cuts.lager + .2, '1974'),
  year(cuts.kontroll + .2, '1978'),
  year(cuts.forfall + .2, '1987', cuts.forfall + 2.8),
  year(impact - 1.6, '2005', impact + 1.4),
  year(cuts.idag + .4, 'Idag', duration - 1.4),
]
export const mix = { hits: [impact], level: .5, fadeSeconds: 2.4 }
