// Happy Nation. Hold the gallery for 58 beats while the party recedes.
export const offset = 20.2,
  beat = i => (i * 60) / 96.1,
  duration = 85
export const cuts = {
  tower: 0,
  feed: beat(8),
  cake: beat(14),
  cheers: beat(18),
  jobs: beat(23),
  watch: beat(32),
  pumps: beat(38),
  shelf: beat(44),
  lamp: beat(48),
  lock: beat(52),
  gallery: beat(58),
  cup: beat(116),
  book: 79,
}
export const mix = { distant: beat(38), hits: [beat(40), beat(42), beat(49), beat(53), 65.35], fadeSeconds: 3 }
export const lines = [
  [0, 3.8, 'NÄSTE INFORMERAR', 'Nr 5  ·  Framtiden är här'],
  [4, 14, '1972', 'date'],
  [5, 8.6, 'Från destillationen till den nya krackern.'],
  [11.3, 14.2, 'Större. Högre. Mer.'],
  [14.45, 17.4, 'Bostad. Lånegaranti. Stuga i Lappland.'],
  [17.5, 20, 'Hos oss finns plats för alla. Även för bilen.'],
  [20.3, 23.6, 'Tack för de här åren.'],
  [36.3, 39, '1973', 'date'],
  [46, 48, '1987', 'date'],
  [55, 57, '2000', 'date'],
  [69, 72, 'I DAG', 'date'],
]
