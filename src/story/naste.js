// Välkommen till familjen (docs/story-mode.md): the first mission, as it goes on inside Näste's refinery in Sköldvik. In
// through the hole in the fence, up the south-west tower to the whistleblower, who sends the player for workwear
// (tipster.js), past the night guard into the warehouse, for a picture of the arsenic, and up to its roof, for the one of Eagle S; down over the bridge after the cat who
// takes the camera, and home with her to the main gate (bensa.js); for the keys in the old office, to the door they open
// (keys.js); for the logbook up in the control building and down to the meeting under it (cult.js), which one has to join; and out again, through the hole or the main gate. After that it is open to the player
// for good, by day (state.js byDay). The way there is drive.js. No DOM, no three.js (tests/story.test.js);
// nasteworld.js draws it, world/oil/oilstory.js is the place.
import { freshSide } from './side.js'
import { bensaGoal, hasPhotos, isHome } from './bensa.js'
import { isOpen, keysGoal } from './keys.js'
import { TIP_GOALS, met } from './tipster.js'
import { STORE, inStore, inTower, isAcross } from '../world/oil/oilstory.js'

// in: over the site; lager: shut in the warehouse; tak: on its roof; bron: across the bridge; torn: up in the flare's tower
// (there is nothing in the last for the mission: it is the way to the lift and the pipe, side.js)
export const STEPS = ['in', 'lager', 'tak', 'bron', 'torn']
// offered: Tycoon's menu has asked for it (state.js told); seen: the men by the hole have been seen; nightfall: it has fallen, as the player walked up to them (drive.js); cult, end:
// how far it has gone in the control building, and how that ended (cult.js); told: that it is done has been said; tried: a
// picture of the ship did not come out this time in there; up: has been up in the flare's tower;
// bensa: how far with the cat who took the camera (bensa.js); keys: how far with the keys to the control building (keys.js); tip: how far it has gone with the whistleblower (tipster.js); open: the night guard has opened the warehouse;
// tractors: how many the leader counted (lineOf), which the cult's mail says again (state.js); home: has come home since; slept: and slept there, so it is no longer that night (state.js mustSleep, wake)
export const freshNaste = () => ({ offered: false, begun: false, seen: false, nightfall: false, tip: 'torn', open: false, bensa: null, keys: null, step: 'in', photos: {}, cult: null, end: null, tractors: null, done: false, told: false, tried: false, up: false, home: false, slept: false, side: freshSide() })
// the pictures there are to take, both needed: until then the cat lets nobody off the roof (bensa.js)
export const PHOTOS = [{ id: 'skepp', title: 'Eagle S' }, { id: 'fat', title: 'Lager 5' }]

