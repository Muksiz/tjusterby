// How Googol's technicians play Den försvunna kärnan: to the nearest tile, and once there is a way to win, out. Reads only what
// anybody at the table sees: never what lies under a tile. No DOM, no three.js (tests/boardgame.test.js).
import { EXITS, stepsTo } from './board.js'
import { LIFT, PIPE, TURN, choices, current } from './rules.js'

const wins = (G, p) => p.core || p.card && G.found
// G: the game (rules.js), at the turn of the one to choose. Returns one of its choices()
export function pick(G) {
  const p = current(G), all = choices(G), by = what => all.find(c => c.do === what)
  const out = wins(G, p), far = stepsTo(out ? EXITS : Object.keys(G.tiles), p.power >= PIPE)
  if (G.phase === 'start') {
    if (!out && G.tiles[p.at]) return (G.turn ? null : by("pay")) ?? by("luck")
    // (the lift, once it is a good deal shorter)
    const lift = all.filter(c => c.do === 'lift').sort((a, b) => far[a.to] - far[b.to])[0]
    if (lift && (out || p.power > LIFT + TURN) && far[lift.to] + 4 < far[p.at]) return lift
    return by('roll')
  }
  if (G.phase === 'tile') return !out && (!G.turn && by("pay")) || by("leave")
  // (as near as one gets, and cheapest. Whoever can't pay for the tile keeps what there is)
  const cost = c => (far[c.to] ?? 99) + c.fee * (out ? .1 : p.power - c.fee < TURN ? 3 : 1)
  return all.reduce((a, b) => cost(b) < cost(a) ? b : a)
}
