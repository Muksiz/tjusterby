// Industrial Disease, measured at 0.802 seconds per beat. Snap each cut to the closest held cel.
export const offset = 0.56
export const beat = i => Math.round(i * 0.802 * 12) / 12
export const cuts = {
  card: 0,
  pump: beat(4),
  rail: beat(9),
  tanks: beat(14),
  basin: beat(18),
  portals: beat(21),
  view: beat(25),
  lift: beat(28),
  sign: beat(37),
  start: beat(43),
  listen: beat(52),
  gauge: beat(62),
  lamps: beat(66),
  cargo: beat(71),
  opening: beat(79),
  speech: beat(83),
  ribbon: beat(88),
  fire: beat(92),
  plan: beat(98),
  drip: beat(103),
  book: beat(107),
  end: beat(122),
}
export const duration = 101.5
export const title = ['NÄSTE INFORMERAR', 'Nr 2: Nya delen']
export const close = ['Näste. Alltid nytt.', 'Arkivet 1975 — 2 av 8']
export const captions = [
  [71, 74, 'Tankfartyget lossar råolja i Sköldvik.'],
  [74, 79, 'Här raffinerar vi råoljan till bensin och diesel.'],
  [9, 14, 'Ett raffinaderi består av rör. Här är de första.'],
  [28, 33, 'Håll avstånd. Håll andan.'],
  [52, 55, 'Ljud i rören är normalt.'],
  [55, 57.5, 'Vad vill den ha?'],
  [57.5, 60, 'Det som blir över.'],
  [60, 62, 'Det kan vi väl lova.'],
]
export const labels = ['NYA DELEN', 'START 1965', 'START 1965 (hösten)', 'START 1966', '10 APRIL 1966', 'INVIGNING, 19 SEPTEMBER 1966']
export const ledger = [
  '§2. Nya delen är klar.',
  'Det som blir över:',
  'ett fat.',
  'Ställs här så länge.',
  'Personalkommitté',
  'bildad.',
  'Kakansvarig: vald.',
  'Pressansvarig:',
  'behövs inte.',
]
export const cargo = ['RÅOLJA', 'BENSIN', 'DIESEL']