// what others say, and the notices, at the hole and of the pictures: [who, text]. The player never thinks aloud, here or anywhere in the game
export const LINES = {
  uppgift: ['', 'Du har en uppgift'],
  fat: ['', 'Du har en bild på arseniken'],
  skepp: ['', 'Du har en bild på Eagle S'],
  klart: ['', 'Du har båda bilderna. Fotouppdraget är klart'],
  mote: ['Kören', 'Oleum nostrum.'],
  bilder: ['Ledaren', 'Redaktören vill ha två bilder. Vi vill ha dig.'],
  artikel: ['Ledaren', 'En artikel läses en dag. Ett åkeri kör varje dag.'],
  sagt: ['Ledaren', 'Välkommen till familjen.'],
}
// the leader knows how many tractors the player has in Tycoon (game.js: twelve at most)
const COUNT = ['inga', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv']
export const tractorsOf = n => `${COUNT[n] ?? n} ${n === 1 ? 'traktor' : 'traktorer'}`
export function lineOf(what, tractors = 0) {
  if (what !== 'traktorer') return LINES[what]
  const t = tractorsOf(tractors)
  return ['Ledaren', `${t[0].toUpperCase()}${t.slice(1)}. På en journalistlön.`]
}

// the player is one of them
export const metThem = M => !!M.end
// what is said of it once it is done: whether there were pictures to bring home
export const overText = M => M.photos.skepp ? 'Redaktören får sina bilder' : 'Redaktören får inga bilder'
// what there is in the control building, once its door is open, as far as one has come (null, or cult.js STAGES)
export const INSIDE = { null: 'Läs loggboken i kontrollrummet, högst upp i kontrollhuset', boken: 'Du har sett vad som står i loggboken. Ta trappan ner igen', tomt: 'Något har öppnat sig längst ner i kontrollhuset. Ta trappan ner', mote: 'Åtta personer i kåpa under kontrollhuset. Gå fram till ledaren och knäböj' }

// what to do now, from the mission's kept state M
export function nasteGoal(M) {
  if (M.done) return ''
  if (metThem(M)) return 'Gå ut genom huvudporten eller hålet i staketet'
  if (M.cult) return INSIDE[M.cult]
  if (M.step === 'lager') return hasPhotos(M) || M.photos.fat ? 'Hitta en annan väg ut ur lagret' : 'Ta en bild av arseniken i lagret'
  if (hasPhotos(M)) return !isHome(M) ? bensaGoal(M) : !isOpen(M) ? keysGoal(M) : INSIDE[M.cult]
  if (M.photos.skepp && M.step !== 'in') return 'Ta en bild av arseniken också, nere i lager 5'
  if (M.step === 'tak') return M.tried ? 'Gå fram till takets kant mot kajen och ta en bild av Eagle S' : 'Ta en bild av Eagle S från taket'
  if (M.step === 'bron' || M.step === 'torn') return 'Ta en bild av Eagle S från taket på lager 5'
  if (!met(M)) return TIP_GOALS[M.tip]
  return M.open ? 'Gå in i lager 5' : 'Gå till lager 5 i öster. Vakten öppnar för den som har arbetskläder'
}

export function createNaste(kept, { onStep = () => {} } = {}) {
  const M = kept
  const go = step => { M.step = step; onStep(step) }
  return {
    get step() { return M.step },
    get done() { return M.done },
    // the mission's own kept state (cult.js)
    kept: M,
    // in through the hole or the gate (again: the doors stand open again, the pictures are kept)
    // on: gone on with where it was (the page loaded again by a setting: resume.js)
    begin(on = false) { M.begun = true; if (on) return; M.step = 'in'; M.tried = false },
    // where the player's feet are: true if something came of it
    at(x, z, y) {
      if (M.step === 'in' && inStore(x, z, y) && x > STORE.x0 + 5) { go('lager'); return true }
      if ((M.step === 'in' || M.step === 'lager') && y > STORE.h - .5 && inStore(x, z)) { go('tak'); return true }
      if (M.step === 'tak' && isAcross(x, z, y)) { go('bron'); return true }
      if ((M.step === 'bron' || M.step === 'tak') && inTower(x, z, y)) { M.up = true; go('torn'); return true }
      return false
    },
    // whether one may go out: not before the cult is joined
    get free() { return M.done || metThem(M) },
    // out through the hole or the gate: then it is done. True if it is now
    leave() { if (M.done || !this.free) return false; M.done = true; onStep('done'); return true },
    // the warehouse's doors, till the night guard has opened them and once they have slammed (never when the mission is done); and the gates on the stairs up to the rack and to the bridge, which open as those slam (or are not needed any more)
    get shut() { return !M.done && (M.step !== 'in' || !M.open) },
    get barred() { return M.step === 'in' && !hasPhotos(M) },
    // a picture taken: what it shows ('skepp', 'fat', 'hidden', 'low', 'half', 'far' or null). Kept: whether it is one to keep
    shoot(what) {
      const keep = PHOTOS.some(p => p.id === what)
      if (what && !keep) M.tried = true
      // (the picture itself comes when it has been drawn: main.js)
      if (keep) M.photos[what] ||= 'tagen'
      return keep
    },
  }
}
