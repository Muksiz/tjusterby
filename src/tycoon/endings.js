// The endings the player has reached, over all games (a new game replaces the save, so they are kept apart from it:
// main.js), and the secret film that reaching every one of them unlocks. No DOM here.
export const ENDINGS = [
  { id: 'flyg', n: 'Flygplatsen' },
  { id: 'fangelse', n: 'Fängelset' },
  { id: 'albert', n: 'Albert' },
]
// the secret film, a path under public/, or null while there is none: the end screens then promise nothing
export const SECRET_FILM = null

// the ending a game has come to, or null while it goes on (Albert's sets S.jailed too)
export const endingOf = S => S.won ? 'flyg' : S.albert ? 'albert' : S.jailed ? 'fangelse' : null
// what was stored, whatever it holds, as a list of known endings in ENDINGS' order
export const readEndings = v => ENDINGS.map(e => e.id).filter(id => Array.isArray(v) && v.includes(id))
// the list with S's ending added
export const addEnding = (list, S) => readEndings([...readEndings(list), endingOf(S)])
export const allEndings = list => readEndings(list).length === ENDINGS.length
