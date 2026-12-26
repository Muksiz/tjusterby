// Africa, take the phrase 44.27 seconds in. One travelling splash per beat.
export const offset = 44.27,
  beat = i => (i * 60) / 92.4,
  duration = 65
export const cuts = {
  berth: 0,
  gate: beat(6),
  yard: beat(10),
  buoy: beat(16),
  chart: beat(22),
  dawn: beat(31),
  cover: beat(36),
  line: beat(40),
  masks: beat(50),
  leave: beat(58),
  rail: beat(62),
  pat: beat(68),
  last: beat(74),
  deep: beat(77),
  bottom: 55,
  return: 59,
  book: 61,
}
export const mix = { stop: 54, fadeSeconds: 8, hits: [45, 45.55, 46.6] }
export const lines = [
  [0, 3.35, 'NÄSTE INFORMERAR', 'Nr 4  ·  Vart tar det vägen?'],
  [3.9, 6.45, 'Råolja in. Bensin och diesel ut.'],
  [6.55, 10.35, 'Allt som blir över måste vara någonstans.'],
  [11, 14, 'Någon annanstans, till exempel.'],
  [17, 20, 'Här syns det inte.'],
  [20.15, 23.35, 'UTANFÖR AFRIKA, 1970', 'date'],
  [32.6, 34.9, 'Är det farligt?'],
  [35.3, 37.5, 'Nej, nej.'],
  [62.8, 65, 'Näste. Havet är stort.'],
]
