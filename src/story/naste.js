// Välkommen till familjen (docs/story-mode.md): the first mission, as it goes on inside Näste's refinery in Sköldvik. In
// through the hole in the fence, over to the quay to take pictures of Eagle S, into the warehouse with the arsenic, up to its
// roof and over the bridge to the pipes: that is as far as it is made. The way there is drive.js. No DOM, no three.js
// (tests/story.test.js); nasteworld.js draws it, world/oilstory.js is the place.
import { STORE, inStore, isAcross } from '../world/oilstory.js'

// in: over the site; lager: shut in the warehouse; tak: on its roof; bron: across the bridge
export const STEPS = ['in', 'lager', 'tak', 'bron']
// seen: the men by the hole have been seen, so the next time the player gets into the car night falls (drive.js)
export const freshNaste = () => ({ begun: false, seen: false, step: 'in', photos: {}, done: false })
// the pictures there are to take
export const PHOTOS = [{ id: 'skepp', title: 'Eagle S' }, { id: 'fat', title: 'Lager 5' }]

// what is said when a step begins, and about a picture: [who, text]
export const LINES = {
  in: ['Du', 'Cyklar. Kajen ligger i öster, på andra sidan hela raffinaderiet.'],
  lager: ['Du', 'Dörrarna gick i lås. Och det här är arsenik, allt ihop.'],
  tak: ['Du', 'Härifrån borde Eagle S synas.'],
  bron: ['Du', 'Över på rörbron. Ingen såg mig.'],
  skepp: ['Du', 'Där är hon. Den bilden ska redaktören ha.'],
  fat: ['Du', 'Tusentals fat, och Eagle S på lastlistan. Det räcker för en förstasida.'],
  hidden: ['Du', 'De har satt upp plåtar mot kajen. Jag måste högre upp.'],
  low: ['Du', 'Härifrån syns knappt däcket. Jag måste högre upp.'],
  far: ['Du', 'För långt bort. Närmare kajen, och högt upp.'],
}

export function createNaste(kept, { onStep = () => {}, onPhoto = () => {} } = {}) {
  const M = kept
  let tried = false
  const go = step => { M.step = step; onStep(step); over() }
  const over = () => { if (!M.done && M.step === 'bron' && M.photos.skepp) { M.done = true; onStep('done') } }
  return {
    get step() { return M.step },
    get done() { return M.done },
    get goal() {
      const ship = !!M.photos.skepp
      if (M.step === 'lager') return 'Hitta en annan väg ut ur lagret'
      if (M.step === 'tak') return ship ? 'Ta bron över till rören' : 'Ta en bild av Eagle S från taket'
      if (M.step === 'bron') return ship ? '' : 'Ta en bild av Eagle S'
      return ship ? M.photos.fat ? '' : 'Hitta tecken på vad Eagle S ska lasta' : tried ? 'Hitta en högre plats vid kajen och ta en bild av Eagle S' : 'Ta en bild av Eagle S vid kajen'
    },
    // in through the hole (again: the doors stand open again, the pictures are kept)
    begin() { M.begun = true; M.step = 'in' },
    // where the player's feet are: true if something came of it
    at(x, z, y) {
      if (M.step === 'in' && inStore(x, z, y) && x > STORE.x0 + 5) { go('lager'); return true }
      if (M.step !== 'tak' && M.step !== 'bron' && y > STORE.h - .5 && inStore(x, z)) { go('tak'); return true }
      if (M.step === 'tak' && isAcross(x, z, y)) { go('bron'); return true }
      return false
    },
    // the warehouse's doors, once they have slammed; and the gate on the rack's stairs, which opens from the inside only
    get shut() { return M.step !== 'in' },
    get barred() { return M.step === 'in' || M.step === 'lager' },
    // a picture taken: what it shows ('skepp', 'fat', 'hidden', 'low', 'far' or null). Kept: whether it is one to keep
    shoot(what) {
      if (what === 'hidden' || what === 'low' || what === 'far') tried = true
      const keep = PHOTOS.some(p => p.id === what)
      // (the picture itself comes when it has been drawn: main.js)
      if (keep) M.photos[what] ||= 'tagen'
      onPhoto(what, keep)
      if (keep) over()
      return keep
    },
  }
}
