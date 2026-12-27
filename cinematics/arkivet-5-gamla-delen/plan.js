// Retain the former gallery interval and its audio cue. Film 5 is one uninterrupted exposure.
const beat = 60 / 96.1
export const duration = Math.round(58 * beat * 30) / 30
export const offset = 20.2 + 58 * beat
export const cuts = { gallery: 0 }
export const lines = []
export const impact = 65.35 - 58 * beat
export const mix = { hits: [impact], level: .26, fadeSeconds: 2 }
