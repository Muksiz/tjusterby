// The keys to the control building, in the first mission (docs/story-mode.md): they hang in the old office in the refinery's old
// part, and whoever has them unlocks the building's only door. Rolf, the guard at the main gate, tells where they are, or, to
// whoever has them, where to go with them. The rules, kept in the mission's own state (naste.js: keys); keysworld.js draws
// them, world/oil/oilkeys.js is the place. No DOM, no three.js (tests/controlkeys.test.js).
import { HUSSE, isHome } from './bensa.js'
import { KEYS_AT, UNLOCKS } from '../world/oil/oilkeys.js'

// har: the player has them; oppen: the door stands open, for good. null: they hang on their hook
export const KEYS = ['har', 'oppen']
export const isOpen = M => M.done || !!M.cult || !!M.end || M.keys === 'oppen'
export const hasKeys = M => isOpen(M) || M.keys === 'har'
export const KEYS_LINES = {
  glomde: [HUSSE, 'Vill du in i kontrollhuset? Nycklarna glömde jag i gamla kontoret, längst in i gamla delen. På en krok, tror jag.'],
  sjalv: [HUSSE, 'Jag får inte lämna porten. Hämta dem och lås upp själv. Och släck efter dig.'],
  har: [HUSSE, 'Du har ju redan nycklarna till kontrollhuset. Gå dit och titta, det är precis runt hörnet.'],
}
// what to do now, as Dagbok says it, once Bensa is home
export const keysGoal = M => hasKeys(M) ? 'Lås upp kontrollhuset' : 'Hämta nycklarna i gamla kontoret, längst in i gamla delen'

// THANKS: how long his thanks for the cat stand before he goes on (s); SAYS: how long each thing he says does
export const THANKS = 5.5, SAYS = 7
// M: the mission's kept state. on(what): told as it happens: a key of KEYS_LINES, 'tog' (off their hook), 'last' (the door is unlocked)
export function createKeys(M, on = () => {}) {
  let left = [], t = 0
  const words = () => hasKeys(M) ? ['har'] : ['glomde', 'sjalv']
  return {
    get telling() { return left.length > 0 || t > 0 },
    // may he be asked
    get may() { return isHome(M) && !isOpen(M) && !this.telling },
    ask() { if (!this.may) return false; left = words(); t = 0; return true },
    // the cat has been given back: he goes on to the keys by himself
    thank() { left = ['efter']; t = THANKS },
    take() { if (hasKeys(M)) return false; M.keys = 'har'; on('tog'); return true },
    unlock() { if (isOpen(M) || !hasKeys(M)) return false; M.keys = 'oppen'; on('last'); return true },
    step(dt) {
      t = Math.max(0, t - dt)
      if (t || !left.length) return
      if (left[0] === 'efter') left = isOpen(M) ? [] : words()
      if (left.length) { t = SAYS; on(left.shift()) }
    },
  }
}

// ---------- the way there ----------
// where the player goes next once Bensa is home: { x, z, y (null: whatever is stood on there), r }, and what the place is called
export function keysAt(M) {
  if (hasKeys(M)) return { goal: { x: UNLOCKS.x, z: UNLOCKS.z, y: null, r: .8 }, place: 'Kontrollbyggnaden' }
  return { goal: { x: KEYS_AT.x, z: KEYS_AT.z - .8, y: null, r: .5 }, place: 'Gamla delen' }
}
