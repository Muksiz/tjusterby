// How many of each fleet the map draws at most in normal play, however many the player owns (the rest are counted, not
// drawn). The buses: one per line (vehicles.js, infra.routes.buss). Debug mode's stress test (vehicles.setStress) lets the
// map draw up to STRESS_MAX times as many, and as many more road cars, to see how the traffic copes.
// DOM-free: game.js reads the dump trucks' (Jokerit's sticker must be on one the map draws), vehicles.js all of them.
export const MAP_CAP = { traktor: 8, lastbil: 5, dumper: 8, sopbil: 4, tag: 4 }
export const STRESS_MAX = 3
