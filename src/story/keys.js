// The keys to the control building, in the first mission (docs/story-mode.md): the guard at the main gate, home with whom Bensa
// has come, would open it, but has forgotten his keys in the old part and can't leave his post for so long. The player finds them on
// their hook in the old office there, and as they are taken the film about how the refinery was built and the old part grew old
// is shown. With them he walks along to the building, close by, and unlocks it: its only door. The rules, kept in the mission's own
// state (naste.js: keys); keysworld.js draws them, world/oil/oilkeys.js is the place. No DOM, no three.js (tests/controlkeys.test.js).
import { HUSSE, isHome } from './bensa.js'
import { createGuide } from './tipster.js'
import { OWNER } from '../world/oil/oilbensa.js'
import { CONTROL_DOOR, KEYS_AT, UNLOCKS } from '../world/oil/oilkeys.js'

const { hypot, min } = Math

// leta: he has asked the player to look for them; har: the player has them; folj: he is on his way to the door with them;
// oppen: it stands open, for good. null: not asked yet
export const KEYS = ['leta', 'har', 'folj', 'oppen']
export const isOpen = M => M.done || !!M.cult || M.keys === 'oppen'
export const hasKeys = M => isOpen(M) || M.keys === 'har' || M.keys === 'folj'
export const KEYS_LINES = {
  nycklar: [HUSSE, 'Kontrollrummet? Visst kan jag öppna det. Om jag bara hade nycklarna.'],
  glomde: [HUSSE, 'Jag glömde dem i gamla delen. På kroken i gamla kontoret, tror jag. Eller så var det 1998.'],
  porten: [HUSSE, 'Jag får inte lämna porten så länge. Kan du gå och titta?'],
  inga: [HUSSE, 'Inga nycklar än? Gamla kontoret ligger längst in i skogen, bortom pumphuset.'],
  hittade: [HUSSE, 'Där är de! Kom, så låser jag upp. Det är ju bara runt hörnet.'],
  oppen: [HUSSE, 'Varsågod. Släck efter dig.'],
}
// what to do now, as Dagbok says it
export const KEYS_GOALS = {
  null: 'Loggboken finns i kontrollrummet. Fråga Rolf vid huvudporten om han kan öppna', leta: 'Leta efter Rolfs nycklar i gamla kontoret, längst in i gamla delen',
  har: 'Ge Rolf vid huvudporten hans nycklar', folj: 'Följ Rolf till kontrollhuset',
}
export const keysGoal = M => KEYS_GOALS[M.keys]

// ASKS: when he says each thing after being asked (s); TOLD: and how long the last of them stands; FILM: how long after the keys are off
// their hook the film begins; SOON: how near them it is fetched; NEAR, AWAY: how near he asks after them, once the player has been so far off
export const ASKS = [[0, 'nycklar'], [5, 'glomde'], [11.5, 'porten']], TOLD = 5, FILM = 1.2, SOON = 45, NEAR = 4.5, AWAY = 25
// UNLOCKING: how long he is at the lock; STAYS: how long he stands there after, before he walks back (s)
export const UNLOCKING = 1.6, STAYS = 3
// M: the mission's kept state. reel: the film's (reel.js), or null. on(what): told as it happens: a key of KEYS_LINES, 'tog' (off their
// hook), 'gar' (he gets up), 'laser' (the key is in the lock), 'hemma' (he is back in his chair)
export function createKeys(M, reel = null, on = () => {}) {
  let telling = -1, taken = -1, away = false, guide = null, back = null, way = null, unlocking = -1, stays = 0
  const K = {
    // where he walks, or null while he sits; and how far he has come with the lock, 0..1 (0: not there)
    get guide() { return back ?? guide }, get lock() { return unlocking < 0 ? 0 : min(1, unlocking / UNLOCKING) },
    get telling() { return telling >= 0 }, get busy() { return taken >= 0 },
    // the way from his chair to the door (footway.js waySteps' points), once it is found
    get way() { return way }, set way(points) { way = points },
    // may he be asked; over: Bensa is home, and what comes with it is over
    may: over => over && isHome(M) && !isOpen(M) && !M.keys,
    ask() { if (M.keys || isOpen(M)) return false; M.keys = 'leta'; telling = 0; on(ASKS[0][1]); return true },
    take() { if (M.keys !== 'leta') return false; M.keys = 'har'; telling = -1; taken = 0; on('tog'); return true },
    // (he can't set out before the way is found)
    give() { if (M.keys !== 'har' || !way) return false; M.keys = 'folj'; guide = createGuide(way); on('hittade'); on('gar'); return true },
    // me: the player's feet
    step(dt, me) {
      const d = hypot(me.x - OWNER.x, me.z - OWNER.z)
      if (telling >= 0) { const was = telling; telling += dt; for (const [at, what] of ASKS) if (was < at && telling >= at) on(what); if (telling > ASKS.at(-1)[0] + TOLD) telling = -1 }
      if (M.keys === 'leta') {
        if (d > AWAY) away = true; else if (away && d < NEAR && telling < 0) { away = false; on('inga') }
        reel?.near(hypot(me.x - KEYS_AT.x, me.z - KEYS_AT.z), SOON)
      }
      if (taken >= 0 && (taken += dt) >= FILM) { taken = -1; reel?.start() }
      if (M.keys === 'folj') {
        // (gone on with half way: from the place nearest the player)
        if (!guide) { if (!way) return; guide = createGuide(way, me); on('gar') }
        if (!guide.there) return guide.step(dt, me)
        if (unlocking < 0) { unlocking = 0; on('laser') }
        if ((unlocking += dt) < UNLOCKING) return
        M.keys = 'oppen'; stays = STAYS; on('oppen')
      } else if (guide && !back) { unlocking = -1; guide.look(me, dt); if ((stays -= dt) <= 0) back = createGuide([...way].reverse()) } else if (back) {
        // (nobody is waited for on the way back)
        back.step(dt, back); if (back.there) { guide = back = null; on('hemma') }
      }
    },
  }
  return K
}

// ---------- the way there ----------
// where the player goes next: { x, z, y (null: whatever is stood on there), r }, and what the place is called
export function keysAt(M) {
  if (M.keys === 'leta') return { goal: { x: KEYS_AT.x, z: KEYS_AT.z - .8, y: null, r: .5 }, place: 'Gamla delen' }
  if (M.keys === 'folj') return { goal: { x: UNLOCKS.x + 1.4, z: CONTROL_DOOR.z, y: null, r: 1 }, place: 'Kontrollbyggnaden' }
  return { goal: { x: OWNER.x + 1.6, z: OWNER.z, y: null, r: 1.2 }, place: 'Huvudporten' }
}
