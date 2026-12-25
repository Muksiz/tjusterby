// Välkommen till familjen (docs/story-mode.md): the first mission, as it goes on inside Näste's refinery in Sköldvik. In
// through the hole in the fence, over to the quay to take pictures of Eagle S, into the warehouse with the arsenic, up to its
// roof, over the bridge to the pipes and up in the flare's tower, where the picture is; and out through the hole again. What
// blinks in the control building is cult.js. The way there is drive.js. No DOM, no three.js (tests/story.test.js);
// nasteworld.js draws it, world/oil/oilstory.js is the place.
import { freshSide } from './side.js'
import { STORE, inStore, inTower, isAcross } from '../world/oil/oilstory.js'

// in: over the site; lager: shut in the warehouse; tak: on its roof; bron: across the bridge; torn: up in the flare's tower
export const STEPS = ['in', 'lager', 'tak', 'bron', 'torn']
// seen: the men by the hole have been seen, so the next time the player gets into the car night falls (drive.js); cult, end:
// how far it has gone in the control building, and how that ended (cult.js); told: that it is done has been said; tried: a
// picture of the ship did not come out this time in there
export const freshNaste = () => ({ begun: false, seen: false, nightfall: false, step: 'in', photos: {}, cult: null, end: null, done: false, told: false, tried: false, side: freshSide() })
// the pictures there are to take
export const PHOTOS = [{ id: 'skepp', title: 'Eagle S' }, { id: 'fat', title: 'Lager 5' }]

// what is said when a step begins, and about a picture: [who, text]
export const LINES = {
  in: ['Du', 'Cyklar. Kajen ligger i öster, på andra sidan hela raffinaderiet.'],
  lager: ['Du', 'Dörrarna gick i lås. Och det här är arsenik, allt ihop.'],
  tak: ['Du', 'Härifrån borde Eagle S synas.'],
  bron: ['Du', 'Över på rörbron. Därifrån går det en trappa mot facklans torn.'],
  torn: ['Du', 'Stegar hela vägen upp. Håll i kameran. Z zoomar.'],
  skepp: ['Du', 'Där är hon, med fat på hela däcket. Den bilden ska redaktören ha.'],
  uppgift: ['', 'Du har en uppgift'],
  fat: ['Du', 'Tusentals fat, och Eagle S på lastlistan. Det räcker för en förstasida.'],
  hidden: ['Du', 'Hon skyms av plåtarna och lagret. Jag måste högre upp.'],
  low: ['Du', 'Härifrån syns knappt däcket. Jag måste högre upp.'],
  half: ['Du', 'Bättre. Men lagret skymmer halva däcket. Ännu högre upp.'],
  far: ['Du', 'För långt bort. Närmare kajen, och högt upp.'],
  // (the control building)
  blink: ['Du', 'Vad är det som blinkar borta i kontrollhuset? Högst upp.'],
  tomt: ['Du', 'Ingen här. Och nu blinkar ingenting.'],
  trappan: ['Du', 'Den trappan fanns inte när jag gick upp.'],
  mote: ['Kören', 'Oleum nostrum. Oleum aeternum.'],
  borta: ['Du', 'Jag har inte sett någonting. Ingenting alls.'],
  kna: ['Ledaren', 'Du kom ändå.'],
  sagt: ['Ledaren', 'Välkommen till familjen.'],
}

// what to do now, from the mission's kept state M
export function nasteGoal(M) {
  const ship = !!M.photos.skepp
  if (M.step === 'lager') return 'Hitta en annan väg ut ur lagret'
  if (ship) return M.photos.fat || M.step !== 'in' ? M.done ? '' : M.cult === 'blink' ? 'Ta dig ut genom hålet i staketet. Eller se efter vad som blinkar i kontrollhuset' : 'Ta dig ut genom hålet i staketet' : 'Hitta tecken på vad Eagle S ska lasta'
  if (M.step === 'tak') return M.tried ? 'Ta bron över till rören' : 'Ta en bild av Eagle S från taket'
  if (M.step === 'bron') return 'Klättra upp i facklans torn'
  if (M.step === 'torn') return 'Ta en bild av Eagle S, så högt uppifrån att däcket syns'
  return M.tried ? 'Hitta en högre plats vid kajen och ta en bild av Eagle S' : 'Ta en bild av Eagle S vid kajen'
}

export function createNaste(kept, { onStep = () => {}, onPhoto = () => {} } = {}) {
  const M = kept
  const go = step => { M.step = step; onStep(step) }
  return {
    get step() { return M.step },
    get done() { return M.done },
    // the mission's own kept state (cult.js)
    kept: M,
    // in through the hole (again: the doors stand open again, the pictures are kept)
    // on: gone on with where it was (the page loaded again by a setting: resume.js)
    begin(on = false) { M.begun = true; if (on) return; M.step = 'in'; M.tried = false; if (M.photos.skepp && !M.end) M.cult = 'blink' },
    // where the player's feet are: true if something came of it
    at(x, z, y) {
      if (M.step === 'in' && inStore(x, z, y) && x > STORE.x0 + 5) { go('lager'); return true }
      if ((M.step === 'in' || M.step === 'lager') && y > STORE.h - .5 && inStore(x, z)) { go('tak'); return true }
      if (M.step === 'tak' && isAcross(x, z, y)) { go('bron'); return true }
      if ((M.step === 'bron' || M.step === 'tak') && inTower(x, z, y)) { go('torn'); return true }
      return false
    },
    // whether one may go out through the hole: not before the picture is taken
    get free() { return M.done || !!M.photos.skepp },
    // out through the hole, or some other way: with the picture of the ship it is done. True if it is now
    leave() { if (M.done || !this.free) return false; M.done = true; onStep('done'); return true },
    // the warehouse's doors, once they have slammed; and the gate on the rack's stairs, which opens from the inside only
    get shut() { return M.step !== 'in' },
    get barred() { return M.step === 'in' || M.step === 'lager' },
    // a picture taken: what it shows ('skepp', 'fat', 'hidden', 'low', 'half', 'far' or null). Kept: whether it is one to keep
    shoot(what) {
      const keep = PHOTOS.some(p => p.id === what)
      if (what && !keep) M.tried = true
      // (the picture itself comes when it has been drawn: main.js)
      if (keep) M.photos[what] ||= 'tagen'
      onPhoto(what, keep)
      return keep
    },
  }
}
