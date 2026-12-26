// Opening and forest clearance. Strong attacks in the local FLAC, snapped to the nearest drawing.
export const offset = 24.76
const cue = seconds => Math.round((seconds - offset) * 12) / 12
export const forest = cue(27.39),
  map = cue(31.23),
  impact = cue(33.14),
  duration = 54
export const lines = [
  [0, forest, 'NÄSTE INFORMERAR', 'Nr 1: Farleden'],
  [forest, map, 'SKÖLDVIK, 1963'],
  [map, 11, 'Ett raffinaderi behöver en hamn.'],
  [impact, 11, 'OLJERAFFINADERI'],
]
export const ledger = ['§1. Farleden är utmärkt.', 'Bygget börjar.']
// Local pulse shifts from 107 to 113 and back toward 109 BPM.
export const cuts = {
  card: 0,
  view: forest,
  stamp: map,
  survey: 11,
  channel: 16.75,
  rope: 24.42,
  clearing: 33.92,
  foundation: 43.33,
  book: 46.58,
  end: 51,
}
export const falls = [58.7, 59.25, 59.81, 60.36, 60.89, 61.44, 61.98, 62.51, 63.11, 63.64].map(cue)
export const speech = [
  [14, 16.75, 'Får stå.'],
  [16.75, 20.5, 'Råoljan ska komma med tankfartyg.'],
  [20.5, 24.42, 'Därför lodar vi farleden.'],
  [25, 28.25, 'Hur djupt är det?'],
  [30, 33, 'Djupt nog.'],
  [34, 38, 'Några träd får ge vika.'],
]
export const depth = ['FARLED', 'DJUP', 'GODKÄND']
export const close = ['Näste. Vi bygger för evigt.', 'Arkivet 1975 — 1 av 8']
