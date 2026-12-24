// How many of each fleet the map draws at most in normal play, however many the player owns (the rest are counted, not
// drawn). The buses: one per line (vehicles.js, infra.routes.buss). Debug mode's stress test (vehicles.setStress) lets the
// map draw up to STRESS_MAX times as many, and as many more road cars, to see how the traffic copes.
// DOM-free: game.js reads the dump trucks' (Jokerit's sticker must be on one the map draws), vehicles.js all of them.
export const MAP_CAP = { traktor: 8, lastbil: 5, dumper: 8, sopbil: 4, tag: 4 }
export const STRESS_MAX = 3
// How many of the trains the map draws run as freight while Neste has n of the player's own lent (game.js busyTrains):
// n, as many as it draws; but a contract never takes every train, so while some still carry passengers one drawn train
// at least stays a passenger train
export const freightShown = (n, own) => {
  const drawn = Math.min(own, MAP_CAP.tag)
  return Math.max(0, Math.min(n, n < own ? drawn - 1 : drawn))
}
