// What the story keeps of Den försvunna kärnan (the board game of the data center's level, boardgame.js), and what GEM-1 remembers in it:
// pictures from cameras in the places the player has been, public/memories/<id>.webp (scripts/memoryart.js takes them). The
// player has always just left; in the last one they are still there. No DOM (tests/boardgame.test.js).
import { restoreGame } from '../world/boardgame/rules.js'

export const MEMORIES = [
  { id: 'hangmattan', camera: 'Hemma, vardagsrummet', text: 'Hängmattan gungar fortfarande.' },
  { id: 'datorn', camera: 'Hemma, skrivbordet', text: 'Skärmen lyser. Stolen är tom.' },
  { id: 'infarten', camera: 'Hemma, infarten', text: 'Motorhuven är varm.' },
  { id: 'halet', camera: 'Sköldvik, staketet', text: 'Någon har krupit genom hålet.' },
  { id: 'tunnorna', camera: 'Sköldvik, lager 5', text: 'Någon har fotograferat tunnorna.' },
  { id: 'baten', camera: 'Sköldvik, kajen', text: 'Någon har sett båten.' },
  { id: 'simhallen', camera: 'Borgå simhall', text: 'Vattnet har inte lagt sig.' },
  { id: 'stugan', camera: 'Emsalö, köket', text: 'Kaffet är varmt.' },
  { id: 'vagen', camera: 'E18', text: 'Någon körde för fort.' },
]
// the last one, which comes with the core brought out
export const LAST = { id: 'soffbordet', camera: 'Hemma, soffbordet', text: 'Där är du.' }
// one not seen yet, if there is any left; seen: the ids of those that have been
export function nextMemory(seen, rnd = Math.random) {
  const left = MEMORIES.filter(m => !seen.includes(m.id)), from = left.length ? left : MEMORIES
  return from[Math.floor(rnd() * from.length)]
}

// begun: the game has been sat down to; done: won once; told: the rules have been shown; won, played: how many games;
// seen: the memories found; game: the one going on (rules.js), or null
export const freshBoard = () => ({ begun: false, done: false, told: false, won: 0, played: 0, seen: [], game: null })
export function restoreBoard(k) {
  const B = freshBoard()
  if (!k || typeof k !== 'object') return B
  for (const q of ['begun', 'done', 'told']) B[q] = k[q] === true
  for (const q of ['won', 'played']) if (Number.isSafeInteger(k[q]) && k[q] > 0) B[q] = k[q]
  if (Array.isArray(k.seen)) B.seen = MEMORIES.map(m => m.id).filter(id => k.seen.includes(id))
  B.game = restoreGame(k.game)
  return B
}
